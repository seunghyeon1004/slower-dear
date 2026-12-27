// Plays what the sound director wrote in play.json: the files, their loudness, place and delay come from there, this file only knows the moments.
// It runs on the steps of the rules, with the clock it is given: the page's own, or a silent one that renders a film.
import { DT, TUNE } from './rules.js'

const db = v => 10 ** (v / 20), FADE = 0.018, OFFBEAT = /near|strike|loop|tune|chew$/

/**
 * @param {BaseAudioContext} ctx
 * @param {any} kit                       assets/sounds.json
 * @param {Map<string, AudioBuffer>} files
 * @param {function(): number} [clock]
 */
export function sound(ctx, kit, files, clock = () => ctx.currentTime) {
  const { loops, drawings, values, events: on } = kit.play, { strike: lostHand } = on, said = new Set(), takes = new Map()
  const master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), soft = ctx.createGain(), loud = ctx.createGain(), out = ctx.createGain()
  master.gain.value = db(3); limit.threshold.value = -1.5; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = 0.001; limit.release.value = 0.08
  soft.connect(master); loud.connect(master); master.connect(limit); limit.connect(out); out.connect(ctx.destination)
  out.gain.value = db(-1.5)                                                                  // the limiter of a browser makes up for what it takes away
  let voices = [], who = '', ducked = false, tune = 0, tuneFrom = 0, laughing = false, dice = 1, before = { card: 0, doubt: 0, blink: false, draw: '' }, marks = [0, 0, 0], covered = false, lit = false, runs = ['', ''], held = false, amused = 0, quiet = 0, playing = null, heard = 0, owed = []
  /** @type {any} */ const beds = {}
  const chance = () => { dice = dice * 16807 % 2147483647; return dice / 2147483647 }

  function choose(pattern) { // another take every time
    const name = pattern.replace('{who}', who).replace(/.*\//, ''), range = name.match(/\[(\d)-(\d)]/)
    if (!range) return name
    const [a, b] = [+range[1], +range[2]], old = takes.get(name); let n
    do n = a + Math.floor(chance() * (b - a + 1)); while (b > a && n === old)
    takes.set(name, n); return name.replace(range[0], String(n))
  }
  function buffer(name) {
    if (!kit.files.includes(name) && !said.has(name)) { said.add(name); console.info(`no sound ${name}`) }  // what is only still on its way is left out without a word
    return files.get(name)
  }
  function end(voice, now) {
    voice.level.gain.cancelScheduledValues(now); voice.level.gain.setValueAtTime(voice.gain, now); voice.level.gain.linearRampToValueAtTime(0, now + FADE)
    voice.source.stop(Math.max(now, voice.start) + FADE); voice.end = now
  }
  const stop = (...what) => { const now = clock(); for (const v of voices) if (v.end > now && what.some(w => v.group === w || v.name.includes(w))) end(v, now) }

  function play(entry, { gain = 0, start = 0, group, after = 0, pan = entry.pan, name = choose(entry.play) } = {}) {
    const data = buffer(name); if (!data) return
    const now = clock(), vary = !OFFBEAT.test(name), source = ctx.createBufferSource(), level = ctx.createGain(), at = now + (entry.after ?? 0) + after
    source.buffer = data; source.playbackRate.value = vary ? 0.97 + 0.06 * chance() : 1
    const volume = db((entry.gain ?? 0) + gain + (vary ? 2 * chance() - 1 : 0)), from = (entry.start ?? 0) + start, long = Math.min(entry.cut ?? 99, (data.duration - from) / source.playbackRate.value)
    level.gain.value = volume; source.connect(level)
    if (pan != null) {
      const side = ctx.createStereoPanner(); level.connect(side); side.connect(entry.priority === 1 ? loud : soft)
      if (Array.isArray(pan)) { side.pan.setValueAtTime(pan[0], at); side.pan.linearRampToValueAtTime(pan[1], at + long) } else side.pan.value = pan
    } else level.connect(entry.priority === 1 ? loud : soft)
    source.start(at, from)
    if (entry.cut) { level.gain.setValueAtTime(volume, at + long - FADE); level.gain.linearRampToValueAtTime(0, at + long); source.stop(at + long) }  // a cut in the middle of a sound would click
    const crowd = voices.filter(v => v.priority > 1 && v.start <= now && v.end > now)
    if (crowd.length > 3 && at === now) end(crowd[0], now)
    voices.push({ name, group: group ?? entry.group ?? name, priority: entry.priority ?? 3, start: at, end: at + long, gain: volume, source, level })
  }
  const all = (list, more) => { for (const entry of list ?? []) play(entry, more) }

  // ---- what goes on until it is told to stop
  function bed(id, go, { file = loops[id]?.file, gain = loops[id]?.gain, fade = 0.02, from = 0, loudly = loops[id]?.loudly ?? false } = {}) {
    const now = clock(), old = beds[id]
    if (!!old === go) return
    if (!go) { old.level.gain.cancelScheduledValues(now); if (now < old.full) old.level.gain.setValueAtTime(old.gain * (1 - (old.full - now) / old.fade), now); old.level.gain.setTargetAtTime(0, now, FADE / 4); old.source.stop(now + 4 * FADE); delete beds[id]; return }
    const data = buffer(file.replace(/.*\//, '').replace('.wav', '')); if (!data) return
    const source = ctx.createBufferSource(), level = ctx.createGain(); source.buffer = data; source.loop = true
    level.gain.setValueAtTime(0, now); level.gain.linearRampToValueAtTime(db(gain), now + fade); source.connect(level); level.connect(loudly ? loud : soft); source.start(now, from % data.duration)
    beds[id] = { source, level, fade, full: now + fade, gain: db(gain) }
  }
  function organ(go) { // the tune goes on at the top of its next bar, as if nothing had happened
    const now = clock()
    if (go && !beds.organ && on.her.away.start[who]) { const gain = who === 'laugh' ? loops.organ['gain under laughter'] : loops.organ.gain; const next = kit.bars.find(b => b >= tune - 0.01) ?? 0; tuneFrom = now - next; bed('organ', true, { from: next, gain }) }
    if (!go && beds.organ) { tune = (now - tuneFrom) % kit.loop; bed('organ', false) }
  }
  function laughter(v) { // one breath after the other, six of them, never one of the last two again. She stops in the middle of any
    if (v.phase !== 'play' || v.state !== 'laugh') return
    if (!voices.some(o => o.group === 'laugh')) {
      const run = on.her.laugh.play[0]; let name
      do name = choose(run.play); while (name === runs[0])
      runs = [runs[1], name]; play(run, { name, group: 'laugh', after: held ? 0.16 : 0 }); held = false
    }
  }
  function chuckle(v) { // her light stare has no chewing: a chuckle now and then instead
    if (who !== 'laugh' || !v.stare || !v.chew) { amused = 0; return }
    const [entry] = on.chew['in a stare'].laugh.play; amused += DT
    if (amused >= entry.after) { play({ ...entry, after: 0 }); amused = entry.after - 0.9 }
  }
  const pot = go => bed('pot', go, { fade: 0.35 })
  const proud = () => who === 'queen' // she does not even leave you the steam
  function hush(steam = proud()) { stop('hands'); pot(false); organ(false); if (steam) bed('steam', false) }
  const chewing = go => who === 'laugh' && go ? undefined : bed('chew', go, { file: on.chew['in a stare'].play[0].play.replace('{who}', who), gain: on.chew['in a stare'].play[0].gain, fade: 0.15, loudly: true })

  function near(v, i) { // three sounds, each nearer. Each cuts the one before it
    stop('_near_')
    if (i === 0) { if (!['tiny', 'laugh'].includes(who)) all(on.her.stare.play) } else all(Object.values(values['doubt rises past'][who] ?? {})[i - 1])
    if (i && beds.chew) { const g = beds.chew.level.gain, now = clock(), full = db(-7); g.cancelScheduledValues(now); g.setValueAtTime(full / 2, now); g.setValueAtTime(full / 2, now + 0.25); g.linearRampToValueAtTime(full, now + 0.3) }
  }
  function stare(v) {
    if (!v.stare) { marks = [0, 0, 0]; covered = false; chewing(false); return }
    const line = Object.keys(values['doubt rises past'][who] ?? {}).map(Number)
    line.forEach((mark, i) => {
      if (v.doubt < mark - 0.1) marks[i + 1] = 0
      if (v.doubt >= mark && !marks[i + 1]) { marks.fill(1, 0, i + 2); near(v, i + 1) }
    })
    if (!marks[0]) { marks[0] = 1; near(v, 0) }
    chewing(v.chew)
  }

  function event(e, v, list) {
    const E = on[e.e]
    if (e.e === 'her') {
      const S = on.her[e.state], sat = list.some(o => o.e === 'freeze' && o.how === 'held')
      if (laughing && e.state !== 'laugh') stop('laugh')
      if (e.state === 'watch' && laughing) { hush(false); all(on.her.watch['laugh, after her laughter'].play, { group: 'breath' }); quiet = 0.35 } // the silence before her eyes
      else if (e.state === 'watch' && !v.stare && v.phase === 'play') pot(true)
      if (e.state === 'stare') { hush(); stop('breath'); quiet = 0 }
      if (e.state === 'laugh') { held = sat; bed('steam', true); organ(true); pot(true) }
      laughing = e.state === 'laugh'
      if (['away', 'follow', 'act', 'shame'].includes(e.state)) { bed('steam', true); if (!sat && !e.heard && !(who === 'laugh' && e.state === 'follow')) all(S.play); if (!(who === 'tiny' && sat)) organ(true); pot(true) }
    } else if (e.e === 'drop') { stop('pull'); all(E.play, { start: (1 - before.card) * 0.25 })
    } else if (e.e === 'got') all(E.play, { gain: e.late ? 3 : 0 })
    else if (e.e === 'freeze') { bed('steam', true); all(E[e.how].play); if (e.how === 'let') pot(true)
    } else if (e.e === 'flick') { all(E.play); if (e.n > 2) play(E.play[1], { after: 0.06, gain: -6 })
    } else if (e.e === 'landing') { stop('roll'); all(E.play); for (let i = 0; i < Math.min(3, e.heap > e.n ? e.n : e.n - 1); i++) play(E['one lies there already'][0], { after: i * 0.07, gain: -3 * i })
    } else if (e.e === 'act') all(E[`kind ${e.kind}`], { group: 'act', after: e.turn, pan: e.hand ? 0.4 : -0.4 })   // the cloth begins to move when her head is turned away
    else if (e.e === 'cheated') stop('act')
    else if (e.e === 'found') tumble(e.won, lostHand['after caught'][0])
    else if (e.e === 'reach') { hush(false); all(E.play)
    } else if (e.e === 'caught') tumble(e.lost, lostHand['after caught'][0])
    else if (e.e === 'strike') { if (v.phase === 'wrong') bed('steam', true); if (v.phase !== 'ouch') tumble(before.pile, lostHand['after show'][0], 0.5)
    } else if (e.e === 'wrong') { hush(); stop('act'); all(E.play)
    } else if (e.e === 'show') { hush(false); stop('laugh'); all(E.play); if (e.beaten) all(E['win, beaten'])
    } else if (e.e === 'stand') { hush(false); all(E.play)
    } else if (e.e === 'over') { hush(false); bed('steam', true)
    } else if (E?.play) all(E.play)
  }
  function tumble(n, entry, after = 0) { if (n) play({ ...entry, after }, { name: `tumble_${n < 5 ? 1 : n < 12 ? 2 : 3}` }) }

  // A film has its own sounds and nothing else is heard. What the table still has to say it says afterwards
  function cut(film, list) {
    const now = film.seconds, n = Math.round(now / DT)
    if (film !== playing) { playing = film; heard = 0; owed = list.filter(e => ['her', 'caught', 'found', 'stand'].includes(e.e)); laughing = false; stop('') /* everything */; for (const id of Object.keys(beds)) bed(id, false) }
    if (n - heard > 1 || film.hush && n === Math.round(film.hush / DT)) stop('film')           // a press has skipped a part of it, or there is to be silence
    for (const cue of film.cues) if (Math.floor(cue.after / DT + 0.001) === n) { if (cue.her) { all(on.her[cue.her].play.map(entry => ({ ...entry, after: 0 })), { group: 'film' }); owed = owed.map(e => e.state === cue.her ? { ...e, heard: true } : e) } else play({ ...cue, after: Math.max(0, cue.after - now) }, { group: 'film' }) }  // her: a sound of hers from the table, heard here and not again after the film
    const goes = id => !!film.beds[id]?.some(([a, b]) => now >= a - DT / 2 && now < b - DT / 2)
    for (const id of ['steam', 'pot']) bed(id, goes(id))
    chewing(goes('chew'))
    heard = n
  }

  function crossing(p) { // tiny's eyes cross behind her glasses in four steps, each with its own sound. Going back it is softer
    const step = d => d.startsWith('10') ? Number(d.split('_')[1] ?? 1) : 0, now = step(p.draw), was = step(before.draw), way = values['tiny, blink turns true']
    if (now) play(way.play[now - 1], { gain: was > now || before.draw.startsWith('18') ? -6 : 0, group: 'eye' })
    else if (p.draw === '08') { stop('eye'); if (was) organ(true) }                          // her music only when the head has turned
  }

  function drawn(v, p) { // her hands and her jaw sound when their drawing appears, so the two cannot part
    const n = p.draw.replace(/_.*/, '')
    if (n === '02') all(drawings['2'])
    if (n === '04' && who !== 'laugh') all(drawings['4'])
    if (who === 'tiny') crossing(p)
    if (who === 'laugh' && (n === '05' || n === '06' && before.draw.startsWith('18'))) all(drawings['laugh 5, and 6 after 18'])
    if (who === 'laugh' && n === '10') all(drawings['laugh 10'])
    const jaw = who === 'laugh' ? /_jaw|^04/ : /^(05|09)|_jaw/
    if (jaw.test(p.draw) && !jaw.test(before.draw) && v.chew && !v.stare) all(drawings['jaw goes down'])
    if (n === '16' && before.draw.startsWith('17')) all(drawings['16 after 17'])
    if (n === '16b') all(drawings['16b'])
    if (n === '23' && ['champion', 'queen'].includes(who)) all(drawings['23'])
    if (n === '22' && ['tiny', 'laugh'].includes(who)) all(drawings['22, tiny and laugh'])
    if (n === '01' && v.phase === 'play' && v.state === 'watch') pot(true)
  }

  function step(v, p, list, film) {
    who = v.name
    const now = clock(); voices = voices.filter(o => o.end > now)
    if (film) { cut(film, list); duck(); return }
    if (playing) { playing = null; bed('steam', true); if (v.phase !== 'play') pot(false); list = [...owed, ...list] }
    if (!lit) { bed('steam', true); lit = !!beds.steam }
    for (const e of list) event(e, v, list)
    if (p.film === 'end') for (const id of on.over['close-up'].beds) bed(id, true)            // she looks at you, and one hears that it is quiet
    if (p.gift && !before.gift) all(on.over.gift.play.slice(0, p.gift))                       // she puts them down one by one, and more than three are not counted by ear
    if (v.blink && !before.blink) { if (v.held && v.card > TUNE.visible) hush(); else { organ(false); pot(false) } }
    stare(v); laughter(v); chuckle(v)
    if (quiet > 0 && (quiet -= DT) <= 0 && v.phase === 'play' && v.state === 'watch') pot(true)
    if (v.stare && !covered && p.still) { covered = true; all(values['your hand comes to rest during a stare'], { gain: who === 'tiny' || who === 'laugh' ? -7 : 0 }) }
    if (p.draw !== before.draw) drawn(v, p)
    if (p.wink && !before.wink) for (const cue of kit.play.card) play({ ...cue, after: 0 })   // the eye under the next card blinks
    const speed = (v.card - before.card) * 60 / 0.49, pulling = speed > 0.1
    if (pulling !== !!beds.pull) bed('pull', pulling, { gain: loops.pull.gain, fade: 0.01, loudly: true })
    if (pulling && beds.pull) beds.pull.level.gain.setTargetAtTime(db(loops.pull.gain) * Math.min(1, speed) ** 2, now + 0.01, 0.01)
    duck()
    before = { card: v.card, doubt: v.doubt, blink: v.blink, draw: p.draw, pile: v.pile, wink: p.wink, gift: p.gift }
  }
  function duck() {
    const now = clock(), push = !!beds.pull || !!beds.chew || voices.some(o => o.priority === 1 && o.start <= now)
    if (push !== ducked) { ducked = push; soft.gain.setTargetAtTime(push ? db(-7) : 1, now, 0.015) }
  }

  // ---- the opening has its own two files: once to the title, then round and round. A file that comes late joins the film where it is
  function opening(seconds) {
    silence()
    const level = ctx.createGain(); level.connect(master); beds.film = { level, begun: clock() - seconds, sources: {} }; more()
  }
  function more() { // to be called when files have come
    const film = beds.film, once = buffer('once'), again = buffer('loop'), now = clock(); if (!film || !once) return
    const title = film.begun + once.duration
    const start = (data, at, from) => { const s = film.sources[data === once ? 'once' : 'loop'] = ctx.createBufferSource(); s.buffer = data; s.loop = data === again; s.connect(film.level); s.start(at, from) }
    if (!film.sources.once && now < title) start(once, now, now - film.begun)
    if (!film.sources.loop && again) start(again, Math.max(now, title), Math.max(0, now - title) % again.duration)
  }
  function silence() { // nothing of one visitor is left for the next
    const now = clock()
    if (beds.film) { beds.film.level.gain.setValueAtTime(1, now); beds.film.level.gain.linearRampToValueAtTime(0, now + FADE); for (const s of Object.values(beds.film.sources)) s.stop(now + FADE); delete beds.film }
    for (const v of voices) if (v.end > now) end(v, now)
    for (const id of Object.keys(beds)) bed(id, false)
    tune = 0; lit = laughing = held = false; playing = null; quiet = amused = 0; marks = [0, 0, 0]; before = { card: 0, doubt: 0, blink: false, draw: '', pile: 0 }
  }
  const mute = quiet => out.gain.setTargetAtTime(quiet ? 0 : db(-1.5), clock(), 0.01)
  return { step, opening, more, silence, mute }
}
