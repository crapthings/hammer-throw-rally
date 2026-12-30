export const CHARGE_STAGES = [
  { start: 0, end: 100, seconds: 1.15, name: 'charge' },
  { start: 100, end: 120, seconds: 0.45, name: 'overload' },
  { start: 120, end: 150, seconds: 0.70, name: 'goldenCharge' },
  { start: 150, end: 200, seconds: 1.10, name: 'thunderCharge' },
]

export const MAX_CHARGE = CHARGE_STAGES.at(-1).end

export function chargePower(time) {
  for (const { start, end, seconds } of CHARGE_STAGES) {
    if (Math.abs(time - seconds) < 1e-9) return end / 100
    if (time < seconds) return (start + (end - start) * time / seconds) / 100
    time -= seconds
  }
  return MAX_CHARGE / 100
}

// Pose only: power is a ratio, and spin is the current yaw in radians.
export function chargePose(power, spin, time, reduced = false) {
  const effort = Math.min(1, power / 2)
  const strain = Math.max(0, 2 * effort - 1)
  const sway = reduced ? 0 : Math.sin(spin) * effort
  const tremor = reduced ? 0 : Math.sin(time * 40) * strain ** 2
  return {
    squat: 0.038 + 0.023 * effort + 0.005 * sway + 0.003 * tremor,
    lean: 0.19 + 0.09 * effort + 0.012 * tremor,
    shift: -0.135 - 0.065 * effort + 0.022 * sway,
    reach: 0.51 + 0.09 * effort,
    handY: 0.56 + 0.055 * effort + 0.03 * sway,
  }
}
