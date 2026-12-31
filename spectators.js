import * as T from 'three'
import { Kit, PI } from './models.js'

const cheers = [
  'Ça vole ? Ça vole !',
  'J’avais parié sur le contraire !',
  'Même le pilote a l’air surpris !',
  'Incroyable ! Il est entier !',
  'Et dire qu’on avait fait venir le médecin !',
  'Bravo ! Je n’y croyais pas une seconde !',
]
const condolences = [
  'Quelle tragédie… On déjeune ?',
  'Quel malheur ! Enfin, il fait beau.',
  'Quelle perte… Un café ?',
  'C’est affreux. À quelle heure est le prochain ?',
  'Hélas… J’aimais bien la peinture.',
  'Quel triste sort… On rentre à pied ?',
]
const coats = [0x27465d, 0xb94532, 0x176d69, 0xc08737, 0x76435d, 0x46495e]
const cream = 0xffe9b7,
  ink = 0x271f25,
  brim = 0x202535
const fabric = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
// One reusable costume per variation, facing +Z. Arms and legs pivot at the shoulder and hip.
function costume(i) {
  const body = new Kit(),
    arm = new Kit(),
    leg = new Kit()
  const dress = i % 3 === 1,
    hat = i % 4
  const coat = coats[(i * 5 + Math.floor(i / 3)) % coats.length]
  const skin = [0xffbb86, 0xe5935d, 0xffcf9b, 0x995032, 0xe8a173][i % 5]
  const hair = [ink, 0x813c1e, 0x543327][i % 3]
  const smoke = i % 4 === 1 || i % 7 === 0
  const whiskers = i % 5 !== 3
  body.rod(coat, [0, 0.68, 0], [0, 1.31, 0], 0.255, 0.255, 8)
  if (dress) body.rod(coat, [0, 0.14, 0], [0, 0.94, 0], 0.425, 0.188, 10)
  body.rod(cream, [0, 1.25, 0], [0, 1.355, 0], 0.254, 0.16, 8)
  body.box(cream, [0, 1.14, 0.237], [0.09, 0.26, 0.04])
  for (const s of [-1, 1]) {
    body.ball(dress ? 0xffdb58 : 0x992924, [s * 0.057, 1.25, 0.259], [0.067, 0.056, 0.035], 0)
    if (!dress) body.ball(0xe1ad48, [s * 0.095, 0.92, 0.231], [0.027, 0.028, 0.023], 0)
  }
  body.ball(hair, [0, 1.57, -0.057], [0.291, 0.31, 0.272], 1)
  body.ball(skin, [0, 1.56, 0.048], [0.273, 0.297, 0.25], 1)
  body.ball(skin, [0, 1.525, 0.292], [0.063, 0.053, 0.075], 0)
  for (const s of [-1, 1]) {
    body.ball(ink, [s * 0.1, 1.61, 0.275], [0.027, 0.043, 0.029], 0)
    body.ball(skin, [s * 0.266, 1.53, 0.025], [0.05, 0.073, 0.048], 0)
    if (whiskers) {
      body.rod(hair, [0, 1.48, 0.295], [s * 0.159, 1.445, 0.302], 0.046, 0.026, 6)
      body.rod(hair, [s * 0.159, 1.445, 0.302], [s * 0.201, 1.512, 0.297], 0.031, 0.006, 6)
    }
  }
  if (smoke) {
    body.rod(0xfff6d6, [0.044, 1.414, 0.25], [0.21, 1.401, 0.48], 0.019, 0.019, 6)
    body.ball(0xff4815, [0.21, 1.401, 0.48], [0.026, 0.026, 0.026], 0)
  }
  if (hat === 0 || hat === 1) {
    const straw = hat === 1
    body.rod(straw ? cream : brim, [0, 1.75, 0], [0, 1.793, 0], straw ? 0.414 : 0.342)
    body.rod(straw ? 0xe5b86c : brim, [0, 1.79, 0], [0, straw ? 1.96 : 2.112, 0], 0.245, 0.262)
    body.rod(straw ? 0xbf3028 : 0x49405d, [0, 1.79, 0], [0, 1.86, 0], 0.253)
    if (dress) body.ball(0xff5265, [0.224, 1.865, 0.168], [0.103, 0.106, 0.094], 0)
  } else {
    const color = hat === 2 ? 0xa4282c : brim
    body.ball(color, [0.043, 1.803, 0], [0.342, 0.13, 0.317], 1)
    body.box(color, [0, 1.94, 0], [0.043, 0.079, 0.045])
  }
  arm.rod(coat, [0, 0, 0], [0, -0.43, 0], 0.102, 0.082, 6)
  arm.rod(cream, [0, -0.42, 0], [0, -0.46, 0], 0.085, 0.084, 6)
  arm.ball(skin, [0, -0.5, 0], [0.091, 0.104, 0.087], 0)
  leg.rod(brim, [0, 0, 0], [0, -0.625, 0], 0.109, 0.088, 6)
  leg.box(ink, [0, -0.67, 0.042], [0.185, 0.135, 0.3])
  return { body, arm, leg, smoke }
}

const groupSize = 4,
  families = 18,
  variants = 12
const pose = new T.Object3D(),
  limb = new T.Object3D(),
  joint = new T.Matrix4()
function batch(parent, k, count) {
  const mesh = new T.InstancedMesh(k.mesh(fabric).geometry, fabric, count)
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  return mesh
}
function append(mesh, matrix) {
  mesh.setMatrixAt(mesh.count++, matrix)
}
export function boulevardCrowd(parent, captions) {
  const group = new T.Group()
  parent.add(group)
  const max = groupSize * families * 2
  const costumes = Array.from({ length: variants }, (_, i) => {
    const { body, arm, leg, smoke } = costume(i)
    return {
      body: batch(group, body, max),
      arm: batch(group, arm, 2 * max),
      leg: batch(group, leg, 2 * max),
      smoke,
    }
  })
  const puff = new Kit()
  puff.ball(0xd4d3cd, [0, 0, 0], [1, 1, 1], 0)
  const clouds = batch(group, puff, 2 * max)
  const shade = new Kit()
  shade.ball(0x726759, [0, 0, 0], [0.49, 0.012, 0.32], 0)
  const shadows = batch(group, shade, max)
  const position = new T.Vector3()
  const bubbles = [0, 1].map(() => {
    const b = document.createElement('span')
    captions.append(b)
    return b
  })
  let elapsed, speakers
  function reset() {
    elapsed = 0
    speakers = null
    captions.hidden = true
    group.visible = false
  }
  function speak(camera, people) {
    camera.updateMatrixWorld()
    const choices = []
    for (const person of people) {
      if (person.side === 1) continue
      position.copy(person.head).project(camera)
      if (position.z > 1 || position.z < 0) continue
      const x = ((1 + position.x) * innerWidth) / 2,
        y = ((1 - position.y) * innerHeight) / 2
      choices.push({ x, y, id: person.id, adult: person.adult })
    }
    const compact = innerWidth < 900 || innerHeight < 580
    const width = compact ? Math.min(190, innerWidth * 0.5) : 215
    let taken
    for (const [i, b] of bubbles.entries()) {
      b.hidden = true
      if ((compact && i) || elapsed < 0.24 + i * 1.15) continue
      const aim = innerWidth * (compact ? 0.75 : i ? 0.47 : 0.8)
      const found = choices.filter(
        (p) => p.x > 24 && p.x < innerWidth - 24 && (!taken || Math.abs(p.x - taken) > width + 14),
      )
      const score = (p) => Math.abs(p.x - aim) + (p.adult ? 0 : innerWidth * 0.085)
      found.sort((a, b) => score(a) - score(b))
      const p = found.find((p) => p.id === speakers[i]) || found[0]
      if (!p) continue
      speakers[i] = p.id
      taken = p.x
      b.hidden = false
      const center = T.MathUtils.clamp(p.x, width / 2 + 15, innerWidth - width / 2 - 15)
      b.style.left = center + 'px'
      b.style.top = p.y - 22 + 'px'
      b.style.setProperty('--tip', p.x - center + 'px')
    }
  }
  return {
    reset,
    update(camera, target, f, time, dt) {
      group.visible = target.y < 100
      if (!group.visible) return
      if (f.done) {
        if (!speakers) {
          const lines = f.landing.crash ? condolences : cheers
          const start = Math.floor(Math.random() * lines.length)
          bubbles.forEach(
            (b, i) =>
              (b.textContent = lines[(start + i) % lines.length].replace(/ (?=[!?])/g, '\u202f')),
          )
          speakers = []
          captions.hidden = false
        }
        elapsed += dt
      }
      const retreat = f.landing?.crash ? Math.max(0, elapsed - 0.55) : 0
      const t = time + elapsed
      const people = []
      for (const mesh of group.children) mesh.count = 0
      const first = Math.floor(target.x / 6) - families / 2
      for (const side of [-1, 1])
        for (let j = first; j < first + families; j++)
          for (let n = 0; n < groupSize; n++) {
            const id = j * groupSize + n
            const variant = T.MathUtils.euclideanModulo(id * 7 + j * 3 + side, variants)
            const { arm, leg, body, smoke } = costumes[variant]
            const phase = id * 2.47 + side
            const size =
              n === 1 || n === 2 ? 0.62 + 0.11 * Math.sin(phase) : 0.94 + 0.075 * Math.cos(phase)
            const x = j * 6 + n * 1.06 + 0.16 * Math.sin(phase)
            const gap = Math.abs(x - target.x)
            const excitement =
              T.MathUtils.smoothstep(38 - target.y, 0, 29) * (1 - T.MathUtils.smoothstep(gap, 10, 32))
            const wave = excitement * (1 - T.MathUtils.smoothstep(retreat, 0, 0.7))
            const hop = wave * Math.max(0, Math.sin(t * 8 + phase)) * 0.19
            const turn = T.MathUtils.smoothstep(retreat, 0, 1.76)
            const walk = Math.max(0, retreat - 0.82)
            const step = Math.sin(7 * t + phase) * turn
            const z =
              side * (9.4 + 0.33 * Math.sin(phase) + Math.min(0.28 * walk, 2.6)) +
              Math.sign(target.z) * Math.max(0, Math.abs(target.z) - 0.5)
            pose.position.set(x - 0.39 * walk, 0.013 + hop + 0.044 * Math.abs(step), z)
            pose.scale.setScalar(size)
            pose.rotation.set(
              0,
              (side === 1 ? PI : 0) +
                side *
                  (0.14 * Math.sin(phase) +
                    turn * (2.25 - 0.68 * T.MathUtils.smoothstep(walk, 8, 10)) -
                    (1 - turn) * 0.45 * wave),
              wave * 0.07 * Math.sin(phase + t * 8),
            )
            pose.updateMatrix()
            append(body, pose.matrix)
            joint.makeScale(size, 1, size).setPosition(pose.position.x, 0.017, z)
            append(shadows, joint)
            function attach(mesh, x, y, z, rx, rz, s = 1) {
              limb.position.set(x, y, z)
              limb.rotation.set(rx, 0, rz)
              limb.scale.setScalar(s)
              limb.updateMatrix()
              append(mesh, joint.multiplyMatrices(pose.matrix, limb.matrix))
            }
            for (const sign of [-1, 1]) {
              attach(
                arm,
                sign * 0.256,
                1.247,
                0,
                sign * 0.31 * step,
                sign * (0.17 + wave * (2.28 + 0.54 * Math.sin(t * 10 + phase + sign))),
              )
              attach(leg, sign * 0.116, 0.742, 0, -sign * 0.32 * step, 0)
            }
            if (smoke)
              for (const start of [0, 0.5]) {
                const u = (t * 0.72 + start + Math.abs(phase)) % 1
                attach(
                  clouds,
                  0.21 + 0.12 * Math.sin(u * 6 + phase),
                  1.43 + u * 0.5,
                  0.48,
                  0,
                  0,
                  0.052 * Math.sin(PI * u),
                )
              }
            if (f.done && gap < 23)
              people.push({
                id,
                side,
                adult: size > 0.8,
                head: new T.Vector3(0, 2.1, 0).applyMatrix4(pose.matrix),
              })
          }
      for (const mesh of group.children) mesh.instanceMatrix.needsUpdate = true
      if (f.done) speak(camera, people)
    },
  }
}
