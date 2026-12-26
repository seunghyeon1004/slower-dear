// The loop: opening, a run, the score, and the opening again. The rules run at sixty steps a second whatever the screen does.
import { create, view, DT } from './rules.js'
import { picture, first } from './picture.js'
import { stage } from './stage.js'
import { film } from './film.js'
import { input } from './input.js'
import { sound } from './sound.js'

const options = new URLSearchParams(location.search), manual = Number(options.get('manual')) // manual: seconds of a run that a script plays, step by step
const canvas = document.querySelector('canvas'), g = canvas.getContext('2d', { alpha: false })
const json = async name => (await fetch(`assets/${name}.json`)).json()
const image = name => new Promise((done, failed) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => failed(Error(`${name}.png`)); i.src = `assets/${name}.png` })
/** @returns {Promise<any>} a Sheet of stage.js */
const sheet = async name => { const [data, picture] = await Promise.all([json(name), image(name)]); return { ...data, name, image: picture } }

const names = await json('sisters'), hand = input(canvas)
const [opening, things, ...sheets] = await Promise.all(['opening', 'things', ...names].map(sheet))
const art = { things, sisters: Object.fromEntries(sheets.map(s => [s.name, s])) }, books = Object.fromEntries(sheets.map(s => [s.name, s.book]))
const show = stage(g, art)
const from = first(books)

// ---- sound: loaded beside the picture, awake after the first press, never in the way
const kit = await json('sounds'), rate = 48000
const ctx = manual ? new OfflineAudioContext(2, manual * rate, rate) : new AudioContext({ latencyHint: 'interactive' })
let ears = null, steps = 0
const load = Promise.all(kit.files.map(async name => [name, await ctx.decodeAudioData(await (await fetch(`assets/sounds/${name}.wav`)).arrayBuffer())]))
  .then(files => { ears = sound(ctx, kit, new Map(files), manual ? () => steps * DT : undefined); if (mode === 'film' && awake()) ears.opening(reel.seconds) })
const awake = () => manual || ctx.state === 'running'
const wake = () => { if (!manual && ctx.state === 'suspended') void ctx.resume() }
addEventListener('pointerdown', wake); addEventListener('keydown', wake)

let mode = 'film', reel = film(opening), run = null, look = null, scene = null, seen = null, released = false, rest = 0

function start() {
  run = create(Number(options.get('seed')) || Math.floor(Math.random() * 2 ** 31), { from })
  look = picture(books, things.poses); scene = seen = null; mode = 'run'; released = false; rest = 0; ears?.silence()
}
function back() { mode = 'film'; run = null; reel = film(opening); ears?.silence(); if (awake()) ears?.opening(0) }

function step(by) {
  steps++
  const pressed = hand.pressed()
  if (mode === 'film') { reel.step(); if (pressed || by?.down) start(); return }
  const i = by ?? hand.read(seen)
  if (!i.down || pressed) released = true                                                               // the press that sat you down does not touch the cards
  run.step(released ? i : { ...i, down: false })
  const events = run.events.splice(0)
  seen = view(run); scene = look.step(seen, i, events); ears?.step(seen, scene, events)
  if (seen.phase === 'over' && (++rest > 480 || rest > 90 && (pressed || by?.down))) back()
}

function draw() {
  if (mode === 'film') reel.draw(g); else if (scene) show.draw(scene)
  const wanted = mode === 'run' && (seen?.held || hand.typing) ? 'none' : arrow
  if (canvas.style.cursor !== wanted) canvas.style.cursor = wanted
}

// ---- whole pixels only
let arrow = 'default'
function fit() {
  const k = Math.max(1, Math.floor(Math.min(innerWidth / 320, innerHeight / 180)))
  canvas.style.width = `${320 * k}px`; canvas.style.height = `${180 * k}px`
  const c = document.createElement('canvas'), shape = ['#', '##', '#o#', '#oo#', '#ooo#', '#oooo#', '#ooooo#', '#oooooo#', '#oooo###', '#oo#oo#', '#o# #oo#', '##  #oo#', '     ##'], z = Math.min(k, 9)
  c.width = 9 * z; c.height = 13 * z; const pen = c.getContext('2d')
  shape.forEach((line, y) => [...line].forEach((ch, x) => { if (ch !== ' ') { pen.fillStyle = ch === '#' ? '#221521' : '#fff2ce'; pen.fillRect(x * z, y * z, z, z) } }))
  arrow = `url(${c.toDataURL()}) 0 0, default`
}
addEventListener('resize', fit); fit()

let last = null, owed = 0
function frame(now) {
  owed = Math.min(0.1, owed + (last === null ? 0 : (now - last) / 1000)); last = now
  for (; owed >= DT; owed -= DT) step()
  draw()
  requestAnimationFrame(frame)
}
// What a script may look at. It sees what is on the screen, and in manual mode it turns the handle
window.game = { get mode() { return mode }, get scene() { return scene }, get seen() { return seen }, get run() { return run }, step, draw, ctx, load, canvas }
if (manual) { await load; draw() } else requestAnimationFrame(frame)
document.documentElement.dataset.ready = 'yes'
