import { RUN_STEP_SECONDS } from './course.js'

// Both feet pass under the hips. Only the returning foot lifts at mid-stride.
export function runCycle(time, weight) {
  const phase = Math.PI * time / RUN_STEP_SECONDS
  const swing = Math.cos(phase) * weight
  const pass = Math.sin(phase)
  const bob = 0.06 * weight * (1 - pass * pass)
  function foot(side) {
    const lift = Math.max(0, -side * pass) * weight
    return {
      x: side * (0.216 * (1 - weight) + 0.35 * swing),
      y: 0.221 + bob + lift * 0.19,
      angle: -lift * 0.48,
    }
  }
  return { left: foot(-1), right: foot(1), swing, bob, weight }
}

// Coast at constant speed, then brake to a stop over the last quarter.
export function runApproach(start, end, progress) {
  const brake = Math.max(0, (progress - 0.75) / 0.25)
  const travel = (progress - 0.125 * brake ** 2) / 0.875
  const steps = Math.min(1, Math.abs(end - start) / 3)
  return {
    x: start + (end - start) * travel,
    weight: steps * Math.min(1, progress / 0.10) * (1 - brake),
  }
}
