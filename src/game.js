import { PIT_LANDING } from './pit-climb.js'
import { REVEAL, RESULTS } from './celebration.js'
import { useSettings } from './settings-store.js'
import { chargePower } from './charge.js'
import { createObstacles, moveAircraft, moveBirds, sweep } from './obstacles.js'
import { COURSE, finishZone, TRAIL_SECONDS, PIT_CLIMB_SECONDS, PIT_ASCENT_START, RESCUE_CATCH_SECONDS, TRAMPOLINE_HEIGHT } from './course.js'

const { start: TEE, hole: HOLE, length: LENGTH, radius: RADIUS } = COURSE
const GROUND = 0
const GRAVITY = 24
const EDGE = 2.6
const MAX_FRAME_DT = 0.05
const SIMULATION_STEP = 1 / 120
const STEP_TOLERANCE = 1e-9
const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

// The course has no health values, so relative impact speed estimates damage.
function impactPause(speed, weight) {
  return 0.05 + 0.05 * clamp((speed * weight - 10) / 55, 0, 1)
}

function launchVelocity(x, angle, power, sweet = false) {
  const radians = angle * Math.PI / 180
  const speed = (9 + 37.5 * Math.min(power, 1) + 30 * Math.max(0, power - 1)) * (sweet ? 1.06 : 1)
  return {
    vx: (x <= HOLE ? 1 : -1) * speed * Math.cos(radians),
    vy: -speed * Math.sin(radians) * 0.68,
  }
}

function forecast(x, angle, power, sweet, trampolines) {
  const { vx, vy } = launchVelocity(x, angle, power, sweet)
  let duration = -2 * vy / GRAVITY
  const edge = vx > 0 ? LENGTH - EDGE : EDGE
  const hitTime = (edge - x) / vx
  const at = (t) => ({
    x: t <= hitTime ? x + vx * t : edge - vx * 0.42 * (t - hitTime),
    y: -RADIUS + vy * t + GRAVITY * t * t / 2,
  })
  const matDiscriminant = vy ** 2 - 2 * GRAVITY * TRAMPOLINE_HEIGHT
  if (matDiscriminant >= 0) {
    const contactTime = (-vy + Math.sqrt(matDiscriminant)) / GRAVITY
    const contact = at(contactTime)
    if (trampolines.some((pad) => Math.abs(contact.x - pad.x) <= pad.width / 2)) duration = contactTime
  }
  return { landing: at(duration).x, points: Array.from({ length: 16 }, (_, i) => at(duration * (i + 1) / 17)) }
}

export function mountGame(canvas, onChange, draw, onCoin = () => {}, onThrow = () => {}, onBirdHit = () => {}) {
  let frame
  let paused = false
  let finishTime = 0
  let finish
  let status
  let previous
  let accumulator = 0
  let previousFlightPose
  let visualTime = 0
  let pointer = null
  let phase, x, y, vx, vy, power, angle, strokes, origin, trail, trailClock, chargeTime, spin, spinRate, fallTime, dragged, launchTime, runTime

  let preview = null
  let effects = []
  let sounds = []
  let hitStop = 0
  let hitTarget
  let bufferedAim
  let bufferedSkip = false
  let kickBuffer = 0
  let kickUsed = false
  let tetherTaut = false
  let sweet = false
  let planeReplay = null
  let rocketTime = 0
  let orbitAxis = null
  let flightDebug = 'normal'
  let recoveryTime = 0
  let pitReturn
  let enteredPit
  let lastTrampoline
  let obstacles, score, elapsed, notice, noticeTime

  function shotSettings() {
    return flightDebug === 'normal' ? { angle, power }
      : { angle: Math.max(32, angle), power: Math.max(0.65, power) }
  }

  let replayHintPending = false
  let aimConfirmed
  function rememberTip(tip) {
    try {
      useSettings.getState().markTip(tip)
    } catch (error) {
      console.warn('Could not save tutorial progress', error)
    }
  }

  function skipGuide() {
    rememberTip('guideAim')
    replayHintPending = true
    publish()
  }

  function currentTip() {
    if (phase !== 'ready' && phase !== 'charging') return
    const { seenTips } = useSettings.getState()
    if (!strokes && !seenTips.guideAim) return 'guideAim'
    if (x > HOLE && !seenTips.guideBack) return 'guideBack'
    if (Math.abs(x - HOLE) <= 50 && !seenTips.guideNear) return 'guideNear'
  }

  function publish() {
    if (replayHintPending && (phase === 'running' || phase === 'recovering' || phase === 'ready')) {
      replayHintPending = false
      announce('guideReplay')
      noticeTime = 6
    }
    const shot = shotSettings()
    preview = phase === 'charging' ? forecast(x, shot.angle, shot.power, sweet, obstacles.trampolines) : null
    status = { phase, finish, aimConfirmed, tip: currentTip(), revealed: finishTime >= REVEAL, resultsReady: finishTime >= RESULTS, slowMotion: Boolean(planeReplay), score, notice, dragged, sweet, kickAvailable: canKick(), tetherTaut, power, angle, strokes, landing: preview?.landing, position: x, height: Math.max(0, -y - RADIUS), shotDistance: Math.abs(x - origin), distance: Math.ceil(Math.abs(HOLE - x)) }
    onChange(status)
  }

  function skipFinish() {
    if (phase !== 'holed' || finishTime >= RESULTS) return
    finishTime = RESULTS
    publish()
  }

  function reset() {
    replayHintPending = false
    finishTime = 0
    finish = null
    phase = 'ready'
    effects = []
    sounds = []
    hitStop = 0
    hitTarget = bufferedAim = undefined
    bufferedSkip = false
    kickBuffer = 0
    kickUsed = tetherTaut = sweet = false
    accumulator = 0
    previousFlightPose = null
    planeReplay = null
    rocketTime = 0
    obstacles = createObstacles()
    enteredPit = null
    lastTrampoline = null
    recoveryTime = 0
    pitReturn = null
    score = elapsed = noticeTime = 0
    notice = ''
    x = origin = TEE
    y = GROUND - RADIUS
    vx = vy = power = strokes = 0
    aimConfirmed = false
    angle = 38
    trail = []
    trailClock = chargeTime = spin = spinRate = fallTime = launchTime = runTime = 0
    dragged = false
    orbitAxis = null
    if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
    pointer = null
    publish()
  }

  function aim(event) {
    const { top, height } = canvas.getBoundingClientRect()
    if (height <= 0) return
    angle = Math.round(clamp(72 - ((event.clientY - top) / height) * 68, 8, 72))
    publish()
  }

  function down(event) {
    if (paused || event.isPrimary === false || event.button !== 0 || phase !== 'ready' || planeReplay) return
    event.preventDefault()
    if (currentTip() === 'guideAim' && !aimConfirmed) {
      aimConfirmed = true
      aim(event)
      return
    }
    pointer = event.pointerId
    try {
      canvas.setPointerCapture(pointer)
    } catch {
      // The window still receives releases when capture is unavailable.
    }
    phase = 'charging'
    sweet = false
    power = chargeTime = spin = spinRate = 0
    notice = ''
    noticeTime = 0
    aim(event)
  }

  function move(event) {
    if (paused || event.isPrimary === false) return
    if (hitStop > 0) {
      bufferedAim = event.clientY
      return
    }
    if (phase === 'charging' && pointer === event.pointerId && !(event.buttons & 1)) {
      up(event)
      return
    }
    if (phase === 'ready' || pointer === event.pointerId) aim(event)
  }

  function up(event) {
    if (phase !== 'charging' || pointer !== event.pointerId || (event.buttons & 1)) return
    const tip = currentTip()
    // Protect only the introductory throw. Short taps are useful near the cup.
    if (tip === 'guideAim' && !sweet) {
      cancel(event)
      announce('guideRetry')
      publish()
      return
    }
    aim(event)
    pointer = null
    const forced = flightDebug !== 'normal'
    const carryChance = power >= 1.5
      ? 0.65 + (power - 1.5) * 0.6
      : Math.min(power, 1.2) * 0.17
    const carryRisk = sweet && power < 1.5 ? carryChance * 0.55 : carryChance
    dragged = forced || (chargeTime > 0.7 && Math.random() < carryRisk)
    orbitAxis = null
    if (dragged) {
      const motion = forced ? flightDebug : ['ragdoll', 'barrel', 'horizontal'][Math.floor(Math.random() * 3)]
      orbitAxis = motion === 'barrel' ? 'z' : motion === 'horizontal' ? 'y' : null
    }
    launchTime = 0
    rocketTime = 0
    origin = x
    enteredPit = null
    lastTrampoline = null
    const shot = shotSettings()
    const velocity = launchVelocity(x, shot.angle, shot.power, sweet)
    replayHintPending = tip === 'guideAim'
    if (sweet) {
      effects.push({ kind: 'release', x, y, angle: Math.atan2(velocity.vy, velocity.vx) })
      sounds.push({ kind: 'sweetThrow' })
      announce('sweetThrow')
    }
    kickBuffer = 0
    kickUsed = tetherTaut = false
    vx = velocity.vx
    vy = velocity.vy
    if (tip) rememberTip(tip)
    strokes++
    trail = []
    trailClock = 0
    phase = 'flying'
    previousFlightPose = null
    onThrow()
    publish()
  }

  function fall() {
    const captured = pointer
    pointer = null
    phase = 'fallen'
    fallTime = 0
    announce('overloadFall')
    if (captured !== null && canvas.hasPointerCapture(captured)) canvas.releasePointerCapture(captured)
    publish()
  }

  function mouseRelease(event) {
    if (event.button === 0 && pointer !== null) {
      up({ pointerId: pointer, clientY: event.clientY, buttons: event.buttons })
    }
  }

  function cancel(event) {
    if (phase !== 'charging' || (event.pointerId != null && event.pointerId !== pointer)) return
    const captured = pointer
    pointer = null
    if (canvas.hasPointerCapture(captured)) canvas.releasePointerCapture(captured)
    notice = ''
    noticeTime = 0
    sweet = false
    power = chargeTime = spin = spinRate = 0
    phase = 'ready'
    publish()
  }

  function canKick() {
    return phase === 'flying' && dragged && !kickUsed && !enteredPit && y < -RADIUS - 0.35
  }

  function announce(message) {
    notice = message
    noticeTime = 2
  }

  function moveAmbient(dt) {
    elapsed += dt
    moveBirds(obstacles.birds, elapsed, dt)
    moveAircraft(obstacles.aircraft, elapsed)
  }

  function freezeImpact(target, speed, weight) {
    hitStop = impactPause(speed, weight)
    hitTarget = { object: target, time: elapsed }
  }

  function advance(dt) {
    moveAmbient(dt)
    if (phase === 'holed') {
      if (finishTime >= RESULTS) return
      const before = finishTime
      finishTime = Math.min(RESULTS, finishTime + dt)
      const crossed = time => before < time && finishTime >= time
      if (crossed(REVEAL)) {
        sounds.push({ kind: 'victory', grade: finish.grade })
        effects.push({ kind: 'confetti', grade: finish.grade, x: HOLE, y: -0.3 })
        publish()
      }
      if (finish.grade !== 'good') {
        if (crossed(1.16)) effects.push({ kind: 'firework', side: -1 })
        if (crossed(1.62)) effects.push({ kind: 'firework', side: 1 })
      }
      if (finishTime === RESULTS) publish()
      return
    }
    obstacles.rescues.forEach((rescue) => {
      const previousAge = rescue.age
      rescue.age += dt
      if (!rescue.parachute && previousAge < RESCUE_CATCH_SECONDS && rescue.age >= RESCUE_CATCH_SECONDS) {
        sounds.push({ kind: 'rescue' })
      }
    })
    if (phase === 'charging') {
      // Keep spinning, but hold the first sweet spot until the learner releases.
      const guiding = status.tip === 'guideAim'
      if (!(guiding && sweet)) chargeTime += dt
      power = chargePower(chargeTime)
      spinRate = 2 + 12 * power + 4 * Math.min(chargeTime, 2.5)
      spin += dt * spinRate
      const insideWindow = (guiding && sweet) || (power >= 0.72 && Math.cos(spin) >= Math.cos(0.66))
      if (insideWindow && !sweet) sounds.push({ kind: 'sweetCue' })
      sweet = insideWindow
      const fallRate = !guiding && power > 1 ? 0.015 + 0.04 * (power - 1) ** 2 : 0
      if (flightDebug === 'normal' && fallRate > 0 && Math.random() < 1 - Math.exp(-fallRate * dt)) fall()
      publish()
    }
    if (phase === 'fallen') {
      const previousFallTime = fallTime
      fallTime += dt
      if (previousFallTime < 0.18 && fallTime >= 0.18) sounds.push({ kind: 'overload' })
      if (fallTime >= 1.45) {
        phase = 'ready'
        power = 0
        publish()
      }
    }
    if (phase === 'recovering') {
      recoveryTime += dt
      if (recoveryTime >= 2.8) {
        phase = 'ready'
        publish()
      }
    }
    if (phase === 'pitRecovery') {
      const previousRecoveryTime = recoveryTime
      recoveryTime += dt
      if (previousRecoveryTime < PIT_ASCENT_START && recoveryTime >= PIT_ASCENT_START) sounds.push({ kind: 'climb' })
      if (previousRecoveryTime < PIT_LANDING && recoveryTime >= PIT_LANDING) {
        effects.push({ kind: 'landing', x: pitReturn.left - 0.96, speed: 6 })
      }
      if (recoveryTime >= PIT_CLIMB_SECONDS) {
        pitReturn = null
        phase = 'ready'
      }
      publish()
    }
    if (phase === 'running') {
      runTime += dt
      if (runTime >= 1.05) {
        phase = 'ready'
        publish()
      }
    }
    if (phase === 'flying') {
      launchTime += dt
      if (kickBuffer > 0 && !planeReplay && canKick() && tetherTaut) {
        kickUsed = true
        kickBuffer = 0
        vx *= 0.96
        vy -= 3.4
        effects.push({ kind: 'kick', x, y, direction: Math.sign(vx) || 1 })
        sounds.push({ kind: 'kick' })
        announce('kickUsed')
      }
      kickBuffer = Math.max(0, kickBuffer - dt)
      const powered = rocketTime > 0 && !enteredPit
      rocketTime = Math.max(0, rocketTime - dt)
      if (powered && y < -RADIUS) {
        vx += Math.sign(vx) * Math.max(0, 76 - Math.abs(vx)) * dt
        vy -= 9 * dt
      }
      const oldX = x
      const oldY = y
      const floor = GROUND - RADIUS
      if (y < floor || vy !== 0) {
        y += vy * dt + GRAVITY * dt * dt / 2
        vy += GRAVITY * dt
      }
      x += vx * dt
      while (trail.length && launchTime - trail[0].time >= TRAIL_SECONDS) trail.shift()
      trailClock += dt
      if (trailClock >= 0.045 && y < floor) {
        trail.push({ x, y, time: launchTime, speed: Math.hypot(vx, vy) })
        if (trail.length > 16) trail.shift()
        trailClock %= 0.045
      }
      if (x < EDGE || x > LENGTH - EDGE) {
        x = clamp(x, EDGE, LENGTH - EDGE)
        vx *= -0.42
      }
      for (const coin of obstacles.coins) {
        if (!coin.taken && sweep(oldX, oldY, x, y, coin, RADIUS + 0.32)) {
          coin.taken = true
          score += 100
          effects.push({ kind: 'score', x: coin.x, y: coin.y, points: 100 })
          onCoin()
          announce('coin')
        }
      }
      for (const pickup of obstacles.rockets) {
        if (pickup.taken || !sweep(oldX, oldY, x, y, pickup, RADIUS + 0.55)) continue
        pickup.taken = true
        rocketTime = 1.15
        sounds.push({ kind: 'rocket' })
        vx = (Math.sign(vx) || Math.sign(HOLE - x) || 1) * Math.max(Math.abs(vx), Math.min(76, Math.abs(vx) + 20))
        vy = Math.min(vy - 5, -8)
        effects.push({ kind: 'rocket', x: pickup.x, y: pickup.y, speed: 14 })
        announce('rocket')
      }
      for (const craft of obstacles.aircraft) {
        if (craft.dead || !sweep(oldX, oldY, x, y, craft, RADIUS + (craft.kind === 'plane' ? 1.0 : 0.78))) continue
        craft.dead = true
        const impactSpeed = Math.hypot(vx - craft.vx, vy - craft.vy)
        effects.push({ kind: 'explosion', x: craft.x, y: craft.y, speed: 25 })
        sounds.push({ kind: 'explosion' })
        vx *= rocketTime > 0 ? 0.86 : 0.67
        vy -= 2
        if (craft.kind === 'plane') {
          planeReplay = { x: craft.x, height: -craft.y, remaining: 2.2 }
          obstacles.rescues.push({ x: craft.x - 0.65, y: craft.y, age: 0, parachute: true })
          obstacles.rescues.push({ x: craft.x + 0.65, y: craft.y, age: 0, parachute: false })
          effects.push({ kind: 'help', x: craft.x + 0.65, y: craft.y - 0.65 })
          announce('plane')
        } else {
          announce('ufo')
        }
        freezeImpact(craft, impactSpeed, craft.kind === 'plane' ? 1.25 : 1.05)
        publish()
        return
      }
      for (const bird of obstacles.birds) {
        if (bird.dead || bird.cooldown || !sweep(oldX + bird.vx * dt, oldY + bird.vy * dt, x, y, bird, RADIUS + 0.42)) continue
        bird.dead = true
        const relativeSpeed = Math.hypot(vx - bird.vx, vy - bird.vy)
        effects.push({ kind: 'bird', x: bird.x, y: bird.y, speed: relativeSpeed })
        const offset = clamp((y - bird.y) / 0.55, -1, 1)
        onBirdHit(relativeSpeed)
        vx = vx * (0.55 + Math.abs(offset) * 0.19) + bird.vx * 0.24
        vy = vy * 0.64 + bird.vy * 0.24
          + (offset < 0 ? -1 : 1) * Math.min(8, relativeSpeed * (0.10 + Math.abs(offset) * 0.08))
        announce('bird')
        freezeImpact(bird, relativeSpeed, 0.85)
        publish()
        return
      }
      const matFloor = floor - TRAMPOLINE_HEIGHT
      if (lastTrampoline && Math.abs(oldX - lastTrampoline.x) > lastTrampoline.width / 2) {
        lastTrampoline = null
      }
      let pad
      let contactTime
      let contactX
      let impactSpeed
      let rolling = false
      if (!enteredPit && oldY <= matFloor && y >= matFloor && vy > 1) {
        // Solve the descending time of impact so fast shots cannot skip a mat.
        const initialVy = vy - GRAVITY * dt
        const discriminant = initialVy ** 2 + 2 * GRAVITY * (matFloor - oldY)
        contactTime = clamp((-initialVy + Math.sqrt(discriminant)) / GRAVITY, 0, dt)
        contactX = oldX + (x - oldX) * contactTime / dt
        pad = obstacles.trampolines.find((item) => Math.abs(contactX - item.x) <= item.width / 2)
        impactSpeed = initialVy + GRAVITY * contactTime
      }
      if (!pad && !enteredPit && oldY > matFloor && y >= floor && vy >= 0 && Math.abs(vx) > 2.3 && x !== oldX) {
        pad = obstacles.trampolines.find((item) => item !== lastTrampoline
          && Math.min(oldX, x) <= item.x + item.width / 2
          && Math.max(oldX, x) >= item.x - item.width / 2)
        if (pad) {
          const leadingEdge = pad.x - Math.sign(vx) * pad.width / 2
          contactTime = clamp((leadingEdge - oldX) / (x - oldX), 0, 1) * dt
          contactX = oldX + (x - oldX) * contactTime / dt
          impactSpeed = Math.hypot(vx, vy)
          rolling = true
        }
      }
      if (pad) {
        const remaining = dt - contactTime
        const rebound = rolling ? Math.abs(vx) * 0.60 : impactSpeed * 0.84
        vx *= rolling ? 0.78 : 0.96
        x = contactX + vx * remaining
        y = matFloor - rebound * remaining + GRAVITY * remaining ** 2 / 2
        vy = -rebound + GRAVITY * remaining
        rocketTime = 0
        lastTrampoline = pad
        pad.lastBounce = elapsed
        sounds.push({ kind: 'trampoline', speed: impactSpeed })
        effects.push({ kind: 'trampoline', x: contactX, y: -TRAMPOLINE_HEIGHT, speed: impactSpeed })
        announce('trampoline')
        publish()
        return
      }
      const overPit = obstacles.pits.find((pit) => Math.abs(x - pit.x) < pit.width / 2 - RADIUS)
      if (y >= floor && (overPit || enteredPit)) {
        enteredPit ??= overPit
        x = clamp(x, enteredPit.x - enteredPit.width / 2 + RADIUS, enteredPit.x + enteredPit.width / 2 - RADIUS)
        if (vy === 0) vy = GRAVITY * dt
        if (y > 1.2) {
          y = 1.2
          effects.push({ kind: 'dust', x, y, speed: vy })
          sounds.push({ kind: 'pit' })
          const left = enteredPit.x - enteredPit.width / 2
          rocketTime = 0
          pitReturn = { x, left, width: enteredPit.width, depth: y + RADIUS }
          x = left - 2.5
          y = floor
          enteredPit = null
          power = vx = vy = 0
          trail = []
          recoveryTime = 0
          phase = 'pitRecovery'
          announce('pit')
        }
        publish()
        return
      }
      const settled = vy >= 0 && vy <= 4.5 && Math.abs(vx) * Math.exp(-2.5 * dt) < 0.9
      const zone = y >= floor && finishZone(oldX, x, vx, vy, settled)
      if (zone) {
        finish = { ...zone, from: x }
        score += zone.bonus
        vx = vy = 0
        phase = 'holed'
        notice = ''
        planeReplay = null
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          finishTime = RESULTS
          sounds.push({ kind: 'victory', grade: zone.grade })
        }
        x = HOLE
        y = GROUND + 0.2
      } else if (y >= floor && vy >= 0) {
        rocketTime = 0
        if (vy > 2) effects.push({ kind: 'landing', x, y: 0, speed: vy })
        // Space the skid marks by distance, independent of frame rate.
        if (vy === 0 && Math.floor(oldX / 0.32) !== Math.floor(x / 0.32)) {
          effects.push({ kind: 'skid', x, speed: Math.abs(vx) })
        }
        y = floor
        if (vy > 4.5) {
          sounds.push({ kind: 'bounce', speed: vy })
          vy *= -0.36
          vx *= 0.72
        } else {
          vy = 0
          vx *= Math.exp(-2.5 * dt)
          if (settled) {
            phase = dragged ? 'recovering' : 'running'
            recoveryTime = 0
            runTime = 0
            power = 0
            trail = []
          }
        }
      }
      publish()
    }
  }

  function render(time, dt = 0, cameraDt = dt, hitStopped = false) {
    const blend = Math.min(1, accumulator / SIMULATION_STEP)
    const pose = !hitStopped && phase === 'flying' ? previousFlightPose : null
    const renderX = pose ? pose.x + (x - pose.x) * blend : x
    const renderY = pose ? pose.y + (y - pose.y) * blend : y
    tetherTaut = Boolean(draw({ status, finishTime, x: renderX, y: renderY, phase, power, angle, origin, trail, preview, obstacles, effects, sounds, dt, cameraDt, hitStopped, hitTarget, planeReplay, time, ambientTime: elapsed, spin, spinRate, fallTime, dragged, orbitAxis, launchTime, runTime, recoveryTime, pitReturn, rocketTime, vx, vy }))
    effects = []
    sounds = []
  }

  function tick(now) {
    const dt = previous === undefined ? 0 : clamp((now - previous) / 1000, 0, MAX_FRAME_DT)
    previous = now
    const frozenDt = Math.min(hitStop, dt)
    hitStop -= frozenDt
    if (noticeTime > 0 && (noticeTime -= dt) <= 0) {
      notice = ''
      publish()
    }
    if (frozenDt > 0) {
      moveAmbient(frozenDt * (planeReplay ? 0.40 : 1))
      if (hitStop === 0) {
        hitTarget = undefined
        if (bufferedSkip) {
          planeReplay = null
          bufferedSkip = false
          publish()
        }
        if (bufferedAim !== undefined) {
          aim({ clientY: bufferedAim })
          bufferedAim = undefined
        }
      }
    }
    const activeDt = dt - frozenDt
    const simulationBudget = planeReplay ? activeDt * 0.40 : activeDt
    if (planeReplay && activeDt > 0) {
      planeReplay.remaining -= activeDt
      if (planeReplay.remaining <= 0) {
        planeReplay = null
        publish()
      }
    }

    accumulator += simulationBudget
    let simulationDt = 0
    while (hitStop === 0 && accumulator + STEP_TOLERANCE >= SIMULATION_STEP) {
      accumulator = Math.max(0, accumulator - SIMULATION_STEP)
      previousFlightPose = phase === 'flying' ? { x, y } : null
      advance(SIMULATION_STEP)
      simulationDt += SIMULATION_STEP
      if (hitStop > 0) {
        // Start the impact pause at the collision and discard unused pre-impact steps.
        accumulator = 0
        previousFlightPose = null
      }
    }
    visualTime += activeDt
    const hitStopped = hitStop > 0
    render(visualTime, hitStopped ? 0 : simulationDt, dt, hitStopped)
    frame = requestAnimationFrame(tick)
  }

  function flightAction(event) {
    if (paused || event.code !== 'Space' || (!planeReplay && !canKick())) return
    event.preventDefault()
    if (event.repeat) return
    if (!planeReplay) {
      kickBuffer = 0.18
      return
    }
    if (hitStop > 0) {
      bufferedSkip = true
      return
    }
    planeReplay = null
    publish()
  }

  // Capture loss only changes event routing. A mouse release still reaches window.
  function lostCapture(event) {
    if (event.pointerType !== 'mouse' || currentTip() === 'guideAim') cancel(event)
  }
  const listeners = { pointerdown: down, pointermove: move, lostpointercapture: lostCapture }
  const windowListeners = { pointerup: up, mouseup: mouseRelease, pointercancel: cancel, keydown: flightAction }
  // A capturing blur listener would also cancel when a button loses focus.
  window.addEventListener('blur', cancel)
  Object.entries(windowListeners).forEach(([name, handler]) => window.addEventListener(name, handler, true))
  Object.entries(listeners).forEach(([name, handler]) => canvas.addEventListener(name, handler))
  reset()
  render(0)
  frame = requestAnimationFrame(tick)
  return {
    reset, skipFinish, skipGuide,
    get finished() { return phase === 'holed' },
    setPaused(value) {
      if (paused === value) return
      paused = value
      if (paused) {
        cancelAnimationFrame(frame)
        if (phase === 'charging') {
          cancel({ type: 'pause' })
          render(visualTime)
        }
      } else {
        previous = undefined
        frame = requestAnimationFrame(tick)
      }
    },
    setFlightDebug(mode) {
      flightDebug = mode
      publish()
    },
    destroy() {
      cancelAnimationFrame(frame)
      window.removeEventListener('blur', cancel)
      Object.entries(windowListeners).forEach(([name, handler]) => window.removeEventListener(name, handler, true))
      Object.entries(listeners).forEach(([name, handler]) => canvas.removeEventListener(name, handler))
    },
  }
}
