// Everything that plays by itself: the opening, and the films between the rules, which are the strike, what falls out of a sleeve,
// the dark between two sisters with its story, and the end. While one of them runs, the rules wait. Pure: no page, no clock of its own.
import { DT, TUNE } from './rules.js'
import { BEAT } from './sister.js'

const NAMES = TUNE.sisters.name, TWELFTH = BEAT * DT

/**
 * @typedef {{ hold: number, act: string, who?: string, draw?: string, hit?: number, over: [string, number, number][], say?: [string, number, number][] }} Shot
 *   hold: twelfths. act: what it is for. who, draw, hit: a sister at the table, her drawing (none: the one that is up), twelfths since her stick hit. over: pieces laid over it, and where. say: words, their middle and their top
 * @typedef {{ shots: Shot[], cues: Object[], beds: Object<string, number[][]>, free?: number, marks?: number[], final?: boolean }} Film
 *   cues, beds: as in play.json, seconds from the first drawing. A press from `free` on jumps to the next of `marks`, in twelfths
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

/** @type {function(any, number, ...number): any} the film, and where a press leads */
const press = (film, free, ...marks) => film && { ...film, free, marks: [...marks, long(film.shots)] }

// Before the first hand, over her table: two seconds in which nothing has begun yet
const ADVICE = press({ shots: [{ hold: 24, act: 'advice', who: NAMES[0], over: [], say: [['NEVER WATCH', 160, 8], ['YOUR OWN HAND.', 160, 28]] }], cues: [], beds: { steam: [[0, 2]] } }, 6)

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
 */
export function director(films, turn = 0) {
  let begun = false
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
    if (!begun) { begun = true; if (v.sister === 0) return ADVICE }
    for (const e of events) {
      if (e.e === 'caught') return press(films[`caught-${v.name}`], 8)                       // the hit itself cannot be pressed away
      if (e.e === 'found') return press(films[`found-${v.name}`], 5)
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
  const shots = calm ? steady(film.shots) : film.shots, last = long(film.shots); let n = 0
  return {
    ...film, shots,
    step(press) { n++; if (press && n >= film.free * BEAT) n = film.marks.find(mark => mark * BEAT > n) * BEAT || n },
    get seconds() { return n * DT },
    get beat() { return Math.floor(n / BEAT) },
    get done() { return n >= last * BEAT },
    get shot() { let left = Math.floor(n / BEAT); return shots.find(shot => (left -= shot.hold) < 0) ?? shots.at(-1) },
  }
}

// The opening: dark but for the cord of the lamp until somebody pulls it, 170 drawings to the title, then a loop of twenty-four seconds until somebody sits down.
const CORD = 1
export function opening({ image, frames, cues, again }, { dark = false, calm = false } = {}) {
  let n = dark ? CORD * BEAT : calm ? cues.title * BEAT : 0, waiting = dark
  const loop = frames.length - cues.title
  // On every later round the title does not land again, it only steams
  const frame = () => { const f = Math.floor(n / BEAT); if (f < frames.length) return frames[f]; const g = (f - cues.title) % loop; return g < 2 ? again : frames[cues.title + g] }
  return {
    step() { if (!waiting) n++ },
    get waiting() { return waiting },
    pull() { waiting = false; if (calm) n = cues.title * BEAT },                              // calm: straight to the title, which only steams
    get seconds() { return n * DT },
    draw(g) { const f = frame(); g.drawImage(image, f % 10 * 320, Math.floor(f / 10) * 180, 320, 180, 0, 0, 320, 180) },
  }
}
