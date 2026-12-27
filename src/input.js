// Mouse, touch, pen and keyboard become the one input of the rules: { x, y, down, flick } in the 1280 x 720 space of TUNE.at,
// and with it, for the picture and the films: press, anything went down since the last look, and keys, the keyboard was used last.
//   mouse, pen   press and move; the other button flicks
//   touch        one finger pulls, a second one flicks. A fingertip never lies as still as a mouse, so it has the point on a leash.
//                What goes down beside the picture only holds the phone: that is a press, but not the hand at the table
//   keyboard     right: pull, let go of the key: hold still, left: let go of the card, up: point at her, space: flick, enter: sit down, choose
import { AT } from './rules.js'

const LEASH = 6 // CSS px, about a millimetre: so far a fingertip rolls before the point comes along

export function input(canvas) {
  const p = { x: AT.card.x, y: 716 }, held = new Set(), struck = new Set()                    // struck: gone down since the last look, however short
  let down = false, tap = false, flick = false, press = false, finger = null, keys = null

  function place(e, leash = 0) {
    const box = canvas.getBoundingClientRect(), x = (e.clientX - box.left) * 1280 / box.width, y = (e.clientY - box.top) * 720 / box.height
    const way = Math.hypot(x - p.x, y - p.y), slack = leash * 1280 / box.width
    if (way > slack) { p.x = x - (x - p.x) * slack / way; p.y = y - (y - p.y) * slack / way }
    keys = null
  }
  addEventListener('pointerdown', e => {
    press = true
    if (e.button > 0 || finger !== null && e.pointerId !== finger) { flick = true; return }
    if (e.pointerType === 'touch' && e.target !== canvas) return
    finger = e.pointerId; place(e); down = tap = true; canvas.setPointerCapture?.(e.pointerId)
  })
  addEventListener('pointermove', e => {
    if (e.pointerId !== finger && (finger !== null || e.pointerType === 'touch')) return
    // a second mouse button does not send pointerdown while the first is held, only a move that names it
    if (e.button > 0 && e.buttons & ~1) flick = true
    place(e, e.pointerType === 'touch' ? LEASH : 0); if (e.pointerType === 'mouse') down = !!(e.buttons & 1)
  })
  const up = e => { if (e.pointerId === finger) { finger = null; down = false } }
  addEventListener('pointerup', up); addEventListener('pointercancel', up)
  addEventListener('blur', () => { down = false; finger = null; keys = null; held.clear() })
  addEventListener('contextmenu', e => e.preventDefault())
  addEventListener('keyup', e => held.delete(e.code))
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
    if (e.repeat) return
    held.add(e.code); struck.add(e.code); press = true
    keys ??= { on: false, right: 1 }
    if (e.code === 'Space') flick = true
  })

  function typed(v, hold) { // the keyboard moves a hand of its own. hold: the key pulls while it is down, and nothing has to move
    const hit = code => struck.delete(code), choose = v?.phase === 'choice'
    if (choose) {
      if (hit('ArrowLeft')) Object.assign(p, AT.stay)
      if (hit('ArrowRight')) Object.assign(p, AT.up)
      return hit('Enter')
    }
    if (v?.phase !== 'play' || v.got) { keys.on = false; return false }
    if (hit('ArrowUp')) { Object.assign(p, AT.hers[0]); keys.on = false; return true }
    if (hit('ArrowLeft') || hit('ArrowDown')) { keys.on = false; if (hold) p.y = 716 }
    if (hold) { if (held.has('ArrowRight')) Object.assign(p, AT.card); return held.has('ArrowRight') }
    if (!held.has('ArrowRight')) return keys.on
    if (!keys.on) { Object.assign(p, AT.card); keys.on = true; return true }
    if (Math.abs(p.x - AT.card.x - 100) > 100) keys.right = p.x > AT.card.x ? -1 : 1
    p.x += keys.right * 2.5
    return true
  }

  return {
    read(v, hold = false) { const on = keys ? typed(v, hold) : down || tap, i = { x: p.x, y: p.y, down: on, flick, press, keys: !!keys }; tap = flick = press = false; struck.clear(); return i },
  }
}
