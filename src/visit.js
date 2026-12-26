// One visitor at the table: the rules, the picture of them, the films between them and the last word. Pure, and the same for the page, the bots and a recorded film.
import { create, view, DT } from './rules.js'
import { picture } from './picture.js'
import { director, reel } from './film.js'
import { BEAT } from './sister.js'

const LAST = [20, 40, 72], SOON = 6, PAUSE = 15 // twelfths: standing up, what she says, your place today. Not to be pressed away sooner. Before her second sentence

const times = n => n === 0 ? 'YOU NEVER CHEATED.' : n === 1 ? 'YOU CHEATED ONCE.' : `YOU CHEATED ${n} TIMES.`
const nth = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] ?? 'TH'}`

/**
 * @param {number} seed
 * @param {{ books: Object<string, import('./sister.js').Book>, poses: Object<string, import('./hands.js').Pose>, films: Object<string, import('./film.js').Film>, cards?: Object, from?: number, hold?: boolean, turn?: number, calm?: boolean, enter?: function(Object): number }} table
 *   enter: writes the result down and says which place it has today
 */
export function visit(seed, { books, poses, films, cards, from = 0, hold = false, turn = 0, calm = false, enter = () => 0 }) {
  const run = create(seed, { from, hold }), show = picture(books, poses, cards, { hold, calm }), direct = director(films, turn)
  let film = null, table = null, scene = null, seen = view(run), events = [], was = false, steps = 0, up = ''
  let last = -1, since = 0, sum = null, place = 0

  // She counts for both of you, and nobody has to believe her: the numbers are true
  function lines() {
    if (last === 2) return [`${sum.score} TANGERINE${sum.score === 1 ? '' : 'S'}`, place === 1 ? 'BEST TODAY!' : `${nth(place)} TODAY`]
    const said = [times(sum.cheats), sum.hers ? `I CHEATED ${sum.hers}.` : 'I NEVER DO.']
    return since < PAUSE * BEAT ? said.slice(0, 1) : said
  }

  function end(press) {
    if (last < 0) { sum = run.summary(); place = sum.score ? enter(sum) : 0; last = sum.end === 'up' ? 0 : 1; since = 0 }
    else if (++since >= LAST[last] * BEAT || press && since > SOON * BEAT) { last += last === 1 && !place ? 2 : 1; since = 0 }
    if (last === 0) scene = table = show.step(seen, { x: 0, y: 0 }, [])
    else if (last < 3) scene = show.close(table, lines())
  }

  function step(i) { // i: what the hand does, as in the rules. press: any key or button went down
    const press = i.press ?? (i.down && !was)
    was = i.down; steps++; events = []
    if (film) {
      film.step(press)
      if (!film.done) { scene = show.cut(table, film, up); return }
      film = null
    }
    if (run.phase === 'over') return end(press)
    up = table?.draw
    run.step(i)
    events = run.events.splice(0); seen = view(run); scene = table = show.step(seen, i, events)
    const next = direct(events, seen)
    if (next) { film = reel(next, calm); scene = show.cut(table, film, up) }
  }

  return {
    run, step,
    get scene() { return scene }, get seen() { return seen }, get events() { return events }, get film() { return film },
    get seconds() { return steps * DT }, get done() { return last > 2 },
  }
}
