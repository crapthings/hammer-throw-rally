import test from 'node:test'
import assert from 'node:assert/strict'
import { COURSE, finishZone } from '../src/course.js'

const hole = COURSE.hole
test('stopping distance awards one tier from either side', () => {
  for (const side of [-1, 1]) {
    for (const [distance, grade, bonus] of [
      [0.6, 'perfect', 1000], [0.61, 'great', 500], [2, 'great', 500],
      [2.01, 'good', 200], [4, 'good', 200], [4.01, undefined, undefined],
    ]) {
      const x = hole + side * distance
      const result = finishZone(x, x, 0, 0, true)
      assert.equal(result?.grade, grade)
      assert.equal(result?.bonus, bonus)
    }
  }
})

test('crossing the green never awards a stop bonus', () => {
  assert.equal(finishZone(hole - 3, hole - 2, 2, 0, false), undefined)
  assert.equal(finishZone(hole - 1, hole + 1, 11, 0, false), undefined)
  assert.equal(finishZone(hole, hole, 0, 18, false), undefined)
  assert.equal(finishZone(hole + 1, hole - 1, -9, 0, false).grade, 'perfect')
})
