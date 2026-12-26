// What both windows need of the page: drawings from assets/, and a canvas that is scaled by whole numbers only.
export const json = async name => (await fetch(`assets/${name}.json`)).json()

/** @returns {Promise<any>} a Sheet of stage.js */
export async function sheet(name) {
  const image = new Image(); image.src = `assets/${name}.png`
  const [data] = await Promise.all([json(name), image.decode()])
  return { ...data, name, image }
}

export function fit(canvas, then = scale => scale) {
  const size = () => { const k = Math.max(1, Math.floor(Math.min(innerWidth / canvas.width, innerHeight / canvas.height))); canvas.style.width = `${canvas.width * k}px`; canvas.style.height = `${canvas.height * k}px`; then(k) }
  addEventListener('resize', size); size()
}
