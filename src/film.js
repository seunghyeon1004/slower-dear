// The opening: 170 drawings to the title, then a loop of twenty-four seconds until somebody sits down.
import { BEAT } from './sister.js'

export function film({ image, frames, cues, again }) {
  let n = 0
  const loop = frames.length - cues.title
  // On every later round the title does not land again, it only steams
  const frame = () => { const f = Math.floor(n / BEAT); if (f < frames.length) return frames[f]; const g = (f - cues.title) % loop; return g < 2 ? again : frames[cues.title + g] }
  return {
    step: () => { n++ },
    get seconds() { return n / 60 },
    draw(g) { const f = frame(); g.drawImage(image, f % 10 * 320, Math.floor(f / 10) * 180, 320, 180, 0, 0, 320, 180) },
  }
}
