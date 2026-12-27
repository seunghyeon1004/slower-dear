// Everything that plays by itself: the opening, and the films between the rules, which are the strike, what falls out of a sleeve,
// the dark between two sisters with its story, and the end. While one of them runs, the rules wait. Pure: no page, no clock of its own.
import { DT, TUNE } from './rules.js'
import { BEAT } from './sister.js'
import { SAY, SHAME } from './picture.js'
import { finger } from './letters.js'

const NAMES = TUNE.sisters.name, TWELFTH = BEAT * DT

/**
 * @typedef {[string, number, number, boolean?]} Line   words, their middle and their top, and whether they are bright
 * @typedef {{ hold: number, act: string, who?: string, draw?: string, hit?: number, over: [string, number, number][], say?: Line[], firm?: boolean, rest?: boolean }} Shot
 *   hold: twelfths. act: what it is for. who, draw, hit: a sister at the table, her drawing (none: the one that is up), twelfths since her stick hit. over: pieces laid over it, and where. firm: not to be pressed away. rest: our hands lie where they rest
 * @typedef {{ shots: Shot[], cues: Object[], beds: Object<string, number[][]>, free?: number, marks?: number[], final?: boolean, slow?: Shot[], hush?: number }} Film
 *   cues, beds: as in play.json, seconds from the first drawing. A press from `free` on jumps to the next of `marks`, in twelfths. slow: its shots for reduced motion, where leaving some out would not do. hush: second at which all its sounds end but the beds
 */

const long = shots => shots.reduce((sum, shot) => sum + shot.hold, 0)
const start = (film, act) => { const i = film.shots.findIndex(shot => shot.act === act); return i < 0 ? film.shots.length : i }

/** Some shots of a film, with the sounds that belong to them */
function part({ shots, cues, beds }, from, to = shots.length) {
  const a = long(shots.slice(0, from)), b = a + long(shots.slice(from, to)), shift = a * TWELFTH
  const cut = spans => spans.map(([on, off]) => [Math.max(on, shift) - shift, Math.min(off, b * TWELFTH) - shift]).filter(([on, off]) => off > on)
  return {
    shots: shots.slice(from, to),
    cues: cues.filter(cue => cue['on drawing'] >= a && cue['on drawing'] < b).map(cue => ({ ...cue, after: cue.after - shift })),
    beds: Object.fromEntries(Object.entries(beds).map(([id, spans]) => [id, cut(spans)])),
  }
}

function join(...films) {
  const all = { shots: [], cues: [], beds: {} }
  for (const { shots, cues, beds } of films) {
    const shift = long(all.shots) * TWELFTH
    all.cues.push(...cues.map(cue => ({ ...cue, after: cue.after + shift })))
    for (const [id, spans] of Object.entries(beds)) (all.beds[id] ??= []).push(...spans.map(span => span.map(s => s + shift)))
    all.shots.push(...shots)
  }
  return all
}

const WARNING = 5                                                               // twelfths that LAST WARNING stands longer than OUT!: there is more to read, and it is said only once
const linger = (film, more) => film && { ...film, shots: film.shots.map((shot, i, all) => i < all.length - 1 ? shot : { ...shot, hold: shot.hold + more }) }

/** @type {function(any, number, ...number): any} the film, and where a press leads */
const press = (film, free, ...marks) => film && { ...film, free, marks: [...marks, long(film.shots)] }

// Over the first table, before the first hand and before the second: time for each sentence, and nobody presses it away unread.
// The last one is shown as well: she looks at you, chews, and her mouth goes still, as it will in the hand. Only then do the words say what that means. bite: twelfths that it stays open or shut
const teach = (hold, /** @type {Line[]} */ say, draw, firm) => ({ hold, act: 'advice', who: NAMES[0], draw, over: [], say, firm })
const CHEWS = 14, /** @type {Line[]} */ WATCH = [['WATCH', 240, 66], ['HER MOUTH', 262, 86]]
// Then the word of the hand itself. Where one plays by holding it is too long for one line beside her, and stands in two, as it does there
const answer = hold => /** @type {Line[]} */ ([['HER MOUTH', 262, 46], ['STOPS?', 250, 66], ...(hold ? SAY.hold.let.split(' ').map((line, i) => [line, [234, 240][i], 86 + 18 * i, true]) : [[SAY.move.let, 250, 86, true]])])
const mouth = (bite, still) => [
  teach(24, [['NEVER WATCH', 160, 8], ['YOUR OWN HAND.', 160, 28]]),
  teach(2, WATCH, '13', true), ...Array.from({ length: CHEWS / bite }, (_, i) => teach(bite, WATCH, i % 2 ? '12' : '12_chew', true)), teach(4, WATCH, '12', true), teach(4, still, '12', true), teach(10, still, '12'),
  teach(2, [], '13'),
]
const advice = hold => [
  press({ shots: [teach(24, [['HIGH CARD', 262, 86], ['WINS', 240, 106]])], cues: [], beds: { steam: [[0, 2]] } }, 12),
  press({ shots: mouth(1, answer(hold)), slow: mouth(2, answer(hold)), cues: [], beds: { steam: [[0, 60 * TWELFTH]], chew: [[26 * TWELFTH, 40 * TWELFTH]] } }, 12, 24, 58),
]

// Found out. The one who has something to say says it before the table is free again, for one has to read it and pull while it is true. A press leads to her words, the next one past them
const POINTS = 6, SAYS = 8
function found(film, who) {
  const say = SHAME[who]; if (!film || !say) return press(film, 5)
  const shots = [...film.shots.slice(0, -1), { ...film.shots.at(-1), hold: POINTS }], from = long(shots), hush = from * TWELFTH
  return press({ shots: [...shots, { hold: SAYS, act: 'words', who, draw: '10', over: [], say, rest: true }], cues: [...film.cues, { her: 'shame', after: hush }], beds: { steam: [...film.beds.steam.slice(0, -1), [film.beds.steam.at(-1)[0], hush + SAYS * TWELFTH]] }, hush }, 5, from)
}

/**
 * The film after the last word: one for whoever has met the last sister, lost or won, and a short one for everybody else. A press goes to its words, the next one past them
 * @param {Object<string, Film>} films
 * @param {{ end: string, met: number }} sum
 * @returns {Film | null}
 */
export function ending(films, { end, met }) {
  const film = films[`end-${met < NAMES.length ? 'early' : end === 'all' ? 'won' : 'lost'}`]
  if (!film) return null
  return press({ ...film, final: true }, 4, long(film.shots.slice(0, start(film, 'word'))))
}

/**
 * Which film follows what has just happened. A film without files is left out, and nothing waits for it
 * @param {Object<string, Film>} films  made by tools/pack.py
 * @param {number} turn                 so many runs were played at this machine: the first story ends another way each time
 * @param {boolean} hold                the way to play in which leaving the card lets go
 */
export function director(films, turn = 0, hold = false) {
  const sentences = advice(hold); let told = 0
  const story = name => { const ends = Object.keys(films).filter(f => f === name || f.startsWith(name + '-')); return films[ends[turn % ends.length]] }

  // She pulls the cord, the dark covers what we may see, then a corner of the dark bends up and the next one is there
  function change(from, to) {
    const way = films[`change-${from}-${to}`]; if (!way) return null
    const tale = story(`after-${from}`), dark = start(way, 'shut') + 1, light = start(way, 'turn')
    const pass = to === NAMES.at(-1) || !films['change-tiny-laugh'] ? part(way, light - 1, light) : part(films['change-tiny-laugh'], start(films['change-tiny-laugh'], 'pass'), start(films['change-tiny-laugh'], 'turn'))
    const cover = tale ? join(part(way, 0, dark), tale, pass) : part(way, 0, light)
    return press(join(cover, part(way, light)), long(way.shots.slice(0, dark - 2)), long(cover.shots))
  }

  /** @returns {Film | null} */
  return (events, v) => {
    if (v.sister === 0 && v.hand === told && sentences[told]) return sentences[told++]
    for (const e of events) {
      if (e.e === 'caught') return press(linger(films[`caught-${v.name}`], v.strikes < TUNE.strikes ? WARNING : 0), 8)                       // the hit itself cannot be pressed away
      if (e.e === 'found') return found(films[`found-${v.name}`], v.name)
      if (e.e === 'sister') return change(NAMES[e.index - 1], e.name)
      if (e.e === 'stand') return press({ shots: [{ hold: 2, act: 'drop', who: v.name, over: [['cutins/call0', 0, 0]] }], cues: [], beds: { steam: [[0, 1]] } }, 0) // the corner of the card falls shut
    }
    return null
  }
}

// Calm: a drawing that is up for a single twelfth only blurs the way to the next one, so the one before it stays. The hit is always shown
const steady = shots => shots.reduce((all, shot) => [...all, shot.hold > 1 || shot.act === 'strike' || !all.length ? shot : { ...all.at(-1), hold: shot.hold }], [])

/**
 * @param {Film} film
 * @param {boolean} [calm]  reduced motion
 */
export function reel(film, calm = false) {
  const shots = calm ? film.slow ?? steady(film.shots) : film.shots, last = long(film.shots); let n = 0
  const now = () => { let left = Math.floor(n / BEAT); return shots.find(shot => (left -= shot.hold) < 0) ?? shots.at(-1) }
  return {
    ...film, shots,
    step(press) { n++; if (press && n >= film.free * BEAT && !now().firm) n = film.marks.find(mark => mark * BEAT > n) * BEAT || n },
    get seconds() { return n * DT },
    get beat() { return Math.floor(n / BEAT) },
    get done() { return n >= last * BEAT },
    get shot() { return now() },
  }
}

// The opening: dark but for the cord of the lamp until somebody pulls it, 170 drawings to the title, then a loop of twenty-four seconds until somebody sits down.
const CORD = 1, SWAY = [0, 1, 2, 2, 1, 0, -1, -2, -2, -1], STIFF = 14, SOFT = 27 // px to the side, two drawings each: the rows down to STIFF stand, down to SOFT they go half the way
const LURE = 24, TUG = 6                                                        // twelfths until a small hand shows what to do, and between its up and down
export function opening({ image, frames, cues, again }, { dark = false, calm = false } = {}) {
  let n = dark ? CORD * BEAT : calm ? cues.title * BEAT : 0, waiting = dark, dim = 0
  const loop = frames.length - cues.title
  // On every later round the title does not land again, it only steams
  const frame = () => { const f = Math.floor(n / BEAT); if (f < frames.length) return frames[f]; const g = (f - cues.title) % loop; return g < 2 ? again : frames[cues.title + g] }
  function cord(g, u, v) {
    const beat = Math.floor(dim / BEAT), x = calm ? 0 : SWAY[Math.floor(beat / 2) % SWAY.length]
    for (const [from, to, dx] of [[STIFF, SOFT, Math.trunc(x / 2)], [SOFT, 180, x]]) if (dx) g.drawImage(image, u, v + from, 320, to - from, dx, from, 320, to - from)
    if (beat >= LURE) finger(g, 125, 46 + (calm || beat % (2 * TUG) < TUG ? 0 : 3))
  }
  return {
    step() { if (waiting) dim++; else n++ },
    get waiting() { return waiting },
    pull() { waiting = false; if (calm) n = cues.title * BEAT },                              // calm: straight to the title, which only steams
    get seconds() { return n * DT },
    draw(g) { const f = frame(), u = f % 10 * 320, v = Math.floor(f / 10) * 180; g.drawImage(image, u, v, 320, 180, 0, 0, 320, 180); if (waiting) cord(g, u, v) },
  }
}
