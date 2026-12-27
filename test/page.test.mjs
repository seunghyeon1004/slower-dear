// What the page needs from any browser: sound that wakes at the first sign of a hand and sleeps while nobody looks, and a shelf to keep things on.
import test from 'node:test'
import assert from 'node:assert/strict'
import { awake } from '../src/awake.js'
import { openShelf } from '../src/shelf.js'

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
