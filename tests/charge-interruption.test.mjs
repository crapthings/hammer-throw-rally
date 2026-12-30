import test from 'node:test'
import assert from 'node:assert/strict'
import { mountGame } from '../src/game.js'

function setup(t) {
  const surface = () => ({
    addEventListener(name, handler) { this[name] = handler },
    removeEventListener(name) { delete this[name] },
  })
  let tick, state
  globalThis.window = surface()
  globalThis.requestAnimationFrame = callback => { tick = callback }
  globalThis.cancelAnimationFrame = () => {}
  const canvas = {
    ...surface(), getBoundingClientRect: () => ({ top: 0, height: 400 }),
    hasPointerCapture: () => false, setPointerCapture() {},
  }
  const game = mountGame(canvas, next => { state = next }, () => false)
  t.after(() => {
    game.destroy()
    delete globalThis.window
    delete globalThis.requestAnimationFrame
    delete globalThis.cancelAnimationFrame
  })
  const pointer = { pointerType: 'mouse', pointerId: 1, button: 0, clientY: 200, preventDefault() {} }
  return { canvas, pointer, game, state: () => state, advance: ms => tick(ms) }
}

test('losing the active pointer during the tutorial allows a free retry', t => {
  const { canvas, pointer, state, advance } = setup(t)
  canvas.pointerdown(pointer)
  window.pointerup(pointer)
  canvas.pointerdown({ ...pointer, isPrimary: false, pointerId: 2 })
  assert.equal(state().phase, 'ready')
  canvas.pointerdown(pointer)
  for (let ms = 0; ms <= 1500; ms += 20) advance(ms)
  assert.equal(state().sweet, true)
  canvas.lostpointercapture({ pointerId: 2 })
  assert.equal(state().phase, 'charging')
  canvas.lostpointercapture(pointer)
  window.pointerup(pointer)
  assert.equal(state().phase, 'ready')
  assert.equal(state().power, 0)
  assert.equal(state().sweet, false)
  assert.equal(state().strokes, 0)
  assert.equal(state().tip, 'guideAim')
  assert.equal(state().aimConfirmed, true)
})

test('normal play survives mouse capture loss and releases once', t => {
  const { canvas, pointer, game, state, advance } = setup(t)
  game.skipGuide()
  canvas.pointerdown(pointer)
  advance(0)
  advance(50)
  canvas.lostpointercapture(pointer)
  const power = state().power
  advance(100)
  assert.ok(state().power > power)
  window.pointerup(pointer)
  window.mouseup(pointer)
  assert.equal(state().phase, 'flying')
  assert.equal(state().strokes, 1)
})

test('window blur and pointer cancellation silently discard the throw', t => {
  const { canvas, pointer, state } = setup(t)
  canvas.pointerdown(pointer)
  for (const interrupt of [window.blur, window.pointercancel]) {
    canvas.pointerdown(pointer)
    interrupt(pointer)
    window.pointerup(pointer)
    assert.equal(state().phase, 'ready')
    assert.equal(state().notice, '')
    assert.equal(state().strokes, 0)
  }
})
