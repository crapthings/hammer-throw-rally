import { Container, Graphics } from 'pixi.js'

const slate = 0x526c81
const tile = 0x69869a
const ivory = 0xeee0bf
const shade = 0xc6bca5
const clay = 0xc57962
const wood = 0x935f57
const gold = 0xf3c47e
const glass = 0x7293a6
const box = (g, x, y, w, h, color) => g.rect(x, y, w, h).fill(color)

function roof(g, x, y, w, color = tile) {
  for (let i = 0; i < 4; i++) box(g, x + i * 2, y - i * 2 - 2, w - i * 4, 2, color)
  box(g, x + 6, y - 8, w - 12, 1, 0xbcbdb0)
  box(g, x, y - 1, w, 2, slate)
}

function windows(g, x, y, count) {
  for (let i = 0; i < count; i++, x += 7) {
    box(g, x, y, 5, 6, glass)
    box(g, x, y, 5, 1, slate)
    box(g, x, y + 1, 2, 2, 0xadced0)
    box(g, x - 1, y + 6, 7, 1, shade)
  }
}

function house(g, x, h, n, color) {
  const w = 7 * n + 4
  box(g, x, -h, w, h, ivory)
  box(g, x + w - 3, -h, 3, h, shade)
  box(g, x, -h, w, 3, shade)
  for (let y = 4 - h; y < -6; y += 9) windows(g, x + 2, y, n)
  roof(g, x - 3, -h, w + 6, color)
}

function pine(g, x, h) {
  box(g, x - 1, -h, 2, h, 0x718e83)
  for (let i = 1; i <= 3; i++) {
    const w = i * 2
    const y = -h + i * 5 - 5
    box(g, x - w, y, w * 2, 7, 0x608988)
    box(g, x - w, y, w + 1, 5, 0x80a68f)
  }
}

function village(g, group, alt) {
  const color = alt ? 0x649893 : clay
  house(g, -43, 17, 2, color)
  house(g, 16, alt ? 28 : 20, 3, tile)
  box(g, 6, -40, 5, 12, wood)
  box(g, 5, -41, 7, 2, clay)
  house(g, -19, 29, 4, alt ? clay : tile)
  box(g, -19, -18, 32, 2, wood)
  for (let i = 0; i < 9; i++) box(g, -21 + i * 4, -12, 4, 5, i % 2 ? ivory : color)
  const steam = new Graphics()
  group.addChild(steam)
  box(steam, 6, -45, 5, 3, 0xfff4dc)
  box(steam, 10, -49, 7, 3, 0xfff4dc)
  return time => {
    const t = (time / 3 + (alt ? 0.5 : 0)) % 1
    steam.position.set(Math.round(t * 11), -Math.round(t * 9))
    steam.alpha = Math.sin(t * Math.PI) * 0.75
  }
}

function shrine(g, group, alt) {
  const x = alt ? 13 : -13
  pine(g, x - 21, 30)
  pine(g, x + 20, 35)
  for (let i = 0; i < 3; i++) {
    const r = 14 - i * 3
    const y = -13 - i * 12
    box(g, x - r, y, 2 * r, 13, clay)
    box(g, x - r, y, 2 * r, 4, wood)
    for (let j = -1; j <= 1; j++) box(g, x + j * (r - 3) - 1, y + 4, 3, 6, ivory)
    box(g, x - r - 2, y + 9, 2 * r + 4, 1, wood)
    roof(g, x - r - 6, y, r * 2 + 12, alt ? 0x648887 : tile)
    for (const side of [-1, 1]) box(g, x + side * (r + 6) - 1, y - 3, 3, 3, slate)
  }
  box(g, x - 1, -57, 2, 13, wood)
  for (const y of [-54, -51, -48]) box(g, x - 2, y, 4, 2, gold)
  const gate = -2 * x
  for (const side of [-1, 1]) {
    box(g, gate + side * 9 - 1, -22, 3, 22, clay)
    box(g, gate + side * 6 - 1, -15, 3, 5, gold)
  }
  box(g, gate - 15, -24, 30, 2, slate)
  box(g, gate - 14, -22, 28, 2, clay)
  box(g, gate - 12, -17, 24, 2, clay)
  box(g, gate - 2, -21, 4, 6, wood)
}

function school(g, group, alt) {
  box(g, -38, -27, 76, 27, ivory)
  for (const y of [-24, -15, -6]) windows(g, -36, y, 10)
  box(g, -39, -29, 78, 3, alt ? clay : tile)
  box(g, -10, -40, 20, 40, alt ? 0xb78870 : 0xb89579)
  roof(g, -13, -40, 26, alt ? clay : tile)
  g.circle(0, -30, 8).fill(slate).circle(0, -30, 7).fill(0xffedcb)
  box(g, -1, -35, 2, 6, slate)
  box(g, 0, -31, 4, 2, slate)
  for (let x = -6; x <= 6; x += 4) box(g, x - 1, -19, 2, 15, ivory)
  const x = alt ? -26 : 25
  box(g, x, -43, 1, 14, slate)
  const flag = new Graphics()
  group.addChild(flag)
  flag.position.set(x + 1, -43)
  box(flag, 0, 0, 6, 5, clay)
  box(flag, 6, 1, 5, 5, clay)
  return time => { flag.scale.x = 0.88 + Math.sin(time * 4) * 0.12 }
}

function mill(g, group, alt) {
  const x = alt ? 12 : -12
  house(g, -2 * x - 9, 14, 2, alt ? tile : clay)
  g.poly([x - 14, 0, x - 8, -35, x + 8, -35, x + 14, 0]).fill(ivory)
  g.poly([x + 9, 0, x + 5, -35, x + 8, -35, x + 14, 0]).fill(shade)
  roof(g, x - 12, -35, 24, alt ? tile : clay)
  windows(g, x - 2, -19, 1)
  box(g, x - 15, -11, 30, 2, wood)
  for (let i = 0; i < 7; i++) {
    const stem = (alt ? 1 : -1) * (20 + i * 4)
    const y = -11 - i % 3
    box(g, stem, y, 1, 8, 0x739475)
    box(g, stem - 1, y, 3, 2, i % 2 ? gold : ivory)
  }
  const rotor = new Container()
  group.addChild(rotor)
  rotor.position.set(x, -33)
  for (let i = 0; i < 4; i++) {
    const sail = new Graphics()
    rotor.addChild(sail)
    sail.rotation = i * Math.PI / 2
    box(sail, 0, -1, 25, 2, wood)
    box(sail, 8, 1, 17, 5, 0xffebc4)
    box(sail, 8, 6, 17, 1, wood)
    for (let j = 8; j <= 24; j += 4) box(sail, j, 1, 1, 5, 0xbb9475)
  }
  g.circle(x, -33, 4).fill(slate)
  const hub = new Graphics()
  rotor.addChild(hub)
  hub.circle(0, 0, 3).fill(wood).circle(0, 0, 2).fill(gold)
  return time => { rotor.rotation = time * 0.55 + (alt ? 1 : 0) }
}

function lighthouse(g, group, alt) {
  const x = alt ? -11 : 11
  const color = alt ? 0x538b92 : clay
  house(g, -2 * x - 11, 14, 2, color)
  for (let i = 0; i < 5; i++) {
    const r = 11 - i
    const y = -8 * (i + 1)
    box(g, x - r, y, 2 * r, 8, i % 2 ? color : ivory)
    box(g, x + r - 3, y, 3, 8, i % 2 ? slate : shade)
    if (!(i % 2)) box(g, x - 2, y + 2, 3, 4, slate)
  }
  box(g, x - 11, -42, 22, 3, slate)
  box(g, x - 11, -46, 22, 1, slate)
  for (let i = -10; i <= 10; i += 5) box(g, x + i, -46, 1, 5, slate)
  box(g, x - 6, -51, 12, 9, slate)
  box(g, x - 4, -50, 8, 7, gold)
  roof(g, x - 8, -51, 16, color)
  for (const side of [-1, 1]) {
    box(g, x + side * 13 - 5, -9, 10, 5, 0x839598)
    box(g, x + side * 13 - 3, -11, 6, 2, 0xa7b2a8)
  }
  const light = new Graphics()
  group.addChild(light)
  light.circle(x, -47, 10).fill({color: 0xffdf92, alpha: 0.34})
  box(light, x - 3, -50, 6, 7, 0xfff9d7)
  return time => { light.alpha = 0.15 + 0.85 * Math.max(0, Math.cos(time * 2)) ** 5 }
}

export function station(g, x, alt) {
  const color = alt ? clay : 0x558c90
  box(g, x - 26, -56, 52, 24, ivory)
  windows(g, x - 24, -53, 7)
  roof(g, x - 30, -56, 60, color)
  box(g, x - 26, -43, 52, 2, shade)
  for (let i = -20; i <= 20; i += 10) {
    box(g, x + i - 3, -41, 8, 8, glass)
    box(g, x + i - 3, -41, 8, 2, 0xabc9c8)
  }
  for (const side of [-1, 1]) {
    box(g, x + side * 35 - 2, -43, 4, 3, gold)
    box(g, x + side * 35 - 4, -36, 8, 2, wood)
  }
  for (let i = -40; i <= 40; i += 10) box(g, x + i, -44, 2, 12, slate)
  box(g, x - 44, -46, 88, 3, color)
  box(g, x - 44, -43, 88, 1, slate)
  box(g, x - 10, -50, 20, 8, slate)
  box(g, x - 8, -49, 16, 4, ivory)
  box(g, x - 5, -48, 10, 2, color)
  const signal = x + (alt ? -49 : 49)
  box(g, signal, -54, 2, 22, slate)
  box(g, signal - 2, -57, 6, 10, slate)
  box(g, signal - 1, -55, 4, 3, 0x94d6ad)
}

export function createLandmarks(layer, length) {
  const speed = 0.28
  const backdrop = layer(speed, 0.37, new Container())
  const sites = []
  for (const [draw, first, second] of [
    [village, 42, 432], [shrine, 116, 655], [school, 225, 843],
    [mill, 337, 954], [lighthouse, 752, 1150],
  ]) {
    for (const metres of [first, second]) {
      if (metres >= length) continue
      const group = new Container()
      backdrop.addChild(group)
      group.position.set(Math.round(metres * 16 * speed + 175), -28)
      const g = new Graphics()
      group.addChild(g)
      pine(g, -46, 23)
      pine(g, 43, 27)
      const animate = draw(g, group, metres === second)
      box(g, -53, -5, 106, 7, 0x789b92)
      for (const x of [-51, -35, 26, 39]) box(g, x, -8, 13, 4, 0x92b294)
      sites.push({ group, animate })
    }
  }
  return (scroll, width, time) => {
    const left = scroll * speed
    for (const { group, animate } of sites) {
      group.visible = group.x >= left - 60 && group.x <= left + width + 60
      if (group.visible) animate?.(time)
    }
  }
}
