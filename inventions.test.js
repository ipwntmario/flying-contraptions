import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Flight, DT, part, mounts as m, presets, properties, liftingMass } from './physics.js'

function advance(f, seconds) {
  for (let i = 0; i < Math.round(seconds / DT) && !f.done; i++) f.step()
}
const rig = [m.fuselage, m.balloon, m.burner]

test('winding restarts idle fans and wings without a phase jump or fuel use', () => {
  const f = new Flight([m.fan, m.flapper])
  const c = f.clockwork
  assert.equal(c.wind(0), false)
  const t = 19.37
  const angle = c.fanAngle(t)
  assert.equal(c.beatVelocity(t), 0)
  assert.equal(c.fanSpeed(t), 0)
  for (let i = 0; i < 5; i++) assert.ok(c.wind(t))
  assert.ok(Math.abs(c.fanAngle(t) - angle) < 1e-9)
  assert.ok(Math.abs(c.beatAngle(t)) < 1e-9)
  assert.ok(c.beatVelocity(t) > 0)
  assert.ok(c.fanAngle(t + DT) > angle)
  f.derivatives(f.q, f.vel, f.w, t)
  assert.ok(f.loads.Thrust.x > 0)
  assert.equal(f.fuelRemaining, 0)
  assert.equal(c.stamina, 50)
  assert.equal(c.beatVelocity(t + 4.01), 0)
})

test('exhaustion delays recovery and fatigue limits the total turns even over a long flight', () => {
  const c = new Flight([m.fan]).clockwork
  for (let i = 0; i < 10; i++) assert.ok(c.wind(12))
  assert.equal(c.stamina, 0)
  assert.equal(c.wind(12), false)
  for (let tick = 1; tick <= 360; tick++) c.recover(12 + tick * DT)
  assert.equal(c.stamina, 0)
  c.recover(15 + DT)
  const gain = c.stamina
  c.recover(16)
  assert.ok(c.stamina > gain && c.stamina < 2 * gain)
  let turns = 0
  for (let tick = 16 / DT; tick < 600 / DT; tick++) {
    c.recover(tick * DT)
    if (c.wind(tick * DT)) turns++
  }
  assert.ok(turns > 0 && turns < 16)
  assert.equal(c.wind(600), false)
})

test('only aligned burners work, one per envelope, independent of build order', () => {
  for (const parts of [rig, rig.toReversed(), [...rig, m.burner]]) {
    const p = properties(parts)
    assert.equal(p.burners.size, 1)
    assert.equal(p.fuelCapacity, 18)
  }
  for (const bad of [part('burner', 3, 1.25), part('burner', 0, 1.25, 0, 90), m.tank]) {
    const f = new Flight([m.balloon, bad])
    f.step()
    assert.equal(f.loads.Buoyancy.length(), 0)
    assert.equal(f.toggleBurner(), false)
  }
})
test('balloon heat, lift and stored fuel respond to burner and cutoff', () => {
  const f = new Flight([...rig, m.tank])
  const initial = f.rise
  advance(f, 4)
  assert.ok(f.rise > initial)
  assert.equal(f.fuelRemaining, 32)
  assert.ok(f.toggleBurner())
  const hot = f.rise
  const lift = f.loads.Buoyancy.y
  advance(f, 7)
  assert.ok(f.rise < hot && f.loads.Buoyancy.y < lift)
  assert.equal(f.fuelRemaining, 32)
  f.toggleBurner()
  advance(f, 32)
  assert.equal(f.fuelRemaining, 0)
  assert.equal(f.burnerOn, false)
  assert.equal(f.toggleBurner(), false)
  assert.ok(f.pos.y > 120)
  assert.ok(f.loads.Buoyancy.y > f.mass * 9.8)
  const end = f.rise
  advance(f, 4)
  assert.ok(f.rise < end)
  assert.ok(liftingMass(100) > liftingMass(100, 1))
  assert.equal(liftingMass(0), 0)
  const total = Object.values(f.loads).reduce((a, b) => a.add(b), new Vector3())
  assert.ok(total.distanceTo(f.force) < 1e-8)
  advance(f, 160)
  assert.ok(f.done)
})
test('a burner and a driven propeller share fuel, extinguishing the burner saves its share', () => {
  const f = new Flight([...rig, m.tank, m.engine, m.prop], 'Paris')
  assert.equal(f.consumers, 2)
  assert.equal(f.fuelRemaining, 27)
  advance(f, 4)
  assert.equal(f.fuelRemaining, 23)
  f.toggleBurner()
  advance(f, 4)
  assert.equal(f.fuelRemaining, 21)
  assert.ok(f.thrust > 0)
})
test('off-centre buoyancy produces a moment even at rest', () => {
  const f = new Flight([m.fuselage, part('burner', 1, 1.25), part('balloon', 1, 9.3)])
  f.vel.setScalar(0)
  f.step()
  assert.ok(f.w.z > 0)
  assert.ok(f.loads.Buoyancy.y > 0)
})
test('parachute takes time to open, pulls against the flow, and rescues the fuselage', () => {
  const f = new Flight([m.fuselage, m.chute])
  assert.equal(f.inflation(), 0)
  assert.ok(f.deployChute())
  assert.equal(f.deployChute(), false)
  advance(f, 0.8)
  assert.ok(f.inflation() > 0.4 && f.inflation() < 0.55)
  advance(f, 2)
  assert.equal(f.inflation(), 1)
  assert.ok(f.loads.Drag.dot(f.vel) < 0)
  advance(f, 40)
  assert.equal(f.landing.crash, false)
  const packed = new Flight([m.fuselage, m.chute])
  advance(packed, 40)
  assert.ok(packed.landing.crash)
  assert.equal(packed.deployChute(), false)
})
test('an upright pontoon landing can cushion a hard splashdown, only on the ocean', () => {
  for (const course of ['Meadow', 'Ocean']) {
    const f = new Flight([m.fuselage, m.floats], course)
    f.pos.y = 0.1
    f.vel.set(0, -6.7, 0)
    f.step()
    assert.equal(f.landing.crash, course === 'Meadow')
  }
})
test('new wings glide, the spring unwinds, and the anvil changes balance', () => {
  for (const wing of [m.flapper, m.soarer]) {
    const f = new Flight([m.fuselage, wing, m.tail, m.rudder])
    advance(f, 70)
    assert.ok(f.done && f.distance > 400)
    assert.ok(!f.landing.crash)
  }
  const heavy = properties([m.fuselage, m.anvil])
  assert.ok(heavy.com.x > 0 && heavy.mass === 209)
  const f = new Flight([m.fan])
  f.step()
  assert.ok(f.loads.Thrust.x > 200)
  f.derivatives(f.q, f.vel, f.w, 12)
  assert.equal(f.loads.Thrust.length(), 0)
  assert.equal(f.fuelCapacity, 0)
})
test('The Gasbag gains altitude and returns to earth even with no player input', () => {
  const f = new Flight(presets[4].parts)
  advance(f, 36)
  assert.ok(f.pos.y > 140)
  assert.equal(f.fuelRemaining, 0)
  advance(f, 100)
  assert.equal(f.landing.crash, false)
})
