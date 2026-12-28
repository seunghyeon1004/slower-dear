// What the people who run the table can switch: with Alt, so that no visitor hits it by chance. It is kept for the next start; ?mute=1 in the address goes before it.
import { kept } from './shelf.js'

const KEY = 'slower-dear table'
const SWITCHES = { KeyM: ['mute', 'SOUND'], KeyH: ['hold', 'HOLD TO PLAY'], KeyR: ['calm', 'REDUCED MOTION'] }

/**
 * @param {URLSearchParams} options
 * @param {Pick<Storage, 'getItem' | 'setItem'>} shelf
 * @param {{ clean: function(): void, wipe: function(): void, note: function(string): void, changed: function(): void }} table
 */
export function staff(options, shelf, { clean, wipe, note, changed }) {
  const old = kept(shelf, KEY), asked = name => options.has(name) ? options.get(name) !== '0' : old?.[name]
  const set = { mute: asked('mute') ?? false, hold: asked('hold') ?? false, calm: asked('calm') ?? matchMedia('(prefers-reduced-motion: reduce)').matches }

  addEventListener('keydown', e => {
    if (!e.altKey || e.repeat) return
    const [name, title] = SWITCHES[e.code] ?? []
    if (name) {
      set[name] = !set[name]; shelf.setItem(KEY, JSON.stringify(set)); changed()
      note(`${title} ${(name === 'mute') !== set[name] ? 'ON' : 'OFF'}`)
    } else if (e.code === 'KeyN') clean()
    else if (e.code === 'KeyT') open(`today.html${options.has('at') ? `?at=${encodeURIComponent(options.get('at'))}` : ''}`, 'today')
    else if (e.code === 'KeyX' && e.shiftKey) { wipe(); note('RANKING CLEARED') }
    else return
    e.preventDefault()
  })
  return set
}
