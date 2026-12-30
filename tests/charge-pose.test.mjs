import test from 'node:test'
import assert from 'node:assert/strict'
import { chargePose } from '../src/charge.js'

test('the lowest shorts corner clears the shoes through a full spin', () => {
  for (const power of [0, 0.72, 1, 1.2, 1.5, 2]) {
    for (let degree = 0; degree < 360; degree++) {
      for (const time of [0, Math.PI / 80, 3 * Math.PI / 80]) {
        const { squat, lean } = chargePose(power, degree * Math.PI / 180, time)
        const bottom = 0.644 - squat - 0.215 - 0.09
        const clearance = 0.38 + (bottom - 0.38) * Math.cos(lean) - 0.365 * Math.sin(lean)
        assert.ok(clearance > 0.16)
      }
    }
  }
})

test('reduced motion removes the extra sway and tremor', () => {
  assert.deepEqual(chargePose(2, 0, 0, true), chargePose(2, 1.4, 0.05, true))
})
