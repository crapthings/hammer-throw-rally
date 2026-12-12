import { station } from './landmarks.js'
import { Graphics } from 'pixi.js'

// All distances are in the river layer's artwork pixels, including off-screen travel.
const spacing = 260
const speed = 12
const bridgeWidth = 112
const trainWidth = 49

function box(g, x, y, w, h, color) {
  g.rect(x, y, w, h).fill(color)
}

function trainArt(stripe) {
  const g = new Graphics()
  box(g, 0, -33, trainWidth, 1, 0x425e73)
  for (const x of [0, 25]) {
    box(g, x, -40, 24, 7, 0xffedcf)
    box(g, x + 1, -41, 22, 1, 0x748a94)
    box(g, x, -35, 24, 2, stripe)
    for (let i = 0; i < 5; i++) box(g, x + 1 + i * 5, -39, 3, 3, 0x50758e)
    for (const dx of [3, 18]) box(g, x + dx, -33, 3, 1, 0x364d61)
  }
  box(g, 0, -35, 1, 1, 0xa54440)
  box(g, trainWidth - 2, -35, 2, 1, 0xffec93)
  return g
}

export function createRailway(water, end, random) {
  const supports = new Graphics()
  const foreground = new Graphics()
  water.addChild(supports)
  let edge = -800
  function embankment(right) {
    // Keep platforms on solid ground and locked to the track during parallax.
    for (const metres of [540, 1050]) {
      const target = Math.round(metres * 16 * 0.36 + 175)
      if (target >= edge && target < right + bridgeWidth && target - 175 < end) {
        station(supports, Math.max(edge + 56, Math.min(right - 56, target)), metres === 1050)
      }
    }
    const length = right - edge
    box(supports, edge, -32, length, 6, 0x779d8b)
    box(supports, edge, -30, length, 2, 0x95b691)
    box(supports, edge, -27, length, 1, 0xbac7a5)
  }
  for (let x = 143; x < end + 600; x += 332 + random(174)) {
    embankment(x)
    edge = x + bridgeWidth
    box(supports, x, -32, bridgeWidth, 4, 0x52768a)
    for (let i = 0; i < 5; i++) {
      const p = x + i * 28
      box(supports, p - 2, -28, 5, 10, 0xa8b1a2)
      box(supports, p - 3, -28, 7, 3, 0x83999a)
      box(supports, p + 1, -25, 2, 7, 0x819899)
      box(supports, p - 3, -20, 7, 2, 0x72949a)
      box(supports, p - 5, -18, 11, 1, 0xd5e5d7)
      box(supports, p - 4, -17, 9, 1, 0x659fb3)
      box(supports, p - 2, -16, 5, 1, 0x5a9eb5)
      if (i === 4) continue
      supports.moveTo(p, -31).lineTo(p + 8, -41).lineTo(p + 20, -41).lineTo(p + 28, -31)
        .stroke({ color: 0x618598, width: 2 })
      supports.moveTo(p + 8, -40).lineTo(p + 14, -32).lineTo(p + 20, -40)
        .stroke({ color: 0x79969e, width: 1 })
      box(supports, p + 8, -42, 12, 1, 0x9ab1af)
      for (const dx of [8, 20]) box(supports, p + dx, -41, 1, 9, 0x668da0)
    }
    // The short hedges obscure only the wheels, leaving the train visible at both ends.
    for (const side of [-1, 1]) {
      const left = side < 0 ? x - 23 : edge
      box(foreground, left, -33, 23, 5, 0x72998b)
      box(foreground, left + 3, -35, 12, 4, 0x86ad91)
      box(foreground, left + 6, -36, 6, 2, 0x9dbc99)
    }
  }
  embankment(end + 1200)
  box(supports, -800, -32, end + 2000, 1, 0x425e73)

  // Every bridge shares one timetable. The camera selects visible train indices,
  // but never sets their world positions or their colours.
  const trains = [trainArt(0xd97355), trainArt(0x428e94)]
  const fleet = []
  water.addChild(foreground)
  return (left, width, time) => {
    const offset = 168 + Math.floor(time * speed)
    const first = Math.ceil((left - trainWidth - offset) / spacing)
    const last = Math.floor((left + width - offset) / spacing)
    const count = last - first + 1
    for (let i = 0; i < count; i++) {
      const index = first + i
      const context = trains[Math.abs(index % trains.length)].context
      if (!fleet[i]) {
        fleet[i] = new Graphics(context)
        water.addChildAt(fleet[i], water.getChildIndex(foreground))
      }
      const train = fleet[i]
      train.visible = true
      if (train.context !== context) train.context = context
      train.x = offset + index * spacing
    }
    for (let i = count; i < fleet.length; i++) fleet[i].visible = false
  }
}
