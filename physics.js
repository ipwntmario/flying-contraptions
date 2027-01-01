import { Vector3 as V, Matrix3, Quaternion, Euler } from 'three'
import { PilotRig, bodySegments, soloCenter, soloMass } from './pilot.js'
import { HEADWIND, HILL, sandHeight, sandNormal } from './sand.js'
export const RAD = Math.PI / 180,
  H = 120,
  PARIS_HEIGHT = 300,
  DT = 1 / 120
export const FIRST = 'Eiffel Tower (first platform)'
export const isParis = (course) => course === 'Paris' || course === FIRST
export const heightFor = (course) =>
  course === 'Dunes' ? HILL : course === FIRST ? 57 : course === 'Paris' ? PARIS_HEIGHT : H
export const ENGINE_SECONDS = 18,
  ROCKET_SECONDS = 3
// Taper over the last second of the combined supply, never between tanks.
export const enginePowerAt = (time, capacity = ENGINE_SECONDS) =>
  Math.max(0, Math.min(1, capacity - time))
// Dimensions are forward, up and span in metres. drag is equivalent flat plate area (m²).
export const catalog = {
  pilot: ['Solo pilot', soloMass, [0.6, 1.98, 1.55], [0, 0, 0], 'Frame'],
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
  balloon: ['Hot air balloon', 38, [10.4, 11.6, 10.4], [40, 70, 40], 'Balloon'],
  burner: ['Burner', 14, [1.24, 1.55, 1.24], [0.18, 0.25, 0.18], 'Balloon'],
  gondola: ['Gondola', 78, [1.44, 1.08, 1.44], [1.38, 1.75, 1.38], 'Balloon'],
  soarer: ['Soarer wing', 31, [1.12, 0.92, 13.6], [0.11, 0, 0.13], 'Wings', 1],
  floats: ['Pontoons', 22, [3.8, 1.24, 2.96], [0.16, 1.93, 0.85], 'Frame'],
  fan: ['Clockwork fan', 16, [0.8, 1.64, 1.64], [0.13, 0.22, 0.22], 'Power'],
  chute: ['Parachute', 10, [0.83, 0.37, 0.69], [0.14, 0.32, 0.18], 'Oddities'],
  flapper: ['Flapping wings', 26, [1.58, 0.22, 8.2], [0.17, 0, 0.15], 'Oddities', 1],
  anvil: ['Anvil', 125, [0.84, 0.44, 0.37], [0.13, 0.21, 0.22], 'Oddities'],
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
  pilot: part('pilot'),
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
  balloon: part('balloon', 0, 9.3),
  burner: part('burner', 0, 1.25),
  gondola: part('gondola'),
  soarer: part('soarer', -0.75, 0.45, 0, 3),
  floats: part('floats', 0.04, -0.99),
  fan: part('fan', 1.98),
  chute: part('chute', 0, 0.72),
  flapper: part('flapper', -0.6, 0.45, 0, 2),
  anvil: part('anvil', 0.72, 0.71),
}
presets.push({
  name: 'The Gasbag',
  type: 'Hot air balloon',
  parts: [
    mounts.gondola,
    mounts.balloon,
    mounts.burner,
    part('tank', -0.96, 0, 0, 90),
    part('fan', 1.1),
  ],
})
export const partNotes = {
  engine:
    'Fit a propeller to its shaft. Use the matching switch in flight to stop and restart this engine.',
  tank: 'Adds 18 seconds of fuel shared by working engines and burners.',
  balloon:
    'Fit a burner beneath the opening. Hot air lifts the envelope, which slowly cools with the flame off.',
  burner:
    'Center below a balloon. Starts lit. Press B to save fuel or relight. Extra tanks extend the burn.',
  gondola: 'A wicker cockpit with its own pilot. Start an empty build with this instead of a fuselage.',
  soarer: 'A long, narrow wing with raised tips for efficient gliding and roll stability.',
  floats: 'Twin pontoons soften a level splashdown on the Ocean course. Fit below the hull.',
  fan: 'A wound spring powers the fan for 12 seconds. Tap Wind up (W) in flight to restore thrust.',
  chute: 'Press P to deploy all parachutes. Allow time for inflation. Mount above the center of mass.',
  flapper: 'A spring beats both wings for 16 seconds. Tap Wind up (W) for more strokes.',
  anvil: 'A compact 125 kg counterweight. Also works as a very effective altitude reducer.',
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
const fanSeconds = 12,
  wingSeconds = 16,
  stroke = 0.8,
  effort = 10
const beatRate = (2 * Math.PI) / stroke

// One crank winds the installed spring drives. Store deadlines in simulation
// time, keeping the fan's angle and the wings' phase continuous on each tap.
export class Clockwork {
  stamina = 100
  restUntil = 0
  fanOffset = 0
  wingIdle = 0
  constructor(parts) {
    this.fanEnd = parts.some((p) => p.id === 'fan') ? fanSeconds : null
    this.wingEnd = parts.some((p) => p.id === 'flapper') ? wingSeconds : null
  }
  recover(time) {
    // Exponential fatigue bounds total recovery even on an indefinitely long glide.
    if (time > this.restUntil) this.stamina = Math.min(100, this.stamina + 8 * Math.exp(-time / 30) * DT)
  }
  fanSpeed(t) {
    return Math.max(0, this.fanEnd - t) / fanSeconds
  }
  fanAngle(t) {
    const speed = this.fanSpeed(t)
    return this.fanOffset + (49 * fanSeconds * (1 - speed * speed)) / 2
  }
  beatAngle(t) {
    return 0.39 * Math.sin(beatRate * (Math.min(t, this.wingEnd) - this.wingIdle))
  }
  beatVelocity(t) {
    return t < this.wingEnd ? 0.39 * beatRate * Math.cos(beatRate * (t - this.wingIdle)) : 0
  }
  canWind(t) {
    return (
      this.stamina >= effort &&
      ((this.fanEnd !== null && this.fanEnd - t <= fanSeconds - stroke + 1e-9) ||
        (this.wingEnd !== null && this.wingEnd - t <= wingSeconds - stroke + 1e-9))
    )
  }
  wind(t) {
    if (!this.canWind(t)) return false
    if (this.fanEnd !== null) {
      const angle = this.fanAngle(t)
      this.fanEnd = Math.min(t + fanSeconds, Math.max(t, this.fanEnd) + stroke)
      this.fanOffset += angle - this.fanAngle(t)
    }
    if (this.wingEnd !== null && this.wingEnd - t <= wingSeconds - stroke + 1e-9) {
      this.wingIdle += Math.max(0, t - this.wingEnd)
      this.wingEnd = Math.max(t, this.wingEnd) + stroke
    }
    this.stamina -= effort
    if (this.stamina < effort) {
      this.stamina = 0
      this.restUntil = t + 3
    }
    return true
  }
}
// The envelope is a stack of circular frusta. Use the same profile to sew the model.
export const envelope = [
  [-6.4, 0.87],
  [-5.3, 1.55],
  [-4.1, 2.8],
  [-2.7, 4.13],
  [-1.3, 4.94],
  [0, 5.2],
  [1.5, 5],
  [2.9, 4.32],
  [4, 3.31],
  [4.8, 2.03],
  [5.2, 0.22],
]
export const volume = envelope.slice(1).reduce((sum, [y, r], i) => {
  const [y0, r0] = envelope[i]
  return sum + (Math.PI * (y - y0) * (r * r + r * r0 + r0 * r0)) / 3
}, 0)
const ambient = 288.15
const coolingTime = 42
const maxRise = 100
export const liftingMass = (rise, rho = 1.225) => (rho * volume * rise) / (ambient + rise)
function alignBurners(parts) {
  const pairs = new Map()
  for (const [i, p] of parts.entries()) {
    if (p.id !== 'burner') continue
    const up = Y.clone().applyQuaternion(rotation(p))
    const aim = new V(...p.p).addScaledVector(up, 8.05)
    let closest = 1.05,
      match
    parts.forEach((b, j) => {
      if (b.id !== 'balloon' || pairs.has(j) || b.mount !== p.mount) return
      const axis = Y.clone().applyQuaternion(rotation(b))
      const miss = aim.distanceTo(new V(...b.p))
      if (axis.dot(up) > 0.94 && miss < closest) {
        closest = miss
        match = j
      }
    })
    if (match !== undefined) pairs.set(match, i)
  }
  return pairs
}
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
    com.addScaledVector(p.id === 'pilot' ? soloCenter : new V(...p.p), m)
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
  const engines = new Map()
  const channels = rocketChannels(parts)
  const pairs = alignBurners(parts)
  const burners = new Set(pairs.values())
  const envelopes = [],
    chutes = new Map(),
    floats = new Set(),
    movingTips = []
  let tanks = 0
  for (const [index, p] of parts.entries()) {
    if (p.id === 'pilot') {
      for (const [link, segment] of bodySegments) {
        const r = new V(...segment.center).sub(com)
        const { mass, radius, drag } = segment
        pointMass(r, mass)
        for (const axis of [X, Y, Z]) {
          pointMass(axis, (mass * radius ** 2) / 5)
          for (const sign of [-1, 1]) {
            const v = r.clone().addScaledVector(axis, sign * radius)
            v.link = link
            contacts.push(v)
          }
        }
        if (link.endsWith('Boot') || link.endsWith('Hand')) {
          const site = link.endsWith('Boot') ? [0.095, -1.04, 0.19] : [0.397, 0.24, 0.708]
          if (link.startsWith('left')) site[2] *= -1
          const v = new V(...site).sub(com)
          v.link = link
          contacts.push(v)
        }
        samples.push({ r, link, bodyDrag: drag })
      }
      continue
    }
    const sampleStart = samples.length,
      contactStart = contacts.length
    const [, m, d, drag, , foil] = catalog[p.id],
      r = new V(...p.p).sub(com),
      q = rotation(p)
    const [a, b, c] = [X, Y, Z].map((v) => v.clone().applyQuaternion(q))
    pointMass(r, m)
    ;[a, b, c].forEach((v, i) => pointMass(v, (m * d[i] ** 2) / 12))
    if (p.id === 'soarer') {
      for (const x of [-0.5, 0.5])
        for (const z of [-0.5, 0, 0.5]) {
          contacts.push(
            r
              .clone()
              .addScaledVector(a, x * d[0])
              .addScaledVector(c, z * d[2])
              .addScaledVector(b, Math.abs(z) * d[2] * 0.12 - 0.06),
          )
        }
    } else if (p.id === 'balloon') {
      envelopes.push({ index, r, axis: b, paired: pairs.has(index), rise: pairs.has(index) ? 55 : 0 })
    } else
      for (let i = 0; i < 8; i++) {
        const v = r.clone()
        ;[a, b, c].forEach((axis, j) => v.addScaledVector(axis, d[j] * (((i >> j) & 1) - 0.5)))
        if (p.id === 'floats') floats.add(v)
        if (p.id === 'flapper')
          movingTips.push({ index, r, offset: v.sub(r), axis: a, side: i & 4 ? 1 : -1 })
        else {
          contacts.push(v)
        }
      }
    // Distribute pressure along long bodies to account for rotational drag.
    const stations = ['fuselage', 'struts', 'wheels', 'beam', 'floats'].includes(p.id) ? 5 : 1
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
        count = bat ? 28 : ['soarer', 'flapper'].includes(p.id) ? 14 : 7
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
            : p.id === 'soarer'
              ? n
                  .clone()
                  .addScaledVector(axis, -Math.sign(t) * 0.12)
                  .normalize()
              : n
          samples.push({
            r: r
              .clone()
              .addScaledVector(a, bat ? batSweep(u) + 0.21 * localChord : chord * 0.21)
              .addScaledVector(axis, (width * t) / 2)
              .addScaledVector(
                n,
                bat ? batHeight(u) : p.id === 'soarer' ? (0.12 * width * u) / 2 : level * 0.76,
              ),
            hinge:
              p.id === 'flapper'
                ? { r, arm: axis.clone().multiplyScalar((width * t) / 2), side: Math.sign(t) }
                : null,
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
    if (p.id === 'fan') samples.push({ r, a, fan: true })
    if (p.id === 'chute') {
      const pack = { r, chute: true, flow: new V() }
      samples.push(pack)
      chutes.set(index, pack)
    }
    if (p.id === 'rocket' || p.id === 'remote') samples.push({ r, a, channel: channels.get(index) ?? 0 })
    if (p.id === 'screw') samples.push({ r, a: b, screw: true })
    if (p.id === 'parasol') samples.push({ r: r.clone().addScaledVector(b, 1), a: b, canopy: true })
    if (p.id === 'engine') {
      const engine = { number: engines.size + 1, index, prop: -1, on: false }
      engines.set(index, engine)
      const driven = parts.findIndex(
        (t, i) =>
          !drivenProps.has(i) &&
          t.id === 'prop' &&
          t.mount === p.mount &&
          new V(...t.p).distanceTo(new V(...p.p).addScaledVector(a, 0.56)) < 0.45 &&
          X.clone().applyQuaternion(rotation(t)).dot(a) > 0.85,
      )
      if (driven !== -1) {
        engine.prop = driven
        engine.on = true
        drivenProps.set(driven, X.clone().applyQuaternion(rotation(parts[driven])))
        samples.push({ r, a, engine })
        power++
      }
    }
    if (parts[0].id === 'pilot') {
      for (let i = sampleStart; i < samples.length; i++) samples[i].index = index
      for (let i = contactStart; i < contacts.length; i++) contacts[i].partIndex = index
    }
  }
  const consumers = power + burners.size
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
    consumers,
    burners,
    envelopes,
    chutes,
    floats,
    movingTips,
    fuelCapacity: consumers ? ENGINE_SECONDS * (1 + tanks / consumers) : 0,
    channels,
    engines,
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
    this.pos = new V(0, heightFor(course), 0)
    this.vel = new V(4, 0, 0)
    this.q = new Quaternion()
    this.w = new V()
    this.ticks = 0
    this.time = 0
    if (parts.some((p) => p.id === 'fan' || p.id === 'flapper')) this.clockwork = new Clockwork(parts)
    this.burnerOn = !!this.burners.size
    this.fuelTicks = 0
    this.deployedAt = null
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
    if (this.envelopes.length) this.loads.Buoyancy = new V()
    this.distance = 0
    if (parts[0]?.id === 'pilot') this.rig = new PilotRig(this, parts, catalog)
    // Carry the lowest skid clear of the sand, even for tall or off-centre machines.
    if (course === 'Dunes') this.pos.y = 2.2 - this.groundContact().low
  }
  get altitude() {
    return this.pos.y - (this.course === 'Dunes' ? sandHeight(this.pos.x, this.pos.z) : 0)
  }
  airVelocity(vel = this.vel) {
    const air = vel.clone()
    if (this.course === 'Dunes') {
      // The headwind follows the face, with ridge lift decaying above it.
      const normal = sandNormal(this.pos.x, this.pos.z, new V())
      air.x += HEADWIND
      air.y -= ((HEADWIND * normal.x) / normal.y) * Math.exp(-Math.max(0, this.altitude) / 24)
    }
    return air
  }
  // The thermometer reports mean temperature above ambient for heated cells.
  get rise() {
    return this.envelopes.reduce((total, cell) => total + cell.rise, 0) / (this.burners.size || 1)
  }
  get fuelRemaining() {
    if (!this.consumers) return 0
    return Math.max(
      0,
      (ENGINE_SECONDS * (this.consumers + this.tanks) - this.fuelTicks * DT) / this.consumers,
    )
  }
  toggleEngine(number) {
    if (this.done || !this.fuelRemaining) return false
    for (const engine of this.engines.values()) {
      if (engine.number === number && engine.prop !== -1) {
        engine.on = !engine.on
        return true
      }
    }
    return false
  }
  toggleBurner() {
    if (this.done || !this.burners.size || !this.fuelRemaining) return false
    this.burnerOn = !this.burnerOn
    return true
  }
  deployChute() {
    if (this.done || !this.chutes.size || this.deployedAt !== null) return false
    this.deployedAt = this.time
    return true
  }
  inflation(time = this.time) {
    if (this.deployedAt === null) return 0
    const t = Math.min(1, Math.max(0, (time - this.deployedAt) / 1.65))
    return t * t * (3 - 2 * t)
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
    const air = this.airVelocity(vel)
    const v0 = air.clone().applyQuaternion(q.clone().invert()),
      v = new V(),
      f = new V(),
      tmp = new V()
    F.setScalar(0)
    T.setScalar(0)
    this.thrust = 0
    loads.Thrust.setScalar(0)
    this.rig?.resetLoads()
    const rho = 1.225 * Math.exp(-pos.y / 8500)
    const elapsed = time - this.time
    let fuelRate = this.burnerOn ? this.burners.size : 0
    for (const engine of this.engines.values()) if (engine.on) fuelRate++
    const remaining = this.fuelRemaining - (this.consumers ? (elapsed * fuelRate) / this.consumers : 0)
    // Heat retained by each open envelope, with faster spillage when tilted.
    if (this.envelopes.length) {
      loads.Buoyancy.setScalar(0)
      const up = Y.clone().applyQuaternion(q.clone().invert())
      for (const cell of this.envelopes) {
        const { r, axis, paired, rise } = cell
        if (!paired) continue
        const upright = Math.max(0, up.dot(axis))
        const heat = this.burnerOn && remaining > 0 ? 3900000 * upright ** 2 : 0
        cell.rate = heat / (rho * volume * 1005) - rise * (1 / coolingTime + 0.32 * (1 - upright))
        const buoyancy = 9.80665 * liftingMass(Math.min(maxRise, rise + cell.rate * elapsed), rho)
        f.copy(up).multiplyScalar(buoyancy)
        F.add(f)
        T.add(tmp.crossVectors(r, f))
        if (this.rig) this.rig.load(this.rig.joints[this.rig.partLinks[cell.index]], r, f)
        loads.Buoyancy.y += buoyancy
      }
    }
    for (const s of this.samples) {
      const { a } = s
      let { r, n } = s
      if (s.hinge) {
        const angle = -s.hinge.side * this.clockwork.beatAngle(time)
        n = n.clone().applyAxisAngle(a, angle)
        const arm = s.hinge.arm.clone().applyAxisAngle(a, angle)
        r = s.r.clone().sub(s.hinge.arm).add(arm)
        const rate = -s.hinge.side * this.clockwork.beatVelocity(time)
        v.crossVectors(w, r).add(v0).addScaledVector(tmp.crossVectors(a, arm), rate)
      } else v.crossVectors(w, r).add(v0)
      if (this.rig) this.rig.addMotion(s.joint, r, v)
      f.setScalar(0)
      if (s.bodyDrag) {
        f.copy(v).multiplyScalar(-0.5 * rho * s.bodyDrag * v.length())
      } else if (s.drag) {
        s.axes.forEach((u, i) => {
          const speed = u.dot(v)
          f.addScaledVector(u, -0.5 * rho * s.drag[i] * speed * Math.abs(speed))
        })
      } else if (s.chute) {
        s.flow.copy(v)
        const speed = v.length()
        if (speed > 0)
          f.copy(v).multiplyScalar(
            -Math.min(6000 / speed, 0.5 * rho * 68 * this.inflation(time) ** 2 * speed),
          )
      } else if (s.fan) {
        f.copy(a).multiplyScalar(
          (225 * this.clockwork.fanSpeed(time) ** 2) / Math.hypot(1, Math.max(0, v.dot(a)) / 8),
        )
        loads.Thrust.add(f)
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
        if (!s.engine.on) continue
        // 32 kW shaft, static thrust limit and a common auxiliary fuel supply.
        const thrust = (2250 / Math.hypot(1, Math.max(0, a.dot(v)) / 10)) * enginePowerAt(0, remaining)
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
      if (s.joint) this.rig.load(s.joint, r, f)
    }
    F.applyQuaternion(q)
    loads.Thrust.applyQuaternion(q)
    loads.Lift.copy(F).sub(loads.Thrust)
    if (loads.Buoyancy) loads.Lift.sub(loads.Buoyancy)
    loads.Drag.copy(loads.Lift).projectOnVector(air)
    loads.Lift.sub(loads.Drag)
    F.add(loads.Weight)
    // I dw/dt = torque - w × (I w) in the moving body frame.
    const dw = T.clone().add(tmp.copy(w).applyMatrix3(this.inertia).cross(w)).applyMatrix3(this.inverse)
    return { dv: F.clone().divideScalar(this.mass), dw, fuelRate }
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
    const { dv, dw, fuelRate } = this.derivatives(midQ, midV, midW, this.time + DT / 2)
    this.rig?.advance(DT, midQ)
    for (const cell of this.envelopes) {
      if (cell.paired) cell.rise = Math.min(maxRise, Math.max(0, cell.rise + cell.rate * DT))
    }
    this.fuelTicks += fuelRate
    if (!this.fuelRemaining) {
      this.burnerOn = false
      for (const engine of this.engines.values()) engine.on = false
    }
    pos.addScaledVector(midV, DT)
    this.time = ++this.ticks * DT
    this.clockwork?.recover(this.time)
    rotate(q, midW, DT)
    vel.addScaledVector(dv, DT)
    w.addScaledVector(dw, DT)
    // Report the cutoff itself in the instruments instead of the preceding midpoint.
    if (this.thrust && !this.fuelRemaining) this.derivatives(q, vel, w, this.time)
    this.distance = Math.hypot(pos.x, pos.z)
    const { low, contact, up } = this.groundContact()
    if (pos.y + low <= 0) {
      pos.y = -low
      this.done = true
      const local = vel.clone().applyQuaternion(q.clone().invert()).add(new V().crossVectors(w, contact))
      if (this.rig) this.rig.addMotion(this.rig.points.get(contact)?.joint, contact, local)
      this.landing = judgeLanding(local, up, w)
      if (
        this.course === 'Ocean' &&
        this.floats.has(contact) &&
        up.y > 0.94 &&
        Math.abs(local.z) < 4 &&
        local.x >= -2 &&
        local.x <= 36 &&
        w.length() < 1.5 &&
        this.landing.sink < 8
      ) {
        this.landing.crash = false
        this.landing.label = this.landing.sink < 4 ? 'Smooth splashdown' : 'Rough splashdown'
      }
    }
  }
  groundContact(q = this.q, pos = this.pos) {
    const inv = q.clone().invert()
    if (this.course !== 'Dunes') return this.lowestPoint(Y.clone().applyQuaternion(inv))
    // Sample under each support, so an uphill wingtip can touch before the wheels.
    const up = sandNormal(pos.x, pos.z, new V()).applyQuaternion(inv)
    const offset = new V()
    const hit = this.lowestPoint(up, (p) => {
      offset.copy(p).applyQuaternion(q)
      return offset.y - sandHeight(pos.x + offset.x, pos.z + offset.z)
    })
    offset.copy(hit.contact).applyQuaternion(q)
    sandNormal(pos.x + offset.x, pos.z + offset.z, up).applyQuaternion(inv)
    return hit
  }
  lowestPoint(up, height = (p) => p.dot(up)) {
    let low = Infinity
    let contact
    const check = (p) => {
      const h = height(p)
      if (h < low) {
        low = h
        contact = p
      }
    }
    for (const p of this.contacts) check(p)
    for (const tip of this.movingTips) {
      const p = tip.offset
        .clone()
        .applyAxisAngle(tip.axis, -tip.side * this.clockwork.beatAngle(this.time))
        .add(tip.r)
      check(p)
    }
    for (const { r, axis } of this.envelopes) {
      // Lowest point on each circular section, including an inverted balloon.
      const radial = axis.clone().multiplyScalar(axis.dot(up)).sub(up).normalize()
      for (const [y, radius] of envelope) {
        const p = r.clone().addScaledVector(axis, y).addScaledVector(radial, radius)
        check(p)
      }
    }
    return { low, contact, up }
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
