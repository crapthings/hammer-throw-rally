import test from 'node:test'
import assert from 'node:assert/strict'
import { celebrationPose, REVEAL, RESULTS } from '../src/celebration.js'

test('the hammer settles before the grade appears and skipping lands on the final pose', () => {
  for (const grade of ['good', 'great', 'perfect']) {
    assert.equal(celebrationPose(0.1, grade).roll, 0)
    assert.equal(celebrationPose(REVEAL, grade).roll, 1)
    assert.equal(celebrationPose(REVEAL, grade).sink, 1)
    const final = celebrationPose(RESULTS, grade)
    assert.equal(final.arrival, 1)
    assert.equal(final.reframe, 1)
    assert.equal(final.cheer, 1)
    assert.ok(Math.abs(final.height) < 1e-8)
    assert.equal(Math.abs(final.shake), 0)
  }
})

test('great jumps twice and perfect holds the highest jump', () => {
  const height = (time, grade) => celebrationPose(time, grade).height
  assert.ok(height(1.52, 'great') > 0.7)
  assert.ok(height(1.79, 'great') < 0.01)
  assert.ok(height(2.12, 'great') > 0.9)
  assert.ok(height(2.12, 'good') < 0.01)
  assert.ok(height(1.6, 'perfect') > 1)
  assert.ok(height(2, 'perfect') > 1)
})
