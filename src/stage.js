// Draws one picture (src/picture.js) on 320 x 180 pixels. No rules here, no time of its own, nothing that the picture does not say.
import { AT, TUNE } from './rules.js'
import { write, width } from './letters.js'

const INK = '#221521', HOT = '#ff9e0d'
const grid = p => ({ x: p.x / 4, y: p.y / 4 })
const DECK = { x: 129, y: 131 }, NEXT = { x: 92, y: 124 }, OWN = { x: 202, y: 126 }, HERS = { x: 88, y: 118 } // top left corners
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
 * @property {Object<string, import('./hands.js').Pose>} [poses]
 * @property {Array[]} [path]
 * @property {string[]} [fruit]
 *
 * @param {CanvasRenderingContext2D} g
 * @param {{ things: Sheet, sisters: Object<string, Sheet> }} art
 */
export function stage(g, art) {
  const { things } = art, told = new Set()
  let sheet, steam = 0
  g.imageSmoothingEnabled = false

  const blit = (from, name, x, y) => { const [u, v, w, h, dx, dy] = from.sprites[name]; g.drawImage(from.image, u, v, w, h, Math.round(x) + dx, Math.round(y) + dy, w, h) }
  const thing = (name, x, y) => blit(things, name, x, y)

  // A drawing that is not made yet: the nearest one, said once
  function find(name) {
    if (sheet.sprites[name]) return name
    const plain = name.replace(/_.*/, ''); let near = sheet.sprites[plain] ? plain : null
    for (let d = 1; !near && d < 50; d++) near = [-d, d].map(k => String(parseInt(plain) + k).padStart(2, '0')).find(n => sheet.sprites[n]) ?? null
    if (!told.has(sheet.name + name)) { told.add(sheet.name + name); if (!sheet.sprites[name + '_over']) console.info(`${sheet.name}: no drawing ${name}, showing ${near}`) }
    return near
  }
  const her = (name, x = 0, y = 0) => { if (sheet.sprites[name]) blit(sheet, name, x, y) }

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

  function cards(p) {
    if (p.choice) return                                                                     // the round is over, the table is asked for something else
    thing(`card${p.own}`, OWN.x, OWN.y - (p.slap && p.beat === 5 ? 5 : 0))
    if (p.hers) thing(`card${p.hers}`, HERS.x, HERS.y - (p.slap && p.beat < 1 ? 6 : 0))
  }

  function hand(side, { pose, low, slide }, dx, dy) {
    for (const [part, at] of Object.entries(things.poses[pose])) if (part.startsWith(side) || side === 'right' && part === 'turn') thing(at[0], at[1] + low * dx + slide, at[2] + 5 + low * dy)
  }
  function hands(p) {
    const { left, right } = p, shadow = things.poses[right.pose].shadow
    if (left.pose === right.pose && !right.low && shadow) thing(shadow[0], shadow[1], shadow[2] + 5)
    if (right.out > 0 || p.lead >= 0) thing('card9', DECK.x + (right.out || 4 + p.lead), DECK.y + 6)
    thing('deck', DECK.x, DECK.y - right.lift)
    if (p.roll >= 0) rolling(p.roll); else if (p.pile > 0 && !p.hers) thing(things.fruit[0], NEXT.x, NEXT.y)
    if (p.lead >= 0) write(g, '>', DECK.x + 54 + p.lead, DECK.y + 12, '#ffda48')
    hand('left', { ...left, slide: 0 }, -18, 25)
    if (p.point && things.sprites[p.point]) thing(p.point, 0, 0); else hand('right', right, 24, 22)
  }

  function plate(text, y, colour) {
    const w = width(text) + 12, x = Math.round(160 - w / 2)
    g.fillStyle = INK; g.fillRect(x, y - 4, w, 22); write(g, text, 160, y, colour)
  }

  function table(p) {
    const name = find(p.draw), base = p.draw.replace(/_(chew|clean|jaw)$/, ''), over = [p.draw, name, base].map(n => n + '_over').find(n => sheet.sprites[n])
    const number = name.slice(0, 2), front = sheet.book.front.includes(name.replace(/_.*/, '')), jump = sheet.jump[p.hit]
    her('stage_back'); her(name)
    if (jump) for (const [n, x, y] of jump) her(n, x, y); else her('stage_table')
    her('shadow' + number, 90, 109)
    if (p.peels) her('peels' + p.peels, 146, 98)
    her(sheet.steam[Math.floor(steam / 20) % sheet.steam.length], 247, 69)
    if (!front && over) her(over)
    if (p.lure >= 0) thing(things.fruit[Math.floor(p.lure * 12) % things.fruit.length], 184 + 150 * p.lure, 97)
    heap(HEAP, p.heap); heap(PILE, p.pile - 1)
    if (p.moving) for (let i = 0; i < 3; i++) if (p.moving.beat - i >= 0) rolling(p.moving.beat - i, p.moving.from === 'heap')
    cards(p); hands(p)
    if (front && over) her(over)
    if (p.pile && !p.choice) write(g, String(p.pile), PILE.x, 126)
    write(g, String(p.heap), HEAP.x - 4, 114, '#ffdb96')
  }

  function plaque(at, title, under, hot) {
    const { x, y } = grid(at), [w, h] = TUNE.size.button.map(n => n / 4)
    g.fillStyle = INK; g.fillRect(x - w, y - h, 2 * w, 2 * h); g.fillStyle = hot ? HOT : '#80422d'; g.fillRect(x - w + 1, y - h + 1, 2 * w - 2, 2 * h - 2); g.fillStyle = hot ? '#c63c12' : '#602b26'; g.fillRect(x - w + 1, y + h - 3, 2 * w - 2, 2)
    write(g, title, x, y - 14); write(g, under, x, y + 1, '#ffda48')
  }

  function draw(p) {
    sheet = art.sisters[p.name]; steam++
    if (p.dark) { g.fillStyle = INK; g.fillRect(0, 0, 320, 180); her('dark'); her(find(p.draw)) }
    else if (p.portrait) { her(sheet.sprites.stage_portrait ? 'stage_portrait' : 'wall'); her(p.draw) }
    else table(p)
    if (p.choice) {
      const over = b => Math.abs(p.choice.x - AT[b].x) < TUNE.size.button[0] && Math.abs(p.choice.y - AT[b].y) < TUNE.size.button[1]
      plaque(AT.stay, 'STAY', `${p.pile} > ${p.pile * 2}`, over('stay')); plaque(AT.up, 'STAND UP', `KEEP ${p.pile}`, over('up'))
    }
    if (p.key) { g.fillStyle = INK; g.fillRect(10, 86, 68, 20); g.fillStyle = '#633849'; g.fillRect(11, 87, 66, 17); write(g, 'SPACE', 44, 88, HOT) }
    if (p.word) plate(p.word, 162, p.word.endsWith('!') ? '#ffda48' : '#fff2ce')
    if (p.score != null) plate(`${p.score} TANGERINE${p.score === 1 ? '' : 'S'}`, 162, HOT)
  }
  return { draw }
}
