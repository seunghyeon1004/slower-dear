// What goes on sounding, and when it stops. The sound plays on a machine that makes none and only remembers what was started.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DT, TUNE } from '../src/rules.js'
import { sound } from '../src/sound.js'
import { after, kinds, never } from '../tools/bots.mjs'
import { packed, run } from '../tools/reader.mjs'

const table = await packed(), kit = JSON.parse(readFileSync(new URL('../assets/sounds.json', import.meta.url), 'utf8')), close = kit.play.events.over['close-up'], /** @type {any} */ files = new Map(kit.files.map(name => [name, { name, duration: 9 }]))

/** @returns {any} */
function machine() {
  const sources = [], levels = [], knob = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} })
  const node = () => ({ gain: knob(), pan: knob(), playbackRate: knob(), threshold: knob(), knee: knob(), ratio: knob(), attack: knob(), release: knob(), connect(to) { this.into = to }, start(at, offset = 0) { this.from = at; this.offset = offset }, stop(at) { this.to = at } })
  return { sources, levels, createGain() { const level = node(); levels.push(level); return level }, createStereoPanner: node, createDynamicsCompressor: node, createBufferSource() { const source = node(); sources.push(source); return source } }
}

test('a visitor\'s next sounds are loaded first, and nothing is asked for that is not packed', () => {
  const place = name => kit.files.indexOf(name), later = kit.files.findIndex(name => /^(cut|story|laugh|champion|queen|end)_/.test(name)), asked = new Set(), first = new Set()
  assert.equal(kit.files[0], 'once'); assert.ok(place('loop') > 0 && place('loop') < later)
  for (const kind of ['saver', 'spammer', 'sleeve', 'first']) for (let seed = 1; seed <= 8; seed++) {
    let steps = 0, early = false; const ears = sound(machine(), kit, /** @type {any} */ ({ get: name => { asked.add(name); if (early) first.add(name); return files.get(name) }, has: name => files.has(name) }), () => steps * DT)
    run({ ...kinds[kind], stand: never }, seed, { ...table, toTheEnd: true, each: (p, s, v, guest) => { steps++; early = v.name === 'tiny' && v.phase === 'play' && !guest.film; ears.step(v, p, guest.events, guest.film) } })
  }
  assert.deepEqual([...asked].filter(name => place(name) < 0), []); assert.ok(first.size > 15)
  assert.deepEqual([...first].filter(name => place(name) > later), [])
})

test('the music of the opening joins the film where it is, whichever of its two files is late', () => {
  const once = { name: 'once', duration: 14 }, again = { name: 'loop', duration: 24 }, start = s => [s.buffer.name, +s.from.toFixed(3), +s.offset.toFixed(3), !!s.loop]
  for (const [came, heard] of [
    [[[0, once], [0, again]], [['once', 100, 3, false], ['loop', 111, 0, true]]],                                                          // both are there: from the third second on, and the loop to the sample after it
    [[[2, once], [5, again]], [['once', 102, 5, false], ['loop', 111, 0, true]]],
    [[[2, again], [4, once]], [['once', 104, 7, false], ['loop', 111, 0, true]]],
    [[[20, once], [21, again]], [['loop', 121, 10, true]]],                                                                                // the title has been standing for a while
  ]) {
    let now = 100; const ctx = machine(), here = new Map(), ears = sound(ctx, kit, /** @type {any} */ (here), () => now)
    const bring = after => { for (const [at, file] of came) if (at === after) { now = 100 + at; here.set(file.name, file); if (at) ears.more() } }
    bring(0); ears.opening(3); for (let after = 1; after < 30; after++) bring(after)
    assert.deepEqual(ctx.sources.map(start), heard)
  }
})

test('the room does not step back when something else sounds, and the music does', () => {
  const ways = {}
  for (let seed = 1; seed <= 3; seed++) {
    const ctx = machine(); let steps = 0; const ears = sound(ctx, kit, files, () => steps * DT), [, soft, loud] = ctx.levels
    run({ ...kinds.saver, stand: never }, seed, { ...table, toTheEnd: true, each: (p, s, v, guest) => { steps++; ears.step(v, p, guest.events, guest.film) } })
    for (const s of ctx.sources) if (s.loop) (ways[s.buffer.name] ??= new Set()).add(s.into.into === soft ? 'soft' : s.into.into === loud ? 'loud' : '?')
  }
  assert.deepEqual(['room_steam_loop', 'pot_loop', 'organ_loop'].map(name => [...ways[name]]), [['loud'], ['loud'], ['soft']])
})

test('one hears her put down as many as she gives, one, two or three, and nothing where the tune plays', () => {
  const heard = {}, first = kit.play.events.over.gift.play
  for (let seed = 1; seed <= 30; seed++) for (const kind of ['first', 'honest', 'sharpSaver']) {
    const ctx = machine(), gifts = []; let steps = 0, given = -1; const ears = sound(ctx, kit, files, () => steps * DT)
    const r = run({ ...kinds[kind], stand: never }, seed, { ...table, toTheEnd: true, each: (p, s, v, guest) => {
      steps++; const before = ctx.sources.length; ears.step(v, p, guest.events, guest.film)
      if (p.gift && given < 0) given = steps * DT
      if (v.phase === 'over' && !guest.film) gifts.push(...ctx.sources.slice(before).filter(s => s.buffer.name === first[0].play).map(s => +(s.from - given).toFixed(3)))
    } })
    const n = r.met === 4 ? 0 : Math.max(1, r.cheats)
    assert.deepEqual(gifts, first.slice(0, n).map(entry => entry.after), `${kind} ${seed}: ${n}`); heard[Math.min(n, 4)] = true
  }
  assert.deepEqual(Object.keys(heard), ['0', '1', '2', '3', '4'])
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

test('her hand is heard when her head is turned away, so as long before you see into her sleeve or her lap in every movement, a trick or a scratch, and never later than that', () => {
  for (const from of [2, 3]) { const { cheat, toAway, off } = table.books[TUNE.sisters.name[from]], beats = line => line.reduce((sum, [, n]) => sum + n, 0), met = [new Set(), new Set()]
    for (const kind of ['saver', 'opener', 'panicker', 'sharp', 'statue']) for (let seed = 1; seed <= 250; seed++) { let steps = 0, act = null, heard = 0
      const ctx = machine(), ears = sound(ctx, kit, files, () => steps * DT)
      run({ ...kinds[kind], point: '', stand: never }, seed, { ...table, from, each: (p, s, v, guest) => {
        steps++; ears.step(v, p, guest.events, guest.film)
        if (v.sister === from && guest.events.some(e => e.e === 'act')) { act = s.act; const hand = ctx.sources.filter(source => /_hand_/.test(source.buffer.name)).at(-1); heard = hand.from; assert.match(hand.buffer.name, act.real ? /_hand_[12]$/ : /_hand_0$/) }
        if (act && act === s.act && cheat.rub.some(([name]) => p.draw.replace('_clean', '') === name)) {
          assert.ok(Math.abs((steps * DT - heard) * 12 - beats(cheat.in)) < 0.01, `${v.name} ${kind} ${seed}: heard ${((steps * DT - heard) * 12).toFixed(2)} twelfths before it is seen`)
          met[+act.real].add(Math.round(act.opens * 12) - beats(cheat.in)); act = null
        }
      } }) }
    for (const ways of met) assert.deepEqual([...ways].sort((a, b) => a - b), [...new Set([0, beats(toAway), ...off.map(beats)])].sort((a, b) => a - b))   // from every look in which a movement can begin
  }
})

test('while she shows her mouth one hears it chew, and it is quiet when the mouth is still', () => {
  const name = kit.play.events.chew['in a stare'].play[0].play.replace(/.*\//, '').replace('{who}', 'tiny'), ctx = machine(); let steps = 0, open = 0, shut = 0, from = 0, to = 0
  const ears = sound(ctx, kit, files, () => steps * DT), on = () => ctx.sources.some(s => s.loop && s.buffer.name === name && !(s.to < steps * DT + 0.1)), steam = new Set()
  run({ ...kinds.reader, stand: never }, 5, { ...table, each: (p, s, v, guest) => {
    steps++; ears.step(v, p, guest.events, guest.film); if (p.film !== 'advice' || v.hand !== 1) return
    from ||= ctx.sources.length; to = ctx.sources.length
    ctx.sources.filter(s => s.buffer.name === 'room_steam_loop' && s.to === undefined).forEach(s => steam.add(s))
    const beat = Math.floor(guest.film.seconds * 12 + 0.01), chews = beat >= 26 && beat < 40
    assert.equal(on(), chews, `drawing ${beat}, ${p.draw}`); if (chews) open++; else shut++
  } })
  assert.equal(open, 14 * 5); assert.ok(shut > 40 * 5); assert.equal(steam.size, 1)
  assert.ok(from > 0 && ctx.sources.slice(from, to).every(s => s.buffer.name === name), 'nothing else is to be heard: nobody holds a card yet')
})

test('when the queen says that she cannot look at you one hears her turn away, once, and nothing else but the steam', () => {
  const [{ play }] = kit.play.events.her.shame.play, name = play.replace(/.*\//, '').replace('{who}', 'queen'); let films = 0
  for (let seed = 1; seed <= 25; seed++) {
    const ctx = machine(); let steps = 0, words = 0, free = 0, turns = 0, from = 0
    const ears = sound(ctx, kit, files, () => steps * DT), on = () => ctx.sources.filter(s => s.from <= steps * DT && !(s.to < steps * DT + 0.1)).map(s => s.buffer.name)
    run({ ...kinds.sharp, stand: never }, seed, { ...table, from: 3, each: (p, s, v, guest) => {
      if (v.phase !== 'play') free = words = 0
      steps++; if (p.film === 'words' && !words) from = ctx.sources.length
      ears.step(v, p, guest.events, guest.film)
      if (p.film === 'words') { if (!words++) { films++; turns = 0 } assert.deepEqual(on().sort(), [name, 'room_steam_loop'].sort(), `seed ${seed}, ${words} steps`) }
      else if (words && v.ashamed && free++ < 60) turns = ctx.sources.slice(from).filter(s => s.buffer.name === name).length
      if (free === 60) assert.equal(turns, 1)
    } })
  }
  assert.ok(films > 5, `${films}`)
})
