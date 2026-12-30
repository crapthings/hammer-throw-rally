import { Container3D, IcosahedronGeometry, Material3D, Mesh3D, TorusGeometry } from '@pixi/3d'
import { COURSE } from './course.js'

export function createHammer(root, model, mesh, palette) {
  const { radius } = COURSE
  const steel = 0x91b0bf
  const brass = 0xffb64f
  const ball = model(root, [
    [palette.paper, -0.091, 0.093, 0.157, 0.056, 0.076, 0.036],
    [steel, -0.048, 0.138, 0.152, 0.044, 0.035, 0.027],
  ])
  // Keep the specular fleck on the lit side as the seam and rivets rotate.
  const shell = new Material3D({
    baseColor: 0x25435e, metallic: 0.45, roughness: 0.38,
    emissive: { color: 0xff5814, strength: 0 },
  })
  const rotor = new Container3D()
  ball.addChild(rotor)
  rotor.addChild(new Mesh3D({ geometry: new IcosahedronGeometry({ radius, detail: 1 }), material: shell }))
  const seam = mesh(steel, 0, 0, 0, 1, 1, 1,
    new TorusGeometry({ radius: radius - 0.009, tube: 0.018, radialSegments: 6, tubularSegments: 16 }))
  rotor.addChild(seam)
  for (const x of [-0.12, 0, 0.12]) {
    rotor.addChild(mesh(brass, x, 0, Math.sqrt(radius ** 2 - x ** 2) + 0.008, 0.043, 0.049, 0.034))
  }

  const chain = new Container3D()
  root.addChild(chain)
  const ring = new TorusGeometry({ radius: 0.044, tube: 0.02, radialSegments: 6, tubularSegments: 10 })
  const links = Array.from({ length: 24 }, (_, i) => {
    const joint = new Container3D()
    chain.addChild(joint)
    const link = mesh(i % 2 ? palette.ink : 0x537995, 0, 0, 0, 1, 1, 1.13, ring)
    joint.addChild(link)
    link.rotation.z = i % 2 ? Math.PI / 2 : 0
    if (i % 2 === 0) joint.addChild(mesh(steel, 0.042, 0, 0, 0.025, 0.031, 0.054))
    return joint
  })
  const socket = model(chain, [
    [palette.ink, 0, 0, radius, 0.16, 0.15, 0.09],
    [brass, 0, 0, radius + 0.043, 0.135, 0.135, 0.044],
    [steel, 0, 0, radius + 0.092, 1.37, 1.37, 1.39, ring],
  ])

  const wake = new Container3D()
  ball.addChild(wake)
  const bow = new Container3D()
  wake.addChild(bow)
  bow.rotation.z = -1.12
  const wave = mesh(palette.paper, 0, 0, 0, 1, 1, 1,
    new TorusGeometry({ radius: 0.31, tube: 0.015, arc: 2.24, radialSegments: 5, tubularSegments: 12 }))
  wave.rotation.x = -Math.PI / 2
  bow.addChild(wave)
  const streaks = Array.from({ length: 6 }, (_, i) => {
    const line = mesh(i < 2 ? brass : palette.paper, 0, 0, 0, 1, 0.035, 0.032)
    wake.addChild(line)
    return line
  })
  const arcs = Array.from({ length: 8 }, (_, i) => {
    const bolt = mesh(i % 2 ? 0xfff9ce : 0xffcc3d, 0, 0, 0, 1, 0.04, 0.04)
    ball.addChild(bolt)
    return bolt
  })

  function draw({ pose, charging, throwing, boosted, sweet, power, spin, vx, vy, launchTime, time, visible, finished, sink = 0 }) {
    chain.visible = visible && !finished
    ball.visible = visible && !boosted
    socket.visible = ball.visible && chain.visible
    if (!ball.visible) return
    const { x, y, z } = pose
    ball.position.set(x, y, z)
    ball.scale.set(1 - sink, 1 - sink, 1 - sink)
    socket.position.set(x, y, z)
    const speed = throwing ? Math.hypot(vx, vy) : 0
    const rush = Math.max(0, Math.min(1, (speed - 15) / 33))
    const flare = sweet && throwing ? Math.max(0, 1 - launchTime / 0.38) : 0
    const wakeLength = rush * (0.72 + 0.35 * power + 0.5 * flare)
    const charge = charging ? power : throwing ? power * Math.max(0, 1 - Math.max(0, launchTime - 0.42) / 1.6) : 0
    rotor.rotation.z = -0.55 + (finished ? (COURSE.hole - x) / radius : charging ? spin : throwing ? -x * 0.34 : 0)
    shell.emissive.strength = Math.max(0, Math.min(0.78, (charge - 0.85) * 0.88)) * (0.92 + 0.08 * Math.sin(time * 26))

    wake.visible = rush > 0
    if (wake.visible) {
      wake.rotation.z = Math.atan2(-vy, vx)
      bow.visible = rush > 0.70 || flare > 0.1
      bow.scale.set(1 + 0.075 * Math.sin(time * 24))
      streaks.forEach((line, i) => {
        const t = (time * 4.5 + i * 0.382) % 1
        const side = i % 2 ? -1 : 1
        line.scale.x = wakeLength * (0.004 + 0.90 * Math.sin(t * Math.PI))
        line.position.set(-0.18 - line.scale.x / 2 - t * wakeLength, side * (0.16 + i * 0.05 + t * 0.10), -0.16)
      })
    }
    const beat = Math.floor(time * 14)
    arcs.forEach((bolt, i) => {
      bolt.visible = charge >= 1.5
      if (!bolt.visible) return
      const step = i % 4
      const start = beat * 0.87 + (i < 4 ? 0 : Math.PI) + step * 0.51
      const a = step % 2 ? 0.38 : 0.246
      const b = step % 2 ? 0.246 : 0.38
      const ax = Math.cos(start) * a
      const ay = Math.sin(start) * a
      const bx = Math.cos(start + 0.51) * b
      const by = Math.sin(start + 0.51) * b
      bolt.position.set((ax + bx) / 2, (ay + by) / 2, 0)
      bolt.rotation.z = Math.atan2(by - ay, bx - ax)
      bolt.scale.x = Math.hypot(bx - ax, by - ay) + 0.016
    })
  }
  return { chain, links, socket, draw }
}
