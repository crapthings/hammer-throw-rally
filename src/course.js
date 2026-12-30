export const COURSE = {
  start: 9.1,
  hole: 1209.1,
  length: 1230,
  chainLength: 1.55,
  radius: 0.21,
}

export const TRAIL_SECONDS = 0.55
export const RUN_STEP_SECONDS = 0.18
export const PIT_CLIMB_SECONDS = 3.6
export const PIT_ASCENT_START = 0.75
export const RESCUE_CATCH_SECONDS = 0.58

export const TRAMPOLINE_HEIGHT = 0.16

export const FINISH_ZONES = [
  { grade: 'perfect', radius: 0.6, bonus: 1000 },
  { grade: 'great', radius: 2, bonus: 500 },
  { grade: 'good', radius: 4, bonus: 200 },
]

// A rolling hammer can enter the cup. The surrounding green requires a stop.
export function finishZone(oldX, x, vx, vy, settled) {
  const offset = x - COURSE.hole
  const distance = Math.abs(offset)
  const crossed = (oldX - COURSE.hole) * offset < 0
  if ((crossed || distance <= FINISH_ZONES[0].radius) && Math.abs(vx) < 10.5 && vy < 18) {
    return FINISH_ZONES[0]
  }
  if (settled) return FINISH_ZONES.find(zone => distance <= zone.radius)
}
