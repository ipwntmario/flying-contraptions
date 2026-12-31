import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { Flight, part, presets, properties, judgeLanding, mounts, DT } from './physics.js'
import { FlightView } from './presentation.js'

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
    assert.equal(f.landing.crash, i >= 2)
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
