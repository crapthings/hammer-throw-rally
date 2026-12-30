import test from 'node:test'
import assert from 'node:assert/strict'
import { runApproach, runCycle } from '../src/run-cycle.js'
import { RUN_STEP_SECONDS } from '../src/course.js'

test('feet alternate without splitting past the shorts or sinking through the ground', () => {
  for (let i = 0; i <= 120; i++) {
    const t = i * RUN_STEP_SECONDS / 120
    const { left, right } = runCycle(t, 1)
    assert.ok(Math.abs(left.x - right.x) <= 0.7)
    assert.ok(Math.abs(left.y - runCycle(t + RUN_STEP_SECONDS, 1).right.y) < 1e-8)
    for (const foot of [left, right]) {
      assert.ok(foot.y >= 0.221 * Math.cos(foot.angle) + 0.19 * Math.abs(Math.sin(foot.angle)))
    }
  }
})

test('short runs ease into the stance without overshooting in either direction', () => {
  for (const end of [-2, 0, 2]) {
    const at = t => runApproach(0, end, t)
    assert.equal(at(0).weight, 0)
    assert.equal(at(1).weight, 0)
    assert.equal(at(1).x, end)
    assert.ok(Math.abs(at(0.99).x - end) < 0.001)
  }
})
