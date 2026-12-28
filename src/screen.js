// What both windows need of the page: drawings from assets/, and a canvas that is scaled by whole numbers only.
// An unknown line may lose a file, or be gone for a while. So we ask until it is here, less and less often
const SOON = 400, later = wait => Math.min(2 * wait, 5000), pause = wait => new Promise(go => setTimeout(go, wait)) // ms
async function stubborn(get) { // for what nobody can sit down without
  for (let wait = SOON; ; wait = later(wait)) try { return await get() } catch { await pause(wait) }
}
export const json = name => stubborn(async () => (await fetch(`assets/${name}.json`)).json())
const bytes = async name => { const answer = await fetch(`assets/sounds/${name}.flac`); if (!answer.ok) throw new Error(`${name}: ${answer.status}`); return answer.arrayBuffer() }

/**
 * The sounds, in the order in which a visitor needs them: the first one, the music of the opening, has the line for itself, the others come four abreast.
 * One can play without them, so a lost one steps aside until it is asked for again: one that does not exist holds up nobody, and after a dead line the music is first again
 * @param {string[]} names
 * @param {function(string, ArrayBuffer): any} take
 * @returns {Promise<void>} each of them is here, or has been lost three times and is still asked for
 */
export const bring = (names, take) => new Promise(done => {
  const files = names.map(name => ({ name, due: 0, wait: SOON, lost: 0 })); let open = files.length
  async function ask(file) {
    file.due = Infinity                                                                        // on its way, or here
    const data = await bytes(file.name).catch(() => null)
    if (data) await take(file.name, data); else { file.due = performance.now() + file.wait; file.wait = later(file.wait) }
    if ((data ? file.lost < 3 : ++file.lost === 3) && !--open) done()
    return data
  }
  async function line() {
    for (let wait = SOON; ;) {
      const now = performance.now(), file = files.find(f => f.due <= now), next = Math.min(...files.map(f => f.due))
      if (file) { if (await ask(file)) wait = SOON; else { await pause(wait); wait = later(wait) } } // it may be the line and not the file: then the others would be lost as well
      else if (next < Infinity) await pause(next - now); else return
    }
  }
  ask(files[0]).then(() => Promise.all([line(), line(), line(), line()]))
})

/** @returns {Promise<any>} a Sheet of stage.js */
export async function sheet(name) {
  const load = async () => { const image = new Image(); image.src = `assets/${name}.png`; await image.decode(); return image }
  const [data, image] = await Promise.all([json(name), stubborn(load)])
  return { ...data, name, image }
}

const NEARLY = 0.1 // of a pixel: 1080 of them can arrive here as 1079.99
/** As large as it goes, in whole numbers of the screen's own pixels. A CSS px is one of them at the booth and two to five on a phone
 * @param {HTMLCanvasElement} canvas
 * @param {function(number): any} [then] told the scale in CSS px, which may be a fraction */
export function fit(canvas, then = scale => scale) {
  const size = () => {
    const { width, height, scale } = visualViewport, ratio = devicePixelRatio                    // not innerWidth: that one has lost its fraction. scale: two fingers have magnified the page, and we do not follow
    const k = Math.max(1, Math.floor(Math.min((width * scale * ratio + NEARLY) / canvas.width, (height * scale * ratio + NEARLY) / canvas.height))) / ratio
    canvas.style.width = `${canvas.width * k}px`; canvas.style.height = `${canvas.height * k}px`; then(k)
  }
  addEventListener('resize', size); size()
}
