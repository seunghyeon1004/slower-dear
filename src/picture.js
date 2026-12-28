// Everything that is on the screen, as one plain object, sixty times a second. Pure. The stage draws it and adds nothing;
// tools/reader.mjs plays from it and gets nothing else. So whatever wins there can be won by looking.
import { DT, TUNE, onButton } from './rules.js'
import { sister, BEAT } from './sister.js'
import { acting } from './acting.js'

// The road starts at the first sister from whom on everybody has her drawings
export const first = books => TUNE.sisters.name.findIndex((_, i, all) => all.slice(i).every(name => books[name]))

const beats = seconds => Math.floor(Math.round(seconds / DT) / BEAT)
const LATER = { strike: 0.5, beaten: 0.8, found: 0.5 } // seconds until the tangerines have moved
export const SAY = { move: { pull: 'PULL', still: 'DON\'T MOVE', let: 'LET GO!', safe: 'SAFE', now: 'PULL NOW!', accuse: 'SHE CHEATS!' }, hold: { pull: 'PRESS', still: 'DON\'T PRESS', let: 'MOVE AWAY!', safe: 'SAFE', now: 'PRESS NOW!', accuse: 'SHE CHEATS!' } }
// What she says when she has been found out, if she says anything, and for how many twelfths it stands when the table is free again: who has begun to pull by then still gets the whole card
/** @type {Object<string, [string, number, number][]>} */ export const SHAME = { queen: [['I CAN\'T', 56, 8], ['LOOK', 56, 28], ['AT YOU.', 56, 48]] }
const ASHAMED = 10
const TAKES = 11, POOR = 16, PAID = 14, SOON = 3                                                 // twelfths that one reads what a lost hand has cost, that one is told to win some first, and what a flick has cost. Seconds before the cards are turned from which one is told
const HIT = ['strike', 'dent', 'release', 'follow-through', 'edge', 'sleeve']    // from the hit until she speaks
const MOUTH = 3, FIRST = 6, SAFE = 10, HALF = 0.5                              // twelfths: only her mouth speaks, before the word, and for how long in the hand that teaches it. That the good news stays. Until so much of the card is out one is told to pull

// The small hand shows how it is done, twenty-four twelfths, round and round: it comes 4, presses 2, drags 12, stands 3, lets go 1, is gone 2. x, y: px from the edge of the deck, out: px of the nine that come along
const COMES = [18, 9, 5, 3], WAY = 18
function shown(n, { hold, calm }) {
  n %= 24
  if (calm) n = n < 12 ? 5 : 20                                               // no motion: only its beginning and its end
  if (n >= 22) return { x: 0, y: 0, down: false, out: 0, gone: true }
  const out = Math.round(Math.max(0, Math.min(1, (n - 5) / 12)) * WAY), down = n >= 4 && n < 21
  return { x: hold ? 0 : out, y: down ? 0 : COMES[n] ?? 3, down, out: n < 21 ? out : out / 2, gone: false }
}

/**
 * @param {Object<string, import('./sister.js').Book>} books
 * @param {any} hands
 * @param {Object<string, { stay: Array, hand: Array, blink?: Array }>} cards  the next sister under her card
 * @param {{ hold?: boolean, calm?: boolean }} [ways]  hold: down pulls, up holds still, leaving the card lets go. calm: reduced motion
 */
export function picture(books, hands, cards = {}, { hold = false, calm = false, turn = 0 } = {}) {
  const mine = acting(hands, turn), known = new Set(), words = SAY[hold ? 'hold' : 'move']
  let her = null, name = '', own = 0, told = { pile: 0, heap: 0 }, due = 0, bitten = false, warning = '', under = false, silent = 0, safe = 0, again = false, demo = 0, lesson = '', vow = 0, opening = false, poor = 0, late = false, taken = 0, paid = 0, spent = 0

  // What you have done once, you are never told again
  function learn(v, events) {
    for (const { e, how, seconds, state, late: gone } of events) {
      if (e === 'got') { known.add('pull'); if (opening) known.add('now') }
      if (e === 'found') opening = true
      if (e === 'got' || e === 'show' || e === 'caught') opening = false
      if (e === 'poor') { poor = POOR * BEAT; late = !!gone }
      if (e === 'freeze' && how !== 'let') known.add(how === 'held' ? 'still' : how)
      if (e === 'drop' && under && !known.has('let')) {                                      // it counts as learnt when her mouth has told you to, and is praised then, and the first time of all
        if (silent) known.add('let')
        if (silent || !known.has('safe')) { known.add('safe'); safe = SAFE * BEAT; again = true }
      }
      if (e === 'grab' || e === 'show') again = false
      if (e === 'flick' && seconds) known.add('flick')
      if (e === 'found') known.add('accuse')
      if (e === 'her' && state) bitten = false
    }
    silent = v.stare && !v.chew ? silent + 1 : 0; under = v.stare || v.blink || v.state === 'watch'             // under her eyes, or they are on their way
    if (silent) known.add('still')                                                            // her mouth has stopped and you are still there
  }

  // The lesson of this moment, or nothing
  function hint(v, draw) {
    if (v.phase !== 'play' || v.got) return ''
    if (v.sister > 1 && opening && v.ashamed && !known.has('now')) return 'now'                // she is found out, and that alone does not win the hand
    if (v.sister > 1) return v.act?.white && v.sister === 2 && !known.has('accuse') ? 'accuse' : ''   // the lessons are for the first two
    if (draw.includes(books[name].bite)) bitten = true
    if (safe > 0) return 'safe'
    if (!known.has('still') && under && v.held && v.card > TUNE.visible) return 'still'
    if (silent) return !known.has('let') ? silent > (v.lesson === 'second' ? FIRST : MOUTH) * BEAT ? 'let' : lesson === 'still' ? lesson : '' : ''
    if (under || ['stare', 'reach'].includes(v.state) || !bitten && books[name].lies) return ''   // not before the first bite: until then it may be a lie
    return !known.has('pull') && v.card < HALF ? 'pull' : again || v.lesson === 'second' ? 'again' : ''    // the second hand of cards is there to do the same once more
  }

  // Which card has won, in numbers: without it one has pulled a card and does not know what for
  const why = (v, beat) => v.phase === 'show' && beat > 5 && v.result !== 'tie' ? [[`${Math.max(v.mine, v.hers)} BEATS ${Math.min(v.mine, v.hers)}`, 160, 8, v.result === 'win']] : []
  // What one has to know before one can want anything: why to pull at all, what tangerines are good for, and that the hand will not wait
  // Beside her and never over her: her eyes are what one has to see
  // And not in the last seconds: whoever flicks then pays for nothing
  // Her trick is over in half a second, so while SHE CHEATS! stands beside it the count gives way, or the two read as one sentence
  const left = v => (1 - v.eaten) * TUNE.sisters.play[v.sister] + (1 - v.reach) * TUNE.reach
  const flicks = v => v.sister === 1 && v.phase === 'play' && !v.got && !v.flick && !known.has('flick') && v.pile > v.price && left(v) > SOON
  function tell(v, beat, keys) {
    if (v.phase !== 'play' || v.got) return why(v, beat)
    if (poor > 0) return [[late ? 'TOO LATE TO FLICK.' : 'WIN SOME TANGERINES FIRST.', 160, 8]]
    if (left(v) <= SOON && !v.waits && !(v.lesson && v.stare) && lesson !== 'accuse') return [[`CARDS UP IN ${Math.max(1, Math.ceil(left(v)))}`, 160, 8, true]]
    if (v.lesson === 'first') return [[`${v.hers} BEATS YOUR ${v.mine}.`, 160, 8], ['SWAP IT FOR THE 9!', 160, 28, true]]
    return flicks(v) ? [keys ? 'FLICK ONE!' : 'TAP FRUIT!', 'SHE LOOKS', 'AWAY.', `COSTS ${v.price}.`].map((line, i) => [line, 61, 8 + 20 * i, !i]) : []
  }
  const cost = v => spent > 0 && v.phase === 'play' ? [[`-${paid}`, 44, 66, true]] : []       // more than the one you see fly, and more every time
  const lost = v => v.strikes > 1 ? 'OUT!' : 'LAST WARNING'
  function word(v, lesson) {
    if (v.phase !== 'show' && v.phase !== 'wrong') return words[lesson] ?? ''
    const beat = beats(v.pt) - (v.phase === 'wrong' ? beats(TUNE.wrong.joy) - 6 : 0)
    if (beat < 6) return ''
    if (v.result === 'lose' || v.phase === 'wrong') return beat < 6 + TAKES ? taken ? `SHE TAKES ${taken}` : 'SHE WINS' : lost(v)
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
    if (vow > 0) vow--
    for (const { e, beaten, result, lost: gone, n } of events) {
      const wait = e === 'show' ? beaten ? 'beaten' : result : e
      if (LATER[wait]) due = LATER[wait]
      if (e === 'caught') warning = lost(v)
      if (e === 'strike' || e === 'wrong') taken = gone ?? v.pile                           // at an honest hand she says it before she reaches over
      if (e === 'flick') [paid, spent] = [n, PAID * BEAT]
      if (e === 'found') vow = ASHAMED * BEAT + 1                                            // this step still lies before her film
    }
    if (safe > 0) safe--
    if (poor > 0) poor--
    if (spent > 0) spent--
    learn(v, events)
    due -= DT
    if (due <= 0) told = { pile: v.pile, heap: v.heap }
    const { draw, peels } = her.step(v), beat = beats(v.pt), open = v.phase === 'show' || v.phase === 'choice', ours = mine.step(v, pointer, events); lesson = hint(v, draw)
    const lead = ['pull', 'again', 'now'].includes(lesson) && !v.held ? shown(Math.floor(demo++ / BEAT), { hold, calm }) : null; if (!lead) demo = 0
    return {
      ...face(name, draw), peels, hit: -1, over: [], bare: false, film: '', lines: [], say: vow && v.ashamed && v.phase === 'play' && SHAME[name] || [...tell(v, beat, pointer.keys), ...cost(v)], phase: v.phase, beat,
      ...ours,
      pile: told.pile, heap: told.heap, moving: due > 0 && due < 0.5 && v.pile !== told.pile ? { from: v.pile < told.pile ? 'pile' : 'heap', beat: 6 - beats(due) } : null,
      own: open && (v.phase === 'choice' || beat > 5) ? v.mine : own, hers: v.hers, slap: v.phase === 'show' && (beat < 1 || beat === 5),
      word: word(v, lesson), lesson, shows: !!lead,
      lead: lead && !hands.feel.right.some(([n]) => n === ours.right) ? lead.out : -1,         // under our own hand the nine never moves by itself, or one learns to wait for it
      tap: lead ? lead.gone ? null : { at: pointer.touch ? 'aside' : 'pull', keys: !!pointer.keys, down: lead.down, x: lead.x, y: lead.y } : flicks(v) || lesson === 'accuse' ? { at: lesson === 'accuse' ? lesson : 'flick', keys: !!pointer.keys, down: !calm && beats(v.t) % 6 < 2 } : null,
      choice: v.phase === 'choice' ? pointer : null, leaves: Math.max(1, Math.ceil(TUNE.choice - v.pt)), ...card(v, pointer),   // leaves: seconds until no answer is an answer too
    }
  }

  // One moment of a film: the table as it was, with her in the drawing of the film, or no table at all. up: the drawing that was up when it began
  function cut(table, { shot, beat, shots }, up) {
    const { who, hit = -1, act, over, say = [], rest } = shot, draw = shot.draw ?? (hit < 0 ? up : books[who].contact), mouth = ['you', 'chew'].includes(act), hits = shots.some(s => s.act === 'strike')
    return {
      ...table, ...(who ? face(who, draw) : {}), hit, over, say, bare: !who, film: act, beat, ...(rest ? mine.rest() : {}),
      ...(hits ? { ...mine.struck(beat), patches: [] } : {}),
      word: mouth ? warning : hits && HIT.includes(act) ? 'CAUGHT!' : '', lesson: '', shows: false, lead: -1, tap: null, choice: null, slap: false, moving: null,
    }
  }
  // The last word is hers: she looks at you from close up. gift: so many tangerines she gives you
  function close(table, lines, gift = 0) {
    const { portrait } = books[table.name], you = portrait.filter(n => !n.includes('_')).at(-1)
    return { ...table, ...face(table.name, you), over: [['cutins/3', 0, 0]], say: [], bare: false, film: 'end', lines, gift, word: '', moving: null, tap: null, choice: null }
  }
  return { step, cut, close, turning: () => her?.turning() }
}
