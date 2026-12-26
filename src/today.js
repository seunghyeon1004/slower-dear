// The second window: today's best, in the dark, and the queen's eyes on whoever reads it. It hears of a new run from the first window, on this machine only.
import { board } from './board.js'
import { write, width } from './letters.js'
import { sheet, fit } from './screen.js'

const ROWS = 6, FRESH = 20, LOOK = 10 // seconds: a new run is shown bright, the page is looked at again, also over midnight
const canvas = document.querySelector('canvas'), g = canvas.getContext('2d', { alpha: false }), today = board()
const [things, films] = await Promise.all(['things', 'films'].map(sheet))

const blit = ({ sprites, image }, name, x, y) => { const [u, v, w, h, dx, dy] = sprites[name]; g.drawImage(image, u, v, w, h, x + dx, y + dy, w, h) }
const left = (text, x, y, colour) => write(g, text, x + width(text) / 2, y, colour)
let known = today.read().guests, fresh = 0

function draw() {
  const { guests, runs } = today.read()
  if (guests > known) fresh = Date.now()
  known = guests
  g.fillStyle = '#221521'; g.fillRect(0, 0, 320, 180)
  blit(films, 'cutins/9', 0, 70)                                                               // her eyes, low in the dark
  write(g, 'TODAY', 160, 8, '#ff9e0d')
  if (!runs.length) write(g, 'NOBODY YET.', 160, 74)
  const last = runs.findIndex(run => run.guest === guests), from = last >= ROWS ? ROWS - 1 : ROWS  // whoever has just stood up sees their own line, also from further down
  const shown = [...runs.slice(0, from).map((run, i) => [run, i]), ...(from < ROWS ? [[runs[last], last]] : [])]
  shown.forEach(([run, place], i) => {
    const y = 32 + i * 18, colour = run.guest === guests && Date.now() - fresh < FRESH * 1000 ? '#ffda48' : place ? '#fff2ce' : '#ff9e0d'
    left(String(place + 1), 34, y, colour); left(`GUEST ${run.guest}`, 82, y, colour)
    left(String(run.score), 272 - width(String(run.score)), y, colour); if (!i) blit(things, things.fruit[0], 274, y - 6)
  })
}

fit(canvas); draw()
today.onChange(draw); setInterval(draw, LOOK * 1000)
document.documentElement.dataset.ready = 'yes'
