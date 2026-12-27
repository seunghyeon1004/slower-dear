// WCAG 2.2, 2.3.1: nothing flashes more than three times in a second, unless it is small. Measured on the pixels of the opening, of every film and of whole visits.
// A flash is a pair of changes, up and down, of a tenth of the brightest white, and the darker side is not itself bright. Small is a quarter of 341 x 256 CSS pixels: of 85 x 64 of ours, on a screen of 1280 x 720
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BEAT } from '../src/sister.js'
import { opening } from '../src/film.js'
import { stage } from '../src/stage.js'
import { visit } from '../src/visit.js'
import { kinds, never, player } from '../tools/bots.mjs'
import { eyes, packed } from '../tools/reader.mjs'
import { canvas, png } from './pixels.mjs'

const W = 320, H = 180, WIDE = 85, HIGH = 64, SMALL = WIDE * HIGH / 4, MANY = 7       // changes: more than three pairs
Object.assign(globalThis, { document: { createElement: () => canvas() } })
const table = await packed(), sheet = name => png(new URL(`../assets/${name}.png`, import.meta.url))
const light = Float64Array.from({ length: 256 }, (_, c) => c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)
const bright = colour => 0.2126 * light[colour >> 16] + 0.7152 * light[colour >> 8 & 255] + 0.0722 * light[colour & 255]

// The largest part of the picture, in one window, that changes too often within a second. picture(time, data, what) once for every picture that is new
function meter() {
  const low = new Float64Array(W * H).fill(9), high = new Float64Array(W * H).fill(-9), way = new Int8Array(W * H), count = new Uint8Array(W * H), last = new Int32Array(W * H).fill(-2), second = [], worst = { size: 0, at: 0, what: '' }
  function window() {
    const sum = new Int32Array((W + 1) * (H + 1)); let most = 0
    for (let y = 0; y < H; y++) for (let x = 0, row = 0; x < W; x++) {
      row += count[y * W + x] >= MANY ? 1 : 0; const at = (y + 1) * (W + 1) + x + 1; sum[at] = sum[at - W - 1] + row
      if (y >= HIGH - 1 && x >= WIDE - 1) most = Math.max(most, sum[at] - sum[at - WIDE] - sum[at - HIGH * (W + 1)] + sum[at - HIGH * (W + 1) - WIDE])
    }
    return most
  }
  return { worst, picture(time, data, what) {
    const turned = []; let often = 0
    for (let i = 0; i < W * H; i++) {
      if (data[i] === last[i]) continue
      last[i] = data[i]; const now = bright(data[i]); low[i] = Math.min(low[i], now); high[i] = Math.max(high[i], now)
      const up = way[i] !== 1 && now - low[i] >= 0.1 && low[i] < 0.8, down = !up && way[i] !== -1 && high[i] - now >= 0.1 && now < 0.8
      if (up || down) { way[i] = up ? 1 : -1; low[i] = high[i] = now; turned.push(i); if (++count[i] >= MANY) often++ }
    }
    while (second.length && second[0].time <= time - 1) for (const i of second.shift().turned) count[i]--
    second.push({ time, turned })
    if (often > worst.size) { const size = window(); if (size > worst.size) Object.assign(worst, { size, at: +time.toFixed(2), what }) }
  } }
}
const passes = ({ worst }, where) => assert.ok(worst.size <= SMALL, `${where}: ${worst.size} px, and ${SMALL} are allowed, in the second before ${worst.at}: ${worst.what}`)

test('the opening does not flash, and neither does its title that goes round and round', () => {
  const paper = canvas(W, H), g = paper.getContext(), plan = JSON.parse(readFileSync(new URL('../assets/opening.json', import.meta.url), 'utf8')), film = opening({ ...plan, image: sheet('opening') }, { dark: true }), eye = meter()
  for (let n = 0; n < 60 * 45; n++) { if (n === 180) film.pull(); film.step(); if (n % BEAT === 0) { film.draw(g); eye.picture(n / 60, paper.data, `drawing ${Math.floor(film.seconds * 12)}`) } }
  passes(eye, 'opening')
})

test('nothing flashes at the table: hits, warnings, a hand that trembles, a hand that taps, and the films between', () => {
  const paper = canvas(W, H), [things, hands, films] = ['things', 'hands', 'films'].map(sheet), seen = new Set()
  const { draw } = stage(/** @type {any} */ (paper.getContext()), /** @type {any} */ ({ things: { ...table, name: 'things', image: things }, hands: { ...table.hands, image: hands }, films: { name: 'films', image: films, sprites: table.pieces }, sisters: Object.fromEntries(Object.entries(table.sheets).map(([name, data]) => [name, { ...data, name, image: sheet(name) }])) }))
  for (const [kind, seed, from] of /** @type {[string, number, number][]} */ ([['first', 2, 0], ['spammer', 1, 0], ['spammer', 4, 0], ['statue', 4, 1], ['pointer', 12, 1], ['sleeve', 3, 2], ['statue', 1, 3]])) {
    const guest = visit(seed, { ...table, from, turn: seed }), see = eyes(table.books, table.hands), eye = meter(); let /** @type {any} */ now = null, i = { x: 1044, y: 100, down: false }
    const bot = player({ ...kinds[kind], stand: never, taught: false }, seed, () => now) // no lessons for the pointer: it waves about beside the card from the first moment
    for (let n = 0; n < 60 * 120 && !guest.done; n++) {
      guest.step(i); if (!guest.scene) continue
      const { scene: p, seen: v } = guest, what = [v.name, v.phase, guest.film ? `film ${p.film}` : v.state, p.draw, p.right].join(' '); seen.add(`${guest.film ? p.film : v.phase} ${p.word}`)
      if (n % 2 === 0) { draw(p); eye.picture(n / 60, paper.data, what) }
      now = see(p); i = bot(guest.run)
    }
    passes(eye, `${kind} ${seed} from ${from}`)
  }
  for (const what of ['you LAST WARNING', 'you OUT!', 'strike CAUGHT!', 'show LAST WARNING', 'choice ']) assert.ok(seen.has(what), `${what} in ${[...seen].join(', ')}`)
})
