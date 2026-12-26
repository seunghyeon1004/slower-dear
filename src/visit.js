// One visitor at the table: the rules, the picture of them, the films between them and the last word. Pure, and the same for the page, the bots and a recorded film.
import { create, view, DT, TUNE } from './rules.js'
import { picture } from './picture.js'
import { director, ending, reel } from './film.js'
import { BEAT } from './sister.js'

const LAST = { stand: 20, said: 40, told: 34, asked: 20, place: 72 }, SOON = 6, PAUSE = 15 // twelfths: standing up, what she says, the same before a question, the question, your place today. Not to be pressed away sooner. Before her second sentence

const times = n => n === 0 ? 'YOU NEVER CHEATED.' : n === 1 ? 'YOU CHEATED ONCE.' : `YOU CHEATED ${n} TIMES.`
const nth = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] ?? 'TH'}`

/**
 * @param {number} seed
 * @param {{ books: Object<string, import('./sister.js').Book>, hands: any, films: Object<string, import('./film.js').Film>, cards?: Object, from?: number, hold?: boolean, turn?: number, calm?: boolean, enter?: function(Object): number }} table
 *   enter: writes the result down and says which place it has today
 */
export function visit(seed, { books, hands, films, cards, from = 0, hold = false, turn = 0, calm = false, enter = () => 0 }) {
  const run = create(seed, { from, hold }), show = picture(books, hands, cards, { hold, calm, turn }), direct = director(films, turn)
  let film = null, table = null, scene = null, seen = view(run), events = [], was = false, steps = 0, up = ''
  let left = null, since = 0, sum = null, place = 0                                          // left: what is still to come after the last hand

  // Nobody has to believe her: the number is true, and they have seen every one. The second line has its place before it is said
  const said = () => [times(sum.cheats), since < PAUSE * BEAT ? '' : sum.cheats > 1 ? `WE SAW ${sum.cheats}.` : sum.cheats ? 'WE SAW IT.' : 'ARE YOU ILL, DEAR?']
  const whole = () => sum.met === TUNE.sisters.name.length                                     // you have come as far as the last of them
  const ranked = () => [...(place ? [`${sum.score} TANGERINE${sum.score === 1 ? '' : 'S'}`, place === 1 ? 'BEST TODAY!' : `${nth(place)} TODAY`] : []), ...(whole() ? ['DON\'T TELL THE NEXT ONE.'] : [])]

  function end(press) {
    if (!sum) {
      sum = run.summary(); place = sum.score ? enter(sum) : 0
      left = [...(sum.end === 'up' ? ['stand'] : []), ...(whole() && sum.cheats ? ['told', 'asked'] : ['said']), 'film', ...(ranked().length ? ['place'] : [])]
    } else if (++since >= LAST[left[0]] * BEAT || press && since > SOON * BEAT) { left.shift(); since = 0 }
    if (left[0] === 'film') {
      left.shift(); const next = ending(films, sum)
      if (next) { film = reel(next, calm); scene = show.cut(table, film, up); return }
    }
    if (left[0] === 'stand') scene = table = show.step(seen, { x: 0, y: 0 }, [])
    else if (left[0] === 'said' || left[0] === 'told') scene = show.close(table, said())
    else if (left[0] === 'asked') scene = show.close(table, ['WHO GAVE YOU', sum.cheats > 1 ? 'THE NINES?' : 'THE NINE?'])  // the film that follows is the answer
    else if (left[0] === 'place') scene = { ...scene, say: [], lines: ranked() }                 // over the last picture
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
    events = run.events.splice(0); seen = view(run); scene = table = show.step(seen, i, events); up ??= table.draw
    const next = direct(events, seen)
    if (next) { film = reel(next, calm); scene = show.cut(table, film, up) }
  }

  return {
    run, step,
    get scene() { return scene }, get seen() { return seen }, get events() { return events }, get film() { return film },
    get seconds() { return steps * DT }, get done() { return left?.length === 0 && !film },
  }
}
