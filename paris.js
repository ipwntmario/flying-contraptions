import * as T from 'three'
import { Kit, PI } from './models.js'
import { H, FIRST, PARIS_HEIGHT, heightFor } from './physics.js'
import { boulevardCrowd } from './spectators.js'
import { workshopHill } from './world.js'

const iron = 0x49352d,
  bronze = 0x966346,
  gold = 0xdeaa55,
  slate = 0x46556a
const stone = [0xffe6bf, 0xebd0ab, 0xe9b993, 0xffedd4, 0xe2c4a3]
const tricolor = [0x19488b, 0xfff9e6, 0xe6352a]
const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true })
function scenery(k) {
  const m = k.mesh(material)
  m.castShadow = false
  return m
}
function flag(k, x, y, z, size) {
  k.rod(iron, [x, y - size * 1.9, z], [x, y + 0.1, z], size * 0.025)
  k.ball(gold, [x, y + 0.1, z], [0.07, 0.07, 0.07], 0)
  for (let i = 0; i < 3; i++) {
    const p = (u, v) => [
      x + size * u * 0.48,
      y - size * (v + 0.06 * u),
      z + Math.sin(u * 2) * size * 0.15,
    ]
    k.quad(tricolor[i], p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1))
  }
}

// Open metal galleries. The middle bay on the forward face is the launch point.
function gallery(k, y, edge, bays, r) {
  for (const s of [-1, 1])
    for (const swap of [true, false]) {
      const p = (u, h, inset = 0) =>
        swap ? [u, y + h, s * (edge - inset)] : [s * (edge - inset), y + h, u]
      const bar = (a, b, w, c = iron) => k.rod(c, a, b, w, w, 5)
      for (let i = -bays; i < bays; i++) {
        const u = (edge * i) / bays,
          v = (edge * (i + 1)) / bays
        const front = !swap && s === 1
        if (!front || Math.abs((u + v) / 2) > 3.5) {
          bar(p(u, 0), p(u, 1.18), 0.075)
          bar(p(v, 0), p(v, 1.18), 0.075)
          for (const h of [0.16, 1.08]) bar(p(u, h), p(v, h), 0.065, bronze)
          bar(p(u, 0.16), p(v, 1.08), 0.034)
          bar(p(v, 0.16), p(u, 1.08), 0.034)
          k.ball(gold, p(u, 1.21), [0.105, 0.13, 0.105], 0)
        }
        bar(p(u, -0.32), p(v, -1.48), 0.09, bronze)
        bar(p(v, -0.32), p(u, -1.48), 0.09, bronze)
        bar(p(u, -1.48), p(v, -1.48), 0.12)
      }
      // Scalloped promenade set back from the balustrade. Two smaller
      // openings sit beneath each broad arch, with a finial at the crown.
      const setback = edge - r * 10
      for (let bay = -4; bay <= 4; bay++) {
        const mid = bay * 2 * r
        const arch = (center, radius, base, thickness, c) => {
          const point = (j) =>
            p(
              center + radius * Math.cos((j * PI) / 16),
              base + radius * Math.sin((j * PI) / 16),
              setback,
            )
          for (let j = 0; j < 16; j++) bar(point(j), point(j + 1), thickness, c)
        }
        const spring = 2.25
        arch(mid, r, spring, 0.155, bronze)
        arch(mid, r - 0.26, spring, 0.065, iron)
        for (const side of [-1, 1]) {
          const u = mid + side * r
          arch(mid + (side * r) / 2, r * 0.46, spring, 0.08, iron)
          bar(p(u, 0, setback), p(u, spring, setback), 0.155)
          for (const h of [0.2, spring])
            bar(p(u, h - 0.12, setback), p(u, h + 0.12, setback), 0.26, bronze)
          if (Math.abs(bay) > 0) bar(p(u, spring, setback), p(u, spring + 1, setback + 1.3), 0.09)
        }
        if (bay || swap || s < 0) bar(p(mid, 0, setback), p(mid, spring, setback), 0.085)
        for (let j = 1; j < 8; j++) {
          const a = (PI * j) / 8
          k.ball(
            gold,
            p(mid + r * Math.cos(a), spring + r * Math.sin(a), setback - 0.14),
            [0.085, 0.085, 0.085],
            0,
          )
        }
        bar(p(mid, spring + r, setback), p(mid, spring + r + 0.55, setback), 0.066)
        k.ball(gold, p(mid, spring + r + 0.55, setback), [0.14, 0.18, 0.14], 0)
      }
    }
}
// Four tapered, open lattice piers.
function eiffel() {
  const k = new Kit()
  const strut = (a, b, r, c = iron) => k.rod(c, a, b, r, r, 4)
  const profile = [
    [0, 52, 9],
    [56, 32, 6],
    [115, 16, 4],
    [155, 10, 3],
    [210, 6, 2.25],
    [276, 3.3, 1.35],
  ]
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      k.box(0xbda990, [52 * a, 3, 52 * b], [22, 6, 22])
      for (let i = 1; i < profile.length; i++) {
        const [h0, d0, w0] = profile[i - 1],
          [h1, d1, w1] = profile[i]
        const n = Math.ceil((h1 - h0) / (w0 * 1.6))
        const corner = (j, t) => {
          const w = w0 + (w1 - w0) * t,
            d = d0 + (d1 - d0) * t
          return [
            a * (d + ([1, 2].includes(j) ? w : -w)),
            h0 + (h1 - h0) * t,
            b * (d + (j >= 2 ? w : -w)),
          ]
        }
        for (let j = 0; j < 4; j++) {
          const next = (j + 1) % 4
          strut(corner(j, 0), corner(j, 1), 0.16 + w0 * 0.095, bronze)
          for (let l = 0; l < n; l++) {
            const lo = l / n,
              hi = (l + 1) / n,
              r = 0.085 + w0 * 0.035
            strut(corner(j, lo), corner(next, lo), r * 1.45)
            strut(corner(j, lo), corner(next, hi), r)
            strut(corner(next, lo), corner(j, hi), r)
          }
        }
      }
    }
  for (const s of [-1, 1])
    for (const swap of [true, false]) {
      const p = (x, y) => (swap ? [x, y, s * (52 - y * 0.36)] : [s * (52 - y * 0.36), y, x])
      const arc = (t) => p(46 * Math.cos(t), 4 + 43 * Math.sin(t))
      for (let i = 0; i < 32; i++) {
        const t = (i * PI) / 32
        strut(arc(t), arc(t + PI / 32), 1, bronze)
        strut(arc(t), p(46 * Math.cos(t), 54), 0.24)
      }
      for (let j = 0; j < 24; j++) {
        const x = 3 * j - 36
        strut(p(x, 49), p(x + 3, 54), 0.34, bronze)
        strut(p(x, 54), p(x + 3, 49), 0.34, bronze)
      }
    }
  for (const [y, w] of [
    [heightFor(FIRST) - 3.5, 76],
    [115, 41],
    [276, 18],
  ]) {
    k.box(iron, [0, y, 0], [w, 4, w])
    k.box(bronze, [0, y + 2, 0], [w + 1, 1, w + 1])
    k.box(gold, [0, y - 1.6, 0], [w + 0.5, 0.46, w + 0.5])
    for (const side of [-1, 1])
      for (let j = -w / 2 + 1; j < w / 2; j += 2.2) {
        k.box(0xc69967, [j, y + 0.25, (side * w) / 2], [1.26, 1.7, 0.1])
        k.box(0xc69967, [(side * w) / 2, y + 0.25, j], [0.1, 1.7, 1.26])
      }
  }
  k.box(0x7c533c, [0, 284, 0], [11, 12, 11])
  k.rod(iron, [0, 289, 0], [0, 296, 0], 9, 4, 8)
  for (let i = 0; i < 8; i++) {
    const x = i - 3.5
    k.box(0xffdb99, [x, 286, 5.55], [0.64, 4, 0.1])
    k.box(0xffdb99, [5.55, 286, x], [0.1, 4, 0.64])
  }
  gallery(k, heightFor(FIRST) - 1, 38.4, 16, 3.42)
  const h = PARIS_HEIGHT - 1
  k.box(iron, [0, h - 1, 0], [14.8, 1.9, 14.8])
  k.box(bronze, [0, h - 0.12, 0], [15, 0.24, 15])
  k.box(gold, [0, h - 1.64, 0], [14.98, 0.14, 14.98])
  gallery(k, h, 7.45, 5, 0.61)
  for (const s of [-1, 1]) {
    flag(k, 2, h + 4, s * 6, 2.4)
    flag(k, 33, heightFor(FIRST) + 5, s * 12, 2.8)
  }
  flag(k, -6, h + 9, 0, 3.2)
  const m = scenery(k)
  m.position.x = -7.5
  return m
}

// Repeated limestone façades with painted ironwork, shuttered windows and shop lettering.
function facade(reverse) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 768
  const c = canvas.getContext('2d')
  const rect = (color, ...args) => {
    c.fillStyle = color
    c.fillRect(...args)
  }
  const shops = [
    'CAFÉ DES SPORTS',
    'LIBRAIRIE',
    'LA BELLE ÉPOQUE',
    'BOULANGERIE',
    'CHOCOLAT',
    'PHARMACIE',
    'MODES DE PARIS',
    'LE PETIT JOURNAL',
  ]
  const paints = ['#852e28', '#235552', '#19394c', '#935335']
  for (let i = 0; i < 4; i++) {
    c.save()
    c.translate(i * 512, 0)
    const n = reverse ? 3 - i : i,
      paint = paints[n]
    rect('#' + stone[n].toString(16), 0, 0, 512, 768)
    for (let y = 0; y < 768; y += 19) rect('#644a381a', 0, y, 512, 1.8)
    for (let y = 0; y < 610; y += 120) {
      rect('#785b4e66', 0, y, 512, 7)
      rect('#fff4d7', 0, y, 512, 3)
      for (let x = 55; x < 512; x += 100) {
        rect('#aa876c', x - 30, y + 18, 60, 90)
        rect('#fff2d3', x - 29, y + 15, 58, 88)
        rect('#334154', x - 24, y + 20, 48, 78)
        rect('#5b7080', x - 23, y + 21, 46, 19)
        if ((i + x + y) % 7 < 2) rect('#cbb089', x - 20, y + 44, 40, 50)
        rect('#eedec6', x - 1, y + 20, 3, 78)
        rect('#eedec6', x - 24, y + 40, 48, 3)
        for (let s of [-1, 1]) {
          rect('#48615e', x + s * 37 - 6, y + 21, 12, 75)
          for (let l = 0; l < 8; l++) rect('#28393b', x + s * 37 - 6, y + 24 + l * 9, 12, 2)
        }
        rect('#302d2a', x - 29, y + 77, 58, 4)
        for (let j = -28; j <= 28; j += 7) rect('#302d2a', x + j, y + 80, 2, 20)
        rect('#fff3d1', x - 33, y + 100, 66, 6)
      }
    }
    rect(paint, 6, 601, 500, 167)
    for (let j = 0; j < 6; j++) {
      rect('#e2b667', 22 + j * 80, 650, 67, 110)
      rect('#243540', 24 + j * 80, 652, 63, 106)
      rect('#476070', 24 + j * 80, 652, 63, 19)
    }
    c.font = 'bold 32px Georgia'
    c.textAlign = 'center'
    c.fillStyle = '#ffdf96'
    c.fillText(shops[i + (reverse ? 4 : 0)], 256, 635, 480)
    c.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshBasicMaterial({ map })
}

function avenueBlock(reverse) {
  const block = new T.Group(),
    k = new Kit()
  const face = new T.Mesh(new T.PlaneGeometry(72, 21), facade(reverse))
  face.position.set(0, 10.5, -22)
  block.add(face)
  for (let i = 0; i < 4; i++) {
    const x = i * 18 - 27
    k.box(stone[i], [x, 10.45, -31.05], [17.98, 21, 18])
    for (const y of [4.62, 11.2, 20.9]) {
      k.box(0xffe7c2, [x, y, -22], [18, 0.27, 1.6])
      if (y < 20) {
        k.box(iron, [x, y + 0.93, -21.37], [18, 0.08, 0.08])
        for (let j = 0; j < 36; j++)
          k.box(iron, [x - 8.75 + j * 0.5, y + 0.46, -21.37], [0.045, 0.93, 0.05])
      }
    }
    k.box(slate, [x, 22.64, -31], [18, 3.4, 15])
    k.box(0x4f6075, [x, 22.6, -22.66], [18, 4, 0.35], [-0.55, 0, 0])
    k.box(0xb58769, [x - 6, 24, -27], [1.5, 3.5, 1])
    for (let j = -2; j <= 2; j++) {
      k.box(0xe4d2b7, [x + j * 3.6, 22.3, -21.99], [1.55, 2, 1.6])
      k.box(0x27394a, [x + j * 3.6, 22.3, -21.15], [1.06, 1.55, 0.1])
      k.box(slate, [x + j * 3.6, 23.39, -21.9], [1.79, 0.24, 1.91])
    }
    const paint = [0xb73429, 0x286260, 0x284563, 0xc67f27][i]
    for (let j = 0; j < 25; j++) {
      const color = j % 2 ? 0xfff0cd : paint
      k.box(color, [x + (j - 12) * 0.66, 3.07, -20.92], [0.66, 0.12, 2.4], [0.35, 0, 0])
      k.box(color, [x + (j - 12) * 0.66, 2.53, -19.82], [0.66, 0.32, 0.1])
    }
    flag(k, x - 7, 8, -20.9, 1.65)
    const tx = x - 4
    k.rod(0x695039, [tx, 0, -16], [tx, 5, -16], 0.29, 0.16, 7)
    k.ball(0x466842, [tx, 5.32, -16], [2.5, 2.95, 2.53], 1)
    k.ball(i % 2 ? 0x749641 : 0x8ca84a, [tx - 0.3, 6.5, -15.73], [2.25, 2.42, 2.33], 1)
    const lx = x + 4,
      p = (y) => [lx, y, -13]
    k.rod(0x263434, p(0), p(4.1), 0.115, 0.068, 7)
    k.rod(0x263434, p(0), p(0.68), 0.26, 0.14, 7)
    k.rod(0xffecbb, p(4), p(4.73), 0.23, 0.39, 4)
    k.rod(0x263434, p(4.73), p(5.12), 0.54, 0.04, 4)
  }
  block.add(scenery(k))
  if (reverse) block.rotation.y = PI
  return block
}

// A broad avenue down the centre of a tiled city. Distant roofs share one draw call.
function rooftops() {
  const k = new Kit()
  const uv = []
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const x = i * 18 - 27,
        z = j * 21 - 21,
        y = 12 + ((i * 3 + j * 5) % 9)
      k.box(stone[(i + j) % 5], [x, y / 2, z], [17.9, y, 20.8])
      while (uv.length / 2 < k.pos.length / 3) {
        const n = (uv.length / 2) * 3
        uv.push((k.pos[n] + k.pos[n + 2]) / 3, k.pos[n + 1] / 3.5)
      }
      k.box(i % 2 ? slate : 0x646975, [x, y + 1.3, z], [17.8, 2.7, 20.7])
      if (j === 1) k.box(0x945943, [x - 4, y + 2, z], [2, 4, 2])
      while (uv.length / 2 < k.pos.length / 3) uv.push(0, 0)
    }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 32, 32)
  ctx.fillStyle = '#555864'
  ctx.fillRect(9, 6, 14, 18)
  ctx.fillStyle = '#baa688'
  ctx.fillRect(5, 24, 22, 3)
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  const walls = material.clone()
  walls.map = map
  const geometry = scenery(k).geometry
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeBoundingBox()
  const halfBlock = geometry.boundingBox.getSize(new T.Vector3()).multiplyScalar(0.5)
  const roofs = new T.InstancedMesh(geometry, walls, 32 * 32)
  roofs.frustumCulled = false
  const m = new T.Matrix4()
  let prev
  return {
    roofs,
    move(target, workshopOffset) {
      const ix = Math.round(target.x / 80),
        iz = Math.round(target.z / 80)
      const clear = target.y < 68
      const key = [ix, iz, clear, !!workshopOffset].join(',')
      if (key === prev) return
      prev = key
      let n = 0
      for (let i = ix - 15; i <= ix + 15; i++)
        for (let j = iz - 15; j <= iz + 15; j++) {
          if (!j || (Math.abs(i) <= 1 && Math.abs(j) <= 1)) continue
          if (workshopOffset) {
            // Test the closest point of the whole block against the widest
            // cliff base, including the maximum radial variation and flare.
            const dx = Math.abs(i * 80 + workshopOffset.x - workshopHill.x) - halfBlock.x
            const dz = Math.abs(j * 80 + workshopOffset.z - workshopHill.z) - halfBlock.z
            if (Math.hypot(Math.max(0, dx), Math.max(0, dz)) <= workshopHill.radius * 1.03 * 1.23)
              continue
          }
          if (clear && iz !== 0 && Math.abs(j - iz) <= 1 && Math.abs(i - ix) <= 1) continue
          const a = Math.sin(i * 65 + j * 17)
          m.makeScale(a < 0 ? -1 : 1, 0.92 + 0.22 * a, a < 0 ? -1 : 1)
          m.setPosition(i * 80, 0, j * 80)
          roofs.setMatrixAt(n++, m)
        }
      roofs.count = n
      roofs.instanceMatrix.needsUpdate = true
    },
  }
}

function gardens() {
  const k = new Kit()
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const x = 35 - i * 12,
        z = side * 20
      k.box(0x637a35, [x, 0.58, z], [11.8, 1.18, 2.2])
      k.box(0x91ac45, [x, 1.17, z], [11.8, 0.18, 2.22])
      k.rod(0x614533, [x, 0, z], [x, 5, z], 0.29, 0.18, 7)
      k.ball(0x4a712e, [x, 5, z], [2.78, 3.4, 2.67], 1)
      k.ball(i % 2 ? 0x82a044 : 0x709237, [x + 0.24, 6.4, z], [2.51, 2.9, 2.6], 1)
      if (i % 2 === 0) flag(k, x - 4, 5.2, side * 15, 1.55)
      for (let j = 0; j < 12; j++) {
        k.ball(tricolor[j % 3], [x + j - 5.5, 1.3, side * 18.9], [0.32, 0.28, 0.3], 0)
      }
    }
  }
  return scenery(k)
}
function street() {
  const ground = new T.Mesh(
    new T.PlaneGeometry(4000, 4000),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 wp;
    void main(){wp=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying vec3 wp;
    float hash(vec2 a){return fract(sin(dot(a,vec2(37.8,113.3)))*43758.54);}
    void main(){
      float d=length(cameraPosition-wp);
      float z=abs(wp.z);
      vec2 uv=wp.xz*vec2(2.6,4.1);
      uv.x+=.5*mod(floor(uv.y),2.);
      vec2 edge=abs(fract(uv)-.5);
      float stone=(.88+hash(floor(uv))*.27)*(1.-.34*smoothstep(.4,.5,max(edge.x,edge.y)));
      vec3 road=vec3(.36,.32,.28)*mix(stone,1.,smoothstep(12.,75.,d));
      vec3 color=road;
      if(z>8.3 && z<22.){
        color=vec3(.63,.55,.42);
        if(z<8.6)color*=1.3;
        if(z>17.)color*=.74;
        if(z<8.47)color*=.48;
        vec2 joint=abs(fract(wp.xz*.75)-.5);
        color*=1.-.21*smoothstep(.46,.5,max(joint.x,joint.y))*(1.-smoothstep(14.,55.,d));
      }
      if(z>22.)color=vec3(.22,.32,.125);
      if(z>42. && (abs(mod(wp.z,80.)-40.)<5. || abs(mod(wp.x,80.)-40.)<5.))color=road;
      gl_FragColor=vec4(mix(color,vec3(.48,.707,.84),1.-exp(-.0000024*d*d)),1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  ground.rotation.x = -PI / 2
  ground.receiveShadow = true
  return ground
}

export function parisScene(scene, captions) {
  const city = new T.Group(),
    boulevard = new T.Group(),
    tower = eiffel()
  const skyline = rooftops(),
    ground = street(),
    park = gardens()
  scene.add(city)
  city.add(skyline.roofs, tower, boulevard)
  boulevard.add(ground, park)
  const crowd = boulevardCrowd(boulevard, captions)
  const blocks = []
  for (const side of [1, -1]) {
    const row = avenueBlock(side === 1)
    for (let i = 0; i < 13; i++) {
      const block = row.clone()
      boulevard.add(block)
      blocks.push({ block, side, i })
    }
  }
  const bunting = new Kit()
  for (const z of [-6.4, 6.4]) flag(bunting, -4, H + 3.8, z, 1.51)
  const flags = scenery(bunting)
  scene.add(flags)
  return {
    setStage(active, flying, course) {
      tower.position.x = course === FIRST ? -38.5 : -7.5
      city.visible = active
      tower.visible = true
      flags.visible = active && !flying
      boulevard.visible = flying
      crowd.reset()
      if (!active) return
      if (flying) {
        city.position.set(0, 0, 0)
        tower.scale.setScalar(1)
      } else {
        // A distant skyline beyond the workshop bluff.
        city.position.set(-163, 0, -440)
        tower.scale.setScalar(0.43)
        skyline.move(new T.Vector3(0, H, 0), city.position)
      }
    },
    update(camera, target, flight, time, dt) {
      skyline.move(target)
      park.visible = target.x < 900 && (target.y > 35 || Math.abs(target.z) < 7)
      tower.visible = target.x < 1450
      ground.position.x = target.x
      ground.position.z = target.z
      const index = Math.round(target.x / 80)
      for (const { block, i, side } of blocks) {
        const x = (index - 6 + i) * 80
        block.position.x = x
        // Leave a plaza around the tower and keep stray landings clear of scenery.
        block.visible =
          (x >= 80 || x <= -160) &&
          !(target.y < 52 && Math.abs(x - target.x) < 90 && side * target.z > 6)
      }
      crowd.update(camera, target, flight, time, dt)
    },
  }
}
