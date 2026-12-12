// Back, wing and throat colours for the riverside flock.
const plumage = [
  [0x546e86, 0x849bb2, 0xf4f0e2],
  [0x246378, 0x4296a0, 0xf0a353],
  [0x875642, 0xba8158, 0xf5cf99],
]

export function createBird(parent, model, palette, index) {
  const { ink, paper } = palette
  const [back, feather, throat] = plumage[index % plumage.length]
  const bird = model(parent, [
    [back, -0.07, 0.015, 0, 0.63, 0.29, 0.32],
    [paper, 0.015, -0.125, 0, 0.47, 0.14, 0.30],
    [throat, 0.22, -0.060, 0, 0.30, 0.14, 0.324],
    [paper, 0.28, 0.12, 0, 0.32, 0.23, 0.35],
    [back, 0.24, 0.255, 0, 0.34, 0.095, 0.37],
    [back, 0.115, 0.155, 0, 0.12, 0.14, 0.36],
    [ink, 0.337, 0.135, -0.185, 0.076, 0.085, 0.035],
    [ink, 0.337, 0.135, 0.185, 0.076, 0.085, 0.035],
    [0xe38a28, 0.515, 0.066, 0, 0.17, 0.09, 0.16],
    [ink, -0.46, 0.06, 0, 0.30, 0.09, 0.20],
    [back, -0.50, 0.125, 0, 0.20, 0.065, 0.22],
  ])
  const wings = [-1, 1].map(side => {
    const wing = model(bird, [
      [feather, -0.045, 0, side * 0.15, 0.40, 0.12, 0.32],
      [paper, -0.09, 0, side * 0.34, 0.34, 0.10, 0.08],
    ])
    wing.position.set(-0.045, 0.045, side * 0.14)
    const tip = model(wing, [
      [ink, -0.13, 0, side * 0.075, 0.31, 0.089, 0.16],
      [ink, -0.22, 0, side * 0.19, 0.19, 0.08, 0.10],
    ])
    tip.position.z = side * 0.375
    return { wing, tip, side }
  })
  function animate({ vx, vy, phase, frequency }, time) {
    const facing = vx < 0 ? -1 : 1
    bird.rotation.y = facing < 0 ? Math.PI : 0
    bird.rotation.z = -facing * vy * 0.13
    const beat = time * (10 + frequency * 3) + phase
    const glide = Math.max(0, Math.sin(time * 2.8 + phase)) ** 3
    for (const { wing, tip, side } of wings) {
      wing.rotation.x = -side * (0.24 + 0.88 * Math.sin(beat) * (1 - glide))
      tip.rotation.x = -side * (0.44 * Math.sin(beat - 1.1) * (1 - glide) - 0.12)
    }
  }
  return { bird, animate }
}

export function createPlane(parent, model, palette, sphere) {
  const { ink, paper, peach } = palette
  const red = 0xd84b38
  const gold = 0xf5b34b
  const object = model(parent, [
    // Stepped fuselage and striped rudder.
    [gold, 0.14, 0, 0, 1.47, 0.36, 0.46],
    [paper, 0.12, -0.12, 0, 1.48, 0.115, 0.47],
    [gold, -0.83, 0.045, 0, 0.54, 0.22, 0.27],
    [red, -0.96, 0.205, 0, 0.30, 0.47, 0.12],
    [paper, -0.96, 0.31, 0, 0.31, 0.08, 0.13],
    [red, -1.02, 0.46, 0, 0.18, 0.10, 0.12],
    [red, -0.98, 0.04, 0, 0.44, 0.085, 0.81],
    [ink, 0.765, 0, 0, 0.075, 0.405, 0.49],
    [red, 0.93, 0, 0, 0.28, 0.46, 0.52],
    [ink, 1.11, 0, 0, 0.12, 0.14, 0.14],
    [gold, 1.23, 0, 0, 0.15, 0.18, 0.18, sphere],
    // Match the goggles and leather cap on the parachuting passenger.
    [ink, -0.12, 0.18, 0, 0.45, 0.08, 0.34],
    [peach, -0.105, 0.31, 0, 0.27, 0.23, 0.24],
    [0xb9673d, -0.14, 0.435, 0, 0.31, 0.10, 0.27],
    [ink, -0.08, 0.35, 0, 0.34, 0.095, 0.265],
    [0x98dce5, 0.005, 0.35, -0.14, 0.095, 0.065, 0.03],
    [0x98dce5, 0.005, 0.35, 0.14, 0.095, 0.065, 0.03],
    [red, 0.29, 0.68, 0, 0.83, 0.105, 1.76],
    [red, 0.11, -0.20, 0, 0.80, 0.10, 1.58],
    ...[-1, 1].flatMap(side => [
      [paper, 0.29, 0.68, side * 0.69, 0.84, 0.113, 0.115],
      [paper, 0.11, -0.20, side * 0.61, 0.81, 0.11, 0.105],
      [ink, -0.128, 0.24, side * 0.58, 0.046, 0.85, 0.046],
      [ink, 0.446, 0.24, side * 0.58, 0.046, 0.85, 0.046],
      [ink, 0.26, -0.33, side * 0.29, 0.075, 0.23, 0.075],
      [ink, 0.26, -0.46, side * 0.29, 0.29, 0.29, 0.15, sphere],
      [paper, 0.26, -0.46, side * 0.365, 0.115, 0.115, 0.035, sphere],
    ]),
  ])
  const propeller = model(object, [
    [ink, 0, 0, 0, 0.066, 0.92, 0.103],
    [gold, 0, 0.50, 0, 0.07, 0.09, 0.11],
    [gold, 0, -0.50, 0, 0.07, 0.09, 0.11],
  ])
  propeller.position.x = 1.16
  function animate({ vx, vy, phase }, time) {
    const facing = vx < 0 ? -1 : 1
    object.rotation.y = facing < 0 ? Math.PI + 0.32 : -0.32
    object.rotation.z = facing * (-vy * 0.085 + Math.sin(time * 3 + phase) * 0.036)
    propeller.rotation.x = time * 28
  }
  return { object, animate }
}

export function createUfo(parent, model, { ink, paper }) {
  const hull = 0x7067a2
  const rim = 0xb2b6db
  const mint = 0x63d6ac
  const object = model(parent, [
    [ink, 0, -0.16, 0, 1.18, 0.17, 0.68],
    [hull, 0, -0.045, 0, 1.77, 0.21, 0.87],
    [rim, 0, 0.067, 0, 1.51, 0.10, 0.79],
    [ink, 0, 0.14, 0, 1.04, 0.09, 0.64],
    // Stepped canopy with a small, two-eyed visitor.
    [0x438598, 0, 0.29, 0, 0.86, 0.23, 0.48],
    [0x8ed7de, 0, 0.45, 0, 0.64, 0.12, 0.41],
    [paper, -0.16, 0.45, 0.22, 0.17, 0.06, 0.05],
    [mint, 0, 0.29, 0.25, 0.40, 0.23, 0.13],
    [mint, 0, 0.41, 0.245, 0.26, 0.07, 0.10],
    ...[-1, 1].map(side => [ink, side * 0.105, 0.31, 0.32, 0.073, 0.11, 0.04]),
    [mint, 0, -0.255, 0, 0.72, 0.09, 0.52],
  ])
  const lamps = [-2, -1, 0, 1, 2].map(i => {
    const lamp = model(object, [[0xffce62, 0, 0, 0, 0.15, 0.098, 0.045]])
    lamp.position.set(i * 0.34, -0.052, 0.45)
    return lamp
  })
  function animate({ phase }, time) {
    const cycle = time * 3 + phase
    object.rotation.z = Math.sin(cycle) * 0.11
    object.rotation.x = Math.cos(cycle) * 0.09
    lamps.forEach((lamp, i) => {
      const scale = 0.78 + 0.36 * Math.cos(cycle * 2 - i * Math.PI * 0.4)
      lamp.scale.set(scale, scale, 1)
    })
  }
  return { object, animate }
}
