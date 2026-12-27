// Today's ranking. It lives in this browser and nowhere else: no network, no names, only the number of the guest. At midnight it starts anew.
import { ranking } from './rules.js'
import { openShelf } from './shelf.js'

const KEY = 'slower-dear today', CHANNEL = 'slower-dear'

/** @typedef {{ guest: number, score: number, time: number, beat: number }} Entry */

/**
 * @param {Pick<Storage, 'getItem' | 'setItem'>} [store]
 * @param {function(): Date} [now]
 */
export function board(store = openShelf(), now = () => new Date()) {
  const day = () => now().toDateString()

  /** @returns {{ day: string, guests: number, runs: Entry[] }} */
  function read() {
    try {
      const page = JSON.parse(store.getItem(KEY) ?? 'null')
      if (page?.day === day() && Array.isArray(page.runs)) return page
    } catch { /* somebody has scribbled on it: a new page */ }
    return { day: day(), guests: 0, runs: [] }
  }
  function write(page) {
    store.setItem(KEY, JSON.stringify(page))
    const wire = new BroadcastChannel(CHANNEL); wire.postMessage('new'); wire.close()
  }

  return {
    read,
    /** @param {{ score: number, time: number, beat: number }} run
     *  @returns {number} the place of this run today */
    add({ score, time, beat }) {
      const page = read(), entry = { guest: ++page.guests, score, time, beat }
      page.runs.push(entry); page.runs.sort(ranking); write(page)
      return page.runs.indexOf(entry) + 1
    },
    clear() { write({ day: day(), guests: 0, runs: [] }) },
    onChange(tell) { new BroadcastChannel(CHANNEL).addEventListener('message', tell) },
  }
}
