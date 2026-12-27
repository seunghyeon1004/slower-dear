// The second window: today's best, in the dark, and the queen's eyes on whoever reads it. It hears of a new run from the first window, on this machine only.
import { board, stillest } from './board.js'
import { write, width, legible } from './letters.js'
import { sheet, fit } from './screen.js'

const ROWS = 5, FRESH = 20, LOOK = 10 // seconds: a new run is shown bright, the page is looked at again, also over midnight
const canvas = document.querySelector('canvas'), g = canvas.getContext('2d', { alpha: false }), today = board()
const [things, films] = await Promise.all(['things', 'films'].map(sheet))

const blit = ({ sprites, image }, name, x, y) => { const [u, v, w, h, dx, dy] = sprites[name]; g.drawImage(image, u, v, w, h, x + dx, y + dy, w, h) }
const left = (text, x, y, colour) => write(g, text, x + width(text) / 2, y, colour)
const right = (text, x, y, colour) => write(g, text, x - width(text) / 2, y, colour)
let known = today.read().guests, fresh = 0
// today.html?at=NAME: whoever sets up the booth says where it stands
let title = `TODAY AT ${legible(new URLSearchParams(location.search).get('at') ?? '')}`
if (title.endsWith('AT ')) title = 'TODAY'
while (width(title) > 308) title = title.slice(0, -1)

function draw() {
  const { guests, runs } = today.read()
  if (guests > known) fresh = Date.now()
  known = guests
  g.fillStyle = '#221521'; g.fillRect(0, 0, 320, 180)
  blit(films, 'cutins/9', 0, 70)                                                               // her eyes, low in the dark
  write(g, title, 160, 8, '#ff9e0d')
  if (!runs.length) write(g, 'NOBODY YET.', 160, 74)
  const last = runs.findIndex(run => run.guest === guests), from = last >= ROWS ? ROWS - 1 : ROWS  // whoever has just stood up sees their own line, also from further down
  const shown = [...runs.slice(0, from).map((run, i) => [run, i]), ...(from < ROWS ? [[runs[last], last]] : [])]
  shown.forEach(([run, place], i) => {
    const y = 32 + i * 18, colour = run.guest === guests && Date.now() - fresh < FRESH * 1000 ? '#ffda48' : place ? '#fff2ce' : '#ff9e0d'
    left(String(place + 1), 34, y, colour); left(`GUEST ${run.guest}`, 82, y, colour)
    right(String(run.score), 272, y, colour); if (!i) blit(things, things.fruit[0], 274, y - 6)
  })
  // One more thing to be best at, round her eyes
  const best = stillest(runs); if (!best) return
  const guest = `GUEST ${best.guest}`, time = `${best.still.toFixed(1)} S`, colour = '#f59a62'
  write(g, 'DIDN\'T MOVE', 160, 132, colour)
  left(guest, best.guest > 99 ? 10 : 18, 154, colour); right(time, best.still >= 10 ? 310 : 302, 154, colour)
}

fit(canvas); draw()
today.onChange(draw); setInterval(draw, LOOK * 1000)
document.documentElement.dataset.ready = 'yes'
