import test from 'node:test'
import assert from 'node:assert/strict'
import { climbLimb, pitPose, PIT_LANDING } from '../src/pit-climb.js'
import { PIT_CLIMB_SECONDS } from '../src/course.js'

test('clear both walls before crossing the lip, even at the narrowest pit', () => {
  for (const width of [2.4, 4.7]) {
    for (const x of [0.21, width - 0.21]) {
      const pit = { left: 0, depth: 1.41, width, x }
      for (const reduced of [false, true]) {
        for (let i = 0; i < PIT_LANDING * 120; i++) {
          const pose = pitPose(pit, -4.25, i / 120, reduced)
          if (!pose.parts && pose.y < 0.06 && pose.x > -0.65) {
            const extent = Math.max(0.65, 0.45 + pose.stepWeight * 0.35)
            assert.ok(pose.x - extent > 0.18 && pose.x + extent < width - 0.18)
          }
        }
        const end = pitPose(pit, -4.25, PIT_CLIMB_SECONDS, reduced)
        assert.equal(end.x, -4.25)
        assert.ok(Math.abs(end.y) < 1e-8)
      }
    }
  }
})

test('both hands brace before one shoe hooks the edge and the other follows', () => {
  const pit = { left: 10, width: 2.4, x: 11, depth: 1.41 }
  const at = t => pitPose(pit, 5.75, t).parts
  for (const t of [0.7, 1.03, 1.16, 1.46]) {
    const { grip, freeHand, chest } = at(t)
    assert.ok(grip.x < freeHand.x - 0.3)
    for (const hand of [grip, freeHand]) {
      assert.equal(hand.y, 0.18)
      assert.ok(Math.hypot(hand.x - chest.x, hand.y - chest.y) < 1.15)
    }
  }
  assert.ok(at(1.85).footB.support.x < pit.left)
  assert.ok(at(1.85).footA.x > pit.left)
  assert.ok(at(PIT_LANDING).chest.angle > 1.3)
  assert.ok(at(PIT_LANDING).footA.x < pit.left)
  for (let i = 78; i < 350; i++) {
    const { footA, footB } = at(i / 120)
    for (const shoe of [footA, footB]) {
      if (shoe.x < pit.left + 0.39) assert.ok(shoe.y >= 0.30)
    }
  }
})

test('climbing keeps fixed link lengths and both hands on the lip during the pull', () => {
  const pit = { left: 10, width: 2.4, x: 11, depth: 1.41 }
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  for (let i = 78; i <= 350; i++) {
    const t = i / 120
    const parts = pitPose(pit, 5.75, t).parts
    for (const anchor of ['footA', 'footB', 'grip', 'freeHand']) {
      const { root, joint, end } = climbLimb(anchor, parts.chest, parts.chest.angle, parts[anchor])
      const leg = anchor.startsWith('foot')
      const length = leg ? 0.19 : 0.35
      assert.ok(Math.abs(distance(root, joint) - length) < 1e-8)
      assert.ok(Math.abs(distance(joint, end) - length) < 1e-8)
      if (!leg && t < 1.5) assert.ok(distance(end, parts[anchor]) < 1e-8)
      if (leg && end.x < pit.left + 0.39) assert.ok(end.y >= 0.30)
    }
  }
})

test('knee stays planted while hips move across the lip, then the player rests before rising', () => {
  const pit = { left: 10, width: 2.4, x: 11, depth: 1.41 }
  const at = t => pitPose(pit, 5.75, t)
  let previous
  for (let i = 198; i <= 294; i++) {
    const t = i / 120
    const { chest, footB } = at(t).parts
    const { joint } = climbLimb('footB', chest, chest.angle, footB)
    if (previous) assert.ok(Math.hypot(joint.x - previous.x, joint.y - previous.y) < 0.09, String(t))
    if (t >= 1.85 && t <= 2.19) {
      assert.ok(Math.hypot(joint.x - 9.9, joint.y - 0.25) < 1e-8)
    }
    previous = joint
  }
  assert.deepEqual(at(PIT_LANDING).parts, at(2.69).parts)
  assert.ok(at(2.96).parts.chest.y > at(2.69).parts.chest.y)
  assert.equal(at(PIT_CLIMB_SECONDS).turn, 1)
})
