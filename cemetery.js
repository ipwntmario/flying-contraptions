// Leave a central aisle and keep even the corners of a plot inside the
// shortest radius of the workshop cliff. Fill outwards from the deck.
const sites = []
for (let row = 0; row < 32; row++) {
  const x = -15.8 - row * 2.65
  for (let col = -26; col <= 26; col++) {
    const z = col * 1.5
    if (!col || Math.hypot(Math.abs(x + 51) + 1.32, Math.abs(z) + 0.75) > 42) continue
    sites.push({ x, z, priority: Math.hypot(row * 2.65, z + 10.5) })
  }
}
sites.sort((a, b) => a.priority - b.priority)

// Replay in chronological order. A pilot's name seeds their draw so the same
// flight log always builds the same cemetery, even after a reload.
function draw(name, index) {
  let seed = index
  for (const ch of name) seed = (seed * 31 + ch.codePointAt(0)) % 2147483647
  return ((seed * 48271) % 2147483647) / 2147483647
}
export function cemetery(lost) {
  const plots = [],
    free = new Set(sites.map((p) => p.x + ',' + p.z))
  let next = 0
  for (let i = 0; i < lost.length; i++) {
    const previous = plots.at(-1)
    if (previous?.caskets && previous.caskets < 6) {
      previous.caskets++
      continue
    }
    while (next < sites.length && !free.has(sites[next].x + ',' + sites[next].z)) next++
    if (next === sites.length) break
    // Look ahead for three adjoining spaces when a single plot won't do.
    // Leave skipped plots available for the next ordinary grave.
    const vault = i >= 100 && draw(lost[lost.length - 1 - i].pilot, i) < 0.18
    const site =
      vault &&
      sites.find(({ x, z }, j) => j >= next && [z - 1.5, z, z + 1.5].every((t) => free.has(x + ',' + t)))
    const { x, z } = site || sites[next]
    free.delete(x + ',' + z)
    if (site) {
      free.delete(x + ',' + (z - 1.5))
      free.delete(x + ',' + (z + 1.5))
    }
    plots.push({ x, z, caskets: site ? 1 : 0 })
  }
  return plots
}

export function clearForTree(plots, tree) {
  return !plots.some(
    ({ x, z, caskets }) =>
      Math.abs(tree.x - x) < 1.2 + tree.h * 0.23 &&
      Math.abs(tree.z - z) < (caskets ? 2.15 : 0.62) + tree.h * 0.23,
  )
}

export function monuments(k, plots, h) {
  for (const [i, { x, z, caskets }] of plots.entries()) {
    const box = (color, a, y, b, w, height, d) => k.box(color, [x + a, h + y, z + b], [w, height, d])
    if (!caskets) {
      box(0x705537, 0, 0.04, 0, 1.94, 0.08, 0.91)
      box(0x91704b, 0.04, 0.096, 0, 1.76, 0.05, 0.79)
      box(0xb4aa90, -0.72, 0.2, 0, 0.46, 0.24, 0.68)
      box(0xddd4b8, -0.72, 0.87, 0, 0.2, 1.3, 0.21)
      box(0xffefce, -0.72, 1.14, 0, 0.21, 0.2, 0.94)
      for (let j = 0; j < 3; j++)
        k.ball(
          [0xffcd41, 0xfff4df, 0xbc3931][(i + j) % 3],
          [x - 0.21 + 0.13 * j, h + 0.18, z + 0.11 * (j % 2)],
          [0.09, 0.085, 0.09],
          0,
        )
      continue
    }
    // Open-front stone crypt with two banks of three walnut caskets.
    const pale = 0xe2d6b8,
      stone = 0xa19c8e,
      slate = 0x394852
    box(stone, 0, 0.12, 0, 2.56, 0.24, 4.26)
    box(pale, 0, 0.29, 0, 2.38, 0.13, 4.08)
    box(0x292329, -0.22, 1.54, 0, 1.85, 2.4, 3.75)
    for (const side of [-1, 1]) {
      box(stone, -0.1, 1.54, side * 1.83, 2.13, 2.4, 0.24)
      box(pale, 0.98, 1.54, side * 1.83, 0.34, 2.4, 0.34)
      for (const y of [0.51, 2.59]) box(stone, 0.98, y, side * 1.83, 0.49, 0.26, 0.49)
      k.box(slate, [x, h + 3.35, z + side * 1.05], [2.58, 0.18, 2.35], [side * 0.39, 0, 0])
    }
    for (const y of [1.11, 1.91, 2.71]) box(stone, 0.86, y, 0, 0.35, 0.1, 3.42)
    box(pale, 0.88, 1.54, 0, 0.34, 2.4, 0.14)
    box(pale, 0, 2.84, 0, 2.5, 0.24, 4.23)
    for (const a of [-1.16, 1.16])
      k.tri(pale, [x + a, h + 2.94, z - 2.1], [x + a, h + 2.94, z + 2.1], [x + a, h + 3.8, z])
    box(pale, 0, 4.04, 0, 0.18, 1.08, 0.18)
    box(pale, 0, 4.25, 0, 0.18, 0.16, 0.72)
    for (let j = 0; j < caskets; j++) {
      const y = 0.68 + Math.floor(j / 2) * 0.8,
        b = j % 2 ? 0.88 : -0.88
      box(0x733722, 0.88, y, b, 0.37, 0.44, 1.32)
      box(0xb86833, 0.88, y + 0.24, b, 0.41, 0.12, 1.41)
      box(0xf6c350, 1.08, y, b, 0.045, 0.16, 0.32)
      for (const s of [-1, 1]) box(0xe2a647, 1.08, y, b + s * 0.47, 0.04, 0.055, 0.22)
    }
  }
}
