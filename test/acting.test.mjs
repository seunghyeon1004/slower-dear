// State in, drawings out: what our hands do, checked against the table of animation/hands/acting.md before the drawings are there.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { create, view, AT, TUNE } from '../src/rules.js'
import { BEAT } from '../src/sister.js'
import { acting } from '../src/acting.js'
import { kinds, player, never } from '../tools/bots.mjs'

const book = JSON.parse(readFileSync(new URL('../tools/acting.json', import.meta.url), 'utf8'))
const drawings = track => track.map(([n]) => n)
/** @returns {number[]} every drawing in a part of the table, whether it is a track, a plain list or an act with several of them */
const listed = part => {
  if (!Array.isArray(part)) return Object.values(part).filter(inner => typeof inner === 'object').flatMap(listed)
  return Array.isArray(part[0]) ? drawings(part) : typeof part[0] === 'object' ? part.flatMap(listed) : part
}
const at = (sister, more = {}) => ({ phase: 'play', name: TUNE.sisters.name[sister], sister, state: 'away', card: 0, doubt: 0, held: false, stare: false, blink: false, got: false, flick: null, pile: 10, price: 1, ...more })
const far = { x: 1000, y: 80 }, on = { ...AT.card }
// the drawings of one side, each once as long as it stays, with its length in twelfths
function film(mine, times, state, pointer, events = [], side = 'right') {
  const list = []
  for (let i = 0; i < times * BEAT; i++) { const n = mine.step(typeof state === 'function' ? state(i) : state, pointer, i ? [] : events)[side]; if (list.at(-1)?.[0] === n) list.at(-1)[1]++; else list.push([n, 1]) }
  return list.map(([n, steps]) => [n, steps / BEAT])
}
const watch = (kind, seed, each, where = i => i) => { // a whole run, the hands beside it. where: what they are told of the pointer
  const s = create(seed), bot = player({ ...kinds[kind], stand: never }, seed), mine = acting(book, seed)
  while (s.phase !== 'over' && s.t < 600) { const i = bot(s); s.step(i); const events = s.events.splice(0), v = view(s); each(mine.step(v, where(i), events), v) }
}

test('a press is answered in the same step, by the drawing that belongs to the card', () => {
  for (const count of [9, 30]) {
    const table = { ...book, pull: Array.from({ length: count }, (_, i) => 200 + i), fist: [] }, mine = acting(table)
    mine.step(at(2), far, [])
    for (let k = 0; k <= 100; k++) assert.deepEqual([mine.step(at(2, { held: true, card: k / 100 }), on, [])].map(o => [o.right, o.out])[0], [200 + Math.round(k / 100 * (count - 1)), Math.round(k / 100 * book.out)])
  }
})

test('fear has three shapes, in thirds of her doubt. Each stays four twelfths, and only a slip of the hand jumps', () => {
  const mine = acting(book), held = more => at(2, { held: true, card: 0.5, state: 'stare', stare: true, ...more })
  mine.step(at(2, { held: true, card: 0.5 }), on, [])
  assert.deepEqual(film(mine, 12, i => held({ doubt: 0.2 + i / 600 }), on).map(([n]) => n), drawings(book.fear[0].right))
  const second = film(mine, 8, i => held({ doubt: 0.34 + i / 600 }), on, [], 'left'); assert.equal(second.at(-1)[0], book.fear[1].left[0][0])
  assert.ok(drawings(book.fear[2].right).includes(mine.step(held({ doubt: 0.9 }), on, []).right), 'a slip')
  const drop = mine.step(held({ doubt: 0.9 }), on, []).patches; assert.equal(drop.at(-1), book.drop[0][0])
  const after = mine.step(at(2, { phase: 'show', doubt: 0 }), far, []).patches; assert.equal(after.length, 1, 'the drop lies there')
  assert.deepEqual(mine.step(at(2, { phase: 'deal' }), far, []).patches, [])
})

test('you point at an honest hand: the finger curls, the hand turns up empty and stays so to the end of the phase', () => {
  const mine = acting(book), long = Math.round(TUNE.wrong.seconds * 12); mine.step(at(3), far, [])
  assert.deepEqual(film(mine, long + 1, at(3, { phase: 'wrong' }), far, [{ e: 'wrong', hand: 0 }]), [[81, 6], [82, 8], [72, 2], [73, 2], [74, long - 17]])
})
test('you have found her out: from the champion the hand collects what it has won, with the queen it is free as soon as her film is over', () => {
  const [champion, queen] = [2, 3].map(sister => { const mine = acting(book); mine.step(at(sister), far, []); return film(mine, 9, at(sister, { ashamed: true }), far, [{ e: 'found', hand: 0 }]) })
  assert.deepEqual(champion.slice(0, 4), [[81, 4], [72, 1], [73, 1], [74, 3]]); assert.deepEqual(queen, [[81, 0.2], [1, 8.8]])  // the one step that her film shows
})
test('what has an end comes to it: the sore wrist, the vain finger', () => {
  const all = track => track.reduce((sum, [, n]) => sum + n, 0), rubs = { times: 1, ...book.sore[0] }, mine = acting(book); mine.step(at(1), far, []); mine.step(at(1, { phase: 'ouch' }), far, [{ e: 'caught' }])
  film(mine, all(book.shake.right) * book.shake.times + all(rubs.left) * rubs.times + 1, at(1, { phase: 'deal' }), far); assert.equal(mine.step(at(1, { phase: 'deal' }), far, []).right, book.rest.right[0][0])
  const vain = acting(book); vain.step(at(1), far, []); film(vain, all(book.show.right) + all(book.hug.right) + all(book.vain.right) + 1, at(1, { phase: 'show' }), far, [{ e: 'show', result: 'win', beaten: true }])
  assert.equal(vain.step(at(1, { phase: 'show' }), far, []).right, book.rest.right[0][0])
})
test('the hand that goes to the sore wrist comes from below, in one drawing more, and this takes no longer than before', () => {
  const mine = acting(book), hit = at(1, { phase: 'deal' }), track = []; mine.step(at(1), far, []); mine.step(at(1, { phase: 'ouch' }), far, [{ e: 'caught' }])
  film(mine, book.shake.right.reduce((sum, [, hold]) => sum + hold, 0) * book.shake.times, hit, far)
  for (let i = 0; i < 20; i++) { const { left, shift } = mine.step(hit, far, []); track.push(`${left} ${shift}`); for (let j = 1; j < BEAT; j++) assert.equal(`${mine.step(hit, far, []).shift}`, `${shift}`) }
  const rub = ['55 0,0', '55 0,0', '55 0,0', '56 0,0', '56 0,0', '56 0,0']
  assert.deepEqual(track, ['55 -34,20', ...rub.slice(1), ...rub, ...rub, '2 0,0', '2 0,0'])
})
test('letting go, the nine, the show: every hold as in the table', () => {
  const mine = acting(book); mine.step(at(1, { held: true, card: 0.5 }), on, [])
  assert.deepEqual(film(mine, 4, at(1), on), book.open.right)
  assert.deepEqual(film(mine, 12, at(1, { got: true }), on, [{ e: 'got' }]), [...book.tuck.right, [book.calm.right[0][0], 3]])
  assert.deepEqual(film(mine, 17, at(1, { phase: 'show' }), far, [{ e: 'show', result: 'lose' }]), [...book.show.right, ...book.lose.right.slice(0, -1), [74, 6]])
  assert.deepEqual(film(mine, 17, at(1, { phase: 'show' }), far, [{ e: 'show', result: 'win', beaten: true }]), [...book.show.right, ...book.hug.right, ...book.vain.right])
  assert.equal(mine.step(at(1, { phase: 'choice' }), AT.up, []).right, book.up.right[0][0]); assert.equal(mine.step(at(1, { phase: 'choice' }), AT.stay, []).left, book.stay.left[0][0])
})

test('the hand squares the deck twice against tiny, and never against the queen, who sees no drumming either', () => {
  for (const [sister, feints] of [[0, 2], [2, 1], [3, 0]]) {
    // a pointer that takes a second and a half to the card, and one that is there at once: that one is no moment for games, and quick feints would only flicker
    for (const [steps, squares] of [[90, feints], [1, 0]]) {
      const mine = acting(book), came = []; mine.step(at(sister), far, [])
      for (let i = 1; i <= 100; i++) {
        const left = Math.max(0, 1 - i / steps), { right } = mine.step(at(sister), { x: on.x + (far.x - on.x) * left, y: on.y + (far.y - on.y) * left }, [])
        if (came.at(-1)?.[0] === right) came.at(-1)[1]++; else came.push([right, 1])
      }
      const there = came.findIndex(([n]) => drawings(book.feel.right).includes(n)), seen = came.slice(0, there).map(([n]) => n)
      assert.ok(there > 0, 'never came'); assert.equal(seen.filter(n => n === book.feint[1]).length, squares + 1, `${sister} in ${steps}: ${seen.join(' ')}`)
      came.slice(0, there).forEach(([n, stood], i) => { if (came[i - 1]?.[0] === came[i + 1]?.[0]) assert.ok(stood >= BEAT, `${n} flickers: ${stood} steps`) })
    }
  }
})

test('nothing but drawings of the table, and every one of them has its moment', () => {
  const { about, out, nine, deck, next, between, against, again, dark, ...acts } = book, seen = new Set()
  const all = new Set(listed(acts)); assert.ok(about && out && between && against && all.has(again) && nine && [...dark.under, ...deck, ...next].every(n => all.has(n)))
  const look = ({ right, left, patches }) => { for (const n of [right, left, ...patches]) { assert.ok(!n || all.has(n), `no drawing ${n}`); seen.add(n) } }
  for (const where of [i => i, i => i.down ? i : far]) for (const kind of ['saver', 'novice', 'nopoint', 'pointer']) for (let seed = 1; seed <= 60; seed++) watch(kind, seed, look, where)
  // what the bots never do: load a finger over the pile, stand up. And the blow, which is a film
  const mine = acting(book); for (let i = 0; i < 2 * BEAT; i++) look(mine.step(at(1), AT.pile, []))
  look(mine.step(at(1, { phase: 'choice' }), AT.up, [])); [1, 5, 6, 20].map(n => mine.struck(n).right).forEach((n, i) => { assert.equal(n, book.struck[i > 1 ? 1 : 0][0]); seen.add(n) })
  assert.deepEqual([...all].filter(n => n && !seen.has(n)), [])
})

test('the fingers are where the nine is, to the pixel, and an open hand stays where it has let go', () => {
  const mine = acting(book), drawnAt = n => Math.round(Math.max(book.pull.indexOf(n), book.fist.indexOf(n)) / (book.pull.length - 1) * book.out); let last = null
  for (let card = 0; card <= 1; card += 0.004) { last = mine.step(at(1, { held: true, card }), on, []); assert.equal(drawnAt(last.right) + last.slide, last.out); assert.equal(last.out, Math.round(card * book.out)) }
  for (let card = 0.8; card > 0.3; card -= 0.05) { const { right, slide } = mine.step(at(1, { card }), on, []); if (right === book.open.right[0][0]) assert.equal(slide + book.nine, last.out) }
  assert.equal(mine.step(at(1, { card: 0.1, phase: 'show' }), on, []).out, 0); assert.equal(mine.step(at(1, { got: true, card: 1 }), on, [{ e: 'got' }]).out, 0)
})

test('what she has seen lies there until she hits it: the same hand, the same nine', () => {
  const mine = acting(book), { right, left, out, slide, shift } = mine.step(at(3, { held: true, card: 0.6 }), on, []); mine.step(at(3, { phase: 'ouch' }), on, [{ e: 'caught' }])
  assert.deepEqual(mine.struck(0), { right, left, out, slide, shift }); assert.ok(out > 9 && mine.struck(3).out === out && mine.struck(9).out < 9)
})

test('in whole runs the hand is never late and never plays while she looks', () => {
  const idle = new Set(book.wait.flatMap(act => [...act.right ?? [], ...act.left ?? []]).map(([n]) => n)), pull = new Set([...book.pull, ...book.fist]), fear = new Set(book.fear.flatMap(f => drawings(f.right))), relief = book.relief.right[0][0]
  for (const kind of ['saver', 'novice', 'statue']) for (let seed = 1; seed <= 60; seed++) watch(kind, seed, ({ right, left }, v) => {
    if (v.phase === 'play' && v.held) assert.ok(pull.has(right) || fear.has(right) || right === relief, `held, and shows ${right}`)
    if (v.phase === 'play' && ['watch', 'stare'].includes(v.state)) assert.ok(!idle.has(right) && !idle.has(left), `she looks, and it shows ${right} ${left}`)
    if (v.name === 'queen') assert.ok(!drawings(book.wait[0].right).includes(right))
  }, i => i.down ? i : far)
})

// The pointer beside the card, so near that the hand has come, and nobody touches it
const beside = { x: AT.card.x + TUNE.size.card + 40, y: AT.card.y }, jitter = i => ({ x: beside.x + [0, 2, -1, 3, -3, 1][i % 6], y: beside.y + [0, -2, 1][i % 3] })

test('waiting and sulking go on under a trembling pointer and one that moves away, and end when it comes to the card or presses', () => {
  const listedIn = act => { const all = new Set([act.right, act.left].filter(Boolean).flatMap(drawings)); all.delete(0); return ({ right, left }) => all.has(right) || all.has(left) }
  const starts = {
    waiting: [listedIn({ right: book.wait[0].right }), 'away', mine => { for (let i = 0; i < 40 * BEAT; i++) if (book.wait[0].right.some(([n]) => n === mine.step(at(0), jitter(i), []).right)) return; assert.fail('never waits beside the card') }],
    ...Object.fromEntries([0, 1].map(turn => [`sulking ${turn}`, [listedIn(book.sore[turn]), 'watch', mine => { mine.step(at(0), beside, [{ e: 'caught' }]); for (let i = 0; i < 50; i++) mine.step(at(0, { phase: 'deal' }), jitter(i), []) }, turn]])),
  }
  for (const [name, [plays, state, start, turn = 0]] of Object.entries(starts)) {
    const begun = () => { const mine = acting(book, turn); start(mine); return mine }
    let mine = begun(); for (let i = 0; i < 6 * BEAT; i++) assert.ok(plays(mine.step(at(0, { state }), jitter(i), [])), `${name}: a trembling hand ended it after ${i}`)
    mine = begun(); for (let i = 0; i < 4 * BEAT; i++) assert.ok(plays(mine.step(at(0, { state }), { ...beside, x: beside.x + i * 6 }, [])), `${name}: going away ended it after ${i}`)
    mine = begun(); let steps = 0; while (plays(mine.step(at(0, { state }), { ...beside, x: beside.x - steps * 3 }, []))) assert.ok(++steps < 8, `${name}: goes on while the pointer comes`)
    for (let i = steps; i < 60; i++) assert.ok(!plays(mine.step(at(0, { state }), { ...beside, x: beside.x - steps * 3 }, [])), `${name}: came back`)
    mine = begun(); assert.ok(book.fist.includes(mine.step(at(0, { state, held: true, card: 0.01 }), beside, [{ e: 'grab' }]).right), `${name}: a press had to wait`)
  }
})

test('after a stare the hand goes along the card back to where the pull stood, and a pull that goes on does not wait for it', () => {
  const rest = v => at(3, { state: 'away', held: true, ...v }), stood = i => i / (book.pull.length - 1), from = card => { const mine = acting(book); mine.step(rest({ card }), on, [{ e: 'grab' }]); return film(mine, 9, rest({ card }), on, [{ e: 'freeze', how: 'held' }]) }
  assert.deepEqual(from(stood(5)), [[63, 4], [12, 1], [14, 1], [16, 3]])
  assert.deepEqual(from(stood(8)), [[63, 4], [12, 1], [16, 1], [19, 3]])
  for (const i of [1, 2]) assert.deepEqual(from(stood(i)), [[63, 4], [book.pull[i], 5]])
  const mine = acting(book); mine.step(rest({ card: 0.6 }), on, [{ e: 'grab' }]); film(mine, 4, rest({ card: 0.6 }), on, [{ e: 'freeze', how: 'held' }])
  assert.equal(mine.step(rest({ card: 0.63 }), on, []).right, book.pull[5])
})

test('hands that touch: the left one lies over the right one where the table says so', () => {
  const mine = acting(book); mine.step(at(1, { held: true, card: 0.5 }), on, []); assert.equal(mine.step(at(1), far, []).front, 'right')
  const show = []; for (let i = 0; i < 17 * BEAT; i++) show.push(mine.step(at(1, { phase: 'show' }), far, i ? [] : [{ e: 'show', result: 'win', beaten: true }]))
  const pairs = new Set(show.filter(h => h.front === 'left').map(h => `${h.right} ${h.left}`)); assert.deepEqual([...pairs], ['75 76', '77 78', '79 78', '80 78'])
})
