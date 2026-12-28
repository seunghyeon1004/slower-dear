// Mouse, touch, pen and keyboard become the one input of the rules: { x, y, down, flick } in the 1280 x 720 space of TUNE.at,
// and with it, for the picture and the films: press, anything went down since the last look, keys, the keyboard was used last, and touch, it was a finger.
//   mouse, pen   press and move; the other button flicks
//   touch        one finger pulls, a second one flicks. A fingertip never lies as still as a mouse: it rolls in a circle, and the point only goes as the circle goes.
//                What goes down beside the picture only holds the phone: that is a press, but not the hand at the table
//   keyboard     right: pull, let go of the key: hold still, left: let go of the card, up: point at her, space: flick, enter: sit down, choose
import { AT, DT, TUNE, onCard } from './rules.js'

const LEASH = 6  // CSS px, about a millimetre: so far a fingertip rolls from the middle of its circle before the circle and the point come along
const TABLE = { x: 480, y: 452 } // from here to the right and down there is nothing to touch but the deck
const REST = 9   // steps of the rules, 0.15 s: a finger that has lain so long has the slack all round it. The middle is the mean of where it lay,
const MEAN = 60  // for a second at most: one moment says little about a finger that wanders

export function input(canvas) {
  const p = { x: AT.card.x, y: 716 }, held = new Set(), struck = new Set()                    // struck: gone down since the last look, however short
  let down = false, tap = false, flick = false, press = false, finger = null, keys = null, touch = false

  const at = { x: 0, y: 0 }, middle = { x: 0, y: 0 }, calm = { n: 0, x: 0, y: 0, gone: 0 }     // where the finger is, the middle of its circle, and what it did since it last went on
  let slack = 0, phase = '', took = false, lately = false; const aside = { x: 0, y: 0 }                                    // aside: from the finger to the card, for a finger that pulls from an empty place on the table
  const anew = () => Object.assign(calm, { n: 0, x: 0, y: 0, gone: 0 })

  function place(e, exact = true) {
    const box = canvas.getBoundingClientRect(); at.x = (e.clientX - box.left) * 1280 / box.width; at.y = (e.clientY - box.top) * 720 / box.height
    at.x += aside.x; at.y += aside.y; slack = LEASH * 1280 / box.width; keys = null
    if (exact) { Object.assign(p, at); Object.assign(middle, at); anew() } else roll()
  }
  // A finger lies over what it touches. So it need not touch the deck: the whole table right of your tangerines will do, and the cards stay in sight
  const bare = () => phase && !['choice', 'over'].includes(phase) && at.y > TABLE.y && at.x > TABLE.x && !onCard(at)
  function roll() {
    const way = Math.hypot(at.x - middle.x, at.y - middle.y), far = way - slack; if (far <= 0) return
    const x = (at.x - middle.x) / way, y = (at.y - middle.y) / way, behind = (middle.x - p.x) * x + (middle.y - p.y) * y
    const go = far + Math.min(far / 4, Math.max(0, behind))                                    // no jump: what a rest has left it behind it makes good on the way
    middle.x += x * far; middle.y += y * far; p.x += x * go; p.y += y * go
    if (calm.n >= REST) anew()
    calm.gone += far
  }
  function rest() { // once in every step, for a finger that lies still tells nothing. Slower than a hand the rules call still: it rests, and a slow pull does not
    if (calm.n >= MEAN) return
    if (calm.gone > TUNE.still * (REST - 1) * DT) { anew(); return }                             // - 1: where it leaves the circle the first step is only a part of one
    calm.x += at.x; calm.y += at.y; if (++calm.n < REST) return
    const x = calm.x / calm.n - p.x, y = calm.y / calm.n - p.y, k = Math.min(1, slack / (Math.hypot(x, y) || 1))
    middle.x = p.x + x * k; middle.y = p.y + y * k
  }
  addEventListener('pointerdown', e => {
    press = true
    if (e.button > 0 || finger !== null && e.pointerId !== finger) { flick = true; return }
    if (e.pointerType === 'touch' && e.target !== canvas) return
    finger = e.pointerId; touch = e.pointerType === 'touch'; Object.assign(aside, { x: 0, y: 0 }); place(e); took = !!phase && (onCard(at) || touch && bare()); if (touch && bare()) { aside.x = AT.card.x - at.x; aside.y = AT.card.y - at.y; place(e) } down = tap = true; canvas.setPointerCapture?.(e.pointerId)
  })
  addEventListener('pointermove', e => {
    if (e.pointerId !== finger && (finger !== null || e.pointerType === 'touch')) return
    // a second mouse button does not send pointerdown while the first is held, only a move that names it
    if (e.button > 0 && e.buttons & ~1) flick = true
    place(e, e.pointerType !== 'touch'); if (e.pointerType === 'mouse') down = !!(e.buttons & 1)
  })
  const up = e => { if (finger === null || e.pointerId === finger) { finger = null; down = false } }   // null: a mouse whose button we know from its moves alone, after a lost focus or a flick
  addEventListener('pointerup', up); addEventListener('pointercancel', up)
  addEventListener('blur', () => { down = false; finger = null; keys = null; held.clear() })
  addEventListener('contextmenu', e => e.preventDefault())
  addEventListener('keyup', e => held.delete(e.code))
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) { held.clear(); return }                         // a shortcut, and after it no key is reported to have come up
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
    if (e.repeat || held.has(e.code)) return                                                  // some remote desktops send a held key as one press after the other
    held.add(e.code); struck.add(e.code); press = true
    keys ??= { on: false, right: 1, asked: false }
    if (e.code === 'Space') flick = true
  })

  function typed(v, hold) { // the keyboard moves a hand of its own. hold: the key pulls while it is down, and nothing has to move
    const hit = code => struck.delete(code), choose = v?.phase === 'choice'
    if (!choose) keys.asked = false
    else if (!keys.asked) { keys.asked = true; Object.assign(p, AT.stay) }                    // the hand that pulled lies where GO HOME comes up, and nobody has chosen that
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

  // Who lays the hand on the card while a film runs has hold of nothing when the table is free again, and could pull for ever. So the hand lets go for one step and takes the card anew
  function grip(i, v, hold) {
    if (i.down && !hold && phase === 'play' && !v.got && !v.held && (keys ? keys.on : took)) { if (lately) i.down = false; else if (!onCard(i)) Object.assign(i, AT.card) }
    lately = i.down; return i
  }

  return {
    read(v, hold = false) { phase = v?.phase ?? ''; rest(); const on = keys ? typed(v, hold) : down || tap, i = { x: p.x, y: p.y, down: on, flick, press, keys: !!keys, touch: touch && !keys }; tap = flick = press = false; struck.clear(); return grip(i, v, hold) },
  }
}
