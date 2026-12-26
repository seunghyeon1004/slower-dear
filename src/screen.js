// What both windows need of the page: drawings from assets/, and a canvas that is scaled by whole numbers only.
// An unknown line may lose a file: we ask three times
async function stubborn(get, times = 3) {
  for (;;) try { return await get() } catch (lost) { if (!--times) throw lost; await new Promise(go => setTimeout(go, 400)) }
}
export const json = name => stubborn(async () => (await fetch(`assets/${name}.json`)).json())
export const bytes = name => stubborn(async () => { const answer = await fetch(`assets/${name}`); if (!answer.ok) throw new Error(`${name}: ${answer.status}`); return answer.arrayBuffer() })

/** @returns {Promise<any>} a Sheet of stage.js */
export async function sheet(name) {
  const load = async () => { const image = new Image(); image.src = `assets/${name}.png`; await image.decode(); return image }
  const [data, image] = await Promise.all([json(name), stubborn(load)])
  return { ...data, name, image }
}

export function fit(canvas, then = scale => scale) {
  const size = () => { const k = Math.max(1, Math.floor(Math.min(innerWidth / canvas.width, innerHeight / canvas.height))); canvas.style.width = `${canvas.width * k}px`; canvas.style.height = `${canvas.height * k}px`; then(k) }
  addEventListener('resize', size); size()
}
