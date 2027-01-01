import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Scene, Vector3 } from 'three'
import { world } from './world.js'
import { H } from './physics.js'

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
