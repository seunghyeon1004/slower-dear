// The player's hands: from the rules and the pointer to a pose for each hand and the place of the nine. Pure.
//
//   const mine = hands(poses)        poses from assets/things.json
//   mine.step(v, pointer, events)    { left, right, roll, point }
//   mine.struck(n)                   the right hand n twelfths after she has seen it move
//
// The right hand comes to the deck as the pointer comes, so there is nothing to wait for when the button goes down. The pull is nine drawings,
// and between two of them hand and card go along pixel by pixel: the card under the finger is always where the rules have it.
import { AT, TUNE, onPile } from './rules.js'
import { BEAT } from './sister.js'

const COMING = ['pull0', 'pull-1', 'pull-2', 'pull-3', 'pull-4', 'rest0']
const LOW = [0, 0, 0.2, 0.45, 0.75, 1]                 // how far down each of these lies: at rest the hands leave the table free
const SHOWN = [0, 0, 0, 4, 9, 16, 25, 32, 38]          // px of the nine in each drawing of the pull
const TUCK = [2, 2, 2, 2, 1, 2]                        // twelfths of each drawing on the way into the sleeve
const ALIVE = [[50, 'rest0'], [2, 'rest1'], [1, 'rest2'], [44, 'rest0'], [2, 'rest3'], [1, 'rest4']]
export const ROLL = 7                                  // twelfths from the finger to the tea

const show = card => { const x = Math.min(8, card * 8), i = Math.min(7, Math.floor(x)); return SHOWN[i] + (SHOWN[i + 1] - SHOWN[i]) * (x - i) }

/**
 * One pose, as tools/pack.py wrote it: every part is [picture, x, y]
 * @typedef {Object} Pose
 * @property {Array} shadow
 * @property {Array} left
 * @property {Array} right
 * @property {Array} turn
 *
 * @param {Object<string, Pose>} poses
 */
export function hands(poses) {
  const at = (pose, low = 0, out = 0, slide = 0) => ({ pose, low, out, slide, lift: poses[pose].lift ?? 0 })
  let clock = 0, near = 5, card = 0, still = 0, last = at('pull1')
  let tucked = -1, thrown = -1, pointed = -1, aim = 0
  const beat = n => Math.floor(n / BEAT)

  function come(v, p) { // one drawing nearer every other step. A press does not wait for it
    const far = Math.hypot(p.x - AT.card.x, p.y - AT.card.y) - TUNE.size.card, free = v.phase === 'play' && !v.got
    if (clock % 2 === 0) near += Math.sign((free ? Math.max(0, Math.min(5, Math.ceil(far / 45))) : 5) - near)
  }

  // it stays flat until she has hit it, and two drawings more. Then it springs open
  function struck(n) {
    if (n < 1) return last
    if (n < 6) return at(`caught${Math.min(2, n - 1)}`, 0, last.out)
    return n < 7 ? at('caught3', 0, Math.min(last.out, 9)) : at('caught4', 0, Math.min(last.out, 4))
  }

  function right(v) {
    if (tucked >= 0) {
      let n = beat(tucked++); const k = TUCK.findIndex(beats => (n -= beats) < 0)
      if (k >= 0) return at(`tuck${k}`)
      tucked = -1; near = 1
    }
    if (v.held || v.card > 0) {
      near = 0
      const hide = v.held && v.card > TUNE.visible && (v.stare || v.blink || v.state === 'watch')
      still = hide && v.card <= card ? still + 1 : 0
      const j = Math.max(1, Math.min(8, Math.round(v.card * 8))), out = Math.round(show(v.card)), n = beat(still - 3)
      last = at(still < 3 ? `pull${j}` : `freeze${j}-${n < 2 ? n : v.doubt > 0.7 && beat(clock) % 9 === 0 ? 3 : 2}`, 0, out, out - SHOWN[j])
      return last
    }
    still = 0; last = at('pull1')
    if (near < 5) return at(COMING[near], LOW[near])
    let n = beat(clock) % ALIVE.reduce((sum, d) => sum + d[0], 0)
    return at(ALIVE.find(d => (n -= d[0]) < 0)[1], 1)
  }

  function step(v, p, events) {
    clock++
    for (const { e } of events) {
      if (e === 'got') tucked = 0
      if (e === 'flick') thrown = 0
      if (e === 'wrong') pointed = 0
    }
    come(v, p)
    const r = right(v); let l = r, roll = -1, point = ''
    card = v.card
    aim = v.phase === 'play' && onPile(p) && !v.held && !v.got && !v.flick && v.pile > v.price ? aim + 1 : 0   // the finger is loaded before the press
    if (aim) l = at(aim > BEAT ? 'flick1' : 'flick0')
    if (thrown >= 0) {
      const n = beat(thrown++)
      if (n < 4) l = at(`flick${n + 2}`)
      if (n < ROLL) roll = n; else thrown = -1
    }
    if (pointed >= 0) {
      const n = beat(pointed++)
      if (n > 8) pointed = -1; else point = n % 8 ? 'point' : 'point_in'
    }
    return { left: l, right: r, roll, point }
  }
  return { step, struck }
}
