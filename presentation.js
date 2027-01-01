import * as T from 'three'
import { isParis, DT, enginePowerAt } from './physics.js'
import { LAUNCH_X, sandHeight } from './sand.js'

const choose = (list) => list[Math.floor(Math.random() * list.length)]
export function volunteer(previous) {
  const first = choose([
    'Augustus',
    'Cornelius',
    'Wilbur',
    'Hector',
    'Percival',
    'Barnaby',
    'Archibald',
    'Orville',
    'Gilbert',
    'Cecil',
    'Montague',
    'Algernon',
    'Edgar',
    'Basil',
    'Rupert',
  ])
  const last = choose([
    'Pumphrey',
    'Weatherby',
    'Bramble',
    'Featherstone',
    'Quibble',
    'Pennyworth',
    'Wobbleton',
    'Wainwright',
    'Hollings',
    'Turnbuckle',
    'Davenport',
    'Buckle',
    'Blunderby',
    'Goodhope',
    'Farnsworth',
  ])
  const name = first + ' ' + choose('ABCDEFGHJKLMNOPRSTW') + '. ' + last
  return name === previous ? name + ' Jr.' : name
}
// Keep the camera and airframe on one continuous timeline between fixed simulation steps.
export class FlightView {
  constructor(flight, film, head) {
    this.f = flight
    this.film = film
    this.heads = Array.isArray(head) ? head : head ? [head] : []
    this.portraits = film && this.heads.length ? 3.6 + 2.2 * (this.heads.length - 1) : 0
    this.intro = this.portraits
    this.paris = isParis(flight.course)
    this.dunes = flight.course === 'Dunes'
    this.balloon = flight.envelopes.length > 0
    this.compact =
      !!flight.rig &&
      !this.balloon &&
      flight.contacts.every((p) => p.length() < 2.8) &&
      !flight.movingTips.length
    this.blend = 1
    this.settleTime = 0
    if ((this.paris || this.dunes) && film) this.intro += 2.6
    this.acc = 0
    this.prev = flight.pos.clone()
    this.rot = flight.q.clone()
    this.station = -1
    this.pos = this.prev.clone()
    this.q = this.rot.clone()
    this.time = 0
    this.propellers = new Map()
    for (const engine of flight.engines.values()) {
      if (engine.prop < 0) continue
      const axis = flight.drivenProps.get(engine.prop)
      this.propellers.set(engine.prop, { engine, axis, rate: 86, previous: 0, angle: 0, display: 0 })
    }
  }
  get establishing() {
    return this.intro > this.portraits
  }
  get seat() {
    if (!this.intro || this.intro > this.portraits - 3.6) return 0
    return Math.min(this.heads.length - 1, 1 + Math.floor((this.portraits - this.intro - 3.6) / 2.2))
  }
  get head() {
    return this.heads[this.seat]
  }
  advancePropellers() {
    if (!this.propellers.size) return
    const f = this.f
    const power = enginePowerAt(0, f.fuelRemaining)
    const velocity = f.airVelocity().applyQuaternion(f.q.clone().invert())
    for (const prop of this.propellers.values()) {
      // Windmilling is visual only. Let the shaft coast toward a rate set by axial airspeed.
      const windmill = T.MathUtils.clamp(velocity.dot(prop.axis) * 1.5, -86, 86)
      prop.rate = T.MathUtils.damp(
        prop.rate,
        T.MathUtils.lerp(windmill, 86, prop.engine.on ? power : 0),
        2.5,
        DT,
      )
      prop.previous = prop.angle
      prop.angle += prop.rate * DT
    }
  }
  advance(dt, speed) {
    if (this.intro > 0) {
      this.intro = Math.max(0, this.intro - dt)
      if (this.intro) return
      dt = 0
    }
    const f = this.f
    this.acc += dt * speed
    while (this.acc >= DT && !f.done) {
      this.prev.copy(f.pos)
      this.rot.copy(f.q)
      f.step()
      this.advancePropellers()
      this.acc -= DT
    }
    const blend = f.done ? 1 : this.acc / DT
    this.blend = blend
    this.pos.lerpVectors(this.prev, f.pos, blend)
    this.q.slerpQuaternions(this.rot, f.q, blend)
    for (const prop of this.propellers.values())
      prop.display = T.MathUtils.lerp(prop.previous, prop.angle, blend)
    this.time = Math.max(0, f.time - (1 - blend) * DT)
  }
  settle(dt) {
    if (!this.f.rig || !this.f.landing?.crash || this.settleTime >= 2) return false
    this.acc += dt
    while (this.acc >= DT && this.settleTime < 2) {
      this.f.rig.settle(DT, this.q, this.pos)
      this.settleTime += DT
      this.acc -= DT
    }
    return true
  }
  frame(camera, target, view) {
    const ratio = Math.max(1, 1.35 / camera.aspect)
    if (this.establishing) {
      if (this.dunes) {
        camera.position.set(253, 9, -9)
        camera.lookAt(95, 13, -5)
        return
      }
      camera.position.set(625, 194, 303)
      camera.lookAt(-28, 164, 0)
      return
    }
    if (this.paris && this.f.done) {
      // Face the landing and the family on the far pavement in one shot.
      camera.zoom = 1
      camera.updateProjectionMatrix()
      const portrait = 1 - T.MathUtils.smoothstep(camera.aspect, 0.55, 1.4)
      const tall = T.MathUtils.clamp(target.y - 1.8, 0, 2)
      const distance = Math.max(11.6 + 3 * tall, 11.7 / camera.aspect)
      camera.position.set(target.x + distance, 2.15 + 8 * portrait + tall, target.z + 10 * portrait)
      camera.lookAt(target.x, 1.55 + tall, target.z - 4.1 + 0.78 * portrait)
      return
    }
    if (!this.intro) for (const head of this.heads) head.rotation.set(0, -0.28, 0)
    if (this.intro) {
      const t = this.portraits - this.intro
      this.head.rotation.set(0, -1.31 + 0.18 * Math.cos(t * 3), 0.12 * Math.sin(t * 5), 'YXZ')
      const point = this.head.getWorldPosition(new T.Vector3())
      const orient = this.head.parent.getWorldQuaternion(new T.Quaternion())
      const offset = new T.Vector3(0.13, 0.164, 2.02)
        .multiplyScalar(Math.max(1, 0.79 / camera.aspect))
        .applyQuaternion(orient)
      camera.position.copy(point).add(offset)
      camera.lookAt(point.add(new T.Vector3(0.11, -0.112, 0.083).applyQuaternion(orient)))
      return
    }
    // Centre the tall rig between the basket and the crown, above its mass centre.
    const deployed = this.f.inflation(this.time)
    if (this.balloon) {
      const envelope = this.f.envelopes[0]
      const center = envelope.r.clone().addScaledVector(envelope.axis, -0.75)
      target = target.clone().add(center.applyQuaternion(this.q))
    } else if (deployed) target = target.clone().addScaledVector(new T.Vector3(0, 1, 0), 3.4 * deployed)
    const close = this.compact && !deployed
    const bulky = close && this.f.mass > 120
    if (bulky) target = target.clone().add(new T.Vector3(0, 0.34, 0))
    if (!this.film) {
      const offset = [
        [-8, 4, 16],
        [-16, 5, 1],
        [0, 20, 0.1],
        [7, 2.6, 12],
      ][view]
      camera.position
        .set(...(close && view === 0 ? [12, 2.5, 13] : offset))
        .multiplyScalar(
          this.balloon
            ? Math.max(1, 0.87 / camera.aspect) * (view === 3 ? 3.48 : 2.76)
            : ratio * (this.compact ? (bulky ? 0.56 : 0.39) + 1.15 * deployed : 1 + 0.54 * deployed),
        )
        .add(target)
      if (this.paris) {
        const clearance = 8 + Math.max(0, target.y - 32)
        camera.position.z =
          target.z + T.MathUtils.clamp(camera.position.z - target.z, -clearance, clearance)
        if ((this.balloon || deployed) && view !== 2)
          camera.position.x =
            target.x +
            Math.sign(offset[0]) *
              Math.max(Math.abs(camera.position.x - target.x), this.balloon ? 44 : 20 * deployed)
        // Keep the chase camera in front of the galleries until clear of the tower.
        if (camera.position.x < 2 && target.x < 24)
          camera.position.x = target.x + Math.abs(camera.position.x - target.x)
      }
      if (this.f.done) camera.position.y = Math.max(camera.position.y, target.y + 6)
    } else if (
      !this.origin ||
      (close && (this.origin.distanceTo(target) > 11 || camera.position.distanceTo(target) < 7)) ||
      this.origin.distanceTo(target) > (this.paris && target.y < 85 ? 30 : 65) ||
      (this.balloon && camera.position.distanceTo(target) < 30) ||
      (deployed && !this.openChute) ||
      camera.position.distanceTo(target) > 80
    ) {
      // The tripod can pan and tilt. Cuts alone change its position and focal length.
      this.origin = target.clone()
      this.openChute = !!deployed
      this.station++
      const [lead, elevation, side, lens] = [
        [24, 3, 28, 26],
        [39, -17, -35, 31],
        [25, 8, 39, 26],
        [33, -9, 26, 27],
      ][this.station % 4]
      const course = this.f.vel.clone().setY(0)
      if (course.length() < 1) course.set(1, 0, 0)
      course.normalize()
      camera.position
        .copy(target)
        .addScaledVector(course, lead)
        .addScaledVector(new T.Vector3(-course.z, 0, course.x), side)
      camera.position.y = Math.max(3, target.y + elevation)
      if (this.paris && target.y < 85) {
        camera.position.x = target.x + 20
        camera.position.z = target.z + Math.sign(side) * 8
        camera.position.y = target.y + 6
      }
      if (!this.dunes) camera.position.x = Math.max(9, camera.position.x)
      camera.zoom = lens / 17 / Math.min(ratio, 2.8)
      if (close) {
        camera.position.sub(target).multiplyScalar(0.28).add(target)
        camera.position.y = Math.max(1.3, camera.position.y)
        camera.zoom = (bulky ? 1 : 1.38) / Math.min(ratio, 2.8)
      }
      if (this.paris && target.y < 85) camera.zoom = 0.94 / Math.min(ratio, 2.8)
      if (this.balloon) {
        if (this.paris && target.y < 85) camera.position.x = target.x + 41
        camera.zoom = 0.63 / Math.min(ratio, 2.3)
      } else if (deployed) camera.zoom = Math.min(camera.zoom, 1.05)
      camera.updateProjectionMatrix()
    }
    if (this.dunes) {
      const eye = camera.position
      eye.y = Math.max(eye.y, sandHeight(eye.x - LAUNCH_X, eye.z) + 1.8)
    }
    camera.lookAt(target)
  }
}

export function filmGrain(canvas) {
  const ctx = canvas.getContext('2d')
  canvas.width = 480
  canvas.height = 270
  const noise = ctx.createImageData(canvas.width, canvas.height)
  let last = 0
  return (now) => {
    if (now - last < 65) return
    last = now
    for (let i = 0; i < noise.data.length; i += 4) {
      const v = Math.random() * 255
      noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = v
      noise.data[i + 3] = 26
    }
    ctx.putImageData(noise, 0, 0)
    ctx.fillStyle = 'rgba(255,246,218,0.35)'
    for (let i = 0; i < 8; i++)
      ctx.fillRect(Math.random() * 480, Math.random() * 270, Math.random() * 2, 1)
    if (Math.random() < 0.38) ctx.fillRect(Math.random() * 480, 0, 0.45, 270)
  }
}
