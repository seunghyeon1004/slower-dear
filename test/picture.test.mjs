// What she shows is what she does. Checked on whole runs, step by step, with the books that were packed from the real drawings.
import test from 'node:test'
import assert from 'node:assert/strict'
import { TUNE } from '../src/rules.js'
import { BEAT } from '../src/sister.js'
import { kinds, never } from '../tools/bots.mjs'
import { packed, run } from '../tools/reader.mjs'

const { sheets, books, poses, sprites, from } = await packed(), table = { books, poses, from }
const plain = draw => draw.replace(/_.*/, '')

function watch(each, seeds = 40) { // every kind of player, every step
  for (const kind of ['reader', 'sharpSaver', 'statue', 'careful', 'timer', 'pointer']) for (let seed = 1; seed <= seeds; seed++) {
    let last = null
    run({ ...kinds[kind], stand: never }, seed, { ...table, each: (p, s, v) => { each(p, v, last, `${kind} ${seed} at ${v.t.toFixed(2)}: ${p.name} ${v.state} shows ${p.draw}`); last = { p, v } } })
  }
}

test('in a stare her eyes are on you, and her jaw goes only while the rules let it', () => {
  let stare = 0
  watch((p, v, last, where) => {
    const book = books[p.name]
    stare = v.phase === 'play' && v.stare ? stare + 1 : 0
    if (!stare) return
    if (stare > 1) assert.ok(![book.away, book.bite].includes(plain(p.draw)), where)
    if (stare > 4 * BEAT) assert.ok(book.stops.some(s => s.at === plain(p.draw)) || book.between.flat().some(([n]) => n === p.draw), where)
    if (!v.chew) assert.doesNotMatch(p.draw, /_chew/, where)
  })
})

test('a lie is a head turned away that does not chew, and nothing else is', () => {
  let lies = 0, bites = 0
  watch((p, v, last, where) => {
    const book = books[p.name]
    if (v.phase !== 'play' || v.state !== 'away' || v.blink) return
    if (!v.chew) { lies++; assert.notEqual(plain(p.draw), book.bite, where) } else if (plain(p.draw) === book.bite) bites++
  })
  assert.ok(lies > 100 && bites > 1000, `${lies} steps of lies, ${bites} of bites`)
})

test('the stick is on your wrist a quarter of a second after she caught you, to the step', () => {
  let since = -1, hits = 0
  watch((p, v, last) => {
    since = v.phase === 'ouch' ? since + 1 : -1
    if (v.phase === 'ouch' && p.hit === 0 && last.p.hit < 0) { hits++; assert.equal(since, books[p.name].contact * BEAT); assert.equal(since / 60, 0.25) }
  })
  assert.ok(hits > 100)
})

test('every drawing and every pose that is asked for is there, or its plain one is', () => {
  watch((p, v, last, where) => {
    assert.ok(sheets[p.name].sprites[p.draw] || sheets[p.name].sprites[plain(p.draw)], where)
    for (const hand of [p.left, p.right]) assert.ok(poses[hand.pose], `${where}, hand ${hand.pose}`)
    if (p.point) assert.ok(sprites[p.point], where)
  }, 15)
})

test('the picture is enough to win, at every table: who sees nothing else comes near the one who is told the rules', () => {
  for (const kind of ['reader', 'sharpSaver']) for (let sis = from; sis < TUNE.sisters.name.length; sis++) {
    const share = told => { let n = 0; for (let seed = 1; seed <= 120; seed++) n += run({ ...kinds[kind], stand: never }, seed, { ...table, from: sis, told }).beat > sis; return n / 120 }
    const sees = share(false), knows = share(true); assert.ok(sees > 0.6 * knows, `${kind}, ${TUNE.sisters.name[sis]}: ${sees} of ${knows}`)
  }
  for (let seed = 1; seed <= 100; seed++) assert.ok(run({ ...kinds.timer, stand: never }, seed, table).beat < 3)
})
