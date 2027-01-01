// Metres relative to release. The workshop and the aircraft use the same ridge.
export const HILL = 30
export const HEADWIND = 11
export const LAUNCH_X = 6
export const SEA_LEVEL = -0.65
const { sin, cos, abs, max, min } = Math
function smooth(value) {
  const t = min(1, max(0, value))
  return t * t * (3 - 2 * t)
}
export function shore(x) {
  return 208 + 9 * sin(x / 63) + 4 * sin(x / 22)
}

// A broad windward face (1 in 6), a rounded crest and a steeper slip face.
// The two strings of smaller dunes leave an open sand flat down the middle.
export function duneHeight(x, z) {
  const side = abs(z)
  if (side > 178) return max(-1.2, min(0, (shore(x) - side) / 9))
  let hill = 0
  if (x > -105 && x < 186 && side < 105) {
    const run = max(0, x + LAUNCH_X)
    const profile = run < 168 ? HILL - run / 6 : (192 - run) ** 2 / 288
    hill = profile * smooth((x + 105) / 78) * (1 - smooth((side - 12) / (79 + 10 * sin(x / 34))))
  }
  if (side < 36) return hill
  const u = x + 13 * sin(z / 18)
  const crest = side - 104 - 16 * sin(x / 45) - 7 * cos(x / 21 + z / 85)
  const ridge = max(0, 1 - abs(crest) / (crest < 0 ? 56 : 31))
  const rolling = 11 + 6 * sin(u / 27) + 3 * cos(u / 12) + 1.7 * sin(u / 8 + z / 9)
  const outer = max(0, 1 - abs(side - 151 - 9 * cos(u / 29)) / 18)
  const dunes =
    (ridge ** 1.4 * rolling + outer ** 1.3 * (4 + 2 * sin(u / 18))) * smooth((side - 36) / 38)
  return Math.hypot(hill, dunes)
}
export function sandHeight(x, z) {
  return max(SEA_LEVEL, duneHeight(x, z))
}
export function sandNormal(x, z, out) {
  return out
    .set(
      sandHeight(x - 0.5, z) - sandHeight(x + 0.5, z),
      1,
      sandHeight(x, z - 0.5) - sandHeight(x, z + 0.5),
    )
    .normalize()
}
