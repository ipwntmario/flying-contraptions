import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Flight, DT, part, mounts, presets, properties } from './physics.js'
import { FlightView } from './presentation.js'

const kestrel = presets[0].parts
const advance = (flight, seconds) => {
  const steps = Math.round(seconds / DT)
  for (let i = 0; i < steps; i++) flight.step()
}

test('fuel, thrust and propeller share the same cutoff with and without reserves', () => {
  for (const tanks of [0, 1, 2]) {
    const parts = [...kestrel, ...Array(tanks).fill(mounts.tank)]
    const f = new Flight(parts)
    const view = new FlightView(f, false, null)
    const prop = [...view.propellers.values()][0]
    const expected = 18 * (1 + tanks)
    assert.equal(f.fuelRemaining, expected)
    assert.equal(f.mass, 276 + 12 * tanks)
    view.advance(16, 1)
    assert.equal(f.fuelRemaining, expected - 16)
    const initial = prop.rate
    view.advance(2, 1)
    if (tanks) {
      assert.equal(prop.rate, initial)
      assert.ok(f.thrust > 0)
      assert.equal(f.fuelRemaining, expected - 18)
    }
    advance(f, expected - f.time)
    assert.equal(f.time, expected)
    assert.equal(f.fuelRemaining, 0)
    assert.equal(f.thrust, 0)
    assert.equal(f.loads.Thrust.length(), 0)
  }
})
test('only paired engines draw from the reserve and tank location affects balance', () => {
  const twin = [
    mounts.engine,
    mounts.prop,
    part('engine', 2.05, 0, 2),
    part('prop', 2.61, 0, 2),
    mounts.tank,
  ]
  assert.equal(properties(twin).fuelCapacity, 27)
  assert.equal(properties([mounts.engine, mounts.tank]).fuelCapacity, 0)
  assert.equal(properties([mounts.rocket]).fuelCapacity, 0)
  const light = properties(kestrel)
  const heavy = properties([...kestrel, part('tank', 2, 1)])
  assert.ok(heavy.com.x > light.com.x && heavy.com.y > light.com.y)
  assert.ok(heavy.inertia.elements[8] > light.inertia.elements[8])
})
test('remote channels fire independently in any order, once each, for three simulation seconds', () => {
  const parts = [part('remote', 0, 0, 1), mounts.fuselage, part('remote', 0, 0, -1)]
  const f = new Flight(parts)
  assert.deepEqual(
    [...f.channels],
    [
      [0, 1],
      [2, 2],
    ],
  )
  advance(f, 0.5)
  assert.equal(f.loads.Thrust.length(), 0)
  assert.equal(f.fireRocket(0), false)
  assert.equal(f.fireRocket(3), false)
  assert.equal(f.fireRocket(2), true)
  f.step()
  assert.ok(f.torque.y < 0)
  assert.ok(Math.abs(f.loads.Thrust.length() - 720) < 0.001)
  assert.equal(f.fireRocket(2), false)
  advance(f, 1 - DT)
  assert.equal(f.fireRocket(1), true)
  advance(f, 2)
  assert.equal(f.burnRemaining(2), 0)
  assert.equal(f.burnRemaining(1), 1)
  assert.equal(f.fireRocket(2), false)
  advance(f, 1)
  assert.equal(f.burnRemaining(1), 0)
  assert.equal(f.fireRocket(1), false)
  assert.ok(new Flight(parts).fireRocket(1))
})
test('regular rockets remain automatic and unused channels are locked at landing', () => {
  const f = new Flight([mounts.rocket, mounts.remote])
  f.step()
  assert.equal(f.loads.Thrust.length().toFixed(1), '720.0')
  assert.equal(f.burnRemaining(1), 0)
  advance(f, 25)
  assert.ok(f.done)
  assert.equal(f.fireRocket(1), false)
})
