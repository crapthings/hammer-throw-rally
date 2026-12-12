import { RESCUE_CATCH_SECONDS } from './course.js'

const gold = 0xffbe46
const coral = 0xe65d40
const teal = 0x20788a
const brown = 0x834b39

function createPassenger(parent, model, { ink, peach, paper, deepBlue }, pilot) {
  const suit = pilot ? deepBlue : gold
  const passenger = model(parent, [
    [suit, 0, -0.11, 0, 0.59, 0.56, 0.44],
    [ink, 0, -0.32, 0, 0.60, 0.10, 0.46],
    [paper, 0, -0.32, 0.24, 0.13, 0.09, 0.04],
    [peach, 0, 0.48, 0, 0.71, 0.65, 0.54],
    [brown, 0, 0.30, 0.28, 0.12, 0.09, 0.04],
    ...(pilot ? [
      [brown, 0, 0.79, 0, 0.77, 0.21, 0.59],
      [0xbf7140, 0, 0.91, 0, 0.55, 0.09, 0.48],
      [ink, 0, 0.56, 0, 0.78, 0.19, 0.61],
      [coral, 0, 0.13, 0, 0.64, 0.12, 0.49],
      [brown, 0, -0.08, -0.27, 0.65, 0.49, 0.26],
    ] : [
      [ink, 0, 0.78, 0, 0.76, 0.21, 0.58],
      [ink, -0.12, 0.9, 0, 0.38, 0.10, 0.46],
      [ink, -0.20, 0.67, 0.29, 0.15, 0.15, 0.055],
      [teal, 0, 0.13, 0, 0.67, 0.15, 0.51],
      [teal, 0.13, -0.02, 0.24, 0.12, 0.27, 0.06],
    ]),
    ...[-1, 1].flatMap(s => pilot ? [
      [brown, s * 0.355, 0.44, 0, 0.115, 0.25, 0.40],
      [0x93d9e3, s * 0.165, 0.56, 0.32, 0.21, 0.115, 0.045],
      [gold, s * 0.155, -0.075, 0.234, 0.076, 0.36, 0.045],
    ] : [
      [ink, s * 0.15, 0.51, 0.28, 0.082, 0.135, 0.036],
      [0xe88673, s * 0.25, 0.394, 0.28, 0.106, 0.06, 0.038],
    ]),
  ])
  const limbs = [-1, 1].map(side => {
    const arm = model(passenger, [
      [suit, 0, 0.14, 0, 0.18, 0.38, 0.22],
      [paper, 0, 0.30, 0, 0.19, 0.075, 0.23],
      [peach, 0, 0.42, 0, 0.18, 0.18, 0.21],
    ])
    arm.position.set(side * 0.31, 0.009, 0.04)
    const leg = model(passenger, [
      [ink, 0, -0.18, 0, 0.22, 0.38, 0.29],
      [pilot ? brown : coral, 0, -0.39, 0.04, 0.25, 0.16, 0.37],
      [paper, 0, -0.47, 0.04, 0.26, 0.055, 0.38],
    ])
    leg.position.set(0.146 * side, -0.35, 0)
    return { arm, leg, side }
  })
  function pose(t, landed, caught) {
    for (const { arm, leg, side } of limbs) {
      const wave = Math.sin(t * 19 + side)
      const reach = pilot ? 0.40 : 0.78 + 0.37 * wave + caught * 1.38
      arm.rotation.z = -side * (landed ? 2.91 : reach)
      leg.rotation.z = landed ? 0 : side * (pilot ? 0.12 : 0.34) + (pilot ? 0.08 : 0.32) * wave + caught * 0.42
    }
  }
  return { passenger, pose }
}

function createCanopy(parent, model, { paper }) {
  const canopy = model(parent, [
    [coral, 0, 2.18, 0, 1.46, 0.32, 1.02],
    [paper, 0, 2.05, 0, 0.51, 0.64, 1.08],
    ...[-1, 1].flatMap(s => [
      [coral, s * 0.49, 1.95, 0, 0.47, 0.51, 1.04],
      [paper, s * 0.905, 1.87, 0, 0.36, 0.39, 0.88],
      [coral, s * 1.205, 1.74, 0, 0.25, 0.28, 0.69],
    ]),
  ])
  const lines = [-1, 1].map(side => {
    const line = model(parent, [[paper, 0, 0.5, 0, 0.038, 1, 0.038]])
    line.position.set(side * 0.474, 0.395, 0.06)
    return { line, side }
  })
  return function deploy(t, landed) {
    canopy.visible = t > 0.18 && !landed
    const spread = Math.max(0.2, Math.min(1, (t - 0.18) / 0.14))
    canopy.scale.x = spread
    for (const { line, side } of lines) {
      line.visible = canopy.visible
      const dx = 1.13 * spread - 0.474
      line.rotation.z = -side * Math.atan2(dx, 1.29)
      line.scale.y = Math.hypot(dx, 1.29)
    }
  }
}

function createHero(parent, model, { ink, peach, paper }) {
  // The forward glove is the origin so the grip stays fixed as the hero banks.
  const hero = model(parent, [
    [teal, -0.95, 0, 0, 0.87, 0.49, 0.49],
    [ink, -1.39, 0, 0, 0.15, 0.51, 0.51],
    [gold, -1.39, 0, 0.26, 0.13, 0.14, 0.045],
    [paper, -0.97, 0, 0.26, 0.28, 0.105, 0.04],
    [paper, -0.97, 0, 0.27, 0.11, 0.28, 0.05],
    [peach, -0.57, 0.365, 0, 0.54, 0.47, 0.48],
    [ink, -0.60, 0.61, 0, 0.63, 0.19, 0.54],
    [ink, -0.805, 0.40, 0, 0.155, 0.37, 0.51],
    [gold, -0.68, 0.745, 0, 0.33, 0.11, 0.27],
    [teal, -0.525, 0.46, 0, 0.58, 0.15, 0.55],
    [paper, -0.387, 0.465, 0.28, 0.128, 0.064, 0.035],
    [brown, -0.386, 0.279, 0.25, 0.115, 0.045, 0.03],
    [coral, -0.659, 0.16, 0, 0.44, 0.122, 0.56],
    [teal, -0.395, 0, 0.255, 0.61, 0.205, 0.22],
    [gold, -0.025, 0, 0.255, 0.29, 0.245, 0.25],
    [ink, -1.14, -0.23, -0.19, 0.57, 0.16, 0.18],
    [gold, -1.45, -0.23, -0.19, 0.19, 0.20, 0.21],
    ...[-1, 1].flatMap(s => [
      [teal, -1.74, s * 0.127, -s * 0.12, 0.64, 0.21, 0.22],
      [gold, -2.115, s * 0.127, -s * 0.12, 0.30, 0.24, 0.25],
    ]),
  ])
  let joint = hero
  const cape = [0, 1, 2].map(i => {
    const segment = model(joint, [[i === 2 ? 0xc54536 : coral, -0.29, 0, 0, 0.615, 0.116, 0.56 + i * 0.08]])
    segment.position.set(i ? -0.58 : -0.80, i ? 0 : 0.245, i ? 0 : -0.15)
    joint = segment
    return segment
  })
  function fly(t) {
    hero.rotation.z = 0.085 + Math.sin(t * 5) * 0.04
    cape.forEach((joint, i) => {
      joint.rotation.z = (i ? 0 : -0.22) + Math.sin(t * 14 - i * 1.5) * 0.165
    })
  }
  return { hero, fly }
}

export function createRescue(parent, model, palette, rescue) {
  const { parachute, x, y } = rescue
  const { passenger, pose } = createPassenger(parent, model, palette, parachute)
  const deploy = parachute && createCanopy(passenger, model, palette)
  const rescuer = !parachute && createHero(parent, model, palette)
  const floor = 0.85
  const landing = Math.max(0, (-y - floor - 0.42) / 1.5)
  return function drawRescue() {
    const t = rescue.age
    passenger.visible = t < (parachute ? landing + 0.85 : 4)
    if (rescuer) rescuer.hero.visible = passenger.visible && t > 0.20
    if (!passenger.visible) return
    if (parachute) {
      const descent = Math.min(t, landing)
      const landed = t >= landing
      passenger.position.set(x - 0.6 * descent - Math.min(1, descent * 2) * 0.95 + Math.sin(descent * 2.7) * 0.21, Math.max(floor, -y - 0.42 - t * 1.5), 0.35)
      passenger.rotation.z = landed ? 0 : Math.sin(t * 3.8) * 0.12
      deploy(t, landed)
      pose(t, landed, 0)
    } else {
      const caught = Math.max(0, t - RESCUE_CATCH_SECONDS)
      const fall = Math.min(t, RESCUE_CATCH_SECONDS)
      const px = x + caught * 7.8
      const py = Math.max(floor, -y - 4 * fall ** 2 + caught * 3.4)
      passenger.position.set(px, py, 0.35)
      pose(t, false, Math.min(1, caught * 6))
      const approach = Math.max(0, RESCUE_CATCH_SECONDS - t) * 10
      rescuer.hero.position.set(px - approach, Math.max(0.74, py - 0.265 - approach * 0.45), 0.48)
      rescuer.fly(t)
    }
  }
}
