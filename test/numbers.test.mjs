// What the numbers in TUNE are for. All of it seen through the picture, films included. These may fail after a change of TUNE, and then the change was a bad one.
// They play thousands of runs, so they have a file of their own that runs beside the others.
import test from 'node:test'
import assert from 'node:assert/strict'
import { kinds, never } from '../tools/bots.mjs'
import { packed, run } from '../tools/reader.mjs'

const table = await packed()

test('one in four meets the queen, and she is the one who is hard: who reads her beats all four in 18 to 26 of 100, a little less without flicking and a little more with it. Flicking at random does harm, and nine runs in ten are over after 100 seconds', () => {
  const many = (kind, more = {}, length = 300) => Array.from({ length }, (_, i) => run({ ...kinds[kind], ...more }, i + 1, table)), mean = (l, f) => l.reduce((sum, r) => sum + f(r), 0) / l.length
  const good = many('saver', { stand: never }, 1200), beats = n => good.filter(r => r.beat > n).length / good.filter(r => r.beat >= n).length, [champion, queen] = [beats(2), beats(3)]
  const [first, second] = ['first', 'novice'].map(kind => many(kind, { stand: never })), met = runs => mean(runs, r => +(r.beat > 2)), all = mean(good, r => +(r.end === 'all'))
  assert.ok(met(first) >= 0.2 && met(second) >= 0.25, `meets the queen: in the first run ${met(first)}, in the second ${met(second)}`); assert.ok(mean(first, r => +(r.beat > 0)) >= 0.8)
  // It was 17 to 21 while nobody could profit from finding the queen out. Now a good eye wins hands from her, and she is still the hard one. It was two or three less until the champion gave as much time as the queen to who finds her out: the first person at the table had found her out and still lost the hand
  const honest = many('reader', { stand: never }, 1200), plain = mean(honest, r => +(r.end === 'all')), middle = (all + plain) / 2
  assert.ok(queen < champion / 2, `beats the champion ${champion}, the queen ${queen}`); assert.ok(middle >= 0.18 && middle <= 0.26 && plain >= 0.15 && all <= 0.29, `beats all four: ${plain} and ${all}`)
  const seconds = good.map(r => r.seconds).sort((a, b) => a - b); assert.ok(mean(good, r => r.seconds) > 45 && seconds[good.length * 0.9] < 100, `${seconds[good.length * 0.9]} seconds`)
  const wild = many('spammer', { stand: never }, 900), spam = mean(wild, r => +(r.end === 'all')); assert.ok(spam < plain, `who flicks at random beats all four: ${spam}, who never flicks ${plain}`)
  // In tangerines too the flick brings little now: a good fifth more over 28,800 runs, where it was two thirds. So few runs as here can only tell that it brings something
  const [saver, reader, spammer] = [good, honest, wild].map(runs => mean(runs, r => r.score))
  assert.ok(spammer < reader / 2 && saver > reader, [saver, reader, spammer].map(n => n.toFixed(1)).join(' '))
})

test('looking what her hand holds beats pointing at every movement of it, by half at least: on the whole road, with the champion and with the queen', () => {
  const share = (kind, from, won) => Array.from({ length: 300 }, (_, i) => run({ ...kinds[kind], stand: never }, i + 1, { ...table, from })).filter(won).length / 300
  // With the champion only a sitting without a lost hand counts: every second first movement is a real one, and with two hands to lose luck alone beats her in seventy of a hundred
  for (const [what, looks, points, from, won] of /** @type {[string, string, string, number, function(any): boolean][]} */ ([
    ['the whole road, ordinary eyes', 'saver', 'sleeve', 0, r => r.end === 'all'], ['the whole road, sharp eyes', 'sharp', 'blind', 0, r => r.end === 'all'],
    ['the champion', 'sharp', 'blind', 2, r => r.beat > 2 && r.road[2].clean], ['the queen', 'sharp', 'blind', 3, r => r.beat > 3],
  ])) { const [good, bad] = [looks, points].map(kind => share(kind, from, won)); assert.ok(good > 0.1 && bad < good * 2 / 3, `${what}: ${good} against ${bad}`) }
})

test('a finger that comes before the champion has shown anything of her second movement gains nothing: it does worse than one that never points', () => {
  const [hasty, never_] = [kinds.hasty, { ...kinds.sharp, point: '' }].map(kind => Array.from({ length: 400 }, (_, i) => run({ ...kind, stand: never }, i + 1, { ...table, from: 2 })).filter(r => r.beat > 2).length / 400)
  assert.ok(hasty < never_ - 0.1, `${hasty} against ${never_}`)
})
