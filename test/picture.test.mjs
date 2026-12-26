// What she shows is what she does. Checked on whole runs, step by step, with the books that were packed from the real drawings.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TUNE } from '../src/rules.js'
import { BEAT } from '../src/sister.js'
import { kinds, never } from '../tools/bots.mjs'
import { director, reel } from '../src/film.js'
import { packed, run } from '../tools/reader.mjs'

const table = await packed(), { sheets, books, hands, from } = table
const plain = draw => draw.replace(/_.*/, '')

function watch(each, seeds = 40) { // every kind of player, every step
  for (const kind of ['reader', 'sharpSaver', 'statue', 'careful', 'timer', 'pointer']) for (let seed = 1; seed <= seeds; seed++) {
    let last = null
    run({ ...kinds[kind], stand: never }, seed, { ...table, each: (p, s, v, guest) => { each(p, v, last, `${kind} ${seed} at ${v.t.toFixed(2)}: ${p.name} ${v.state} shows ${p.draw}`, guest); last = { p, v } } })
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
  watch((p, v, last, where, guest) => {
    since = guest.events.some(e => e.e === 'caught') ? 0 : guest.film ? since + 1 : -1
    if (p.film === 'strike' && last.p.film !== 'strike') { hits++; assert.equal(p.draw, books[p.name].contact, where); assert.equal(since / 60, 0.25) }
  })
  assert.ok(hits > 100)
})

test('while a film runs the rules wait, and it always gives them back', () => {
  const names = new Set()
  for (let seed = 1; seed <= 60; seed++) {
    let frozen = null
    run({ ...kinds.sharpSaver, stand: never }, seed, { ...table, turn: seed, toTheEnd: true, each: (p, s, v, guest) => {
      if (guest.film && frozen !== null) assert.equal(s.t, frozen)
      frozen = guest.film ? s.t : null
      if (guest.film) names.add(p.film)
      for (const [piece] of p.over) assert.ok(table.pieces[piece], piece)
    } })
  }
  for (const act of ['strike', 'you', 'nine', 'freeze', 'pull', 'story', 'turn', 'landing', 'caught looking', 'home', 'photo', 'word']) assert.ok(names.has(act), `${act} was never shown`)
})

test('a press jumps to the light, or to the end, and never into the hit', () => {
  const direct = director(table.films), press = film => { const r = reel(film); let n = 0; while (!r.done) { r.step(true); n++; assert.ok(n < 999) } return n }
  for (const name of TUNE.sisters.name) assert.ok(press(direct([{ e: 'caught' }], { name })) >= 8 * BEAT)
  const change = direct([{ e: 'sister', index: 1, name: 'laugh' }], {}), r = reel(change); while (r.beat < change.free) r.step(false)
  r.step(true); assert.equal(r.shot.act, 'turn')
})

test('every drawing that is asked for is there, or its plain one is, and of our hands every one with its shadow', () => {
  watch((p, v, last, where) => {
    assert.ok(sheets[p.name].sprites[p.draw] || sheets[p.name].sprites[plain(p.draw)], where)
    for (const hand of [p.left, p.right]) if (hand) assert.ok(hands.sprites[`${p.name} ${hand}`] && hands.sprites[`shadow ${hand}`], `${where}, hand ${hand}`)
    for (const drop of p.patches) assert.ok(hands.sprites[`${p.name} ${drop}`], `${where}, ${drop}`)
  }, 15)
})

test('the picture is enough to win, at every table: who sees nothing else comes near the one who is told the rules', () => {
  for (const kind of ['reader', 'sharpSaver']) for (let sis = from; sis < TUNE.sisters.name.length; sis++) {
    const share = told => { let n = 0; for (let seed = 1; seed <= 200; seed++) n += run({ ...kinds[kind], stand: never }, seed, { ...table, from: sis, told }).beat > sis; return n / 200 }
    const sees = share(false), knows = share(true); assert.ok(sees > 0.5 * knows, `${kind}, ${TUNE.sisters.name[sis]}: ${sees} of ${knows}`)
  }
  for (let seed = 1; seed <= 100; seed++) assert.ok(run({ ...kinds.timer, stand: never }, seed, table).beat < 3)
})

test('the few drawings that the code itself asks for by name are in the box', () => {
  const { sprites } = JSON.parse(readFileSync(new URL('../assets/films.json', import.meta.url), 'utf8'))
  for (const file of ['film', 'picture', 'today']) for (const [, name] of readFileSync(new URL(`../src/${file}.js`, import.meta.url), 'utf8').matchAll(/'((?:cutins|story)\/[^']*)'/g)) assert.ok(sprites[name], `${file}.js wants ${name}`)
})

test('every film has its sounds, they all lie in the box, and each ends with its film', () => {
  const kit = JSON.parse(readFileSync(new URL('../assets/sounds.json', import.meta.url), 'utf8'))
  for (const [name, film] of Object.entries(table.films)) {
    const long = film.shots.reduce((sum, shot) => sum + shot.hold, 0) / 12
    assert.ok(film.cues.length, `${name} is silent`)
    for (const cue of film.cues) { assert.ok(kit.files.includes(cue.play), `${name}: ${cue.play}`); assert.ok(cue.after < long, `${name}: ${cue.play} after the end`) }
  }
  for (const cue of kit.play.card) assert.ok(kit.files.includes(cue.play))
  // Whoever has met the last sister: nothing sounds while the photograph lies open, and with the line comes a tune
  for (const name of ['end-lost', 'end-won']) {
    const { shots, cues, beds } = table.films[name], line = shots.findIndex(shot => shot.act === 'word'), from = i => shots.slice(0, i).reduce((sum, shot) => sum + shot.hold, 0) / 12
    const open = from(line - 1), back = from(line), steam = s => beds.steam.some(([a, b]) => s > a && s < b)
    assert.ok(!steam(open + 0.05) && !steam(back - 0.05) && steam(back + 0.05), name)
    assert.ok(cues.every(cue => cue.after < open && !(cue.after + cue.cut > open + 0.02) || cue.after > back - 0.02), name); assert.ok(cues.some(cue => Math.abs(cue.after - back) < 0.02), `${name}: no tune with the line`)
  }
})

// What the numbers in TUNE are for. All of it seen through the picture, films included. These may fail after a change of TUNE, and then the change was a bad one
test('one in four meets the queen, and she is the one who is hard: who reads her beats all four in 17 to 21 of 100, a little less without flicking and a little more with it. Flicking at random makes you worse than not flicking at all, and nine runs in ten are over after 100 seconds', () => {
  const many = (kind, more = {}, length = 300) => Array.from({ length }, (_, i) => run({ ...kinds[kind], ...more }, i + 1, table)), mean = (l, f) => l.reduce((sum, r) => sum + f(r), 0) / l.length
  const good = many('saver', { stand: never }, 1200), beats = n => good.filter(r => r.beat > n).length / good.filter(r => r.beat >= n).length, [champion, queen] = [beats(2), beats(3)]
  const [first, second] = ['first', 'novice'].map(kind => many(kind, { stand: never })), met = runs => mean(runs, r => +(r.beat > 2)), all = mean(good, r => +(r.end === 'all'))
  assert.ok(met(first) >= 0.2 && met(second) >= 0.25, `meets the queen: in the first run ${met(first)}, in the second ${met(second)}`); assert.ok(mean(first, r => +(r.beat > 0)) >= 0.8)
  const plain = mean(many('reader', { stand: never }, 1200), r => +(r.end === 'all')), middle = (all + plain) / 2
  assert.ok(queen < champion / 2, `beats the champion ${champion}, the queen ${queen}`); assert.ok(middle >= 0.17 && middle <= 0.21 && plain >= 0.14 && all <= 0.24, `beats all four: ${plain} and ${all}`)
  const seconds = good.map(r => r.seconds).sort((a, b) => a - b); assert.ok(mean(good, r => r.seconds) > 45 && seconds[good.length * 0.9] < 100, `${seconds[good.length * 0.9]} seconds`)
  const spam = mean(many('spammer', { stand: never }, 900), r => +(r.end === 'all')); assert.ok(spam < plain * 0.8, `who flicks at random beats all four: ${spam}, who never flicks ${plain}`)
  const [saver, reader, spammer] = ['saver', 'reader', 'spammer'].map(kind => mean(many(kind, { stand: never }, 600), r => r.score))
  assert.ok(spammer < reader / 2 && saver > reader * 1.1, [saver, reader, spammer].map(n => n.toFixed(1)).join(' '))
})

// There is one hand to win from her, so this is the only chance to see what she is about. A tie and the hand after it are one round: there she plays honestly, or the two of you would tie for ever
test('the champion always cheats before a round is over, unless you lose it first, and never in the first three seconds. A good reader sees it in nine rounds of ten', () => {
  for (const kind of ['novice', 'saver']) {
    const rounds = []
    for (let seed = 1; seed <= 300; seed++) { let round = null, dealt = 0; run({ ...kinds[kind], stand: never }, seed, { ...table, each: (p, s, v, guest) => {
      if (v.name !== 'champion') return
      if (v.phase === 'play' && !guest.film) { if (!round) rounds.push(round = { seen: false, long: 0, own: false }); round.long += 1 / 60; dealt += 1 / 60 } else if (v.phase === 'deal') dealt = 0
      for (const e of guest.events) {
        if (e.e === 'act' && e.real) { assert.ok(dealt >= 2.98, `${kind} ${seed}: after ${dealt} seconds`); round.seen = true }
        if (round && (e.e === 'caught' || e.e === 'wrong')) round.own = true                               // over by your own doing
        if (e.e === 'caught' || e.e === 'wrong' || e.e === 'show' && e.result !== 'tie') round = null
      }
    } }) }
    const share = l => l.filter(r => r.seen).length / l.length, late = rounds.filter(r => r.long >= 3), whole = late.filter(r => !r.own)
    assert.ok(whole.length > 100 && share(whole) >= 0.9, `${kind}: ${share(whole)} of ${whole.length}`); if (kind === 'saver') assert.ok(share(late) >= 0.9, `${share(late)} of ${late.length}`)
  }
})

test('you point at an honest hand: she holds it out clean, looks at you, laughs, and then your tangerines go', () => {
  const beat = s => Math.round(s * 12), { eyes, joy, lost, seconds } = TUNE.wrong; let seen = 0
  for (let seed = 1; seed <= 60; seed++) { let film = null
    run({ ...kinds.sleeve, stand: never }, seed, { ...table, each: (p, s, v, guest) => {
      if (guest.film) return
      if (v.phase !== 'wrong') { if (film) check(film, books[film[0].name]); film = null; return }
      (film ??= []).push({ name: p.name, draw: p.draw, word: p.word, moving: p.moving, pile: p.pile }) } }) }
  function check(film, book) {
    const at = n => film[Math.min(film.length - 1, n * BEAT + 2)], clean = book.cheat.rub.map(([n]) => n + '_clean'), back = [...book.back.map(([n]) => n), ...book.stops.map(s => s.at)]
    seen++; assert.ok(Math.abs(film.length - beat(seconds) * BEAT) <= 2, `${film.length} steps`)
    for (let n = 1; n < beat(eyes); n++) assert.ok(clean.includes(at(n).draw), `${film[0].name}, drawing ${n}: ${at(n).draw}`)
    for (let n = beat(eyes) + 1; n < beat(joy); n++) { assert.ok(back.includes(at(n).draw), `${film[0].name}, drawing ${n}: ${at(n).draw}`); assert.equal(at(n).word, '') }
    assert.equal(at(beat(joy)).draw, book.joy[0][0]); assert.ok(['SHE WINS', 'LAST WARNING', 'OUT!'].includes(at(beat(joy)).word))
    assert.equal(at(beat(lost) - 1).moving, null); if (film[0].pile) { assert.equal(at(beat(lost) + 1).moving.from, 'pile'); assert.equal(at(beat(lost) + 1).pile, film[0].pile) }
  }
  assert.ok(seen > 10, `${seen}`)
})

test('looking what her hand holds beats pointing at every movement of it, by half at least', () => {
  const road = kind => Array.from({ length: 300 }, (_, i) => run({ ...kinds[kind], stand: never }, i + 1, table)).filter(r => r.end === 'all').length / 300
  const [reads, presses, sharp, sharpPresses] = ['saver', 'sleeve', 'sharpSaver', 'sharpSleeve'].map(road)
  assert.ok(presses < reads * 2 / 3 && sharpPresses < sharp * 2 / 3, `ordinary eyes ${reads} against ${presses}, sharp ones ${sharp} against ${sharpPresses}`)
})
