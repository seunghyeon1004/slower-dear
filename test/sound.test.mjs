// What goes on sounding, and when it stops. The sound plays on a machine that makes none and only remembers what was started.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DT } from '../src/rules.js'
import { sound } from '../src/sound.js'
import { after, kinds, never } from '../tools/bots.mjs'
import { packed, run } from '../tools/reader.mjs'

const table = await packed(), kit = JSON.parse(readFileSync(new URL('../assets/sounds.json', import.meta.url), 'utf8')), close = kit.play.events.over['close-up'], /** @type {any} */ files = new Map(kit.files.map(name => [name, { name, duration: 9 }]))

/** @returns {any} */
function machine() {
  const sources = [], levels = [], knob = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} })
  const node = () => ({ gain: knob(), pan: knob(), playbackRate: knob(), threshold: knob(), knee: knob(), ratio: knob(), attack: knob(), release: knob(), connect(to) { this.into = to }, start(at) { this.from = at }, stop(at) { this.to = at } })
  return { sources, levels, createGain() { const level = node(); levels.push(level); return level }, createStereoPanner: node, createDynamicsCompressor: node, createBufferSource() { const source = node(); sources.push(source); return source } }
}

test('the room does not step back when something else sounds, and the music does', () => {
  const ways = {}
  for (let seed = 1; seed <= 3; seed++) {
    const ctx = machine(); let steps = 0; const ears = sound(ctx, kit, files, () => steps * DT), [, soft, loud] = ctx.levels
    run({ ...kinds.saver, stand: never }, seed, { ...table, toTheEnd: true, each: (p, s, v, guest) => { steps++; ears.step(v, p, guest.events, guest.film) } })
    for (const s of ctx.sources) if (s.loop) (ways[s.buffer.name] ??= new Set()).add(s.into.into === soft ? 'soft' : s.into.into === loud ? 'loud' : '?')
  }
  assert.deepEqual(['room_steam_loop', 'pot_loop', 'organ_loop'].map(name => [...ways[name]]), [['loud'], ['loud'], ['soft']])
})

test('one hears the room while she tells you what she saw, from the cut to her face to the film, and it is not begun again under the question', () => {
  const seen = new Set()
  for (let seed = 1; seed <= 12; seed++) for (const kind of ['saver', 'honest']) for (const from of [0, 3]) for (const stand of [after(1), never]) {
    const ctx = machine(); let steps = 0, was = null
    const ears = sound(ctx, kit, files, () => steps * DT), on = () => ctx.sources.filter(s => s.loop && !(s.to < steps * DT + 0.1)).map(s => s.buffer.name).sort(), rooms = new Set()
    const r = run({ ...kinds[kind], stand }, seed, { ...table, from, toTheEnd: true, each: (p, s, v, guest) => {
      steps++; ears.step(v, p, guest.events, guest.film); const film = guest.film, where = `${kind} ${seed} from ${from} at ${(steps * DT).toFixed(2)}`
      if (p.film === 'end' && !film) { assert.deepEqual(on(), ['pot_loop', 'room_steam_loop'], where); ctx.sources.filter(s => s.loop && s.to === undefined).forEach(s => rooms.add(s)) }
      else if (film?.final && !was?.final) assert.deepEqual(on(), ['pot', 'steam'].filter(id => film.beds[id]?.some(([a]) => a === 0)).map(id => ({ pot: 'pot_loop', steam: 'room_steam_loop' })[id]), where)
      else if (v.phase === 'over' && !film && p.lines.length === 0) assert.deepEqual(on(), ['room_steam_loop'], where)           // before the cut to her face
      was = film
    } })
    assert.equal(rooms.size, close.beds.length); seen.add(`${r.met < 4 ? 'early' : r.end} ${Math.min(1, r.cheats)}`)
  }
  for (const way of ['early 0', 'early 1', 'out 0', 'out 1', 'all 1']) assert.ok(seen.has(way), [...seen].join(', '))
})
