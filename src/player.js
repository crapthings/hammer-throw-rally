// Local coordinates in metres, with each group centred on its physics anchor.
export function createPlayer(root, model, mesh, palette) {
  const { ink, peach, deepBlue, paper, clay } = palette
  const red = 0xd9503e
  const blush = 0xe78870
  const parts = []
  function part(anchor, joint, x, y, z, pieces) {
    const object = model(root, pieces)
    const item = { anchor, joint, x, y, z, object }
    parts.push(item)
    return item
  }

  const leg = [
    [deepBlue, 0, 0.105, 0, 0.30, 0.22, 0.32],
    [paper, 0, -0.045, 0, 0.21, 0.14, 0.25],
    [ink, 0.025, -0.14, 0, 0.32, 0.10, 0.34],
    [red, 0.025, -0.155, 0, 0.16, 0.05, 0.35],
    [paper, 0.025, -0.202, 0, 0.33, 0.038, 0.35],
  ]
  const left = part('footA', 'kneeA', -0.216, 0.221, 0, leg)
  const right = part('footB', 'kneeB', 0.216, 0.221, 0, leg)
  const chest = part('chest', 'hips', 0, 0.644, 0, [
    [deepBlue, 0, -0.215, 0, 0.73, 0.18, 0.44],
    [paper, 0, 0.045, 0, 0.74, 0.47, 0.48],
    [deepBlue, 0.04, 0.24, 0, 0.32, 0.09, 0.49],
    // Sleeve cuffs and varsity number 7.
    ...[-1, 1].flatMap(side => [
      [paper, side * 0.4, 0.12, 0, 0.2, 0.26, 0.42],
      [deepBlue, side * 0.4, 0.005, 0, 0.21, 0.065, 0.43],
      [deepBlue, side * 0.05, 0.105, side * 0.25, 0.19, 0.06, 0.03],
      [deepBlue, side * 0.11, -0.005, side * 0.25, 0.068, 0.17, 0.03],
    ]),
  ])
  const hem = mesh(paper, 0, -0.174, 0, 0.76, 0.067, 0.49)
  chest.object.addChild(hem)
  const head = part('head', 'chest', 0.063, 1.287, 0, [
    [peach, 0, -0.075, 0, 0.90, 0.60, 0.64],
    [ink, -0.035, 0.30, 0, 0.97, 0.24, 0.69],
    [ink, -0.11, 0.43, 0, 0.66, 0.09, 0.56],
    [ink, 0.16, 0.46, 0.05, 0.20, 0.11, 0.34],
    [ink, -0.05, -0.025, -0.29, 0.94, 0.46, 0.15],
    [ink, -0.385, 0.005, 0, 0.19, 0.39, 0.67],
    [peach, -0.44, -0.12, 0.28, 0.16, 0.17, 0.15],
    [red, -0.035, 0.17, 0, 0.99, 0.115, 0.74],
    [red, -0.545, 0.16, -0.16, 0.15, 0.15, 0.20],
    [blush, -0.18, -0.145, 0.325, 0.13, 0.058, 0.025],
    [blush, 0.374, -0.145, 0.325, 0.11, 0.058, 0.025],
  ])
  function detail(color, x, y, z, w, h, d) {
    const piece = mesh(color, x, y, z, w, h, d)
    head.object.addChild(piece)
    return piece
  }
  const ties = [0, 1].map(i => detail(red, 0, 0, -0.16 + i * 0.08, 0.32 - i * 0.08, 0.085, 0.09))
  const eyes = [-0.055, 0.24].map(x => detail(ink, x, -0.035, 0.33, 0.078, 0.13, 0.04))
  const whites = eyes.map(eye => detail(paper, eye.position.x, -0.028, 0.331, 0.174, 0.175, 0.022))
  const crosses = eyes.map(eye => detail(ink, eye.position.x, -0.035, 0.355, 0.05, 0.17, 0.018))
  const sweat = detail(0x68c9e5, -0.29, 0, 0.36, 0.072, 0.11, 0.05)
  const mouth = detail(clay, 0.14, -0.212, 0.33, 0.15, 0.058, 0.04)
  const grip = part('grip', 'elbow', 0.4545, 0.7065, 0.1305, [
    [peach, 0, 0, 0, 0.275, 0.22, 0.29],
    [red, -0.098, 0, 0, 0.065, 0.23, 0.30],
  ])
  // Separate the fist face (z = 0.285) from the jersey hem (z = 0.245).
  const free = part('freeHand', 'freeElbow', -0.415, 0.54, 0.17, [
    [peach, 0, 0, 0, 0.20, 0.20, 0.23],
  ])

  // Mirror the silhouette without flipping the jersey number or mesh normals.
  let facing = 1
  function animate({ time, blinking, charging, power, spin = 0, spinRate = 0, carried, fallen, running, direction, dizzy, flinch, startled, climbing, launchTime, cheer }) {
    if (direction !== facing) {
      for (const part of [head, grip, left, right]) {
        for (const piece of part.object.children) piece.position.x *= -1
      }
      facing = direction
    }
    // Move the knee blocks over the toes while the soles stay on the ground.
    for (const foot of [left, right]) {
      const knee = foot.object.children[0]
      knee.position.x = charging ? direction * (0.055 + 0.025 * power) : 0
      knee.rotation.z = charging ? -direction * 0.26 : 0
    }
    const alarm = (startled || carried || fallen) && !dizzy && !flinch
    const wince = flinch || climbing || (charging && power >= 1.5)
    eyes.forEach((eye, i) => {
      const side = i ? 1 : -1
      whites[i].visible = alarm
      crosses[i].visible = dizzy
      crosses[i].rotation.z = -Math.PI / 4
      eye.position.x = whites[i].position.x + (alarm ? direction * 0.029 : 0)
      eye.position.z = alarm ? 0.36 : 0.33
      eye.scale.set(dizzy ? 0.05 : wince ? 0.15 : 0.078,
        dizzy ? 0.17 : blinking || wince ? 0.038 : charging || alarm ? 0.095 : 0.13, 0.04)
      eye.rotation.z = dizzy ? Math.PI / 4 : wince ? side * direction * 0.4
        : charging ? -side * direction * 0.32 : 0
    })
    const gasp = alarm ? Math.sin(launchTime * 17) : 0
    mouth.scale.set(alarm ? 0.15 + 0.035 * gasp : wince ? 0.22 : 0.15,
      alarm ? 0.17 - 0.02 * gasp : dizzy ? 0.04 : 0.058, 0.04)
    sweat.visible = alarm || climbing || (charging && power > 1)
    sweat.position.y = 0.035 - 0.16 * ((time * 2.8) % 1)
    sweat.rotation.z = -direction * 0.20
    if (cheer > 0.5) {
      eyes.forEach((eye, i) => {
        eye.scale.set(0.13, 0.044, 0.04)
        eye.rotation.z = direction * (i ? -0.33 : 0.33)
      })
      mouth.scale.set(0.22, 0.11, 0.04)
    }
    const wind = charging ? Math.min(1, spinRate / 32) : 0
    hem.rotation.z = wind * 0.11 * Math.sin(spin - 0.4)
    hem.scale.x = 0.76 + wind * 0.09
    ties.forEach((tie, i) => {
      const angle = 0.42 * i - (running || charging || carried ? 0.32 : 0.04)
        + Math.sin((charging ? spin : time * 7) + i) * (0.14 + wind * 0.17)
      tie.scale.x = 0.32 - i * 0.08 + wind * 0.14
      tie.rotation.z = angle * direction
      tie.position.x = (-0.56 - tie.scale.x * Math.cos(angle) / 2) * direction
      tie.position.y = 0.16 - tie.scale.x * Math.sin(angle) / 2
    })
  }
  return { parts, left, right, chest, head, grip, free, animate }
}
