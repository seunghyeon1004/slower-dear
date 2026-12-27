// Does the picture tell the truth? A player who gets nothing but the picture: names of drawings, the drawings of the hands, the numbers on the table.
// eyes() turns that into the little a person would understand of it, and the bots of bots.mjs play on that instead of on the rules.
//   node tools/reader.mjs [seeds]     how they do beside the same bots who are told everything
import { view, AT, TUNE } from '../src/rules.js'
import { first } from '../src/picture.js'
import { visit } from '../src/visit.js'
import { kinds, player, held, never } from './bots.mjs'

const SECOND = 60, BEAT = 5

/** @param {Object<string, import('../src/sister.js').Book>} books */
const BLANK = { gaze: AT.deck, state: 'watch', chew: true, pile: 0, price: 1, flicks: 0, doubt: 0 } // before the first hand
const LOST = ['SHE WINS', 'LAST WARNING', 'OUT!']
export function eyes(books, hands) {
  const flat = hands.fear.flatMap(act => act.right.map(([n]) => n)), pulls = [...hands.pull, ...hands.fist, ...flat, ...hands.relief.right.map(([n]) => n)], hides = hands.tuck.right.map(([n]) => n)
  let phase = '', since = 0, early = false, stop = -1, waited = 0, hand = -1, flicks = 0, name = '', off = false, calm = false, bitten = false, coming = false, going = false, shown = false, stare = false, bite = 0, reach = 0, act = null, got = false, rolling = false, last = BLANK
  const base = name => /^\d/.test(name) ? name.replace(/_.*/, '') : name                       // 12_chew is still the look of 12
  return p => {
    const says = p.say.map(([text]) => text).join(' ')
    if (p.film) { phase = 'film'; since = 0; coming = false; return { ...last, phase, stare: false, act: null, held: false, card: 0, says } }   // nothing to do but watch
    const b = books[p.name], draw = p.draw, plain = base(draw), has = line => line.some(([n]) => base(n) === plain)
    if (p.name !== name) { name = p.name; flicks = 0; off = calm = coming = stare = going = false }
    shown = !!p.hers && (shown || p.slap)          // her card may lie open from the start
    const now = p.choice ? 'choice' : p.lines.length || p.full ? 'over' : shown || LOST.includes(p.word) ? 'show' : 'play'
    if (now !== phase) { if (now === 'play') { hand++; got = false } phase = now; since = 0 } else since++
    if (p.roll >= 0 && !rolling) flicks++
    rolling = p.roll >= 0

    // ---- her face
    const level = b.stops.findIndex(s => s.at === plain), front = has(b.peel), leaving = b.off[1].map(([n]) => base(n)), warn = b.laugh ? [] : b.back.map(([n]) => base(n))   // a laugh gives no warning
    const cheat = b.cheat && [b.cheat.in, b.cheat.rub, b.cheat.out].some(has)
    const was = off
    going = plain === leaving[0] || (going || stare) && leaving.includes(plain)                          // sat out. Tiny's eyes cross the same way back
    if (!going && warn.includes(plain) && !(stare && plain === warn.at(-1))) { coming = true; off = false }
    if (front) { off = coming = stare = false }
    if (level >= 0) { if (!stare) { bite = 0; early = !coming && !off } stare = true; off = coming = false }
    if (cheat || plain === b.away || plain === b.bite || plain === b.follow || b.laugh && has(b.laugh) || has(b.toAway) && !coming || going) { if (stare) calm = true; off = true; stare = false }   // sat out: she has no reason to pretend now
    if (off && !was && !calm) bitten = false
    if (!off) calm = calm && stare
    if (cheat || off && plain === b.bite) bitten = true
    if (stare && /_chew/.test(draw)) bite = 0; else bite++
    reach = plain === b.reaching || has(b.reach) && !front && !stare ? reach + 1 : 0
    act = cheat ? act ?? { hand: 0, kind: 0, white: false, time: [b.cheat.in, b.cheat.rub, b.cheat.out].flat().reduce((sum, [, n]) => sum + n, 0) * BEAT / SECOND + 0.2 } : null
    if (act && !act.white && b.cheat.rub.some(([n]) => n === draw)) act = { ...act, kind: 1, white: true }

    // ---- the hands and the table
    const pulling = pulls.includes(p.right), step = Math.round(p.out / hands.out * 8)                         // an eighth of the card is as much as an eye can tell
    if (hides.includes(p.right)) got = true
    const marks = [...b.stops.map(s => s.doubt), 1], low = marks[early && level === 1 ? 0 : level], sat = level === stop ? ++waited : waited = 0 // looking up from her work she skips stop one
    stop = level
    return last = {
      says, phase, pt: since / SECOND, hand, sister: TUNE.sisters.name.indexOf(p.name), pile: p.pile, price: Math.max(1, Math.round(p.pile * TUNE.price[Math.min(flicks, 2)])), flicks, flick: rolling || null,
      card: pulling ? step <= 1 ? 0.05 : Math.min(0.95, step / 8) : 0, held: pulling, got, reach: Math.min(1, reach / SECOND / TUNE.reach),
      gaze: off ? AT.right : AT.deck, shut: false, blink: coming, state: off ? 'away' : stare ? 'stare' : 'watch', stare, waits: p.shows,
      chew: stare ? bite <= b.stare[1] * BEAT + 1 : !b.lies || calm || bitten, doubt: stare && level >= 0 ? Math.min(marks[level + 1], low + 0.8 * sat / SECOND) : stare ? 0.5 : 0, act,                                              // the longer she sits at one stop, the nearer the next
    }
  }
}

/**
 * One run without a page
 * @param {Object} kind  one of the bots
 * @param {number} seed
 * @param {{ books: any, hands: any, films: any, cards?: any, from: number, told?: boolean, each?: function(Object, Object, Object, Object): void, hold?: boolean, turn?: number, enter?: function(Object): { guest: number, place: number }, toTheEnd?: boolean }} options  told: plays from the rules; each: sees every step; toTheEnd: hears her last word too
 */
export function run(kind, seed, options) {
  const { told = false, each = () => {}, toTheEnd = false, ...table } = options, guest = visit(seed, table), s = guest.run, see = eyes(table.books, table.hands)
  let i = { ...AT.up, down: false }, seen = null
  const look = () => { guest.step(i); each(guest.scene, s, guest.seen, guest); seen = see(guest.scene) }
  look()
  const person = player(kind, seed, told ? () => guest.film ? { ...view(s), phase: 'film' } : view(s) : () => seen), bot = table.hold ? held(person) : person
  while ((s.phase !== 'over' || guest.film || toTheEnd && !guest.done) && s.t < 600) { i = bot(s); look() }
  return { ...s.summary(), road: s.road, seconds: guest.seconds }
}

/** What was packed from the drawings, for whoever plays without a page. @returns {Promise<any>} */
export async function packed() {
  const { readFile } = await import('node:fs/promises'), load = async n => JSON.parse(await readFile(new URL(`../assets/${n}.json`, import.meta.url), 'utf8'))
  /** @type {any} */ const sheets = Object.fromEntries(await Promise.all((await load('sisters')).map(async n => [n, await load(n)]))), books = Object.fromEntries(Object.entries(sheets).map(([n, s]) => [n, s.book]))
  return { sheets, books, from: first(books), hands: await load('hands'), ...await load('things'), ...await load('films').then(({ films, cards, sprites }) => ({ films, cards, pieces: sprites })) }
}

const node = import.meta.filename ? (await import('node:process')).default : { argv: [] }                      // a page may import this file too
if (import.meta.filename && node.argv[1] === import.meta.filename) {
  const N = Number(node.argv[2] ?? 200), table = await packed()
  const share = (l, f) => `${Math.round(100 * l.filter(f).length / l.length)}%`.padStart(5), mean = l => (l.reduce((a, b) => a + b, 0) / l.length).toFixed(2), at = (l, q) => String(Math.round(l.sort((a, b) => a - b)[Math.floor(l.length * q)])).padStart(4)
  console.log(`${N} seeds, nobody stands up\nkind        sees      | beats ${TUNE.sisters.name.join('  ')} | caught: moved doubt | found her | seconds with films: 10%  50%  90%`)
  for (const k of ['reader', 'saver', 'sharpSaver', 'novice', 'first', 'spammer', 'panicker', 'counter', 'statue', 'careful', 'timer']) for (const told of [true, false]) {
    const R = Array.from({ length: N }, (_, i) => run({ ...kinds[k], stand: never }, i + 1, { ...table, told })), time = R.map(r => r.seconds)
    console.log(k.padEnd(11), (told ? 'the rules' : 'pictures').padEnd(9), '|     ', [1, 2, 3, 4].map(n => share(R, r => r.beat >= n)).join('  '), '|', mean(R.map(r => r.caught)), ' ', mean(R.map(r => r.moved)), mean(R.map(r => r.doubt)), '|', `${mean(R.map(r => r.seen))}/${mean(R.map(r => r.hers))}`, '|                  ', at(time, .1), at(time, .5), at(time, .9))
  }
}
