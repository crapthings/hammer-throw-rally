import { PIT_ASCENT_START, PIT_CLIMB_SECONDS } from './course.js'

export const PIT_LANDING = 2.45

function ease(t) {
  const p = Math.max(0, Math.min(1, t))
  return p * p * (3 - 2 * p)
}

export function pitPose(pit, stance, t, reduced = false) {
  const margin = 0.94
  const start = Math.max(margin, Math.min(pit.width - margin, pit.x - pit.left))
  const beat = (from, to) => ease((t - from) / (to - from))
  const approach = beat(0.16, 0.52)
  const stand = beat(2.93, 3.15)
  const walk = beat(3.01, 3.51)
  const turn = beat(3.42, PIT_CLIMB_SECONDS)
  const grip = beat(0.35, 0.62) * (1 - stand)
  const exit = pit.left - 1.46
  const x = pit.left + start + (margin - start) * approach
  const pose = {
    x: x + (exit - x) * beat(1.85, PIT_LANDING) + (stance - exit) * walk,
    y: -pit.depth * (1 - beat(1.35, 1.85)),
    stepWeight: 0.55 * Math.sin(Math.PI * approach) + Math.sin(Math.PI * walk),
    grip, turn,
    startled: !reduced && ((t >= 1.15 && t < 1.36) || (t >= PIT_LANDING && t < 2.69)),
  }
  if (!grip) return pose

  const pull = beat(PIT_ASCENT_START, 1.15)
  const slip = reduced ? 0 : beat(1.15, 1.34)
  const lift = beat(1.35, 1.78)
  const strain = (0.31 * pull - 0.26 * slip) * (1 - lift)
  const kick = reduced ? 0 : Math.sin(32 * t) * (1 - beat(1.9, 2.21))
  const hook = beat(1.65, 1.85)
  const transfer = beat(1.85, 2.19)
  const flop = beat(2.19, PIT_LANDING)
  const tuck = beat(2.7, 2.96)
  const reach = beat(1.78, 2.08)
  const tilt = 0.12 + 0.50 * lift + 0.35 * hook + 0.24 * transfer + 0.20 * flop - 0.76 * tuck

  // Pivot the hip around a planted knee, then release it for the belly flop.
  const arc = 0.70 + 1.60 * transfer
  const kneeX = -0.10
  const kneeY = 0.25
  const supportedX = kneeX + 0.19 * Math.cos(arc) + 0.13 - 0.19 * Math.sin(tilt)
  const supportedY = kneeY + 0.19 * Math.sin(arc) + 0.19 * Math.cos(tilt)
  const mix = (a, b, w) => a + (b - a) * w
  const chestX = mix(mix(0.75 - 0.40 * lift, supportedX, hook), -0.76, flop) - 0.39 * tuck
  const chestY = mix(mix(-0.34 + strain + 0.88 * lift, supportedY, hook), 0.42, flop) + 0.17 * tuck
  const part = (dx, y, angle = 0) => ({ x: pit.left + dx, y, angle })
  const footB = part(0.53 - 0.48 * hook - 0.60 * flop - 0.65 * tuck,
    -0.81 + strain + 1.23 * lift - 0.05 * hook - 0.06 * flop, -0.45 * hook)
  if (hook > 0 && flop < 1) {
    footB.support = { x: pit.left + kneeX, y: kneeY, weight: hook * (1 - flop) }
  }
  pose.parts = {
    chest: part(chestX, chestY, tilt),
    head: part(chestX - 0.66 * Math.sin(tilt), chestY + 0.66 * Math.cos(tilt) + 0.12 * flop, tilt * 0.48),
    grip: part(-0.23 - 0.96 * reach, 0.18 + 0.24 * Math.sin(Math.PI * reach)),
    freeHand: part(0.14 - 0.88 * beat(2.08, 2.36), 0.18),
    footB,
    footA: part(1.02 + 0.13 * kick - 0.50 * transfer - 0.78 * flop - 0.48 * tuck,
      -0.80 + strain + 0.12 * kick + 0.68 * lift + 0.58 * transfer - 0.06 * flop - 0.09 * tuck,
      -0.48 - 0.35 * kick - 0.80 * transfer),
  }
  return pose
}

// Two equal links: the joint lies on the perpendicular bisector of the
// reachable span. Clamp the target, never stretch the links to reach it.
export function solveLimb(root, target, length, bend) {
  const dx = target.x - root.x
  const dy = target.y - root.y
  const distance = Math.hypot(dx, dy)
  const ux = distance ? dx / distance : 0
  const uy = distance ? dy / distance : -1
  const half = Math.min(length, distance / 2)
  const offset = bend * Math.sqrt(Math.max(0, length * length - half * half))
  return {
    joint: { x: root.x + ux * half - uy * offset, y: root.y + uy * half + ux * offset },
    end: { x: root.x + ux * half * 2, y: root.y + uy * half * 2 },
  }
}

export function climbLimb(anchor, chest, angle, target) {
  const leg = anchor === 'footA' || anchor === 'footB'
  const near = anchor === 'footB' || anchor === 'grip'
  const root = leg ? {
    x: chest.x + 0.19 * Math.sin(angle) + (near ? -0.13 : 0.13),
    y: chest.y - 0.19 * Math.cos(angle),
  } : {
    x: chest.x - (near ? 0.43 : 0.07),
    y: chest.y + 0.10,
  }
  const length = leg ? 0.19 : 0.35
  const bend = leg || near ? -1 : 1
  // Ease into full extension so the knee doesn't snap straight at the reach limit.
  if (leg) {
    const dx = target.x - root.x
    const dy = target.y - root.y
    const d = Math.hypot(dx, dy)
    const soft = 0.09
    const excess = d - (2 * length - soft)
    if (excess > 0) {
      const ratio = (2 * length - soft * Math.exp(-excess / soft)) / d
      target = { ...target, x: root.x + dx * ratio, y: root.y + dy * ratio }
    }
  }
  const chain = solveLimb(root, target, length, bend)
  if (!target.support) return { root, ...chain }

  // Blend directions, not positions, so both segments retain their length.
  const support = target.support
  function rotateLink(base, from, to) {
    const a = Math.atan2(from.y, from.x)
    const delta = Math.atan2(to.y, to.x) - a
    const angle = a + support.weight * Math.atan2(Math.sin(delta), Math.cos(delta))
    return { x: base.x + length * Math.cos(angle), y: base.y + length * Math.sin(angle) }
  }
  const joint = rotateLink(root,
    { x: chain.joint.x - root.x, y: chain.joint.y - root.y },
    { x: support.x - root.x, y: support.y - root.y })
  const end = rotateLink(joint,
    { x: chain.end.x - chain.joint.x, y: chain.end.y - chain.joint.y },
    { x: 0.15, y: 0.12 })
  return { root, joint, end }
}
