// What lies over what on the table: the stage draws on a sheet of paper that only writes down what it is given.
import test from 'node:test'
import assert from 'node:assert/strict'
import { after, kinds, never, player } from '../tools/bots.mjs'
import { packed, run } from '../tools/reader.mjs'
import { stage } from '../src/stage.js'
import { visit } from '../src/visit.js'
import { AT, TUNE } from '../src/rules.js'
import { legible, width } from '../src/letters.js'
import { opening, reel } from '../src/film.js'
import { BEAT } from '../src/sister.js'
import { readFileSync } from 'node:fs'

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

test('when she hits, and when the champion reaches, nothing of hers lies over our left hand or the deck, and her stick and her fist lie over our right hand', () => {
  const g = paper(), draw = on(g), scenes = {}
  for (let seed = 1; seed <= 40 && Object.keys(scenes).length < 4; seed++) run({ ...kinds.sharpSaver, stand: never }, seed, { ...table, each: (p, s, v) => { if (v.phase === 'play') scenes[p.name] ??= p } })
  assert.equal(Object.keys(scenes).length, 4)
  for (const [name, p] of Object.entries(scenes)) {
    const { book, sprites } = table.sheets[name], pieces = Object.fromEntries(Object.entries(sprites).filter(([n]) => n.endsWith('_over')))
    for (const { act, who, draw: her = book.contact } of table.films[`caught-${name}`].shots) if (who && ['sink', 'smear', 'strike', 'follow-through', 'edge'].includes(act)) assert.ok(book.under[her], `${name}: ${act} ${her}`)
    for (const [her, cut] of Object.entries(book.under)) for (const left of hands.deck) for (const right of [28, 33, ...hands.struck.map(([n]) => n)]) {
      const where = `${name} ${her} L${left} R${right}`; g.list.length = 0; draw({ ...p, draw: her, left, right })
      const ours = named(g, 'hands', hands.sprites), last = like => ours.findLast(o => o.name === like).order, first = Math.min(last('deck'), last(`${name} ${left}`))
      const dark = shades(g, hands.shade[name]).map(o => o.order), over = named(g, name, pieces), whole = sprites[`${her}_over`], [, , wide, , from] = whole ?? [0, 0, 0, 0, 0]
      for (const o of over) assert.ok(o.order < first || o.x >= cut, `${where}: a piece of her from ${o.x} to ${o.end}`)  // test_hands.py looks at the pixels to the right of the cut
      if (from + wide > hands.sprites[`${name} ${right}`][4]) assert.ok(over.some(o => o.order > last(`${name} ${right}`) && o.end === from + wide), `${where}: her stick is not on top`)
      if (whole) assert.ok(dark.length === 2 && Math.max(...dark) < over[0].order, `${where}: the shade of the table lies on her`)
      if (whole) assert.equal(Math.min(...over.map(o => o.x)), from, `${where}: something of her is lost`)
    }
    for (const reach of book.front) { g.list.length = 0; draw({ ...p, draw: reach, left: hands.deck[0], right: 28 }); if (sprites[`${reach}_over`]) assert.ok(named(g, name, pieces).at(-1).order > named(g, 'hands', hands.sprites).at(-1).order, `${name} ${reach}: she reaches over our hand`) }
  }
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
    run({ ...kinds.sharpSaver, stand }, seed, { ...table, enter: () => ({ guest: 17, place: 1 }), toTheEnd: true, each: (p, s, v) => {
      if (v.phase !== 'over') return
      g.boxes.length = 0; draw(p)
      const texts = [...p.say.map(([text]) => text), ...p.lines].filter(Boolean), plates = g.boxes.filter(([, , , high]) => high === 22), now = Object.fromEntries(texts.map((text, i) => [text, plates[i][1]]))
      assert.equal(plates.length, texts.length, 'an empty plate')
      for (const text of texts) { words.add(text); if (text in was) assert.equal(now[text], was[text], `${text} moves`) }
      was = now
    } })
  }
  assert.ok(['SIXTY YEARS', 'SLOWER, DEAR.', 'BEST TODAY!', 'GUEST 17 - BEST TODAY!', 'DON\'T TELL THE NEXT ONE.'].every(text => words.has(text)) && [...words].some(text => /^WE SAW/.test(text)), [...words].join(' '))
})

test('under the last words nothing of the picture looks out: they stand on the frame, or on the edge of the screen, and the longest of them stays inside the frame', () => {
  const g = paper(), draw = on(g), names = new Set(), seconds = new Set(), frame = 177, results = new Set()                                                                                      // the first row of cutins/3 at the bottom
  const plates = p => { g.boxes.length = 0; draw(p); return g.boxes.filter(([, , , high]) => high === 22) }
  for (const [kind, from, stand] of [['saver', 0, never], ['careful', 0, never], ['careful', 0, after(1)], ['reader', 0, after(1)], ['reader', 3, never]]) for (let seed = 1; seed <= 30; seed++) run({ ...kinds[kind], stand }, seed, { ...table, from, enter: () => ({ guest: 117, place: 114 }), toTheEnd: true, each: p => {
    if (p.lines.length && p.film !== 'end' && !results.has(p.lines.length)) { const [, y, , high] = plates(p).at(-1); assert.equal(y + high, 180, p.lines.join(' ')); results.add(p.lines.length) }
    if (p.film !== 'end' || !p.lines[1] || names.has(p.name) && seconds.has(p.lines[1])) return
    const [upper, lower] = plates(p); names.add(p.name); seconds.add(p.lines[1])
    assert.equal(lower[1] + lower[3], frame, `${p.name}: ${p.lines[1]}`); assert.ok(upper[1] + upper[3] >= lower[1])
    const [[x, , wide]] = plates({ ...p, lines: ['YOU CHEATED 12 TIMES.', 'WE SAW 12.'] }); assert.ok(x > 2 && x + wide < 318)
  } })
  assert.equal(names.size, 4); assert.deepEqual([...results], [3]); assert.ok(['ARE YOU ILL, DEAR?', 'WE SAW IT.', 'WE SAW 4.', 'THE NINE?', 'THE NINES?'].every(text => seconds.has(text)), [...seconds].join(' '))
})

test('the first sister has her tangerines on the table without a number, the others with one', () => {
  const g = paper(), draw = on(g), scenes = {}, written = []
  for (let seed = 1; seed <= 40 && Object.keys(scenes).length < 4; seed++) run({ ...kinds.sharpSaver, stand: never }, seed, { ...table, each: (p, s, v, guest) => { if (v.phase === 'play' && !guest.film) scenes[p.name] ??= p } })
  for (const [name, p] of Object.entries(scenes)) {
    g.list.length = 0; draw({ ...p, heap: 14, word: '', tap: null })
    written.push(g.list.filter(([image, x, y]) => image.g && image.width === width('14') + 4 && x > 270 && y > 105 && y < 120).length)
    assert.ok(named(g, 'things', table.sprites).some(({ name, x, y }) => name === table.fruit[0] && x > 260 && y < 133), name)
  }
  assert.deepEqual(Object.keys(scenes), TUNE.sisters.name); assert.deepEqual(written, [0, 1, 1, 1])
})

test('both lines of a plate stand inside it, apart from each other, also with three digits', () => {
  const [w, h] = TUNE.size.button.map(n => n / 2), g = paper(), draw = on(g); let p = null, plates = 0
  run({ ...kinds.sharpSaver, stand: after(1) }, 1, { ...table, each: scene => { if (scene.choice) p ??= scene } })
  for (const pile of [10, 160]) for (const [button, title, under, nth] of /** @type {['stay' | 'up', string, string, number][]} */ ([['stay', 'STAY', `${pile * 2} OR 0`, 0], ['up', 'GO HOME', `KEEP ${pile}`, 2]])) {
    g.list.length = g.boxes.length = 0; draw({ ...p, pile, choice: AT[button] }); const x = AT[button].x / 4, y = AT[button].y / 4
    assert.ok(g.boxes.some(box => `${box}` === `${[x - w / 2, y - h / 2, w, h]}`)); plates++
    const [first, second] = g.list.filter(([image]) => image.g).slice(-5).slice(nth, nth + 2)  // the last things written are the four lines and the seconds
    assert.deepEqual([first, second].map(([image]) => image.width), [title, under].map(text => width(text) + 4))
    assert.ok(first[2] > y - h / 2 && first[2] + 19 <= second[2] && second[2] + 19 <= y + h / 2, `${title}: rows ${first[2]} and ${second[2]} in ${y - h / 2} to ${y + h / 2}`)
    for (const [image, left] of [first, second]) assert.ok(left > x - w / 2 && left + image.width < x + w / 2, `${title} ${under}`)
  }
  assert.equal(plates, 4)
})

test('every card has its number on it, the nine under our finger too, and at the end the screen says which beats which', () => {
  const g = paper(), draw = on(g), seen = new Set(), numbers = () => g.list.filter(([image]) => image.g).map(([image]) => image.width)
  for (let seed = 1; seed <= 40 && seen.size < 3; seed++) run({ ...kinds.reader, stand: never }, seed, { ...table, each: (p, i, v, guest) => {
    if (guest.film || !['play', 'show'].includes(v.phase)) return
    g.list.length = 0; draw(p); const digits = numbers().filter(w => w === width('9') + 4).length, cards = 1 + !!p.hers + !!p.out
    assert.ok(digits >= cards, `${v.phase}: ${digits} numbers on ${cards} cards`); if (p.out) seen.add('nine')
    assert.equal(named(g, 'things', table.sprites).filter(({ name }) => name === 'back').length, p.hers ? 0 : 1, 'she has a card from the start, face down until it is shown')
    const line = p.say[0]?.[0] ?? ''; if (v.phase !== 'show' || !line) return
    assert.equal(line, `${Math.max(v.mine, v.hers)} BEATS ${Math.min(v.mine, v.hers)}`); assert.equal(p.say[0][3], v.mine > v.hers); assert.equal(p.own, v.mine); seen.add(v.result)
  } })
  assert.deepEqual([...seen].sort(), ['lose', 'nine', 'win'])
})

test('at the question the seconds run down to one in sight, below the button that is pressed if nobody does', () => {
  const g = paper(), draw = on(g), told = [], guest = visit(1, table), play = player(kinds.sharpSaver, 1)
  for (let n = 0; n < 9000 && guest.run.phase !== 'over'; n++) {
    guest.step(guest.seen.phase === 'choice' ? { x: 640, y: 620, down: false } : play(guest.run)); const { scene } = guest; if (!scene.choice) continue
    if (told.at(-1) !== scene.leaves) told.push(scene.leaves)
    g.list.length = 0; draw(scene); const [image, x, y] = g.list.filter(([one]) => one.g).at(-1)
    assert.equal(image.width, width(`IN ${scene.leaves}`) + 4); assert.ok(Math.abs(x + image.width / 2 - AT.stay.x / 4) <= 1 && y > (AT.stay.y + TUNE.size.button[1]) / 4, `${x} ${y}`)
  }
  assert.equal(guest.run.summary().met > 1, true); assert.deepEqual(told.slice(0, TUNE.choice), Array.from({ length: TUNE.choice }, (_, i) => TUNE.choice - i))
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
  assert.equal(taps.size, 6, [...taps].join(' '))
})

test('what one has to know is said: why to pull, what a tangerine is good for, that the hand will not wait, and to pull while she cannot look. Nothing of it lies over her eyes', () => {
  const g = paper(), draw = on(g), said = new Set()
  for (const kind of ['novice', 'sharp', 'careful']) for (let seed = 1; seed <= 25; seed++) {
    let used = false
    run({ ...kinds[kind], stand: never }, seed, { ...table, each: (p, s, v, guest) => {
      if (guest.events.some(e => e.e === 'flick')) used = true
      if (v.phase !== 'play' || guest.film) return
      const text = p.say.map(([line]) => line).join(' '); if (text) said.add(text.replace(/\d/g, 'N')); if (p.word) said.add(p.word)
      if (/^CARDS UP/.test(text)) { assert.notEqual(p.tap?.at, 'flick', 'nobody is sent to the tangerines when it is too late for them'); assert.ok(!v.waits, 'no clock runs, and none is counted'); assert.notEqual(p.word, 'SHE CHEATS!', 'the two plates touch') }
      if (/^TAP/.test(text)) { assert.ok(!used && v.sister === 1 && !v.got, 'told again'); assert.equal(p.say.at(-1)[0], `COSTS ${v.price}.`); for (const [line, x] of p.say) assert.ok(x === 61 && x + width(line) / 2 + 6 <= 124, `${line}: beside her, and her eyes begin at 137`) }
      if (/^\d BEATS/.test(text)) assert.ok(v.hers > v.mine && text.startsWith(`${v.hers} BEATS YOUR ${v.mine}.`))
      if (p.word === 'PULL NOW!') assert.ok(v.ashamed && !v.got)
    } })
  }
  for (const text of ['N BEATS YOUR N. SWAP IT FOR THE N!', 'TAP FRUIT! SHE LOOKS AWAY. COSTS N.', 'CARDS UP IN N', 'PULL NOW!', 'SHE CHEATS!']) assert.ok(said.has(text), `${text} is never said: ${[...said].join(' | ')}`)
  const payer = visit(5, { ...table, from: 1 }), still = { x: 900, y: 700, down: false }; while (payer.seen.phase !== 'play' || payer.film) payer.step(still); payer.run.pile = 30; payer.step(still)
  for (const n of [5, 8]) { // the second one costs more, and every time the picture says how much, for as long as one needs to read it
    const { pile, price } = payer.seen; assert.equal(price, n); payer.step({ ...still, flick: true }); draw(payer.scene); assert.deepEqual([payer.scene.say.at(-1)[0], payer.seen.pile], [`-${n}`, pile - n])
    let stands = 0; while (payer.scene.say.at(-1)?.[0] === `-${n}`) { payer.step(still); stands++ } assert.ok(stands / 60 > 1 && stands / 60 < 1.3, `${stands / 60} s`); while (payer.seen.flick) payer.step(still)
  }
  const guest = visit(5, table); guest.step({ x: 900, y: 700, down: false }); while (guest.film) guest.step({ x: 900, y: 700, down: false })
  guest.step({ x: 900, y: 700, down: false, flick: true }); draw(guest.scene); assert.equal(guest.scene.say[0][0], 'WIN SOME TANGERINES FIRST.', 'the key does nothing yet, and says so')
  const late = visit(5, { ...table, from: 1 }), idle = { x: 900, y: 700, down: false }; for (let n = 0; n < 60 * 60 && !(late.seen.phase === 'play' && !late.film && late.seen.reach > 0); n++) late.step(idle)
  const { pile } = late.seen; late.step({ ...idle, flick: true }); draw(late.scene); assert.deepEqual([late.scene.say[0][0], late.seen.pile], ['TOO LATE TO FLICK.', pile], 'and it costs nothing')
})

test('every character that we write has a letter, or a word would lose it without a sound', () => {
  const texts = new Set(Object.values(table.films).flatMap(film => film.shots.flatMap(shot => (shot.say ?? []).map(([text]) => text))))
  for (const file of ['picture', 'film', 'visit', 'stage', 'staff', 'today']) {
    const code = readFileSync(new URL(`../src/${file}.js`, import.meta.url), 'utf8').replace(/(^|\s)\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
    for (const [, quoted, built] of code.matchAll(/'((?:[^'\\\n]|\\.)*)'|`([^`]*)`/g)) for (const part of (quoted ?? built).replaceAll('\\\'', '\'').split(/\$\{[^}]*}/)) if (/[A-Z]{2}|\d [A-Z]/.test(part) && !/[a-z]/.test(part)) texts.add(part)
  }
  for (const text of ['PULL', 'HIGH CARD', 'YOUR OWN HAND.', 'LET GO!', 'DON\'T MOVE', 'ARE YOU ILL, DEAR?', 'GO HOME', 'HER MOUTH', 'STOPS?', 'AT YOU.', 'SOUND', 'NOBODY YET.', 'TODAY AT ', 'SLOWER, DEAR.']) assert.ok(texts.has(text), `${text} was not found, so this test looks in the wrong place: ${[...texts].join(' | ')}`)
  for (const text of texts) for (const c of text) assert.ok(c === ' ' || legible(c) === c, `${text}: no letter for ${c}`)
  assert.equal(legible('Café Zürich & Jazz-Quiz 9 '), 'CAFE ZURICH JAZZ-QUIZ 9')
})

test('in the dark the cord swings from the middle, after two seconds a small hand shows what to do, and with less motion both stand still', () => {
  const g = paper(), picture = { image: 'opening', frames: [0, 1, 2, 3, 4, 5, 6], cues: { title: 4 }, again: 9 }, look = film => { g.list.length = g.boxes.length = 0; film.draw(g); return { strips: g.list.slice(1).map(([, , , , , x]) => x), hand: g.boxes.length ? Math.min(...g.boxes.map(([, y]) => y)) : null } }
  for (const calm of [false, true]) {
    const film = opening(/** @type {any} */ (picture), { dark: true, calm }), swings = new Set(), tops = new Set()
    assert.deepEqual(look(film), { strips: [], hand: null }, 'the page shows this picture by itself before the game is there')
    for (let n = 1; n < 60 * 6; n++) { film.step(); const { strips, hand } = look(film); swings.add(strips.at(-1) ?? 0); if (n < 120) assert.equal(hand, null); else tops.add(hand) }
    assert.deepEqual([...swings].sort((a, b) => a - b), calm ? [0] : [-2, -1, 0, 1, 2]); assert.deepEqual([...tops].sort(), calm ? [46] : [46, 49])
    film.pull(); assert.deepEqual(look(film), { strips: [], hand: null })
    // Then the drawings up to the title, or at once the title. It lands one time only: on every later round the one that lies there already comes instead
    const seen = []; for (let n = 0; n < 12 * BEAT; n++) { film.draw(g); const now = g.list.at(-1)[1] / 320; if (now !== seen.at(-1)) seen.push(now); film.step() }
    assert.deepEqual(seen, [...(calm ? [] : [1, 2, 3]), 4, 5, 6, 9, 6, 9, 6, ...(calm ? [9, 6] : [])])
  }
})

test('with less motion a film is as long as before, says the same words and shows the hit, and no other drawing is gone after a twelfth', () => {
  const words = shots => [...new Set(shots.flatMap(shot => (shot.say ?? []).map(([text]) => text)))], long = shots => shots.reduce((sum, shot) => sum + shot.hold, 0)
  for (const [name, film] of Object.entries(table.films)) {
    const calm = reel(film, true).shots, hit = shots => { const i = shots.findIndex(shot => shot.act === 'strike'); return i < 0 ? null : [long(shots.slice(0, i)), shots[i]] }
    assert.equal(long(calm), long(film.shots), name); assert.deepEqual(words(calm), words(film.shots), name); assert.deepEqual(hit(calm), hit(film.shots), name)
    calm.forEach((shot, i) => { if (i && shot.hold === 1 && shot.act !== 'strike') assert.deepEqual({ ...shot, hold: 0 }, { ...calm[i - 1], hold: 0 }, `${name} ${i}`) })
  }
})
