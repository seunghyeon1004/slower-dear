// From what the rules show (view) to the name of one drawing, sixty times a second. Pure: no page, no picture, no sound.
//
//   const her = sister(book)     book: her drawings and holds, made by tools/pack.py
//   her.step(view(s))            { draw: '12_chew', peels }
//   her.opening()                seconds until one would see into her sleeve or her lap if her hand went now. The one thing the rules ask her
//
// Her eyes and her mouth are the only interface, so one law stands above grace: a drawing never says "her eyes are off you" while the rules
// see your hand, and her jaw moves exactly as long as `chew` is on. Where a graceful way home would break it, the way home is shorter.
// A change of mind cuts the drawing that is up and starts the twelfths anew.
import { DT, TUNE } from './rules.js'

export const BEAT = 5 // steps of the rules in one drawing: sixty a second, twelve a second
const FRONT = 'front', TURNED = 'turned', CHEAT = 'cheat', REACH = 'reach', ASIDE = 'aside' // where she can be. The three stops of a stare are 0, 1 and 2
const FALL = 0.1 // a mark of doubt that was passed stays passed until her doubt is so much lower
const steps = line => line.map(([name, beats]) => [name, beats * BEAT])
const around = (line, beat) => { let n = beat % line.reduce((sum, d) => sum + d[1], 0); return line.find(d => (n -= d[1]) < 0)[0] }

/**
 * What tools/pack.py knows of one sister. A line is a list of [drawing, beats it stays]
 * @typedef {Object} Book
 * @property {boolean} lies          her head can turn away while she is still watching
 * @property {string} away           her head is turned away
 * @property {string} bite           the same, jaw down
 * @property {string} reaching       her hand is on the deck
 * @property {string} contact        her stick on your wrist
 * @property {number[]} stare        her jaw in a stare: down so many beats, up so many
 * @property {number[]} gaps         beats between two bites
 * @property {string[]} strips       the peel hanging from her hand, as endings of names
 * @property {{ at: string, chew: string, doubt: number }[]} stops  the three nearer and nearer looks of a stare
 * @property {Array[]} between       lines from stop to stop
 * @property {Array[]} off           lines from each stop to away
 * @property {Array[]} drop          lines from each stop back to her work
 * @property {Array[]} snatch        line from a stop to away, after a flick
 * @property {Array[]} peel          her work, from in front
 * @property {Array[]} toAway        line
 * @property {Array[]} back          line, from away to the first stop, with her warning in it
 * @property {Array[]} [laugh]       line, round and round: laugh does not turn away, she shuts her eyes
 * @property {string} [follow]       only her eyes go with your tangerine, not her head
 * @property {string} [slap]         the drawing in which her hand shakes the table
 * @property {Array[]} home          line, from away to her work
 * @property {Array[]} reach         line
 * @property {Array[]} joy           line
 * @property {Array[]} stand         line
 * @property {{ off: Array[], in: Array[], rub: Array[], out: Array[] }} cheat  lines. off: from each stop of a stare, shorter than any other look away, or there would be no time left to see her hand
 * @property {string[]} portrait     drawings that fill the screen
 * @property {Object<string, number>} under  drawings that lie under your left hand and the deck, but over your right hand from this column on: the hit, from the drawing before it to its end
 * @property {string[]} front        drawings whose hands lie over yours
 *
 * @param {Book} book
 */
export function sister(book) {
  const { stops, between } = book
  let at = FRONT, from = FRONT, line = [], long = 0, now = null, left = 0
  let phase = '', since = 0, dish = 0, peels = 0, stared = -1, began = 0, floor = 0

  function level(v) {
    if (began - v.doubt > FALL) floor = 0
    let n = floor
    stops.forEach((s, i) => { if (i && v.doubt >= s.doubt - (at >= i ? FALL : 0)) n = Math.max(n, i) })
    return n
  }

  function goal(v) {
    if (v.phase === 'wrong') return v.pt < TUNE.wrong.eyes ? CHEAT : v.pt < TUNE.wrong.joy ? 'glare' : 'joy' // here, look: a clean hand
    if (v.phase === 'show' && v.result === 'lose') return 'joy'
    if (v.phase === 'show' && v.result === 'win' || v.phase === 'choice') return 'glare'
    if (v.phase === 'over') return v.end === 'up' ? 'stand' : at
    if (v.phase !== 'play') return FRONT
    if (v.stare) return level(v)
    if (v.state === 'reach') return REACH
    const out = v.held && v.card > TUNE.visible
    if (v.state === 'watch' || v.state === 'stare') return out && at !== FRONT ? 0 : FRONT   // stare without one: the nine is gone, and she still looks
    if (v.blink) return out ? 0 : FRONT
    if (v.state === 'follow' && book.follow) return ASIDE
    return v.act && book.cheat ? CHEAT : TURNED
  }

  const nearer = () => line.length && line.length >= long / 2 ? from : at                   // caught on the way she starts from the nearer end

  // the drawings in between
  function way(a, b, v) {
    const stop = typeof a === 'number', off = a === TURNED || a === CHEAT, warned = v.blink || book.laugh ? 0 : 1 // no blink before it: she was pretending, and is here at once. A laugh stops dead instead
    if (typeof b === 'number') {
      if (stop) return a < b ? between.slice(a, b).flat() : between.slice(b, a).flat().reverse()
      return off ? [...book.back.slice(warned), ...between.slice(0, b).flat()] : []
    }
    if (v.phase === 'wrong' && b === CHEAT) return off ? [] : book.toAway.slice(-1)          // your finger is out: her hand is there at once
    if (v.ashamed && b === TURNED) return []                                                           // her film lies before this: her head is turned already
    if (b === TURNED || b === CHEAT) {
      const go = stop ? (v.state === 'follow' ? book.snatch : b === CHEAT ? book.cheat.off[a] : book.off[a]) : off ? [] : book.toAway
      return b === CHEAT ? [...go, ...book.cheat.in] : go
    }
    if (b === ASIDE) return []
    if (b === FRONT) return stop ? book.drop[a] : off ? book.home.slice(warned) : a === REACH ? book.reach : []
    return b === 'glare' ? [...off ? book.back.slice(1) : [], [stops[1].at, 1]] : book[b]                                     // reach, joy, stand
  }

  const biting = n => {
    for (let i = 0; ; i++) {
      const gap = book.gaps[i % book.gaps.length]
      if (n < gap + 2) return n >= gap
      n -= gap + 2
    }
  }

  // she has arrived: the drawing she holds, or the next one of her loop
  function stay(v) {
    const beat = Math.floor(since / BEAT)
    if (typeof at === 'number') {
      const [down, up] = book.stare, bite = stared >= 0 && v.chew && Math.floor(stared / BEAT) % (down + up) < down
      return [bite ? stops[at].chew : stops[at].at, 0]
    }
    if (at === TURNED) {
      if (book.laugh) return [around(book.laugh, beat), 0]
      if (!v.chew) return [book.away, 0]                                                    // a lie holds everything still, not only her jaw
      const strip = book.strips.length > 1 ? book.strips[[0, 0, 0, 0, 0, 1, 1, 2, 2, 2][beat % 10]] : ''
      return [(biting(beat) ? book.bite : book.away) + strip, 0]
    }
    if (at === CHEAT) {
      const { rub, out: [last] } = book.cheat, rest = (v.act.time - v.act.t - TUNE.sisters.blink[v.sister]) * 60 / BEAT
      if (rest <= last[1]) return [last[0], 0]
      return [around(rub, beat) + (v.act.white ? '' : '_clean'), 0]
    }
    if (at === REACH) return [book.reaching, 0]
    if (at === ASIDE) return [book.follow, 0]
    if (at !== FRONT) return [now, 0]                                                       // the last drawing of a scene stays
    const [name, beats] = book.peel[dish++ % book.peel.length]
    if (name.startsWith('04')) peels = Math.min(2, peels + 1)                               // she pats one more peel onto the stack
    return [name, beats * BEAT]
  }

  function step(v) {
    if (!v.stare) stared = -1
    else if (stared++ < 0) { began = v.doubt; floor = at === FRONT ? 1 : 0 }                 // from her work she looks up with her whole face
    if (v.phase === 'wrong' && phase !== 'wrong' && at === CHEAT) {                          // accused on the way: she drops the rest of it, for you pay when her clean hand has been seen
      at = from = [book.toAway, ...book.cheat.off].some(way => way.slice(0, -1).some(([name]) => name === now)) ? FRONT : TURNED; line = []
    }
    phase = v.phase
    const to = goal(v)
    if (to !== at) {
      const here = nearer()
      line = steps(way(here, to, v)); long = line.length; from = here; at = to; left = since = dish = 0
    }
    if (left > 0 && --left > 0) return { draw: now, peels }
    if (v.laughs && v.laughs <= (BEAT - 1) * DT) return { draw: now, peels }                 // she stops within a beat: what is up stays, a new drawing would only flash
    if (line.length) { [now, left] = line.shift(); since = 0 } else { [now, left] = stay(v); since++ }
    return { draw: now, peels }
  }
  return { step, opening: () => way(nearer(), CHEAT, {}).reduce((sum, [, beats]) => sum + beats, 0) * BEAT * DT }
}
