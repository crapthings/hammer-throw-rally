import { CylinderGeometry } from '@pixi/3d'
import { TRAMPOLINE_HEIGHT } from './course.js'

const ink = 0x283d55
const cream = 0xfff1cf
const coral = 0xe35339
const gold = 0xffc04e
const mint = 0x5dc8b4

export function createCourseModels(model, mesh) {
  const disc = new CylinderGeometry({ radiusTop: 0.5, radiusBottom: 0.5, height: 1, radialSegments: 12 })
  function cylinder(parent, color, x, y, z, diameter, depth) {
    const piece = mesh(color, x, y, z, diameter, depth, diameter, disc)
    piece.rotation.x = Math.PI / 2
    parent.addChild(piece)
    return piece
  }

  function coin(parent, low) {
    const body = model(parent, [])
    cylinder(body, 0xb76526, 0, 0, 0, 0.64, 0.115)
    cylinder(body, low ? 0xffed9a : 0xffd357, 0, 0, 0, 0.59, 0.14)
    cylinder(body, low ? 0xefa63e : 0xe48822, 0, 0, 0, 0.448, 0.16)
    cylinder(body, low ? 0xffd370 : 0xffb32e, 0, 0, 0, 0.38, 0.17)
    model(body, [
      [cream, 0, 0, 0, 0.069, 0.32, 0.19],
      [cream, 0, 0, 0, 0.264, 0.068, 0.198],
    ])
    const gleam = model(body, [
      [0xfff9dd, -0.17, 0.18, 0, 0.115, 0.054, 0.157],
      [0xfff9dd, -0.211, 0.133, 0, 0.045, 0.055, 0.158],
    ])
    const center = mesh(cream, 0, 0, 0, 0.135, 0.135, 0.21)
    center.rotation.z = Math.PI / 4
    body.addChild(center)
    return { body, gleam }
  }

  function rocket(parent) {
    const body = model(parent, [
      [cream, -0.03, 0, 0, 0.78, 0.43, 0.40],
      [coral, 0.415, 0, 0, 0.20, 0.40, 0.38],
      [coral, 0.557, 0, 0, 0.105, 0.26, 0.26],
      [gold, 0.64, 0, 0, 0.075, 0.105, 0.12],
      [ink, -0.46, 0, 0, 0.13, 0.32, 0.31],
      [0x5e8095, -0.56, 0, 0, 0.095, 0.39, 0.35],
      [gold, -0.285, 0, 0, 0.085, 0.445, 0.418],
      ...[-1, 1].flatMap(s => [
        [coral, -0.35, s * 0.235, 0, 0.28, 0.16, 0.29],
        [coral, -0.45, s * 0.34, 0, 0.15, 0.105, 0.26],
        [cream, 0.04, 0.067, s * 0.257, 0.062, 0.047, 0.035],
      ]),
    ])
    cylinder(body, ink, 0.08, 0.024, 0, 0.29, 0.45)
    cylinder(body, 0x56bbd2, 0.08, 0.024, 0, 0.19, 0.48)
    return body
  }

  return {
    rocket,
    // Share the visible coins across the full course and successive restarts.
    coinRenderer(parent) {
      const pools = { low: [], high: [] }
      return (coins, center, size, time) => {
        const used = { low: 0, high: 0 }
        coins.forEach(({ taken, x, y, lane }, i) => {
          if (taken || Math.abs(x - center) > size + 1) return
          const item = pools[lane][used[lane]++] ??= coin(parent, lane === 'low')
          const angle = time * 4 + i * 0.4
          item.body.visible = true
          item.body.position.set(x, -y, 0)
          item.body.rotation.y = angle
          item.gleam.visible = Math.abs(Math.cos(angle)) > 0.74
        })
        for (const lane of ['low', 'high']) {
          const pool = pools[lane]
          for (let i = used[lane]; i < pool.length; i++) pool[i].body.visible = false
        }
      }
    },
    boostedRocket(parent) {
      const body = rocket(parent)
      const plume = model(body, [
        [0xf07932, -0.21, 0, 0, 0.44, 0.28, 0.25],
        [gold, -0.52, 0, 0, 0.31, 0.16, 0.16],
        [cream, -0.163, 0, 0, 0.32, 0.125, 0.268],
        [coral, -0.72, 0, 0, 0.16, 0.08, 0.07],
      ])
      plume.position.x = -0.60
      const sparks = Array.from({ length: 7 }, (_, i) => {
        const puff = mesh([cream, gold, 0xe4d6bf][i % 3], 0, 0, 0, 1, 1, 1)
        body.addChild(puff)
        return puff
      })
      return (active, pose, vx, vy, time) => {
        body.visible = active
        if (!active) return
        body.position.set(pose.x, pose.y, pose.z)
        body.rotation.z = Math.atan2(-vy, vx)
        plume.scale.x = 0.93 + 0.23 * Math.sin(time * 56)
        sparks.forEach((puff, i) => {
          const t = (time * 3.5 + i / sparks.length) % 1
          const side = i % 2 ? 1 : -1
          const size = 0.135 * (1 - t)
          puff.position.set(-0.96 - t * 1.28, side * (0.09 + 0.31 * t) * Math.sin(i * 4 + time * 5), -0.18)
          puff.scale.set(size * 1.6, size, size)
        })
      }
    },
  }
}

export function createTrampoline(parent, model, pad) {
  const { width, x } = pad
  const frame = model(parent, [
    [ink, 0, 0.02, 0, width, 0.04, 2.16],
    ...[-1, 1].flatMap(s => [
      [mint, 0, 0.105, s * 0.975, width - 0.50, 0.11, 0.20],
      [gold, s * (width / 2 - 0.125), 0.10, 0, 0.25, 0.12, 2.16],
      [ink, s * (width / 2 - 0.125), 0.168, 0, 0.065, 0.018, 1.85],
    ]),
  ])
  frame.position.x = x
  const span = (width - 0.50) / 11
  const strips = Array.from({ length: 11 }, (_, i) => {
    const n = i - 5
    const strip = model(frame, [
      [i % 2 ? 0x344574 : 0x3c5381, 0, -0.028, 0, span, 0.056, 1.68],
      [cream, 0, -0.026, 0.91, 0.066, 0.044, 0.19],
      ...(Math.abs(n) <= 2 ? [[gold, 0, 0.008, Math.abs(n) * 0.35 - 0.43, span, 0.018, 0.40]] : []),
    ])
    const spring = model(frame, [[ink, 0, 0.04, 0, 0.15, 0.08, 0.032]])
    spring.position.set(n * span, 0.04, 1.078)
    const coil = model(spring, [[cream, 0, 0, 0, 0.035, 0.086, 0.017]])
    coil.position.set(0, 0.04, 0.024)
    coil.rotation.z = i % 2 ? -0.62 : 0.62
    strip.position.x = n * span
    return { strip, spring }
  })
  return (center, size, time) => {
    frame.visible = Math.abs(x - center) < size + width
    if (!frame.visible) return
    const age = time - pad.lastBounce
    const flex = age < 0.52 ? Math.sin(age * 30) * Math.exp(-7 * age) * 0.126 : 0
    strips.forEach(({ strip, spring }, i) => {
      const compression = flex * (1 - ((i - 5) / 5.5) ** 2)
      strip.position.y = TRAMPOLINE_HEIGHT - compression
      spring.scale.y = Math.max(0.1, 1 - compression / 0.08)
    })
  }
}

export function createPit(parent, model, { x, width }) {
  const inside = width - 0.36
  const pieces = [
    [0x734f48, 0, -0.675, -2.8, inside, 1.35, 0.3],
    [0x4c3c44, 0, -1.49, 0, inside, 0.16, 5.92],
    [0x98614b, 0, -0.24, -2.59, inside, 0.48, 0.15],
    [0x533e43, 0, -1.20, -2.54, inside, 0.42, 0.26],
  ]
  for (let i = 0; i < 7; i++) {
    const dx = (i - 3) * inside / 7
    pieces.push(
      [i % 2 ? 0xb77b59 : 0x8a5749, dx, -0.44 - (i * 3 % 5) * 0.085, -2.43, inside / 8, 0.115, 0.16],
      [i % 2 ? 0x926956 : 0x775852, dx, -1.36, (i % 2) * 0.95 - 1.85, 0.23, 0.12 + i % 3 * 0.062, 0.28],
    )
  }
  for (const s of [-1, 1]) {
    const edge = s * width / 2
    pieces.push(
      [0xa76d50, edge - s * 0.09, -0.67, 0, 0.18, 1.34, 5.96],
      [0xd79a65, edge - s * 0.09, -0.145, 0, 0.19, 0.27, 6.01],
      [0x75504a, edge - s * 0.09, -1.21, 0, 0.185, 0.41, 6.02],
      [ink, edge + s * 0.185, 0.021, 0, 0.36, 0.042, 5.94],
      [0x669051, edge + s * 0.49, 0.085, -2.44, 0.12, 0.17, 0.16],
      [0x94b756, edge + s * 0.64, 0.14, -2.50, 0.12, 0.28, 0.15],
      [0x709955, edge + s * 0.80, 0.065, -2.35, 0.16, 0.13, 0.14],
      [0xd39462, edge - s * 0.36, -0.21, -2.42, 0.12, 0.40, 0.12],
      [0xd39462, edge - s * 0.50, -0.42, -2.42, 0.16, 0.11, 0.13],
    )
    for (let i = -1; i <= 1; i++) pieces.push([gold, edge + s * 0.185, 0.047, i * 2, 0.365, 0.021, 0.97])
  }
  const pit = model(parent, pieces)
  pit.position.x = x
  return pit
}
