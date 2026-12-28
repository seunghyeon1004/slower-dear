// A phone: five of its pixels are one of CSS, and a fingertip never lies still.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fit } from '../src/screen.js'
import { input } from '../src/input.js'
import { create, AT, DT, TUNE } from '../src/rules.js'

/** A window of so many CSS px, and what the page has asked it to tell */
function browser(width, height, ratio = 1, scale = 1) {
  const heard = {}
  Object.assign(globalThis, { devicePixelRatio: ratio, innerWidth: Math.floor(width), innerHeight: Math.floor(height), visualViewport: { width: width / scale, height: height / scale, scale }, addEventListener: (sign, tell) => heard[sign] = tell })
  return heard
}

/** The picture in it: how many pixels of the screen are one of ours, and what fit() has told */
function picture(...window) {
  let told = 0; const canvas = { width: 320, height: 180, style: { width: '', height: '' } }; browser(...window); fit(/** @type {any} */ (canvas), k => told = k)
  const [w, h] = [canvas.style.width, canvas.style.height].map(parseFloat), [, , ratio = 1] = window
  assert.ok(Math.abs(w / h - 16 / 9) < 1e-6); assert.ok(Math.abs(w - 320 * told) < 1e-6); return { k: w * ratio / 320, w, h }
}

test('at the booth the picture is scaled as ever: by whole numbers of CSS px', () => {
  for (let w = 300; w < 2600; w += 37) for (let h = 150; h < 1500; h += 41) assert.equal(picture(w, h).k, Math.max(1, Math.floor(Math.min(w / 320, h / 180))))
  assert.equal(picture(1919, 1079).k, 5)
})

test('on every screen: whole pixels of the screen, inside the window, and one more would not fit', () => {
  for (const ratio of [1, 1.25, 2, 2.625, 3, 4.5]) for (const [long, short] of [[658, 320], [863, 360], [915, 412], [640, 360], [1280, 720]]) for (const [w, h] of [[long, short], [short, long]]) {
    const { k, w: wide, h: high } = picture(w, h, ratio), n = Math.round(k), what = `${w} x ${h} at ${ratio}`
    assert.ok(Math.abs(k - n) < 1e-6 && n >= 1, `${what}: ${k}`)
    if (n > 1) assert.ok(wide <= w + 0.1 && high <= h + 0.1, what)
    assert.ok(320 * (n + 1) > w * ratio || 180 * (n + 1) > h * ratio, `${what}: larger would fit`)
  }
  assert.equal(picture(658, 320, 4.5).k, 8); assert.equal(Math.round(picture(320, 658, 4.5).k), 4)        // a Galaxy: 569 CSS px wide instead of 320
})

test('a window whose CSS px have a fraction loses nothing, and two fingers do not change the picture', () => {
  assert.equal(Math.round(picture(1920 / 1.75, 1080 / 1.75, 1.75).k), 6)
  assert.equal(Math.round(picture(1920 / 1.1, 1079.99 / 1.1, 1.1).k), 6)
  assert.equal(picture(658, 320, 4.5, 2.5).k, picture(658, 320, 4.5).k)
})

const WIDE = 568.9, UNIT = 1280 / WIDE                                                                      // the Galaxy again, and one of its CSS px in the space of the rules
/** A hand on the glass or on a mouse. to(): where it is now, in CSS px of the picture. read() is the clock: one step of the rules */
function hand(pointerType, wide = WIDE) {
  const canvas = { getBoundingClientRect: () => ({ left: 44.5, top: 0, width: wide, height: wide * 9 / 16 }) }, heard = browser(658, 320, 4.5), own = input(/** @type {any} */ (canvas))
  const send = sign => (x, y, pointerId = 1) => heard[sign]({ pointerType, pointerId, button: sign === 'pointermove' ? -1 : 0, buttons: 1, clientX: x + 44.5, clientY: y, target: x < 0 || x > wide ? null : canvas })
  return { down: send('pointerdown'), to: send('pointermove'), up: send('pointerup'), read: () => own.read(null) }
}
const near = (a, x, y) => assert.ok(Math.hypot(a.x / UNIT - x, a.y / UNIT - y) < 1e-3, `${a.x / UNIT}, ${a.y / UNIT} instead of ${x}, ${y}`)

test('a finger: where it goes down is exact, trembling moves nothing she could see, and a pull draws the point along', () => {
  const f = hand('touch'); f.down(300, 270); near(f.read(), 300, 270)
  for (const wide of [3, 4]) for (let t = 0; t < 400; t++) { f.to(300 + wide * Math.cos(t * 0.7), 270 + wide * Math.sin(t * 1.1)); const i = f.read(), off = Math.hypot(i.x - 300 * UNIT, i.y - 270 * UNIT); assert.ok(off <= (wide > 3 ? TUNE.jitter / 8 : 1e-6), `${wide} px: ${off}`) }
  f.up(300, 270); assert.equal(f.read().down, false)
  f.down(300, 270); f.to(340, 270); near(f.read(), 334, 270); f.to(341, 270); near(f.read(), 335, 270); f.to(300, 270); f.to(200, 270); near(f.read(), 206, 270)
  f.up(200, 270); f.down(100, 50); near(f.read(), 100, 50); assert.equal(f.read().down, true)                  // the next press is exact again: a tap on a door
})

test('a finger that has rested may roll on: the slack lies all round it, and the point follows later without a jump', () => {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0.6, -0.8]]) {
    const f = hand('touch'), put = way => { f.to(300 + dx * way, 150 + dy * way); return f.read() }; f.down(300, 150); f.read()
    let way = 0, i = put(0); while (way < 60) i = put(way += 2)
    near(i, 300 + dx * 54, 150 + dy * 54); for (let t = 0; t < 9; t++) near(put(way), 300 + dx * 54, 150 + dy * 54)
    const lies = i; while (way < 65.9) { i = put(way += 0.025); assert.deepEqual([i.x, i.y], [lies.x, lies.y], `it has rolled on by ${way - 60} px`) }      // 1.5 px a second, for four seconds
    for (let was = i; way < 120; was = i) { i = put(way += 0.5); assert.ok(Math.hypot(i.x - was.x, i.y - was.y) <= 0.5 * 1.25 * UNIT + 1e-6, 'a jump') }
    near(i, 300 + dx * (way - 6), 150 + dy * (way - 6))                                                                 // what it had been left behind is made good
  }
})

test('however often a finger rests on its way, the point is never more than two leashes behind', () => {
  for (const go of [7, 9, 20, 60]) { const f = hand('touch', 2000); let x = 100; f.down(x, 270)
    for (let stop = 0; stop < 12; stop++) { for (let t = 0; t < 20; t++) { f.to(x += go / 20, 270); const behind = x - f.read().x * 2000 / 1280; assert.ok(behind >= 0 && behind < 12 + 1e-6, `${behind} px`) } for (let t = 0; t < 12; t++) f.read() }
  }
})

test('a slow pull is not taken for rest, sideways and upright', () => {
  for (const wide of [WIDE, WIDE / 2]) { const f = hand('touch', wide), step = TUNE.still * 1.1 * DT * wide / 1280; let x = 100, i = null, was = 0, stood = 0; f.down(x, 100)
    for (let t = 0; t < 600; t++) { f.to(x += step, 100); i = f.read(); if (t > 120 && i.x - was < TUNE.still * DT) stood++; was = i.x }
    assert.equal(stood, 0, `${wide} px wide: the point stood still in ${stood} steps`) }
})

test('a thumb that holds the phone beside the picture is not the hand at the table', () => {
  const f = hand('touch'); f.down(-30, 160, 7); let i = f.read(); assert.ok(i.press && !i.down && !i.flick)
  f.to(-28, 150, 7); f.down(300, 270); i = f.read(); near(i, 300, 270); assert.ok(i.down && !i.flick)
  f.to(-28, 100, 7); f.to(340, 270); near(f.read(), 334, 270); f.up(-28, 100, 7); assert.equal(f.read().down, true)
  f.down(-30, 160, 7); assert.equal(f.read().flick, true, 'but a tap beside the picture during a pull is the second finger')
  f.up(340, 270); assert.equal(f.read().down, false)
})

test('mouse and pen are followed to the pixel', () => {
  for (const kind of ['mouse', 'pen']) { const f = hand(kind); f.down(300, 270); for (const [x, y] of [[301, 270], [300.5, 271], [420, 30]]) { f.to(x, y); near(f.read(), x, y) } }
})

/** The first card, pulled with so many CSS px a second and back again after so many. How long it takes */
function pull(kind, speed, stroke) {
  const f = hand(kind), s = create(5), x0 = AT.card.x / UNIT, y = AT.card.y / UNIT; let t = 0, x = x0, way = 1, gone = 0, i = f.read()
  while (!s.got && t < 6) {
    if (s.phase === 'play' && s.look.at !== 'deck') {
      if (!t) f.down(x, y)
      t += DT; x += way * speed * DT; gone += speed * DT; if (gone >= stroke) { way = -way; gone = 0 }
      f.to(x, y); i = f.read()
    }
    s.step(i)
  }
  return t
}

test('a pull with a finger takes about as long as with a mouse, also back and forth', () => {
  for (const [speed, stroke, most] of [[60, 999, 0.25], [100, 999, 0.25], [160, 999, 0.25], [60, 80, 0.4], [100, 50, 0.4], [160, 30, 0.4]]) {
    const mouse = pull('mouse', speed, stroke), finger = pull('touch', speed, stroke)
    assert.ok(mouse > 1.9 && mouse < 2.4 && finger >= mouse && finger < mouse + most, `${speed} px a second, ${stroke} px: ${mouse.toFixed(2)} s and ${finger.toFixed(2)} s`)
  }
})

test('a key that is still down when the question comes answers nothing: STAY is lit, and only a new key and ENTER choose', () => {
  const heard = browser(1280, 720), canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), addEventListener: () => {} }, hand = input(/** @type {any} */ (canvas))
  const key = (sign, code) => heard[sign]({ code, repeat: false, preventDefault: () => {} }), play = { phase: 'play', got: false, held: true }, choice = { phase: 'choice' }
  key('keydown', 'ArrowRight'); let i = hand.read(play); for (let n = 0; n < 200; n++) i = hand.read(play)
  assert.ok(i.down && i.x > AT.card.x)
  for (let n = 0; n < 60; n++) { i = hand.read(choice); assert.deepEqual([i.x, i.y, i.down], [AT.stay.x, AT.stay.y, false]) }
  key('keyup', 'ArrowRight'); key('keydown', 'ArrowRight'); i = hand.read(choice); assert.deepEqual([i.x, i.down], [AT.up.x, false])
  key('keydown', 'Enter'); i = hand.read(choice); assert.deepEqual([i.x, i.down], [AT.up.x, true])
})

test('a key that is held is one press, even where it is sent again and again as if it were a new one', () => {
  const heard = browser(1280, 720), canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), addEventListener: () => {} }, hand = input(/** @type {any} */ (canvas))
  const key = (sign, code, more) => heard[sign]({ code, repeat: false, preventDefault: () => {}, ...more }), press = v => hand.read(v).press
  key('keydown', 'ArrowRight'); assert.equal(press({ phase: 'play' }), true)
  for (let n = 0; n < 20; n++) { key('keydown', 'ArrowRight'); const i = hand.read({ phase: 'choice' }); assert.deepEqual([i.press, i.x], [false, AT.stay.x]) }
  key('keyup', 'ArrowRight'); key('keydown', 'ArrowRight'); assert.equal(press({ phase: 'over' }), true)
  key('keydown', 'MetaLeft', { metaKey: true }); key('keydown', 'ArrowRight'); assert.equal(press({ phase: 'over' }), true, 'after a shortcut the key counts as let go')
})

test('a finger need not lie over the cards: it pulls from anywhere on the table right of the tangerines, but not from her, the pile or the two doors', () => {
  const heard = browser(658, 320, 4.5), wide = WIDE, canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: wide, height: wide * 9 / 16 }) }, own = input(/** @type {any} */ (canvas))
  const send = (sign, x, y, pointerType = 'touch') => heard[sign]({ pointerType, pointerId: 1, button: 0, buttons: 1, clientX: x * wide / 1280, clientY: y * wide / 1280, target: canvas })
  const at = (phase, x, y, type) => { own.read({ phase }); send('pointerdown', x, y, type); const i = own.read({ phase }); send('pointerup', x, y, type); return [Math.round(i.x), Math.round(i.y)] }
  for (const phase of ['play', 'deal']) for (const [x, y] of [[1240, 700], [1000, 640], [860, 470], [500, 710]]) assert.deepEqual(at(phase, x, y), [AT.card.x, AT.card.y], `${phase} ${x} ${y}`)
  for (const [x, y] of [[AT.card.x + 40, AT.card.y - 30], [AT.pile.x, AT.pile.y], [AT.bowl.x, AT.bowl.y], [AT.hers[0].x, AT.hers[0].y], [AT.hers[1].x, AT.hers[1].y], [AT.face.x, AT.face.y]]) assert.deepEqual(at('play', x, y), [x, y])
  for (const door of [AT.stay, AT.up, { x: 1000, y: 640 }]) assert.deepEqual(at('choice', door.x, door.y), [door.x, door.y])
  assert.deepEqual(at('play', 1000, 640, 'mouse'), [1000, 640], 'a mouse covers nothing')
  send('pointerdown', 1000, 640); assert.equal(own.read({ phase: 'play' }).touch, true); send('pointerup', 1000, 640); send('pointerdown', 1000, 640, 'mouse'); assert.equal(own.read({ phase: 'play' }).touch, false, 'the small hand of the lesson goes aside for a finger only'); send('pointerup', 1000, 640, 'mouse')
  // and it pulls there as it does on the deck
  const s = create(1); let n = 0; own.read(s); while (s.phase !== 'play') s.step(own.read(s)); send('pointerdown', 1150, 650)
  while (!s.got && n++ < 400) { send('pointermove', 1150 + 80 * Math.sin(n / 12), 650); s.step(own.read(s)) }
  assert.ok(s.got && n < 200, `${n} steps`)
})

test('a hand that was laid down while a film ran takes the card as soon as the table is free: with a key, a mouse and a thumb', () => {
  for (const way of ['key', 'mouse', 'touch']) for (let early = 1; early <= 90; early += 11) {
    const heard = browser(1280, 720), canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), addEventListener: () => {} }, own = input(/** @type {any} */ (canvas)), s = create(1)
    const key = sign => heard[sign]({ code: 'ArrowRight', repeat: false, preventDefault: () => {} }), send = (sign, x) => heard[sign]({ pointerType: way, pointerId: 1, button: sign === 'pointermove' ? -1 : 0, buttons: 1, clientX: x, clientY: 620, target: canvas })
    while (s.phase !== 'play') s.step(own.read(s))
    const seen = { phase: 'play', got: false, held: false }; own.read(seen); if (way === 'key') key('keydown'); else send('pointerdown', 700)
    const go = n => way === 'key' || send('pointermove', 700 + 90 * Math.sin(n / 12))
    for (let n = 0; n < early; n++) { go(n); own.read(seen) }                                      // the film: the rules stand still
    let n = 0; while (!s.held && n++ < 9) { go(early + n); s.step(own.read(s)) }
    assert.ok(s.held && n <= 2, `${way}, ${early} steps early: ${n}`)
    while (!s.got && n++ < 400) { go(early + n); s.step(own.read(s)) }
    assert.ok(s.got, `${way}, ${early} steps early: no nine`)
  }
})

test('a mouse button that comes up lets go of the card at once, also when the window has lost its focus meanwhile, or when the other button was still down as it went down', () => {
  const start = () => { const heard = browser(1280, 720), canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) }, own = input(/** @type {any} */ (canvas))
    return { heard, down: () => own.read(null).down, mouse: (sign, button, buttons) => heard[sign]({ pointerType: 'mouse', pointerId: 1, button, buttons, clientX: 640, clientY: 620, target: canvas }) } }
  const a = start(); a.mouse('pointerdown', 0, 1); assert.equal(a.down(), true); a.heard.blur(); assert.equal(a.down(), false)
  a.mouse('pointermove', -1, 1); assert.equal(a.down(), true); a.mouse('pointerup', 0, 0); assert.equal(a.down(), false, 'after a lost focus')
  const b = start(); b.mouse('pointerdown', 2, 2); b.mouse('pointermove', 0, 3); b.mouse('pointermove', 2, 1); assert.equal(b.down(), true)   // a flick, and the card before the flicking finger is up. A second button sends no pointerdown
  b.mouse('pointerup', 0, 0); assert.equal(b.down(), false, 'after a flick')
})
