import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { Flight, part, presets, properties, judgeLanding, mounts, DT } from './physics.js'
import { FlightView } from './presentation.js'

test('crew portraits follow the establishing shot in seat order and hold the physics clock', () => {
  const f = new Flight([mounts.fuselage, mounts.gondola], 'Paris')
  const heads = [{}, {}]
  const view = new FlightView(f, true, heads)
  assert.ok(view.establishing)
  view.advance(2.7, 8)
  assert.ok(!view.establishing)
  assert.equal(view.head, heads[0])
  view.advance(3.7, 8)
  assert.equal(view.head, heads[1])
  assert.equal(f.time, 0)
  view.advance(2.3, 8)
  assert.equal(view.intro, 0)
  view.advance(0.1, 1)
  assert.ok(f.time > 0)
})

test('the first gallery uses the Paris film sequence and a shorter 57 m drop', () => {
  const f = new Flight([mounts.pilot], 'Eiffel Tower (first platform)')
  assert.equal(f.pos.y, 57)
  const view = new FlightView(f, true, null)
  assert.ok(view.establishing)
  const top = new Flight([mounts.pilot], 'Paris')
  while (!f.done) f.step()
  while (!top.done) top.step()
  assert.ok(f.time < top.time && f.distance < top.distance)
})
test('Paris starts at the tower and preserves the same landing in either camera mode', () => {
  for (const [index, crash] of [false, false, true, true].entries()) {
    const parts = presets[index].parts
    const f = new Flight(parts, 'Paris')
    assert.equal(f.pos.y, 300)
    assert.equal(new Flight(parts, 'Ocean').pos.y, 120)
    const view = new FlightView(f, true, null)
    assert.ok(view.establishing)
    view.advance(1, 8)
    assert.equal(f.time, 0)
    view.advance(2, 8)
    assert.equal(view.intro, 0)
    view.advance(25, 8)
    assert.ok(f.done)
    assert.equal(f.landing.crash, crash)
    const chase = new FlightView(new Flight(parts, 'Paris'), false, null)
    chase.advance(25, 8)
    assert.equal(chase.f.distance, f.distance)
    assert.deepEqual(chase.f.landing, f.landing)
    for (const aspect of [16 / 9, 390 / 844]) {
      const camera = new PerspectiveCamera(34, aspect, 0.12, 3400)
      view.frame(camera, view.pos, 0)
      camera.updateMatrixWorld()
      const plane = view.pos.clone().project(camera)
      const family = new Vector3(view.pos.x - 3, 1.6, view.pos.z - 9.4).project(camera)
      assert.ok(plane.x > -1 && plane.x < 0)
      assert.ok(family.x > 0 && family.x < 1)
    }
  }
})

test('Kestrel coasts into windmilling after fuel cutoff, in both camera modes', () => {
  for (const film of [false, true]) {
    const parts = presets[0].parts
    const f = new Flight(parts)
    const view = new FlightView(f, film, null)
    const prop = view.propellers.get(parts.findIndex((p) => p.id === 'prop'))
    view.advance(16, 1)
    assert.ok(f.thrust > 0)
    const powered = prop.rate
    view.advance(2, 1)
    assert.ok(prop.rate > 0 && prop.rate < powered)
    for (const seconds of [20, 30, 45]) {
      view.advance(seconds - f.time, 1)
      assert.equal(f.thrust, 0)
      const phase = prop.display
      view.advance(1 / 60, 1)
      assert.ok(prop.display > phase)
      assert.ok(prop.display - phase < powered / 60)
    }
    view.advance(10, 1)
    assert.ok(f.done)
    const final = prop.display
    view.advance(1, 1)
    assert.equal(prop.display, final)
  }
})

test('chase view interpolates without reversing direction or introducing frame-dependent offsets', () => {
  for (const speed of [1, 8]) {
    const f = new Flight(presets[0].parts)
    const view = new FlightView(f, false, null)
    const camera = new PerspectiveCamera(34, 16 / 9)
    const offset = new Vector3(-8, 4, 16)
    let last = -1,
      previous = -1
    for (let i = 0; i < 70; i++) {
      view.advance([0.005, 0.011, 0.006, 0.022][i % 4], speed)
      view.frame(camera, view.pos, 0)
      assert.ok(camera.position.clone().sub(view.pos).distanceTo(offset) < 1e-9)
      assert.ok(view.pos.x >= last)
      if (i > 2) assert.ok(view.pos.x > last)
      assert.ok(view.time >= previous)
      last = view.pos.x
      previous = view.time
    }
  }
})
test('newsreel holds each camera station until a cut, without changing the flight result', () => {
  const f = new Flight(presets[0].parts),
    g = new Flight(presets[0].parts)
  const view = new FlightView(f, true, null)
  const camera = new PerspectiveCamera(34, 16 / 9)
  let station = -1,
    point
  while (!f.done) {
    view.advance(0.033, 8)
    view.frame(camera, view.pos, 0)
    if (view.station === station) assert.ok(camera.position.equals(point))
    else {
      station = view.station
      point = camera.position.clone()
    }
  }
  while (!g.done) g.step()
  assert.ok(station > 5)
  assert.equal(f.distance, g.distance)
  assert.ok(f.pos.equals(view.pos))
  assert.ok(!f.landing.crash)
})
test('portrait holds the simulation at launch and uncrewed flights skip it', () => {
  const f = new Flight(presets[0].parts),
    view = new FlightView(f, true, {})
  view.advance(1, 8)
  assert.equal(f.time, 0)
  assert.equal(new FlightView(f, true, null).intro, 0)
  view.advance(3, 1)
  view.advance(2 * DT, 1)
  assert.ok(f.time > 0)
})
test('touchdown distinguishes gentle rolls, hard landings, dives and inverted hits', () => {
  const up = new Vector3(0, 1, 0),
    spin = new Vector3()
  assert.equal(judgeLanding(new Vector3(15, -1, 0), up, spin).label, 'Smooth landing')
  assert.equal(judgeLanding(new Vector3(15, -4, 0), up, spin).label, 'Rough landing')
  assert.ok(judgeLanding(new Vector3(1, 0, 0), up.clone().negate(), spin).crash)
  for (const [i, p] of presets.entries()) {
    const f = new Flight(p.parts)
    while (!f.done && f.time < 100) f.step()
    assert.equal(f.landing.crash, i === 2 || i === 3)
  }
})
test('experimental surfaces, propulsion and drag respond to geometry, time and relative airflow', () => {
  const hoop = properties([part('cage')])
  assert.equal(hoop.samples.filter((s) => s.n).length, 35)
  assert.ok(hoop.area > 22 && hoop.area < 32)
  const bat = properties([part('bat')]).samples.filter((s) => s.n)
  assert.ok(bat[0].n.z * bat.at(-1).n.z < 0)
  assert.ok(bat[0].chord < bat[13].chord)
  const rotor = new Flight([part('screw')])
  rotor.step()
  assert.ok(rotor.loads.Thrust.y > 0 && rotor.w.y < 0)
  const rocket = new Flight([mounts.rocket])
  rocket.step()
  assert.ok(rocket.loads.Thrust.x > 700)
  rocket.derivatives(rocket.q, rocket.vel, rocket.w, 4)
  assert.equal(rocket.loads.Thrust.length(), 0)
  const chute = new Flight([part('parasol')])
  const force = (y) => {
    chute.derivatives(chute.q, new Vector3(0, y, 0), chute.w, 0)
    return chute.loads.Drag.length()
  }
  assert.ok(force(-10) > 2 * force(10))
})
