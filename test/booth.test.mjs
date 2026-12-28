// What the booth relies on: a ranking that is right, starts anew at midnight and survives nonsense, and a last word that is true.
import test from 'node:test'
import assert from 'node:assert/strict'
import { AT, TUNE } from '../src/rules.js'
import { board, stillest } from '../src/board.js'
import { ending, reel } from '../src/film.js'
import { BEAT } from '../src/sister.js'
import { visit } from '../src/visit.js'
import { kinds, after, held, never, player, pupil } from '../tools/bots.mjs'
import { eyes, packed, run } from '../tools/reader.mjs'

const table = await packed()
const shelf = () => { const kept = new Map(); return { getItem: key => kept.get(key) ?? null, setItem: (key, text) => { kept.set(key, text) } } }

test('the ranking knows your place, counts the guests, and is empty after midnight', () => {
  let hour = new Date(2026, 11, 26, 23, 59)
  const store = shelf(), today = board(store, () => hour)
  assert.deepEqual([[40, 50], [41, 90], [40, 40], [5, 10]].map(([score, time]) => today.add({ score, time, beat: 1, still: 0 }).place), [1, 1, 2, 4])
  assert.deepEqual([[41, 95], [41, 80], [3, 1]].map(([score, time]) => today.add({ score, time, beat: 1, still: 0 }).tied), [true, false, false], 'with the same number the quicker one is first, and only the slower one is told why')
  assert.deepEqual(today.read().runs.map(r => r.guest), [6, 2, 5, 3, 1, 4, 7])
  hour = new Date(2026, 11, 27, 0, 1)
  assert.equal(today.read().runs.length, 0)
  assert.deepEqual(today.add({ score: 1, time: 1, beat: 1, still: 0 }), { guest: 1, place: 1, tied: false }); assert.equal(today.read().guests, 1)
  store.setItem('slower-dear today', '{'); assert.equal(today.read().runs.length, 0)
})

test('who has kept still for longest is known by tenths of a second, whoever was first keeps it, and who never did is not named', () => {
  const today = board(shelf()), add = (score, still) => today.add({ score, time: 1, beat: 1, still }), name = () => stillest(today.read().runs)?.guest
  add(50, 0); assert.equal(name(), undefined); add(1, 1.24); assert.equal(name(), 2); add(9, 1.2); assert.equal(name(), 2); add(2, 1.31); assert.equal(name(), 4); assert.equal(stillest(today.read().runs).still, 1.3)
})

/** @type {[number, string][]} */
const PLACES = [[2, '2ND'], [3, '3RD'], [4, '4TH'], [11, '11TH'], [12, '12TH'], [13, '13TH'], [21, '21ST'], [99, '99TH'], [100, '100TH'], [101, '101ST'], [111, '111TH']]
test('what she says at the end is true, nobody leaves with nothing, and every run is written down with the number that stands on the screen', () => {
  const ends = new Set()
  for (let seed = 1; seed <= 60; seed++) for (const stand of [after(1), after(3), never]) {
    const said = new Set(), entered = [], kind = ['sharpSaver', 'careful', 'honest'][seed % 3], [place, nth] = PLACES[seed % PLACES.length]
    const r = run({ ...kinds[kind], stand }, seed, { ...table, enter: sum => { entered.push(sum.score); return { guest: 17, place: PLACES[seed % PLACES.length][0] } }, toTheEnd: true, each: p => { for (const line of [...p.lines, ...p.say.map(([text]) => text)]) said.add(line) } })
    ends.add(r.end); assert.ok(said.has(r.cheats === 1 ? 'YOU CHEATED ONCE.' : r.cheats ? `YOU CHEATED ${r.cheats} TIMES.` : 'YOU NEVER CHEATED.'), [...said].join(' '))
    assert.ok(said.has(r.cheats === 1 ? 'WE SAW IT.' : r.cheats ? `WE SAW ${r.cheats}.` : 'ARE YOU ILL, DEAR?')); 
    const has = text => assert.ok(said.has(text), `${kind} ${seed}: no ${text} in ${[...said].join(', ')}`), long = r.met === 4, kept = r.score || Math.max(1, r.cheats), gift = r.cheats ? r.cheats > 1 ? `TAKE ${r.cheats}, DEAR.` : 'TAKE ONE, DEAR.' : 'TAKE ONE.'
    assert.deepEqual(entered, [kept]); assert.equal([...said].some(text => text.startsWith('TAKE')), !r.score); if (!r.score) has(gift)
    if (long) has(`GUEST 17 - ${nth} TODAY`); else { has('GUEST 17'); has(`BEAT ${r.beat} OF 4`); has(place < 100 ? `${nth} TODAY` : nth) }
    if (r.score || !long) has(`${kept} TANGERINE${kept > 1 ? 'S' : ''}`)
  }
  assert.deepEqual([...ends].sort(), ['all', 'out', 'up'])
})

test('whoever reaches the last sister and has cheated is asked one more thing, after her count and never together with it, and nobody else is', () => {
  const asked = nines => ['WHO GAVE YOU', nines].join(' '), seen = new Set(), all = [...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(seed => [seed, 0]), ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(seed => [seed, 3]), [1, 1], [2, 1]]
  for (const kind of ['saver', 'honest', 'careful']) for (const [seed, from] of all) for (const stand of [after(1), never]) {
    const twelfths = new Map(); let longest = 0
    const r = run({ ...kinds[kind], stand }, seed, { ...table, from, toTheEnd: true, each: (p, s, v, guest) => { longest = guest.seconds; if (p.film === 'end' && !guest.film) { const text = p.lines.join(' '); twelfths.set(text, (twelfths.get(text) ?? 0) + 1 / BEAT) } } })
    const many = Math.min(2, r.cheats), long = r.met === 4, count = ['YOU NEVER CHEATED.', 'YOU CHEATED ONCE.', `YOU CHEATED ${r.cheats} TIMES.`][many], where = `${kind} ${seed} from ${from}: ${r.met} met, ${r.cheats} cheats`
    const hers = `${count} ${['ARE YOU ILL, DEAR?', 'WE SAW IT.', `WE SAW ${r.cheats}.`][many]}`, question = asked(['', 'THE NINE?', 'THE NINES?'][many]), words = [...twelfths.keys()].filter(text => text && !/GUEST|NEXT ONE/.test(text)), gives = !r.score && !long; seen.add(`${long ? 'long' : 'early'} ${many}`)
    assert.deepEqual(words, [`${count} `, hers, ...(long && many ? [question] : []), ...(gives ? [words.at(-1)] : [])], where); if (gives) { assert.match(words.at(-1), /^TAKE/); assert.equal(Math.round(twelfths.get(words.at(-1))), 24, where) }
    assert.equal(Math.round(twelfths.get(`${count} `) + twelfths.get(hers)), long && many || gives ? 34 : 40, where); if (long && many) assert.equal(Math.round(twelfths.get(question)), 20, where)
    assert.ok(longest < 180, `${where}: ${longest} seconds`)
  }
  assert.deepEqual([...seen].sort(), ['early 0', 'early 1', 'early 2', 'long 0', 'long 1', 'long 2'])
})

test('one lesson at a time, each gone for good once it is done, and none after the second sister', () => {
  const after = { 'DON\'T MOVE': ['PULL'], 'LET GO!': ['PULL', 'DON\'T MOVE'] }   // what never comes back once it has gone this far
  for (const kind of ['saver', 'first', 'novice']) for (let seed = 1; seed <= 60; seed++) {
    const seen = new Set(), gone = new Set(); let got = false
    run({ ...kinds[kind], stand: never }, seed, { ...table, each: (p, s, v, guest) => {
      if (guest.events.some(e => e.e === 'got')) got = true
      if (v.phase !== 'play') return
      const lesson = p.word
      if (v.sister > 1) { assert.ok(['', 'SHE CHEATS!', 'PULL NOW!'].includes(p.word), p.word); assert.equal(p.word === 'PULL NOW!' && !v.ashamed, false); if (p.tap?.at === 'accuse') { assert.equal(p.word, 'SHE CHEATS!'); assert.equal(v.sister, 2) } return }
      if (!lesson) return
      assert.ok(!gone.has(lesson) && !(got && lesson === 'PULL'), `${kind} ${seed}: ${lesson} comes back`); seen.add(lesson)
      if (lesson === 'LET GO!') for (const old of after[lesson]) if (old !== 'PULL') gone.add(old)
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
      if (v.phase === 'over') { if (guest.film) p.say.forEach(([text]) => words.add(text)); p.lines.forEach(text => lines.add(text)) }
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

test('who only does what the screen says, slowly, wins both lessons, and every word has its time. So does who plays by holding, with less motion and words of its own', () => {
  for (let seed = 1; seed <= 120; seed++) for (const hold of [false, true]) {
    const [PULL, STILL, LET] = hold ? ['PRESS', 'DON\'T PRESS', 'MOVE AWAY!'] : ['PULL', 'DON\'T MOVE', 'LET GO!'], guest = visit(seed, { ...table, hold, calm: hold }), won = [], spans = []; let i = { x: 900, y: 700, down: false }, shut = 0, since = -1; guest.step(i)
    const person = pupil(seed, () => guest.scene, hold), bot = hold ? held(person) : person
    for (let n = 0; n < 60 * 60 && won.length < 2; n++) {
      i = bot(guest.run); guest.step(i); const p = guest.scene, text = guest.film ? p.say.map(([line]) => line).join(' ') : p.word || (p.shows ? 'hand' : '')
      if (spans.at(-1)?.text !== text) spans.push({ text, steps: 0 }); spans.at(-1).steps++
      if (text === STILL && guest.seen.stare && !guest.seen.chew) shut++
      if (since >= 0) since++
      for (const e of guest.events) {
        if (e.e === 'got') since = 0
        if (e.e === 'show') { assert.ok(since >= 0 && since <= 12 * BEAT + 1, `seed ${seed}: ${since} steps between the nine and the cards`); since = -1 }
        if (e.e === 'show' || e.e === 'caught') won.push(e.result ?? 'caught')
      }
    }
    assert.deepEqual(won, ['win', 'win'], `seed ${seed} hold ${hold}`)
    const told = spans.filter(({ text }) => text), at = text => told.find(span => span.text === text)
    assert.deepEqual(told.map(({ text }) => text), ['HIGH CARD WINS', PULL, 'YOU WIN', 'NEVER WATCH YOUR OWN HAND.', 'WATCH HER MOUTH', `HER MOUTH STOPS? ${LET}`, 'hand', STILL, LET, 'SAFE', 'hand'], `seed ${seed} hold ${hold}`)
    assert.ok(at(STILL).steps >= 14 * BEAT && at('SAFE').steps === 10 * BEAT, `seed ${seed}: ${JSON.stringify(told)}`)
    assert.ok(spans[spans.indexOf(at(STILL)) + 1] === at(LET) && shut === 6 * BEAT, `seed ${seed}: when her mouth stops, nothing else changes for six twelfths, not ${shut} steps`)
  }
})

test('under our own hand the nine stays in the deck, whatever the small hand shows', () => {
  const /** @type {any} */ hands = table.hands; let shown = 0, alone = 0
  for (let seed = 1; seed <= 20; seed++) for (const calm of [false, true]) {
    const guest = visit(seed, { ...table, calm }), away = { x: 900, y: 700, down: false }, on = { ...AT.card, down: false }
    for (let n = 0; n < 60 * 14; n++) {                                                       // a guest who comes to the card and goes away again, at every moment of the small hand
      guest.step(Math.floor(n / (37 + seed)) % 2 ? on : away); const p = guest.scene; if (guest.film || !p.shows) continue
      if (hands.feel.right.some(([n]) => n === p.right)) { assert.ok(p.lead < 0 && p.out === 0, `seed ${seed} after ${n} steps: ${p.lead} px`); if (p.tap) shown++ } else if (p.lead > 0) alone++
    }
  }
  assert.ok(shown > 500 && alone > 500, `${shown} ${alone}`)
})

// How long her mouth has been still, in the rules and in the drawing, when the word comes. Later hands give three twelfths
test('her mouth stops before LET GO! comes, by six twelfths in the hand that teaches it', () => {
  const counts = { second: 0, later: 0 }
  for (let seed = 1; seed <= 150; seed++) for (const kind of ['statue', 'pupil', 'first']) for (const from of [0, 1]) {
    const guest = visit(seed, { ...table, from }), see = eyes(table.books, table.hands); let i = { x: 900, y: 700, down: false }, now, still = 0, was = ''; guest.step(i); now = see(guest.scene)
    const bot = kind === 'pupil' ? pupil(seed, () => guest.scene) : player({ ...kinds[kind], stand: never }, seed, () => now)
    for (let n = 0; n < 60 * 40 && guest.run.hand < 3 && !guest.done; n++) {
      i = bot(guest.run); guest.step(i); const p = guest.scene; now = see(p)
      still = guest.seen.stare && !guest.seen.chew && !guest.film && !p.draw.endsWith('_chew') ? still + 1 : 0
      if (p.word === 'LET GO!' && was !== p.word) { const lesson = guest.seen.lesson === 'second'; counts[lesson ? 'second' : 'later']++; assert.ok(still > (lesson ? 6 : 3) * BEAT, `${kind} ${seed} from ${from}: ${still} steps`) }
      was = p.word
    }
  }
  assert.ok(counts.second > 300 && counts.later > 50, JSON.stringify(counts))
})

// Points at her real trick, and then does what `then` says, from the first step of the film on. each: sees every step from there
function caughtAt(from, seed, options, then, each) {
  const guest = visit(seed, { ...table, ...options, from }), away = { x: 900, y: 700, down: false }; let i = away
  for (let n = 0; n < 60 * 9 && !guest.events.some(e => e.e === 'found'); n++) { guest.step(i); const { act } = guest.run; i = act?.real ? { ...AT.hers[act.hand], down: true } : away }
  if (guest.run.n.seen !== 1 || !guest.film) return false
  for (let n = 1, free = 0; n < 60 * 6 && guest.run.hand === 0; n++) { guest.step(then(n, guest)); if (!guest.film) free++; if (each(guest, n, free) === false) break }
  return true
}
test('when the queen has been found out your hand is free in the first drawing after her film, even if it has been on the card with the button down all along', () => {
  for (const hold of [false, true]) for (const comes of [30, 60, 200]) { let found = 0                                     // so many steps after the pointing the button goes down on the card: in the film, or after it
    for (let seed = 1; seed <= 40; seed++) {
      const pull = n => ({ x: AT.card.x + (hold || n < comes ? 0 : 2 * (n - comes)), y: AT.card.y, down: n >= comes })
      if (caughtAt(3, seed, { hold }, pull, (guest, n, free) => { if (free < BEAT || n < comes + BEAT) return true
        assert.ok(guest.seen.ashamed && guest.seen.held && guest.seen.card > 0, `hold ${hold}, comes ${comes}, seed ${seed}`); return false })) found++
    }
    assert.ok(found > 10, `${found}`)
  }
})

const spoken = p => p.say.map(([text]) => text).filter(text => !/^CARDS UP/.test(text)).join(' ')

test('the queen says that she cannot look at you for eight twelfths before the table is free and for ten after, and her eyes stay away for as long as the whole card takes. The champion says nothing', () => {
  let queen = 0, champion = 0
  for (let seed = 1; seed <= 40; seed++) for (const calm of [false, true]) {
    let before = 0, after = 0, away = 0, steps = 0
    const idle = () => ({ x: 900, y: 700, down: false }), was = caughtAt(3, seed, { calm }, idle, (guest, n, free) => {
      const p = guest.scene, text = spoken(p); if (guest.film) steps = n + 1
      if (text) { assert.equal(text, 'I CAN\'T LOOK AT YOU.'); if (free) after++; else { before++; assert.deepEqual([p.draw, p.right, p.left, p.out, p.own > 0], ['10', 1, 2, 0, true]) } }
      if (text && free) assert.ok(['08', '09'].includes(p.draw) && guest.seen.ashamed && ![72, 73, 74, 75, 77, 79, 80, 81].includes(p.right), `${p.draw} ${p.right}`)
      if (guest.seen.ashamed && free) away++; return guest.seen.ashamed })
    if (was) { queen++; assert.deepEqual([steps / BEAT, before / BEAT, after / BEAT], [32, 8, 10]); assert.ok(Math.abs(away / 60 - 3) < 0.04, `${away / 60} seconds`) }
    if (caughtAt(2, seed, { calm }, idle, (guest, n, free) => { assert.equal(spoken(guest.scene), ''); return !free })) champion++
  }
  assert.ok(queen > 20 && champion > 20, `${queen} ${champion}`)
})

test('a drop of sweat that lies on the table before the queen is found out still lies there under her words', () => {
  let drops = 0
  for (let seed = 1; seed <= 60; seed++) { let before = []; run({ ...kinds.sharp, stand: never }, seed, { ...table, from: 3, each: p => { if (p.film !== 'words') before = p.patches; else { assert.deepEqual(p.patches, before, `seed ${seed}`); drops += p.patches.length } } }) }
  assert.ok(drops > 0)
})

test('the first press in that film leads to her words, the second to the table, and only a hand that lies on the card then has hold of it', () => {
  const card = { x: AT.card.x, y: AT.card.y }, pile = { ...AT.pile }, aside = { x: 900, y: 700 }; let tries = 0
  for (let seed = 1; seed <= 40; seed++) for (const [place, holds] of /** @type {[{ x: number, y: number }, boolean][]} */ ([[card, true], [aside, false], [pile, false]])) {
    const words = [], freed = []
    const was = caughtAt(3, seed, {}, n => ({ x: place.x + (n > 60 ? (n - 60) * 2 : 0), y: place.y, down: n >= 40 && n < 44 || n >= 60 }), (guest, n, free) => {   // a press after eight twelfths, and one a third of a second later that stays down
      if (spoken(guest.scene) && !words.length) words.push(n); if (free === 1) freed.push(n)
      if (free === BEAT) { assert.equal(guest.seen.held, holds, `seed ${seed}`); assert.equal(guest.seen.card > 0, holds); assert.equal(guest.run.n.flicks, 0) } return free < BEAT })
    if (was) { tries++; assert.deepEqual([words, freed], [[40], [60]]) }
  }
  assert.ok(tries > 30, `${tries}`)
})

test('who has caught the queen and pulls while her words stand has the nine before she looks, and her words are never seen in the show', () => {
  let tries = 0
  for (let seed = 1; seed <= 40; seed++) for (const late of [0, 10]) { let start = 0, nine = 0                              // so many twelfths after the table is free
    const was = caughtAt(3, seed, {}, (n, guest) => { if (!guest.film && !start) start = n + late * BEAT; const m = start && n >= start ? n - start : -1; return { x: AT.card.x + (m > 0 ? Math.abs((m * 2.5 + 90) % 180 - 90) : 0), y: AT.card.y, down: m >= 0 && !guest.seen.got } }, (guest, n, free) => {
      if (guest.events.some(e => e.e === 'got')) { nine = n; assert.ok(guest.seen.ashamed) } if (guest.seen.phase === 'show') { assert.equal(spoken(guest.scene), ''); assert.equal(guest.seen.result, 'win') } return free < 60 * 5 })
    if (was) { tries++; assert.ok(nine, `seed ${seed}, ${late} twelfths late`) }
  }
  assert.ok(tries > 20, `${tries}`)
})

test('the card before the second hand says the very word that comes in the hand, in both ways of playing and with less motion', () => {
  for (const hold of [false, true]) for (const calm of [false, true]) {
    const guest = visit(5, { ...table, hold, calm }), person = pupil(5, () => guest.scene, hold), bot = hold ? held(person) : person; let i = { x: 900, y: 700, down: false }, card = '', word = ''; guest.step(i)
    for (let n = 0; n < 60 * 40 && !word; n++) { i = bot(guest.run); guest.step(i); const { say, word: now } = guest.scene; if (guest.film && say.some(([text]) => text === 'STOPS?')) card = say.filter(([, , , bright]) => bright).map(([text]) => text).join(' '); if (/!$/.test(now)) word = now }
    assert.equal(word, hold ? 'MOVE AWAY!' : 'LET GO!'); assert.equal(card, word, `hold ${hold}, calm ${calm}`)
  }
})

test('a lost hand says what it has cost for eleven twelfths, and whoever lost nothing is only told who has won', () => {
  let paid = 0, free = 0
  for (let seed = 1; seed <= 60; seed++) for (const from of [0, 1, 2]) { let words = [], pile = 0, spent = 0
    const check = () => { if (!words.length) return
      const [first] = words, steps = words.filter(word => word === first).length; assert.equal(first, spent ? `SHE TAKES ${spent}` : 'SHE WINS', `seed ${seed}`); assert.ok(Math.abs(steps - 11 * BEAT) <= 1, `seed ${seed}: ${steps} steps`); spent ? paid++ : free++; words = [] }
    run({ ...kinds.honest, stand: never }, seed, { ...table, from, each: (p, s, v) => { if (v.phase === 'play') pile = v.pile; if (v.phase === 'show' && v.result === 'lose') { spent = pile; if (p.word) words.push(p.word) } else check() } }); check() }
  assert.ok(paid > 40 && free > 40, `${paid} ${free}`)
})
test('whoever goes on pressing through the end still sees how far they came, for two seconds, and nobody who waits is hurried', () => {
  for (const [every, least, most] of [[6, 24, 26], [1e9, 107, 109]]) {
    const guest = visit(3, { ...table }), still = { x: 0, y: 0, down: false }; let shown = 0, n = 0
    while (!guest.done && n++ < 60 * 200) { guest.step({ ...still, press: guest.run.phase === 'over' && n % every === 0 }); if (guest.scene.say?.some(([line]) => /^BEAT \d OF 4$/.test(line))) shown++ }
    assert.ok(guest.done); assert.ok(shown >= least * BEAT && shown <= most * BEAT + every % 1e9, `${shown} steps`)
  }
})
test('LAST WARNING stands for fourteen twelfths, after a hit, a lower card and an innocent hand, and OUT! for nine after a hit', () => {
  const seen = new Set()
  for (let seed = 1; seed <= 30; seed++) for (const from of [0, 1, 2, 3]) {
    let word = '', steps = 0
    run({ ...kinds.first, stand: never }, seed, { ...table, from, each: (p, s, v, guest) => {
      const now = guest.film ? p.word : ''; if (now === word) { steps++; return }
      if (word) { assert.equal(steps, ({ 'OUT!': 9, 'CAUGHT!': 14 }[word] ?? 14) * BEAT, `${v.name} ${word}`); seen.add(`${v.name} ${word}`) }
      word = now; steps = 1
    } })
  }
  for (let seed = 1; seed <= 60; seed++) { // who never cheats loses by the cards alone
    let steps = 0, all = 0; run({ ...kinds.honest, stand: never }, seed, { ...table, each: (p, s, v) => { if (v.phase === 'show' && p.word === 'LAST WARNING') steps++; else if (steps) { assert.ok(Math.abs(steps - 14 * BEAT) <= 1, `seed ${seed}: ${steps} steps`); steps = 0; all++ } } }); assert.equal(all, 1, `seed ${seed}`)
  }
  let blamed = 0; for (let seed = 1; seed <= 60; seed++) { // and who points at every hand soon points at an innocent one
    let steps = 0; run({ ...kinds.blind, stand: never }, seed, { ...table, from: 2, each: (p, s, v) => { if (v.phase === 'wrong' && p.word === 'LAST WARNING') steps++; else if (steps) { assert.ok(Math.abs(steps - 14 * BEAT) <= 1, `seed ${seed}: ${steps} steps`); steps = 0; blamed++ } } })
  }
  assert.ok(blamed > 20, `${blamed}`)
  for (const what of ['tiny LAST WARNING', ...['laugh', 'champion', 'queen'].flatMap(name => [`${name} LAST WARNING`, `${name} OUT!`])]) assert.ok(seen.has(what), what)   // tiny alone hardly ever throws anybody out
})

test('before the second hand she shows what to watch: she looks at you, chews, and her mouth goes still. With less motion half as fast', () => {
  const { stops, between } = table.books.tiny, [{ at, chew }] = stops, [[way]] = between[0]
  for (const [calm, bite] of [[false, 1], [true, 2]]) {
    const guest = visit(5, { ...table, calm }), shots = []; let i = { x: 900, y: 700, down: false }
    const person = pupil(5, () => guest.scene); guest.step(i)
    while (guest.run.hand < 1 || !guest.film) { i = person(); guest.step(i) }
    while (guest.film) { const { draw, say } = guest.scene, line = [draw, say.map(([text]) => text).join(' ')]; if (`${shots.at(-1)?.[0]}` !== `${line}`) shots.push([line, 0]); shots.at(-1)[1]++; guest.step({ ...i, down: false }) }
    const [first, ...rest] = shots.map(([[draw, say], steps]) => [draw, say, steps / BEAT]); assert.equal(first[1], 'NEVER WATCH YOUR OWN HAND.'); assert.ok(Math.abs(first[2] - 24) < 0.5)
    const chews = rest.slice(1, -3), last = rest.at(-3)
    assert.deepEqual([rest[0], ...rest.slice(-2)], [[way, 'WATCH HER MOUTH', 2], [at, 'HER MOUTH STOPS? LET GO!', 14], [way, '', 2]])
    assert.ok(chews.every(([draw, say, long], n) => draw === (n % 2 ? at : chew) && say === 'WATCH HER MOUTH' && long === bite), JSON.stringify(chews))
    assert.equal(last[0], at); assert.equal(last[2], calm ? 4 : 5); assert.equal([...chews, last].reduce((sum, [, , long]) => sum + long, 0), 18)
  }
})

// Whoever presses at once and all the time: when does each sentence give way?
test('the first sentence before the second hand can be pressed away after one second, the second only when one has had time to read what her still mouth means', () => {
  const guest = visit(5, table), person = pupil(5, () => guest.scene); let i = { x: 900, y: 700, down: false }, n = 0; guest.step(i); const said = {}
  while (guest.run.hand < 1 || !guest.film) { i = person(); guest.step(i) }
  while (guest.film) { const text = guest.scene.say.map(([line]) => line).join(' '); said[text] = (said[text] ?? 0) + 1; guest.step({ x: 900, y: 500, down: n++ % 2 === 0 }) }
  assert.ok(Math.abs(said['NEVER WATCH YOUR OWN HAND.'] - 12 * BEAT) <= 2 && Math.abs(said['WATCH HER MOUTH'] - 20 * BEAT) <= 2 && Math.abs(said['HER MOUTH STOPS? LET GO!'] - 4 * BEAT) <= 2 && said[''] <= 2 * BEAT, JSON.stringify(said))
})

test('one sentence before the first hand: two seconds, and a press is enough after one', () => {
  for (const [press, least, most] of [[false, 1.95, 2.05], [true, 0.98, 1.05]]) {
    const guest = visit(5, table); let n = 0
    do guest.step({ x: 900, y: 500 + n % 2, down: press && n % 4 > 1 }); while (guest.film && ++n < 300)
    assert.ok(n / 60 > least && n / 60 < most, `${n / 60}`); assert.equal(guest.seen.hand, 0); assert.ok(guest.seen.t < 0.05)
  }
  const later = visit(5, { ...table, from: 2 }); later.step({ x: 900, y: 500, down: false }); assert.equal(later.film, null)
})
