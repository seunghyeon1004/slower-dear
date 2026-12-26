// Which drawing of each hand is up: from the rules, the pointer and the table of the hands (test/acting.json shows its form). Pure.
// It knows no drawing by its number, no place and no count: a pull of thirty drawings is chosen like one of nine.
//
//   const mine = acting(book, turn)  turn: the count of runs on this machine. The second blow ends a run, so what comes by turns after a blow goes by runs
//   mine.step(v, pointer, events)    { right, left, patches, out }   drawings by number, 0 is none; out: px of the nine that can be seen
//   mine.struck(n)                   the right hand n twelfths after she has seen it move
//
// The state decides, at every step. A gesture is only what fills the time until something is asked of the hand: the pointer near the card cuts it.
import { AT, TUNE, onPile, onButton } from './rules.js'
import { BEAT } from './sister.js'

const FAR = 225, NEAR = 0.5                            // px around the card in which the hand comes, and how much of that way cuts a gesture
const LEAST = 4                                        // twelfths that a shape of fear stays, unless your hand has given you away
const FIRST = TUNE.tell[1]                             // seconds in which only her mouth speaks

/** @typedef {{ right?: number[][], left?: number[][], patch?: number[][], times?: number, near?: boolean }} Act  near: the pointer beside the card does not cut it */

const sum = track => track.reduce((all, [, hold]) => all + hold, 0)
/** The drawing of a track after n twelfths. It goes round, unless its last drawing stays */
function at(track, n) {
  const stays = track.at(-1)[1] === 0, all = sum(track); let left = stays ? n : n % all
  return (track.find(([, hold]) => hold === 0 || (left -= hold) < 0) ?? track.at(-1))[0]
}
const long = act => { const tracks = [act.right, act.left].filter(Boolean); return Math.max(...tracks.map(sum)) * (act.times ?? 1) || Infinity }

/**
 * @param {Object<string, any>} book
 * @param {number} [turn]
 */
export function acting(book, turn = 0) {
  /** @type {Act[]} */ let queue = []
  let clock = 0, since = 0, name = '', own = book.against.tiny, card = 0, held = false, still = 0, last = 0
  let way = 0, path = [], pulls = 0, stare = 0, level = -1, turned = 0, doubt = 0, drip = -1, thrown = -1, aim = 0, idle = 0, waits = turn, sore = false, phase = '', lies = 0, px = 0, py = 0
  const twelfths = from => Math.floor((clock - from) / BEAT)
  const play = (...acts) => { queue = acts; since = clock }

  function sit(v) { // another sister: other habits
    name = v.name; own = book.against[name]; pulls = 0; way = 0
    path = [...book.come.slice(0, -1), ...Array(own.feints).fill([...book.feint].reverse()).flat(), book.come.at(-1)]
  }

  function hear(v, events) {
    for (const { e, how, late, result, beaten } of events) {
      if (e === 'grab') pulls++
      if (e === 'got') play(late ? book.late : book.tuck, book.calm)
      if (e === 'freeze' && how === 'held') play(book.relief)
      if (e === 'flick') thrown = clock
      if (e === 'found') play(book.point, book.pay, book.hug, book.vain)
      if (e === 'wrong') play(book.point, book.wrong)
      if (e === 'caught') sore = true
      if (e === 'show') play(book.show, ...(beaten ? [book.hug, book.vain] : result === 'lose' ? [book.lose] : []))
    }
    if (v.phase === phase) return
    phase = v.phase
    if (phase === 'deal') { drip = -1; play(...(sore ? [book.shake, book.sore[turn % book.sore.length]] : [])); sore = false }
    if (['choice', 'enter', 'over'].includes(phase)) play()
  }

  // Slab, one finger, claw: how much she suspects, in thirds
  function fear(v) {
    stare = v.stare ? stare + 1 : 0
    const now = v.stare ? Math.min(book.fear.length - 1, Math.floor(v.doubt * book.fear.length)) : 0, given = v.doubt - doubt > TUNE.nudge / 2
    if (level < 0 || given && now > level || now !== level && twelfths(turned) >= LEAST && (now < level || stare > FIRST * 60)) { level = Math.max(level < 0 && !given ? 0 : now, 0); turned = clock }
    if (level === book.fear.length - 1 && drip < 0) drip = clock
    return book.fear[level]
  }

  function step(v, p, events) {
    clock++
    lies = p.x === px && p.y === py ? lies + 1 : 0; px = p.x; py = p.y
    if (v.name !== name) sit(v)
    hear(v, events)
    const free = v.phase === 'play' && !v.got, near = free ? 1 - Math.max(0, Math.min(1, (Math.hypot(p.x - AT.card.x, p.y - AT.card.y) - TUNE.size.card) / FAR)) : 0
    if (held && !v.held && free) play(book.open)
    while (queue.length && twelfths(since) >= long(queue[0])) { queue.shift(); since = clock }
    if (free && (v.held && !(queue[0] === book.relief && v.card <= card) || near > NEAR && !queue[0]?.near)) queue = []
    // Sulking lies over your card: the smallest move ends it, and while the pointer still creeps it does not begin, or it would flash
    if (book.sore.includes(queue[0]) && lies < (since === clock ? BEAT : 1)) queue = []

    // her eyes: gestures only while they are off you, and the very picture of innocence when they come back
    const off = free && !v.held && !v.blink && !['watch', 'stare', 'reach'].includes(v.state)
    if (book.wait.includes(queue[0]) && !off) play(book.back)
    if (!off || near || queue.length) idle += off ? 0 : 1; else if (++idle > book.between * BEAT) { idle = 0; play(book.wait[own.waits[waits++ % own.waits.length]]) }

    // the hand comes as the pointer comes, a drawing every other step. A press does not wait for it
    const goal = Math.ceil(near * path.length)
    way = v.held ? path.length : clock % 2 ? way : way + Math.sign(goal - way)

    let act = queue[0], n = twelfths(since)
    if (v.held && !act) {
      still = v.card > TUNE.visible && (v.stare || v.blink || v.state === 'watch') && v.card <= card ? still + 1 : 0
      if (v.stare || still > 3) { act = fear(v); n = twelfths(turned) }
    } else still = 0
    if (act !== book.fear[level]) level = -1
    if (v.phase === 'choice') { act = onButton(p, 'up') ? book.up : book.stay; n = 0 }

    let right = act?.right ? at(act.right, n) : 0, left = act?.left ? at(act.left, n) : at(book.rest.left, 0)
    if (!act?.right) {
      const step = Math.round(v.card * (book.pull.length - 1))
      if (v.held) right = pulls <= own.fists && book.fist[step] || book.pull[step]
      else right = !way ? at(book.rest.right, 0) : near === 1 && way === path.length ? at(book.feel.right, twelfths(0)) : path[way - 1]
    }

    // the left one: a tangerine
    aim = free && onPile(p) && !v.held && !v.flick && v.pile > v.price ? aim + 1 : 0
    if (aim) left = at(book.aim, Math.floor(aim / BEAT))
    if (thrown >= 0) { if (twelfths(thrown) < long(book.flick)) left = at(book.flick.left, twelfths(thrown)); else thrown = -1 }

    const patches = [act?.patch && at(act.patch, n), drip >= 0 && at(book.drop, twelfths(drip))].filter(Boolean)
    card = v.card; held = v.held; doubt = v.doubt; last = right
    return { right, left, patches, out: Math.round(v.card * book.out) }
  }

  const struck = n => n < 1 ? last : at(book.struck, n - 1)
  return { step, struck }
}
