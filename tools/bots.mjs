// Stand-ins for people, and the questions they answer: does reading her pay, is a flick worth its price, when is it right to stand up?
// They get view(s) and nothing else: what is on the screen, a human reaction time late. Their slips and misses are guesses, not measurements.
import { create, view, rng, DT, AT, TUNE } from '../src/rules.js'
const C = AT.card, off = { x: C.x, y: C.y + 35 }, ready = { x: C.x, y: C.y - 8 }                         // waiting beside the card, and on it
const VOW = 'I CAN\'T LOOK AT YOU.'
const mean = l => l.reduce((a, b) => a + b, 0) / (l.length || 1)

// a hand on a mouse: eases towards a goal, never faster than `v`; its stillness is never perfect
function hand(r, o) {
  const m = { x: C.x, y: C.y + 55, down: false }
  m.to = (p, v = 1300) => { const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy); if (d < 6) return true
    const q = Math.min(d, Math.min(v, Math.max(120, d * 9)) * DT); m.x += dx / d * q; m.y += dy / d * q; return d < 40 }
  let dir = 1; m.pull = (v = o.slow || 150) => { m.down = true; m.does = 'pull'; if (m.x > C.x + 207) dir = -1; if (m.x < C.x + 15) dir = 1; m.x += dir * v * DT }
  m.keep = () => { m.down = true; m.does = 'keep'; m.x += (r() - 0.5) * 0.5; m.y += (r() - 0.5) * 0.5 }
  return m
}
// freeze: 'no' lets go when her eyes come, 'read' watches her mouth, 'long' never lets go, a number counts that many seconds
// point: 'read' at a hand that holds a card, 'sleeve' at every hand that moves, or with nth: 2 at the second one only, 'always' round and round while nothing else is to do, for those who go by the clock alone
// flick: 'save' when a stare turns serious and the card is worth it, 'open' to make an opening when none comes, 'both', 'panic' at every stare, 'spam' whenever it can
export function player(kind, seed, look = view) {
  const r = rng(seed * 13 + 5), m = hand(r, kind), film = [], taught = { ...kinds.reader, stand: kind.stand }
  let pulled = 0, clock = 0, lag = 16, plan = null, timer = 0, handNo = -1, lastAct = null, missAct = false, fooled = false, still = 0, slip = 0, jaw = 0, grab = null, thrown = -9, moves = 0, act = null
  const drop = () => { plan = null; timer = pulled = 0; still = 0 }, out = () => ({ ...m })
  const can = v => !v.flick && v.pile > v.price && clock - thrown > 0.6 && (o.flick === 'spam' || v.flicks < (o.most ?? 2) - (v.sister === 3 ? 1 : 0)), send = () => { m.flick = true; thrown = clock }
  const start = () => { if (Math.hypot(m.x - ready.x, m.y - ready.y) > 25) { m.to(ready, 900); return false } return true }
  let o = kind
  return s => {
    const now = look(s); o = kind.taught && now.hand < 2 ? taught : kind; film.push(now); clock += DT; const v = film[Math.max(0, film.length - 1 - lag)]; if (film.length > 60) film.shift()
    // on their way back to the deck her eyes are as good as there: nobody can see how far they still have to go
    const away = v.state !== 'watch' && (v.shut || Math.hypot(v.gaze.x - AT.deck.x, v.gaze.y - AT.deck.y) > TUNE.danger * 1.27), safe = (away || v.state === 'follow') && !v.blink && (v.chew || !o.freeze || o.freeze === 'long'); m.down = m.flick = false; m.does = null
    if (now.phase === 'choice') {
      if (now.pt < 0.5) return out()
      if (m.to(AT[o.stand(now) ? 'up' : 'stay'], 1100) && now.pt > 0.9) m.down = !(clock % 0.2 < 0.1); return out() }
    if (o.trusts && v.says === VOW && !now.got) { plan = 'slide'; still = 0; handNo = now.hand; if (pulled || start()) { m.pull(); pulled = 1 } return out() }
    if (now.phase !== 'play') { drop(); m.to(off, 700); return out() }
    if (now.hand !== handNo) { handNo = now.hand; drop(); grab = null; moves = 0; lag = Math.round(((o.lag ?? 0.27) + (r() - 0.5) * 0.08) * 60) }
    if (o.flick === 'spam' && can(now)) send()
    if (o.after) {                                                                                     // the rules tell it when she moves, and its finger is there at once
      if (s.act !== act && (act = s.act)) moves++
      if (act && moves === 2 && !s.pointed && act.t > o.after - 2 * DT) { Object.assign(m, AT.hers[act.hand]); m.down = act.t > o.after; plan = null; return out() }
    }
    if (o.point === 'sleeve') { if (!v.act) lastAct = null; else if (!lastAct) { lastAct = v.act; missAct = r() < (o.miss ?? 0.1); if (++moves < (o.nth ?? 1)) missAct = true } }
    if (o.point === 'sleeve' && v.act && !missAct && !(now.card > 0.6)) { if (m.to(AT.hers[v.act.hand], 1900)) m.down = clock % 0.2 < 0.1; drop(); return out() }
    if (o.point === 'read') {
      if (!v.act) { lastAct = null; missAct = false } else if (!lastAct) { lastAct = v.act; missAct = r() < (o.miss ?? 0.1) + (o.slope ?? 0.5) * Math.max(0, 2 - v.act.time); fooled = r() < (o.fooled ?? 0.12) }
      if (v.act && (v.act.white ? !missAct : fooled && !v.act.kind) && !(now.card > 0.6)) { if (m.to(AT.hers[v.act.hand], 1900)) m.down = clock % 0.2 < 0.1; drop(); return out() }
    }
    if (o.cheat === false && now.waits) { m.down = m.to(ready); return out() }                         // in the lessons she waits until somebody touches the card, even who wants nothing under it
    if (o.pause) {                                                                                     // by the clock: a pause, then the whole card, whatever she does
      if (o.cheat === 'flick' && !timer) m.flick = true
      timer += DT
      if (!now.got && timer > o.pause) { if (pulled || start()) { m.pull(); if ((pulled += DT) > TUNE.pull + 0.15) timer = pulled = 0 } }
      else if (o.point === 'always') { if (m.to(AT.hers[Math.floor(clock / 1.5) % 2])) m.down = clock % 0.7 < 0.1 }
      else m.to(now.got ? off : ready)
      return out()
    }
    if (o.cheat === false || now.got) { m.to(off, 700); return out() }
    if (v.reach) { grab ??= now.card > 0.15 || r() < (o.nerve ?? 0.5)                                    // she reaches for the card: one last grab?
      if (grab && !(v.reach > 0.68 && now.card < 0.8 && !(o.nerve > 0.5))) { if (now.card || start()) m.pull(); return out() }
      drop(); m.to(off, 700); return out() }
    if (plan === 'slide') {
      if (now.card === 0 && !still && !start()) { if (!safe) drop(); return out() }
      if (safe || (now.card > 0.9 && now.card < 1 && !still)) { still = 0; m.pull(); return out() }
      if (!still) { jaw = 0; slip = r() < (o.shaky ?? 0.04) ? 1 : 0 }                                    // now and then a hand just moves
      still += DT; const sure = v.doubt + (r() - 0.5) * 0.1
      const go = o.freeze === 'long' ? false : o.freeze === 'read' ? (away ? false : v.sister === 3 ? sure > (o.nerves ?? 0.8) : v.chew || now.card > 0.85 ? sure > (o.limit ?? 0.85) : (jaw += DT) > 0.12) : typeof o.freeze === 'number' ? still > o.freeze : now.card < 0.92
      const save = ['save', 'both'].includes(o.flick) && now.card > (o.worth ?? 0.5) && (go || v.stare && v.sister === 3 && sure > 0.62), panic = o.flick === 'panic' && v.stare
      if ((save || panic) && now.stare && can(now)) { send(); m.keep(); return out() }
      if (clock - thrown < lag / 60 + 0.1 && now.card) { m.keep(); return out() }                        // it is in the air: wait until her eyes go with it
      if (go || (now.card === 0 && still > 0.2)) { drop(); return out() }
      m.keep(); if (slip && still > 0.6) { m.y += 12; slip = 0 }
      return out() }
    if (safe && !v.act) { plan = 'slide'; return out() }
    timer += DT; const there = m.to(ready, 700)
    if (['open', 'both'].includes(o.flick) && there && timer > (o.wait ?? 1.2) && can(now) && !now.act) { send(); timer = 0 }
    return out()
  }
}
// Somebody who has never heard of the game, is slow, and does what the screen says and nothing else. look: the picture that is up. It reads only words, the small hand and its own hand
export function pupil(seed, look, hold = false) {
  const [still, let_] = hold ? ['DON\'T PRESS', 'MOVE AWAY!'] : ['DON\'T MOVE', 'LET GO!'], r = rng(seed * 7 + 3), m = hand(r, { slow: 100 }); let clock = 0, pulling = false, was = '', since = 0, read = ''
  return () => {
    clock += DT; const p = look(), says = p.film ? 'film' : p.word || (p.shows ? 'hand' : p.phase); m.down = m.flick = false; m.does = null
    if (says !== was) { was = says; since = clock }
    if (clock - since > 0.55 + 0.15 * r()) read = says                                                    // to see that a word is new, and to read it
    if (p.phase === 'choice') { m.down = m.to(AT.stay, 700) && clock - since > 2.5; return { ...m } }
    if (p.phase !== 'play' || p.film || p.own === TUNE.nine) { pulling = false; m.to(ready, 500); return { ...m } }
    if (read === let_) pulling = false
    if (!pulling && p.shows && clock - since > 2) pulling = true                                       // has watched the small hand once
    if (!pulling) m.to(ready, 500); else if (read === still) m.keep(); else m.pull()
    return { ...m }
  }
}
export const never = () => false, after = n => v => v.sister + 1 >= n   // stands up after beating so many sisters
const reader = { point: 'read', freeze: 'read' }, quick = { miss: 0, slope: 0.12, fooled: 0, lag: 0.2, shaky: 0.02 }
export const kinds = {
  reader: { ...reader, stand: after(3) },                               // the good reader: freezes, watches her mouth, lets go when it goes still. Never flicks
  saver: { ...reader, flick: 'save', stand: after(3) },                 // the same, and buys her eyes off when a stare turns serious
  early: { ...reader, flick: 'save', worth: 0.1, stand: after(3) },     // the same, but does not ask how far out the card is
  opener: { ...reader, flick: 'open', stand: after(3) },                // the same, but flicks only to make an opening
  both: { ...reader, flick: 'both', stand: after(3) },
  panicker: { ...reader, flick: 'panic', stand: after(3) },             // flicks at every stare
  spammer: { ...reader, flick: 'spam', stand: after(3) },               // flicks whenever there is something to flick
  sharp: { ...reader, ...quick, stand: after(3) },
  trusting: { ...reader, ...quick, trusts: true, stand: after(3) },     // the same, and takes the queen at her word: pulls as soon as she says that she cannot look. How soon people do that is a guess
  sharpSaver: { ...reader, ...quick, flick: 'save', stand: after(3) },
  novice: { ...reader, miss: 0.45, fooled: 0.3, lag: 0.4, shaky: 0.12, nerves: 0.92, stand: after(2) },
  first: { ...reader, miss: 0.6, fooled: 0.3, lag: 0.42, shaky: 0.15, freeze: 'long', stand: after(2) }, // a first-time player: has learnt to freeze, not yet to read her
  careful: { ...reader, freeze: 'no', stand: after(2) },                // eyes come, hand off
  counter: { ...reader, freeze: 1.1, stand: after(2) },                 // freezes, but counts instead of looking at her
  statue: { ...reader, freeze: 'long', nerve: 1, stand: after(2) },     // never lets go
  greedy: { ...reader, freeze: 'no', nerve: 1, stand: never },
  nopoint: { freeze: 'read', stand: after(3) },                         // never points at her
  sleeve: { ...reader, point: 'sleeve', flick: 'save', stand: after(3) }, // the saver, but points whenever a hand of hers goes away, and does not look what it holds
  blind: { ...reader, ...quick, point: 'sleeve', stand: after(3) },     // the same beside sharp: misses no movement, and never looks what is in the hand
  second: { ...reader, ...quick, point: 'sleeve', nth: 2, stand: after(3) }, // lets the first movement pass, for it is mostly a scratch, and points at the second
  hasty: { ...reader, ...quick, point: '', after: 0.2, stand: after(3) }, // the same a fifth of a second after it begins, when nobody can have seen anything. No person is so quick, it is there to look for a hole in the rules
  // mindless: they do not look at her at all. Those who cheat have been taught in the two lessons like everybody else
  catcher: { cheat: false, point: 'read', stand: after(2) },
  honest: { cheat: false, stand: after(2) },
  timer: { cheat: 'timer', pause: 1, taught: true, stand: after(2) },
  stayer: { cheat: 'timer', pause: 0.05, taught: true, stand: never },
  flicker: { cheat: 'flick', pause: 0.3, taught: true, stand: after(2) },
  pointer: { point: 'always', cheat: 'timer', pause: 1.2, taught: true, stand: after(2) },
}
export const mindless = ['honest', 'catcher', 'timer', 'stayer', 'flicker', 'pointer']
// the same person on the hold-only setting: down pulls, up freezes, leaving the card lets go. `slow` and whole px stand in for a trackpad
export const held = p => s => { const m = p(s); return { ...(m.does ? { ...C, down: m.does === 'pull' } : s.held ? { x: C.x + 170, y: C.y, down: false } : m), flick: m.flick } }
const whole = p => s => { const m = p(s); return { ...m, x: Math.round(m.x), y: Math.round(m.y) } }
export function run(o, seed, opt) { const s = create(seed, opt), b = player(o, seed), p = opt?.hold ? held(b) : o.slow ? whole(b) : b; while (s.phase !== 'over' && s.t < 600) { s.step(p(s)); s.events.length = 0 } return { ...s.summary(), road: s.road } }
export const many = (o, N, opt) => Array.from({ length: N }, (_, i) => run(o, i + 1, opt)), top = (R, q) => R.map(x => x.score).sort((a, b) => a - b)[Math.floor(R.length * q)]
// how many runs with a score share it with another run
const shared = R => { const l = R.filter(x => x.score).map(x => x.score), c = {}; for (const x of l) c[x] = (c[x] || 0) + 1; return { values: Object.keys(c).length, most: Math.max(0, ...Object.values(c)) / (l.length || 1) } }

// ---- tables. node bots.mjs [seeds] [road|solo|stand|ways|dumb]
const f = (v, n = 0, w = 5) => v.toFixed(n).padStart(w), pc = (l, g) => f(100 * mean(l.map(x => +!!g(x))), 0, 3)
const node = import.meta.filename ? (await import('node:process')).default : { argv: [] }                      // a page may import this file too
if (import.meta.filename && node.argv[1] === import.meta.filename) {
  const N = Number(node.argv[2] || 200), part = node.argv[3] || 'road', names = TUNE.sisters.name
  if (part === 'road') { // nobody stands up here: how far does each get? and of those who sit down with a sister, how many beat her at the first try
    console.log(`${N} seeds, nobody stands up\nkind       | meets ${names.slice(1).join(' ')} | beats all | first try: ${names.join(' ')} | strikes | sec`)
    for (const [k, o] of Object.entries(kinds)) { const R = many({ ...o, stand: never }, N), met = i => R.filter(x => x.met > i)
      console.log(k.padEnd(10), '|', [1, 2, 3].map(i => pc(R, x => x.met > i) + '%').join(' '), '|', pc(R, x => x.end === 'all') + '%', '|', names.map((_, i) => met(i).length > 4 ? pc(met(i), x => x.road[i].beat && x.road[i].clean) + '%' : '   -').join(' '), '|', f(mean(R.map(x => x.strikes)), 2), '|', f(mean(R.map(x => x.time)))) } }
  if (part === 'solo') {
    console.log(`${N} seeds each, standing up where they would\nkind        mean median p90  max | caught  out | freezes: held let-go flick moved doubt | flicks paid ignored | hers seen | scores, most shared | sec`)
    for (const [name, o] of Object.entries(kinds)) { const R = many(o, N), m = k => mean(R.map(x => x[k])), c = shared(R)
      console.log(name.padEnd(10), f(m('score')), f(top(R, .5)), f(top(R, .9)), f(top(R, .9999)), '|', f(m('caught'), 2), pc(R, x => x.end === 'out') + '%', '|', f(m('freezes'), 1, 4), ':', f(m('held'), 1, 4), f(m('let'), 1, 4), f(m('flick'), 1, 4), f(m('moved'), 2, 4), f(m('doubt'), 2, 4), '|', f(m('flicks'), 1, 4), f(m('paid'), 1, 4), f(m('ignored'), 1, 4), '|', f(m('hers'), 1, 4), f(m('seen'), 1, 4), '|', f(c.values, 0, 3), f(c.most * 100, 0, 3) + '%', '|', f(m('time'))) } }
  if (part === 'ways') for (const [n, o, opt] of [['mouse', {}, {}], ['trackpad, slow whole px', { slow: 85 }, {}], ['hold only', {}, { hold: true }], ['slow person', { lag: 0.36, miss: 0.25 }, {}]]) for (const k of ['reader', 'saver']) { const R = many({ ...kinds[k], ...o }, N, opt), m = q => mean(R.map(x => x[q])); console.log(k.padEnd(7), n.padEnd(24), 'mean', f(m('score')), 'median', f(top(R, .5)), '| caught', f(m('caught'), 2), '| freezes', f(m('freezes'), 1), '| sec', f(m('time'))) }
  if (part === 'stand') { console.log('mean / median score when standing up after beating so many sisters')
    for (const k of ['sharpSaver', 'sharp', 'both', 'saver', 'opener', 'panicker', 'spammer', 'reader', 'novice', 'first', 'careful']) console.log('  ' + k.padEnd(10), [1, 2, 3, 4].map(n => { const R = many({ ...kinds[k], stand: after(n) }, N); return `${n}: ${f(mean(R.map(x => x.score)), 1, 5)}/${f(top(R, .5), 0, 3)}` }).join('   ')) }
  if (part === 'dumb') { const best = o => Math.max(...[1, 2, 3, 4].map(n => mean(many({ ...o, stand: after(n) }, N).map(x => x.score)))), good = best(kinds.reader); console.log('good reader', f(good))
    const l = [...mindless.map(k => [k, kinds[k]]), ...[0.2, 0.6, 2].map(pause => ['timer ' + pause, { ...kinds.timer, pause }])].map(([k, o]) => [k, best(o), pc(many({ ...o, stand: never }, N), x => x.met > 2)]); for (const [k, v, m] of l) console.log(k.padEnd(10), f(v), 'meets the third', m + '%')
    const near = l.filter(x => x[1] > good * 0.8); console.log('mindless within 20% of the good reader:', near.map(x => x[0]).join(', ') || 'none'); node.exitCode = near.length ? 1 : 0 }
}
