// A phone: five of its pixels are one of CSS, and a fingertip never lies still.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fit } from '../src/screen.js'
import { input } from '../src/input.js'
import { create, AT, DT } from '../src/rules.js'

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
/** A hand on the glass or on a mouse. to(): where it is now, in CSS px of the picture */
function hand(pointerType) {
  const canvas = { getBoundingClientRect: () => ({ left: 44.5, top: 0, width: WIDE, height: WIDE * 9 / 16 }) }, heard = browser(658, 320, 4.5), own = input(/** @type {any} */ (canvas))
  const send = sign => (x, y, pointerId = 1) => heard[sign]({ pointerType, pointerId, button: sign === 'pointermove' ? -1 : 0, buttons: 1, clientX: x + 44.5, clientY: y, target: x < 0 || x > WIDE ? null : canvas })
  return { down: send('pointerdown'), to: send('pointermove'), up: send('pointerup'), read: () => own.read(null) }
}
const near = (a, x, y) => assert.ok(Math.hypot(a.x / UNIT - x, a.y / UNIT - y) < 1e-3, `${a.x / UNIT}, ${a.y / UNIT} instead of ${x}, ${y}`)

test('a finger: where it goes down is exact, trembling moves nothing, and a pull draws the point along', () => {
  const f = hand('touch'); f.down(300, 270); near(f.read(), 300, 270)
  for (let t = 0; t < 400; t++) { f.to(300 + 4 * Math.cos(t * 0.7), 270 + 4 * Math.sin(t * 1.1)); near(f.read(), 300, 270) }
  f.to(340, 270); near(f.read(), 334, 270); f.to(341, 270); near(f.read(), 335, 270)
  // Where a pull stops the leash is tight on that side: the first trembling still draws, and then the point lies still
  const shake = (from, to) => { for (let t = from; t < to; t++) { f.to(341 + 4 * Math.cos(t * 0.7), 270 + 4 * Math.sin(t * 1.1)); f.read() } return f.read() }
  const early = shake(0, 27), late = shake(27, 400); assert.ok(Math.hypot(late.x - early.x, late.y - early.y) < UNIT, 'less than one of its px after the 0.45 s one has to stop')
  f.to(300, 270); f.to(200, 270); near(f.read(), 206, 270); f.up(200, 270); assert.equal(f.read().down, false)
  f.down(100, 50); near(f.read(), 100, 50); assert.equal(f.read().down, true)                                  // the next press is exact again: a tap on a door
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
