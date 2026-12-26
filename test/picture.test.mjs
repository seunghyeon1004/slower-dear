// What she shows is what she does. Checked on whole runs, step by step, with the books that were packed from the real drawings.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TUNE } from '../src/rules.js'
import { BEAT } from '../src/sister.js'
import { kinds, never } from '../tools/bots.mjs'
import { director, reel } from '../src/film.js'
import { packed, run } from '../tools/reader.mjs'

const table = await packed(), { sheets, books, poses, sprites, from } = table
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
  // Whoever has met the last sister: nothing sounds while the photograph lies open, and the steam comes back with the line
  for (const name of ['end-lost', 'end-won']) {
    const { shots, cues, beds } = table.films[name], line = shots.findIndex(shot => shot.act === 'word'), from = i => shots.slice(0, i).reduce((sum, shot) => sum + shot.hold, 0) / 12
    const open = from(line - 1), back = from(line), steam = s => beds.steam.some(([a, b]) => s > a && s < b)
    assert.ok(steam(open - 0.05) && !steam(open + 0.05) && !steam(back - 0.05) && steam(back + 0.05), name)
    assert.ok(cues.every(cue => cue.after < open), name)
  }
})

// What the numbers in TUNE are for. All of it seen through the picture, films included. These may fail after a change of TUNE, and then the change was a bad one
test('the queen is the hardest: a good reader beats the champion in half of the tries, her in 40 of 100, all four in 15 to 25. A first-timer gets past the first sister in 80, flicking at random is worth less than half of a good reader, a run takes 45 to 100 seconds', () => {
  const many = (kind, more = {}, length = 300) => Array.from({ length }, (_, i) => run({ ...kinds[kind], ...more }, i + 1, table)), mean = (l, f) => l.reduce((sum, r) => sum + f(r), 0) / l.length
  const good = many('saver', { stand: never }, 1200), all = mean(good, r => +(r.end === 'all')), past = mean(many('first', { stand: never }), r => +(r.beat > 0)), seconds = mean(good, r => r.seconds)
  // only every second good reader meets the queen, so this takes many
  const beats = n => good.filter(r => r.beat > n).length / good.filter(r => r.beat >= n).length, [champion, queen] = [beats(2), beats(3)]
  assert.ok(Math.abs(champion - 0.5) < 0.07 && Math.abs(queen - 0.4) < 0.07 && queen < champion, `beats the champion ${champion}, the queen ${queen}`)
  assert.ok(all >= 0.15 && all <= 0.25, `beats all four: ${all}`); assert.ok(past >= 0.8, `past the first: ${past}`); assert.ok(seconds > 45 && seconds < 100, `${seconds} seconds`)
  const spam = mean(many('spammer', { stand: never }, 900), r => +(r.end === 'all')); assert.ok(spam < all / 2, `who flicks at random beats all four: ${spam}`)
  const [saver, reader, spammer] = ['saver', 'reader', 'spammer'].map(kind => mean(many(kind), r => r.score))
  assert.ok(spammer < reader / 2 && saver > reader * 1.1, [saver, reader, spammer].map(n => n.toFixed(1)).join(' '))
})

test('looking what her hand holds beats pointing at every movement of it', { todo: 'numbers alone cannot do it: pointing at an honest hand costs tangerines, but never the hand' }, () => {
  const road = kind => Array.from({ length: 300 }, (_, i) => run({ ...kinds[kind], stand: never }, i + 1, table)).filter(r => r.end === 'all').length / 300
  const [reads, presses, sharp, sharpPresses] = ['saver', 'sleeve', 'sharpSaver', 'sharpSleeve'].map(road)
  assert.ok(presses < reads * 0.8 && sharpPresses < sharp * 0.8, `ordinary eyes ${reads} against ${presses}, sharp ones ${sharp} against ${sharpPresses}`)
})
