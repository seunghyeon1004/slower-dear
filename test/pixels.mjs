// A canvas for tests that have to look at pixels: just as much of one as the stage and the letters use. Colours are 0xRRGGBB, -1 is nothing
import { Buffer } from 'node:buffer'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

/** One of our sheets: a PNG with a palette. @returns {{ width: number, height: number, data: Int32Array }} */
export function png(url) {
  const /** @type {any} */ file = readFileSync(url), /** @type {any} */ chunks = {}, packed = []
  for (let at = 8; at < file.length;) { const long = file.readUInt32BE(at), kind = String.fromCharCode(...file.subarray(at + 4, at + 8)), body = file.subarray(at + 8, at + 8 + long); if (kind === 'IDAT') packed.push(body); else chunks[kind] ??= body; at += long + 12 }
  const width = chunks.IHDR.readUInt32BE(0), height = chunks.IHDR.readUInt32BE(4), [bits, colour, , , woven] = chunks.IHDR.subarray(8), raw = inflateSync(Buffer.concat(packed)), stride = Math.ceil(width * bits / 8)
  if (colour !== 3 || woven) throw new Error(`${url}: only sheets with a palette`)
  const colours = Array.from({ length: chunks.PLTE.length / 3 }, (_, i) => (chunks.tRNS?.[i] ?? 255) < 128 ? -1 : chunks.PLTE.readUIntBE(i * 3, 3)), data = new Int32Array(width * height)
  for (let y = 0, above = new Uint8Array(stride), row; y < height; y++, above = row) {
    const filter = raw[y * (stride + 1)]; row = Uint8Array.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)))
    if (filter) for (let i = 0; i < stride; i++) {
      const a = row[i - 1] ?? 0, b = above[i], c = above[i - 1] ?? 0, p = a + b - c, [pa, pb, pc] = [a, b, c].map(n => Math.abs(p - n))
      row[i] += filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c
    }
    for (let x = 0; x < width; x++) data[y * width + x] = colours[row[x * bits >> 3] >> 8 - bits - x * bits % 8 & (1 << bits) - 1]
  }
  return { width, height, data }
}

export function canvas(width = 0, height = 0) {
  let wide = width, data = new Int32Array(width * height).fill(-1)
  const again = () => { data = new Int32Array(own.width * own.height).fill(-1); wide = own.width }
  const g = {
    fillStyle: '#000000', globalCompositeOperation: 'source-over',
    fillRect(x, y, w, h) {
      const colour = parseInt(g.fillStyle.slice(1), 16), inside = g.globalCompositeOperation === 'source-in'
      for (let j = Math.max(0, y); j < Math.min(own.height, y + h); j++) for (let i = Math.max(0, x); i < Math.min(wide, x + w); i++) if (!inside || data[j * wide + i] >= 0) data[j * wide + i] = colour
    },
    drawImage(from, ...n) {
      const [u, v, w, h, x, y] = n.length > 2 ? n : [0, 0, from.width, from.height, ...n], source = from.data, long = from.width, right = Math.min(w, wide - x)
      for (let j = Math.max(0, -y); j < Math.min(h, own.height - y); j++) for (let i = Math.max(0, -x), a = (v + j) * long + u + i, b = (y + j) * wide + x + i; i < right; i++, a++, b++) if (source[a] >= 0) data[b] = source[a]
    },
  }
  const own = { getContext: () => g, get data() { return data }, get width() { return width }, set width(n) { width = n; again() }, get height() { return height }, set height(n) { height = n; again() } }
  return own
}
