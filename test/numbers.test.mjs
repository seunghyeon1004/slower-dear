// What the numbers in TUNE are for. All of it seen through the picture, films included. These may fail after a change of TUNE, and then the change was a bad one.
// They play thousands of runs, so they have a file of their own that runs beside the others.
import test from 'node:test'
import assert from 'node:assert/strict'
import { kinds, never } from '../tools/bots.mjs'
import { packed, run } from '../tools/reader.mjs'

const table = await packed()

test('one in four meets the queen, and she is the one who is hard: who reads her beats all four in 17 to 21 of 100, a little less without flicking and a little more with it. Flicking at random makes you worse than not flicking at all, and nine runs in ten are over after 100 seconds', () => {
  const many = (kind, more = {}, length = 300) => Array.from({ length }, (_, i) => run({ ...kinds[kind], ...more }, i + 1, table)), mean = (l, f) => l.reduce((sum, r) => sum + f(r), 0) / l.length
  const good = many('saver', { stand: never }, 1200), beats = n => good.filter(r => r.beat > n).length / good.filter(r => r.beat >= n).length, [champion, queen] = [beats(2), beats(3)]
  const [first, second] = ['first', 'novice'].map(kind => many(kind, { stand: never })), met = runs => mean(runs, r => +(r.beat > 2)), all = mean(good, r => +(r.end === 'all'))
  assert.ok(met(first) >= 0.2 && met(second) >= 0.25, `meets the queen: in the first run ${met(first)}, in the second ${met(second)}`); assert.ok(mean(first, r => +(r.beat > 0)) >= 0.8)
  const honest = many('reader', { stand: never }, 1200), plain = mean(honest, r => +(r.end === 'all')), middle = (all + plain) / 2
  assert.ok(queen < champion / 2, `beats the champion ${champion}, the queen ${queen}`); assert.ok(middle >= 0.17 && middle <= 0.21 && plain >= 0.14 && all <= 0.24, `beats all four: ${plain} and ${all}`)
  const seconds = good.map(r => r.seconds).sort((a, b) => a - b); assert.ok(mean(good, r => r.seconds) > 45 && seconds[good.length * 0.9] < 100, `${seconds[good.length * 0.9]} seconds`)
  const wild = many('spammer', { stand: never }, 900), spam = mean(wild, r => +(r.end === 'all')); assert.ok(spam < plain * 0.8, `who flicks at random beats all four: ${spam}, who never flicks ${plain}`)
  const [saver, reader, spammer] = [good, honest, wild].map(runs => mean(runs.slice(0, 600), r => r.score))
  assert.ok(spammer < reader / 2 && saver > reader * 1.1, [saver, reader, spammer].map(n => n.toFixed(1)).join(' '))
})

test('looking what her hand holds beats pointing at every movement of it, by half at least', () => {
  const road = kind => Array.from({ length: 300 }, (_, i) => run({ ...kinds[kind], stand: never }, i + 1, table)).filter(r => r.end === 'all').length / 300
  const [reads, presses, sharp, sharpPresses] = ['saver', 'sleeve', 'sharpSaver', 'sharpSleeve'].map(road)
  assert.ok(presses < reads * 2 / 3 && sharpPresses < sharp * 2 / 3, `ordinary eyes ${reads} against ${presses}, sharp ones ${sharp} against ${sharpPresses}`)
})
