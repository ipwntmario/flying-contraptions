import { Euler, Quaternion, Vector3 } from 'three'
import { RAD, rotation } from './physics.js'

export const moveStep = 0.05,
  turnStep = 2.5
// Integer ticks avoid 0.05 + 0.1 artifacts. Break ties away from zero so
// reflecting a group and then snapping still produces a symmetric pair.
function snap(n, step) {
  const ticks = Math.floor(Math.abs(n) / step + 0.500000001)
  return ticks ? (Math.sign(n) * ticks * (step * 100)) / 100 : 0
}
export function angles(q) {
  const e = new Euler().setFromQuaternion(q, 'YXZ')
  return [e.x / RAD, e.y / RAD, e.z / RAD]
}
export function members(parts, index) {
  const root = parts[index]
  if (!root) return []
  if (!root.group) return [index]
  const result = []
  parts.forEach((part, i) => {
    if (part.group !== root.group) return
    if (part.local) result.push(i)
    else result.unshift(i)
  })
  return result
}
const nextGroup = (parts) => parts.reduce((max, p) => Math.max(max, p.group || 0), 0) + 1

// The pivot is the only member without a local pose. Recompute the visible
// coordinates from this reference, never from last frame's rounded values.
export function placeGroup(parts, indices) {
  const pivot = parts[indices[0]]
  pivot.p = pivot.p.map((n) => snap(n, moveStep))
  pivot.r = pivot.r.map((n) => snap(n, turnStep))
  const q = rotation(pivot)
  for (const i of indices.slice(1)) {
    const p = parts[i]
    const offset = new Vector3().fromArray(p.local).applyQuaternion(q)
    // Round the displacement before translating so crossing zero doesn't
    // change which side of a half-tick a follower lands on.
    p.p = offset.toArray().map((value, k) => snap(snap(value, moveStep) + pivot.p[k], moveStep))
    const orientation = new Quaternion().fromArray(p.local, 3).premultiply(q)
    p.r = angles(orientation).map((n) => snap(n, turnStep))
  }
}

export function groupParts(parts, indices) {
  const pivot = parts[indices[0]]
  const origin = new Vector3(...pivot.p)
  const inverse = rotation(pivot).invert()
  const group = nextGroup(parts)
  for (const i of indices) {
    const p = parts[i]
    p.group = group
    if (p === pivot) delete p.local
    else
      p.local = [
        ...new Vector3(...p.p).sub(origin).applyQuaternion(inverse).toArray(),
        ...rotation(p).premultiply(inverse).toArray(),
      ]
  }
  placeGroup(parts, indices)
}

export function ungroup(parts, indices) {
  for (const i of indices) {
    delete parts[i].group
    delete parts[i].local
  }
}

function oppositeMount(name) {
  if (name.startsWith('right')) return 'left' + name.slice(5)
  if (name.startsWith('left')) return 'right' + name.slice(4)
  return name
}

// Reflect across a plane parallel to XY. S R S negates roll and yaw in YXZ,
// leaving pitch unchanged. Preserve part order for engine and rocket numbering.
export function duplicateParts(parts, index, mirror = false) {
  const indices = members(parts, index)
  const pivot = indices[0]
  indices.sort((a, b) => a - b)
  const selected = parts.length + indices.indexOf(pivot)
  const group = nextGroup(parts)
  for (const i of indices) {
    const p = structuredClone(parts[i])
    if (p.group) p.group = group
    if (!mirror) p.p[1] += 0.55
    else {
      p.p[2] = -p.p[2] || 0
      p.r = [-p.r[0] || 0, -p.r[1] || 0, p.r[2]]
      if (p.mount) p.mount = oppositeMount(p.mount)
      if (p.local) for (const j of [2, 3, 4]) p.local[j] = -p.local[j] || 0
    }
    if (p.group) p.p = p.p.map((n) => snap(n, moveStep))
    parts.push(p)
  }
  return selected
}
