import * as T from 'three'
import { catalog, rotation, batHeight, batChord, batSweep, deckWidth } from './physics.js'
export const V = T.Vector3,
  PI = Math.PI
const geo = new Map(),
  boxGeo = new T.BoxGeometry(),
  up = new V(0, 1, 0)
function primitive(id, build) {
  if (!geo.has(id)) geo.set(id, build())
  return geo.get(id)
}

const lit = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.77,
  flatShading: true,
  side: T.DoubleSide,
})
const colors = new Map()
// Batch the small fittings, planks and facets into a single buffer per object.
export class Kit {
  pos = []
  cols = []
  tri(c, a, b, d) {
    if (!colors.has(c)) colors.set(c, new T.Color(c))
    const co = colors.get(c)
    this.pos.push(...a, ...b, ...d)
    for (let j = 0; j < 3; j++) this.cols.push(co.r, co.g, co.b)
  }
  quad(c, a, b, d, e) {
    this.tri(c, a, b, d)
    this.tri(c, d, e, a)
  }
  shape(c, g, p, s, rot) {
    const m = new T.Matrix4().compose(
      new V(...p),
      rot?.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...(rot || []))),
      new V(...s),
    )
    const pts = [],
      a = g.attributes.position
    for (let i = 0; i < a.count; i++)
      pts.push(new V().fromBufferAttribute(a, i).applyMatrix4(m).toArray())
    const ix = g.index?.array
    for (let i = 0; i < (ix?.length || pts.length); i += 3)
      this.tri(c, pts[ix ? ix[i] : i], pts[ix ? ix[i + 1] : i + 1], pts[ix ? ix[i + 2] : i + 2])
  }
  box(c, p, s, rot) {
    this.shape(c, boxGeo, p, s, rot)
  }
  ball(c, p, s, n = 1) {
    this.shape(
      c,
      primitive('d' + n, () => new T.IcosahedronGeometry(1, n)),
      p,
      s,
    )
  }
  rod(c, a, b, r, r2 = r, n = 10) {
    const v = new V(...b).sub(new V(...a)),
      len = v.length()
    const t = r2 / r
    this.shape(
      c,
      primitive(n + '_' + t, () => new T.CylinderGeometry(t, 1, 1, n)),
      v
        .clone()
        .multiplyScalar(0.5)
        .add(new V(...a))
        .toArray(),
      [r, len, r],
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
    )
  }
  ring(c, p, r, w, rot, s = [1, 1, 1]) {
    this.shape(
      c,
      primitive('o' + r + ',' + w, () => new T.TorusGeometry(r, w, 8, 40)),
      p,
      s,
      rot,
    )
  }
  mesh(mat = lit) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.cols, 3))
    g.computeVertexNormals()
    const m = new T.Mesh(g, mat)
    m.castShadow = true
    m.receiveShadow = true
    return m
  }
}
const red = 0xce3020,
  darkRed = 0x861f14,
  white = 0xfff1c4,
  linen = 0xffda88,
  brass = 0xe5a340,
  gold = 0xffc85a,
  bark = 0x66331c,
  wood = 0xa45523,
  steel = 0x35404a,
  tire = 0x191d23,
  silver = 0xacb5af
const aroundX = [0, PI / 2, 0],
  flat = [PI / 2, 0, 0]
function fabric(k, id) {
  const [chord, , span] = catalog[id][2],
    h = span / 2,
    small = id === 'tail'
  // Ribbed cambered airfoil with tapered, rounded tips
  function point(t, z, side = 1, ridge = 0) {
    const f = Math.abs(z) / h,
      taper = 1 - 0.08 * f ** 3 - 0.24 * Math.max(0, (f - 0.94) / 0.06) ** 2
    const y =
      chord *
        ((small ? 0 : 0.032) * Math.sin(PI * t) +
          side * (0.048 * Math.sin(PI * t ** 0.68) ** 0.65 + 0.006)) +
      ridge
    return [chord * (0.5 - t) * taper, y, z]
  }
  const steps = [0, 0.035, 0.1, 0.23, 0.4, 0.64, 0.79, 0.96, 1]
  for (let sign of [-1, 1]) {
    let last = 0
    for (let f of [
      0.08, 0.16, 0.24, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.78, 0.81, 0.85, 0.94, 0.98, 1,
    ]) {
      const z = sign * f * h
      for (let j = 1; j < steps.length; j++) {
        const a = steps[j - 1],
          b = steps[j]
        const c =
          f > 0.85 || f === 0.81 ? red : f > 0.72 ? white : small ? white : j === 7 ? 0xe9bb67 : linen
        for (let s of [1, -1]) {
          const pt = (t, x, d = 0) => point(t, x, s, d * s)
          k.quad(c, pt(a, last), pt(a, z), pt(b, z), pt(b, last))
          if (f < 0.78)
            k.quad(
              0xe0ad5e,
              pt(a, z, 0.003),
              pt(a, z + 0.017, 0.003),
              pt(b, z + 0.017, 0.003),
              pt(b, z, 0.003),
            )
        }
        if (f === 1) k.quad(red, point(a, z), point(b, z), point(b, z, -1), point(a, z, -1))
      }
      for (let t of [0, 1])
        k.quad(
          f > 0.85 ? darkRed : 0xc88432,
          point(t, last),
          point(t, z),
          point(t, z, -1),
          point(t, last, -1),
        )
      last = z
    }
  }
}
function build(id) {
  const k = new Kit()
  if (id === 'cage') {
    for (const x of [-0.49, 0.49]) {
      k.ring(bark, [x, 0, 0], 1.95, 0.036, aroundX, [3 / 1.95, 1, 1])
      for (const z of [-1.3, 1.3]) k.rod(wood, [x, -1.76, z], [x, 1.76, z], 0.038)
    }
    for (let i = -2; i <= 2; i++) {
      const y = i * 0.76,
        z = deckWidth(i) / 2
      for (const s of [-1, 1]) {
        k.rod(bark, [-0.52, y, z * s], [0.52, y, z * s], 0.045)
        k.rod(brass, [0.5 * s, y, -z], [0.5 * s, y, z], 0.025)
      }
      for (let j = 0; j < 12; j++) {
        const a = -z + (j * z) / 6,
          b = a + z / 6
        const col = j === 0 || j === 11 ? red : j % 2 ? linen : white
        k.quad(col, [-0.53, y, a], [0, y + 0.055, a], [0, y + 0.055, b], [-0.53, y, b])
        k.quad(col, [0.53, y, a], [0, y + 0.055, a], [0, y + 0.055, b], [0.53, y, b])
      }
    }
  }
  if (id === 'bat')
    for (const s of [-1, 1]) {
      const tip = (i, t) => [
        batSweep(i) + (t - 0.5) * batChord(i),
        batHeight(i) + Math.sin(PI * t) * 0.112 * (1 - i),
        4 * s * i,
      ]
      for (let j = 0; j < 40; j++) {
        const u = j / 40,
          v = (j + 1) / 40
        for (let i = 0; i < 4; i++) {
          const t = i / 4,
            b = (i + 1) / 4
          k.quad(
            i === 3 ? 0x8b4432 : j % 8 < 4 ? 0xc86a38 : 0xd67b40,
            tip(u, t),
            tip(v, t),
            tip(v, b),
            tip(u, b),
          )
          if (j % 8 === 0) k.rod(brass, tip(u, t), tip(u, b), 0.024)
        }
        for (const i of [0, 1]) k.rod(bark, tip(u, i), tip(v, i), i ? 0.038 : 0.022)
      }
    }
  if (id === 'screw' || id === 'parasol') {
    k.rod(wood, [0, -1.4, 0], [0, 1.44, 0], 0.079, 0.041)
    k.ball(brass, [0, 1.43, 0], [0.092, 0.092, 0.092])
    k.rod(brass, [0, -1.4, 0], [0, -1.2, 0], 0.15)
    if (id === 'screw') {
      const p = (t, f) => [
        Math.cos(PI * 3 * t) * f * (2 - 1.4 * t),
        -0.61 + 1.96 * t - 0.18 * f,
        Math.sin(PI * 3 * t) * f * (2 - 1.4 * t),
      ]
      for (let i = 0; i < 72; i++) {
        const t = i / 72,
          u = (i + 1) / 72
        k.quad(i % 12 < 6 ? white : linen, p(t, 0), p(t, 1), p(u, 1), p(u, 0))
        k.rod(bark, p(t, 1), p(u, 1), 0.028)
        if (i % 6 === 0) k.rod(wood, p(t, 0), p(t, 1), 0.022)
        if (i % 12 === 0) k.rod(steel, p(t, 1), [0, 1.4, 0], 0.011)
      }
      k.ring(wood, [0, -1.13, 0], 0.83, 0.059, flat)
      for (const x of [-1, 1]) k.rod(brass, [0, -0.43, 0], [x * 0.82, -1.13, 0], 0.039)
    } else {
      const p = (i, r) => [
        2.5 * r * Math.cos((i * PI) / 8),
        1.4 - 0.97 * r * r,
        2.5 * r * Math.sin((i * PI) / 8),
      ]
      for (let i = 0; i < 16; i++) {
        for (let j = 0; j < 5; j++) {
          const a = j / 5,
            b = (j + 1) / 5
          k.quad(i % 2 ? red : white, p(i, a), p(i, b), p(i + 1, b), p(i + 1, a))
          k.rod(wood, p(i, a), p(i, b), 0.018)
        }
        k.rod(steel, [0, 0, 0], p(i, 0.72), 0.017)
        k.ball(gold, p(i, 1), [0.055, 0.055, 0.055])
      }
    }
  }
  if (id === 'tank') {
    // Enamel fuel barrel with brass retaining straps, filler neck and sight glass.
    const enamel = 0x357669
    k.rod(enamel, [-0.38, 0, 0], [0.38, 0, 0], 0.21, 0.21, 24)
    for (const s of [-1, 1]) {
      k.ball(enamel, [s * 0.38, 0, 0], [0.18, 0.21, 0.21], 2)
      k.ring(steel, [s * 0.31, 0, 0], 0.21, 0.021, aroundX)
      k.ring(brass, [s * 0.31, 0, 0], 0.221, 0.016, aroundX)
      k.box(steel, [s * 0.31, -0.18, 0], [0.09, 0.09, 0.35])
      k.box(brass, [0, 0, s * 0.21], [0.37, 0.088, 0.02])
      k.box(white, [0, 0, s * 0.226], [0.32, 0.05, 0.015])
      for (let i = -2; i <= 2; i++) k.box(bark, [i * 0.06, 0.009, s * 0.236], [0.012, 0.032, 0.008])
    }
    k.rod(steel, [0.12, 0.18, 0], [0.12, 0.25, 0], 0.071)
    k.rod(brass, [0.12, 0.24, 0], [0.12, 0.285, 0], 0.098, 0.098, 16)
  }
  if (id === 'rocket' || id === 'remote') {
    const paint = id === 'remote' ? 0x166082 : red
    k.rod(paint, [-0.74, 0, 0], [0.48, 0, 0], 0.176, 0.176, 18)
    k.rod(steel, [-0.86, 0, 0], [-0.7, 0, 0], 0.2, 0.1)
    k.rod(brass, [0.47, 0, 0], [0.86, 0, 0], 0.22, 0, 18)
    for (const x of [-0.64, -0.34, -0.04, 0.26])
      k.rod(white, [x, 0, 0], [x + 0.13, 0, 0], 0.18, 0.18, 18)
    for (let i = 0; i < 4; i++) {
      const p = (x, r) => [x, r * Math.sin((i * PI) / 2), r * Math.cos((i * PI) / 2)]
      k.tri(paint, p(-0.8, 0.35), p(-0.72, 0.157), p(-0.19, 0.16))
    }
    if (id === 'remote') {
      k.box(steel, [0.14, 0.17, 0], [0.27, 0.094, 0.13])
      k.rod(brass, [0.13, 0.21, 0], [-0.09, 0.45, 0], 0.014)
      k.ball(gold, [-0.09, 0.45, 0], [0.04, 0.04, 0.04])
    }
  }
  if (['wing', 'tail', 'short'].includes(id)) fabric(k, id)
  if (id === 'fuselage') {
    const stations = [
      [-3.92, 0.056],
      [-3.65, 0.125],
      [-2, 0.29],
      [-1.55, 0.36],
      [-0.45, 0.455],
      [1.25, 0.51],
      [1.63, 0.48],
    ]
    const radius = (x) => {
      let i = stations.findIndex(([s]) => s >= x)
      if (i <= 0) return 0.056
      const [a, b] = stations[i - 1],
        [c, d] = stations[i]
      return b + ((x - a) / (c - a)) * (d - b)
    }
    for (let i = 1; i < stations.length; i++) {
      const [x, r] = stations[i - 1],
        [x2, r2] = stations[i]
      k.rod(i === 1 ? brass : red, [x, 0, 0], [x2, 0, 0], r, r2, 20)
    }
    for (let [x, w, c] of [
      [-3, 0.17, white],
      [-2.72, 0.08, white],
      [-2, 0.027, darkRed],
      [1.38, 0.07, brass],
      [1.51, 0.126, steel],
      [-0.36, 0.035, brass],
    ]) {
      k.rod(c, [x, 0, 0], [x + w, 0, 0], radius(x) + 0.01, radius(x + w) + 0.01, 20)
    }
    for (let s of [-1, 1]) {
      for (let i = 1; i < stations.length; i++) {
        const [x, r] = stations[i - 1],
          [x2, r2] = stations[i]
        k.rod(brass, [x, 0.19 * r, s * r], [x2, 0.19 * r2, s * r2], 0.019)
      }
      for (let i = 0; i < 6; i++) {
        const x = 0.79 + i * 0.082
        k.box(darkRed, [x, 0.119, s * 0.483], [0.044, 0.19, 0.025], [0, 0, -0.21])
      }
      k.rod(steel, [-3.56, 0, s * 0.11], [-0.74, 0, s * 0.46], 0.009)
    }
    k.ball(bark, [-1.17, 0.365, 0], [0.52, 0.14, 0.34], 2)
    k.ring(wood, [-1.17, 0.438, 0], 0.35, 0.044, flat, [1.33, 0.91, 1])
    k.ball(tire, [-1.17, 0.446, 0], [0.44, 0.077, 0.29])
    k.ball(0x532618, [-1.53, 0.505, 0], [0.092, 0.241, 0.254])
    k.ball(0x83b9bf, [-0.756, 0.48, 0], [0.095, 0.279, 0.309])
    k.ring(brass, [-0.76, 0.468, 0], 0.301, 0.022, aroundX)
  }
  if (id === 'rudder') {
    for (let s of [-1, 1]) {
      const p = [
        [-0.56, -0.68],
        [-0.56, 0.26],
        [-0.45, 0.49],
        [-0.3, 0.61],
        [0, 0.66],
        [0.22, 0.57],
        [0.34, 0.34],
        [0.65, -0.55],
        [0.56, -0.68],
      ]
      p.forEach(([x, y], i) => {
        let [a, b] = p[(i + 1) % p.length]
        k.tri(red, [0, 0, 0.064 * s], [x, y, 0.052 * s], [a, b, 0.052 * s])
        k.quad(darkRed, [x, y, 0], [a, b, 0], [a, b, 0.052 * s], [x, y, 0.052 * s])
      })
      k.box(white, [-0.31, -0.04, s * 0.061], [0.15, 1.12, 0.012])
      k.rod(white, [0.05, 0.16, s * 0.063], [0.05, 0.16, s * 0.071], 0.21, 0.21, 28)
      k.rod(red, [0.05, 0.16, s * 0.072], [0.05, 0.16, s * 0.079], 0.153, 0.153, 28)
      k.rod(steel, [0.05, 0.16, s * 0.08], [0.05, 0.16, s * 0.086], 0.087, 0.087, 24)
    }
  }
  if (id === 'engine') {
    const xrod = (c, x, w, r, r2 = r) => k.rod(c, [x, 0, 0], [x + w, 0, 0], r, r2, 32)
    xrod(steel, -0.47, 0.65, 0.484, 0.55)
    xrod(red, -0.4, 0.44, 0.533, 0.56)
    xrod(brass, -0.434, 0.066, 0.527)
    xrod(brass, 0.04, 0.064, 0.565)
    k.ring(steel, [0.16, 0, 0], 0.523, 0.049, aroundX)
    for (let i = 0; i < 11; i++) {
      const t = (PI * 2 * i) / 11,
        y = Math.cos(t),
        z = Math.sin(t)
      const pt = (r, x = 0.218) => [x, y * r, z * r]
      k.rod(tire, pt(0.12), pt(0.51), 0.093)
      for (let j = 0; j < 5; j++)
        k.rod(j === 4 ? steel : silver, pt(0.28 + j * 0.05), pt(0.299 + j * 0.05), 0.11)
      k.rod(brass, pt(0.156, 0.317), pt(0.435, 0.327), 0.019)
      k.ball(silver, pt(0.54, 0.103), [0.024, 0.024, 0.024], 0)
    }
    xrod(silver, 0.19, 0.155, 0.254, 0.18)
    xrod(steel, 0.345, 0.142, 0.18, 0.117)
  }
  if (id === 'prop') {
    for (let s of [-1, 1]) {
      let prev = [0, 0.074]
      for (let [u, w, c] of [
        [0.37, 0.077, wood],
        [0.83, 0.134, wood],
        [1.11, 0.107, wood],
        [1.16, 0.102, tire],
        [1.27, 0.068, gold],
        [1.3, 0, gold],
      ]) {
        const pt = ([l, b], j, r) => [j * 0.33 * b + r * 0.024, s * l, s * (j * b + 0.054 * l)]
        for (let j of [-1, 1]) {
          k.quad(c, pt(prev, -1, j), pt(prev, 1, j), pt([u, w], 1, j), pt([u, w], -1, j))
          k.quad(bark, pt(prev, j, 1), pt(prev, j, -1), pt([u, w], j, -1), pt([u, w], j, 1))
        }
        prev = [u, w]
      }
    }
    k.rod(steel, [-0.13, 0, 0], [0.084, 0, 0], 0.157, 0.157, 24)
    k.ball(brass, [0.074, 0, 0], [0.158, 0.145, 0.145], 2)
  }
  if (id === 'struts') {
    for (let sign of [-1, 1]) {
      const pair = (x, z, s) => [x + s * 0.03, x * 0.07 + s * 0.82, z * sign]
      for (let z of [0.74, 3.57]) {
        for (let x of [-0.5, 0.5]) {
          k.rod(bark, pair(x, z, -1), pair(x, z, 1), 0.046)
          for (let s of [-1, 1]) k.rod(brass, pair(x, z, s), pair(x, z, 0.84 * s), 0.054)
        }
        k.rod(steel, pair(0.5, z, -1), pair(-0.5, z, 1), 0.012)
        k.rod(steel, pair(0.5, z, 1), pair(-0.5, z, -1), 0.012)
      }
      for (let x of [-0.47, 0.47]) {
        k.rod(steel, pair(x, 0.74, 1), pair(x, 3.57, -1), 0.011)
        k.rod(steel, pair(x, 0.74, -1), pair(x, 3.57, 1), 0.011)
        k.rod(wood, [x, -0.32, sign * 0.31], pair(x, 0.74, 1), 0.038)
      }
    }
  }
  if (id === 'wheels') {
    k.rod(steel, [0, -0.28, -1.01], [0, -0.28, 1.01], 0.059)
    for (let s of [-1, 1]) {
      const p = [0, -0.28, 0.904 * s]
      for (let x of [-0.76, 0.55]) k.rod(steel, p, [x, 0.67, 0.259 * s], 0.048)
      k.ring(tire, p, 0.302, 0.082)
      k.ring(silver, p, 0.226, 0.021)
      for (let i = 0; i < 16; i++)
        k.rod(
          steel,
          [0, -0.28, 0.96 * s],
          [0.23 * Math.sin((PI * i) / 8), -0.28 + 0.23 * Math.cos((PI * i) / 8), p[2]],
          0.009,
        )
      k.rod(brass, [0, -0.28, 0.83 * s], [0, -0.28, 1.024 * s], 0.073)
    }
  }
  if (id === 'skid') {
    k.rod(wood, [0.29, 0.44, 0], [-0.36, -0.39, 0], 0.072, 0.045)
    k.rod(steel, [-0.53, -0.401, 0], [-0.206, -0.372, 0], 0.049)
  }
  if (id === 'beam' || id === 'crate') {
    const [x, y, z] = catalog[id][2]
    k.box(wood, [0, 0, 0], [x, y, z])
    for (let s of [-1, 1]) {
      k.box(bark, [s * (x / 2 - 0.07), 0, 0], [0.11, y + 0.02, z + 0.02])
      if (id === 'crate') {
        for (let j of [-1, 1]) k.box(bark, [0, j * 0.41, s * 0.47], [0.94, 0.12, 0.045])
        k.box(0xcd8844, [0, 0, s * 0.487], [1.02, 0.117, 0.042], [0, 0, 0.785])
      }
    }
  }
  return k.mesh()
}
const prefabs = {}
let pilot, plume
function aviator() {
  const suit = 0x513124,
    skin = 0xe8a166,
    cap = 0x552c17
  const body = new Kit(),
    face = new Kit(),
    arm = new Kit()
  body.ball(suit, [0, 0.584, 0], [0.194, 0.25, 0.214], 2)
  body.rod(0xb82b1b, [0, 0.699, 0], [0, 0.788, 0], 0.202, 0.166, 24)
  body.ring(red, [0, 0.756, 0], 0.174, 0.033, flat)
  body.ball(red, [-0.188, 0.741, 0.066], [0.099, 0.075, 0.078])
  body.quad(red, [-0.19, 0.79, 0.06], [-0.21, 0.69, 0.06], [-0.72, 0.745, 0.23], [-0.83, 0.866, 0.23])
  body.rod(suit, [0, 0.61, -0.175], [0.246, 0.525, -0.18], 0.089, 0.065)
  body.ball(wood, [0.267, 0.539, -0.164], [0.084, 0.071, 0.064])
  // Head centred on its own neck pivot, looking along the fuselage.
  face.ball(skin, [0, 0, 0], [0.21, 0.239, 0.207], 4)
  face.ball(cap, [-0.049, 0.066, 0], [0.219, 0.227, 0.229], 3)
  face.ball(skin, [0.21, -0.019, 0], [0.067, 0.056, 0.061], 2)
  face.ball(0x4b211c, [0.175, -0.12, 0], [0.024, 0.061, 0.096], 2)
  face.ball(white, [0.195, -0.095, 0], [0.012, 0.026, 0.071], 2)
  face.ball(0xd95342, [0.178, -0.152, 0], [0.012, 0.021, 0.056], 1)
  face.ring(wood, [-0.02, 0.13, 0], 0.201, 0.032, flat)
  face.rod(brass, [0.163, 0.178, -0.093], [0.163, 0.178, 0.093], 0.019)
  for (let s of [-1, 1]) {
    const z = s * 0.083
    face.ball(cap, [-0.052, -0.016, s * 0.194], [0.128, 0.169, 0.052], 2)
    face.rod(brass, [-0.058, 0, 0.225 * s], [-0.058, 0, 0.252 * s], 0.077, 0.077, 20)
    face.ball(bark, [-0.058, 0, 0.252 * s], [0.054, 0.054, 0.022])
    face.ball(0xfff7dc, [0.184, 0.035, z], [0.034, 0.052, 0.044], 3)
    face.ball(0x16131b, [0.214, 0.037, z], [0.016, 0.031, 0.021], 2)
    face.ball(0xffffff, [0.23, 0.051, z - 0.005], [0.006, 0.008, 0.008])
    face.rod(cap, [0.199, 0.11, z * 0.55], [0.158, 0.089, z * 1.54], 0.013, 0.009)
    face.ball(0x492118, [0.202, -0.066, z * 0.69], [0.032, 0.032, 0.074], 2)
    face.rod(0x492118, [0.19, -0.073, z * 1.05], [0.193, -0.028, z * 2], 0.032, 0.006)
    face.ring(brass, [0.155, 0.185, z * 1.09], 0.077, 0.017, aroundX)
    face.ball(0x295667, [0.154, 0.185, z * 1.09], [0.023, 0.075, 0.075], 2)
    face.ball(0xa9e3dc, [0.177, 0.208, z * 1.09 + 0.02], [0.005, 0.011, 0.029])
  }
  arm.rod(suit, [0, 0.64, 0.153], [0.204, 0.544, 0.325], 0.089, 0.079)
  arm.rod(suit, [0.204, 0.544, 0.325], [0.34, 0.776, 0.372], 0.083, 0.071)
  arm.rod(wood, [0.293, 0.7, 0.359], [0.348, 0.794, 0.382], 0.089, 0.074)
  arm.ball(wood, [0.39, 0.845, 0.38], [0.098, 0.08, 0.059], 2)
  for (let i = 0; i < 4; i++)
    arm.ball(0xb3612a, [0.434, 0.904 - i * 0.039, 0.405], [0.057, 0.026, 0.047], 2)
  arm.rod(wood, [0.35, 0.86, 0.39], [0.309, 0.986, 0.38], 0.052, 0.035)
  arm.ball(wood, [0.309, 0.986, 0.38], [0.035, 0.035, 0.035])
  const torso = body.mesh(),
    head = face.mesh()
  head.name = 'pilot-head'
  head.position.y = 0.982
  head.rotation.y = -0.52
  torso.name = 'pilot'
  torso.position.x = -1.195
  torso.add(head, arm.mesh())
  return torso
}
export function model(p) {
  const m = (prefabs[p.id] ??= build(p.id)).clone()
  if (p.id === 'fuselage') m.add((pilot ??= aviator()).clone())
  if (p.id === 'rocket' || p.id === 'remote') {
    if (!plume) {
      const k = new Kit()
      k.rod(0xff922a, [-0.84, 0, 0], [-1.68, 0, 0], 0.17, 0)
      k.rod(0xffef73, [-0.87, 0, 0], [-1.26, 0, 0], 0.183, 0.02)
      plume = k.mesh(new T.MeshBasicMaterial({ vertexColors: true }))
    }
    const flame = plume.clone()
    flame.visible = false
    m.add(flame)
  }
  m.position.set(...p.p)
  m.quaternion.copy(rotation(p))
  if (p.id === 'prop') m.rotateX(-1.06)
  return m
}
export function assemble(parts) {
  const group = new T.Group()
  parts.forEach((p) => group.add(model(p)))
  return group
}
