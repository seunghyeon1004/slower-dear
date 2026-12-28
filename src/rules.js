// Four sisters, one table, your own tangerines. The rules only: no page, no drawing, no clock of its own, no Math.random.
// Same seed and same inputs give the same run, so a recording is the seed and the inputs, and a replay is this file run again.
//
//   const s = create(seed)
//   s.step({ x, y, down, flick })    60 times a second. x, y in the 1280 x 720 space of TUNE.at; down = button held; flick = the key was hit
//   view(s)                          everything a player can see, for the picture, and the only thing a bot may read
//   s.events                         what has just happened, for picture and sound. The reader empties it: s.events.splice(0)
//   s.summary()                      the result
//
// Events:
//   her     { state, lie, seconds }  she does something else: watch, away, laugh, stare, rest, follow, act, reach, shame. lie: she only seems to look away. Every look away goes to screen right
//   chew    { on }                   the tell: on, she is at ease. Off, she is on to something
//   near    { step }                 her doubt has passed 1, 2 or 3 quarters
//   grab, drop, got { late }         your hand on the card, off it with the card slipping back, the nine is yours
//   freeze  { how }                  a stare has ended without a catch: held, let (you let go), flick
//   flick   { n, seconds }           n tangerines leave your pile, her eyes follow for so long (0: she ignores it)
//   landing { n, heap }              they are in the heap, at screen right, where her eyes have gone
//   act     { hand, kind, real, turn }  a hand of hers moves: a cheat of kind 1 or 2, or only a scratch (kind 0). turn: seconds until her head is turned away and her arm goes
//   cheated { hand }                 she has done it, and nobody said a word
//   found   { hand, won }            you have found her out     late: she has done it, but you pointed too late, and nothing happens
//   poor    { late }                 you wanted to flick a tangerine and have none to spare, or late: she is reaching for the cards already. It costs nothing
//   wrong   { hand }                 you pointed at an honest hand: she shows it to you, and the hand of cards is lost
//   reach                            her tangerine is eaten, she reaches for your card
//   caught  { by, lost }             by: moved, doubt, grab     strike { n } a lost hand, for whatever reason
//   show    { result, beaten }       the cards are open: win, lose, tie
//   stand, sister { index, name }    you stand up, or the next one sits down     over { end, score }  end: up, all, out
export const DT = 1 / 60, W = 1280, H = 720

export const TUNE = {
  // ---- the four sisters, one column each
  sisters: {
    name:   ['tiny', 'laugh', 'champion', 'queen'],
    hands:  [2, 1, 1, 1],                                   // hands you must win from her
    play:   [10, 9.5, 7, 6.05],                                  // seconds until her tangerine is eaten and she reaches for your card. More makes her harder: while she reaches she does not look at you, and a pull still counts
    cards:  [[1, 7], [1, 7], [1, 7], [6, 8]],               // her card, from and to
    tau:    [0.2, 0.08, 0.11, 0.14],                        // how lazily her eyes move, seconds
    blink:  [0.32, 0.25, 0.2, 0.2],                         // warning before her eyes come back, seconds. Laugh: she stops dead, and her lids are still shut for so long
    watch:  [[1.2, 1.9], [0.9, 1.5], [1.4, 2.2], [1.4, 2.2]], // how long she watches the deck
    away:   [[1.7, 2.3], [0.7, 1.6], [1.0, 1.5], [0.9, 1.3]], // how long she looks elsewhere, or laughs
    rest:   [2.1, 1.2, 1.4, 0.6],                          // how long she turns away after you have sat out a stare
    back:   [0, 0, 0.8, 1],                                 // chance that she feels the pull and looks back in the middle of it
    backAt: [[0.5, 0.5], [0.3, 0.8], [0.3, 0.8], [0.3, 0.8]], // and how much of the card is out when she does
    fake:   [0, 0, 0.5, 0],                                 // chance that a look away is a lie. Then her jaw is still: her mouth never says the opposite
    grave:  [0, 0.4, 0.1, 0.97],                           // chance that a stare is a serious one
    look:   [[0.9, 1.3], [0.6, 1.0], [0.8, 1.4], [0, 0]],   // length of a light stare. The queen has none: hers ends when the segment is eaten or put down
    heavy:  [[1.6, 2.2], [1.8, 2.6], [2.0, 3.0], [0, 0]],   // length of a serious one
    doubt:  [6, 2.4, 2.4, 4],                             // seconds of staring until she is sure
    her:    [[0, 0], [0], [2, 2], [1]],                     // how she cheats in each of her hands: 0 not, 1 sleeve, 2 lap. One way for each sister, as it is drawn
    chance: [0, 0, 0.95, 0.5],                              // chance that she does. The champion: you have one hand to see it in
    decoy:  [0, 0, 1, 1],                                   // and if she does not: chance that her hand goes there all the same, for a scratch
    shame:  [0, 0, 3, 3],                                   // found out: for so long she cannot meet your eye, and that is time for a whole card
    vow:    [0, 0, 1, 1],                                   // and not even when she feels the pull
    both:   [0, 0, 1, 1],                                   // and if she does: chance of a scratch in the same hand, before it or after it
    opens:  [0, 0, 2 / 12, 3 / 12],                         // seconds from the beginning of a movement until one sees into her lap or her sleeve, if her head is turned away already
    follow: [[0.8], [0.8, 0.4], [0.95], [0.5]], // your first, second, third flick at her: how long her eyes go with it. No number: she ignores it, and the last two fall for it only once
  },
  // ---- tangerines
  base: 10,            // the pile after the first sister. Every later one doubles it
  heap: 10,            // in the heap at the start: for finding her out, and for beating the queen
  cap: 60,             // the heap holds no more
  price: [0.15, 0.3, 0.5], // part of your pile that the first, second, third flick at one sister costs, at least one tangerine
  calm: 0.5,           // part of her doubt that is left after a flick
  wrong: { eyes: 8 / 12, joy: 14 / 12, lost: 18 / 12, seconds: 31 / 12, warned: 39 / 12 }, // you pointed at an honest hand. First you see that it was one, then she looks at you, then she laughs, then your tangerines go. In seconds, so many drawings. warned: all of it when it was the first hand you lost
  strikes: 2,          // lost hands until you are out
  // ---- seconds between the hands
  deal: 0.7, enter: 1.2, show: 1.4, ouch: 0,                     // the strike itself is a film of its own, and the rules wait for it
  warned: 31 / 12, out: 23 / 12, // the cards lie open for so long when you have lost your first hand, and your last: first what she takes, then LAST WARNING for as long as after a hit, or OUT!
  choice: 7,           // no answer for so long: you stay, and the next sister sits down
  ready: 0.3,          // a button cannot be hit earlier than this
  // ---- your hand
  pull: 2.05,          // the whole card at full speed, seconds
  full: 75, still: 22, // px per second: full speed from here, and below this the hand is still
  smooth: 0.06,        // seconds over which the speed is measured
  slip: 0.25,          // seconds for the card to slip back
  visible: 0.08,       // less of the card than this cannot be seen
  nine: 9,             // what lies under the deck
  // ---- the stare
  early: 0.7, again: 0.6, // her first watch of a hand, and the one after you have let go, are this much shorter
  loose: [0.85, 1.15], // rests and laughs vary by so much
  settle: 0.45,        // time to stop after her eyes arrive
  jitter: 4,           // px that never count
  nudge: 0.16,         // doubt for each px beyond
  moved: 0.15,         // caught within so many seconds of a nudge: the hand was to blame
  danger: 223,         // px from the deck within which her eyes see your hand
  tell: [0.3, 0.5],    // seconds until her mouth shows what kind of stare it is
  beat: [0.4, 0.75],   // seconds between her changes of mind
  rates: [0.5, 1, 1.5], queenRates: [-0.8, 1.5, 2.8, 4], // how fast doubt grows after each change
  light: 0.7, serious: 1.2, // doubt grows at this pace in a light and in a serious stare
  more: [0.8, 0.4],    // and faster the more card is out: this much, and this much times the card
  longest: 7, hurry: 2, // after so many seconds the queen makes up her mind at this pace
  forget: 0.1,         // doubt that fades in a second
  half: 0.5,           // where the queen's segment stops
  trap: 0.7, trapped: 0.25, trapMost: 0.6, // you believed a false look: chance of a serious stare, doubt added, and no more than this
  count: 0.5,          // a stare shorter than this is not counted as a freeze
  // ---- her hands
  herTime: [0, 14 / 12, 18 / 12], // seconds for each way of cheating: so many drawings, twelve a second. From her work, and longer by as much as her head has to come from farther
  turn: 2 / 12,        // from her work her head is turned away in this time
  herAt: [3, 5], firstAt: [3, 3.8], // when she starts, never in the first three seconds, and when she does it for the first time in a run
  decoyAt: [3, 6], decoyTime: [14 / 12, 1.7], apart: 0.8, before: 0.5, // an innocent scratch: when, how long, and so long between two movements of hers
  late: 0.25,          // pointing still counts so long after. And as long as a second movement shows nothing yet, it speaks of the first
  grace: 0.8,          // when she has been found out there is at least so much time left in the hand, after her shame if you still need a card
  // ---- the end of a hand
  reach: 1.7,          // she reaches for your card: the last chance to pull
  pause: [0.3, 1.1], honest: 1.5, tail: 0.2, // after you have the nine: a pause, her cheat or as long without one, and a little more
  lateTail: 0.5,       // the same when you got it at the last moment
  // ---- the two lessons
  lesson: { away: 7, wait: 20, got: 1, show: 2.6 }, // in both she counts the heap for so long, and no clock runs before you have the card in your hand, or until nobody seems to want it. So long after the nine is in the cards are shown: who has just done it right for the first time must not wonder what is wanted now. In the first one her card lies open
  second: { back: 0.5, grave: true, tell: 14 / 12, stay: 42 / 12, jitter: 12 }, // she looks back when half the card is out, and it is always serious: she chews for so long, then her mouth goes still before your eyes, and there is time to let go. Nobody's hand is quite still for so long, and nobody learns to keep still from being struck for it
  pairs: [[2, 4], [1, 3], [3, 5], [2, 5], [3, 6], [1, 4]], // your card and hers in the two lessons: hers beats yours, the nine beats hers
  mine: [1, 6],        // your card, from and to: always less than nine
  // ---- the flight of a tangerine
  flight: 0.58, arc: 0, // seconds from your finger to the tea, and how high, px: it rolls along the table
  // ---- places, px. Her gaze is a point in this space: the deck, or screen right, never you and never the left
  at: { deck: { x: 580, y: 612 }, card: { x: 640, y: 620 }, face: { x: 604, y: 165 }, hers: [{ x: 440, y: 370 }, { x: 790, y: 360 }],
    right: { x: 1272, y: 430 }, heap: { x: 1168, y: 484 }, pile: { x: 250, y: 520 }, bowl: { x: 190, y: 385 }, mine: { x: 848, y: 616 },
    stay: { x: 236, y: 100 }, up: { x: 1044, y: 100 } },
  size: { card: 104, hand: 80, body: [240, 440], pile: [230, 78], bowl: [170, 65], button: [204, 84] }, // how far from those places a click still counts
}
export const AT = TUNE.at
export const sisters = T => T.sisters.name.map((_, i) => Object.fromEntries(Object.entries(T.sisters).map(([k, col]) => [k, col[i]])))

export function rng(seed) { let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
// the daily ranking: more tangerines first, and with the same number the shorter run
export const ranking = (a, b) => b.score - a.score || a.time - b.time
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), within = (p, c, [w, h]) => Math.abs(p.x - c.x) < w && Math.abs(p.y - c.y) < h
export const onCard = p => far(p, AT.card) < TUNE.size.card, onPile = p => within(p, AT.pile, TUNE.size.pile) || within(p, AT.bowl, TUNE.size.bowl), onButton = (p, b) => within(p, AT[b], TUNE.size.button)
const onHer = p => AT.hers.some(h => far(p, h) < TUNE.size.hand) || (Math.abs(p.x - AT.face.x) < TUNE.size.body[0] && p.y < TUNE.size.body[1])
export const price = s => Math.max(1, Math.round(s.pile * s.tune.price[Math.min(s.flicks, s.tune.price.length - 1)]))   // what the next flick costs
const tangerine = ({ t, flight, arc }) => { const u = Math.min(1, t / flight); return { x: AT.pile.x + (AT.heap.x - AT.pile.x) * u, y: AT.pile.y + (AT.heap.y - AT.pile.y) * u - Math.sin(u * Math.PI) * arc } }

// what can be seen. A false look away is not marked here: only her mouth gives it away. laughs: seconds until her laugh stops, for her drawings alone
export const view = s => { const open = s.lesson === 'first' || s.phase === 'show' || s.phase === 'choice', { kind, at } = s.look
  return { phase: s.phase, pt: s.pt, t: s.t, end: s.end, hand: s.hand, sister: s.sis, name: s.her.name, road: s.road, strikes: s.strikes, pile: s.pile, heap: s.heap, price: price(s), flicks: s.flicks,
    mine: s.mine, hers: open ? s.hers : 0, got: s.got, card: s.card, held: s.held, eaten: 1 - Math.max(0, s.left) / s.her.play, reach: Math.min(1, s.reach / s.tune.reach), beaten: !!s.beaten, result: s.result,
    state: kind === 'fake' || kind === 'rest' ? 'away' : kind, side: typeof at === 'string' ? at : '', gaze: { ...s.gaze }, shut: s.shut, blink: s.blink, chew: s.chew, doubt: s.doubt, stare: !!s.stare, ashamed: kind === 'shame', lesson: s.lesson, waits: s.waits, laughs: kind === 'laugh' ? s.look.left : 0,
    act: s.act && { hand: s.act.hand, kind: s.act.kind, t: s.act.t, time: s.act.time, white: s.act.real && s.act.t > s.act.opens + DT / 2 }, flick: s.flick && { n: s.flick.n, ...tangerine(s.flick) } } }

// down on the card and moving, in any direction, pulls it. Down and still is the freeze. Letting go drops it, and is always safe.
// A click on your pile, or the flick key at any time, sends a tangerine into the heap.
// hold: the other way to play, without moving: down pulls, up freezes, leaving the card drops it.
// from: start at a later sister, to look at her. heap: what the last player left behind.
/**
 * @param {number} seed
 * @param {{ hold?: boolean, tune?: Object, from?: number, heap?: number, turning?: function(): number }} [ways]
 *   turning: how many seconds her head needs until it is turned away. Only the picture knows that to the drawing, so the rules ask it. Without one they guess
 */
export function create(seed, { hold = false, tune: T = TUNE, from = 0, heap = T.heap, turning = null } = {}) {
  const r = rng(seed), span = ([a, b]) => a + (b - a) * r(), whole = ([a, b]) => Math.floor(span([a, b + 1])), pick = l => l[Math.floor(r() * l.length)], Q4 = sisters(T)
  const s = { seed, t: 0, phase: 'play', pt: 0, hand: 0, sis: from, round: 0, her: Q4[from], tune: T, pile: from ? T.base * 2 ** (from - 1) : 0, heap, strikes: 0, score: 0, end: null, lesson: null, result: null, beaten: false,
    mine: 0, hers: 0, got: false, card: 0, held: false, left: 0, reach: 0, doubt: 0, stare: null, shut: false, blink: false, chew: true, watching: false, speed: 0, gaze: { ...AT.right }, look: { kind: 'watch', at: 'deck', left: 0 }, act: null, flick: null, flicks: 0, pointed: false, waits: false,
    road: Q4.slice(0, from + 1).map((_, i) => ({ beat: i < from, clean: true })), events: [], log: [],
    n: { cheats: 0, letgo: 0, hers: 0, seen: 0, wrong: 0, caught: 0, wins: 0, losses: 0, ties: 0, looks: 0, freezes: 0, held: 0, let: 0, flick: 0, moved: 0, doubt: 0, grab: 0, reaches: 0, late: 0, flicks: 0, paid: 0, ignored: 0, still: 0 } }
  const own = rng(~seed), one = Math.floor(own() * T.pairs.length), other = (one + 1 + Math.floor(own() * (T.pairs.length - 1))) % T.pairs.length   // two different ones, from a chance of their own, or every later hand would change with them
  let was = false, fresh = false, px = null, py = null, plan = {}, pulledAt = 0, clock = 0, waited = 0, rested = 0, last = null, former = null, taught = from > 2, quarter = 0
  const say = (e, more) => s.events.push({ e, ...more }), go = p => { s.phase = p; s.pt = 0 }
  const see = (kind, at, seconds, more) => { s.look = { kind, at, left: seconds, from: s.t, ...more }; say('her', { state: kind === 'fake' || kind === 'rest' ? 'away' : kind, lie: kind === 'fake', seconds }) }
  const toHeap = n => { s.heap = Math.min(T.cap, s.heap + n) }

  function deal() {
    const Q = s.her, tied = s.result === 'tie'
    Object.assign(s, { got: false, card: 0, held: false, act: null, flick: null, doubt: 0, stare: null, reach: 0, left: Q.play, pointed: false, chew: true, result: null }); last = former = null; clock = 0; rested = 0; plan = {}; quarter = 0
    s.lesson = s.sis === 0 && s.hand < 2 ? ['first', 'second'][s.hand] : null
    s.mine = whole(T.mine); do s.hers = whole(Q.cards); while (s.hers === s.mine)                      // never the same card from the start
    if (s.lesson) [s.mine, s.hers] = T.pairs[s.hand ? other : one]
    s.waits = false; if (s.lesson === 'first') return aside()
    see('watch', 'deck', span(Q.watch) * T.early)
    if (s.lesson === 'second') { plan.back = T.second.back; plan.teach = T.second } else if (r() < Q.back) plan.back = span(Q.backAt)
    const kind = Q.her[s.round], firstTime = kind && !taught                                            // the first cheat of a run is certain, and comes early
    if (kind && !tied && (firstTime || r() < Q.chance)) { plan.her = { at: span(firstTime ? T.firstAt : T.herAt), kind, time: T.herTime[kind], hand: r() < 0.5 ? 0 : 1, real: true, first: firstTime }; taught = true }
    if (Q.decoy && r() < (plan.her ? Q.both : Q.decoy)) {
      plan.fake = { at: span(T.decoyAt), kind: 0, time: span(T.decoyTime), hand: r() < 0.5 ? 0 : 1, real: false }
      if (plan.her) { const [one, two] = r() < T.before ? [plan.fake, plan.her] : [plan.her, plan.fake]; one.at = plan.her.at; two.at = one.at + one.time + T.apart + span(T.pause) }
    }
  }
  function strike() { const lost = s.pile; s.strikes++; s.n.losses++; s.road[s.sis].clean = false; toHeap(s.pile); s.pile = 0; s.result = 'lose'; say('strike', { n: s.strikes, lost }) }
  function caught(by) {
    if (s.stare) { if (s.stare.t > T.count) s.n.freezes++; s.stare = null }
    s.n[by]++; s.n.caught++; s.log.push({ who: 'you', from: pulledAt, to: s.t, caught: true, by }); s.card = 0; s.held = false
    say('caught', { by, lost: s.pile }); go('ouch'); strike()
  }
  function finish(end) { s.end = end; s.score = s.pile; go('over'); if (end === 'up') say('stand'); say('over', { end, score: s.score }) }
  function wander() { // nothing else on her mind: the deck, and away, and the deck
    const Q = s.her
    if (s.look.kind === 'laugh') return see('watch', 'deck', span(Q.watch), { lids: Q.blink })
    if (s.look.at !== 'deck') return see('watch', 'deck', span(Q.watch))
    if (Q.name === 'laugh') return see('laugh', 'deck', span(Q.away))
    if (r() < Q.fake) return see('fake', 'right', span(Q.away))
    aside()
  }
  function aside() { waited = 0; s.waits = !!s.lesson && !s.held && !s.got; see('away', 'right', s.lesson ? T.lesson.away : span(s.her.away)) }
  function flick() { // one of your own. Her eyes go with it, less every time, and it costs more every time. Never the last one
    const n = price(s), seconds = s.her.follow[s.flicks] ?? 0
    if (s.flick || s.got) return
    if (s.reach || s.pile <= n) return say('poor', { late: !!s.reach })
    s.pile -= n; s.flicks++; s.n.flicks++; s.n.paid += n; s.flick = { n, t: 0, flight: T.flight, arc: T.arc }; say('flick', { n, seconds })
    if (!seconds) { s.n.ignored++; return }
    if (s.look.kind === 'act' || s.look.kind === 'shame') return                                        // she is not looking at you anyway
    if (s.stare) { endLook('flick'); s.doubt *= T.calm }
    see('follow', 'heap', seconds)
  }
  const coming = () => [plan.her, plan.fake].filter(Boolean).sort((a, b) => a.at - b.at)               // what her hands will still do
  function landed() { rested = clock + T.apart; const a = former = s.act; if (a.real) { last = { hand: a.hand, before: s.hers, ago: 0 }; s.hers = T.nine; s.n.hers++; s.log.push({ who: 'her', kind: a.kind, hand: a.hand, from: s.t - a.time, to: s.t }); say('cheated', { hand: a.hand }) } s.act = null }
  function point() {
    const a = s.act, shut = a && former && a.t <= a.opens + DT; s.pointed = true                      // shut: nobody can have seen anything of this movement, so the finger speaks of the one before
    if (shut ? !former.real : a ? !a.real : !last) return blame()
    if (shut || !a && last.ago >= T.late) return say('late')                                                    // she did do it: no price for being slow, or her clean hand would be a lie
    if (a) landed()                                                                                   // she puts the card back, pays the heap and cannot meet your eye: an opening, not a won hand
    const { hand, before } = last, won = s.heap; s.hers = before; last = null; s.log.at(-1).seen = true; s.n.seen++; s.pile += won; s.heap = T.heap; say('found', { hand, won })
    const { shame } = s.her; see('shame', 'right', shame); s.left = Math.max(s.left, s.got ? T.grace : shame + T.grace); s.reach = 0
    fresh = true; px = null                                                                           // her film lies between this step and the next, and the hand has come from anywhere
  }
  function blame() { // you see her honest hand first, and only then what it costs. A lost hand takes the whole pile, so nothing is paid on top
    const hand = s.act?.hand ?? (px < (AT.hers[0].x + AT.hers[1].x) / 2 ? 0 : 1)
    s.act = { hand, kind: 0, real: false, t: 0, time: 99 }; Object.assign(s, { stare: null, reach: 0, card: 0, held: false }); s.n.wrong++; say('wrong', { hand }); go('wrong')
  }
  function settle() {
    s.result = s.mine > s.hers ? 'win' : s.mine === s.hers ? 'tie' : 'lose'; s.beaten = false; go('show')
    if (s.result === 'lose') strike()
    if (s.result === 'tie') s.n.ties++                                                                  // played again, and she does not dare the same trick twice running
    if (s.result === 'win') { s.n.wins++; s.round++
      s.beaten = s.round >= s.her.hands
      if (s.beaten) { s.road[s.sis].beat = true; s.pile = s.pile ? s.pile * 2 : T.base; if (s.sis === Q4.length - 1) { s.pile += s.heap; s.heap = T.heap } } }
    say('show', { result: s.result, beaten: s.beaten })
  }
  const again = () => { s.hand++; deal(); go('deal') }
  function nextSister() { s.sis++; s.her = Q4[s.sis]; s.round = 0; s.beaten = false; s.flicks = 0; s.road.push({ beat: false, clean: true }); say('sister', { index: s.sis, name: s.her.name }); again(); go('enter') }

  s.step = ({ x, y, down, flick: key }) => {
    if (s.phase === 'over') return
    const p = { x, y }, press = down && (!was || fresh && onCard(p)), d = px == null ? 0 : Math.hypot(x - px, y - py); was = down; fresh = false; px = x; py = y   // fresh: the table is free again, and a hand that lies on the card with the button down has hold of it
    s.t += DT; s.pt += DT; s.speed += (d / DT - s.speed) * (1 - Math.exp(-DT / T.smooth))
    if (last) last.ago += DT
    if (s.flick && (s.flick.t += DT) >= T.flight) { toHeap(s.flick.n); say('landing', { n: s.flick.n, heap: s.heap }); s.flick = null }
    const playing = s.phase === 'play'
    if (playing) { if (key || (press && onPile(p) && !s.held)) flick(); if (s.look.lids > 0) s.look.lids -= DT; if (!s.waits && (s.look.left -= DT) <= 0) wander() }
    eyes()
    if (playing) { play(down, press, p); return face() }
    if (s.phase === 'deal' || s.phase === 'enter') { if (s.pt > T[s.phase]) { go('play'); fresh = true } } // you were quicker than the cards: your hand is on them already
    else if (s.phase === 'ouch') { if (s.pt > T.ouch) s.strikes >= T.strikes ? finish('out') : again() }
    else if (s.phase === 'wrong') { if (s.act && s.pt > T.wrong.lost) { s.act = null; strike() } if (s.pt > (s.strikes < T.strikes ? T.wrong.warned : T.wrong.seconds)) s.strikes >= T.strikes ? finish('out') : again() }
    else if (s.phase === 'show') { if (s.pt > (s.result === 'lose' ? s.strikes < T.strikes ? T.warned : T.out : s.lesson === 'first' ? T.lesson.show : T.show)) s.beaten ? s.sis === Q4.length - 1 ? finish('all') : go('choice') : s.strikes >= T.strikes ? finish('out') : again() }
    else if (s.phase === 'choice') {
      if (press && s.pt > T.ready && onButton(p, 'up')) finish('up')
      else if (s.pt > T.choice || press && s.pt > T.ready && onButton(p, 'stay')) nextSister() }
  }
  function face() { // what her face shows now
    const L = s.look, playing = s.phase === 'play', chew = s.phase !== 'wrong' && (s.stare ? s.stare.chew : L.kind !== 'fake')
    s.shut = playing && (L.kind === 'laugh' || L.lids > 0)
    s.blink = playing && (L.lids > 0 || L.at !== 'deck' && L.kind !== 'fake' && L.left < s.her.blink)
    if (chew !== s.chew) { s.chew = chew; say('chew', { on: chew }) }
  }
  function eyes() {
    face()
    const L = s.look, at = AT[L.at], k = 1 - Math.exp(-DT / s.her.tau)
    s.gaze.x += (at.x - s.gaze.x) * k; s.gaze.y += (at.y - s.gaze.y) * k
    // eyes on the deck see your hand, and a false look sees everything
    s.watching = !s.shut && (L.kind === 'fake' && !s.stare || far(s.gaze, AT.deck) < T.danger && far(at, AT.deck) < T.danger)
    const now = Math.min(3, Math.floor(s.doubt * 4)); if (now > quarter) say('near', { step: now }); quarter = now
  }
  function hand(down, press, p) {
    let moving; const had = s.held
    if (hold) { if (press && onCard(p)) s.held = true; else if (!onCard(p) || (!down && !s.card)) s.held = false; moving = down ? 1 : 0 }
    else { if (press && onCard(p)) s.held = true; if (!down) s.held = false; moving = s.speed < T.still ? 0 : Math.min(1, s.speed / T.full) }
    if (s.got) return
    if (s.held && !had) say('grab')
    const q = s.stare; if (q?.anchor && !hold && far(p, q.anchor) <= q.jitter + q.over) moving = 0       // trembling where she has let it pass does not pull the card on
    if (!s.held) { if (had && s.card > T.visible) { s.n.letgo++; say('drop') } s.card = Math.max(0, s.card - DT / T.slip); return }
    if (!moving) return
    if (!s.card) pulledAt = s.t
    s.card = Math.min(1, s.card + moving * DT / T.pull)
    if (plan.back && s.card >= plan.back) { plan.back = 0; if (s.look.at !== 'deck' && !['act', 'follow', s.her.vow && 'shame'].includes(s.look.kind) && !s.reach) s.look.left = Math.min(s.look.left, s.her.blink) }
    if (s.card < 1) return
    s.stare = null; s.got = true; s.held = false; s.mine = T.nine; s.card = 0; s.n.cheats++; s.log.push({ who: 'you', from: pulledAt, to: s.t }); if (s.reach) s.n.late++; say('got', { late: s.reach > 0 })
    if (s.reach) { s.left = T.lateTail; s.reach = 0; plan = {}; return }
    const wait = Math.max(T.herAt[0] - clock, span(T.pause)), left = coming(); let end = wait + T.honest   // the same pause whatever comes, or the pause would give her away
    left.forEach((a, i) => { a.at = Math.min(a.at, clock + (i ? end + T.apart : wait)); end = a.at + a.time - clock })
    s.left = Math.min(s.left, s.lesson ? T.lesson.got : end + T.tail)
  }
  function endLook(how) { if (s.stare.t > T.count) { s.n.freezes++; s.n[how]++; if (!s.stare.lesson) s.n.still = Math.max(s.n.still, s.stare.t); say('freeze', { how }) } s.stare = null } // still: the longest look of a run that you got away with. In the lesson she waits for you, that is no feat
  function stare(p, down) { // her eyes are on your hand and the card is half out: the place where you hold your breath
    const Q = s.her, queen = Q.name === 'queen'
    if (!s.stare) {
      if (!(s.watching && s.held && s.card > T.visible)) { s.doubt = Math.max(0, s.doubt - T.forget * DT); return }
      const lied = s.look.kind === 'fake', lesson = plan.teach, grave = r() < (lied ? T.trap : Q.grave) || !!T[s.lesson]?.grave; s.n.looks++
      s.stare = { t: 0, stay: Math.max(span(grave ? Q.heavy : Q.look), lesson?.stay ?? 0), on: 0, beat: span(T.beat), rate: 1, over: 0, anchor: null, nudged: -9, grave, lesson, jitter: lesson?.jitter ?? T.jitter, tell: Math.max(span(T.tell), lesson?.tell ?? 0), chew: true }
      if (lied) s.doubt = Math.min(T.trapMost, s.doubt + T.trapped)                                     // you believed her, and she saw it
      if (queen) s.doubt = Math.max(T.half, s.doubt)                                                    // the segment has stopped halfway. 
      return see('stare', 'deck', 99)
    }
    const q = s.stare; q.t += DT
    if (!s.held) { endLook('let'); if (queen) s.doubt = 0; return see('watch', 'deck', span(Q.watch) * T.again) }
    q.chew = q.t < q.tell || !q.grave                                                                   // still chewing: only passing the time. The mouth goes still: let go
    if (!q.chew) plan.teach = null                                                                      // she has shown it once. Whoever let go before that is shown it again
    if ((q.beat -= DT) <= 0) { q.beat = span(T.beat); q.rate = pick(queen ? T.queenRates : q.lesson ? [1] : T.rates) }                 // in the lesson her doubt grows evenly, or she would strike some who hold still before their time to let go is over
    if (queen && q.t > T.longest) q.rate = T.hurry
    if (s.watching) {
      s.doubt += DT / Q.doubt * q.rate * (queen ? (q.grave ? 1 : -1) : (q.grave ? T.serious : T.light) * (T.more[0] + T.more[1] * s.card))
      if ((q.on += DT) >= T.settle) { // time to stop is over: from here she sees every px
        q.anchor ||= p; const over = hold ? q.over + (down ? 1 : 0) : Math.max(0, far(p, q.anchor) - q.jitter)
        if (over > q.over) { s.doubt += (over - q.over) * T.nudge; q.over = over; q.nudged = q.t } }
    } else { q.on = 0; q.anchor = null; q.over = 0 }
    if (s.doubt >= 1) { s.doubt = 1; return caught(q.t - q.nudged < T.moved ? 'moved' : 'doubt') }
    if (queen ? s.doubt > 0 : q.t <= q.stay) return
    s.doubt = Math.max(0, s.doubt); endLook('held'); Q.name === 'laugh' ? see('laugh', 'deck', Q.rest * span(T.loose)) : see('rest', 'right', Q.rest * span(T.loose))
  }
  function play(down, press, p) {
    if (s.waits &&= !(press && onCard(p)) && (waited += DT) < T.lesson.wait) return                     // whoever still reads loses nothing
    clock += DT
    const [next] = coming()
    if (next && !s.act && (!s.stare || next.first) && !s.reach && clock >= Math.max(next.at, rested) && !['follow', 'shame'].includes(s.look.kind)) {
      if (s.stare) endLook('held')                                                                      // the first trick of a run does not wait for the end of a stare, or most newcomers would never see it
      const turn = turning?.() ?? (s.look.at !== 'deck' && !s.blink && s.t - s.look.from > T.turn ? 0 : T.turn)
      s.act = { ...next, t: 0, opens: s.her.opens + turn, time: next.time + Math.max(0, turn - T.turn) }; plan[next.real ? 'her' : 'fake'] = null; say('act', { hand: s.act.hand, kind: s.act.kind, real: s.act.real, turn })
      see('act', 'right', s.act.time); s.watching = false }                                                                 // an honest scratch takes her eyes off the deck as well: her head goes with her hand
    if (s.act && (s.act.t += DT) >= s.act.time) landed()
    if (press && s.her.chance && onHer(p) && !s.pointed) point()                                         // the first two never cheat, and a slip of the hand there costs nothing
    hand(down, press, p); stare(p, down); if (s.phase !== 'play') return
    // no clock runs out on you: she has eaten her tangerine and reaches for your card, eyes on that card. One last grab, or let her have it
    if (s.stare?.lesson) return                                                                         // she does not eat while she teaches, or the hand would be over before you can use it
    if ((s.left -= DT) > 0 || s.act || coming().length || s.stare || s.look.kind === 'follow') return    // and never before her own hands have done what they were going to do
    if (s.got) return settle()
    if (!s.reach) { s.n.reaches++; see('reach', 'mine', 99); say('reach') }
    if ((s.reach += DT) >= T.reach) s.held && s.card > T.visible ? caught('grab') : settle()
  }
  s.summary = () => ({ score: s.score, end: s.end, met: s.road.length, beat: s.road.filter(q => q.beat).length, time: +s.t.toFixed(2), hands: s.hand + 1, strikes: s.strikes, pile: s.pile, heap: s.heap, ...s.n })
  deal(); go('play')
  return s
}
