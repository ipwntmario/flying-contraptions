import { Vector3 as V, Matrix3, Quaternion, Euler } from 'three'
export const RAD = Math.PI / 180,
  H = 120,
  PARIS_HEIGHT = 300,
  DT = 1 / 120
export const ENGINE_SECONDS = 18,
  ROCKET_SECONDS = 3
// Taper over the last second of the combined supply, never between tanks.
export const enginePowerAt = (time, capacity = ENGINE_SECONDS) =>
  Math.max(0, Math.min(1, capacity - time))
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
  tank: ['Fuel tank', 12, [1.12, 0.48, 0.44], [0.065, 0.38, 0.38], 'Power'],
  remote: ['RC rocket', 14, [1.72, 0.4, 0.4], [0.044, 0.46, 0.46], 'Power'],
  cage: ['Hoop wings', 46, [1.08, 3.9, 6], [0.39, 0, 0.34], 'Oddities', 1],
  bat: ['Bat wings', 23, [1.5, 0.72, 8], [0.13, 0, 0.1], 'Oddities', 1],
  screw: ['Aerial screw', 27, [4, 2.8, 4], [1.4, 5.4, 1.4], 'Oddities'],
  parasol: ['Parasol', 12, [5, 2.8, 5], [1.9, 0, 1.9], 'Oddities'],
  rocket: ['Skyrocket', 14, [1.72, 0.4, 0.4], [0.044, 0.46, 0.46], 'Oddities'],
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
  cage: part('cage', 0, 0.8, 0, 5),
  bat: part('bat', 0, 0.45, 0, 5),
  screw: part('screw', 0, 1.84),
  parasol: part('parasol', 0, 1.84),
  rocket: part('rocket', -0.95, -0.63),
  tank: part('tank', 0.42, 0.72),
  remote: part('remote', 0, -0.69, 1.85),
}
export const partNotes = {
  tank: 'Adds 18 seconds of fuel for one engine. Multiple powered propellers share this reserve.',
  remote: 'Fire once in flight with its numbered button or number key. Burns for 3 seconds.',
  cage: 'Five canvas decks share the same air. Close spacing costs lift and adds drag.',
  bat: 'Swept, scalloped fabric wings. The arched tips change the direction of lift.',
  screw: 'Pedal drive for 14 seconds. A little upward thrust and a considerable twist.',
  parasol: 'Catches air on descent. Mount above the center of mass to slow and steady the fall.',
  rocket: 'Pushes along its axis for 3 seconds. Mount off center for a dramatic turn.',
}
// Channels follow the saved order of the parts. Rebuild after edits so controls and tags agree.
export function rocketChannels(parts) {
  const channels = new Map()
  parts.forEach((p, i) => {
    if (p.id === 'remote') channels.set(i, channels.size + 1)
  })
  return channels
}
const decks = [-2, -1, 0, 1, 2]
export const deckWidth = (i) => 6 * Math.sqrt(1 - (0.39 * i) ** 2)
export const batHeight = (u) => 0.36 * Math.sin(Math.PI * u) - 0.32 * u
export const batChord = (u) => 1.87 * (1 - u ** 3) * (0.99 - 0.22 * Math.abs(Math.sin(u * Math.PI * 5)))
export const batSweep = (u) => -0.67 * u * u
export const screwAngle = (t) => Math.min(14, t) * 9
function wingArea(id, chord, span) {
  if (id === 'cage') return decks.reduce((a, i) => a + deckWidth(i) * chord, 0)
  if (id === 'bat')
    return (
      (Array.from({ length: 14 }, (_, i) => batChord((i + 0.5) / 14)).reduce((a, b) => a + b) * span) /
      14
    )
  return chord * span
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
    if (foil === 1) area += wingArea(p.id, c, s)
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
  const drivenProps = new Map()
  const channels = rocketChannels(parts)
  let tanks = 0
  for (const [index, p] of parts.entries()) {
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
      const bat = p.id === 'bat',
        count = bat ? 28 : 7
      for (const level of p.id === 'cage' ? decks : [0]) {
        const width = p.id === 'cage' ? deckWidth(level) : span
        const induced =
          p.id === 'cage'
            ? decks.reduce(
                (loss, j) =>
                  j === level ? loss : loss + Math.exp((-Math.abs(j - level) * 0.76) / chord),
                0,
              )
            : 0
        for (let i = 0; i < count; i++) {
          const t = ((i + 0.5) * 2) / count - 1,
            u = Math.abs(t)
          const localChord = bat ? batChord(u) : chord
          const normal = bat
            ? n
                .clone()
                .addScaledVector(
                  axis,
                  (-Math.sign(t) * (0.36 * Math.PI * Math.cos(u * Math.PI) - 0.32) * 2) / span,
                )
                .normalize()
            : n
          samples.push({
            r: r
              .clone()
              .addScaledVector(a, bat ? batSweep(u) + 0.21 * localChord : chord * 0.21)
              .addScaledVector(axis, (width * t) / 2)
              .addScaledVector(n, bat ? batHeight(u) : level * 0.76),
            a,
            n: normal,
            ar: (bat ? ar * 0.84 : width / chord) / (1 + interference + induced),
            foil,
            s: (width * localChord) / count,
            chord: localChord,
          })
        }
      }
    }
    if (p.id === 'tank') tanks++
    if (p.id === 'rocket' || p.id === 'remote') samples.push({ r, a, channel: channels.get(index) ?? 0 })
    if (p.id === 'screw') samples.push({ r, a: b, screw: true })
    if (p.id === 'parasol') samples.push({ r: r.clone().addScaledVector(b, 1), a: b, canopy: true })
    if (p.id === 'engine') {
      const driven = parts.findIndex(
        (t, i) =>
          !drivenProps.has(i) &&
          t.id === 'prop' &&
          new V(...t.p).distanceTo(new V(...p.p).addScaledVector(a, 0.56)) < 0.45 &&
          X.clone().applyQuaternion(rotation(t)).dot(a) > 0.85,
      )
      if (driven !== -1) {
        drivenProps.set(driven, X.clone().applyQuaternion(rotation(parts[driven])))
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
    tanks,
    fuelCapacity: power ? ENGINE_SECONDS * (1 + tanks / power) : 0,
    channels,
    drivenProps,
  }
}
function rotate(q, w, dt) {
  const angle = w.length() * dt
  if (angle) q.multiply(new Quaternion().setFromAxisAngle(w.clone().normalize(), angle)).normalize()
}
// Body frame +X forward, +Y up, +Z starboard. Body rates are radians/second.
export class Flight {
  constructor(parts, course = 'Meadow') {
    Object.assign(this, properties(parts))
    this.course = course
    this.pos = new V(0, course === 'Paris' ? PARIS_HEIGHT : H, 0)
    this.vel = new V(4, 0, 0)
    this.q = new Quaternion()
    this.w = new V()
    this.ticks = 0
    this.time = 0
    this.ignitions = new Map([[0, 0]]) // Conventional skyrockets ignite on release.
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
  get fuelRemaining() {
    return Math.max(0, this.fuelCapacity - this.time)
  }
  fireRocket(channel) {
    if (
      this.done ||
      !Number.isInteger(channel) ||
      channel < 1 ||
      channel > this.channels.size ||
      this.ignitions.has(channel)
    )
      return false
    this.ignitions.set(channel, this.time)
    return true
  }
  burnRemaining(channel, time = this.time) {
    const start = this.ignitions.get(channel)
    if (start === undefined || time < start) return 0
    const remaining = ROCKET_SECONDS - (time - start)
    return remaining < 1e-9 ? 0 : remaining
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
      } else if (s.canopy) {
        const normal = v.dot(a)
        f.copy(a).multiplyScalar(
          -0.5 * rho * Math.PI * 2.5 ** 2 * (normal < 0 ? 1.28 : 0.42) * normal * Math.abs(normal),
        )
      } else if (s.screw || s.channel !== undefined) {
        // Momentum theory for a 220 W pedal drive, derated for a leaky fabric helix.
        const shaft = 220 * Math.max(0, Math.min(1, 14 - time))
        const thrust = s.screw
          ? Math.cbrt(2 * rho * Math.PI * 4 * (shaft * 0.37) ** 2) /
            Math.hypot(1, Math.max(0, v.dot(a)) / 4)
          : 720 * Math.min(1, this.burnRemaining(s.channel, time) * 5)
        if (s.screw) T.addScaledVector(a, -shaft / 9)
        f.copy(a).multiplyScalar(thrust)
        loads.Thrust.add(f)
      } else if (s.engine) {
        // 32 kW shaft, static thrust limit and a common auxiliary fuel supply.
        const thrust =
          (2250 / Math.hypot(1, Math.max(0, a.dot(v)) / 10)) * enginePowerAt(time, this.fuelCapacity)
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
    this.time = ++this.ticks * DT
    rotate(q, midW, DT)
    vel.addScaledVector(dv, DT)
    w.addScaledVector(dw, DT)
    // Report the cutoff itself in the instruments instead of the preceding midpoint.
    if (this.thrust && this.time >= this.fuelCapacity) this.derivatives(q, vel, w, this.time)
    this.distance = Math.hypot(pos.x, pos.z)
    const up = Y.clone().applyQuaternion(q.clone().invert())
    let low = Infinity
    let contact
    for (const p of this.contacts)
      if (p.dot(up) < low) {
        low = p.dot(up)
        contact = p
      }
    if (pos.y + low <= 0) {
      pos.y = -low
      this.done = true
      const local = vel.clone().applyQuaternion(q.clone().invert()).add(new V().crossVectors(w, contact))
      this.landing = judgeLanding(local, up, w)
    }
  }
}

// Estimate severity at the point of first contact, allowing a forward roll-out.
export function judgeLanding(local, up, spin) {
  const sink = Math.max(0, -local.dot(up))
  const slip = Math.abs(local.z)
  const severity = Math.hypot(sink, slip * 0.75, spin.length() * 1.8)
  const crash = severity > 6 || up.y < 0.77 || local.x < -8 || local.x > 36
  return {
    sink,
    crash,
    label: crash ? 'Crash' : severity > 2.8 || up.y < 0.94 ? 'Rough landing' : 'Smooth landing',
  }
}
