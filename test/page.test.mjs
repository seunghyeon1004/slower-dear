// What the page needs from any browser: sound that wakes at the first sign of a hand and sleeps while nobody looks, and a shelf to keep things on.
import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers'
import { awake } from '../src/awake.js'
import { openShelf } from '../src/shelf.js'
import { board } from '../src/board.js'
import { staff } from '../src/staff.js'
import { bring, sheet } from '../src/screen.js'

// A browser that lets sound begin only during a gesture. What counts as one is its own affair
function browser({ state = 'suspended', counts }) {
  const page = Object.assign(new EventTarget(), { hidden: false }), asked = []
  let gesture = false
  const ctx = { state, async resume() { asked.push('resume'); if (gesture) this.state = 'running'; else throw new Error('not now') }, async suspend() { asked.push('suspend'); this.state = 'suspended' } }
  const does = sign => { gesture ||= counts.includes(sign); page.dispatchEvent(new Event(sign)) }
  awake(ctx, /** @type {any} */ (page)); return { ctx, page, asked, does }
}

test('the first press brings the sound: a mouse when it goes down, a finger when it is lifted, any key', () => {
  for (const [what, counts, signs] of [['mouse', ['pointerdown'], ['pointerdown']], ['finger', ['pointerup'], ['pointerdown', 'pointerup']], ['finger, Safari', ['touchend'], ['pointerdown', 'pointerup', 'touchend']], ['key', ['keydown'], ['keydown']]]) {
    for (const state of ['suspended', 'interrupted']) {
      const { ctx, does, asked } = browser({ state, counts })
      assert.deepEqual(asked, []); signs.forEach(does); assert.equal(ctx.state, 'running', `${what}, ${state}`)
      const often = asked.length; signs.forEach(does); assert.equal(asked.length, often, 'what runs is left alone')
    }
  }
})

test('nothing sounds while the page is hidden, and it goes on when somebody looks again', () => {
  const { ctx, page, does } = browser({ counts: ['keydown'] }); does('keydown')
  page.hidden = true; does('visibilitychange'); assert.equal(ctx.state, 'suspended')
  does('pointerup'); assert.equal(ctx.state, 'suspended')
  page.hidden = false; does('visibilitychange'); assert.equal(ctx.state, 'running')
})

test('a browser that keeps nothing for us still plays: it is remembered until the page is closed', () => {
  const real = new Map(), own = { getItem: key => real.get(key) ?? null, setItem: (key, value) => void real.set(key, value), removeItem: key => void real.delete(key) }
  openShelf(() => /** @type {any} */ (own)).setItem('runs', '3'); assert.deepEqual([...real], [['runs', '3']])
  for (const refuse of [() => { throw new Error('SecurityError') }, () => null, () => ({ ...own, setItem() { throw new Error('QuotaExceededError') } })]) {
    const shelf = openShelf(/** @type {any} */ (refuse)); assert.equal(shelf.getItem('runs'), null)
    shelf.setItem('runs', '4'); assert.equal(shelf.getItem('runs'), '4')
  }
})

test('a shelf that fills up in the middle of the day does not stop the game: what it no longer takes is remembered until the page is closed', () => {
  const real = new Map(); let full = false
  const shelf = openShelf(() => /** @type {any} */ ({ getItem: key => real.get(key) ?? null, setItem(key, value) { if (full && key !== 'slower-dear') throw new Error('QuotaExceededError'); real.set(key, value) }, removeItem: key => void real.delete(key) }))
  const today = board(shelf), run = { score: 1, time: 1, beat: 1, still: 0 }; today.add(run); shelf.setItem('runs', '1'); full = true
  shelf.setItem('runs', '2'); assert.equal(shelf.getItem('runs'), '2'); assert.equal(today.add(run).guest, 2); assert.equal(today.read().runs.length, 2)
  full = false; shelf.setItem('runs', '3'); assert.equal(shelf.getItem('runs'), '3'); assert.equal(real.get('runs'), '3')
})

test('switches that somebody has scribbled on are as if never touched, and the game starts', () => {
  Object.assign(globalThis, { matchMedia: () => ({ matches: false }), addEventListener: () => {} })
  const start = text => staff(new URLSearchParams(), { getItem: () => text, setItem: () => {} }, /** @type {any} */ ({}))
  for (const text of ['{', 'null', '', '7']) assert.deepEqual(start(text), { mute: false, hold: false, calm: false }, text)
  assert.deepEqual(start('{"mute":true,"hold":true,"calm":false}'), { mute: true, hold: true, calm: false })
})

test('a line that is gone for a while: for a drawing we go on asking, for without it nobody can sit down', async t => {
  let asked = 0, drawn = 0; const lost = 9, waits = []
  t.mock.method(globalThis, 'setTimeout', (go, wait) => { waits.push(wait); queueMicrotask(go) })
  t.mock.method(globalThis, 'fetch', async () => { if (++asked <= lost) throw new TypeError('Failed to fetch'); return { ok: true, json: async () => ({ book: 1 }) } })
  Object.assign(globalThis, { Image: class { src = ''; async decode() { if (++drawn <= lost) throw new Error('cannot be decoded') } } })
  const queen = await sheet('queen'); assert.deepEqual([queen.name, queen.book, queen.image.src, asked, drawn], ['queen', 1, 'assets/queen.png', lost + 1, lost + 1])
  assert.ok(Math.max(...waits) <= 5000, 'and when the line is back nobody waits long')
})

test('a sound that is lost comes later, the music of the opening first, and one that does not exist holds up nobody', async t => {
  let now = 0, timers = [], asked = [], here = [], there = name => !!name, loaded = false; const names = Array.from({ length: 40 }, (_, n) => `s${n}`)
  t.mock.method(performance, 'now', () => now); t.mock.method(globalThis, 'setTimeout', (go, wait) => void timers.push({ at: now + wait, go }))
  t.mock.method(globalThis, 'fetch', async address => { const [name] = address.match(/s\d+/); assert.equal(address, `assets/sounds/${name}.flac`); asked.push([now, name]); if (!there(name)) throw new TypeError('Failed to fetch'); return { ok: true, arrayBuffer: async () => name } })
  const until = async end => { for (;;) { await new Promise(go => setImmediate(go)); const next = timers.reduce((a, b) => b.at < a.at ? b : a, { at: Infinity, go() {} }); if (next.at > end) { now = end; return } timers = timers.filter(o => o !== next); now = next.at; next.go() } }
  const start = () => { now = 0; timers = []; asked = []; here = []; loaded = false; bring(names, async (name, data) => { assert.equal(data, name); here.push(name) }).then(() => loaded = true) }

  there = () => now >= 3000; start(); await until(2999); assert.deepEqual(here, []); assert.ok(asked.length < 30, `a dead line is not asked for everything: ${asked.length} times`)
  await until(8000); assert.deepEqual([...here].sort(), [...names].sort(), 'all of them, within five seconds after the line is back'); assert.equal(here[0], 's0'); assert.ok(loaded)
  const often = asked.length; await until(60000); assert.equal(asked.length, often, 'and then there is quiet')

  let made = false; there = name => made || !['s0', 's7'].includes(name); start(); await until(1000); assert.equal(here.length, 38, 'two that do not exist, and the others do not wait for them')
  await until(20000); assert.ok(loaded, 'nor does whoever waits for the sounds'); assert.ok(asked.filter(([at, name]) => name === 's7' && at > 10000).length <= 2, 'they are asked for seldom')
  made = true; await until(25000); assert.deepEqual([...here].sort(), [...names].sort())
})
