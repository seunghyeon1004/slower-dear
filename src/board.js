// Today's ranking. It lives in this browser and nowhere else: no network, no names, only the number of the guest. At midnight it starts anew.
import { ranking } from './rules.js'
import { openShelf } from './shelf.js'

const KEY = 'slower-dear today', CHANNEL = 'slower-dear'

/** @typedef {{ guest: number, score: number, time: number, beat: number, still: number }} Entry  still: seconds of the longest look of hers that this guest sat out */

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
    /** @param {{ score: number, time: number, beat: number, still: number }} run
     *  @returns {{ guest: number, place: number, tied: boolean }} tied: somebody quicker has as many */
    add({ score, time, beat, still }) {
      const page = read(), entry = { guest: ++page.guests, score, time, beat, still: Math.round(still * 10) / 10 }
      page.runs.push(entry); page.runs.sort(ranking); write(page)
      const at = page.runs.indexOf(entry); return { guest: entry.guest, place: at + 1, tied: page.runs[at - 1]?.score === score }
    },
    clear() { write({ day: day(), guests: 0, runs: [] }) },
    onChange(tell) { new BroadcastChannel(CHANNEL).addEventListener('message', tell) },
  }
}

/** Who has kept still for longest under her eyes today. With equal times whoever was first
 * @param {Entry[]} runs
 * @returns {Entry | undefined} */
export const stillest = runs => runs.filter(run => run.still > 0).sort((a, b) => b.still - a.still || a.guest - b.guest)[0]
