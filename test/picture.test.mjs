// What she shows is what she does. Checked on whole runs, step by step, with the books that were packed from the real drawings.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { AT, TUNE } from '../src/rules.js'
import { BEAT } from '../src/sister.js'
import { kinds, never, player } from '../tools/bots.mjs'
import { director, reel } from '../src/film.js'
import { visit } from '../src/visit.js'
import { eyes, packed, run } from '../tools/reader.mjs'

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

test('at a stop her jaw begins when she arrives, not with the stare: no head is up for a step or two before its own chewing twin, or after it', () => {
  const came = Object.fromEntries(Object.keys(books).map(name => [name, 0])); let stood = 0
  watch((p, v, last, where, guest) => {
    if (guest.film) return
    const { stops, stare: [down, up] } = books[p.name], stop = stops.find(s => s.at === plain(p.draw)), same = last?.v.name === v.name && last.v.phase === 'play'
    if (v.phase === 'play' && v.chew && stop && same && p.draw !== last.p.draw) {
      if (plain(last.p.draw) !== stop.at) { came[p.name]++; assert.equal(p.draw, stop.chew, where) } else assert.equal(stood, (p.draw === stop.chew ? up : down) * BEAT, `${where}, and ${last.p.draw} had stood ${stood} steps`)
    }
    stood = same && last.p.draw === p.draw ? stood + 1 : 1
  })
  for (const [name, n] of Object.entries(came)) assert.ok(n > 100, `${name} came to a stop ${n} times`)
})

test('laugh stops dead in the very step in which the rules stop her. The drawing before it has stood its beat, and not a whole beat more than usual', () => {
  const loop = books.laugh.laugh, shut = books.laugh.back[0][0]; let stood = 0, before = '', stops = 0, other = 0
  watch((p, v, last, where, guest) => {
    if (v.name !== 'laugh' || guest.film) return
    if (last?.v.state === 'laugh' && v.state === 'watch' && v.blink) {
      const draw = last.p.draw, usual = loop.find(([name], i) => name === draw && loop.at(i - 1)[0] === before) ?? [...loop, ...books.laugh.toAway].find(([name]) => name === draw)
      stops++; if (draw !== shut) other++
      assert.equal(p.draw, shut, where); assert.ok(stood >= BEAT && stood < (usual[1] + 1) * BEAT, `${where}: ${draw} had stood ${stood}`)
    }
    if (last?.p.draw === p.draw) stood++; else { stood = 1; before = last?.p.draw }
  }, 100)
  assert.ok(stops > 500 && other > 50, `${stops} stops, ${other} from another drawing`)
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
    // Of 3,000 visits it is 0.91 to 0.92, and three hundred may miss that by three in a hundred
    const share = l => l.filter(r => r.seen).length / l.length, late = rounds.filter(r => r.long >= 3), whole = late.filter(r => !r.own)
    assert.ok(whole.length > 100 && share(whole) >= 0.9, `${kind}: ${share(whole)} of ${whole.length}`); if (kind === 'saver') assert.ok(share(late) >= 0.87, `${share(late)} of ${late.length}`)
  }
})

test('whatever she was doing when her hand goes, you can see into her sleeve or her lap for three drawings at least, with the card if there is one, and from the moment that the rules name', () => {
  for (const from of [2, 3]) { const met = [new Set(), new Set()], { cheat, toAway, off } = books[TUNE.sisters.name[from]], beats = line => line.reduce((sum, [, n]) => sum + n, 0)
    assert.deepEqual([beats(toAway), beats(cheat.in)], [TUNE.turn, TUNE.sisters.opens[from]].map(s => Math.round(s * 12)))   // what the rules guess with, when no picture is there to ask
    for (const kind of ['saver', 'opener', 'panicker', 'sharp', 'statue']) for (let seed = 1; seed <= 250; seed++) { let act = null, steps = 0, seen = 0, first = -1
      run({ ...kinds[kind], point: '', stand: never }, seed, { ...table, from, each: (p, s, v, guest) => {
        const { act: now, phase } = s, where = `${v.name}, ${kind} ${seed} at ${v.t.toFixed(2)}`
        if (act && now !== act && phase === 'play' && !guest.film) {                     // it ran to its end: you did nothing about it
          assert.ok(seen >= 3 * BEAT, `${where}: ${act.real ? 'the card' : 'an empty hand'} for ${seen / BEAT} drawings`)
          assert.ok(Math.abs(first - act.opens * 60) < 0.01, `${where}: to be seen after ${first} steps, and the rules say ${act.opens * 60}`); met[+act.real].add(Math.round(act.opens * 12) - beats(cheat.in))
        }
        if (now !== act) { act = phase === 'play' && s.sis === from ? now : null; steps = seen = 0; first = -1 }
        if (act && !guest.film) { if (cheat.rub.some(([name]) => p.draw === (act.real ? name : `${name}_clean`))) { seen++; if (first < 0) first = steps } steps++ }
      } })
    }
    const ways = [...new Set([0, beats(toAway), ...off.map(beats)])].sort((a, b) => a - b)                              // her head is away already, she looks up from her work, or from each of the three stops of a stare
    for (const real of [0, 1]) assert.deepEqual([...met[real]].sort((a, b) => a - b), ways, `${real}`)
  }
})

test('however early you point at an honest hand, you see it empty before you pay: hers in the sleeve, the champion\'s in the lap', () => {
  const away = { x: 900, y: 700, down: false }
  for (const from of [2, 3]) for (const late of [0, 1, 2, 3]) { let seen = 0; const cut = new Set(), { toAway, off } = books[TUNE.sisters.name[from]]                    // twelfths into the movement. cut: the drawings on her way in which she was accused
    for (const pulls of ['', 'saver', 'panicker', 'statue']) for (let seed = 1; seed <= (pulls ? 250 : 60); seed++) {                         // who pulls is stared at, and then she comes from farther
      const guest = visit(seed, { ...table, from }), drawn = [], see = eyes(books, hands); let i = away, last = '', /** @type {any} */ now = null; const bot = player({ ...kinds[pulls || 'saver'], point: '', stand: never }, seed, () => now)
      for (let n = 0; n < 60 * 12 && guest.run.hand === 0 && guest.run.phase !== 'show'; n++) {
        if (guest.run.phase === 'play') last = guest.scene?.draw
        guest.step(i); now = see(guest.scene); const { act, phase } = guest.run; i = phase === 'play' && act && !act.real && act.t > late / 12 - 0.01 ? { ...AT.hers[act.hand], down: !i.down || i.accuses, accuses: true } : pulls ? bot(guest.run) : away
        if (phase === 'wrong') drawn.push(guest.scene.draw)
      }
      if (!drawn.length) continue
      const clean = drawn.filter(name => name.endsWith('_clean')).length; seen++
      assert.ok(clean >= 7 * BEAT, `${guest.scene.name}, seed ${seed}, ${late} twelfths in: ${clean} steps, ${[...new Set(drawn)].join(' ')}`)
      const way = [toAway, ...off].find(line => line.some(([name]) => name === last)); if (!way) continue
      cut.add(last); const [turned] = toAway.at(-1), half = last !== way.at(-1)[0]                                      // or her head would jump
      assert.ok(half ? drawn[0] === turned && drawn[BEAT - 1] === turned && drawn[BEAT].endsWith('_clean') : drawn[0].endsWith('_clean'), `${last} and then ${[...new Set(drawn)].join(' ')}`)
    }
    assert.ok(seen > 15, `${seen}`); if (!late) assert.deepEqual([...cut].sort(), [...new Set([toAway, ...off].map(([[name]]) => name))].sort())
  }
})

test('you point at an honest hand: she holds it out clean, looks at you, laughs, and then your tangerines go', () => {
  const beat = s => Math.round(s * 12), { eyes, joy, lost, seconds, warned } = TUNE.wrong; let seen = 0
  for (let seed = 1; seed <= 60; seed++) { let film = null
    run({ ...kinds.sleeve, stand: never }, seed, { ...table, each: (p, s, v, guest) => {
      if (guest.film) return
      if (v.phase !== 'wrong') { if (film) check(film, books[film[0].name]); film = null; return }
      (film ??= []).push({ name: p.name, draw: p.draw, word: p.word, moving: p.moving, pile: p.pile }) } }) }
  function check(film, book) {
    const at = n => film[Math.min(film.length - 1, n * BEAT + 2)], clean = book.cheat.rub.map(([n]) => n + '_clean'), back = [...book.back.map(([n]) => n), ...book.stops.map(s => s.at)]
    seen++; assert.ok(Math.abs(film.length - beat(film.some(({ word }) => word === 'LAST WARNING') ? warned : seconds) * BEAT) <= 2, `${film.length} steps`)
    for (let n = 1; n < beat(eyes); n++) assert.ok(clean.includes(at(n).draw), `${film[0].name}, drawing ${n}: ${at(n).draw}`)
    for (let n = beat(eyes) + 1; n < beat(joy); n++) { assert.ok(back.includes(at(n).draw), `${film[0].name}, drawing ${n}: ${at(n).draw}`); assert.equal(at(n).word, '') }
    assert.equal(at(beat(joy)).draw, book.joy[0][0]); assert.equal(at(beat(joy)).word, film[0].pile ? `SHE TAKES ${film[0].pile}` : 'SHE WINS')
    assert.equal(at(beat(lost) - 1).moving, null); if (film[0].pile) { assert.equal(at(beat(lost) + 1).moving.from, 'pile'); assert.equal(at(beat(lost) + 1).pile, film[0].pile) }
  }
  assert.ok(seen > 10, `${seen}`)
})
