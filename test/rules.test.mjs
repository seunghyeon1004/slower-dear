// npm test : what must stay true whatever the numbers in TUNE become, and at the end what the numbers are for
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'
import { create, view, price, ranking, rng, TUNE, AT, DT } from '../src/rules.js'
import { kinds, player, held, run, many, mindless, never, after } from '../tools/bots.mjs'
const SEEDS = 150, mean = l => l.reduce((a, b) => a + b, 0) / l.length, score = R => mean(R.map(r => r.score)), C = AT.card, idle = { x: C.x, y: C.y + 135, down: false }
// play a run and look at every step of it
function watch(seed, p, opt = {}, each = () => {}, limit = 900) { const s = create(seed, opt), events = [], inputs = []
  while (s.phase !== 'over' && s.t < limit) { const i = p(s); inputs.push({ x: i.x, y: i.y, down: i.down, flick: !!i.flick }); s.step(i); const now = s.events.splice(0); events.push(...now); each(s, now) }
  return { s, events, inputs } }
const bot = (k, seed, more) => player({ ...kinds[k], stand: never, ...more }, seed)
// a hand that does anything at all: moves, holds, clicks everywhere, hits the key
const monkey = seed => { const r = rng(seed); let x = C.x, y = C.y, down = false, tx = x, ty = y; return () => { if (r() < 0.03) { const t = [AT.card, AT.pile, AT.up, AT.stay, AT.stay, AT.hers[0], AT.card][Math.floor(r() * 7)]; tx = t.x + r() * 40; ty = t.y + r() * 90 } if (r() < 0.02) down = !down; x += (tx - x) * 0.1; y += (ty - y) * 0.1; return { x, y, down, flick: r() < 0.01 } } }
// pulls the card until she stares at it, then does what `then` says
const pullThen = then => { let y = C.y, d = 1; return s => { if (s.phase === 'choice') return { ...AT.stay, down: s.pt > 1 }; if (s.stare) return then(s, y); if (s.phase !== 'play' || s.got) return idle; if (y > C.y + 195) d = -1; if (y < C.y - 5) d = 1; y += d * 2.5; return { x: C.x, y, down: s.t % 1000 > DT } } }

test('the rules are pure: no page, no clock, no chance but the seed', () => {
  const code = readFileSync(new URL('../src/rules.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '')
  assert.doesNotMatch(code, /\b(document|window|canvas|performance|Date|setTimeout|requestAnimationFrame|import|fetch)\b|Math\.random/)
})
test('every sister has a number in every column', () => { for (const [k, col] of Object.entries(TUNE.sisters)) assert.equal(col.length, TUNE.sisters.name.length, k) })
test('same seed and same inputs, same run, and the replay of a recording is that run', () => {
  for (let i = 1; i <= 20; i++) { const a = watch(i, bot('saver', i)), b = watch(i, bot('saver', i)); assert.deepEqual(a.events, b.events)
    let n = 0; const c = watch(i, () => a.inputs[n++]); assert.deepEqual(c.s.summary(), a.s.summary()); assert.deepEqual(c.events, a.events) }
})
test('another seed, another run', () => { assert.ok(new Set(many(kinds.reader, 40).map(r => r.time)).size > 20) })
test('who does nothing, or plays honestly, never beats the first sister', () => {
  const touch = s => s.waits ? { ...C, down: true } : idle                                           // the card only just touched, or the first hand would never begin
  for (let i = 1; i <= SEEDS; i++) for (const p of [touch, bot('honest', i), bot('catcher', i)]) { const { s } = watch(i, p); assert.equal(s.end, 'out'); assert.equal(s.summary().beat, 0); assert.equal(s.score, 0) }
})
test('who does not look at her as good as never meets the queen, though the lessons have taught them how to pull', () => {
  for (const k of mindless) { const R = many({ ...kinds[k], stand: never }, SEEDS * 4), taught = !!kinds[k].taught
    assert.ok(R.every(r => (r.beat > 0) === taught), `${k}: the lessons`); assert.ok(R.filter(r => r.met === 4).length <= SEEDS * 4 / 100, k) }
  for (const [k, pause] of /** @type {[string, number][]} */ ([['timer', 0.2], ['timer', 3], ['flicker', 4], ['pointer', 0.6]])) assert.ok(many({ ...kinds[k], pause, stand: never }, SEEDS).filter(r => r.met === 4).length <= SEEDS / 20, `${k}, a pause of ${pause} s`)
})
test('a run always ends, whatever the hand does', () => {
  let longest = 0; for (let i = 1; i <= SEEDS; i++) for (const hold of [false, true]) { const { s } = watch(i, monkey(i), { hold }); assert.equal(s.phase, 'over', `seed ${i}`); longest = Math.max(longest, s.t) }
  for (let i = 1; i <= 40; i++) for (const from of [0, 1, 2, 3]) { const { s } = watch(i, pullThen((_, y) => ({ x: C.x, y, down: true })), { from }); assert.equal(s.phase, 'over'); longest = Math.max(longest, s.t) }
  assert.ok(longest < 300, `the longest took ${longest.toFixed(0)} s`)
})
test('in both lessons, whenever she looks away, no clock runs before you have the card in your hand, and the first press on it starts them', () => {
  const s = create(7), wait = seconds => { for (let n = 0; n < seconds / DT; n++) s.step(idle) }
  wait(15); assert.ok(s.phase === 'play' && s.waits && s.hand === 0 && s.left === TUNE.sisters.play[0] && view(s).state === 'away')
  s.step({ ...AT.pile, down: true }); s.step(idle); assert.ok(s.waits, 'a press beside the card')
  s.step({ ...C, down: true }); assert.ok(!s.waits && s.held); wait(1); assert.ok(s.left < TUNE.sisters.play[0] - 0.9)
  for (let n = 0; n < 40 / DT && !(s.hand && s.waits); n++) s.step(s.waits ? { ...C, down: true } : idle)
  assert.equal(s.hand, 1); wait(19); assert.ok(s.phase === 'play' && s.waits && s.hand === 1); wait(2); assert.ok(!s.waits, 'she waits for ever')
  for (let i = 1; i <= 60; i++) watch(i, bot('reader', i), {}, s => { if (s.hand > 1) assert.ok(!s.waits && !s.lesson) })
})
test('the cards of the two lessons change from run to run: hers beats yours, the nine beats hers, never the same twice, and no later hand changes with them', () => {
  const seen = new Set(), T = TUNE.pairs; for (const [mine, hers] of T) assert.ok(mine < hers && hers < TUNE.nine)
  for (let i = 1; i <= SEEDS; i++) {
    const hands = pairs => { const list = []; watch(i, bot('reader', i), { tune: { ...TUNE, pairs } }, s => { if (s.phase === 'play' && !s.got && !list[s.hand]) list[s.hand] = `${s.mine} ${s.hers}` }); return list }
    const own = hands(T), other = hands([[1, 7], [2, 8]]); assert.notEqual(own[0], own[1]); seen.add(own[0] + ' ' + own[1]); assert.deepEqual(own.slice(2), other.slice(2)); assert.ok(own.length > 3)
  }
  assert.ok(seen.size > 15, `${seen.size}`)
})
test('her first look in the second lesson leaves time for both words: she chews for fourteen twelfths, and who holds still has forty-two', () => {
  for (let i = 1; i <= 300; i++) { let first = null, chewed = 0, long = 0
    watch(i, pullThen((_, y) => ({ x: C.x, y, down: true })), {}, s => { if (s.hand === 1 && s.stare && s.stare === (first ??= s.stare)) { long += DT; if (s.chew) chewed += DT } }, 40)
    assert.ok(Math.abs(chewed - 14 / 12) < 0.04 && long > 42 / 12 - 0.04, `seed ${i}: ${chewed} of ${long}`) }
})
test('the longest look that you got away with is written down, but not the one of the lesson', () => {
  for (let i = 1; i <= 60; i++) { let best = 0, was = null; const { s } = watch(i, bot('saver', i), {}, (s, now) => { if (was && !was.lesson && now.some(e => e.e === 'freeze')) best = Math.max(best, was.t); was = s.stare })
    assert.ok(Math.abs(s.summary().still - best) < 0.04, `seed ${i}: ${s.summary().still}, seen ${best}`) }
})
test('the second lesson teaches her mouth: it chews first, then goes still, and a hand that keeps still survives it', () => {
  for (let i = 1; i <= 200; i++) { let first = null, chewed = false, stopped = false                                   // her first stare: later ones may come in the same hand
    const { events } = watch(i, pullThen((_, y) => ({ x: C.x, y, down: true })), {}, s => { if (s.lesson !== 'second' || !s.stare || s.stare !== (first ??= s.stare)) return
      if (s.chew) { assert.ok(!stopped, `seed ${i}: chews again`); chewed = true } else stopped = true })
    const from = events.findIndex(e => e.e === 'her' && e.state === 'stare'), how = events.slice(from).find(e => e.e === 'freeze' || e.e === 'caught')
    assert.ok(chewed && stopped, `seed ${i}: no change of her mouth to be seen`); assert.equal(how.how, 'held', `seed ${i}`) }
})
test('nobody is struck in the lesson for a hand that only trembles: it may creep, and it may not go on pulling', () => {
  for (let i = 1; i <= 1200; i++) watch(i, bot('statue', i), {}, (s, now) => { if (s.sis === 0 && s.hand === 1) assert.ok(!now.some(e => e.e === 'caught' && e.by === 'doubt') || !s.stare?.lesson, `seed ${i}`) }, 40)
  let struck = 0; for (let i = 1; i <= 40; i++) struck += watch(i, pullThen((s, y) => ({ x: C.x + 90 * s.stare.t, y, down: true })), {}, () => {}, 40).events.some(e => e.e === 'caught' && e.by === 'moved') ? 1 : 0
  assert.equal(struck, 40)
})
test('laugh stops dead a quarter of a second before her eyes are open, and nothing is seen until then', () => {
  let stops = 0; for (let i = 1; i <= 60; i++) { let shut = -1, before = ''
    watch(i, bot('reader', i), { from: 1 }, (s, now) => { if (s.her.name !== 'laugh' || s.phase !== 'play') { shut = -1; before = ''; return }
      if (before === 'laugh' && now.some(e => e.e === 'her' && e.state === 'watch')) { shut = 0; stops++ }
      if (shut >= 0) { if (s.look.kind !== 'watch' && !s.stare) shut = -1; else if (s.shut) { shut++; assert.ok(!s.watching && s.blink && !s.stare) } else { assert.ok(Math.abs(shut - 15) <= 1, `seed ${i}: ${shut} steps`); shut = -1 } }
      before = s.look.kind }) }
  assert.ok(stops > 50)
})
test('a hand that is on the deck before the cards are dealt has hold of it, a hand on her or on the pile does nothing', () => {
  for (const [place, held] of [[AT.card, true], [AT.hers[0], false], [AT.pile, false]]) { const s = create(5, { from: 2 }), all = []
    while (s.phase !== 'deal') { s.step(idle); assert.ok(s.t < 60) } s.events.length = 0
    for (let i = 0; i < 50; i++) { s.step({ ...place, down: true }); all.push(...s.events.splice(0).map(e => e.e)) }
    assert.equal(s.phase, 'play'); assert.equal(s.held, held); assert.ok(!all.includes('wrong') && !all.includes('flick')) }
})
test('who plays for the first time still gets past the first sister', () => { assert.ok(many({ ...kinds.first, stand: never }, 400).filter(r => r.beat > 0).length >= 320) })
test('she cheats as it is drawn: the champion in her lap, the queen in her sleeve, and nobody else', () => {
  const seen = {}; for (let i = 1; i <= 120; i++) for (const from of [0, 1, 2, 3]) watch(i, bot('sharpSaver', i), { from }, (s, now) => { for (const e of now) if (e.e === 'act' && e.kind) (seen[s.her.name] ??= new Set()).add(e.kind) })
  assert.deepEqual(Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, [...v]])), { champion: [2], queen: [1] })
})
test('no hand of hers moves in the first three seconds, an honest one takes her eyes off you like a cheat does, and nobody can be accused who never cheats', () => {
  let honest = 0; for (const kind of ['reader', 'saver', 'novice']) for (let i = 1; i <= 60; i++) for (const from of [2, 3]) { let began = 0, hand = -1
    watch(i, bot(kind, i), { from }, (s, now) => { if (s.phase !== 'play') { hand = -1; return } if (hand !== s.hand) { hand = s.hand; began = s.t }
      for (const e of now) if (e.e === 'act') { assert.ok(s.t - began > 2.99, `${kind} ${i}: after ${s.t - began}`); assert.equal(s.look.at, 'right'); if (!e.real) honest++ } }) }
  assert.ok(honest > 50); const s = create(1, { from: 1 }); s.step(idle); s.step({ ...AT.face, down: true }); assert.equal(s.n.wrong, 0); assert.equal(s.pile, TUNE.base)
})
test('at least every second time a hand of the champion or the queen goes away, it is for nothing', () => {
  // Six of ten with the champion, two of three with the queen, who scratches in every hand she cheats in. Above seven of ten nobody would look for a card any more
  for (const from of [2, 3]) { let all = 0, honest = 0; for (let i = 1; i <= 900; i++) watch(i, bot('nopoint', i), { from }, (s, now) => { for (const e of now) if (e.e === 'act' && s.sis === from) { all++; if (!e.real) honest++ } })
    assert.ok(all > 800 && honest / all > 0.45 && honest / all < 0.7, `${TUNE.sisters.name[from]}: ${honest} of ${all}`) }
})
test('who points at an honest hand loses the hand: her clean hand first, the tangerines a second and a half later, and the next hand when she has said her warning', () => {
  let seen = 0; const { lost, warned } = TUNE.wrong
  for (const from of [2, 3]) for (let i = 1; i <= 60; i++) for (const early of [false, true]) { let at = -1, was = null, struck = -1, hand = 0, lostBefore = 0                // early: before she has moved a hand at all
    const press = s => was && s.phase === 'play' && at < 0 && (early || s.act && !s.act.real) ? { ...AT.hers[s.act?.hand ?? 0], down: true } : idle
    watch(i, press, { from }, (s, now) => {
      if (at < 0 && now.some(e => e.e === 'wrong')) { at = s.t; hand = s.hand; lostBefore = was.strikes; seen++; assert.equal(s.strikes, lostBefore); assert.equal(s.pile, was.pile); assert.ok(s.act && !s.act.real && !s.chew && !s.stare) }
      if (at >= 0 && struck < 0) { if (now.some(e => e.e === 'strike')) { struck = s.t; assert.ok(Math.abs(struck - at - lost) < 0.04); assert.equal(s.strikes, lostBefore + 1); assert.equal(s.pile, 0); assert.equal(s.heap, Math.min(TUNE.cap, was.heap + was.pile)) } else assert.equal(s.pile, was.pile) }
      if (at >= 0 && s.hand === hand + 1 && s.phase === 'deal' && was.hand === hand) assert.ok(Math.abs(s.t - at - warned) < 0.04, `${s.t - at}`)
      was = { pile: s.pile, heap: s.heap, hand: s.hand, strikes: s.strikes } }, 25)
    if (at >= 0) assert.ok(struck > 0) }
  assert.ok(seen > 150, `${seen}`)
})
test('two movements in one hand: until her lap or her sleeve opens in the second, your finger speaks of the first', () => {
  const tune = { ...TUNE, sisters: { ...TUNE.sisters, both: [0, 0, 1, 1] } }, seen = {}
  // what the first one was, whether the second one is open when you point, and what comes of it
  const cases = { 'real, shut': 'late', 'real, open': 'wrong', 'scratch, shut': 'wrong', 'scratch, open': 'found' }
  for (const from of [2, 3]) for (const open of [false, true]) for (let i = 1; i <= 400; i++) { let nth = 0, first = '', start = '', until = 0, answer = '', pile = 0
    const point = s => nth === 2 && s.act && (open ? s.act.t > until + 0.01 : s.act.t > until - 3 * DT) ? { ...AT.hers[0], down: true } : idle
    watch(i, point, { from, tune }, (s, now) => { if (s.hand || answer) return
      for (const e of now) {
        if (e.e === 'act' && ++nth === 1) first = e.real ? 'real' : 'scratch'
        if (e.e === 'act' && nth === 2) { until = s.act.opens; start = until > s.her.opens ? 'facing' : 'turned' }
        if (['late', 'wrong', 'found'].includes(e.e)) { answer = e.e; assert.equal(s.pointed, true); if (e.e === 'late') { assert.equal(s.phase, 'play'); assert.equal(s.pile, pile); assert.equal(s.strikes, 0) } }
      }
      pile = s.pile }, 14)
    if (!answer) continue
    const what = `${first}, ${open ? 'open' : 'shut'}`; assert.equal(answer, cases[what], `${TUNE.sisters.name[from]} ${i}: ${what}, ${start}`); seen[`${from} ${what}, ${start}`] = (seen[`${from} ${what}, ${start}`] ?? 0) + 1 }
  assert.equal(Object.keys(seen).length, 16, JSON.stringify(seen, null, 1))
})
test('found out, the champion cannot meet your eye for 1.6 seconds and the queen for three, in which nothing makes her look: there is time for the whole card', () => {
  for (const [from, seconds] of [[2, 1.6], [3, 3]]) for (const pulls of [false, true]) { let found = 0, nine = 0
    for (let i = 1; i <= 120; i++) { let at = -1, back = false, y = C.y, d = 2.5
      const hand = s => { if (s.phase !== 'play') return idle; if (at < 0) return s.act?.real && s.act.t > s.act.opens + 2 * DT ? { ...AT.hers[s.act.hand], down: true } : idle   // not before the card is to be seen, or the finger speaks of the scratch before it
        if (!pulls || s.got) return idle; if (y > C.y + 90 || y < C.y) d = -d; y += d; return { x: C.x, y, down: true } }       // on the card in the very next step, the button has never been up: her film lies between
      watch(i, hand, { from }, (s, now) => { if (s.sis !== from || s.hand) return
        if (at < 0) { if (now.some(e => e.e === 'found')) { at = s.t; found++; assert.ok(s.left > seconds + TUNE.grace - 0.02, `${s.left} seconds left`) } return }
        if (now.some(e => e.e === 'got') && s.look.kind === 'shame') nine++
        if (!back && now.some(e => e.e === 'her') && (back = true) && !s.got && !(from === 2 && pulls)) assert.ok(Math.abs(s.t - at - seconds) < 0.04, `${s.her.name} ${i}: her eyes are back after ${s.t - at}`) }, 14) }
    assert.ok(found > 40, `${found}`); if (from === 3 && pulls) assert.equal(nine, found) }
})
test('she did cheat, and you point too late: nothing happens, for her hand was not clean', () => {
  let late = 0; for (let i = 1; i <= 40; i++) { let done = -1, pile = 0
    watch(i, s => done >= 0 && s.phase === 'play' && s.t > done + TUNE.late + 0.1 && !s.act && !s.pointed ? { ...AT.hers[0], down: true } : idle, { from: 3 }, (s, now) => {
      if (now.some(e => e.e === 'cheated')) { done = s.t; pile = s.pile } if (now.some(e => e.e === 'deal')) done = -1
      if (now.some(e => e.e === 'late')) { late++; assert.equal(s.phase, 'play'); assert.equal(s.pile, pile); assert.equal(s.strikes, 0); done = -1 } }, 12) }
  assert.ok(late > 5, `${late}`)
})
test('never two ties in a row, so no endless ones', () => {
  let ties = 0; for (let i = 1; i <= 300; i++) { const l = watch(i, bot('nopoint', i, { ...kinds.sharp, point: null })).events.filter(e => e.e === 'show' || e.e === 'caught').map(e => e.result); l.forEach((x, j) => { if (x === 'tie') { ties++; assert.notEqual(l[j + 1], 'tie') } }) }
  assert.ok(ties > 5, `only ${ties} ties seen, the test shows nothing`)
})
test('a hand that does not move is caught only when her doubt is full, never for moving', () => {
  let caught = 0, sat = 0; for (let i = 1; i <= 80; i++) for (const from of [0, 1, 2, 3]) { let before = 0, anchor = null
    watch(i, pullThen((s, y) => ({ x: C.x, y: anchor ??= y, down: true })), { from }, (s, now) => { if (!s.stare) anchor = null
      for (const e of now) { if (e.e === 'caught' && e.by !== 'grab') { caught++; assert.equal(e.by, 'doubt'); assert.ok(before > 0.95, `caught at ${before}`) } if (e.e === 'freeze' && e.how === 'held') sat++ } before = s.doubt }) }
  assert.ok(caught > 20 && sat > 20, `${caught} caught, ${sat} sat out`)
})
test('letting go is safe at any moment of a stare, with the mouse and on hold-only', () => {
  let let_ = 0; for (let i = 1; i <= 60; i++) for (const from of [0, 1, 2, 3]) for (const hold of [false, true]) { const at = 0.05 + (i % 12) * 0.05
    const { events } = watch(i, pullThen((s, y) => s.stare.t < at && s.doubt < 0.9 ? { x: C.x, y: hold ? C.y : y, down: !hold } : { x: C.x + 140, y: hold ? C.y + 135 : y, down: false }), { from, hold })
    assert.equal(events.filter(e => e.e === 'caught' && e.by !== 'grab').length, 0, `seed ${i} sister ${from}`); let_ += events.filter(e => e.e === 'drop').length }
  assert.ok(let_ > 50)
})
test('the first trick of a run breaks off a stare, and who sat still through it loses nothing', () => {
  let broken = 0; for (let i = 1; i <= 200; i++) { let anchor = null, before = null, left = 0, doubt = 0
    watch(i, pullThen((s, y) => ({ x: C.x, y: anchor ??= y, down: true })), { from: 2 }, (s, now) => {
      if (before && now.some(e => e.e === 'act')) { assert.ok(now.find(e => e.e === 'act').real, 'only a trick does that'); assert.equal(s.stare, null); broken++; left = 12; doubt = before.doubt
        assert.ok(!s.watching && s.held && s.card >= before.card, 'the card stays where it was'); assert.equal(s.pile, before.pile); assert.equal(s.strikes, before.strikes) }
      if (left && left--) { assert.equal(s.phase, 'play'); assert.ok(s.doubt <= doubt, 'her doubt only falls'); doubt = s.doubt; assert.ok(!s.watching, 'her eyes are off the deck') }
      if (!s.stare) anchor = null; before = s.stare && s.phase === 'play' ? { card: s.card, pile: s.pile, strikes: s.strikes, doubt: s.doubt } : null }) }
  assert.ok(broken > 20, `${broken} stares`)
})
test('trembling within what she lets pass does not pull the card on', () => {
  let n = 0; for (let i = 1; i <= 60; i++) { let before = 0, on = false; watch(i, pullThen((s, y) => { on = !!s.stare.anchor; before = s.card; return { x: C.x + Math.sin(s.t * 30) * 1.8, y, down: true } }), { from: 1 }, s => { if (on && s.stare) { n++; assert.equal(s.card, before) } on = false }) }
  assert.ok(n > 1000)
})
test('moving under her eyes gets you caught', () => { let moved = 0; for (let i = 1; i <= 40; i++) moved += watch(i, pullThen((s, y) => ({ x: C.x + Math.sin(s.t * 40) * 30, y, down: true })), { from: 1 }).events.filter(e => e.by === 'moved').length; assert.ok(moved > 40) })
test('a flick costs its price, lands in the heap, breaks the stare, and is never the last tangerine', () => {
  let broke = 0; for (let i = 1; i <= 40; i++) for (const from of [1, 2, 3]) { let pile, heap, cost, staring; const p = bot(i % 2 ? 'saver' : 'spammer', i)
    watch(i, s => { pile = s.pile; heap = s.heap; cost = price(s); staring = !!s.stare; return p(s) }, { from }, (s, now) => { const f = now.find(e => e.e === 'flick'); assert.ok(s.pile >= 0)
      if (f && now.every(e => !['caught', 'found', 'wrong', 'strike'].includes(e.e))) { assert.equal(f.n, cost); assert.equal(s.pile, pile - cost); assert.ok(s.pile > 0); if (staring && f.seconds) { broke++; assert.equal(s.look.kind, 'follow') } }
      if (now.length === 1 && now[0].e === 'landing') assert.equal(s.heap, Math.min(TUNE.cap, heap + now[0].n)) }) }
  assert.ok(broke > 10)
})
test('no pile, no flick, and the champion and the queen look only once', () => {
  assert.equal(watch(1, () => ({ ...idle, flick: true })).s.summary().flicks, 0)
  for (const from of [2, 3]) { const l = watch(1, () => ({ ...idle, flick: true }), { from }).events.filter(e => e.e === 'flick'); assert.ok(l[0].seconds > 0); assert.ok(l.length > 1 && l.slice(1).every(e => e.seconds === 0)) }
})
test('a click on the pile flicks, but not while the card is in the hand', () => { const s = create(1, { from: 1 }); s.step(idle); s.step({ ...AT.pile, down: true }); assert.equal(s.n.flicks, 1)
  const h = create(1, { from: 1 }); h.step({ ...AT.card, down: false }); h.step({ ...AT.card, down: true }); for (let i = 1; i <= 30; i++) h.step({ x: AT.card.x + (AT.pile.x - AT.card.x) * i / 30, y: 600, down: true }); assert.equal(h.n.flicks, 0) })
test('standing up keeps the pile, and who says nothing stays. Losing twice leaves nothing', () => {
  for (let i = 1; i <= 60; i++) { const a = run(kinds.reader, i); assert.equal(a.score, a.pile); if (a.end === 'out') assert.equal(a.score, 0); else assert.ok(a.score > 0) }
  const p = bot('sharp', 3), { s } = watch(3, q => q.phase === 'choice' ? idle : p(q)); assert.ok(s.road.length > 1 && s.road[0].beat); assert.notEqual(s.end, 'up')
})
test('the picture gets everything in range, and is never told that a look is a lie', () => {
  let lies = 0; for (let i = 1; i <= 30; i++) watch(i, bot('saver', i), { from: 2 }, s => { const v = view(s); for (const k of ['card', 'doubt', 'eaten', 'reach']) assert.ok(v[k] >= 0 && v[k] <= 1, `${k} ${v[k]}`)
    if (s.look.kind === 'fake') { lies++; assert.equal(v.state, 'away'); assert.doesNotMatch(JSON.stringify(v), /fake|lie|honest/) } if (s.phase === 'play' && s.hand) assert.equal(v.hers, 0) })
  assert.ok(lies > 100)
})
// ---- the four decisions of the drawing side
test('she looks at the deck or to screen right, never to the left and never at you', () => {
  for (let i = 1; i <= 40; i++) for (const k of ['saver', 'nopoint']) for (const from of [0, 1, 2, 3]) watch(i, bot(k, i), { from }, s => { assert.ok(['deck', 'right', 'heap', 'mine'].includes(s.look.at), s.look.at); assert.ok(s.gaze.x >= AT.deck.x - 1e-6 && s.gaze.y > AT.face.y + 100) })
  assert.ok(AT.right.x > 1000 && AT.heap.x > 1000)
})
test('eyes on the deck are never safe, whatever she eats: a card half out is stared at', () => {
  let n = 0; for (let i = 1; i <= 40; i++) for (const from of [0, 1, 2, 3]) watch(i, pullThen((_, y) => ({ x: C.x, y, down: true })), { from }, s => { if (s.phase === 'play' && s.look.at === 'deck' && !s.shut && s.held && s.card > TUNE.visible && Math.abs(s.gaze.x - AT.deck.x) < 100) { n++; assert.ok(s.stare) } })
  assert.ok(n > 1000)
})
test('the champion: a false look away has a still jaw, a true one never', () => {
  let lies = 0, true_ = 0; for (let i = 1; i <= 80; i++) watch(i, bot('saver', i), { from: 2 }, s => { if (s.phase !== 'play' || s.sis !== 2) return; if (s.look.kind === 'fake') { lies++; assert.equal(s.chew, false) } else if (s.look.at === 'right') { true_++; assert.equal(s.chew, true) } })
  assert.ok(lies > 500 && true_ > 500)
})
test('every event in the list happens, and no event is missing from the list', () => {
  const seen = new Set(), text = readFileSync(new URL('../src/rules.js', import.meta.url), 'utf8').split('export const DT')[0]
  for (let i = 1; i <= 60; i++) for (const k of ['saver', 'novice', 'nopoint', 'spammer', 'pointer']) for (const e of watch(i, bot(k, i, k === 'novice' ? { stand: v => v.sister > 0 } : {})).events) seen.add(e.e)
  for (const e of ['her', 'chew', 'near', 'grab', 'drop', 'got', 'freeze', 'flick', 'landing', 'act', 'cheated', 'found', 'wrong', 'reach', 'caught', 'strike', 'show', 'stand', 'sister', 'over']) assert.ok(seen.has(e), `${e} never happened`)
  for (const e of seen) assert.match(text, new RegExp(`\\b${e}\\b`), e)
})
test('the ranking: more tangerines first, then the shorter run', () => { assert.deepEqual([{ score: 40, time: 50 }, { score: 41, time: 90 }, { score: 40, time: 40 }].sort(ranking).map(x => x.time), [90, 40, 50]) })
// ---- what the numbers are for. These may fail after a change of TUNE, and then the change was a bad one
test('a flick in the middle of a stare beats none, one just to make an opening gains nothing, and spamming is worst', () => {
  // Since the queen can be found out, a flick is worth far less than it was. Who reads her and flicks used to beat all four about 2.5 times as often as who only reads her; now it is about 1.1 times.
  // So say the rules alone. With the pictures and her films in between it was 1.6 to 1.7 times, and it is less than 1.2 now.
  // Pointing at the right moment wins hands that only a flick could win before. That is a change of the game, not of this test: the flick helps a little, it is no longer the way to beat her.
  // on the whole road: since there is one hand to win from the champion, a flick earns its price at the queen's table. Whoever stands up before her must at least not lose by it
  const worth = (stand, names) => names.map(k => score(many({ ...kinds[k], stand }, 3000))), [saver, reader, opener, spammer] = worth(never, ['saver', 'reader', 'opener', 'spammer']), [early, quiet] = worth(after(3), ['saver', 'reader'])
  assert.ok(early > quiet * 0.95, `${early} ${quiet}`); assert.ok(saver > reader * 1.05 && opener < reader * 1.1 && spammer < reader * 0.5, [saver, reader, opener, spammer].map(x => x.toFixed(1)).join(' ')) })
test('a flick in a stare pays whatever the input, though little since the queen can be found out: mouse, trackpad, hold-only, slow person', () => { for (const [n, o, opt] of [['mouse', {}, {}], ['trackpad', { slow: 85 }, {}], ['hold', {}, { hold: true }], ['slow', { lag: 0.36, miss: 0.25 }, {}]]) { const [a, b] = ['saver', 'reader'].map(k => mean(many({ ...kinds[k], ...o, stand: never }, 3000, opt).map(r => +(r.end === 'all')))); assert.ok(a > b, `${n} ${a} ${b}`) } })
