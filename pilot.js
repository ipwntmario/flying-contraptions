import { Vector3 as V, Quaternion, MathUtils } from 'three'

// Pilot-local coordinates in the workshop pose, facing +X. +Z is the right side.
export const mountsOnPilot = {
  back: { label: 'Back', point: [-0.18, 0.2, 0] },
  chest: { label: 'Chest', point: [0.18, 0.19, 0] },
  head: { label: 'Helmet', point: [0, 0.91, 0], link: 'head' },
  belt: { label: 'Belt', point: [0.16, -0.06, 0] },
}
export const links = {
  head: {
    pivot: [0, 0.43, 0],
    axis: [0, 0, 1],
    limits: [-0.57, 0.55],
    mass: 5,
    center: [0, 0.665, 0],
    radius: 0.235,
    drag: 0.12,
  },
}
for (const [side, s] of [
  ['left', -1],
  ['right', 1],
]) {
  const name = side === 'left' ? 'Left' : 'Right'
  const upper = side + 'Arm',
    hand = side + 'Hand',
    thigh = side + 'Thigh',
    boot = side + 'Boot'
  links[upper] = {
    pivot: [0, 0.334, s * 0.213],
    axis: [-s, 0, 0],
    limits: [-1.04, 1.72],
    mass: 3,
    center: [0.022, 0.265, s * 0.374],
    radius: 0.095,
    drag: 0.061,
  }
  links[hand] = {
    parent: upper,
    pivot: [0.045, 0.19, s * 0.535],
    axis: [0, 0, 1],
    limits: [-0.84, 1.4],
    mass: 2,
    center: [0.208, 0.218, s * 0.61],
    radius: 0.09,
    drag: 0.048,
  }
  links[thigh] = {
    pivot: [0, -0.085, s * 0.115],
    axis: [0, 0, 1],
    limits: [-0.86, 1.58],
    mass: 7,
    center: [0.036, -0.29, s * 0.136],
    radius: 0.134,
    drag: 0.092,
  }
  links[boot] = {
    parent: thigh,
    pivot: [0.072, -0.5, s * 0.157],
    axis: [0, 0, 1],
    limits: [-1.94, 0.1],
    mass: 5,
    center: [0.025, -0.757, s * 0.176],
    radius: 0.116,
    drag: 0.08,
  }
  mountsOnPilot[upper] = { label: name + ' upper arm', point: [0.025, 0.27, s * 0.385], link: upper }
  mountsOnPilot[hand] = { label: name + ' hand', point: [0.366, 0.243, s * 0.69], link: hand }
  mountsOnPilot[thigh] = { label: name + ' thigh', point: [0.038, -0.29, s * 0.22], link: thigh }
  mountsOnPilot[boot] = { label: name + ' boot', point: [0.088, -0.96, s * 0.19], link: boot }
}
export const soloMass = 72
export const torso = { mass: 33, center: [0, 0.158, 0], drag: 0.235, radius: 0.19 }
export const bodySegments = [['torso', torso], ...Object.entries(links)]
export const soloCenter = bodySegments.reduce(
  (out, [, s]) => out.addScaledVector(new V(...s.center), s.mass / soloMass),
  new V(),
)
export function defaultMount(id, parts) {
  const same = parts.filter((p) => p.id === id).length
  if (['engine', 'prop', 'fan', 'remote', 'rocket'].includes(id))
    return same % 2 ? 'leftHand' : 'rightHand'
  if (['balloon', 'burner', 'screw', 'parasol', 'chute'].includes(id)) return 'head'
  if (['floats', 'wheels', 'skid', 'anvil'].includes(id)) return 'belt'
  return 'back'
}
export function snapToPilot(p, key) {
  const site = mountsOnPilot[key]
  p.mount = key
  const v = new V(...site.point)
  if (p.id === 'balloon') v.y += 8.9
  else if (p.id === 'burner') v.y += 0.85
  else if (['screw', 'parasol'].includes(p.id)) v.y += 1.45
  else if (key === 'head') v.y += p.id === 'chute' ? 0.19 : 0.08
  if (p.id === 'engine' || p.id === 'prop' || p.id === 'fan') {
    v.x += p.id === 'prop' ? 1.02 : 0.46
    if (key.endsWith('Hand')) v.z += Math.sign(v.z) * 0.14
  } else if (p.id === 'remote' || p.id === 'rocket') {
    if (key.endsWith('Hand') || key.endsWith('Boot')) v.z += Math.sign(v.z) * 0.18
    else if (key === 'head') v.y += 0.14
    else v.x += key === 'back' ? -0.19 : 0.2
  } else if (key === 'belt' && ['floats', 'wheels', 'skid', 'anvil'].includes(p.id)) v.y -= 1.33
  else if (key === 'back') v.x -= p.id === 'chute' ? 0.38 : 0.15
  p.p = v.toArray()
}

// Each joint is a limited, damped hinge. Apply the parent rotation about its pivot
// before the child rotation. Both part geometry and aerodynamic samples use this map.
const delta = new V(),
  cross = new V()
function place(joint, angle) {
  const { parent, pivot, q, axis, origin, translation } = joint
  origin.copy(pivot)
  axis.copy(joint.localAxis)
  q.setFromAxisAngle(axis, angle)
  if (parent) {
    origin.applyQuaternion(parent.q).add(parent.translation)
    axis.applyQuaternion(parent.q)
    q.premultiply(parent.q)
  }
  translation.copy(origin).sub(delta.copy(pivot).applyQuaternion(q))
}
function jointFrames() {
  const map = {}
  for (const [key, link] of Object.entries(links)) {
    map[key] = {
      key,
      parent: map[link.parent],
      pivot: new V(...link.pivot),
      localAxis: new V(...link.axis),
      q: new Quaternion(),
      axis: new V(),
      origin: new V(),
      translation: new V(),
      angle: 0,
      previous: 0,
      rate: 0,
      torque: 0,
      inertia: 0,
    }
  }
  return map
}

export class PilotRig {
  constructor(flight, parts, catalog) {
    this.f = flight
    this.joints = jointFrames()
    this.display = jointFrames()
    this.shift = new V()
    this.prevShift = new V()
    this.center = flight.com.clone()
    this.centerVelocity = new V()
    this.partLinks = parts.map((p) => mountsOnPilot[p.mount]?.link)
    this.points = new Map()
    this.axes = new Map()
    this.lumps = []
    this.bindings = []
    const bind = (map, v, key) => {
      if (v && !map.has(v)) map.set(v, { rest: v.clone(), joint: this.joints[key] })
    }
    for (const [key, s] of bodySegments) {
      this.lumps.push({
        joint: this.joints[key],
        rest: new V(...s.center),
        mass: s.mass,
        moment: s.radius ** 2 * 0.4,
        pos: new V(),
      })
    }
    parts.forEach((p, i) => {
      if (p.id === 'pilot') return
      const [, mass, d] = catalog[p.id]
      const key = this.partLinks[i]
      this.lumps.push({
        joint: this.joints[key],
        rest: new V(...p.p),
        mass,
        moment: d.reduce((s, x) => s + x * x, 0) / 18,
        pos: new V(),
      })
      if (key) this.bindings.push({ i, key, pos: new V(...p.p) })
    })
    const point = (v, key) => bind(this.points, v, key)
    const axis = (v, key) => bind(this.axes, v, key)
    for (const s of flight.samples) {
      const key = s.link ?? this.partLinks[s.index]
      s.joint = this.joints[key]
      point(s.r, key)
      for (const v of s.axes || []) axis(v, key)
      axis(s.a, key)
      axis(s.n, key)
      if (s.hinge) axis(s.hinge.arm, key)
    }
    for (const p of flight.contacts) point(p, p.link ?? this.partLinks[p.partIndex])
    for (const tip of flight.movingTips) {
      const key = this.partLinks[tip.index]
      point(tip.r, key)
      axis(tip.offset, key)
      axis(tip.axis, key)
    }
    for (const cell of flight.envelopes) {
      const key = this.partLinks[cell.index]
      point(cell.r, key)
      axis(cell.axis, key)
    }
    for (const [index, v] of flight.drivenProps) axis(v, this.partLinks[index])
    // A push off the platform, with one knee already buckling.
    this.joints.leftThigh.rate = 2.8
    this.joints.rightBoot.rate = -3.6
    this.joints.leftArm.rate = 3.4
    this.joints.rightArm.rate = -2.1
    this.joints.rightHand.rate = 3.2
    this.pose()
  }
  pose() {
    for (const j of Object.values(this.joints)) {
      place(j, j.angle)
      j.inertia = 0.025
    }
    this.prevShift.copy(this.shift)
    this.center.setScalar(0)
    this.centerVelocity.setScalar(0)
    for (const { joint, rest, pos, mass, moment } of this.lumps) {
      pos.copy(rest)
      if (joint) pos.applyQuaternion(joint.q).add(joint.translation)
      this.center.addScaledVector(pos, mass / this.f.mass)
      for (let j = joint; j; j = j.parent) {
        delta.subVectors(pos, j.origin)
        this.centerVelocity.addScaledVector(
          cross.crossVectors(j.axis, delta),
          (j.rate * mass) / this.f.mass,
        )
        j.inertia += mass * (moment + Math.max(0, delta.lengthSq() - delta.dot(j.axis) ** 2))
      }
    }
    this.shift.subVectors(this.center, this.f.com)
    for (const [v, { rest, joint }] of this.points) {
      v.copy(rest)
      if (joint) v.add(this.f.com).applyQuaternion(joint.q).add(joint.translation).sub(this.f.com)
      v.sub(this.shift)
    }
    for (const [v, { rest, joint }] of this.axes) if (joint) v.copy(rest).applyQuaternion(joint.q)
  }
  resetLoads() {
    for (const j of Object.values(this.joints)) j.torque = 0
  }
  addMotion(j, r, v) {
    // Velocities in the solver are relative to the moving mass center.
    v.sub(this.centerVelocity)
    for (; j; j = j.parent) {
      delta.copy(r).add(this.center).sub(j.origin)
      v.addScaledVector(cross.crossVectors(j.axis, delta), j.rate)
    }
  }
  load(j, r, force) {
    for (; j; j = j.parent) {
      delta.copy(r).add(this.center).sub(j.origin)
      j.torque += cross.crossVectors(delta, force).dot(j.axis)
    }
  }
  advance(dt, q, support) {
    // In free fall gravity cancels. The joints feel acceleration of the harness
    // and loads from the air, engines and equipment farther out along each limb.
    const accel = support
      ? support.clone().multiplyScalar(-9.80665)
      : this.f.force
          .clone()
          .sub(this.f.loads.Weight)
          .applyQuaternion(q.clone().invert())
          .divideScalar(-this.f.mass)
    for (const { joint, pos, mass } of this.lumps)
      if (joint) {
        this.load(joint, pos.clone().sub(this.center), accel.clone().multiplyScalar(mass))
      }
    for (const j of Object.values(this.joints)) {
      const [lo, hi] = links[j.key].limits
      const stiffness = j.key === 'head' ? 18 : support ? 1.7 : 5
      const damping = (support ? 4 : 1.6) * Math.sqrt(stiffness * j.inertia)
      const a = (j.torque - stiffness * j.angle - damping * j.rate) / j.inertia
      j.previous = j.angle
      j.rate = MathUtils.clamp(j.rate + dt * a, -11, 11)
      j.angle = MathUtils.clamp(j.angle + dt * j.rate, lo, hi)
      if (j.angle === lo || j.angle === hi) j.rate *= -0.24
    }
    this.pose()
  }
  // After a crash, roll about the lowest support and damp the limbs. Only the
  // displayed pose moves. Flight time, impact velocity and the marker stay fixed.
  settle(dt, q, pos) {
    const up = new V(0, 1, 0).applyQuaternion(q.clone().invert())
    const { contact } = this.f.lowestPoint(up)
    const normal = up.clone().multiplyScalar(this.f.mass * 9.80665)
    this.resetLoads()
    this.load(this.points.get(contact)?.joint, contact, normal)
    this.advance(dt, q, up)
    this.spin ??= this.f.w.clone().clampLength(0, 5)
    const response = new V().crossVectors(contact, normal).applyMatrix3(this.f.inverse)
    this.spin
      .addScaledVector(response, dt)
      .multiplyScalar(Math.exp(-dt * 5))
      .clampLength(0, 6)
    const speed = this.spin.length()
    if (speed > 0)
      q.multiply(
        new Quaternion().setFromAxisAngle(this.spin.clone().normalize(), dt * speed),
      ).normalize()
    up.set(0, 1, 0).applyQuaternion(q.clone().invert())
    pos.y = 0.095 - this.f.lowestPoint(up).low
  }
  render(aircraft, blend) {
    const body = aircraft.children[0]
    for (const j of Object.values(this.joints)) {
      const frame = this.display[j.key]
      place(frame, MathUtils.lerp(j.previous, j.angle, blend))
      const mesh = body.getObjectByName(j.key)
      mesh.position.copy(frame.translation)
      mesh.quaternion.copy(frame.q)
    }
    aircraft.position.lerpVectors(this.prevShift, this.shift, blend).add(this.f.com).negate()
    for (const { i, key, pos } of this.bindings) {
      const obj = aircraft.children[i],
        frame = this.display[key]
      obj.position.copy(pos).applyQuaternion(frame.q).add(frame.translation)
      obj.quaternion.premultiply(frame.q)
    }
  }
}
