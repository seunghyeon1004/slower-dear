// What lies over what on the table: the stage draws on a sheet of paper that only writes down what it is given.
import test from 'node:test'
import assert from 'node:assert/strict'
import { kinds, never } from '../tools/bots.mjs'
import { packed, run } from '../tools/reader.mjs'
import { stage } from '../src/stage.js'

const table = await packed(), /** @type {any} */ hands = table.hands
/** @returns {any} */
const paper = (list = []) => new Proxy({ list }, { get: (own, key) => key === 'drawImage' ? (...what) => list.push(what) : own[key] ?? (() => {}), set: (own, key, value) => { own[key] = value; return true } })
Object.assign(globalThis, { document: { createElement: () => { const g = paper(); return { getContext: () => g, g } } } })

test('the shadow of our hands lies under every card, in the colour of the table it falls on', () => {
  const g = paper(), sisters = Object.fromEntries(Object.entries(table.sheets).map(([name, sheet]) => [name, { name, image: name, ...sheet }])), seen = new Set()
  const { draw } = stage(g, /** @type {any} */ ({ things: { ...table, name: 'things', image: 'things' }, hands: { ...hands, image: 'hands' }, films: { name: 'films', image: 'films', sprites: table.pieces }, sisters }))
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
