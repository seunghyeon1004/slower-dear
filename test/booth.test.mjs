// What the booth relies on: a ranking that is right, starts anew at midnight and survives nonsense, and a last word that is true.
import test from 'node:test'
import assert from 'node:assert/strict'
import { TUNE } from '../src/rules.js'
import { board } from '../src/board.js'
import { ending, reel } from '../src/film.js'
import { BEAT } from '../src/sister.js'
import { visit } from '../src/visit.js'
import { kinds, after, never } from '../tools/bots.mjs'
import { packed, run } from '../tools/reader.mjs'

const table = await packed()
const shelf = () => { const kept = new Map(); return { getItem: key => kept.get(key) ?? null, setItem: (key, text) => { kept.set(key, text) } } }

test('the ranking knows your place, counts the guests, and is empty after midnight', () => {
  let hour = new Date(2026, 11, 26, 23, 59)
  const store = shelf(), today = board(store, () => hour)
  assert.deepEqual([[40, 50], [41, 90], [40, 40], [5, 10]].map(([score, time]) => today.add({ score, time, beat: 1 })), [1, 1, 2, 4])
  assert.deepEqual(today.read().runs.map(r => r.guest), [2, 3, 1, 4])
  hour = new Date(2026, 11, 27, 0, 1)
  assert.equal(today.read().runs.length, 0)
  assert.equal(today.add({ score: 1, time: 1, beat: 1 }), 1); assert.equal(today.read().guests, 1)
  store.setItem('slower-dear today', '{'); assert.equal(today.read().runs.length, 0)
})

test('what she says at the end is true, and only who keeps something gets a place', () => {
  const ends = new Set()
  for (let seed = 1; seed <= 60; seed++) for (const stand of [after(1), after(3), never]) {
    const said = new Set(), entered = []
    const r = run({ ...kinds.sharpSaver, stand }, seed, { ...table, enter: sum => { entered.push(sum.score); return 3 }, toTheEnd: true, each: p => p.lines.forEach(line => said.add(line)) })
    ends.add(r.end); assert.ok(said.has(r.cheats === 1 ? 'YOU CHEATED ONCE.' : r.cheats ? `YOU CHEATED ${r.cheats} TIMES.` : 'YOU NEVER CHEATED.'), [...said].join(' '))
    assert.ok(said.has(r.cheats === 1 ? 'WE SAW IT.' : r.cheats ? `WE SAW ${r.cheats}.` : 'ARE YOU ILL, DEAR?')); assert.equal(said.has('3RD TODAY'), r.score > 0); assert.deepEqual(entered, r.score ? [r.score] : [])
  }
  assert.deepEqual([...ends].sort(), ['all', 'out', 'up'])
})

test('whoever reaches the last sister and has cheated is asked one more thing, after her count and never together with it, and nobody else is', () => {
  const asked = nines => ['WHO GAVE YOU', nines].join(' '), seen = new Set(), all = [...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(seed => [seed, 0]), ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(seed => [seed, 3])]
  for (const kind of ['saver', 'honest', 'careful']) for (const [seed, from] of all) for (const stand of [after(1), never]) {
    const twelfths = new Map(); let longest = 0
    const r = run({ ...kinds[kind], stand }, seed, { ...table, from, toTheEnd: true, each: (p, s, v, guest) => { longest = guest.seconds; if (p.film === 'end' && !guest.film) { const text = p.lines.join(' '); twelfths.set(text, (twelfths.get(text) ?? 0) + 1 / BEAT) } } })
    const many = Math.min(2, r.cheats), long = r.met === 4, count = ['YOU NEVER CHEATED.', 'YOU CHEATED ONCE.', `YOU CHEATED ${r.cheats} TIMES.`][many], where = `${kind} ${seed} from ${from}: ${r.met} met, ${r.cheats} cheats`
    const hers = `${count} ${['ARE YOU ILL, DEAR?', 'WE SAW IT.', `WE SAW ${r.cheats}.`][many]}`, question = asked(['', 'THE NINE?', 'THE NINES?'][many]), words = [...twelfths.keys()].filter(text => text && !/TANGERINE|NEXT ONE/.test(text)); seen.add(`${long ? 'long' : 'early'} ${many}`)
    assert.deepEqual(words, [`${count} `, hers, ...(long && many ? [question] : [])], where)
    assert.equal(Math.round(twelfths.get(`${count} `) + twelfths.get(hers)), long && many ? 34 : 40, where); if (long && many) assert.equal(Math.round(twelfths.get(question)), 20, where)
    assert.ok(longest < 180, `${where}: ${longest} seconds`)
  }
  assert.deepEqual([...seen].sort(), ['early 0', 'early 1', 'early 2', 'long 0', 'long 1', 'long 2'])
})

test('one lesson at a time, in order, each gone for good once it is done, and none after the second sister', () => {
  const order = ['PULL', 'DON\'T MOVE', 'LET GO!', 'flick']
  for (const kind of ['saver', 'first', 'novice']) for (let seed = 1; seed <= 60; seed++) {
    let far = 0; const seen = new Set()
    run({ ...kinds[kind], stand: never }, seed, { ...table, each: (p, s, v) => {
      if (v.phase !== 'play') return
      const lesson = p.tap?.at === 'flick' ? 'flick' : p.word
      if (v.sister > 1) { assert.equal(p.word, ''); if (p.tap) { assert.equal(p.tap.at, 'accuse'); assert.equal(v.sister, 2) } return }
      if (!lesson) return
      assert.ok(order.indexOf(lesson) >= far, `${kind} ${seed}: ${lesson} after ${order[far]}`); far = order.indexOf(lesson); seen.add(lesson)
    } })
    assert.ok(seen.has('PULL') && seen.has('DON\'T MOVE'), `${kind} ${seed}: ${[...seen].join(' ')}`)
  }
  assert.equal(TUNE.sisters.chance.findIndex(c => c > 0), 2)
})

test('whoever has met the last sister sees the long end, won or lost, everybody else the short one, and a press goes to its words before it goes past them', () => {
  const seen = {}
  for (let seed = 1; seed <= 60; seed++) for (const stand of [after(1), after(3), never]) {
    const words = new Set(), lines = new Set(); let first = null, films = 0, was = null
    const r = run({ ...kinds.sharpSaver, stand }, seed, { ...table, toTheEnd: true, each: (p, s, v, guest) => {
      if (guest.film?.final && guest.film !== was) { films++; first = guest.seconds }
      if (guest.film) was = guest.film
      if (v.phase === 'over') { p.say.forEach(([text]) => words.add(text)); p.lines.forEach(text => lines.add(text)) }
    } })
    const kind = r.met < 4 ? 'early' : r.end === 'all' ? 'won' : 'lost'; seen[kind] = (seen[kind] ?? 0) + 1
    assert.equal(films, 1, `${seed} ${kind}`); assert.ok(first > 0)
    assert.deepEqual([...words], kind === 'early' ? ['WHOSE HAND?'] : ['SIXTY YEARS', 'ALREADY?', 'SLOWER, DEAR.'])
    assert.equal(lines.has('DON\'T TELL THE NEXT ONE.'), kind !== 'early')
  }
  assert.ok(seen.early && seen.won && seen.lost, JSON.stringify(seen))
  for (const [name, twelfths] of [['early', 48], ['lost', 116], ['won', 134]]) {
    const film = reel(ending(table.films, { met: name === 'early' ? 1 : 4, end: name === 'won' ? 'all' : 'out' })); let steps = 0
    assert.equal(film.shots.map(shot => shot.hold).reduce((sum, hold) => sum + hold), twelfths)
    while (!film.shot.say) { film.step(true); assert.ok(++steps < 30, `${name}: the words come late`) }
    film.step(true); assert.ok(film.done)
    // Four hands push a nine under your deck, each on her own table, and the last one stays
    assert.deepEqual(film.shots.filter(shot => shot.act === 'home').map(shot => [shot.over[0][0].split('/').at(-1), shot.hold]), name === 'early' ? [] : [['T_out', 7], ['T0', 2], ['T2', 2], ['T3', 3], ['L0', 3], ['L2', 2], ['L3', 3], ['C0', 3], ['C2', 2], ['C3', 2], ['Q0', 3], ['Q1', 2], ['Q2', 2], ['Q3', 9]])
    if (name === 'early') assert.deepEqual(film.shots.map(shot => shot.hold), [2, 1, 1, 12, 3, 9, 20])
  }
})

test('one piece of advice before the first hand: two seconds, and a press is enough', () => {
  for (const [press, least, most] of [[false, 1.95, 2.05], [true, 0.5, 0.6]]) {
    const guest = visit(5, table); let n = 0
    do guest.step({ x: 900, y: 500 + n % 2, down: press && n > 31 }); while (guest.film && ++n < 300)
    assert.ok(n / 60 > least && n / 60 < most, `${n / 60}`); assert.equal(guest.seen.hand, 0); assert.ok(guest.seen.t < 0.05)
  }
  const later = visit(5, { ...table, from: 2 }); later.step({ x: 900, y: 500, down: false }); assert.equal(later.film, null)
})
