import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Flight, properties, part, presets, catalog, DT } from './physics.js'
import { Vector3 } from 'three'
function simulate(parts) {
  const f = new Flight(parts)
  while (!f.done && f.time < 130) f.step()
  assert.ok(f.done)
  assert.ok(Math.abs(f.q.length() - 1) < 1e-9)
  return f
}
test('the two balanced machines outdistance the powered dart and overloaded frame', () => {
  const [biplane, glider, dart, heavy] = presets.map((p) => simulate(p.parts))
  assert.ok(biplane.distance > 800 && biplane.distance < 1300)
  assert.ok(glider.distance > 350 && glider.distance < biplane.distance)
  assert.ok(dart.distance < 100 && heavy.distance < 30)
  assert.ok(!glider.power && biplane.power === 1)
  assert.ok(Math.abs(biplane.pos.z) < 1e-6)
  assert.equal(biplane.thrust, 0)
})
test('no thrust until an aligned propeller is at the shaft, each prop can be driven only once', () => {
  const engine = part('engine')
  for (const p of [part('prop', 3), part('prop', 0.56, 0, 0, 90)])
    assert.equal(properties([engine, p]).power, 0)
  assert.equal(properties([engine, engine, part('prop', 0.56)]).power, 1)
})
test('free fall from rest follows gravity in the first time step', () => {
  const f = new Flight([part('crate')])
  f.vel.setScalar(0)
  f.step()
  assert.ok(Math.abs(f.vel.y + 9.80665 * DT) < 1e-6)
  assert.ok(Math.abs(f.pos.y - (120 - (9.80665 * DT * DT) / 2)) < 1e-8)
})
test('moving a weight changes balance, inertia and range', () => {
  const centered = properties([part('crate'), part('crate')])
  const asym = properties([part('crate'), part('crate', 2, 2)])
  assert.deepEqual(asym.com.toArray(), [1, 1, 0])
  assert.ok(asym.inertia.elements[8] > centered.inertia.elements[8])
  assert.ok(asym.inertia.elements[1] < 0)
  const ranges = [-2, 2].map((x) => simulate([...presets[1].parts, part('crate', x)]).distance)
  assert.ok(Math.abs(ranges[0] - ranges[1]) > 10)
})
test('force decomposition sums to total, and off-axis additions induce three-dimensional motion', () => {
  const f = new Flight([...presets[0].parts, part('crate', 0, 0, 3)])
  for (let i = 0; i < 300; i++) f.step()
  assert.ok(Math.abs(f.pos.z) > 0.1)
  assert.ok(
    Object.values(f.loads)
      .reduce((a, b) => a.add(b), new Vector3())
      .distanceTo(f.force) < 1e-8,
  )
  assert.ok(Math.abs(f.loads.Lift.dot(f.loads.Drag)) < 1e-6)
})
test('all single parts land and repeated flights are deterministic', () => {
  for (const id in catalog) simulate([part(id)])
  assert.equal(simulate(presets[0].parts).distance, simulate(presets[0].parts).distance)
})
