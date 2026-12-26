// The loop: the dark, the opening, a visitor, and the opening again. The rules run at sixty steps a second whatever the screen does.
import { DT } from './rules.js'
import { visit } from './visit.js'
import { first } from './picture.js'
import { stage } from './stage.js'
import { opening } from './film.js'
import { input } from './input.js'
import { sound } from './sound.js'
import { stamp } from './letters.js'
import { json, sheet, fit } from './screen.js'
import { board } from './board.js'
import { staff } from './staff.js'

const options = new URLSearchParams(location.search), manual = Number(options.get('manual')) // manual: seconds of a run that a script plays, step by step
const canvas = document.querySelector('canvas'), g = canvas.getContext('2d', { alpha: false })

const names = await json('sisters'), hand = input(canvas)
const [title, things, hands, films, ...sheets] = await Promise.all(['opening', 'things', 'hands', 'films', ...names].map(sheet))
const art = { things, hands, films, sisters: Object.fromEntries(sheets.map(s => [s.name, s])) }, books = Object.fromEntries(sheets.map(s => [s.name, s.book]))
const table = { books, hands, films: films.films, cards: films.cards, from: first(books) }, show = stage(g, art), today = board()

// ---- sound: loaded beside the picture, awake after the first press, never in the way
const kit = await json('sounds'), rate = 48000
const ctx = manual ? new OfflineAudioContext(2, manual * rate, rate) : new AudioContext({ latencyHint: 'interactive' })
let ears = null, steps = 0
const load = Promise.all(kit.files.map(async name => [name, await ctx.decodeAudioData(await (await fetch(`assets/sounds/${name}.wav`)).arrayBuffer())]))
  .then(files => { ears = sound(ctx, kit, new Map(files), manual ? () => steps * DT : undefined); ears.mute(set.mute); listen() })
const listen = () => { if (!guest && !reel.waiting && (manual || ctx.state === 'running')) ears?.opening(reel.seconds) }
if (!manual) {
  const wake = () => { if (ctx.state === 'suspended') void ctx.resume() }
  addEventListener('pointerdown', wake); addEventListener('keydown', wake); ctx.addEventListener('statechange', listen)
}

const IDLE = 20, NOTE = 1.5 // seconds without a hand until the table is cleared, and that a word to the staff stays
const set = staff(options, {
  clean: () => leave(), wipe: () => today.clear(), changed: () => ears?.mute(set.mute), note(text) { note = text; noted = steps },
})
let reel = opening(title, { dark: true, calm: set.calm }), guest = null, released = false, still = 0, note = '', noted = 0, turn = Number(options.get('turn') ?? localStorage.getItem('runs') ?? 0)

function sit() {
  guest = visit(Number(options.get('seed')) || Math.floor(Math.random() * 2 ** 31), { ...table, turn: turn++, hold: set.hold, calm: set.calm, enter: sum => today.add(sum) })
  if (!manual) localStorage.setItem('runs', String(turn))                                               // the story goes on from run to run
  released = false; still = 0; ears?.silence()
}
function leave() { guest = null; reel = opening(title, { calm: set.calm }); ears?.silence(); listen() }

let was = { x: 0, y: 0, down: false }, typing = false
function step(by) {
  steps++
  const i = by ?? hand.read(guest?.seen, set.hold), press = by ? by.down && !was.down : i.press
  still = press || i.down || i.flick || i.x !== was.x || i.y !== was.y ? 0 : still + 1
  was = i; typing = !!i.keys
  if (!guest) {
    reel.step()
    if (press && reel.waiting) { reel.pull(); listen() } else if (press) sit()
    return
  }
  if (!i.down || press) released = true                                                                 // the press that sat you down does not touch the cards
  guest.step(released ? { ...i, press } : { ...i, press, down: false })
  ears?.step(guest.seen, guest.scene, guest.events, guest.film)
  if (guest.done || still > IDLE / DT && guest.seen.phase !== 'over') leave()                          // somebody has walked away in the middle of a hand. The end needs no hand, and it does end
}

function draw() {
  if (!guest) reel.draw(g); else if (guest.scene) show.draw(guest.scene)
  if (note && steps - noted < NOTE / DT) show.note(note)
  const wanted = guest && (typing || guest.seen.held || guest.film) ? 'none' : arrow
  if (canvas.style.cursor !== wanted) canvas.style.cursor = wanted
}

const ARROW = ['#', '##', '#o#', '#oo#', '#ooo#', '#oooo#', '#ooooo#', '#oooooo#', '#oooo###', '#oo#oo#', '#o# #oo#', '##  #oo#', '     ##']
let arrow = 'default'
fit(canvas, scale => {
  const z = Math.min(scale, 9), c = document.createElement('canvas')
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
if (manual) { await load; draw() } else requestAnimationFrame(frame)
document.documentElement.dataset.ready = 'yes'
