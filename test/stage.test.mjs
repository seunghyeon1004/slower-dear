// What lies over what on the table: the stage draws on a sheet of paper that only writes down what it is given.
import test from 'node:test'
import assert from 'node:assert/strict'
import { after, kinds, never } from '../tools/bots.mjs'
import { packed, run } from '../tools/reader.mjs'
import { stage } from '../src/stage.js'

const table = await packed(), /** @type {any} */ hands = table.hands
/** @returns {any} */
const paper = (list = [], boxes = []) => new Proxy({ list, boxes }, { get: (own, key) => key === 'drawImage' ? (...what) => list.push(what) : key === 'fillRect' ? (...what) => boxes.push(what) : own[key] ?? (() => {}), set: (own, key, value) => { own[key] = value; return true } })
Object.assign(globalThis, { document: { createElement: () => { const g = paper(); return { getContext: () => g, g } } } })
const sisters = Object.fromEntries(Object.entries(table.sheets).map(([name, sheet]) => [name, { name, image: name, ...sheet }]))
const on = g => stage(g, /** @type {any} */ ({ things: { ...table, name: 'things', image: 'things' }, hands: { ...hands, image: 'hands' }, films: { name: 'films', image: 'films', sprites: table.pieces }, sisters })).draw

test('the shadow of our hands lies under every card, in the colour of the table it falls on', () => {
  const g = paper(), draw = on(g), seen = new Set()
  const places = (image, sprites, like) => Object.entries(sprites).filter(([name]) => like.test(name)).map(([, [u, v]]) => `${image} ${u} ${v}`), cards = [...places('things', table.sprites, /^card/), ...places('hands', hands.sprites, /^(deck|nine)/)]
  for (let seed = 1; seed < 40 && seen.size < 4; seed++) run({ ...kinds.sharpSaver, stand: never }, seed, { ...table, each: (p, s, v, guest) => {
    if (guest.film || !v.held || seen.has(p.name)) return
    g.list.length = 0; draw(p)
    const shade = g.list.findIndex(([image]) => image.g?.fillStyle === hands.shade[p.name]), card = g.list.findIndex(([image, u, v]) => cards.includes(`${image} ${u} ${v}`))
    assert.ok(shade >= 0, `${p.name}: no shadow`); assert.ok(card > shade + 1, `${p.name}: a shadow lies on a card`)
    seen.add(p.name)
  } })
  assert.equal(seen.size, 4)
})

// what was drawn, in its order, by the name it has on its sheet and with the place where it lies
const named = ({ list }, image, sprites) => list.flatMap(([from, u, v, , , x, y, w], order) => {
  const name = from === image && Object.keys(sprites).find(n => { const [a, b, long, high] = sprites[n]; return u >= a && u + w <= a + long && v >= b && v < b + high })
  return name ? [{ name, order, x, y, end: x + w }] : []
})
const shades = ({ list }, colour) => list.flatMap(([from, x, y], order) => from.g?.fillStyle === colour ? [{ order, x, y }] : [])

test('where the table says so, our left hand and the deck lie over her right hand, and her stick still lies over our other hand', () => {
  const g = paper(), draw = on(g), above = hands.above.laugh, seen = new Set(), acts = new Set(), { sprites } = table.sheets.laugh
  const pieces = Object.fromEntries(above.map(n => [`${n}_over`, sprites[`${n}_over`]])), edge = hands.sprites.deck[4] + hands.sprites.deck[2]
  for (let seed = 1; seed <= 40 && seen.size < above.length; seed++) run({ ...kinds.sharpSaver, stand: never }, seed, { ...table, each: p => {
    if (p.name !== 'laugh' || p.bare || !above.includes(p.draw)) return
    g.list.length = 0; draw(p); seen.add(p.draw); acts.add(p.film)
    const hers = named(g, 'laugh', pieces), ours = named(g, 'hands', hands.sprites), last = name => ours.findLast(o => o.name === name)?.order ?? -1
    const left = last(`laugh ${p.left}`), shade = shades(g, hands.shade.laugh)[0].order
    assert.ok(hers.length && left > 0)
    for (const { x, order } of hers) assert.ok(x < edge ? order < shade && order < last('deck') && order < left : order > last(`laugh ${p.right}`), `${p.draw} ${p.film}: a piece of her at ${x}`)
    const [, , wide, , from] = pieces[`${p.draw}_over`]; assert.equal(Math.max(...hers.map(o => o.end)), from + wide, 'nothing of her is lost'); assert.equal(Math.min(...hers.map(o => o.x)), from)
  } })
  assert.deepEqual([...seen].sort(), above); assert.ok(acts.has('strike') && acts.has('follow-through'), [...acts].join(' '))
})

test('a hand that comes from outside takes its shadow along', () => {
  const g = paper(), draw = on(g); let shown = null
  run({ ...kinds.saver, stand: never }, 1, { ...table, each: (p, s, v) => { if (v.phase === 'play') shown ??= p } })
  const [right, left] = [hands.sore[0].right[0][0], hands.sore[0].left[0][0]], place = shift => {
    g.list.length = 0; draw({ ...shown, right, left, shift, front: 'left', patches: [] })
    const hand = named(g, 'hands', hands.sprites).find(o => o.name === `${shown.name} ${left}`); return [hand, shades(g, hands.shade[shown.name])[0]].map(({ x, y }) => [x, y])
  }
  assert.deepEqual(place([-34, 20]), place([0, 0]).map(([x, y]) => [x - 34, y + 20]))
})

test('a line that stands on the screen stays where it is when another one comes', () => {
  const g = paper(), draw = on(g), words = new Set()
  for (const stand of [after(1), after(3), never]) for (let seed = 1; seed <= 12; seed++) {
    let was = {}
    run({ ...kinds.sharpSaver, stand }, seed, { ...table, enter: () => 1, toTheEnd: true, each: (p, s, v) => {
      if (v.phase !== 'over') return
      g.boxes.length = 0; draw(p)
      const texts = [...p.say.map(([text]) => text), ...p.lines].filter(Boolean), plates = g.boxes.filter(([, , , high]) => high === 22), now = Object.fromEntries(texts.map((text, i) => [text, plates[i][1]]))
      assert.equal(plates.length, texts.length, 'an empty plate')
      for (const text of texts) { words.add(text); if (text in was) assert.equal(now[text], was[text], `${text} moves`) }
      was = now
    } })
  }
  assert.ok(['SIXTY YEARS', 'SLOWER, DEAR.', 'BEST TODAY!', 'DON\'T TELL THE NEXT ONE.'].every(text => words.has(text)) && [...words].some(text => /^WE SAW/.test(text)), [...words].join(' '))
})

test('everything is drawn on whole pixels, or it smears', () => {
  const g = paper(), draw = on(g), taps = new Set()
  for (const kind of ['first', 'sharpSaver', 'sleeve']) for (let seed = 1; seed <= 12; seed++) run({ ...kinds[kind], stand: v => v.sister === seed % 4 }, seed, { ...table, each: (p, s, v) => {
    if (Math.round(v.t * 60) % 3) return
    for (const tap of p.tap ? [p.tap, { ...p.tap, keys: !p.tap.keys }] : [null]) {
      g.list.length = g.boxes.length = 0; draw({ ...p, tap }); if (tap) taps.add(tap.at + tap.keys)
      for (const what of [...g.list, ...g.boxes]) assert.ok(what.every(n => typeof n !== 'number' || Number.isInteger(n)), `${p.name} ${p.draw} ${JSON.stringify(tap)}: ${what.filter(n => typeof n === 'number')}`)
    }
  } })
  assert.equal(taps.size, 4, [...taps].join(' '))
})
