import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Flight, DT, mounts, part, presets } from './physics.js'
import { defaultMount, links, snapToPilot } from './pilot.js'
import { FlightView } from './presentation.js'
import { assemble } from './models.js'

function worn(id, key) {
  const p = structuredClone(mounts[id])
  snapToPilot(p, key ?? defaultMount(id, []))
  return p
}
const twin = [
  mounts.fuselage,
  part('engine', 0, 0, 1),
  part('prop', 0.56, 0, 1),
  part('engine', 0, 0, -1),
  part('prop', 0.56, 0, -1),
]
test('each rotary switch controls its own thrust, windmilling shaft and fuel use', () => {
  const f = new Flight(twin)
  const v = new FlightView(f, false)
  assert.equal(f.power, 2)
  assert.equal(f.toggleEngine(2), true)
  v.advance(1.001, 1)
  assert.equal(f.fuelRemaining, 17.5)
  assert.ok(f.thrust > 0)
  assert.ok(v.propellers.get(2).rate > v.propellers.get(4).rate)
  assert.equal(f.toggleEngine(1), true)
  v.advance(0.5, 1)
  assert.equal(f.thrust, 0)
  assert.equal(f.fuelRemaining, 17.5)
  assert.equal(f.toggleEngine(2), true)
  v.advance(1, 1)
  assert.ok(f.thrust > 0)
  assert.equal(f.fuelRemaining, 17)
  assert.equal(f.toggleEngine(3), false)
  v.advance(20, 1)
  assert.ok(f.done)
  assert.equal(f.toggleEngine(1), false)
  assert.equal(new Flight(twin).engines.get(3).on, true)
})
test('missing propellers keep their engine number and cutoff locks the switches', () => {
  const f = new Flight([part('engine', 0, 0, -4), ...presets[0].parts])
  assert.equal(f.power, 1)
  assert.equal(f.toggleEngine(1), false)
  assert.equal(f.toggleEngine(2), true)
  assert.equal(f.toggleEngine(2), true)
  const kestrel = new Flight(presets[0].parts)
  for (let i = 0; i < 18 / DT; i++) kestrel.step()
  assert.equal(kestrel.fuelRemaining, 0)
  assert.equal(kestrel.toggleEngine(1), false)
  assert.equal(kestrel.thrust, 0)
})
test('the solo rig follows bounded physical hinges and settles without moving the score', () => {
  const f = new Flight([mounts.pilot])
  const view = new FlightView(f, false)
  view.advance(0.25, 1)
  assert.ok(f.rig.joints.leftThigh.angle > 0.1)
  const expected = new Flight([mounts.pilot])
  while (!f.done) {
    f.step()
    for (const [key, j] of Object.entries(f.rig.joints)) {
      const [lo, hi] = links[key].limits
      assert.ok(j.angle >= lo && j.angle <= hi)
    }
  }
  while (!expected.done) expected.step()
  assert.equal(f.distance, expected.distance)
  assert.equal(f.landing.crash, true)
  view.pos.copy(f.pos)
  view.q.copy(f.q)
  const strike = f.pos.clone()
  view.settle(1)
  assert.ok(view.q.angleTo(f.q) > 0.01)
  assert.deepEqual(f.pos, strike)
  assert.equal(f.time, expected.time)
  assert.equal(f.distance, expected.distance)
})
test('hand loads deflect their own arm and the rendered mount matches the thrust point', () => {
  const parts = [mounts.pilot, worn('remote', 'leftHand')]
  const f = new Flight(parts)
  const idle = new Flight(parts)
  f.fireRocket(1)
  for (let i = 0; i < 30; i++) {
    f.step()
    idle.step()
  }
  assert.notEqual(f.rig.joints.leftHand.angle, idle.rig.joints.leftHand.angle)
  const rig = assemble(parts)
  f.rig.render(rig, 1)
  const rocket = rig.children[1]
  const sample = f.samples.find((s) => s.channel === 1)
  assert.ok(rocket.position.clone().add(rig.position).distanceTo(sample.r) < 1e-8)
  assert.ok(new Vector3(1, 0, 0).applyQuaternion(rocket.quaternion).distanceTo(sample.a) < 1e-8)
  assert.ok(rocket.position.distanceTo(new Vector3(...parts[1].p)) > 0.02)
  assert.deepEqual(parts[1], worn('remote', 'leftHand'))
})
test('wearable engines and propellers share a limb, and a helmet chute can save the pilot', () => {
  const f = new Flight([mounts.pilot, worn('engine', 'leftHand'), worn('prop', 'leftHand')])
  assert.equal(f.power, 1)
  const loose = worn('prop', 'leftHand')
  loose.mount = 'rightHand'
  assert.equal(new Flight([mounts.pilot, worn('engine', 'leftHand'), loose]).power, 0)
  const safe = new Flight([mounts.pilot, worn('chute')])
  safe.deployChute()
  for (let i = 0; i < 40 / DT && !safe.done; i++) safe.step()
  assert.equal(safe.landing.crash, false)
})
