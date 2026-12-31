import * as T from 'three'
import { Kit, PI, V } from './models.js'
import { H } from './physics.js'
const tau = PI * 2
export function world(scene) {
  let seed = 7251
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    pick = (a) => a[Math.floor(random() * a.length)]
  scene.fog = new T.FogExp2(0xb7def1, 0.00119)
  const sky = new T.Mesh(
    new T.SphereGeometry(3100, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying float height;
  void main(){height=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float height;
  void main(){
  vec3 sky=mix(vec3(.78,.908,.93),vec3(.085,.435,.819),smoothstep(-.24,.08,height));
  gl_FragColor=vec4(mix(sky,vec3(.027,.223,.546),smoothstep(.18,.58,height)),1.);
  #include <colorspace_fragment>
  }`,
    }),
  )
  scene.add(sky)
  scene.add(new T.HemisphereLight(0xfff6ec, 0xaabbd4, 1.78))
  const sun = new T.DirectionalLight(0xffedd0, 2.23)
  sun.position.set(9, 18, 7)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 48 })
  sun.shadow.normalBias = 0.012
  sun.shadow.bias = -0.00014
  scene.add(sun, sun.target)
  const water = new T.Mesh(
    new T.PlaneGeometry(6200, 6200),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 wp;
  void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 wp;
  float hash(vec2 a){return fract(sin(dot(a,vec2(108.2,73.7)))*43758.54);}
  void main(){
    float dist=length(wp-cameraPosition); if(dist>885.)discard;
    vec2 uv=wp.xz*vec2(.11,.86);
    vec2 tile=floor(uv);float rand=hash(tile);
    vec2 st=fract(uv)-.5;
    float gleam=step(length(st),.38*rand)*step(.82,rand);
    vec3 blue=mix(vec3(.016,.47,.54),vec3(.027,.32,.48),smoothstep(25.,425.,dist));
    blue+=.023*hash(floor(uv*.23))+gleam*.26;
    gl_FragColor=vec4(mix(blue,vec3(.53,.761,.89),1.-exp(-.00000173*dist*dist)),1.);
    #include <colorspace_fragment>
  }`,
    }),
  )
  water.rotation.x = -PI / 2
  scene.add(water)
  // Alpine skyline and banks of cumulus follow the viewer at infinity.
  const back = new T.Group()
  scene.add(back)
  const mountain = new Kit(),
    cloud = new Kit()
  for (let layer = 0; layer < 2; layer++) {
    const count = 212,
      dist = layer ? 590 : 805,
      pts = []
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count,
        h = (layer ? 49 : 113) + Math.sin(a * 12 + layer) * 28 + random() * 36 + Math.sin(a * 19) * 16
      const r = dist + random() * 60
      pts.push([r * Math.cos(a), h, r * Math.sin(a)])
    }
    for (let i = 0; i < count; i++) {
      const a = pts[i],
        b = pts[(i + 1) % count],
        p = [a[0] * 0.82, -230, a[2] * 0.82],
        q = [b[0] * 0.82, -230, b[2] * 0.82]
      const col = pick(layer ? [0x5588a0, 0x477798, 0x5d8b9c] : [0x75a3c7, 0x78a4be, 0x88acc8])
      mountain.tri(col, a, b, p)
      mountain.tri(col, b, q, p)
      if (!layer && a[1] > 105) {
        const l = (p, t) => p.map((x, j) => (x + (t[j] - x) * 0.068) * (j === 1 ? 1 : 0.997))
        mountain.tri(0xf7fcff, a, b, l(a, p))
        mountain.tri(0xd8e8ec, b, l(a, p), l(b, q))
      }
    }
  }
  const landMat = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
    side: T.DoubleSide,
  })
  const range = mountain.mesh(landMat)
  range.scale.setScalar(1)
  back.add(range)
  for (let i = 0; i < 38; i++) {
    const a = random() * tau,
      r = 602,
      h = 116 + random() * 250,
      scale = 0.16 + random() * 0.4
    for (let j = -3; j <= 3; j++) {
      const t = a + j * 0.052 * scale
      cloud.ball(
        0xfffdf4,
        [r * Math.cos(t), h + (3 - Math.abs(j)) * 9 * scale, r * Math.sin(t)],
        [58 * scale, (16 + random() * 34) * scale, 56 * scale],
        1,
      )
    }
  }
  const vapor = cloud.mesh(
    new T.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: 0x74777c }),
  )
  vapor.position.y = -1
  vapor.rotation.y = 0.36
  back.add(vapor)
  function pine(k, x, y, z, h) {
    k.rod(0x55341d, [x, y, z], [x, y + h * 0.72, z], 0.043 * h, 0.021 * h, 6)
    const f = random() > 0.6 ? [0x204c46, 0x2a6450, 0x41815c] : [0x173e3b, 0x245949, 0x2d7158]
    for (let j = 0; j < 3; j++)
      k.rod(
        f[j],
        [x, y + h * (0.18 + 0.19 * j), z],
        [x, y + h * (0.68 + 0.17 * j), z],
        h * (0.226 - 0.038 * j),
        0,
        7,
      )
  }
  function cliff(k, x, z, r, h, trees, near = false) {
    const n = near ? 66 : 26
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n
      const R = r * (0.9 + random() * 0.13),
        height = h + (random() - 0.5) * (near ? 0.55 : 7)
      const p = (t, rr, hh) => [x + rr * Math.cos(t), hh, z + rr * Math.sin(t)]
      const col = pick([0x616268, 0x77736c, 0x615c58, 0x898279, 0x716c67])
      const grass = pick([0x809748, 0x97ab52, 0xa1ae55])
      k.tri(grass, p(b, R, height), p(a, R, height), [x, h, z])
      const base = R + r * 0.23
      for (let [s, t] of [
        [a, b],
        [a, a],
        [b, b],
      ]) {
        const R2 = s === t ? r * 0.73 : R
        k.quad(0x718839, p(s, R, height), p(t, R2, height), p(t, R2, height - 2), p(s, R, height - 2))
        k.quad(col, p(s, R, height - 2), p(t, R2, height - 2), p(t, R2 * 1.23, -4), p(s, base, -4))
      }
      if (!near) k.ball(0xb2e1d4, p(a, base, 0), [r * 0.24, 0.8, r * 0.22], 0)
    }
    for (let j = 0; j < trees; j++) {
      const a = tau * random(),
        rr = r * 0.89 * Math.sqrt(random())
      const tx = x + rr * Math.cos(a),
        tz = z + rr * Math.sin(a)
      if (near && (tx > -16 || (tz < 0 && tx > tz * 1.15 - 13))) continue
      pine(k, tx, h - 2, tz, near ? 3 + random() * 9 : 6 + random() * 14)
    }
  }
  const cliffs = new Kit()
  for (let x = -590; x < 2060; x += 160 + random() * 90) {
    for (let sign of [-1, 1])
      if (sign === 1 || x < -665 || x > 60)
        cliff(cliffs, x, sign * (270 + random() * 140), 66 + random() * 72, 35 + random() * 95, 90)
  }
  cliff(cliffs, -321, -193, 70, 58, 82)
  cliff(cliffs, -49, -221, 37, 53, 55)
  cliff(cliffs, -51, 0, 47, H - 9, 240, true)
  const islands = cliffs.mesh(landMat)
  islands.castShadow = false
  scene.add(islands)
  const deck = new Kit(),
    iron = 0x34393b,
    brass = 0xdba34e,
    rope = 0xd9bc84
  function crate(x, y, z, s) {
    deck.box(0xa26539, [x, y + s / 2, z], [s, s, s])
    for (let j of [-1, 1]) {
      for (let t of [-1, 1]) {
        deck.box(0xd09657, [x + t * s * 0.44, y + s / 2, z + j * s * 0.5], [s * 0.12, s, 0.05])
        deck.box(0xc18748, [x + j * s * 0.5, y + s / 2, z + t * s * 0.44], [0.05, s, s * 0.12])
        deck.box(0xda9f60, [x, y + s * (0.5 + j * 0.44), z], [s + 0.05, 0.12 * s, s + 0.05])
      }
      deck.box(0xcb8d4e, [x, y + s / 2, z + j * s * 0.5], [s * 1.17, s * 0.11, 0.05], [0, 0, 0.785])
      deck.box(0xc5844d, [x + j * s * 0.5, y + s / 2, z], [0.05, s * 0.11, s * 1.17], [0.785, 0, 0])
    }
  }
  const timber = [0xb47744, 0xbd8349, 0xc88a51, 0xc28a54, 0xb77d4a, 0xd39758, 0xcf9050]
  for (let i = 0; i < 58; i++) deck.box(pick(timber), [-14 + i * 0.335, -0.34, 0], [0.328, 0.32, 13.4])
  for (let s of [-1, 1]) {
    deck.box(iron, [-4.5, -0.5, s * 6.71], [19.5, 0.72, 0.12])
    for (let i = -6; i < 3; i++) {
      const x = i * 1.94,
        z = s * 6.43
      deck.rod(0x6f4226, [x, -0.34, z], [x, 0.65, z], 0.118)
      deck.rod(iron, [x, 0.51, z], [x, 0.676, z], 0.126)
      if (i < 2)
        for (let j = 0; j < 8; j++) {
          const pt = (t) => [x + 1.94 * t, 0.54 - 0.33 * Math.sin(t * PI), z]
          deck.rod(rope, pt(j / 8), pt((j + 1) / 8), 0.033, 0.033, 6)
        }
    }
    for (let x of [-3.7, 0.18, 4.1]) {
      deck.box(0x5e331e, [x, -H / 2, 5.7 * s], [0.61, H, 0.61])
      deck.rod(0x704529, [x, -6, 5.7 * s], [x - 5, -0.36, 5.7 * s], 0.34, 0.34, 5)
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = -8 - (i % 2) * 1.32,
      z = 0.4 + Math.floor(i / 2) * 1.18
    crate(x, -0.18, z, 1.14)
    if (i === 1 || i === 2) crate(x, 0.96, z, 1.08)
  }
  // launch turntable
  const radius = 5.18
  deck.rod(iron, [0, -0.265, 0], [0, -0.054, 0], radius + 0.08, radius + 0.08, 96)
  for (let i = -16; i <= 16; i++) {
    const z = i * 0.31,
      x = Math.sqrt(radius ** 2 - (Math.abs(z) + 0.134) ** 2)
    const mid = (random() - 0.5) * x * 1.15
    for (let [a, b] of [
      [-x, mid],
      [mid, x],
    ]) {
      deck.box(pick(timber), [(a + b) / 2, -0.04, z], [b - a - 0.011, 0.08, 0.302])
      for (let j = 0; j < 8; j++) {
        const len = random() * (b - a) * 0.77
        deck.box(
          pick([0x985f34, 0xd19a5e]),
          [a + len / 2 + random() * (b - a - len), 0.001, z + (random() - 0.5) * 0.268],
          [len, 0.001, 0.005 + random() * 0.006],
        )
      }
      for (let j of [a + 0.061, b - 0.061]) deck.rod(iron, [j, 0.001, z], [j, 0.005, z], 0.017, 0.017, 6)
    }
  }
  const circle = (r, a, h = 0.009) => [r * Math.cos(a), h, r * Math.sin(a)]
  for (let i = 0; i < 192; i++) {
    const a = (i / 192) * tau,
      b = ((i + 1) / 192) * tau
    function band(c, r, w, h) {
      deck.quad(c, circle(r, a, h), circle(r, b, h), circle(r + w, b, h), circle(r + w, a, h))
    }
    band(iron, 4.966, 0.29, 0.021)
    band(brass, 4.955, 0.032, 0.022)
    band(0xffe4a6, 4.63, 0.052, 0.009)
    if (i % 2 === 0)
      deck.rod(
        0xffe4a6,
        circle(4.64, a),
        circle(i % 12 ? 4.51 : 4.31, a),
        i % 12 ? 0.012 : 0.033,
        0.012,
        5,
      )
    if (i % 3 === 0) deck.rod(brass, circle(5.11, a, 0.021), circle(5.11, a, 0.051), 0.046, 0.042, 7)
  }
  const sock = new Kit()
  for (let i = 0; i < 6; i++) {
    const p = (t) => [-t * 0.414, -0.032 * t ** 1.65, 0.07 * t]
    sock.rod(i % 2 ? 0xfff6db : 0xe04522, p(i), p(i + 1), 0.368 - i * 0.038, 0.368 - (i + 1) * 0.038, 12)
  }
  const wind = sock.mesh()
  wind.position.set(-8.5, H + 4.1, -3.15)
  const pole = [-8.5, 4.1, -3.15]
  deck.rod(iron, [-8.5, -0.19, -3.15], pole, 0.073, 0.043)
  deck.ball(brass, [-8.5, 4.53, -3.15], [0.108, 0.108, 0.108])
  const launch = deck.mesh()
  launch.position.y = H
  scene.add(launch, wind)
  const marks = new T.Group()
  scene.add(marks)
  function markers(log) {
    marks.children.forEach((m) => m.geometry.dispose())
    marks.clear()
    if (!log.length) return
    const k = new Kit()
    for (let { x, z } of log) {
      const p = (r, h) => [x + 6, h, z]
      k.rod(0x21354a, p(0, 0.021), p(0, 0.075), 3, 3, 32)
      for (let [j, c] of [0xffbe38, 0xfff3d9, 0xcd4126].entries())
        k.rod(
          c,
          p(0, 0.075 + 0.006 * j),
          p(0, 0.081 + 0.006 * j),
          2.77 - j * 0.884,
          2.77 - j * 0.884,
          32,
        )
    }
    marks.add(k.mesh(new T.MeshBasicMaterial({ vertexColors: true })))
  }
  return {
    markers,
    update(camera, time, target) {
      back.position.copy(camera.position)
      back.position.y -= 182
      sky.position.copy(camera.position)
      wind.rotation.set(0, 0.091 * Math.sin(time * 1.86), 0.049 * Math.cos(time * 2.3))
      sun.target.position.copy(target)
      sun.position.copy(target).add(new V(9, 18, 7))
    },
  }
}
