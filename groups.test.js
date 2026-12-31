import { test } from 'node:test'
import assert from 'node:assert/strict'
import { part, properties, rotation, mounts } from './physics.js'
import { duplicateParts, groupParts, members, placeGroup, ungroup } from './groups.js'
import { encodeBuild, decodeBuild } from './build-code.js'
import { snapToPilot } from './pilot.js'
import { Vector3 } from 'three'

test('selecting the engine first keeps it as pivot regardless of part order, without accumulated drift', () => {
  const parts = [part('prop', 2.61, 0, 1.5), part('engine', 2.05, 0, 1.5)]
  groupParts(parts, [1, 0])
  assert.deepEqual(members(parts, 0), [1, 0])
  const start = structuredClone(parts)
  for (let i = 1; i <= 144; i++) {
    parts[1].r[1] = i * 2.5
    placeGroup(parts, members(parts, 1))
    const expected = new Vector3(0.56, 0, 0)
      .applyQuaternion(rotation(parts[1]))
      .add(new Vector3(...parts[1].p))
    assert.ok(expected.distanceTo(new Vector3(...parts[0].p)) < 0.036)
    assert.equal(properties(parts).power, 1)
    for (const n of parts[0].p) assert.ok(Number.isInteger(n * 20))
    for (const n of parts[0].r) assert.ok(Number.isInteger(n / 2.5))
  }
  parts[1].r = [0, 0, 0]
  placeGroup(parts, [1, 0])
  assert.deepEqual(parts, start)
  parts[1].r[1] = -34.8
  placeGroup(parts, [1, 0])
  assert.deepEqual(parts[0].p, [2.5, 0, 1.8])
  ungroup(parts, [1, 0])
  assert.deepEqual(parts[0], part('prop', 2.5, 0, 1.8, 0, 0, -35))
  assert.deepEqual(parts[1], part('engine', 2.05, 0, 1.5, 0, 0, -35))
})

test('normal and mirrored copies are independent, keep order, remain powered and share correctly', async () => {
  const parts = [part('prop', 2.61, 0, 1.5), part('engine', 2.05, 0, 1.5)]
  groupParts(parts, [1, 0])
  parts[1].r[1] = -35
  placeGroup(parts, [1, 0])
  const original = structuredClone(parts)
  assert.equal(duplicateParts(parts, 0, true), 3)
  assert.deepEqual(parts[3].p, [2.05, 0, -1.5])
  assert.deepEqual(parts[3].r, [0, 35, 0])
  assert.deepEqual(parts[2].p, [2.5, 0, -1.8])
  assert.deepEqual(members(parts, 2), [3, 2])
  assert.equal(properties(parts).power, 2)
  parts[3].r[1] = 90
  placeGroup(parts, [3, 2])
  assert.deepEqual(parts[2].p, [2.05, 0, -2.05])
  assert.equal(duplicateParts(parts, 2), 5)
  assert.deepEqual(parts[4].p, [2.05, 0.55, -2.05])
  assert.deepEqual(parts.slice(0, 2), original)
  assert.deepEqual(members(parts, 4), [5, 4])
  const b = { name: 'Twin', parts }
  assert.deepEqual(await decodeBuild(await encodeBuild(b)), b)
})

test('a mirrored solo assembly swaps limbs, reflects roll and yaw, and retains pitch', () => {
  const parts = structuredClone([mounts.pilot, mounts.engine, mounts.prop])
  for (const p of parts.slice(1)) snapToPilot(p, 'rightHand')
  groupParts(parts, [1, 2])
  parts[1].r = [30, -35, 20]
  placeGroup(parts, [1, 2])
  duplicateParts(parts, 1, true)
  for (const p of parts.slice(3)) {
    assert.deepEqual(p.r, [-30, 35, 20])
    assert.equal(p.mount, 'leftHand')
  }
  assert.equal(properties(parts).power, 2)
  const saved = structuredClone(parts)
  placeGroup(parts, [3, 4])
  assert.deepEqual(parts, saved)
  const single = [part('remote', 1, 2, 1.5, 5, 10, -35)]
  duplicateParts(single, 0, true)
  assert.deepEqual(single[1], part('remote', 1, 2, -1.5, 5, -10, 35))
})

test('a half-tick offset stays stable across zero, and mixed orientations turn around the pivot', () => {
  const parts = [part('beam'), part('short', 0, 0.025, 1, 10)]
  groupParts(parts, [0, 1])
  parts[0].p[1] = -0.05
  placeGroup(parts, [0, 1])
  assert.equal(parts[1].p[1], 0)
  parts[0].r = [0, 90, 0]
  placeGroup(parts, [0, 1])
  assert.deepEqual(parts[1].p, [1, 0, 0])
  assert.deepEqual(parts[1].r, [0, 90, 10])
})
test('shared groups reject missing pivots, conflicting poses, and invalid rotations', async () => {
  const parts = [part('engine'), part('prop', 0.56)]
  groupParts(parts, [0, 1])
  const b = { name: 'Broken', parts }
  parts[1].group = 2
  await assert.rejects(encodeBuild(b))
  parts[1].group = 1
  parts[1].p[0] = 4
  await assert.rejects(encodeBuild(b))
  parts[1].local[6] = 0
  await assert.rejects(encodeBuild(b))
})
