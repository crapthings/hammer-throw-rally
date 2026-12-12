import { createLandmarks } from './landmarks.js'
import { createRailway } from './railway.js'
import { createFestival } from './festival.js'
import { Container, Graphics } from 'pixi.js'

// Artwork grid: 16 pixels per world metre, with the running surface at y = 0.
export function createRiverbank(stage, length) {
  let seed = 17
  function random(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor(seed / 4294967296 * n)
  }
  const layers = []
  function layer(speed, lift, g = new Graphics()) {
    stage.addChild(g)
    layers.push({ g, speed, lift })
    return g
  }
  const box = (g, x, y, w, h, color) => g.rect(x, y, w, h).fill(color)
  const poly = (g, points, color) => g.poly(points).fill(color)
  const end = Math.ceil(length * 16)
  // The upper sky also covers high shots where the river is below the frame.
  const sky = layer(0.055, 0.14)
  const mix = (a, b, t) => {
    const channel = shift => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t)
    return (channel(16) << 16) | (channel(8) << 8) | channel(0)
  }
  box(sky, -800, -1800, end + 1600, 1900, 0x80b6df)
  for (let i = 0; i < 88; i++) {
    box(sky, -800, -220 + i * 2, end + 1600, 2, mix(0x80b6df, 0xffedda, (i / 87) ** 1.65))
  }
  box(sky, -800, -44, end + 1600, 144, 0xffedda)
  const sun = layer(0.008, 0.14)
  for (const [r, color] of [[22, 0xfff4cf], [17, 0xfff6d8], [13, 0xfff7da]]) {
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.round(Math.sqrt(r * r - dy * dy))
      sun.rect(-dx, dy, dx * 2 + 1, 1)
    }
    sun.fill({ color, alpha: r === 13 ? 1 : 0.19 })
  }
  const clouds = layer(0.105, 0.19)
  function cloud(x, y, w) {
    const shadow = 0xdce9e9
    const light = 0xfff9eb
    box(clouds, x + 5, y - 2, w - 8, 4, shadow)
    box(clouds, x, y - 4, w, 4, light)
    for (let i = 0; i < 5; i++) {
      const dx = Math.floor(w * (0.10 + i * 0.145))
      const h = Math.round((0.22 - Math.abs(i - 2) * 0.06) * w) + random(5)
      box(clouds, x + dx, y - h, Math.ceil(w * 0.2), h - 2, light)
    }
    box(clouds, x - 9, y - 1, 13, 1, light)
    box(clouds, x + w + 4, y - 2, 8, 2, light)
    box(clouds, x + w - 12, y + 4, 9, 1, shadow)
  }
  for (let x = -350; x < end * 0.105 + 950; x += 100 + random(70)) {
    cloud(x, -107 - random(35), 41 + random(33))
    cloud(x + 68, -173 - random(48), 31 + random(38))
    cloud(x + 21, -259 - random(72), 55 + random(49))
  }
  const hills = layer(0.19, 0.28)
  for (let band = 0; band < 3; band++) {
    const contour = [-800, 15]
    for (let x = -800; x < end * 0.19 + 1000; x += 3) {
      const y = Math.round(-73 + band * 16 + 10 * Math.sin(x / 51 + band * 2)
        + 5 * Math.sin(x / 19 + band) + 1.6 * Math.sin(x / 6) + random(2))
      contour.push(x, y, x + 3, y)
    }
    contour.push(contour.at(-2), 15)
    poly(hills, contour, [0xb1cad7, 0x91b6c7, 0x79a6af][band])
  }
  const farBank = layer(0.24, 0.33)
  box(farBank, -800, -32, end + 1600, 16, 0x6f9e96)
  for (let x = -500; x < end * 0.24 + 800; x += 7 + random(10)) {
    const y = -34 - random(7)
    const green = [0x78a49a, 0x8eb19c, 0x6f9e96][random(3)]
    box(farBank, x, y, 15, -29 - y, green)
    box(farBank, x + 3, y - 3, 8, 3, green)
  }
  const drawLandmarks = createLandmarks(layer, length)
  const riverside = layer(0.36, 0.45, new Container())
  const water = new Graphics()
  riverside.addChild(water)
  box(water, -800, -26, end + 1600, 200, 0x65aabd)
  box(water, -800, -29, end + 1600, 3, 0xacc098)
  box(water, -800, -26, end + 1600, 2, 0xd6e2ce)
  box(water, -800, -24, end + 1600, 6, 0x91cad8)
  box(water, -800, -18, end + 1600, 8, 0x76b9ce)
  const ripples = new Graphics()
  riverside.addChild(ripples)
  for (let x = -500; x < end * 0.36 + 800; x += 4 + random(8)) {
    const y = -24 + random(20)
    box(ripples, x, y, 2 + random(10), 1, random(3) ? 0xc4e8e8 : 0x5f9eb8)
    if (random(3) === 0) box(ripples, x + 2, y + 2, 3, 1, 0xf9f6dd)
  }
  const drawRailway = createRailway(riverside, end * 0.36, random)
  const drawFestival = createFestival(layer, random)
  return (center, startCenter, scale, ground, lift, time, viewportWidth, flyby, reset, celebrating) => {
    const scroll = (center - startCenter) * 16
    const width = viewportWidth / scale
    drawLandmarks(scroll, width, time)
    drawFestival(scroll, width, center, time, flyby, reset, celebrating)
    drawRailway(scroll * 0.36, width, time)
    ripples.x = Math.round(2 * Math.sin(time * 1.4))
    ripples.alpha = 0.72 + 0.22 * Math.sin(time * 1.8)
    for (const {g,speed,lift: vertical} of layers) {
      g.scale.set(scale)
      const offset = g === clouds ? 12 * Math.sin(time * 0.055) : g === sun ? width * 0.60 : 0
      const altitude = g === sun ? -112 : 0
      g.position.set(Math.round((offset - scroll * speed) * scale), Math.round(ground + lift * vertical + altitude * scale))
    }
  }
}
