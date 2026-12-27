// The pixel letters of the opening's "SIT DOWN.", the rest of the alphabet drawn to match: five by seven, every pixel two by two.
const FACE = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E', E: '1F10101E10101F', F: '1F10101E101010', G: '0E11101711110F',
  H: '1111111F111111', I: '0E04040404040E', K: '11121418141211', L: '1010101010101F', M: '111B1515111111', N: '11191915131311', O: '0E11111111110E',
  P: '1E11111E101010', R: '1E11111E141211', S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E', V: '11111111110A04', W: '1111111515150A',
  X: '11110A040A1111', Y: '11110A04040404', J: '0702020202120C', Q: '0E11111115120D', Z: '1F01020408101F', 0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '1F02040201110E', 4: '02060A121F0202', 5: '1F101E0101110E',
  6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E', 9: '0E11110F01020C', '.': '00000000000606', '!': '04040404040004', '\'': '0C040800000000', '-': '0000001F000000', '>': '08040201020408', '?': '0E110102040004', ',': '00000000060204',
}
const FINGER = ['  ##', ' #oo#', ' #oo#', ' #oo###', ' #oo#oo###', ' #oo#oo#oo#', '##oo#oo#oo##', '#o#oooooooo#', '#oo#ooooooo#', ' #ooooooooo#', ' #ooooooooo#', '  #ooooooo#', '  #########']
/** What of a text these letters can write: no accents, nothing they do not know */
export const legible = text => [...text.normalize('NFD').toUpperCase()].filter(c => c === ' ' || c in FACE).join('').replace(/ +/g, ' ').trim()
const wide = c => c === ' ' ? 7 : '.,'.includes(c) ? 8 : 12
const made = new Map()

export const width = text => [...text].reduce((sum, c) => sum + wide(c), 0) - 2

// Text as a small picture, with a dark edge so that it can lie on anything
function set(text, colour) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = width(text) + 4; c.height = 19
  for (const [paint, places] of [['#221521', [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 2], [1, 2], [0, 3], [-1, 1], [1, 1], [-1, -1], [1, -1]]], [colour, [[0, 0]]]]) {
    g.fillStyle = paint
    for (const [dx, dy] of places) {
      let x = 2
      for (const ch of text) {
        for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++) if (parseInt(FACE[ch]?.slice(row * 2, row * 2 + 2) ?? '0', 16).toString(2).padStart(5, '0')[col] === '1') g.fillRect(x + col * 2 + dx, 2 + row * 2 + dy, 2, 2)
        x += wide(ch)
      }
    }
  }
  return c
}
// A small sign drawn in characters: # is its edge, o its inside
export function stamp(g, rows, x, y, z = 1) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== ' ') { g.fillStyle = ch === '#' ? '#221521' : '#fff2ce'; g.fillRect(x + i * z, y + j * z, z, z) } }))
}

// The small hand that shows what to do. x: where its finger points, y: its top
export const finger = (g, x, y) => stamp(g, FINGER, x - 4, y, 2)

export function write(g, text, x, y, colour = '#fff2ce') { // centred on x, y at the top
  const id = colour + text
  if (made.size > 300) made.clear()                                                          // a day at the booth has many numbers
  if (!made.has(id)) made.set(id, set(text, colour))
  g.drawImage(made.get(id), Math.round(x - width(text) / 2) - 2, y - 2)
}
