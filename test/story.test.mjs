// What is told in the dark between two sisters: the order and the holds of the pictures, and whose shoes stand there.
import test from 'node:test'
import assert from 'node:assert/strict'
import { TUNE } from '../src/rules.js'
import { director } from '../src/film.js'
import { packed } from '../tools/reader.mjs'

const NAMES = TUNE.sisters.name, { films } = await packed(), told = name => films[name].shots.map(shot => [shot.over.map(([piece]) => piece.replace('story/', '')), shot.hold])
const after = who => Object.keys(films).filter(name => name.startsWith(`after-${who}`)), long = name => films[name].shots.reduce((sum, shot) => sum + shot.hold, 0)

// Our sneakers in each picture that shows them
const SHOES = [[/^shoes\/(A|\dA|shoes_A)$/, 'kicked off'], [/^toe\/B1$/, 'her toe lifts one'], [/^toe\/B2$/, 'it stands'], [/^door\/(1|shoes)$/, 'neat'], [/^shoes\/S1$/, 'worn'], [/^shoes\/S2$/, 'mended']]
const shoes = pieces => pieces.flatMap(piece => SHOES.filter(([like]) => like.test(piece)).map(([, state]) => state))

test('our sneakers never change by themselves: they lie there until her toe has set them straight, and after each sister they are older', () => {
  const road = name => told(name).map(([pieces]) => shoes(pieces)).filter(l => l.length).map(l => { assert.equal(l.length, 1, `${name}: ${l}`); return l[0] }).filter((state, i, all) => state !== all[i - 1])
  for (const [who, way] of [['tiny', ['kicked off', 'her toe lifts one', 'it stands', 'neat']], ['laugh', ['worn']], ['champion', ['mended']]]) { assert.ok(after(who).length); for (const name of after(who)) assert.deepEqual(road(name), way, name) }
})

test('the three pauses, picture by picture', () => {
  const head = (name, n) => told(name).slice(0, n).map(([pieces, hold]) => [pieces.filter(p => !/shut|wide|inside|room|table|cup|contact/.test(p)).join(' '), hold])
  for (const name of after('tiny')) {
    assert.deepEqual(head(name, 13), [['shoes/A', 6], ['door/step-2a shoes/shoes_A', 2], ['door/step-3a shoes/shoes_A', 2], ['door/step-2 shoes/shoes_A', 2], ['door/step-3 shoes/shoes_A', 2], ['door/step-4 shoes/shoes_A', 6], ['door/step-5 shoes/shoes_A', 8],
      ['toe/B1', 3], ['toe/B2', 5], ['door/step-6 door/shoes', 3], ['door/step-7 door/shoes', 2], ['door/step-6b door/shoes', 3], ['door/step-7b door/shoes', 2]], name); assert.equal(long(name), 54, name)
  }
  assert.deepEqual(head('after-laugh', 19), [['shoes/S1', 8], ['photo/roll3', 5], ['photo/tilt photo/roll3', 3], ['photo/roll3', 1], ['photo/roll3', 2], ['photo/tilt photo/roll3', 2], ['photo/roll3', 1], ['photo/edge photo/roll2', 1], ['photo/edge photo/roll1', 1], ['photo/roll1', 1], ['photo/roll1', 1],
    ['', 8], ['photo/peel', 5], ['half/Ca', 2], ['half/Cb', 2], ['half/C1', 3], ['half/Cc', 2], ['half/Cd', 1], ['half/C2', 6]]); assert.equal(long('after-laugh'), 55)
  assert.deepEqual(head('after-champion', 10), [['shoes/S2', 10], ['photo/10', 3], ['shoes/D0', 1], ['shoes/D', 2],
    ['girl/px/E_faces', 16], ['pauses/E1', 1], ['pauses/E2', 1], ['pauses/E3', 1], ['girl/px/E_hands', 12], ['photo/black', 2]]); assert.equal(long('after-champion'), 49)
})

test('the pause is told whole, between the hand that pulls the cord and the next face', () => {
  for (let turn = 0; turn < 3; turn++) for (const [i, name] of NAMES.entries()) if (i) {
    const film = director(films, turn)([{ e: 'sister', index: i, name }], { sister: i, name })
    const tale = after(NAMES[i - 1])[turn % after(NAMES[i - 1]).length], mine = film.shots.filter(shot => shot.act === 'story')
    assert.deepEqual(mine.map(shot => [shot.over.map(([piece]) => piece.replace('story/', '')), shot.hold]), told(tale), `${tale} by turn ${turn}`)
  }
})
