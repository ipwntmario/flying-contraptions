import { Vector3 as V, Matrix3, Quaternion, Euler } from 'three'
export const RAD = Math.PI / 180,
  H = 120,
  DT = 1 / 120
// Dimensions are forward, up and span in metres. drag is equivalent flat plate area (m²).
export const catalog = {
  fuselage: ['Fuselage', 84, [5.9, 0.88, 0.89], [0.18, 2, 2], 'Frame'],
  wing: ['Canvas wing', 36, [1.62, 0.15, 9.6], [0.12, 0, 0.08], 'Wings', 1],
  engine: ['Rotary engine', 64, [0.88, 1.04, 1.04], [0.23, 0.46, 0.46], 'Power'],
  prop: ['Propeller', 8, [0.2, 2.5, 0.22], [0.06, 0.06, 0.2], 'Power'],
  tail: ['Tailplane', 9, [1.05, 0.1, 3.6], [0.035, 0, 0.05], 'Wings', 0],
  rudder: ['Rudder', 6, [1.18, 1.52, 0.1], [0.03, 0.04, 0], 'Wings', 0],
  wheels: ['Landing gear', 19, [1.16, 1.2, 2.05], [0.21, 0.32, 0.32], 'Frame'],
  struts: ['Wing struts', 11, [0.96, 1.74, 7.25], [0.14, 0.08, 0.12], 'Frame'],
  short: ['Short wing', 19, [1.25, 0.12, 5.4], [0.07, 0, 0.05], 'Wings', 1],
  beam: ['Timber beam', 7, [2.6, 0.16, 0.16], [0.025, 0.38, 0.38], 'Frame'],
  crate: ['Ballast', 50, [0.94, 0.94, 0.94], [0.94, 0.94, 0.94], 'Frame'],
  skid: ['Tail skid', 3, [0.98, 0.85, 0.13], [0.03, 0.08, 0.09], 'Frame'],
}
export const part = (id, x = 0, y = 0, z = 0, pitch = 0, roll = 0, yaw = 0) => ({
  id,
  p: [x, y, z],
  r: [roll, yaw, pitch],
})
export const rotation = (p) =>
  new Quaternion().setFromEuler(new Euler(...p.r.map((d) => d * RAD), 'YXZ'))
const body = part('fuselage'),
  motor = part('engine', 2.05),
  prop = part('prop', 2.61),
  tail = part('tail', -3.28, 0.09, 0, 0),
  fin = part('rudder', -3.49, 0.69),
  skid = part('skid', -3.14, -0.47)
export const presets = [
  {
    name: 'The Kestrel',
    type: 'Powered biplane',
    parts: [
      body,
      part('wing', -0.04, -0.35, 0, 4),
      part('wing', 0.02, 1.36, 0, 4),
      part('struts', -0.01, 0.505),
      tail,
      fin,
      motor,
      prop,
      part('wheels', 0.79, -0.92),
      skid,
    ],
  },
  {
    name: 'Sea Swallow',
    type: 'Unpowered glider',
    parts: [body, part('wing', -0.65, 0.36, 0, 4), tail, fin, part('wheels', 0.55, -0.92), skid],
  },
  {
    name: 'The Dart',
    type: 'Wingless racer',
    parts: [body, fin, motor, prop, part('wheels', 0.79, -0.92), skid],
  },
  {
    name: 'Heavy Lifter',
    type: 'Overloaded test',
    parts: [
      body,
      part('short', -0.45, 0.46, 0, 3),
      part('crate', 1.09, 0.88),
      part('crate', 1.09, -0.88),
      part('crate', 2.1, 0),
      fin,
      skid,
    ],
  },
]
export const mounts = {
  fuselage: body,
  wing: presets[0].parts[1],
  short: part('short', 0.2, 0.42, 0, 4),
  engine: motor,
  prop,
  tail,
  rudder: fin,
  wheels: presets[0].parts[8],
  struts: presets[0].parts[3],
  beam: part('beam', -0.55, -0.52),
  crate: part('crate', 0, 0.9),
  skid,
}
const X = new V(1, 0, 0),
  Y = new V(0, 1, 0),
  Z = new V(0, 0, 1)
export function properties(parts) {
  let mass = 0,
    area = 0,
    com = new V()
  for (const p of parts) {
    const [, m, [c, , s], , , foil] = catalog[p.id]
    mass += m
    com.addScaledVector(new V(...p.p), m)
    if (foil === 1) area += c * s
  }
  com.divideScalar(mass || 1)
  const inertia = new Matrix3().set(0, 0, 0, 0, 0, 0, 0, 0, 0)
  function pointMass(v, m) {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        inertia.elements[3 * i + j] +=
          m * ((i === j ? v.lengthSq() : 0) - v.getComponent(i) * v.getComponent(j))
  }
  let samples = [],
    contacts = [],
    power = 0
  const drivenProps = new Set()
  for (const p of parts) {
    const [, m, d, drag, , foil] = catalog[p.id],
      r = new V(...p.p).sub(com),
      q = rotation(p)
    const [a, b, c] = [X, Y, Z].map((v) => v.clone().applyQuaternion(q))
    pointMass(r, m)
    ;[a, b, c].forEach((v, i) => pointMass(v, (m * d[i] ** 2) / 12))
    for (let i = 0; i < 8; i++) {
      const v = r.clone()
      ;[a, b, c].forEach((axis, j) => v.addScaledVector(axis, d[j] * (((i >> j) & 1) - 0.5)))
      contacts.push(v)
    }
    // Distribute pressure along long bodies to account for rotational drag.
    const stations = ['fuselage', 'struts', 'wheels', 'beam'].includes(p.id) ? 5 : 1
    const axis = d[0] > d[2] ? a : c
    for (let j = 0; j < stations; j++)
      samples.push({
        r: r.clone().addScaledVector(axis, Math.max(...d) * ((j + 0.5) / stations - 0.5)),
        axes: [a, b, c],
        drag: drag.map((area) => area / stations),
      })
    if (foil !== undefined) {
      const vertical = p.id === 'rudder',
        span = vertical ? d[1] : d[2],
        chord = d[0],
        ar = span / chord
      const n = vertical ? c : b,
        axis = vertical ? b : c
      // Approximate additional downwash from nearby overlapping parallel wings.
      let interference = 0
      if (foil)
        for (const other of parts) {
          if (p === other || catalog[other.id][5] !== 1) continue
          const delta = new V(...other.p).sub(new V(...p.p))
          const overlap = Math.max(0, 1 - Math.abs(delta.dot(c)) / span)
          const alignment = Math.abs(Y.clone().applyQuaternion(rotation(other)).dot(n))
          interference +=
            overlap * alignment ** 2 * Math.exp(-Math.hypot(delta.dot(b), delta.dot(a)) / chord)
        }
      for (let i = -3; i <= 3; i++)
        samples.push({
          r: r
            .clone()
            .addScaledVector(a, chord * 0.21)
            .addScaledVector(axis, (span * i) / 7),
          a,
          n,
          ar: ar / (1 + interference),
          foil,
          s: (span * chord) / 7,
          chord,
        })
    }
    if (p.id === 'engine') {
      const driven = parts.findIndex(
        (t, i) =>
          !drivenProps.has(i) &&
          t.id === 'prop' &&
          new V(...t.p).distanceTo(new V(...p.p).addScaledVector(a, 0.56)) < 0.45 &&
          X.clone().applyQuaternion(rotation(t)).dot(a) > 0.85,
      )
      if (driven !== -1) {
        drivenProps.add(driven)
        samples.push({ r, a, engine: true })
        power++
      }
    }
  }
  return {
    mass,
    com,
    area,
    samples,
    inertia,
    inverse: inertia.clone().invert(),
    contacts,
    power,
    drivenProps,
  }
}
function rotate(q, w, dt) {
  const angle = w.length() * dt
  if (angle) q.multiply(new Quaternion().setFromAxisAngle(w.clone().normalize(), angle)).normalize()
}
// Body frame +X forward, +Y up, +Z starboard. Body rates are radians/second.
export class Flight {
  constructor(parts) {
    Object.assign(this, properties(parts))
    this.pos = new V(0, H, 0)
    this.vel = new V(4, 0, 0)
    this.q = new Quaternion()
    this.w = new V()
    this.time = 0
    this.done = false
    this.force = new V()
    this.torque = new V()
    this.loads = {
      Lift: new V(),
      Drag: new V(),
      Thrust: new V(),
      Weight: new V(0, -9.80665 * this.mass, 0),
    }
    this.thrust = 0
    this.distance = 0
  }
  derivatives(q, vel, w, time) {
    const { pos, force: F, torque: T, loads } = this
    const v0 = vel.clone().applyQuaternion(q.clone().invert()),
      v = new V(),
      f = new V(),
      tmp = new V()
    F.setScalar(0)
    T.setScalar(0)
    this.thrust = 0
    loads.Thrust.setScalar(0)
    const rho = 1.225 * Math.exp(-pos.y / 8500)
    for (const s of this.samples) {
      const { r, a, n } = s
      v.crossVectors(w, r).add(v0)
      f.setScalar(0)
      if (s.drag) {
        s.axes.forEach((u, i) => {
          const speed = u.dot(v)
          f.addScaledVector(u, -0.5 * rho * s.drag[i] * speed * Math.abs(speed))
        })
      } else if (s.engine) {
        // 32 kW shaft, static thrust limit and 18 seconds of fuel
        const thrust =
          (2250 / Math.hypot(1, Math.max(0, a.dot(v)) / 10)) * Math.max(0, Math.min(1, 18 - time))
        this.thrust += thrust
        f.copy(a).multiplyScalar(thrust)
        loads.Thrust.add(f)
      } else {
        const u = v.dot(a),
          h = v.dot(n),
          speed = Math.hypot(u, h)
        if (speed < 0.0001) continue
        const alpha = Math.atan2(-h, u),
          effective = alpha + s.foil * 0.043
        const blend = Math.max(0, Math.min(1, (Math.abs(effective) - 0.255) / 0.24))
        const slope = (2 * Math.PI * s.ar) / (s.ar + 2)
        const cl = (1 - blend) * slope * effective + blend * 0.94 * Math.sin(2 * alpha)
        const cd =
          0.023 + ((1 - blend) * cl ** 2) / (Math.PI * 0.78 * s.ar) + blend * 1.85 * Math.sin(alpha) ** 2
        const k = 0.5 * rho * speed * s.s
        f.addScaledVector(a, k * (-h * cl - u * cd)).addScaledVector(n, k * (u * cl - h * cd))
        // Centre of pressure approaches mid-chord after stall, plus camber pitching moment
        T.addScaledVector(
          tmp.crossVectors(a, n),
          -s.chord * (blend * 0.21 * f.dot(n) + s.foil * 0.025 * k * speed * (1 - blend)),
        )
      }
      F.add(f)
      T.add(tmp.crossVectors(r, f))
    }
    F.applyQuaternion(q)
    loads.Thrust.applyQuaternion(q)
    loads.Lift.copy(F).sub(loads.Thrust)
    loads.Drag.copy(loads.Lift).projectOnVector(vel)
    loads.Lift.sub(loads.Drag)
    F.add(loads.Weight)
    // I dw/dt = torque - w × (I w) in the moving body frame.
    const dw = T.clone().add(tmp.copy(w).applyMatrix3(this.inertia).cross(w)).applyMatrix3(this.inverse)
    return { dv: F.clone().divideScalar(this.mass), dw }
  }
  step() {
    if (this.done) return
    const { q, vel, pos, w } = this
    // Explicit midpoint scheme with exponential-map attitude updates.
    const k = this.derivatives(q, vel, w, this.time)
    const midV = vel.clone().addScaledVector(k.dv, DT / 2),
      midW = w.clone().addScaledVector(k.dw, DT / 2)
    const midQ = q.clone()
    rotate(midQ, w, DT / 2)
    const { dv, dw } = this.derivatives(midQ, midV, midW, this.time + DT / 2)
    pos.addScaledVector(midV, DT)
    this.time += DT
    rotate(q, midW, DT)
    vel.addScaledVector(dv, DT)
    w.addScaledVector(dw, DT)
    this.distance = Math.hypot(pos.x, pos.z)
    const up = Y.clone().applyQuaternion(q.clone().invert())
    let low = Infinity
    for (const p of this.contacts) low = Math.min(low, p.dot(up))
    if (pos.y + low <= 0) {
      pos.y = -low
      this.done = true
    }
  }
}
