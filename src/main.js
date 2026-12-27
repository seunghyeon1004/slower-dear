// The loop: the dark, the opening, a visitor, and the opening again. The rules run at sixty steps a second whatever the screen does.
import { DT } from './rules.js'
import { visit } from './visit.js'
import { first } from './picture.js'
import { stage } from './stage.js'
import { opening } from './film.js'
import { input } from './input.js'
import { sound } from './sound.js'
import { stamp } from './letters.js'
import { bytes, json, sheet, fit } from './screen.js'
import { board } from './board.js'
import { staff } from './staff.js'
import { awake } from './awake.js'
import { openShelf } from './shelf.js'

const options = new URLSearchParams(location.search), manual = Number(options.get('manual')) // manual: seconds of a run that a script plays, step by step
const canvas = document.querySelector('canvas'), hand = input(canvas), shelf = openShelf(), today = board(shelf)

// ---- the pictures. Until the opening is here the page shows its first drawing by itself, and the opening does not wait for the others
const title = await sheet('opening'), g = canvas.getContext('2d', { alpha: false })
/** @type {{ books: Object<string, import('./sister.js').Book>, hands: any, films: Object<string, import('./film.js').Film>, cards: Object, from: number }} */ let table
let show
const laid = (async () => {
  const names = await json('sisters'), [things, hands, films, ...sheets] = await Promise.all(['things', 'hands', 'films', ...names].map(sheet)), books = Object.fromEntries(sheets.map(s => [s.name, s.book]))
  show = stage(g, { things, hands, films, sisters: Object.fromEntries(sheets.map(s => [s.name, s])) }); table = { books, hands, films: films.films, cards: films.cards, from: first(books) }
})()

// ---- the sound: after the pictures and never in their way, in the order in which a visitor needs it, awake after the first press
const rate = 48000, ctx = manual ? new OfflineAudioContext(2, manual * rate, rate) : new AudioContext({ latencyHint: 'interactive' })
let ears = null, steps = 0
const load = laid.then(async () => {
  const kit = await json('sounds'), files = new Map(), [first, ...others] = kit.files, line = others.values()
  ears = sound(ctx, kit, files, manual ? () => steps * DT : undefined); ears.mute(set.mute); listen()
  const bring = async names => { for (const name of names) try { files.set(name, await ctx.decodeAudioData(await bytes(`sounds/${name}.flac`))); ears.more() } catch { console.info(`${name} did not come`) } }
  await bring([first]); await Promise.all([line, line, line, line].map(bring))                            // the music of the opening has the line for itself, the others come four abreast
})
const listen = () => { if (!guest && !reel.waiting && (manual || ctx.state === 'running')) ears?.opening(reel.seconds) }
if (!manual) {
  awake(ctx); ctx.addEventListener('statechange', listen)
}

const IDLE = 20, NOTE = 1.5 // seconds without a hand until the table is cleared, and that a word to the staff stays
const set = staff(options, shelf, {
  clean: () => leave(), wipe: () => today.clear(), changed: () => ears?.mute(set.mute), note(text) { note = text; noted = steps },
})
let reel = opening(title, { dark: true, calm: set.calm }), guest = null, asked = false, released = false, still = 0, note = '', noted = 0, turn = Number(options.get('turn') ?? shelf.getItem('runs') ?? 0)

function sit() {
  if (!table) { asked = true; return }                                                                   // the table is not laid yet: then as soon as it is
  guest = visit(Number(options.get('seed')) || Math.floor(Math.random() * 2 ** 31), { ...table, turn: turn++, hold: set.hold, calm: set.calm, enter: sum => today.add(sum) })
  if (!manual) shelf.setItem('runs', String(turn))                                               // the story goes on from run to run
  released = asked = false; still = 0; ears?.silence()
}
function leave() { guest = null; reel = opening(title, { calm: set.calm }); ears?.silence(); listen() }

let was = { x: 0, y: 0, down: false }, typing = false
function step(by) {
  steps++
  const i = by ?? hand.read(guest?.seen, set.hold), press = by ? by.down && !was.down : i.press
  still = press || i.down || i.flick || i.x !== was.x || i.y !== was.y || guest?.film || ['choice', 'enter'].includes(guest?.seen.phase) ? 0 : still + 1 // the question answers itself, and nobody has to touch anything while a film runs
  was = i; typing = !!i.keys
  if (!guest) {
    reel.step()
    if (press && reel.waiting) { reel.pull(); listen() } else if (press || asked) sit()
    return
  }
  if (!i.down || press) released = true                                                                 // the press that sat you down does not touch the cards
  guest.step(released ? { ...i, press } : { ...i, press, down: false })
  ears?.step(guest.seen, guest.scene, guest.events, guest.film)
  if (guest.done || still > IDLE / DT && guest.seen.phase !== 'over') leave()                          // somebody has walked away in the middle of a hand. The end needs no hand, and it does end
}

function draw() {
  if (!guest) reel.draw(g); else if (guest.scene) show.draw(guest.scene)
  if (note && steps - noted < NOTE / DT) show?.note(note)
  const wanted = guest && (typing || guest.seen.held || guest.film) ? 'none' : arrow
  if (canvas.style.cursor !== wanted) canvas.style.cursor = wanted
}

const ARROW = ['#', '##', '#o#', '#oo#', '#ooo#', '#oooo#', '#ooooo#', '#oooooo#', '#oooo###', '#oo#oo#', '#o# #oo#', '##  #oo#', '     ##']
let arrow = 'default'
fit(canvas, scale => {
  const z = Math.max(1, Math.min(Math.round(scale), 9)), c = document.createElement('canvas')
  c.width = 9 * z; c.height = 13 * z; stamp(c.getContext('2d'), ARROW, 0, 0, z)
  arrow = `url(${c.toDataURL()}) 0 0, default`
})

let last = null, owed = 0
function frame(now) {
  owed = Math.min(0.1, owed + (last === null ? 0 : (now - last) / 1000)); last = now
  for (; owed >= DT; owed -= DT) step()
  draw()
  requestAnimationFrame(frame)
}
// What a script may look at. It sees what is on the screen, and in manual mode it turns the handle
window.game = { get guest() { return guest }, get waiting() { return !guest && reel.waiting }, step, draw, ctx, load, canvas }
if (manual) { await load; draw() } else { requestAnimationFrame(frame); await laid }
document.documentElement.dataset.ready = 'yes'
