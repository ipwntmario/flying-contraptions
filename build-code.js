import { catalog } from './physics.js'
import { mountsOnPilot } from './pilot.js'

export const shareURL = 'https://ipwntmario.github.io/flying-contraptions/#build='
const prefix = 'FC1-'
const maxBytes = 65536
export const codeLimit = 90000

// Only the design crosses between hangars. Keep part order and full numeric precision.
function unpack(data) {
  if (!Array.isArray(data) || data.length !== 2) throw Error()
  const [name, rows] = data
  if (typeof name !== 'string' || !name.trim() || name.length > 64 || /[\x00-\x1f]/.test(name))
    throw Error()
  if (!Array.isArray(rows) || !rows.length || rows.length > 256) throw Error()
  const solo = rows[0]?.[0] === 'pilot'
  const parts = rows.map((row, i) => {
    const mounted = solo && i > 0
    if (!Array.isArray(row) || row.length !== (mounted ? 8 : 7)) throw Error()
    const id = row[0]
    if (typeof id !== 'string' || !Object.hasOwn(catalog, id) || (i && id === 'pilot')) throw Error()
    const p = row.slice(1, 4),
      r = row.slice(4, 7)
    if (
      !p.every((n) => Number.isFinite(n) && Math.abs(n) <= 256) ||
      !r.every((n) => Number.isFinite(n) && Math.abs(n) <= 360)
    )
      throw Error()
    if (id === 'pilot' && [...p, ...r].some(Boolean)) throw Error()
    if (!mounted) return { id, p, r }
    const mount = row[7]
    if (typeof mount !== 'string' || !Object.hasOwn(mountsOnPilot, mount)) throw Error()
    return { id, p, r, mount }
  })
  return { name, parts }
}

export async function encodeBuild({ name, parts }) {
  const data = [
    name,
    parts.map(({ id, p, r, mount }) => (mount ? [id, ...p, ...r, mount] : [id, ...p, ...r])),
  ]
  unpack(data)
  const raw = new TextEncoder().encode(JSON.stringify(data))
  if (raw.length > maxBytes) throw Error()
  const compressed = new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))
  const bytes = new Uint8Array(await new Response(compressed).arrayBuffer())
  return (
    prefix +
    btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '')
  )
}

export async function decodeBuild(input) {
  if (input.length > codeLimit) throw Error()
  const text = input.replace(/\s/g, '')
  const code = text.startsWith(shareURL) ? text.slice(shareURL.length) : text
  if (!/^FC1-[\w-]+$/.test(code)) throw Error()
  const binary = atob(code.slice(prefix.length).replaceAll('-', '+').replaceAll('_', '/'))
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
  const output = new Uint8Array(maxBytes)
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (size + value.length > maxBytes) {
      await reader.cancel()
      throw Error()
    }
    output.set(value, size)
    size += value.length
  }
  return unpack(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(output.subarray(0, size))))
}
