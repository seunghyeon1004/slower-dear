// Everything that is on the screen, as one plain object, sixty times a second. Pure. The stage draws it and adds nothing;
// tools/reader.mjs plays from it and gets nothing else. So whatever wins there can be won by looking.
import { DT, TUNE } from './rules.js'
import { sister, BEAT } from './sister.js'
import { hands } from './hands.js'

// The road starts at the first sister from whom on everybody has her drawings
export const first = books => TUNE.sisters.name.findIndex((_, i, all) => all.slice(i).every(name => books[name]))

const beats = seconds => Math.floor(Math.round(seconds / DT) / BEAT)
const LATER = { caught: 1.1, lose: 0.5, beaten: 0.8, found: 0.5, wrong: 0.3 } // seconds until the tangerines have moved, as in play.json

/**
 * @param {Object<string, import('./sister.js').Book>} books
 * @param {Object<string, import('./hands.js').Pose>} poses
 */
export function picture(books, poses) {
  const mine = hands(poses), known = {}
  let her = null, name = '', own = 0, told = { pile: 0, heap: 0 }, due = 0, bitten = false

  // three words at most, and only until you have done it once
  function word(v, draw) {
    if (v.phase === 'ouch') return beats(v.pt) < 26 ? '' : v.strikes > 1 ? 'OUT!' : 'LAST WARNING'
    if (v.phase === 'show') return beats(v.pt) < 6 ? '' : { win: 'YOU WIN', lose: 'SHE WINS', tie: 'SAME AGAIN' }[v.result]
    if (v.phase !== 'play' || v.got) return ''
    if (v.stare) return !v.chew ? known.let ? '' : 'LET GO!' : known.held ? '' : 'DON\'T MOVE'
    if (v.act?.white && !known.found) return 'CLICK HER!'
    if (known.got || v.held) return ''
    if (v.state === 'reach') return 'LAST CHANCE'
    if (draw.includes(books[name].bite)) bitten = true
    return v.state !== 'watch' && !v.blink && (bitten || !books[name].lies) ? 'PULL' : 'WAIT'       // not before the first bite: until then it may be a lie
  }

  function step(v, pointer, events) {
    if (v.name !== name) { name = v.name; her = sister(books[name]) }
    if (!v.got && v.phase !== 'show') own = v.mine
    for (const { e, how, beaten, result } of events) {
      if (['got', 'found', 'flick'].includes(e)) known[e] = true
      if (e === 'freeze') known[how] = true
      if (e === 'her') bitten = false
      const wait = e === 'show' ? beaten ? 'beaten' : result : e
      if (LATER[wait]) due = LATER[wait]
    }
    due -= DT
    if (due <= 0) told = { pile: v.pile, heap: v.heap }
    const { draw, peels } = her.step(v), book = books[name], beat = beats(v.pt), open = v.phase === 'show' || v.phase === 'choice', said = word(v, draw)
    const hit = v.phase === 'ouch' ? beat - book.contact : -1
    return {
      name, draw, peels, hit, portrait: book.portrait.includes(draw), dark: draw.startsWith('40'), phase: v.phase, beat,
      ...mine.step(v, pointer, events),
      pile: told.pile, heap: told.heap, moving: due > 0 && due < 0.5 && v.pile !== told.pile ? { from: v.pile < told.pile ? 'pile' : 'heap', beat: 6 - beats(due) } : null,
      own: open && (v.phase === 'choice' || beat > 5) ? v.mine : own, hers: open ? v.hers : 0, slap: v.phase === 'show' && (beat < 1 || beat === 5),
      lure: v.act?.kind === 3 ? v.act.t / v.act.time : -1,
      word: said, lead: said === 'PULL' ? [0, 1, 3, 6, 8, 8, 8, 8][beats(v.t) % 8] : -1, key: !!v.stare && !known.flick && v.pile > v.price,
      choice: v.phase === 'choice' ? pointer : null, score: v.phase === 'over' ? v.pile : null,
    }
  }
  return { step }
}
