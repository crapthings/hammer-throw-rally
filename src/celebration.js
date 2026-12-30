// Seconds on the game clock. The renderer samples this same clock even on a slow frame.
export const REVEAL = 0.8
export const RESULTS = 3.2

function ease(t) {
  const p = Math.min(1, Math.max(0, t))
  return p * p * (3 - 2 * p)
}

function jump(time, peak, halfDuration) {
  return Math.max(0, 1 - ((time - peak) / halfDuration) ** 2)
}

export function celebrationPose(time, grade) {
  const perfect = grade === 'perfect'
  const arrival = ease((time - 0.64) / 0.68)
  // Stretch the apex of the perfect jump. The other grades keep normal gravity.
  const airtime = perfect
    ? 1.8 + (time - 1.8) * (0.48 + 0.32 * ease(Math.abs(time - 1.8) / 0.6))
    : time
  const height = perfect ? 1.32 * jump(airtime, 1.8, 0.43)
    : grade === 'great' ? 0.75 * jump(time, 1.52, 0.25) + jump(time, 2.12, 0.31)
    : 0.84 * jump(time, 1.61, 0.32)
  return {
    zoom: ease((time - 0.14) / 0.70),
    reframe: ease((time - 2.4) / (RESULTS - 2.4)),
    shake: 0.075 * Math.sin(time * 85) * (1 - ease(time / 0.19)),
    roll: ease((time - 0.14) / 0.50),
    sink: ease((time - 0.64) / (REVEAL - 0.64)),
    arrival, height,
    cheer: ease((time - 1.1) / 0.25),
  }
}
