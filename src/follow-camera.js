// A return throw mirrors the normal framing. Leave 8% of the screen beyond
// the cup, widening the view only when the normal lens cannot fit both ends.
const stanceOffset = 2 / 3
const leadingEdge = 3 / 5
export function shotHalfWidth(normal, ball, hole, reach) {
  const distance = Math.abs(ball - hole)
  // Fit the last 20 m from either side. A longer approach keeps the usual
  // view so distant throws don't shrink the player to fit the entire course.
  if (ball < hole && distance > 20) return normal
  const margin = Math.max(normal * 0.16, ball <= hole ? 1.35 : 0.85)
  const span = distance + reach
  return Math.max(normal, span / (1 + stanceOffset - 0.16), (span + margin) / (1 + stanceOffset))
}

export function horizontalCameraEdges(halfWidth, direction = 1) {
  const behind = halfWidth * stanceOffset
  const ahead = halfWidth * leadingEdge
  return direction > 0 ? { left: behind, right: ahead } : { left: ahead, right: behind }
}

export function followDeadzone(center, target, halfZone, right = halfZone) {
  const offset = target - center
  return center + Math.min(0, offset + halfZone) + Math.max(0, offset - right)
}

// Transfer tracking between objects without applying the gap between them in one frame.
export function createCameraHandoff(duration = 0.24) {
  let mode
  let age
  let offsetX
  let offsetY
  let previous
  return {
    reset() { previous = undefined },
    update(nextMode, x, y, dt) {
      if (!previous || mode !== nextMode) {
        offsetX = previous ? previous.x - x : 0
        offsetY = previous ? previous.y - y : 0
        mode = nextMode
        age = 0
      } else {
        age = Math.min(duration, age + dt)
      }
      const progress = age / duration
      const remaining = 1 - progress * progress * (3 - 2 * progress)
      previous = { x: x + offsetX * remaining, y: y + offsetY * remaining }
      return previous
    },
  }
}
