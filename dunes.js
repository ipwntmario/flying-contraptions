import * as T from 'three'
import { Kit, V } from './models.js'
import { LAUNCH_X, SEA_LEVEL, duneHeight, sandHeight, sandNormal, shore } from './sand.js'

// Seamless wind ripples. Mipmaps let the fine grains disappear over distance.
function windblownSand(random) {
  const size = 512
  const pixels = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = (2 * Math.PI * i) / size,
        z = (2 * Math.PI * j) / size
      const wave =
        24 * x + 3 * Math.sin(z + x) + 1.3 * Math.sin(4 * z - x) + 0.4 * Math.sin(9 * z + 2 * x)
      const dip = (0.5 + 0.5 * Math.cos(wave)) ** 4
      const tone =
        241 +
        22 * (random() - 0.5) -
        dip * (12 + 10 * Math.cos(2 * x - 3 * z)) -
        (random() < 0.003 ? 55 : 0)
      pixels.set([tone, tone, tone, 255], 4 * (j * size + i))
    }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

function sandMesh(random) {
  const positions = [],
    colors = [],
    uv = [],
    indices = []
  const rows = [-3100],
    halfWidth = 228,
    step = 2
  const stride = (2 * halfWidth) / step + 1
  for (let x = -1200; x <= 1550; x += x < -120 || x >= 240 ? 8 : 2) rows.push(x)
  rows.push(3100)
  const normal = new V()
  const shadow = new T.Color(0xc78a5c),
    light = new T.Color(0xffe3ad)
  for (const x of rows) {
    for (let z = -halfWidth; z <= halfWidth; z += step) {
      const index = positions.length / 3
      const h = duneHeight(x, z)
      positions.push(x, h, z)
      uv.push(x / 8, z / 8)
      sandNormal(x, z, normal)
      const tint =
        0.68 -
        normal.z * 0.86 +
        normal.x * 0.32 +
        0.054 * Math.cos(z * 0.83 + Math.sin(x / 6) * 2) +
        0.045 * random()
      const color = shadow.clone().lerp(light, T.MathUtils.clamp(tint, 0, 1))
      if (Math.abs(z) > 180)
        color.multiplyScalar(1 - 0.33 * T.MathUtils.smoothstep(Math.abs(z) - shore(x), -9, 1))
      colors.push(color.r, color.g, color.b)
      if (x !== rows[0] && z > -halfWidth) {
        const prev = index - stride
        indices.push(prev - 1, prev, index, prev - 1, index, index - 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const sand = new T.Mesh(
    geometry,
    new T.MeshLambertMaterial({ vertexColors: true, map: windblownSand(random) }),
  )
  sand.receiveShadow = true
  return sand
}

const oak = 0x86512d,
  trim = 0xe0ac68,
  canvas = 0xffedc3,
  iron = 0x373b42
function pennant(k, x, z, h) {
  const y = sandHeight(x, z) + h
  k.rod(oak, [x, y - h - 0.18, z], [x, y + 0.15, z], 0.056, 0.035)
  k.ball(0xe5a33a, [x, y + 0.17, z], [0.084, 0.084, 0.084], 0)
  const pt = (i, low) => [
    x - i * h * 0.083,
    y - i * 0.032 - (low ? (5 - i) * h * 0.035 : 0),
    z + 0.097 * Math.sin(i * 1.7),
  ]
  for (let i = 0; i < 5; i++)
    k.quad(i === 1 ? canvas : 0xd23d22, pt(i, 0), pt(i + 1, 0), pt(i + 1, 1), pt(i, 1))
}

// One timber workshop and a guyed wall tent on the flats below the test slope.
function camp(k) {
  const x = 196,
    z = -24
  const point = (a, b, c) => [x + a, b, z + c]
  k.box(0x392a22, point(0, 1.5, 0), [7.9, 3, 10])
  for (const s of [-1, 1]) {
    k.quad(
      0x744429,
      point(0, 4.9, -5.35),
      point(s * 4.4, 2.96, -5.35),
      point(s * 4.4, 2.96, 5.35),
      point(0, 4.9, 5.35),
    )
    for (let i = 0; i < 25; i++)
      k.box([oak, 0x995d36, 0xa87043][i % 3], point(4 * s, 1.52, i * 0.4 - 4.8), [0.16, 3.04, 0.387])
    for (let i = 0; i < 4; i++) k.box(trim, point(4.09 * s, 1.53, i * 3.3 - 4.95), [0.1, 3.06, 0.13])
    k.tri(0xb17542, point(-4, 3, s * 5), point(4, 3, s * 5), point(0, 4.9, s * 5))
    k.rod(trim, point(0, 4.9, s * 5.35), point(-4.4, 2.96, s * 5.35), 0.105)
    k.rod(trim, point(0, 4.9, s * 5.35), point(4.4, 2.96, s * 5.35), 0.105)
    k.box(trim, point(0, 3.02, s * 5.06), [8.45, 0.16, 0.16])
    k.box(0xad7448, point(s * 3.1, 1.46, 5.15), [2.05, 2.92, 0.14])
    for (const y of [0.2, 2.7]) k.box(trim, point(s * 3.1, y, 5.25), [2.08, 0.14, 0.13])
    k.rod(trim, point(s * 2.15, 0.2, 5.25), point(s * 4.04, 2.7, 5.25), 0.09)
  }
  k.box(iron, point(-2.35, 4.12, -2), [0.45, 2.68, 0.45])
  k.box(iron, point(-2.35, 5.5, -2), [0.68, 0.14, 0.68])
  const tent = (a, b, c) => point(9 + a, b, 2 + c)
  for (const s of [-1, 1]) {
    k.quad(canvas, tent(0, 3, -3), tent(s * 2.5, 1.1, -3), tent(s * 2.5, 1.1, 3), tent(0, 3, 3))
    k.quad(
      0xe6c58d,
      tent(s * 2.5, 1.1, -3),
      tent(s * 2.5, 0, -3),
      tent(s * 2.5, 0, 3),
      tent(s * 2.5, 1.1, 3),
    )
    k.quad(0xf8db9f, tent(0, 3, 3), tent(s * 2.5, 1.1, 3), tent(s * 2.5, 0, 3), tent(s * 1.3, 0, 3))
    k.tri(0x56402b, tent(0, 3, 2.99), tent(s * 1.3, 0, 2.99), tent(0, 0, 2.99))
    k.rod(oak, tent(0, 0, s * 3), tent(0, 3.16, s * 3), 0.06)
    for (let i = -3; i <= 3; i += 1.5) k.rod(trim, tent(s * 2.5, 1.1, i), tent(s * 3.7, 0, i), 0.022)
  }
  pennant(k, x - 6, z + 6, 6)
  for (let i = 0; i < 4; i++) {
    k.box(oak, point(-2 + i, 0.45, 7 + (i % 2)), [0.94, 0.9, 0.94])
    k.box(trim, point(-2 + i, 0.93, 7 + (i % 2)), [1, 0.1, 1])
  }
  // Dark sand immediately in the lee of the structures.
  k.box(0xbd905f, point(0, 0, 0), [9.6, 0.055, 10.8])
  k.box(0xcfa16a, tent(0, 0, 0), [6, 0.045, 6.6])
}

export function duneScene() {
  let seed = 1902
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const group = new T.Group()
  group.name = 'kill-devil-hill'
  group.position.x = LAUNCH_X
  const k = new Kit()
  camp(k)
  pennant(k, -3, -9, 4)
  for (let x = 25; x <= 300; x += 25) pennant(k, x, -11, 1.65)
  // Footprints left by the helpers carrying the machine up the dune.
  for (const side of [-1, 1])
    for (let i = 0; i < 300; i++) {
      const x = i * 0.68 - 12
      const z = side * 3.6 + 0.32 * Math.sin(x / 6) + 0.18 * (i % 2) + 0.08 * random()
      const p = (dx, dz) => [x + dx, sandHeight(x + dx, z + dz) + 0.012, z + dz]
      k.quad(0xc99b68, p(-0.13, -0.052), p(-0.13, 0.052), p(0.13, 0.065), p(0.13, -0.065))
    }
  const surf = new Kit()
  for (const s of [-1, 1])
    for (let i = 0; i < 1700; i++) {
      const x = random() * 2100 - 900
      const z = s * (shore(x) + 9 + random() ** 2 * 45)
      surf.ball(0xc1f1e8, [x, SEA_LEVEL + 0.09, z], [1 + random() * 7, 0.08, 0.2 + random() * 0.84], 0)
    }
  const foam = surf.mesh(new T.MeshBasicMaterial({ vertexColors: true }))
  foam.castShadow = false
  group.add(sandMesh(random), foam, k.mesh())
  return group
}
