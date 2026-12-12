import { Container, Graphics } from 'pixi.js'
import { COURSE } from './course.js'

const box = (g, x, y, w, h, color) => g.rect(x, y, w, h).fill(color)
const cream = 0xffefcf
const navy = 0x435b72
const red = 0xd96e60
const blue = 0x508bb1
const gold = 0xf7be57
const treeXs = [109, 312, 475, 545, 742, 883]
const bankPeriod = 937
const bankSpeed = 0.74
const wind = (time, x) => Math.sin(time * 3 - x * 0.042) + 0.35 * Math.sin(time * 5.3 - x * 0.02)

// Reuse a short stretch of artwork as the camera moves down the 1200 m course.
function repeat(parent, speed, period, draw) {
  const source = new Graphics()
  draw(source)
  const copies = [source]
  parent.addChild(source)
  return (scroll, width) => {
    const first = Math.floor(scroll * speed / period) - 1
    const count = Math.ceil(width / period) + 3
    while (copies.length < count) {
      const copy = new Graphics(source.context)
      parent.addChild(copy)
      copies.push(copy)
    }
    copies.forEach((g, i) => {
      g.visible = i < count
      g.x = (i + first) * period
    })
  }
}

function cherry(g, x, y, size, random) {
  const wood = 0x815f5c
  const branch = (dx, dy, w, h, color) => box(g, x + dx, y + dy, w, h, color)
  branch(-3, -34, 6, 34, wood)
  branch(-3, -30, 2, 28, 0xa37969)
  branch(-5, -3, 10, 3, wood)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) branch(side * i * 2 - 2, -18 - i * 2, 5, 5, wood)
  }
  // Blocky clouds of blossom, dark underneath and sunlit at the upper left.
  for (const [cx, cy, r] of [[-14, -31, 11], [13, -34, 12], [-2, -41, 14], [1, -30, 10]]) {
    const radius = r + size
    for (let i = -radius; i <= radius; i += 3) {
      const h = Math.round(Math.sqrt(radius ** 2 - i ** 2) * 0.72) + random(4)
      branch(cx + i, cy - h, 4, 2 * h + 2, 0xcb8490)
      branch(cx + i, cy - h - 2, 4, h * 1.6, 0xe99da5)
    }
    for (let i = 0; i < 25; i++) {
      const dx = random(radius * 2) - radius
      const dy = random(radius) - radius + Math.floor(Math.abs(dx) / 2)
      branch(cx + dx - 2, cy + dy, 3 + random(5), 2 + random(4),
        [0xf7b7b8, 0xffd1c7, 0xffdfd2, 0xf9babb][random(4)])
    }
  }
  for (let i = 0; i < 16; i++) branch(random(48) - 24, -2 - random(3), 2, 1, 0xffc8bd)
}

function cheering(parent, x, count, random) {
  const group = new Container()
  group.position.set(x, -7)
  parent.addChild(group)
  const fans = []
  for (let i = 0; i < count; i++) {
    const body = new Container()
    body.x = i * 11
    group.addChild(body)
    const shirt = [blue, cream, red, gold, 0x55968c][i % 5]
    const hair = [navy, 0x805957, 0x5b515e][random(3)]
    const height = 9 + random(3)
    const g = new Graphics()
    const face = new Graphics()
    const arms = new Graphics()
    body.addChild(g, face, arms)
    box(g, -3, -height + 5, 6, height - 4, shirt)
    box(g, -3, -height, 6, 5, 0xffc797)
    box(g, -3, -height - 2, 6, 2, hair)
    box(g, -3, -height, 1, 2, hair)
    arms.y = -height + 6
    for (const side of [-1, 1]) {
      box(face, side - 0.4, -height + 1, 0.85, 1.4, navy)
      box(arms, side * 4 - 1, -3, 2, 5, shirt)
      box(arms, side * 4 - 1, -5, 2, 2, 0xffc797)
    }
    if (i % 2 === 0) {
      box(g, -4, -height - 1, 8, 1, red)
      box(arms, 4, -11, 1, 8, navy)
      box(arms, 5, -11, 5, 3, i % 4 ? blue : red)
    }
    fans.push({ body, face, arms, jump: -Infinity })
  }
  // A single shared reaction per stand keeps the flight path readable.
  const gasp = new Graphics()
  group.addChild(gasp)
  gasp.x = Math.round((count - 1) * 5.5)
  box(gasp, -4, -11, 8, 11, navy)
  box(gasp, -5, -10, 10, 9, navy)
  box(gasp, -4, -9, 8, 7, cream)
  box(gasp, -3, -10, 6, 9, cream)
  box(gasp, -1, -9, 2, 4, red)
  box(gasp, -1, -4, 2, 2, red)
  box(gasp, -1, 0, 2, 2, navy)
  let surprise = -Infinity
  const fence = new Graphics()
  group.addChild(fence)
  box(fence, -6, -3, count * 11 + 1, 4, 0x768f83)
  box(fence, -6, -4, count * 11 + 1, 2, cream)
  return (time, left, right, pass, reset, celebrating) => {
    if (reset) {
      surprise = -Infinity
      for (const fan of fans) fan.jump = -Infinity
    }
    group.visible = x + count * 11 + 6 > left && x - 6 < right
    if (!group.visible) return
    if (pass?.carried && pass.height < 5 && Math.abs(pass.bankX - x - gasp.x) < 45 && time - surprise > 1.8) {
      surprise = time
    }
    const age = time - surprise
    gasp.visible = age < 0.62
    if (gasp.visible) {
      gasp.y = -25 - Math.round(4 * Math.sin(age * 5))
      gasp.scale.set(Math.min(1, 0.4 + age * 9, (0.62 - age) * 7))
    }
    fans.forEach((fan, i) => {
      const { body, face, arms } = fan
      const dx = pass ? pass.bankX - x - body.x : Infinity
      const looking = Math.abs(dx) < 116
      face.x = looking ? Math.sign(dx) * Math.min(0.9, Math.abs(dx) / 12) : 0
      face.y = looking && pass.height > 1.6 ? -0.75 : 0
      if ((celebrating || (pass && pass.speed > 7 && Math.abs(dx) < 26)) && time - fan.jump > 0.82) {
        fan.jump = time + 0.025 * (i % 3)
      }
      const t = (time - fan.jump) / 0.44
      const leap = t > 0 && t < 1 ? 4 * t * (1 - t) : 0
      const sway = Math.sin(time * 4 + i * 1.1)
      body.y = -Math.round(Math.max(0, sway) + leap * (3 + i % 2))
      arms.scale.y = 0.78 + 0.12 * sway + leap * 0.63
      arms.rotation = (0.045 + 0.14 * leap) * Math.sin(time * 10 + i)
    })
  }
}

// Petals stay anchored to the tree's parallax layer after the ball moves on.
function blossomWake(bank) {
  const petals = Array.from({ length: 36 }, (_, i) => {
    const g = new Graphics()
    box(g, -1, -1, 3, 2, [0xffdfd2, 0xf7adb5, 0xe98a9b][i % 3])
    g.visible = false
    bank.addChild(g)
    return { g, start: -Infinity }
  })
  let next = 0
  let lastTree
  return (time, pass, reset) => {
    if (reset) for (const p of petals) p.start = -Infinity
    if (!pass || pass.height > 4.2 || pass.speed < 10) lastTree = undefined
    else {
      const base = Math.floor(pass.bankX / bankPeriod) * bankPeriod
      const tree = treeXs.find(x => Math.abs(base + x - pass.bankX) <= 32)
      const source = tree === undefined ? undefined : base + tree
      if (source !== undefined && source !== lastTree) {
        const strength = Math.min(1, pass.speed / 42)
        const count = 5 + Math.round(7 * strength)
        for (let i = 0; i < count; i++) {
          const p = petals[next++ % petals.length]
          p.start = time + (i % 4) * 0.018
          p.x = source + (i * 17 % 35) - 17
          p.y = -22 - (i * 7 % 25)
          p.vx = Math.sign(pass.vx) * (32 + (i % 5) * 17) * strength
          p.vy = -12 - i * 2
        }
      }
      lastTree = source
    }
    petals.forEach(({ g, x, y, vx, vy, start }, i) => {
      const t = time - start
      g.visible = t >= 0 && t < 1.1
      if (!g.visible) return
      g.x = Math.round(x + vx * (1 - Math.exp(-3 * t)) + 7 * Math.sin(t * 8 + i))
      g.y = Math.round(y + vy * t + 36 * t * t)
      g.rotation = i + t * 9
      g.alpha = Math.min(1, (1.1 - t) * 2.5)
    })
  }
}

// World-space tufts spring back in sequence, even while the camera is catching up.
function trackGrass(turf) {
  const tufts = []
  const spacing = 13
  return (scroll, width, time, pass, reset) => {
    const first = Math.floor(scroll / spacing) - 1
    const count = Math.ceil(width / spacing) + 3
    while (tufts.length < count) {
      const g = new Graphics()
      turf.addChild(g)
      box(g, -2, -3, 2, 3, 0x799f60)
      box(g, 0, -5, 1.5, 5, 0x6e995c)
      box(g, 0, -5, 1.5, 1, 0xc6da81)
      box(g, 2, -2, 2, 2, 0x9db95f)
      tufts.push({ g, start: -Infinity, kick: 0 })
    }
    // Each slot owns one residue class so a tuft retains its bend as the view scrolls.
    const offset = (first % tufts.length + tufts.length) % tufts.length
    tufts.forEach((slot, i) => {
      const index = first + (i - offset + tufts.length) % tufts.length
      const blade = slot.g
      blade.visible = index < first + count
      if (!blade.visible) return
      if (reset || slot.index !== index) {
        slot.index = index
        slot.start = -Infinity
        blade.position.set(index * spacing + Math.round(3 * Math.sin(index * 17)), 14 + Math.abs(index * 7 % 5))
        blade.scale.y = 0.9 + 0.24 * Math.sin(index * 5)
      }
      if (pass && pass.height < 2.3 && Math.abs(pass.trackX - blade.x) < 32) {
        slot.kick = Math.max(-1, Math.min(1, pass.vx / 32)) * (1 - pass.height / 2.3)
        slot.start = time
      }
      const age = time - slot.start
      const bend = age < 0.55 ? slot.kick * Math.cos(age * 13) * Math.exp(-age * 6) : 0
      blade.rotation = 0.18 + 0.12 * wind(time, blade.x) + 1.1 * bend
    })
  }
}

const digits = ['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001',
  '111100111001111','111100111101111','111001001001001','111101111101111','111101111001111']
function distanceBoard(parent, metres) {
  const g = new Graphics()
  parent.addChild(g)
  g.y = -3
  const label = String(metres)
  const w = label.length * 4 + 11
  box(g, -1, -9, 2, 8, navy)
  box(g, -w / 2, -16, w, 11, navy)
  box(g, 1 - w / 2, -15, w - 2, 8, cream)
  box(g, 1 - w / 2, -7, w - 2, 1, red)
  for (let i = 0; i < label.length; i++) {
    const glyph = digits[label[i]]
    for (let j = 0; j < 15; j++) {
      if (glyph[j] === '1') box(g, 2 - w / 2 + i * 4 + j % 3, -13 + Math.floor(j / 3), 1, 1, navy)
    }
  }
  for (let i = 0; i < 3; i++) box(g, w / 2 - 7 + i * 2, -11, 1, 3, navy)
  box(g, w / 2 - 7, -11, 5, 1, navy)
  return g
}

export function createFestival(layer, random) {
  const bank = layer(bankSpeed, 0.85, new Container())
  box(bank.addChild(new Graphics()), -900, -6, COURSE.length * 16 + 1800, 90, 0x91ae73)
  const trees = repeat(bank, bankSpeed, bankPeriod, g => {
    for (const x of treeXs) cherry(g, x, -6, random(5) - 2, random)
    for (let x = 0; x < bankPeriod; x += 4 + random(10)) {
      const h = 2 + random(4)
      box(g, x, -6 - h, 3 + random(9), h, random(2) ? 0x78a072 : 0x83ab72)
      box(g, x, -6 - h, 3, 1, 0xabbd77)
    }
  })
  const fans = [cheering(bank, 14, 4, random)]
  for (let x = 0; x < COURSE.length * 16 * bankSpeed; x += bankPeriod) {
    fans.push(cheering(bank, x + 237, 5, random), cheering(bank, x + 598, 7, random))
  }
  const tent = new Graphics()
  bank.addChild(tent)
  for (const x of [8, 52]) box(tent, x, -25, 1, 20, navy)
  tent.poly([3,-25,16,-36,45,-36,57,-25]).fill(cream)
  for (let i = 0; i < 6; i++) {
    const x = 3 + 9 * i
    box(tent, x, -25, 9, 3, i % 2 ? 0xf1d9b8 : red)
    if (!(i % 2)) tent.poly([x,-25,x+9,-25,21+i*5,-36,16+i*5,-36]).fill(0xea8975)
  }
  box(tent, 5, -69, 1, 64, navy)
  box(tent, 4, -70, 3, 3, gold)
  const windsocks = [blue, red, 0x619e92].map((color, i) => {
    const fish = new Graphics()
    bank.addChild(fish)
    fish.position.set(6, -66 + i * 10)
    fish.poly([0,0,10,0,23,3,27,1,25,5,27,8,21,6,0,6]).fill(color)
    box(fish, 1, 0, 1, 6, cream)
    box(fish, 3, 1, 3, 3, cream)
    box(fish, 4, 2, 1, 1, navy)
    for (const x of [9, 14, 19]) box(fish, x, 3, 2, 1, cream)
    return fish
  })
  const petals = Array.from({ length: 28 }, (_, i) => {
    const petal = new Graphics()
    box(petal, -1, 0, 2, 1, i % 2 ? 0xffd4c8 : 0xf7adb5)
    bank.addChild(petal)
    return petal
  })
  const wake = blossomWake(bank)
  const turf = layer(1, 1, new Container())
  box(turf.addChild(new Graphics()), -900, -3, COURSE.length * 16 + 1800, 640, 0xb4c97a)
  const boards = Array.from({ length: 11 }, (_, i) => distanceBoard(turf, (i + 1) * 100))
  const meadow = repeat(turf, 1, 650, g => {
    box(g, 0, 9, 650, 3, 0x829c5f)
    box(g, 0, 12, 650, 65, 0xa6bf70)
    for (let i = 0; i < 3; i++) {
      for (let x = 0; x < 650; x += 5) {
        const y = Math.round(21 + i * 12 + Math.sin(x * Math.PI / 65 + i) * 2 + Math.sin(x * Math.PI / 325) * 3)
        box(g, x, y, 5, 120, [0x93b46d, 0x7da268, 0x688e62][i])
      }
    }
    for (let x = 0; x < 650; x += 3 + random(6)) {
      const y = 14 + random(33)
      const color = random(2) ? 0xbbce7b : 0x799c5f
      box(g, x, y, 3 + random(6), 1, color)
      box(g, x + 1, y - 1, 2, 1, color)
      if (random(4) === 0) box(g, x, y - 2, 2, 1, 0xffcfbf)
    }
  })
  const grass = trackGrass(turf)
  const near = layer(1.17, 1.12, new Container())
  const flowers = repeat(near, 1.17, 537, g => {
    for (let x = 0; x < 537; x += 1 + random(4)) {
      const y = Math.round(46 + Math.cos(x * Math.PI * 6 / 537) * 4) + random(7)
      box(g, x, y, 5, 55, 0x567f59)
      box(g, x, y - 2, 2, 8, random(2) ? 0x66915b : 0x527f55)
    }
    for (let i = 0; i < 19; i++) {
      const x = random(537)
      const y = 32 + random(20)
      for (let j = 0; j < 5; j++) {
        const px = x + random(15)
        const py = y + random(7)
        box(g, px, py, 2, 6, 0x527f55)
        box(g, px + 2, py + 2, 2, 2, 0xabc465)
        if (j < 3) {
          box(g, px - 1, py, 4, 2, i % 3 ? 0xfce18a : 0xffedcf)
          box(g, px, py - 1, 2, 2, i % 3 ? 0xffc55a : 0xffd9cd)
        }
      }
    }
  })

  return (scroll, width, center, time, flyby, reset, celebrating) => {
    const left = scroll * bankSpeed
    const screenX = flyby && width / 2 + (flyby.x - center) * 16
    const pass = flyby && { ...flyby, trackX: scroll + screenX, bankX: left + screenX }
    grass(scroll, width, time, pass, reset)
    wake(time, pass, reset)
    trees(scroll, width)
    meadow(scroll, width)
    flowers(scroll, width)
    fans.forEach(cheer => cheer(time, left, left + width, pass, reset, celebrating))
    windsocks.forEach((fish, i) => {
      fish.rotation = 0.07 * wind(time, i * 8)
      fish.scale.x = 0.94 + 0.06 * Math.sin(time * 2.3 + i)
    })
    boards.forEach((g, i) => {
      g.x = Math.round(scroll + width / 2 + (COURSE.start + (i + 1) * 100 - center) * 16)
    })
    petals.forEach((p, i) => {
      const t = (time * (0.12 + i % 5 * 0.018) + i * 0.618) % 1
      const span = width + 60
      const x = i * 101 + 39 * t + Math.sin(time * 1.8 + i) * 5
      p.x = Math.round(x + Math.ceil((left - 30 - x) / span) * span)
      p.y = Math.round(-58 + t * 54 + Math.sin(i * 3.4) * 6)
      p.rotation = time * 2 + i
      p.alpha = Math.sin(t * Math.PI)
    })
  }
}
