// Draws one picture (src/picture.js) on 320 x 180 pixels. No rules here, no time of its own, nothing that the picture does not say.
import { AT, TUNE, onButton } from './rules.js'
import { write, width, finger } from './letters.js'

const INK = '#221521', HOT = '#ff9e0d'
const grid = p => ({ x: Math.round(p.x / 4), y: Math.round(p.y / 4) })
const WORDS = { x: 276, y: 8 }                                                                              // the dark window: nothing lies there that has to be seen
const LESSON = { pull: { y: 104 }, still: { y: 84 }, let: { y: 84 }, safe: { y: 93 }, now: { y: 104 } }, BESIDE = { x: 240 }, LAUGH = { x: 248, up: 32 }                        // beside her face, where one looks anyway. Laugh is wider, there they stand higher
const EDGE = { x: 166, y: 138 }                                                                             // of the deck: here the nine is pulled
const PILE = { x: 44, y: 146 }, HEAP = { x: 302, y: 133 }                                                  // middle of the lowest row, and the ground

/**
 * One sheet of drawings: where each is on it, [u, v, width, height, x, y]
 * @typedef {Object} Sheet
 * @property {string} name
 * @property {HTMLImageElement} image
 * @property {Object<string, number[]>} sprites
 * @property {import('./sister.js').Book} [book]
 * @property {string[]} [steam]
 * @property {Array[]} [jump]
 * @property {Object<string, number[]>} [places]
 * @property {Array[]} [path]
 * @property {string[]} [fruit]
 *
 * @param {CanvasRenderingContext2D} g
 * @param {{ things: Sheet, hands: any, films: Sheet, sisters: Object<string, Sheet> }} art
 */
export function stage(g, art) {
  const { things, hands } = art, told = new Set(), { own, hers, next } = things.places
  let sheet, steam = 0
  g.imageSmoothingEnabled = false

  const blit = (from, name, x, y) => { const [u, v, w, h, dx, dy] = from.sprites[name]; g.drawImage(from.image, u, v, w, h, Math.round(x) + dx, Math.round(y) + dy, w, h) }
  const thing = (name, x, y) => blit(things, name, x, y)

  // Our hands, by number, so many px from where they are drawn
  const ours = (name, x = 0, y = 0) => blit(hands, name, x, y)
  // Their shadow is one flat colour. On darker wood it takes another one, so it is a small picture of its own for each
  const shades = new Map()
  function shade(n, dx, dy) {
    const [u, v, w, h, x, y] = hands.sprites[`shadow ${n}`], colour = hands.shade[sheet.name], key = n + colour
    if (!shades.has(key)) {
      const c = document.createElement('canvas'), dark = c.getContext('2d'); c.width = w; c.height = h
      dark.drawImage(hands.image, u, v, w, h, 0, 0, w, h); dark.globalCompositeOperation = 'source-in'; dark.fillStyle = colour; dark.fillRect(0, 0, w, h); shades.set(key, c)
    }
    g.drawImage(shades.get(key), x + dx, y + dy)
  }

  // A drawing that is not made yet: the nearest one, said once
  function find(name) {
    if (sheet.sprites[name]) return name
    const plain = name.replace(/_.*/, ''); let near = sheet.sprites[plain] ? plain : null
    for (let d = 1; !near && d < 50; d++) near = [-d, d].map(k => String(parseInt(plain) + k).padStart(2, '0')).find(n => sheet.sprites[n]) ?? null
    if (!told.has(sheet.name + name)) { told.add(sheet.name + name); if (!sheet.sprites[name + '_over']) console.info(`${sheet.name}: no drawing ${name}, showing ${near}`) }
    return near
  }
  const her = (name, x = 0, y = 0) => { if (sheet.sprites[name]) blit(sheet, name, x, y) }
  // Only what of it lies to the right of a column
  function beyond(name, column) {
    const [u, v, w, h, x, y] = sheet.sprites[name], cut = Math.max(0, column - x)
    if (cut < w) g.drawImage(sheet.image, u + cut, v, w - cut, h, x + cut, y, w - cut, h)
  }

  // Many tangerines are shown by few: the number says how many, the heap says how it feels
  function heap({ x, y }, n) {
    let left = n < 4 ? n : Math.round(1.25 * Math.sqrt(n)), row = 0, wide = 1
    while (wide * (wide + 1) / 2 < left) wide++
    for (; left > 0; row++) { const c = Math.min(left, Math.max(1, wide - row)); for (let i = 0; i < c; i++) thing(things.fruit[0], x + (i - (c - 1) / 2) * 19 - 14, y - 24 - row * 12); left -= c }
  }
  function rolling(i, back) {
    const path = things.path, [name, x, y] = path[Math.max(0, Math.min(path.length - 1, back ? path.length - 1 - i : i))]
    thing(name, x, y + 5)
  }

  // Its number stands on it: nobody counts tangerines while an old lady looks
  function number(n, x, y) { g.fillStyle = '#fff2ce'; g.fillRect(x - 6, y - 1, 12, 18); write(g, String(n), x, y, '#c63c12') }
  function card(n, [x, y], up) { thing(`card${n}`, x, y - up); number(n, x + 16, y - up + 13) }
  function cards(p) {
    if (['choice', 'enter', 'over'].includes(p.phase)) return                                // the round is over, the table is asked for something else
    card(p.own, own, p.slap && p.beat === 5 ? 5 : 0); if (p.hers) card(p.hers, hers, p.slap && p.beat < 1 ? 6 : 0); else thing('back', ...hers) // face down from the start: she has one too
  }

  function shadows({ left, right, slide, shift }) {
    if (left) shade(left, ...shift)
    if (right) shade(right, slide, 0)
  }
  function fingers(p) {
    for (const side of p.front === 'left' ? ['right', 'left'] : ['left', 'right']) {
      const [x, y] = side === 'right' ? [p.slide, 0] : p.shift
      if (p[side]) ours(`${p.name} ${p[side]}`, x, y)
    }
  }
  function table(p) {
    const { left, right } = p, out = p.lead < 0 ? p.out : Math.max(p.out, 4 + p.lead), { under, box, colour } = hands.dark
    if (out) { ours('nine', out - hands.nine); number(TUNE.nine, out - hands.nine + hands.sprites.nine[4] + 28, 148) }
    ours(hands.deck.includes(left) ? 'deck' : 'deck_clean')                                 // the shade of the left hand is drawn on the deck, and goes with it
    if (hands.next.includes(left)) thing(things.fruit[0], ...next); else if (p.roll >= 0) rolling(p.roll)
    if (out && under.includes(right)) { g.fillStyle = colour; g.fillRect(...box) }           // no nine between thumb and finger of a flat hand
    fingers(p)
    for (const drop of p.patches) ours(`${p.name} ${drop}`)
  }

  // One word below the other
  function words(text, at) {
    const lines = text.split(' '), wide = Math.max(...lines.map(width)) + 8, colour = text.endsWith('!') ? '#ffda48' : '#fff2ce'
    const x = Math.min(at.x, 312 - wide / 2)
    g.fillStyle = INK; g.fillRect(Math.round(x - wide / 2), at.y - 4, wide, lines.length * 18 + 4)
    lines.forEach((line, i) => write(g, line, x, at.y + i * 18, colour))
  }
  const place = ({ lesson, name }) => !LESSON[lesson] ? WORDS : name === 'laugh' ? { x: LAUGH.x, y: LESSON[lesson].y - LAUGH.up } : { x: BESIDE.x, y: LESSON[lesson].y }
  function plate(text, y, colour, x = 160) {
    const w = width(text) + 12, middle = Math.max(x, w / 2)                                  // a long number does not run out of the picture on the left
    g.fillStyle = INK; g.fillRect(Math.round(middle - w / 2), y - 4, w, 22); write(g, text, middle, y, colour)
  }

  // What to touch: a small hand that taps it, or the key that does it
  const TAPS = { flick: { x: PILE.x, y: PILE.y - 12, key: 'SPACE' }, accuse: { ...grid(AT.hers[0]), key: 'UP' }, pull: { ...EDGE, key: '>' }, aside: { x: 280, y: 146, key: '' } }   // aside: where a thumb lies that holds a phone, and it covers no card there
  function tap({ at, keys, down: pressed, x: along = 0, y: below = 0 }) {
    const down = pressed ? 3 : 0, { x, y, key } = TAPS[at], w = width(key) + 8
    if (!keys) return finger(g, x + along, y + 12 + (at === 'pull' || at === 'aside' ? below : -down))
    g.fillStyle = INK; g.fillRect(x - w / 2, y - 8, w, 22); g.fillStyle = '#633849'; g.fillRect(x - w / 2 + 1, y - 7, w - 2, 17 + down); write(g, key, x, y - 7 + down, HOT)
  }

  function room(p) {
    const name = find(p.draw), base = p.draw.replace(/_(chew|clean|jaw)$/, ''), over = [p.draw, name, base].map(n => n + '_over').find(n => sheet.sprites[n])
    const number = name.slice(0, 2), plain = name.replace(/_.*/, ''), jump = sheet.jump[p.hit]
    const front = sheet.book.front.includes(plain), column = sheet.book.under[plain]          // when she hits, our left hand and the deck lie over everything of hers, and her stick over our right hand
    her('stage_back'); her(name)
    if (jump) for (const [n, x, y] of jump) her(n, x, y); else her(name === sheet.book.slap ? 'stage_slap' : 'stage_table')
    her('shadow' + number, 90, 109)
    if (p.peels) her('peels' + p.peels, 146, 98)
    her(sheet.steam[Math.floor(steam / 20) % sheet.steam.length], 247, 69)
    if (over && !front && !column) her(over)
    heap(HEAP, p.heap); heap(p.tap?.at === 'flick' && p.tap.down ? { ...PILE, y: PILE.y - 3 } : PILE, p.pile - 1)   // they hop under the small hand
    if (p.moving) for (let i = 0; i < 3; i++) if (p.moving.beat - i >= 0) rolling(p.moving.beat - i, p.moving.from === 'heap')
    shadows(p); if (over && column) her(over)                                               // the shade is that of the table, not of her skin
    cards(p); table(p)
    if (over && front) her(over); else if (over && column) beyond(over, column)
    const first = p.name === TUNE.sisters.name[0]
    if ((p.pile || !first) && !p.choice) write(g, String(p.pile), PILE.x, 126)               // she has taken them all: that has to be seen by whoever looked away for a moment
    if (!first) write(g, String(p.heap), HEAP.x - 4, 114, '#ffdb96') // with the first sister nothing can be done about it yet, and a number nobody explains is only one more thing to read
  }

  function plaque(at, title, under, hot) {
    const { x, y } = grid(at), [w, h] = TUNE.size.button.map(n => n / 4)
    g.fillStyle = INK; g.fillRect(x - w, y - h, 2 * w, 2 * h); g.fillStyle = hot ? '#c63c12' : '#80422d'; g.fillRect(x - w + 1, y - h + 1, 2 * w - 2, 2 * h - 2); g.fillStyle = '#602b26'; g.fillRect(x - w + 1, y + h - 3, 2 * w - 2, 2)
    write(g, title, x, y - 17); write(g, under, x, y + 2, '#ffda48')
  }

  function draw(p) {
    sheet = art.sisters[p.name]; steam++
    if (p.bare) { g.fillStyle = INK; g.fillRect(0, 0, 320, 180) }
    else if (p.full) her(p.draw)
    else if (p.portrait) { her(sheet.sprites.stage_portrait ? 'stage_portrait' : 'wall'); her(p.draw) }
    else room(p)
    for (const [piece, x, y] of p.over) blit(art.films, piece, x, y)
    if (p.choice) {
      if (p.bare) fingers(p)
      plaque(AT.stay, 'STAY', `${p.pile * 2} OR 0`, onButton(p.choice, 'stay')); plaque(AT.up, 'GO HOME', `KEEP ${p.pile}`, onButton(p.choice, 'up'))
      plate(`IN ${p.leaves}`, grid(AT.stay).y + 28, '#fff2ce', grid(AT.stay).x)             // who does not answer stays, and may see it coming
    }
    if (p.tap) tap(p.tap)
    if (p.word) words(p.word, place(p))
    for (const [text, x, y, hot] of p.say) plate(text, y, hot ? '#ffda48' : '#fff2ce', x)
    const floor = p.film === 'end' ? 177 : 180                                               // the lowest line stands on the frame of the close-up or on the edge of the screen, or her white collar looks out below it
    p.lines.forEach((line, i) => line && plate(line, floor + 3 - (p.lines.length - i) * 21, i || p.lines.length === 1 ? '#ffda48' : '#fff2ce'))
  }
  // For the people who run the table
  const note = text => plate(text, 6, HOT)
  return { draw, note }
}
