import { chargePose } from './charge.js'
import { runApproach, runCycle } from './run-cycle.js'
import { climbLimb, pitPose } from './pit-climb.js'
import { celebrationPose, RESULTS } from './celebration.js'
import { createHud } from './hud.js'
import { createCourseModels, createPit, createTrampoline } from './course-models.js'
import { createHammer } from './hammer.js'
import { createRescue } from './rescue.js'
import { createBird, createPlane, createUfo } from './sky-models.js'
import { createPlayer } from './player.js'
import { createCameraHandoff, followDeadzone, horizontalCameraEdges, shotHalfWidth } from './follow-camera.js'
import { createParticles } from './particles.js'
import { createHeldChain } from './held-chain.js'
import { createRagdoll, initRagdollPhysics } from './ragdoll.js'
import { COURSE, FINISH_ZONES, TRAIL_SECONDS, PIT_CLIMB_SECONDS, PIT_ASCENT_START } from './course.js'
import { createRiverbank } from './riverbank.js'
import { Application } from 'pixi.js'
import { Container3D, CubeGeometry, DirectionalLight, Material3D, Mesh3D, SphereGeometry, TorusGeometry, View3D } from '@pixi/3d'

const LANE_RENDER_MARGIN = 40

const palette = {
  blue: 0x619dc6,
  sky: 0xa6c8e2,
  paper: 0xf4f0e2,
  peach: 0xf4baa3,
  ink: 0x233b50,
  deepBlue: 0x315e80,
  clay: 0xb97764,
}

export async function createScene(canvas, onBodyImpact = () => {}) {
  await initRagdollPhysics()
  const app = new Application()
  await app.init({ canvas, width: 960, height: 456, preference: 'webgl', antialias: true, autoStart: false, background: palette.sky })

  const drawRiverbank = createRiverbank(app.stage, COURSE.length)

  const view = new View3D({ autoResize: true, environment: { skyColor: palette.paper, groundColor: palette.sky } })
  app.stage.addChild(view)
  const particles = createParticles(app.stage)
  const drawHud = createHud(app.stage, canvas.parentElement)
  view.camera.mode = 'orthographic'
  const sun = new DirectionalLight({ intensity: 2.5 })
  sun.position.set(-12, 20, 16)
  view.root.addChild(sun)
  sun.lookAt({ x: 0, y: 0, z: 0 })

  const cube = new CubeGeometry()
  const sphere = new SphereGeometry({ radius: 0.5, widthSegments: 12, heightSegments: 8 })
  const materials = new Map()
  function mesh(color, x, y, z, width, height, depth, geometry = cube) {
    if (!materials.has(color)) materials.set(color, new Material3D({ baseColor: color, roughness: 0.86 }))
    const object = new Mesh3D({ geometry, material: materials.get(color) })
    object.position.set(x, y, z)
    object.scale.set(width, height, depth)
    view.root.addChild(object)
    return object
  }

  function model(parent, pieces) {
    const group = new Container3D()
    parent.addChild(group)
    for (const piece of pieces) group.addChild(mesh(...piece))
    return group
  }

  const courseModels = createCourseModels(model, mesh)
  const drawRocket = courseModels.boostedRocket(view.root)
  const drawCoins = courseModels.coinRenderer(view.root)

  const { hole, start, length } = COURSE
  const [centerZone, inner, outer] = FINISH_ZONES
  const cup = centerZone.radius
  for (const side of [-1, 1]) {
    for (const [from, to, color] of [[cup, inner.radius, 0x36ad83], [inner.radius, outer.radius, 0x87d69b]]) {
      mesh(color, hole + side * (from + to) / 2, 0.006, 0, to - from, 0.012, 6)
      mesh(palette.paper, hole + side * to, 0.018, 0, 0.075, 0.015, 6)
    }
  }
  mesh(palette.peach, hole, -0.1, -1.75, cup * 2, 0.2, 2.5)
  mesh(palette.peach, hole, -0.1, 1.75, cup * 2, 0.2, 2.5)
  mesh(palette.ink, hole, -0.045, 0, cup * 2, 0.05, 1)
  mesh(palette.deepBlue, hole, -0.012, 0.41, cup * 2, 0.025, 0.18)
  for (const side of [-1, 1]) mesh(palette.paper, hole + side * 0.65, 0.015, 0, 0.10, 0.035, 1.1)
  mesh(palette.paper, hole, 1.3, -0.6, 0.05, 2.6, 0.05)
  mesh(0xffc34d, hole, 2.64, -0.6, 0.13, 0.13, 0.13)
  const flag = model(view.root, [
    [palette.ink, 0.56, 0, 0, 1.12, 0.58, 0.05],
    [0xe1614b, 0.56, 0, 0.03, 1.02, 0.48, 0.03],
    ...Array.from({ length: 9 }, (_, i) =>
      [palette.paper, 0.135 + (i % 3 * 2 + Math.floor(i / 3) % 2) * 0.17,
        0.16 - Math.floor(i / 3) * 0.16, 0.055, 0.17, 0.16, 0.02]),
  ])
  flag.position.set(hole, 2.26, -0.6)
  mesh(palette.paper, start, 0.012, 0, 0.08, 0.025, 5.5)

  const player = createPlayer(view.root, model, mesh, palette)
  const { parts, grip: throwingHand } = player

  const raisedArms = [player.free, throwingHand].map(hand => ({
    hand, arm: mesh(palette.peach, 0, 0, 0, 0.17, 1, 0.18),
  }))

  // A shared local frame keeps the arms and thighs aligned throughout the spin.
  const windupRig = new Container3D()
  view.root.addChild(windupRig)
  function windupLink(color, thickness, depth) {
    const link = mesh(color, 0, 0, 0, thickness, 1, depth)
    windupRig.addChild(link)
    return link
  }
  const windupLinks = [-1, 1].map(side => ({
    side, sleeve: windupLink(palette.paper, 0.19, 0.22),
    arm: windupLink(palette.peach, 0.15, 0.18),
    thigh: windupLink(palette.deepBlue, 0.20, 0.26),
  }))

  const hairSpikes = Array.from({ length: 5 }, (_, i) => {
    const spike = mesh(i % 2 ? 0xffb52f : 0xffe262, 0, 0, 0, 0.15, 0.52 - Math.abs(i - 2) * 0.09, 0.26)
    spike.visible = false
    return spike
  })
  const aura = Array.from({ length: 16 }, (_, i) => {
    const spark = mesh(i % 2 ? 0xffa421 : 0xffe570, 0, 0, 0, 0.09, 0.36, 0.09)
    spark.visible = false
    return spark
  })
  const lightning = Array.from({ length: 8 }, (_, i) => {
    const bolt = mesh(i % 2 ? 0xffd34f : 0xfff4c7, 0, 0, 0, 0.065, 1, 0.07)
    bolt.visible = false
    return bolt
  })
  const pulse = mesh(0xffd35e, 0, 0, 0, 1, 1, 1,
    new TorusGeometry({ radius: 0.5, tube: 0.012, radialSegments: 5, tubularSegments: 32 }))
  pulse.visible = false

  const hammer = createHammer(view.root, model, mesh, palette)
  const { chain, links, socket } = hammer
  const landingMarker = mesh(0xd86b29, 0, 0.015, 0, 0.75, 0.04, 0.75, sphere)
  const stars = Array.from({ length: 3 }, () => model(view.root, [
    [palette.ink, 0, 0, -0.05, 0.34, 0.16, 0.04],
    [palette.ink, 0, 0, -0.04, 0.16, 0.35, 0.04],
    [0xffae38, 0, 0, 0, 0.28, 0.10, 0.06],
    [0xffdb58, 0, 0, 0.02, 0.10, 0.29, 0.07],
    [palette.paper, 0, 0, 0.06, 0.11, 0.11, 0.03],
  ]))
  const dots = Array.from({ length: 16 }, () => mesh(0xffcc63, 0, 0, 0, 0.17, 0.17, 0.14))

  const dotOutlines = dots.map(() => mesh(0x63382d, 0, 0, 0, 0.23, 0.23, 0.11))

  const limbs = [
    ['chest', 'elbow', palette.paper], ['elbow', 'grip', palette.peach],
    ['chest', 'freeElbow', palette.paper], ['freeElbow', 'freeHand', palette.peach],
    ['hips', 'kneeA', palette.deepBlue], ['kneeA', 'footA', palette.deepBlue],
    ['hips', 'kneeB', palette.deepBlue], ['kneeB', 'footB', palette.deepBlue],
  ].map(([a, b, color]) => ({ a, b, object: mesh(color, 0, 0, 0, 0.16, 1, 0.20) }))
  let ragdoll
  const shoeAngles = new Map()
  let ragdollTime = 0
  let flinchTime = 0
  let cameraLift = 0
  let impactCamera
  let landingPulse = 0
  let lastFootBeat = 0
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let replayFocus
  let replayWeight = 0
  let finishCameraStart
  let cameraCenter
  const cameraHandoff = createCameraHandoff()
  let previousVerticalSpeed
  let verticalLead = 0
  let runEntryX
  let runCameraStart
  let recoverPose
  let wasRecovering = false
  let heldChain
  let heldOrigin
  let renderedObstacles
  const courseMeshes = new Container3D()
  view.root.addChild(courseMeshes)

  function populateCourse(obstacles) {
    courseMeshes.removeChildren().forEach((object) => object.destroy({ children: true }))
    const add = (...args) => {
      const object = mesh(...args)
      courseMeshes.addChild(object)
      return object
    }
    let edge = -LANE_RENDER_MARGIN
    for (const gap of [...obstacles.pits, { x: hole, width: cup * 2 }]) {
      const left = gap.x - gap.width / 2
      add(palette.peach, (edge + left) / 2, -0.1, 0, left - edge, 0.2, 6)
      edge = gap.x + gap.width / 2
    }
    const laneEnd = length + LANE_RENDER_MARGIN
    add(palette.peach, (edge + laneEnd) / 2, -0.1, 0, laneEnd - edge, 0.2, 6)
    for (let meter = 25; meter < hole - start; meter += 25) {
      const markX = start + meter
      if ([...obstacles.pits, ...obstacles.trampolines].some((item) => Math.abs(markX - item.x) < item.width / 2 + 0.4)) continue
      add(palette.paper, markX, 0.017, 2, 0.12, 0.026, 1.5)
    }
    return {
      pits: obstacles.pits.map(gap => createPit(courseMeshes, model, gap)),
      trampolines: obstacles.trampolines.map(pad => createTrampoline(courseMeshes, model, pad)),
      rockets: obstacles.rockets.map(() => courseModels.rocket(courseMeshes)),
      aircraft: obstacles.aircraft.map(({ kind }) => kind === 'plane'
        ? createPlane(courseMeshes, model, palette, sphere)
        : createUfo(courseMeshes, model, palette)),
      rescues: [],
      birds: obstacles.birds.map((_, index) => createBird(courseMeshes, model, palette, index)),
    }
  }
  let props
  let sceneryTime = 0
  const emptyCourse = { pits: [], trampolines: [], rockets: [], coins: [], birds: [], aircraft: [], rescues: [] }

  function animateMenu() {
    let frame
    let previous
    let time = 0
    const tick = now => {
      // The title needs less frequent redraws than the playable scene.
      if (previous !== undefined && now - previous < 32) {
        frame = requestAnimationFrame(tick)
        return
      }
      const dt = previous === undefined ? 0 : Math.min(0.05, (now - previous) / 1000)
      previous = now
      time += dt
      draw({
        phase: 'ready', x: start, y: -COURSE.radius, origin: start, obstacles: emptyCourse,
        power: 0, time, ambientTime: time, dt, effects: [], spin: 0, spinRate: 0,
        launchTime: 0, runTime: 0, recoveryTime: 0, fallTime: 0, vx: 0, vy: 0,
      })
      if (!reduced.matches) frame = requestAnimationFrame(tick)
    }
    const refresh = () => {
      cancelAnimationFrame(frame)
      previous = undefined
      tick(performance.now())
    }
    refresh()
    window.addEventListener('resize', refresh)
    reduced.addEventListener('change', refresh)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', refresh)
      reduced.removeEventListener('change', refresh)
    }
  }

  function draw({ status, finishTime = 0, x, y, phase, power, origin, trail, preview, obstacles, effects, dt, cameraDt = dt, hitStopped, hitTarget, planeReplay, time, ambientTime, spin, spinRate, fallTime, dragged, orbitAxis, launchTime, runTime, recoveryTime, pitReturn, rocketTime, vx, vy }) {
    const width = Math.max(1, canvas.clientWidth)
    const height = Math.max(1, canvas.clientHeight)
    if (app.screen.width !== width || app.screen.height !== height) app.renderer.resize(width, height)
    const finished = phase === 'holed'
    const celebration = finished ? celebrationPose(reduced.matches ? RESULTS : finishTime, status.finish.grade) : null
    if (!finished) finishCameraStart = undefined
    const throwing = phase === 'flying'
    const charging = phase === 'charging'
    const fallen = phase === 'fallen'
    const idle = phase === 'ready'
    const running = phase === 'running'
    const recovering = phase === 'recovering'
    const pitRecovery = phase === 'pitRecovery'
    if (recovering && !wasRecovering) {
      recoverPose = parts.map(({ object }) => ({
        x: object.position.x, y: object.position.y, z: object.position.z,
        rotation: object.rotation.z,
      }))
    }
    wasRecovering = recovering
    const carried = throwing && dragged
    const base = throwing ? origin : x
    const direction = base <= hole ? 1 : -1
    const ballHeight = -y
    const reach = COURSE.chainLength + 0.20
    const stanceX = base - direction * reach
    const ease = (t) => {
      const p = Math.max(0, Math.min(1, t))
      return p * p * (3 - 2 * p)
    }
    const progress = Math.min(1, runTime / 1.05)
    const reframe = running ? ease((progress - 0.5) / 0.48)
      : recovering || pitRecovery ? ease(recoveryTime / 0.85)
      : finished ? celebration.zoom : 1
    // Keep the shot's framing through flight, including bounces past the flag.
    // Only hand off to the next throwing direction while collecting the ball.
    const normal = Math.min(24, width / height * 6.5)
    const previousSize = shotHalfWidth(normal, origin, hole, reach)
    const nextSize = shotHalfWidth(normal, base, hole, reach)
    const closeUp = Math.max(3.2, width / height * (4.5 + (celebration?.reframe ?? 0) * 0.6))
    const size = previousSize + ((finished ? closeUp : nextSize) - previousSize) * reframe
    view.camera.orthographicSize = size
    const runDirection = origin <= hole ? 1 : -1
    if (!running) runEntryX = undefined
    else if (runEntryX === undefined) {
      runCameraStart = cameraCenter ?? x
      const entry = runCameraStart - runDirection * (size + 0.6)
      const takeoff = origin - runDirection * reach
      runEntryX = runDirection > 0 ? Math.max(entry, takeoff) : Math.min(entry, takeoff)
    }
    const approach = running && runApproach(runEntryX, stanceX, progress)
    let pivotX = running ? approach.x : stanceX
    const climb = pitRecovery ? pitPose(pitReturn, stanceX, recoveryTime, reduced.matches) : null
    const run = running ? runCycle(runTime, approach.weight)
      : climb ? runCycle(recoveryTime, climb.stepWeight)
      : finished ? runCycle(finishTime, Math.sin(celebration.arrival * Math.PI)) : null
    let pivotY = run?.bob ?? 0
    let cheer = 0
    if (finished) {
      pivotX = hole - 1.55 - (1 - celebration.arrival) * (size + 2)
      pivotY = celebration.height + run.bob
      cheer = celebration.cheer
    }
    const climbing = climb?.grip > 0 && !climb.startled
    if (climb) {
      pivotX = climb.x
      pivotY = climb.y + run.bob
    }
    const turnBack = climb?.turn ?? 0
    const yaw = charging ? spin : Math.PI * (turnBack < 0.5 ? -turnBack : 1 - turnBack)
    const wobble = recovering && recoveryTime > 0.75 && recoveryTime < 1.22
      ? Math.sin((recoveryTime - 0.75) * 24) * (1.22 - recoveryTime) * 0.82
      : 0
    const getUp = ease((fallTime - 1.02) / 0.43)
    const tumble = Math.min(fallTime * 8, Math.PI / 2) * (1 - getUp)
    if (fallen) pivotY = 0.44 * Math.sin(tumble)
    const roll = recovering ? wobble : fallen ? direction * tumble : 0
    flinchTime = carried ? Math.max(0, flinchTime - dt) : 0
    if (carried && (!ragdoll || launchTime < ragdollTime)) {
      ragdoll?.destroy()
      ragdoll = createRagdoll(pivotX, direction, throwingHand.object.position, length, base, (speed, impactX) => {
        flinchTime = Math.min(0.29, 0.07 + speed * 0.012)
        particles.burst('dust', impactX, 0, speed)
        onBodyImpact(speed)
      })
      ragdollTime = 0
    }
    if (carried) {
      const kick = effects.find((effect) => effect.kind === 'kick')
      if (kick) ragdoll.kick(kick.direction)
      ragdoll.advance(launchTime - ragdollTime, x, ballHeight)
      ragdollTime = launchTime
    } else if (ragdoll) {
      ragdoll.destroy()
      ragdoll = null
    }
    const turn = Math.max(0, Math.min(1, (launchTime - 0.10) / 0.83))
    const orbiting = carried && orbitAxis && ragdoll && turn > 0 && turn < 1
    const poseWeight = orbiting ? Math.min(1, turn * 6, (1 - turn) * 6, Math.max(0, ballHeight - 0.25) / 0.9) : 0
    const flightPose = orbitAxis === 'y' ? {
      head: [-0.40, 0.46], chest: [-0.20, 0.22], hips: [0, 0],
      kneeA: [-0.45, -0.26], footA: [-0.80, -0.34],
      kneeB: [-0.28, -0.45], footB: [-0.60, -0.61],
      elbow: [0.16, 0.32], grip: [0.50, 0.25],
      freeElbow: [-0.35, 0.03], freeHand: [-0.57, 0.20],
    } : {
      head: [0.06, 0.78], chest: [0, 0.47], hips: [0, 0],
      kneeA: [-0.24, -0.28], footA: [-0.42, -0.59],
      kneeB: [0.22, -0.18], footB: [0.39, -0.42],
      elbow: [0.32, 0.45], grip: [0.64, 0.36],
      freeElbow: [-0.34, 0.31], freeHand: [-0.57, 0.48],
    }

    let nodes = ragdoll?.nodes
    if (orbiting) {
      const hips = nodes.hips
      nodes = Object.fromEntries(Object.entries(flightPose).map(([name, [offsetX, offsetY]]) => {
        const point = nodes[name]
        return [name, {
          x: point.x + (hips.x + direction * offsetX - point.x) * poseWeight,
          y: point.y + (hips.y + offsetY - point.y) * poseWeight,
        }]
      }))
    }
    function placeSegment(object, start, end, z) {
      object.visible = true
      object.position.set((start.x + end.x) / 2, (start.y + end.y) / 2, z)
      object.scale.y = Math.hypot(start.x - end.x, start.y - end.y) + 0.12
      object.rotation.set(0, 0, segmentAngle(start, end))
    }
    const segmentAngle = (lower, upper) => Math.atan2(lower.x - upper.x, upper.y - lower.y)
    for (const { a, b, object } of limbs) {
      if (nodes) placeSegment(object, nodes[a], nodes[b], 0)
      else object.visible = false
    }
    const breathing = idle ? 0.045 * (1 + Math.sin(time * 4)) : 0
    const blinking = idle && time % 3.4 > 3.27
    const picking = recovering ? ease(1 - Math.abs(recoveryTime - 2.24) / 0.45) : 0
    const dusting = recovering && recoveryTime > 1.15 && recoveryTime < 1.9
    if (recovering && [1.32, 1.62, 1.84].some((beat) => recoveryTime - dt < beat && recoveryTime >= beat)) {
      particles.burst('dust', pivotX, -0.75, 2)
    }
    const windup = charging ? chargePose(power, spin, time, reduced.matches) : null
    const gather = windup ? ease(power / 0.14) : 0
    const squat = windup ? windup.squat : picking * 0.15
    // Turn toward the next throw during the deceleration, not on the ready frame.
    const facing = pitRecovery && turnBack < 0.5 ? -1
      : running && progress < 0.96 ? runDirection : direction
    const footBeat = charging ? Math.floor(spin / Math.PI) : 0
    if (footBeat > lastFootBeat && power > 0.4) {
      particles.groundEffect({ kind: 'scuff', x: pivotX + (footBeat % 2 ? 0.12 : -0.12) })
    }
    lastFootBeat = footBeat
    const dizzy = (fallen && fallTime >= 0.18 && fallTime < 1.17) || (recovering && recoveryTime < 0.94)
    const flinch = flinchTime > 0 || dusting || (fallen && fallTime >= 1.17)
    player.animate({ time, blinking, charging, power, spin, spinRate, carried, fallen, running,
      direction: facing, dizzy, flinch, startled: climb?.startled, climbing, launchTime, cheer })
    const armRaise = cheer
    parts.forEach((part, index) => {
      const leg = part === player.left || part === player.right
      if (nodes) {
        const node = nodes[part.anchor]
        const joint = nodes[part.joint]
        const tilt = leg ? segmentAngle(node, joint) : segmentAngle(joint, node)
        part.object.visible = true
        part.object.position.set(node.x, node.y, 0)
        part.object.rotation.set(0, 0, tilt)
        return
      }
      const armSwing = idle && part === throwingHand ? Math.sin(time * 4) * 0.075 : 0
      const handReach = part === throwingHand ? picking * 0.34 + (dusting ? Math.sin(recoveryTime * 32) * 0.24 : 0) : 0
      const raise = part === throwingHand || part === player.free ? armRaise : 0
      const px = (part.x * (1 + 0.6 * raise) + armSwing + handReach) * facing
      const py = part.y + (1.48 - part.y) * raise - (!leg ? squat + breathing : 0)
        - (part === throwingHand ? picking * 0.09 : 0)
      const pz = part.z
      // Bend from the hips while both shoes stay planted.
      const tilt = roll - (leg ? 0 : facing * (windup ? windup.lean : picking * 0.33))
      const hip = leg ? 0 : windup ? 0.38 : 0.38 * picking
      const shift = !leg && windup ? facing * windup.shift : 0
      const rx = px * Math.cos(tilt) - (py - hip) * Math.sin(tilt) + shift
      const ry = hip + px * Math.sin(tilt) + (py - hip) * Math.cos(tilt)
      part.object.visible = !finished || celebration.arrival > 0
      part.object.position.set(
        pivotX + rx * Math.cos(yaw) + pz * Math.sin(yaw),
        pivotY + ry,
        pz * Math.cos(yaw) - rx * Math.sin(yaw),
      )
      part.object.rotation.set(0, yaw, tilt)
      if (run && run.weight > 0) {
        const pos = part.object.position
        if (leg) {
          const foot = part === player.left ? run.left : run.right
          pos.set(pivotX + facing * foot.x, pivotY + foot.y - run.bob, (part === player.left ? -1 : 1) * 0.13 * run.weight)
          part.object.rotation.z = facing * foot.angle
        } else if (part === throwingHand || part === player.free) {
          const side = part === throwingHand ? 1 : -1
          pos.x -= facing * side * (0.16 * run.weight + 0.24 * run.swing)
          pos.y += 0.09 * run.weight
        } else {
          pos.x += facing * 0.10 * run.weight * part.y
          part.object.rotation.z -= facing * 0.09 * run.weight
        }
      }
      if (climb?.parts) {
        const target = climb.parts[part.anchor]
        const pos = part.object.position
        const reaching = recoveryTime < PIT_ASCENT_START && (part === throwingHand || part === player.free)
        const blend = reaching && part === player.free ? ease((recoveryTime - 0.48) / 0.27) : climb.grip
        const reachArc = reaching ? 0.74 * Math.sin(Math.PI * blend) : 0
        pos.x += (target.x - pos.x) * blend
        pos.y += (target.y - pos.y) * blend + reachArc
        part.object.rotation.z += (target.angle - part.object.rotation.z) * climb.grip
        // Stagger the front faces of the shoe, sleeves and fists as they overlap.
        // Keep the face in front when the player flops onto the ledge.
        if (part === player.right) pos.z += 0.13 * climb.grip
        if (part === throwingHand) pos.z += 0.34 * climb.grip
        if (part === player.free) pos.z += 0.22 * climb.grip
        if (part === player.head) pos.z += 0.35 * climb.grip
      }
      if (recovering && recoverPose) {
        const t = Math.max(0, Math.min(1, (recoveryTime - 0.25) / 0.85))
        const blend = t * t * (3 - 2 * t)
        const pose = recoverPose[index]
        const target = part.object.position
        target.set(pose.x + (target.x - pose.x) * blend, pose.y + (target.y - pose.y) * blend, pose.z + (target.z - pose.z) * blend)
        part.object.rotation.z = pose.rotation * (1 - blend) + tilt * blend
      }
    })
    function placeArm(link, a, b) {
      link.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
      link.scale.set(link.scale.x, link.scale.x, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) + 0.08)
      link.lookAt({
        x: pivotX + b.x * Math.cos(yaw) + b.z * Math.sin(yaw),
        y: pivotY + b.y,
        z: b.z * Math.cos(yaw) - b.x * Math.sin(yaw),
      })
    }
    windupRig.visible = charging
    if (windup) {
      windupRig.position.set(pivotX, pivotY, 0)
      windupRig.rotation.y = yaw
      // The jersey faces local +Z. Keep both fists centered on the tilted torso.
      const midline = windup.shift + (windup.handY - 0.38) * Math.tan(windup.lean)
      for (const { side, sleeve, arm, thigh } of windupLinks) {
        const wrist = side > 0 ? throwingHand : player.free
        const z = wrist.z + (windup.reach + side * 0.025 - wrist.z) * gather
        const fist = {
          x: facing * (wrist.x + (midline + side * 0.105 - wrist.x) * gather), z,
          y: wrist.y + (windup.handY - side * 0.023 - wrist.y) * gather,
        }
        wrist.object.position.set(
          pivotX + fist.x * Math.cos(yaw) + z * Math.sin(yaw),
          pivotY + fist.y,
          z * Math.cos(yaw) - fist.x * Math.sin(yaw),
        )
        wrist.object.rotation.z = 0
        const shoulder = { x: facing * (midline + side * 0.41), y: 0.72 - squat - side * 0.08, z: 0.10 }
        const elbow = { x: shoulder.x + facing * side * 0.04, y: fist.y - 0.055, z: 0.17 + 0.18 * gather }
        placeArm(sleeve, shoulder, elbow)
        placeArm(arm, elbow, fist)
        const knee = { x: facing * (side * 0.216 + 0.07), y: 0.31 }
        const hip = { x: facing * (windup.shift + side * 0.17), y: 0.44 - squat }
        placeSegment(thigh, hip, knee, side * 0.04)
      }
    }
    const body = player.chest.object
    if (!climb?.parts) shoeAngles.clear()
    if (climb?.parts) {
      for (const { anchor, joint, object } of [player.left, player.right, throwingHand, player.free]) {
        const pos = object.position
        const chain = climbLimb(anchor, body.position, body.rotation.z, { x: pos.x, y: pos.y, support: climb.parts[anchor].support })
        pos.set(chain.end.x, chain.end.y, pos.z)
        const upper = limbs.find(limb => limb.b === joint)
        const lower = limbs.find(limb => limb.a === joint)
        const isLeg = object === player.left.object || object === player.right.object
        // The joint caps overlap by design. Keep the sleeve behind the forearm.
        placeSegment(upper.object, chain.root, chain.joint, pos.z - (isLeg ? 0.10 : 0.145))
        // The shoe mesh already includes a shin reaching 0.215 m above the ankle.
        if (isLeg) {
          const shin = segmentAngle(chain.end, chain.joint)
          const angle = Math.max(-1.25, Math.min(1.25, shin))
          const last = shoeAngles.get(anchor) ?? object.rotation.z
          const turn = Math.max(-12 * dt, Math.min(12 * dt, angle - last))
          shoeAngles.set(anchor, last + turn)
          object.rotation.z += (last + turn - object.rotation.z) * climb.grip
          if (pos.x < pitReturn.left + 0.19) {
            const sole = 0.221 * Math.cos(object.rotation.z) + 0.19 * Math.abs(Math.sin(object.rotation.z))
            pos.y = Math.max(pos.y, sole)
          }
        } else {
          placeSegment(lower.object, chain.joint, chain.end, pos.z - 0.105)
        }
      }
    }
    for (const { hand, arm } of raisedArms) {
      arm.visible = armRaise > 0
      if (!arm.visible) continue
      const wrist = hand.object.position
      const shoulderX = pivotX + Math.sign(hand.x) * 0.42
      const shoulderY = body.position.y + 0.10
      arm.position.set((wrist.x + shoulderX) / 2, (wrist.y + shoulderY) / 2, wrist.z)
      arm.scale.y = Math.hypot(wrist.x - shoulderX, wrist.y - shoulderY)
      arm.rotation.z = Math.atan2(shoulderX - wrist.x, wrist.y - shoulderY)
    }
    const golden = charging && power >= 1.2
    const thunder = charging && power >= 1.5
    const head = player.head.object.position
    for (const [i, spike] of hairSpikes.entries()) {
      spike.visible = golden
      if (!golden) continue
      const offset = (i - 2) * 0.15
      spike.position.set(head.x + offset * Math.cos(yaw), head.y + 0.595, head.z - offset * Math.sin(yaw))
      spike.rotation.set(0, yaw, -offset * 1.8 + roll)
    }
    for (const [i, spark] of aura.entries()) {
      spark.visible = golden
      if (!golden) continue
      const rise = (time * (thunder ? 2.6 : 1.55) + i * 0.38197) % 1
      const angle = i * 2.39996 + time * 2
      const spread = 0.65 + Math.sin(rise * Math.PI) * 0.37
      spark.position.set(pivotX + Math.cos(angle) * spread, pivotY + rise * 2.25, Math.sin(angle) * spread)
      spark.scale.y = (thunder ? 0.60 : 0.40) * (1 - rise) + 0.07
      spark.rotation.z = -Math.cos(angle) * 0.35
    }
    for (const [i, bolt] of lightning.entries()) {
      bolt.visible = thunder
      if (!thunder) continue
      const side = i < 4 ? -1 : 1
      const segment = i % 4
      const beat = Math.floor(time * 11)
      const boltX = (j) => side * (0.94 + Math.sin((j + beat) * 2.4 + side) * 0.24)
      const ax = boltX(segment)
      const bx = boltX(segment + 1)
      bolt.position.set(pivotX + (ax + bx) / 2, pivotY + 0.25 + (segment + 0.5) * 0.50, 0.63)
      bolt.scale.y = Math.hypot(bx - ax, 0.50) + 0.035
      bolt.rotation.z = Math.atan2(ax - bx, 0.50)
    }
    pulse.visible = thunder
    if (thunder) {
      const wave = (time * 2.3) % 1
      pulse.position.set(pivotX, pivotY + 0.10 + wave * 0.27, 0)
      pulse.rotation.x = Math.PI / 2
      pulse.scale.set(1.18 + 2.4 * wave, 1.18 + 2.4 * wave, 1 - 0.75 * wave)
    }
    const courseChanged = renderedObstacles !== obstacles
    if (courseChanged || (finished && status.resultsReady)) particles.clear()
    if (courseChanged) {
      renderedObstacles = obstacles
      props = populateCourse(obstacles)
      heldChain = null
    }
    const stretch = poseWeight * (orbitAxis === 'y' ? 0.88 : 0.72)
    const orbitAngle = orbiting ? direction * Math.PI * 2 * turn * turn * (3 - 2 * turn) : 0
    const centerX = orbiting ? (x + nodes.hips.x) / 2 : x
    const centerY = orbiting ? (ballHeight + nodes.hips.y) / 2 : ballHeight
    const cosine = Math.cos(orbitAngle)
    const sine = Math.sin(orbitAngle)

    // Both poses orbit a common pivot that travels with the shot.
    function orbitPose(px, py, pz, separation) {
      const dx = px - centerX + separation
      if (orbitAxis === 'y') {
        const depth = pz * cosine - dx * sine
        return { x: centerX + dx * cosine + pz * sine, y: py + depth * 0.37 * poseWeight, z: depth }
      }
      const dy = py - centerY
      return { x: centerX + dx * cosine - dy * sine, y: centerY + dx * sine + dy * cosine, z: pz }
    }
    if (orbiting && turn > 0 && turn < 1) {
      const bodyObjects = [...parts.map((part) => part.object), ...limbs.map((limb) => limb.object)]
      for (const object of bodyObjects) {
        const { x: px, y: py, z: pz } = object.position
        const rolled = orbitPose(px, py, pz, -direction * stretch)
        object.position.set(rolled.x, rolled.y, rolled.z)
        if (orbitAxis === 'y') object.rotation.y += orbitAngle
        else object.rotation.z += orbitAngle
      }
    }
    const grip = throwingHand.object.position
    const hand = { x: grip.x, y: grip.y, z: grip.z }
    if (windup) {
      const other = player.free.object.position
      for (const axis of ['x', 'y', 'z']) hand[axis] += (other[axis] - grip[axis]) * gather / 2
    }
    if (idle || charging) {
      if (!heldChain || heldOrigin !== x) {
        heldChain = createHeldChain(hand, { x, y: ballHeight }, links.length)
        if (obstacles === emptyCourse) heldChain.advance(hand, yaw, direction, 0, 0.35, { x, y: ballHeight, z: 0 })
      }
      heldOrigin = x
      heldChain.advance(hand, yaw - facing * gather * Math.PI / 2, direction, charging ? spinRate : 0, dt, idle ? { x, y: ballHeight, z: 0 } : null)
    } else {
      heldChain = null
    }
    const tip = heldChain?.nodes.at(-1)
    const ballPose = orbiting && turn > 0 && turn < 1 ? orbitPose(x, ballHeight, 0, direction * stretch)
      : charging ? tip : { x, y: ballHeight, z: 0 }
    const { x: bx, y: by, z: bz } = ballPose
    const torso = player.chest.object.position
    // Use the physical chest for horizontal framing and the projectile for altitude.
    const chest = carried ? ragdoll.nodes.chest : torso
    const trackBall = throwing || running || phase === 'holed'
    const trackingMode = carried ? 'pair' : trackBall ? 'ball' : pitRecovery ? 'pit' : 'player'
    const anchorX = carried ? chest.x + (x - chest.x) * 0.45 : trackBall ? x : chest.x
    const anchorY = trackBall ? ballHeight : torso.y
    const { left: deadzoneLeft, right: deadzoneRight } = horizontalCameraEdges(size, direction)
    const playerOffset = direction > 0 ? deadzoneLeft : -deadzoneRight
    const clampCenter = (value) => Math.min(length + LANE_RENDER_MARGIN - size, Math.max(size - LANE_RENDER_MARGIN, value))
    const playerFrame = clampCenter(stanceX + playerOffset)
    // Hit stop freezes the world, while the impact offset runs on the camera clock.
    const resetCamera = courseChanged || cameraCenter === undefined
    if (resetCamera) {
      cameraCenter = playerFrame
      cameraHandoff.reset()
      cameraLift = 0
      previousVerticalSpeed = undefined
      verticalLead = 0
      impactCamera = null
      landingPulse = 0
      replayFocus = null
      replayWeight = 0
    }

    const impact = effects.find((effect) => effect.kind === 'bird' || effect.kind === 'explosion')
    if (impact) {
      const direction = Math.sign(vx) || (x <= hole ? 1 : -1)
      impactCamera = { age: 0, direction, center: cameraCenter, lift: cameraLift, strength: impact.kind === 'explosion' ? 1 : 0.56 }
    } else if (impactCamera) {
      impactCamera.age += cameraDt
      if (impactCamera.age >= 0.30) impactCamera = null
    }

    const impactAge = impactCamera?.age ?? 0.30
    const followEase = ease(impactAge / 0.24)
    const followDt = hitStopped ? 0 : cameraDt
    const target = cameraHandoff.update(trackingMode, anchorX, anchorY, followDt)
    if (!hitStopped) {
      if (throwing) {
        cameraCenter = clampCenter(followDeadzone(cameraCenter, target.x, deadzoneLeft, deadzoneRight))
      } else if (running) {
        cameraCenter = runCameraStart + (playerFrame - runCameraStart) * reframe
      } else if (recovering || pitRecovery) {
        const recoveryDuration = pitRecovery ? PIT_CLIMB_SECONDS : 2.8
        const finish = ease((recoveryTime - recoveryDuration + 0.5) / 0.48)
        const recoveryFrame = clampCenter(target.x + playerOffset)
        const desiredFrame = recoveryFrame + (playerFrame - recoveryFrame) * finish
        cameraCenter += (desiredFrame - cameraCenter) * Math.max(finish, 1 - Math.exp(-8 * followDt))
      } else if (finished) {
        finishCameraStart ??= cameraCenter
        const finalOffset = width >= 560 && width >= height ? size * 0.40 : -0.78
        const frame = hole - 0.6 + (finalOffset + 0.6) * celebration.reframe
        cameraCenter = finishCameraStart + (frame - finishCameraStart) * celebration.zoom
      } else {
        cameraCenter = playerFrame
      }
    }

    if (planeReplay) replayFocus = planeReplay
    const replayTarget = planeReplay && throwing ? ease(planeReplay.remaining / 0.55) : 0
    replayWeight += (replayTarget - replayWeight) * (1 - Math.exp(-8 * followDt))
    if (replayTarget === 0 && replayWeight < 0.001) {
      replayWeight = 0
      replayFocus = null
    }
    const followCenter = cameraCenter + ((impactCamera?.center ?? cameraCenter) - cameraCenter) * (1 - followEase)
    const replayCenter = replayFocus ? clampCenter(replayFocus.x) : followCenter

    const verticalRoom = height * size / width
    const verticalSpeed = -vy
    if (throwing && dt > 0) {
      const acceleration = previousVerticalSpeed === undefined || impactAge < 0.16
        ? 0 : Math.max(-40, Math.min(40, (verticalSpeed - previousVerticalSpeed) / dt))
      const lookTime = Math.min(0.12, Math.abs(verticalSpeed) * 0.006)
      const lead = verticalSpeed * lookTime + acceleration * lookTime ** 2 / 2
      const limit = verticalRoom * 0.20
      verticalLead += (Math.max(-limit, Math.min(limit, lead)) - verticalLead) * (1 - Math.exp(-10 * followDt))
      previousVerticalSpeed = verticalSpeed
    } else if (!throwing) {
      verticalLead = 0
      previousVerticalSpeed = undefined
    }
    if (!hitStopped) {
      const halfZoneY = verticalRoom * 0.45
      const centerY = 3.4 + cameraLift
      // Lead the ascent or descent only once the actual target crosses the box.
      const offsetY = target.y - centerY
      const overflow = Math.max(0, Math.abs(offsetY) - halfZoneY)
      const lead = offsetY * verticalLead > 0
        ? Math.sign(verticalLead) * Math.min(Math.abs(verticalLead), overflow * 0.35) : 0
      const liftTarget = Math.max(0, followDeadzone(centerY, target.y + lead, halfZoneY) - 3.4)
      const grounded = !throwing && !pitRecovery
      const desiredLift = grounded ? 0 : liftTarget
      const verticalRate = grounded ? 8 : 7 + Math.min(9, Math.abs(verticalSpeed) * 0.16)
      cameraLift += (desiredLift - cameraLift) * (1 - Math.exp(-verticalRate * followDt))
      if (cameraLift < 0.001) cameraLift = 0
    }
    const followLift = cameraLift + ((impactCamera?.lift ?? cameraLift) - cameraLift) * (1 - followEase)
    const replayLift = replayFocus ? Math.max(0, replayFocus.height - 3.9) : followLift
    const lift = followLift + (replayLift - followLift) * replayWeight

    const impactEnvelope = (1 - impactAge / 0.30) ** 2
    const impactStrength = (impactCamera?.strength ?? 0) * impactEnvelope
    const kick = Math.sin(Math.PI * Math.min(1, impactAge / 0.16))
    const vibration = Math.sin(impactAge * 79)
    // Add only a render offset. Keep the follow controller and collision freeze independent.
    landingPulse = Math.max(0, landingPulse - cameraDt / 0.19)
    for (const effect of effects) {
      if (effect.kind === 'landing' && effect.speed > 12) {
        landingPulse = Math.min(1, (effect.speed - 12) / 20)
      }
    }
    const recoil = throwing && status.sweet && !reduced.matches
      ? Math.sin(Math.PI * Math.min(1, launchTime / 0.18)) * 0.12 : 0
    const thump = reduced.matches ? 0 : 0.086 * landingPulse ** 2 * Math.sin(landingPulse * Math.PI * 3)
    const center = followCenter + (replayCenter - followCenter) * replayWeight - direction * recoil
      + (impactCamera?.direction ?? 0) * impactStrength * (0.24 * kick + 0.038 * vibration)
    const shakeY = (celebration?.shake ?? 0) + thump + impactStrength * (0.03 * kick + 0.032 * vibration)
    const pixelsPerMeter = width / (2 * size)
    const openingCenter = clampCenter(start - reach + horizontalCameraEdges(size).left)
    const groundLine = height / 2 + 3.4 * pixelsPerMeter * 0.993
    sceneryTime += dt
    const flyby = throwing && by >= 0 && !reduced.matches
      ? { x: bx, height: by, vx, speed: Math.hypot(vx, vy), carried } : null
    drawRiverbank(center, openingCenter, pixelsPerMeter / 16, groundLine,
      (lift + shakeY) * pixelsPerMeter * 0.993, sceneryTime, width, flyby, courseChanged, finished && !reduced.matches && finishTime < 2)
    view.camera.position.set(center, 9.3 + lift + shakeY, 48)
    view.camera.lookAt({ x: center, y: 3.4 + lift + shakeY, z: 0 })
    props.pits.forEach((pit, i) => {
      pit.visible = Math.abs(pit.position.x - center) < size + obstacles.pits[i].width / 2 + 1
    })
    props.trampolines.forEach(drawPad => drawPad(center, size, ambientTime))
    obstacles.rockets.forEach((pickup, index) => {
      const object = props.rockets[index]
      object.visible = !pickup.taken && Math.abs(pickup.x - center) < size + 2
      object.position.set(pickup.x, -pickup.y, 0)
      object.rotation.y = Math.sin(ambientTime * 2.4) * 0.48
      object.rotation.z = 0.35 + Math.sin(ambientTime * 3) * 0.18
    })
    obstacles.aircraft.forEach((craft, index) => {
      const { object, animate } = props.aircraft[index]
      const impactPose = hitTarget?.object === craft
      const animationTime = impactPose ? hitTarget.time : ambientTime
      object.visible = (!craft.dead || impactPose) && Math.abs(craft.x - center) < size + 3
      if (!object.visible) return
      object.position.set(craft.x, -craft.y, 0)
      animate(craft, animationTime)
    })
    obstacles.rescues.forEach((rescue, index) => {
      props.rescues[index] ??= createRescue(courseMeshes, model, palette, rescue)
      props.rescues[index]()
    })
    drawCoins(obstacles.coins, center, size, ambientTime)
    obstacles.birds.forEach((obstacle, i) => {
      const { bird, animate } = props.birds[i]
      const impactPose = hitTarget?.object === obstacle
      const animationTime = impactPose ? hitTarget.time : ambientTime
      bird.visible = (!obstacle.dead || impactPose) && Math.abs(obstacle.x - center) < size + 2
        && Math.abs(-obstacle.y - 3.4 - lift) < height / pixelsPerMeter / 2 + 2
      if (!bird.visible) return
      bird.position.set(obstacle.x, -obstacle.y, 0)
      animate(obstacle, animationTime)
    })
    const boosted = throwing && rocketTime > 0
    drawRocket(boosted, ballPose, vx, vy, ambientTime)
    const sink = celebration?.sink ?? 0
    const finishX = finished ? hole + (status.finish.from - hole) * (1 - celebration.roll) : hole
    const shotPose = finished ? { x: finishX, y: COURSE.radius - 0.43 * sink, z: 0 } : ballPose
    hammer.draw({ pose: shotPose, charging, throwing, boosted, sweet: status?.sweet, power, spin, vx, vy, launchTime,
      time: ambientTime, visible: sink < 1, sink, finished })
    if (chain.visible) {
      const loose = (throwing && !carried) || running || (recovering && recoveryTime < 2.2)
      const swing = Math.sin(launchTime * 17)
      let anchor = (running || recovering || pitRecovery) ? { x: bx - direction * 1.42, y: 0.05, z: 0.16 } : loose ? {
        x: bx - direction * COURSE.chainLength * (0.84 + 0.12 * Math.cos(launchTime * 14)),
        y: Math.max(Math.min(0.05, by), by + 0.14 + 0.46 * swing),
        z: 0.32 * Math.sin(launchTime * 12),
      } : fallen ? { x: bx - direction * 1.4, y: 0.05, z: 0.1 } : hand
      if (recovering || pitRecovery) {
        const grab = pitRecovery ? ease((recoveryTime - (PIT_CLIMB_SECONDS - 0.12)) / 0.12)
          : ease((recoveryTime - 2.2) / 0.45)
        anchor = {
          x: anchor.x + (hand.x - anchor.x) * grab,
          y: anchor.y + (hand.y - anchor.y) * grab,
          z: anchor.z + (hand.z - anchor.z) * grab,
        }
      }
      const distance = Math.hypot(bx - anchor.x, by - anchor.y, bz - anchor.z)
      const slack = Math.sqrt(Math.max(0, COURSE.chainLength ** 2 - distance ** 2)) * 0.36
      const point = (t) => {
        const curve = Math.sin(Math.PI * t)
        return {
          x: anchor.x + (bx - anchor.x) * t,
          y: Math.max(Math.min(0.045, by, anchor.y), anchor.y + (by - anchor.y) * t - curve * slack
            + (loose && !running ? 0.23 * curve * Math.sin(launchTime * 21 - t * 7) : 0)),
          z: anchor.z + (bz - anchor.z) * t,
        }
      }
      if (socket.visible) socket.lookAt(heldChain?.nodes.at(-5) ?? point(1 - 4 / links.length))
      links.forEach((joint, index) => {
        const a = heldChain?.nodes[index]
        const b = heldChain?.nodes[index + 1]
        const position = heldChain
          ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }
          : point((index + 0.5) / links.length)
        joint.position.set(position.x, position.y, position.z)
        joint.lookAt(heldChain ? b : point((index + 1) / links.length))
      })
    }
    const dizzyAge = fallen ? fallTime - 0.18 : recoveryTime
    const dizzyDuration = fallen ? 0.99 : 0.94
    stars.forEach((star, index) => {
      star.visible = dizzy
      if (!dizzy) return
      const angle = index * Math.PI * 2 / stars.length + (reduced.matches ? 0 : dizzyAge * 7)
      const size = ease(dizzyAge / 0.10) * ease((dizzyDuration - dizzyAge) / 0.20)
      star.scale.set(size * (0.88 + 0.2 * Math.cos(angle)))
      star.position.set(head.x + Math.cos(angle) * 0.51, head.y + 0.87 + Math.sin(angle) * 0.15, head.z + 0.55)
      star.rotation.z = angle
    })
    flag.rotation.y = Math.sin(ambientTime * 6) * 0.32

    landingMarker.visible = Boolean(preview)
    if (preview) landingMarker.position.x = preview.landing
    dots.forEach((dot, index) => {
      const point = throwing ? trail[index] : preview?.points[index]
      const outline = dotOutlines[index]
      dot.visible = outline.visible = Boolean(point)
      if (!point) return
      const scale = throwing
        ? Math.max(0, 1 - (launchTime - point.time) / TRAIL_SECONDS) * Math.min(1, point.speed / 44) * (0.6 + 0.15 * power)
        : 1
      dot.scale.set(0.17 * scale, 0.17 * scale, 0.14 * scale)
      outline.scale.set(0.23 * scale, 0.23 * scale, 0.11 * scale)
      outline.position.set(point.x, -point.y, 0)
      dot.position.set(point.x, -point.y, 0.10)
    })
    effects.forEach((effect) => {
      if (effect.kind === 'confetti') {
        if (!reduced.matches) particles.confetti(effect, size)
      } else if (effect.kind === 'firework') {
        if (!reduced.matches) {
          const skyX = center + effect.side * size * 0.64
          particles.firework(skyX, -3.4 - verticalRoom * 0.21, status.finish.grade, effect.side)
        }
      } else if (effect.kind === 'release') particles.release(effect)
      else if (effect.kind === 'landing' || effect.kind === 'skid') particles.groundEffect(effect)
      else if (effect.kind === 'score') particles.showScore(effect)
      else if (effect.kind === 'help') particles.showHelp(effect)
      else particles.burst(effect.kind, effect.x, effect.y, effect.speed)
    })
    particles.draw(cameraDt, center, 3.4 + lift + shakeY, pixelsPerMeter, width, height)
    drawHud(finished ? null : status, width, height, time,
      width / 2 + (pivotX - center) * pixelsPerMeter,
      groundLine + (lift + shakeY - pivotY - 2.44) * pixelsPerMeter * 0.993, obstacles)
    app.render()
    return carried && Math.hypot(x - ragdoll.nodes.grip.x, ballHeight - ragdoll.nodes.grip.y) >= COURSE.chainLength * 0.90
  }

  return {
    animateMenu,
    draw,
    isPlayerAirborne() {
      return Boolean(ragdoll && ragdoll.nodes.hips.y > 0.65 && ragdoll.nodes.footA.y > 0.23 && ragdoll.nodes.footB.y > 0.23)
    },
    destroy() {
      ragdoll?.destroy()
      app.destroy(false, { children: true })
    },
  }
}
