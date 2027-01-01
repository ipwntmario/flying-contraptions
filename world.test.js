import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { world } from './world.js'
import { H } from './physics.js'

test('the workshop forest responds to zoom and rearward builds and returns to its initial layout', () => {
  const scene = new Scene(),
    env = world(scene)
  env.remember([])
  const geometry = scene.getObjectByName('workshop-woods').geometry
  const positions = geometry.attributes.position
  function view(x, distance, tail) {
    env.clearOrbit({ x, z: 0 }, distance, tail)
    const visible = geometry.index.array.slice(0, geometry.drawRange.count)
    let nearest = Infinity
    for (const i of visible) {
      if (positions.getY(i) > H + 1)
        nearest = Math.min(nearest, Math.hypot(positions.getX(i) - x, positions.getZ(i)))
    }
    assert.ok(nearest > distance)
    return { nearest, visible }
  }
  const near = view(0, 14, -4)
  assert.ok(near.nearest < 32)
  assert.ok(view(0, 14, -14).nearest > near.nearest)
  assert.ok(view(-8, 42, -12).nearest < 60)
  assert.ok(view(0, 65, -3).nearest < 90)
  assert.deepEqual(view(0, 14, -4), near)
})
