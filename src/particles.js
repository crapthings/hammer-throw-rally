import { Container, Graphics, Text } from 'pixi.js'

export function createParticles(stage) {
  const layer = new Container()
  stage.addChild(layer)
  const particles = []
  function burst(kind, x, y, speed = 6) {
    const blood = kind === 'bird'
    const spring = kind === 'trampoline'
    const fire = kind === 'explosion' || kind === 'rocket'
    const count = fire ? 40 : blood ? 32 : Math.min(24, 6 + Math.round(speed))
    for (let i = 0; i < count; i++) {
      const feather = blood && i % 4 === 0
      const color = spring ? (i % 2 ? 0xffd369 : 0x6bc9bd) : fire ? [0xffd363, 0xe89147, 0xe45c43, 0x626575][i % 4] : blood ? (feather ? 0xf4f0e2 : [0xbb373b, 0xd94b45, 0x7f2837][i % 3]) : [0xd9c6a4, 0xebd7b5, 0xc4ad8a][i % 3]
      const graphic = new Graphics().rect(-0.5, -0.5, feather ? 2 : 1, 1).fill(color)
      layer.addChild(graphic)
      const angle = Math.random() * Math.PI * 2
      const energy = fire ? 2 + Math.random() * 11 : blood ? 2 + Math.random() * Math.min(9, speed * 0.3) : 0.8 + Math.random() * Math.min(5, speed * 0.28)
      particles.push({
        graphic, x, y, vx: Math.cos(angle) * energy,
        vy: blood || fire ? Math.sin(angle) * energy : -Math.abs(Math.sin(angle) * energy) - 0.4,
        age: 0, life: 0.45 + Math.random() * (feather ? 1.3 : 0.55),
        size: blood ? 0.04 + Math.random() * 0.06 : 0.07 + Math.random() * 0.11,
        gravity: feather ? 1.5 : blood || fire ? 11 : 0.8, dust: !blood && !fire,
      })
    }
    while (particles.length > 260) particles.shift().graphic.destroy()
  }
  function firework(x, y, grade, side) {
    const color = grade === 'perfect' ? 0xffb62e : side < 0 ? 0xe85178 : 0x3683ed
    for (let i = 0; i < 24; i++) {
      const angle = i * Math.PI / 12
      const speed = i % 2 ? 3.6 : 5.8
      const graphic = new Graphics()
      if (i % 4 === 0) {
        graphic.star(0, 0, 5, 1, 0.5).fill(0xffdc59).stroke({ color: 0x9f521c, width: 0.12 })
      } else {
        graphic.rect(-0.22, -0.86, 0.44, 1.72).fill(i % 2 ? 0xfff5ce : color)
        graphic.rotation = angle + Math.PI / 2
      }
      layer.addChild(graphic)
      particles.push({
        graphic, x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.9,
        gravity: 4, size: i % 4 === 0 ? 0.21 : 0.16, life: 0.9, age: 0, spark: true,
      })
    }
  }
  function confetti({ x, y, grade }, halfWidth) {
    const colors = [0xffcd50, 0xe55450, 0x54a4bf, 0xfff1d1, 0xf58ba2]
    const count = grade === 'perfect' ? 100 : grade === 'great' ? 68 : 42
    for (let i = 0; i < count; i++) {
      const graphic = new Graphics().rect(-0.5, -0.9, 1, 1.8).fill(colors[i % colors.length])
      layer.addChild(graphic)
      const speed = 3 + (i * 17 % 23) * 0.45
      const side = i % 2 ? 1 : -1
      const cannon = grade === 'perfect' ? side * Math.min(halfWidth * 0.77, 6) : 0
      particles.push({
        graphic, x: x + cannon, y, vx: cannon ? -cannon * speed / 6 : side * speed, vy: -9 - (i * 13 % 31) * 0.21,
        gravity: 15, size: 0.09 + i % 4 * 0.02, life: 1.6 + (i % 7) * 0.12, age: 0, confetti: true,
      })
    }
  }
  function release({ x, y, angle }) {
    const graphic = new Graphics()
    // Broken ring perpendicular to the throw, with short rays pointing back.
    for (const side of [-1, 1]) {
      const start = side * Math.PI / 2 - 1.22
      graphic.moveTo(Math.cos(start), Math.sin(start)).arc(0, 0, 1, start, start + 2.44)
        .stroke({ color: 0xfff4cb, width: 0.09 })
      for (let i = 0; i < 3; i++) {
        const a = side * (1.8 + i * 0.43)
        graphic.moveTo(Math.cos(a), Math.sin(a))
          .lineTo(2.35 * Math.cos(a), 1.22 * Math.sin(a))
          .stroke({ color: i === 1 ? 0xffb538 : 0xfff3bb, width: 0.10 })
      }
    }
    // Place the flash just beyond the hand, above the running surface.
    x += 1.55 * Math.cos(angle)
    y += Math.min(-0.73, 1.55 * Math.sin(angle))
    graphic.rotation = angle
    layer.addChild(graphic)
    particles.push({ graphic, x, y, age: 0, life: 0.26, ring: true })
  }
  function groundEffect({ kind, x, speed }) {
    if (kind === 'landing') burst('dust', x, 0, speed)
    const skid = kind === 'skid'
    const scuff = kind === 'scuff'
    const count = skid ? 1 : scuff ? 3 : Math.min(10, Math.floor(speed / 4))
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1
      const color = skid ? 0xae7359 : scuff ? 0xf8dfb4 : [0x986850, 0xc78663, 0xffda9d][i % 3]
      const graphic = new Graphics().rect(-0.5, -0.5, 1, 1).fill(color)
      layer.addChild(graphic)
      particles.push({
        graphic, x: x + (scuff ? side * 0.22 : 0), y: 0, age: 0,
        life: skid ? 0.48 : scuff ? 0.28 : 0.55,
        size: skid ? 0.09 + Math.min(0.15, speed * 0.01) : scuff ? 0.09 : 0.055 + i % 3 * 0.02,
        vx: skid ? 0 : side * (scuff ? 1 + i * 0.4 : 1.8 + i * 0.36),
        vy: skid ? 0 : scuff ? -0.6 - i * 0.25 : -1.7 - (i * 3 % 7) * 0.46,
        gravity: skid ? 0 : scuff ? 3 : 18, dust: scuff, skid, ground: true,
      })
    }
  }
  function showScore({ x, y, points }) {
    const graphic = new Text({
      text: '+' + points,
      style: { fontFamily: 'monospace', fontWeight: '900', fontSize: 24, fill: 0xffdd75, stroke: { color: 0x382a36, width: 4 }, align: 'center' },
    })
    graphic.anchor.set(0.5)
    layer.addChild(graphic)
    particles.push({ graphic, x, y, age: 0, life: 0.85, score: true })
  }
  function showHelp({ x, y }) {
    const graphic = new Container()
    const burst = new Graphics()
      .poly([-51, -8, -39, -14, -43, -24, -23, -21, -13, -34, 1, -24, 18, -32, 25, -21, 46, -24, 42, -12, 54, -4, 43, 5, 48, 17, 27, 15, 19, 24, 5, 17, -8, 29, -13, 16, -37, 20, -35, 10, -53, 6])
      .fill(0xffedd1).stroke({ color: 0x33293a, width: 3, join: 'round' })
    const caption = new Text({
      text: 'HELP!',
      style: { fontFamily: 'monospace', fontStyle: 'italic', fontWeight: '900', fontSize: 24, fill: 0xb6323a },
    })
    caption.anchor.set(0.5)
    graphic.addChild(burst, caption)
    layer.addChild(graphic)
    particles.push({ graphic, x, y, age: 0, life: 1.4, score: true, help: true })
  }
  function clear() {
    particles.splice(0).forEach((particle) => particle.graphic.destroy())
  }
  return {
    burst, confetti, firework, release, groundEffect, clear, showScore, showHelp,
    draw(dt, center, cameraHeight, scale, width, height) {
      const drag = Math.exp(-dt * 1.3)
      const horizontalTravel = (1 - drag) / 1.3
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.age += dt
        if (p.age >= p.life) {
          p.graphic.destroy()
          particles.splice(i, 1)
          continue
        }
        if (p.score) {
          // Project the pickup once, then animate entirely in screen space.
          p.screenX ??= width / 2 + (p.x - center) * scale
          p.screenY ??= height / 2 + (cameraHeight + p.y) * scale * 0.993
          const marginX = Math.min(p.help ? 57 : 42, width / 2)
          const marginY = Math.min(p.help ? 35 : 22, height / 2)
          const anchorX = Math.max(marginX, Math.min(width - marginX, p.screenX))
          const anchorY = Math.max(marginY, Math.min(height - marginY, p.screenY))
          p.graphic.position.set(Math.round(anchorX), Math.round(Math.max(marginY, anchorY - (p.help ? 39 : 52) * p.age)))
          const pop = Math.min(1, p.age / 0.12)
          p.graphic.scale.set(0.72 + 0.28 * pop + Math.sin(pop * Math.PI) * 0.30)
          p.graphic.alpha = Math.min(p.help ? p.age / 0.25 : 1, (p.life - p.age) / (p.help ? 0.4 : 0.25))
          continue
        }
        if (p.ring) {
          const t = p.age / p.life
          const radius = (0.25 + 0.59 * (1 - (1 - t) ** 3)) * scale
          p.graphic.position.set(width / 2 + (p.x - center) * scale, height / 2 + (cameraHeight + p.y) * scale * 0.993)
          p.graphic.scale.set(radius * 0.52, radius)
          p.graphic.alpha = 1 - t * t
          continue
        }
        p.x += p.vx * horizontalTravel
        p.y += p.vy * dt + p.gravity * dt ** 2 / 2
        p.vy += p.gravity * dt
        if (p.confetti && p.y > 0) {
          p.graphic.destroy()
          particles.splice(i, 1)
          continue
        }
        if (p.ground && p.y > 0) {
          p.y = 0
          p.vy *= -0.32
          p.vx *= 0.6
        }
        p.vx *= drag
        p.graphic.position.set(Math.round(width / 2 + (p.x - center) * scale), Math.round(height / 2 + (cameraHeight + p.y) * scale * 0.993))
        if (p.skid) {
          p.graphic.scale.set(scale * p.size, scale * 0.032)
          p.graphic.alpha = 0.55 * (1 - p.age / p.life)
          continue
        }
        p.graphic.scale.set(p.size * scale * (p.dust ? 1 + p.age * 2 : 1))
        if (!p.spark) p.graphic.rotation += dt * (p.dust ? 0.3 : 7)
        const fade = 1 - p.age / p.life
        p.graphic.alpha = p.spark ? Math.min(1, 2 * fade) : fade * (p.dust ? 0.62 : 1)
      }
    },
  }
}
