// What this browser keeps from one visit to the next: the switches, the ranking, how far the story is told.

/** Some browsers forbid it, and then it is remembered until the page is closed.
 * @param {function(): Storage} [open]
 * @returns {Pick<Storage, 'getItem' | 'setItem'>} */
export function openShelf(open = () => localStorage) {
  try { const shelf = open(); shelf.setItem('slower-dear', ''); shelf.removeItem('slower-dear'); return shelf } catch { /* then our own */ }
  const own = new Map()
  return { getItem: key => own.get(key) ?? null, setItem: (key, value) => void own.set(key, value) }
}
