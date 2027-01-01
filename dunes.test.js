import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, PerspectiveCamera } from 'three'
import { Flight, presets, mounts } from './physics.js'
import { FlightView } from './presentation.js'
import { world } from './world.js'
import { HEADWIND, LAUNCH_X, sandHeight } from './sand.js'

test('the Dunes headwind supports a glide down to the flats while Heavy Lifter hits the slope', () => {
  const [powered, glider, dart, heavy] = presets.map(({ parts }) => {
    const flight = new Flight(parts, 'Dunes')
    assert.equal(flight.vel.x, 4)
    assert.equal(flight.airVelocity().x, 4 + HEADWIND)
    assert.ok(flight.airVelocity().y < 0)
    assert.ok(flight.pos.y + flight.groundContact().low > 2)
    while (!flight.done && flight.time < 120) flight.step()
    assert.ok(flight.done)
    assert.ok(Math.abs(flight.pos.y + flight.groundContact().low) < 1e-6)
    return flight
  })
  assert.ok(powered.distance > glider.distance)
  assert.ok(glider.distance > 150 && !glider.landing.crash)
  for (const f of [heavy, dart]) {
    assert.ok(f.landing.crash && f.distance < 10 && f.pos.y > 25)
    const hit = f.groundContact()
    const v = f.vel.clone().applyQuaternion(f.q.clone().invert()).add(f.w.clone().cross(hit.contact))
    assert.ok(Math.abs(f.landing.sink + v.dot(hit.up)) < 1e-6)
  }
})

test('the Dunes newsreel holds release and a solo pilot settles on the slope in both views', () => {
  for (const film of [true, false]) {
    const f = new Flight([mounts.pilot], 'Dunes')
    const view = new FlightView(f, film, null)
    const camera = new PerspectiveCamera(34, 16 / 9)
    if (film) {
      assert.ok(view.establishing)
      view.advance(2, 8)
      assert.equal(f.time, 0)
      view.advance(1, 8)
    }
    view.advance(3, 1)
    assert.ok(f.landing.crash)
    for (let i = 0; i < 130; i++) view.settle(1 / 60)
    assert.ok(Math.abs(view.pos.y + f.groundContact(view.q, view.pos).low - 0.095) < 1e-6)
    view.frame(camera, view.pos.clone().setX(view.pos.x + LAUNCH_X), 1)
    assert.ok(camera.position.y > sandHeight(camera.position.x - LAUNCH_X, camera.position.z))
  }
})

test('Dunes targets follow the slope and stay separate from cliff and tower markers', () => {
  const scene = new Scene(),
    env = world(scene)
  env.markers(['Dunes', 'Meadow', 'Paris'].map((course) => ({ course, x: 5, z: 0 })))
  for (const course of ['Dunes', 'Paris', 'Ocean', 'Dunes']) {
    env.terrain(course, true)
    const targets = []
    scene.traverseVisible((m) => {
      if (m.name === 'landing-markers') targets.push(m)
    })
    assert.equal(targets.length, 1)
    const points = targets[0].geometry.attributes.position
    for (let i = 0; i < points.count; i++) {
      const ground = course === 'Dunes' ? sandHeight(points.getX(i) - LAUNCH_X, points.getZ(i)) : 0
      const gap = points.getY(i) - ground
      assert.ok(gap > 0 && gap < 0.11)
    }
    assert.equal(scene.getObjectByName('kill-devil-hill').visible, course === 'Dunes')
  }
})
