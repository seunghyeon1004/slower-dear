// Which drawing of each hand is up: from the rules, the pointer and the table of the hands (tools/acting.json). Pure.
// It knows no drawing by its number, no place and no count: a pull of thirty drawings is chosen like one of nine.
//
//   const mine = acting(book, turn)  turn: the count of runs on this machine. The second blow ends a run, so what comes by turns after a blow goes by runs
//   mine.step(v, pointer, events)    { right, left, front, patches, out, slide, shift, still, roll }   drawings by number, 0 is none; front: the hand that lies over the other; out: px of the nine
//                                    that can be seen; slide: px from where the right hand is drawn; shift: the same for the left one, right and down; still: it hides the card; roll: twelfths of a tangerine on its way to the tea, or -1
//   mine.struck(n)                   the right hand n twelfths after she has seen it move, and the nine under it
//
// The state decides, at every step. A gesture is only what fills the time until something is asked of the hand: a press cuts it, and the pointer coming to the card.
import { AT, TUNE, onPile, onButton } from './rules.js'
import { BEAT } from './sister.js'

const FAR = 225, NEAR = 0.5                            // px around the card in which the hand comes, and how much of that way cuts a gesture
const COMES = 10                                       // px gained on the card of late, which a trembling hand never does
const LEAST = 4                                        // twelfths that a shape of fear stays, unless your hand has given you away
const FIRST = TUNE.tell[1]                             // seconds in which only her mouth speaks
const ROLLS = Math.round(TUNE.flight * 12)             // twelfths from your finger to the tea
const SLIPS = [9, 4]                                   // px of the nine that are left when the struck hand has sprung open: it slides back under the deck

/** @typedef {{ right?: number[][], left?: number[][], patch?: number[][], times?: number, near?: boolean, front?: string }} Act  near: the pointer beside the card does not cut it. front: the hand that lies over the other */

const sum = track => track.reduce((all, [, hold]) => all + hold, 0)
/** The entry of a track after n twelfths: a drawing, its hold, and px from where it is drawn. It goes round, unless its last drawing stays */
function entry(track, n) {
  const stays = track.at(-1)[1] === 0, all = sum(track); let left = stays ? n : n % all
  return track.find(([, hold]) => hold === 0 || (left -= hold) < 0) ?? track.at(-1)
}
const at = (track, n) => entry(track, n)[0]
// a track of one drawing only lies there while the other one moves. One that ends in a drawing that stays has no end
const long = act => { const tracks = [act.right, act.left].filter(Boolean); return tracks.some(track => track.length > 1 && !track.at(-1)[1]) ? Infinity : Math.max(...tracks.map(sum)) * (act.times ?? 1) || Infinity }

/**
 * @param {Object<string, any>} book
 * @param {number} [turn]
 */
export function acting(book, turn = 0) {
  /** @type {Act[]} */ let queue = []
  let clock = 0, since = 0, name = '', own = book.against.tiny, card = 0, held = false, still = 0, opened = 0, last = { right: 0, left: 0, out: 0, slide: 0, shift: [0, 0] }
  let way = 0, stood = 0, going = 0, path = [], pulls = 0, stare = 0, level = -1, turned = 0, doubt = 0, drip = -1, thrown = -1, aim = 0, idle = 0, waits = turn, sore = false, phase = '', gap = NaN, closing = 0, along = null
  const twelfths = from => Math.floor((clock - from) / BEAT)
  const play = (...acts) => { queue = acts; since = clock }
  const pulling = step => pulls <= own.fists && book.fist[step] || book.pull[step]
  const waiting = act => book.wait.includes(act) || book.sore.includes(act)

  // She has looked away again: the fingers run along the card, back to where the pull stood, instead of jumping there
  function resume(card) {
    const from = book.pull.indexOf(book.again), to = Math.round(card * (book.pull.length - 1))
    along = to > from + 1 ? { right: [[pulling(from), 1], [pulling(Math.round((from + to) / 2)), 1]] } : null
    return along ? [along] : []
  }

  function sit(v) { // another sister: other habits
    name = v.name; own = book.against[name]; pulls = 0; way = 0
    path = [...book.come.slice(0, -1), ...Array(own.feints).fill([...book.feint].reverse()).flat(), book.come.at(-1)]
  }

  function hear(v, events) {
    for (const { e, how, late, result, beaten } of events) {
      if (e === 'grab') pulls++
      if (e === 'got') play(late ? book.late : book.tuck, book.calm)
      if (e === 'freeze' && how === 'held') play(book.relief, ...resume(v.card))
      if (e === 'flick') thrown = clock
      if (e === 'found') play(book.point, ...(own.collects ? [book.pay, book.hug, book.vain] : []))
      if (e === 'found' && !own.collects) since -= long(book.point) * BEAT - 1                // the finger stays for her film. After it the hand is free at once, for her words say now
      if (e === 'wrong') play(book.point, book.wrong, book.lose)
      if (e === 'caught') sore = true
      if (e === 'show') play(book.show, ...(beaten ? [book.hug, book.vain] : result === 'lose' ? [book.lose] : []))
    }
    if (v.phase === phase) return
    phase = v.phase
    if (phase === 'deal') { drip = -1; play(...(sore ? [book.shake, book.sore[turn % book.sore.length]] : [])); sore = false }
    if (['choice', 'enter', 'over'].includes(phase)) play()
  }

  // The hand comes as the pointer comes, a drawing every other step. The feints are for a pointer that takes its time: there every drawing stands a whole beat,
  // and who comes straight for the card, or turns back, passes them by. Otherwise a quick pointer would make the hand flicker.
  // To turn round takes it a third of a second: a pointer that went back and forth made it flash four times a second
  function walk(goal) {
    const plain = book.come.length - 1, step = Math.sign(goal - way)
    if (++stood < (step === -going ? 4 * BEAT : 2) || !step) return
    if (way >= plain && goal === path.length) way = goal
    else if (way > plain && goal <= plain) way = plain
    else if (way + step <= plain || stood >= BEAT) way += step
    else return
    stood = 0; going = step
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
    const was = gap; gap = Math.hypot(p.x - AT.card.x, p.y - AT.card.y); closing = closing * 0.9 + (was - gap || 0)
    if (v.name !== name) sit(v)
    hear(v, events)
    const free = v.phase === 'play' && !v.got, near = free ? 1 - Math.max(0, Math.min(1, (gap - TUNE.size.card) / FAR)) : 0
    if (held && !v.held && free) play(book.open)
    while (queue.length && twelfths(since) >= long(queue[0])) { queue.shift(); since = clock }
    const coming = closing > COMES, passes = waiting(queue[0]) || queue[0] === book.back
    if (free && (v.held ? !([book.relief, along].includes(queue[0]) && v.card <= card) : passes ? coming : near > NEAR && !queue[0]?.near)) queue = []

    // her eyes: gestures only while they are off you, and the very picture of innocence when they come back
    const off = free && !v.held && !v.blink && !['watch', 'stare', 'reach'].includes(v.state)
    if (book.wait.includes(queue[0]) && !off) play(book.back)
    if (coming) idle = 0; else if (!off || queue.length) idle += off ? 0 : 1; else if (++idle > book.between * BEAT) { idle = 0; play(book.wait[own.waits[waits++ % own.waits.length]]) }

    // a press does not wait for the hand to come. To wait and to sulk it goes back first, for those drawings lie where it rests
    const back = waiting(queue[0]) && queue[0].right || queue[0] === book.back && !way, goal = back ? 0 : Math.ceil(near * path.length)
    if (back && way) since = clock
    if (v.held) way = path.length; else walk(goal)

    let act = queue[0], n = twelfths(since)
    if (v.held && !act) {
      still = v.card > TUNE.visible && (v.stare || v.blink || v.state === 'watch') && v.card <= card ? still + 1 : 0
      if (v.stare || still > 3) { act = fear(v); n = twelfths(turned) }
    } else still = 0
    if (act !== book.fear[level]) level = -1
    if (v.phase === 'choice') { act = onButton(p, 'up') ? book.up : book.stay; n = 0 }

    let right = act?.right ? at(act.right, n) : 0, other = act?.left ? entry(act.left, n) : book.rest.left[0]
    if (!act?.right || way && (waiting(act) || act === book.back)) {
      const step = Math.round(v.card * (book.pull.length - 1))
      if (v.held) right = pulling(step)
      else right = !way ? at(book.rest.right, 0) : near === 1 && way === path.length ? at(book.feel.right, twelfths(0)) : path[way - 1]
    }

    // the left one: a tangerine
    aim = free && onPile(p) && !v.held && !v.flick && v.pile > v.price ? aim + 1 : 0
    if (aim) other = entry(book.aim, Math.floor(aim / BEAT))
    if (thrown >= 0) { if (twelfths(thrown) < long(book.flick)) other = entry(book.flick.left, twelfths(thrown)); else thrown = -1 }
    const [left, , x = 0, y = 0] = other, shift = [x, y]

    // between two drawings of the pull hand and card go along pixel by pixel: the card under the finger is always where the rules have it. An open hand stays where it has let go
    const step = Math.max(book.pull.indexOf(right), book.fist.indexOf(right)), out = v.got || v.phase !== 'play' ? 0 : Math.round(v.card * book.out), open = right === book.open.right[0][0]
    if (!open) opened = out
    const slide = step >= 0 ? out - Math.round(step / (book.pull.length - 1) * book.out) : open ? opened - book.nine : 0, flies = thrown < 0 ? 0 : twelfths(thrown)

    const patches = [act?.patch && at(act.patch, n), drip >= 0 && at(book.drop, twelfths(drip))].filter(Boolean)
    card = v.card; held = v.held; doubt = v.doubt; if (!events.some(e => e.e === 'caught')) last = { right, left, out, slide, shift }                // the picture that she has seen stays until she hits it
    return { right, left, front: act?.front ?? 'right', patches, out, slide, shift, still: book.fear.includes(act), roll: flies > 0 && flies < ROLLS ? flies : -1 }
  }

  function struck(n) { // it stays flat until she has hit it, and then it springs open
    if (n < 1) return last
    const right = at(book.struck, n - 1), open = n - 1 - book.struck[0][1]
    return { right, out: open < 0 ? last.out : Math.min(last.out, SLIPS[Math.min(open, SLIPS.length - 1)]), slide: 0 }
  }
  const rest = () => ({ right: at(book.rest.right, 0), left: at(book.rest.left, 0), front: 'right', out: 0, slide: 0, shift: [0, 0] })
  return { step, struck, rest }
}
