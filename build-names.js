// Read names from the hangar (including archives) and historical flights so
// old saves work without a counter migration. Only a trailing Mk is a revision.
const mark = / Mk (\d+)$/i

export function nextName({ builds, log }, name, revision = false) {
  const base = revision ? name.replace(mark, '') : name
  const separator = revision ? ' Mk ' : ' '
  const prefix = (base + separator).toLowerCase()
  let number = revision ? 1n : 0n
  const used = new Set()
  for (const entry of [...builds, ...log]) {
    if (!entry.name) continue
    const label = entry.name.toLowerCase()
    used.add(label)
    if (!label.startsWith(prefix)) continue
    const digits = label.slice(prefix.length)
    if (/^\d{1,30}$/.test(digits) && BigInt(digits) > number) number = BigInt(digits)
  }
  let candidate
  do {
    const suffix = separator + ++number
    // Leave room for the suffix in the workshop's 38-character name field.
    const stem = base
      .slice(0, 38 - suffix.length)
      .replace(/[\uD800-\uDBFF]$/, '')
      .trimEnd()
    candidate = stem + suffix
  } while (used.has(candidate.toLowerCase()))
  return candidate
}
