// What this browser keeps from one visit to the next: the switches, the ranking, how far the story is told.

/** Some browsers forbid it, and then it is remembered until the page is closed.
 * @param {function(): Storage} [open]
 * @returns {Pick<Storage, 'getItem' | 'setItem'>} */
export function openShelf(open = () => localStorage) {
  const own = new Map(); let shelf = null                                                       // own: what the browser did not take, from the start or because it is full by now
  try { shelf = open(); shelf.setItem('slower-dear', ''); shelf.removeItem('slower-dear') } catch { shelf = null }
  return {
    getItem: key => own.get(key) ?? shelf?.getItem(key) ?? null,
    setItem(key, value) { own.set(key, value); try { if (shelf) { shelf.setItem(key, value); own.delete(key) } } catch { /* then it stays with us */ } },
  }
}

/** What lies there as JSON, or null: nothing, or somebody has scribbled on it */
export function kept(shelf, key) { try { return JSON.parse(shelf.getItem(key) ?? 'null') } catch { return null } }
