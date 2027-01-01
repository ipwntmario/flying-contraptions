import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Scene, Vector3 } from 'three'
import { world } from './world.js'
import { FIRST, H } from './physics.js'

test('Paris badges distinguish new drops, default old markers to the summit and prefer the newest at a tie', () => {
  const scene = new Scene(),
    env = world(scene)
  function shape(...entries) {
    env.markers(entries.map((e) => ({ x: 10, z: 0, ...e })))
    return scene.getObjectByName('landing-markers').geometry.attributes.position.array
  }
  const top = { course: 'Paris', markerHeight: 300 }
  const lower = { course: FIRST, markerHeight: 57 }
  assert.deepEqual(shape({ course: 'Paris' }), shape(top))
  assert.deepEqual(shape({ course: FIRST }), shape(top))
  assert.notDeepEqual(shape(top), shape(lower))
  assert.deepEqual(shape(lower, top), shape(lower))
  assert.deepEqual(shape({ course: 'Ocean' }), shape({ course: 'Meadow' }))
  assert.notDeepEqual(shape({ course: 'Meadow' }), shape(top))
})

test('zoom leaves trees in place and only obstructing trees fade during orbit', () => {
  const scene = new Scene(),
    env = world(scene)
  env.remember([])
  const geometry = scene.getObjectByName('workshop-woods').geometry
  const target = new Vector3(0, H + 1, 0)
  const bounds = new Box3().setFromCenterAndSize(target, new Vector3(3, 2, 3))
  function view(x) {
    env.clearOrbit(target, 65, new Vector3(x, H + 1, 0), bounds)
    const visible = geometry.index.array.slice(0, geometry.drawRange.count)
    const faded = geometry.groups.find((g) => g.materialIndex === 1)
    return { visible: visible.sort(), dim: faded?.count || 0 }
  }
  const start = view(10)
  assert.equal(start.dim, 0)
  assert.deepEqual(view(65), start)
  const rear = view(-65)
  assert.ok(rear.dim > 0 && rear.dim < rear.visible.length)
  assert.deepEqual(rear.visible, start.visible)
  assert.deepEqual(view(-12), start)
  bounds.min.x = -24
  assert.notDeepEqual(view(10).visible, start.visible)
})
