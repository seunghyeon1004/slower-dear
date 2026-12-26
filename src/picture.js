// Everything that is on the screen, as one plain object, sixty times a second. Pure. The stage draws it and adds nothing;
// tools/reader.mjs plays from it and gets nothing else. So whatever wins there can be won by looking.
import { DT, TUNE, onButton } from './rules.js'
import { sister, BEAT } from './sister.js'
import { hands } from './hands.js'

// The road starts at the first sister from whom on everybody has her drawings
export const first = books => TUNE.sisters.name.findIndex((_, i, all) => all.slice(i).every(name => books[name]))

const beats = seconds => Math.floor(Math.round(seconds / DT) / BEAT)
const LATER = { strike: 0.5, beaten: 0.8, found: 0.5 } // seconds until the tangerines have moved
const SAY = { move: { pull: 'PULL', still: 'DON\'T MOVE', let: 'LET GO!' }, hold: { pull: 'PRESS', still: 'DON\'T PRESS', let: 'MOVE AWAY!' } }
const LESSONS = ['pull', 'still', 'let', 'flick']                             // one at a time, in this order, and none after the second sister

/**
 * @param {Object<string, import('./sister.js').Book>} books
 * @param {Object<string, import('./hands.js').Pose>} poses
 * @param {Object<string, { stay: Array, hand: Array, blink?: Array }>} cards  the next sister under her card
 * @param {{ hold?: boolean, calm?: boolean }} [ways]  hold: down pulls, up holds still, leaving the card lets go. calm: reduced motion
 */
export function picture(books, poses, cards = {}, { hold = false, calm = false } = {}) {
  const mine = hands(poses), known = new Set()
  let her = null, name = '', own = 0, told = { pile: 0, heap: 0 }, due = 0, bitten = false, warning = ''

  // What you have done once, you are never told again
  function learn(v, events) {
    for (const { e, how, seconds, state } of events) {
      if (e === 'got') known.add('pull')
      if (e === 'freeze') known.add(how === 'held' ? 'still' : how)
      if (e === 'flick' && seconds) known.add('flick')
      if (e === 'found') known.add('accuse')
      if (e === 'her' && state) bitten = false
    }
    if (v.stare && !v.chew) known.add('still')                                               // her mouth has stopped and you are still there
  }

  // The lesson of this moment, or nothing
  function hint(v, draw) {
    if (v.phase !== 'play' || v.got) return ''
    if (v.sister > 1) return v.act?.white && v.sister === 2 && !known.has('accuse') ? 'accuse' : ''
    if (draw.includes(books[name].bite)) bitten = true
    const lesson = LESSONS.find(l => !known.has(l)), out = v.held && v.card > TUNE.visible
    const now = {
      pull: !v.held && !['watch', 'reach'].includes(v.state) && !v.blink && (bitten || !books[name].lies), // not before the first bite: until then it may be a lie
      still: out && (v.stare || v.blink),
      let: v.stare && !v.chew,
      flick: v.stare && !v.chew && !v.flick && v.pile > v.price,
    }
    return now[lesson] ? lesson : ''
  }

  const lost = v => v.strikes > 1 ? 'OUT!' : 'LAST WARNING'
  function word(v, lesson) {
    if (v.phase !== 'show' && v.phase !== 'wrong') return SAY[hold ? 'hold' : 'move'][lesson] ?? ''
    const beat = beats(v.pt) - (v.phase === 'wrong' ? beats(TUNE.wrong.joy) - 6 : 0)
    if (beat < 6) return ''
    if (v.result === 'lose' || v.phase === 'wrong') return beat < 11 ? 'SHE WINS' : lost(v)
    return v.result === 'tie' ? 'SAME AGAIN' : v.sister < 2 ? 'YOU WIN' : ''
  }

  // Her card, face down, one corner up: she looks at you, or at your hand when it goes to the other side. The queen does not blink
  function card(v, pointer) {
    const looks = v.phase === 'choice' && cards[TUNE.sisters.name[v.sister + 1]]; if (!looks) return {}
    const over = onButton(pointer, 'up') ? looks.hand : beats(v.pt) % 32 === 12 && looks.blink || looks.stay
    return { bare: true, over, wink: over === looks.blink }
  }

  const face = (who, draw) => ({ name: who, draw, portrait: books[who].portrait.includes(draw), full: books[who].stand.some(([n]) => n === draw) })

  function step(v, pointer, events) {
    if (v.name !== name) { name = v.name; her = sister(books[name]) }
    if (!v.got && v.phase !== 'show') own = v.mine
    for (const { e, beaten, result } of events) {
      const wait = e === 'show' ? beaten ? 'beaten' : result : e
      if (LATER[wait]) due = LATER[wait]
      if (e === 'caught') warning = lost(v)
    }
    learn(v, events)
    due -= DT
    if (due <= 0) told = { pile: v.pile, heap: v.heap }
    const { draw, peels } = her.step(v), beat = beats(v.pt), open = v.phase === 'show' || v.phase === 'choice', lesson = hint(v, draw)
    return {
      ...face(name, draw), peels, hit: -1, over: [], bare: false, film: '', lines: [], say: [], phase: v.phase, beat,
      ...mine.step(v, pointer, events),
      pile: told.pile, heap: told.heap, moving: due > 0 && due < 0.5 && v.pile !== told.pile ? { from: v.pile < told.pile ? 'pile' : 'heap', beat: 6 - beats(due) } : null,
      own: open && (v.phase === 'choice' || beat > 5) ? v.mine : own, hers: v.hers, slap: v.phase === 'show' && (beat < 1 || beat === 5),
      word: word(v, lesson), lead: lesson !== 'pull' ? -1 : calm ? 8 : [0, 1, 3, 6, 8, 8, 8, 8][beats(v.t) % 8],
      tap: lesson === 'flick' || lesson === 'accuse' ? { at: lesson, keys: !!pointer.keys, down: !calm && beats(v.t) % 6 < 2 } : null,
      choice: v.phase === 'choice' ? pointer : null, ...card(v, pointer),
    }
  }

  // One moment of a film: the table as it was, with her in the drawing of the film, or no table at all. up: the drawing that was up when it began
  function cut(table, { shot, beat, shots }, up) {
    const { who, hit = -1, act, over, say = [] } = shot, draw = shot.draw ?? (hit < 0 ? up : books[who].contact), mouth = ['you', 'chew'].includes(act)
    return {
      ...table, ...(who ? face(who, draw) : {}), hit, over, say, bare: !who, film: act, beat,
      ...(shots.some(s => s.act === 'strike') ? { right: mine.struck(beat) } : {}),
      word: mouth ? warning : '', lead: -1, tap: null, choice: null, slap: false, moving: null, point: '',
    }
  }
  // The last word is hers: she looks at you from close up. said: so many lines of it
  function close(table, lines) {
    const { portrait } = books[table.name], you = portrait.filter(n => !n.includes('_')).at(-1)
    return { ...table, ...face(table.name, you), over: [['cutins/3', 0, 0]], say: [], bare: false, film: 'end', lines, word: '', moving: null, tap: null, choice: null }
  }
  return { step, cut, close }
}
