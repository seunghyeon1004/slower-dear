// One visit again, written down: what she did, what you did, how sure she was, and by how many px your hand has crept too far under her eyes. Same seed, same player, same visit
//   node tools/replay.mjs [seed] [player] [hand]     player: one of bots.mjs. hand: only this one, counted from 1
import process from 'node:process'
import { kinds, never } from './bots.mjs'
import { packed, run } from './reader.mjs'

const [seed = '1', kind = 'reader', only = ''] = process.argv.slice(2)
if (!kinds[kind]) { console.log(`players: ${Object.keys(kinds).join(' ')}`); process.exit(1) }
const said = ({ e, ...more }) => [e, ...Object.entries(more).filter(([key]) => key !== 'seconds').map(([key, value]) => typeof value === 'boolean' ? value ? key : `not ${key}` : value)].join(' ')
let crept = 0
const end = run({ ...kinds[kind], stand: never }, Number(seed), { ...await packed(), each(p, s, v, guest) {
  if (only && v.hand + 1 !== Number(only)) return
  if (s.stare) crept = s.stare.over
  for (const event of guest.events) console.log(`${v.t.toFixed(2).padStart(6)}  hand ${v.hand + 1} ${v.name.padEnd(8)}  ${said(event).padEnd(26)} card ${s.card.toFixed(2)}  doubt ${s.doubt.toFixed(2)}  crept ${crept.toFixed(1)}  pile ${s.pile}`)
} })
console.log(`${kind}, seed ${seed}: ${end.end}, ${end.score} tangerines, ${end.cheats} cheats, met ${end.met}, ${end.seconds.toFixed(0)} seconds`)
