import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deflateSync } from 'node:zlib'
import { presets, mounts, part } from './physics.js'
import { encodeBuild, decodeBuild, shareURL } from './build-code.js'
import { mountsOnPilot } from './pilot.js'

test('a pasted code and a scanned link both restore every premade without copying save metadata', async () => {
  for (const { name, parts } of presets) {
    const code = await encodeBuild({ name, parts, id: 'p0', fav: true, archived: true, imported: true })
    assert.match(code, /^FC1-[\w-]+$/)
    assert.deepEqual(await decodeBuild(shareURL + code), { name, parts })
    assert.deepEqual(await decodeBuild(code.replace(/.{20}/g, '$&\n')), { name, parts })
    await assert.rejects(decodeBuild(code.slice(0, -6)))
  }
})
test('names, mount order and transforms survive a solo round trip', async () => {
  const design = {
    name: 'Éole & 風 🛩',
    parts: [
      mounts.pilot,
      ...Object.keys(mountsOnPilot).map((mount, i) => ({
        ...part('remote', 1 / 3, i, -0.005, 7.5, -8, 32),
        mount,
      })),
    ],
  }
  assert.deepEqual(await decodeBuild(await encodeBuild(design)), design)
})
test('invalid, unsupported or oversized designs cannot enter the hangar', async () => {
  const pilot = ['pilot', 0, 0, 0, 0, 0, 0]
  const wing = ['wing', 0, 0, 0, 0, 0, 0]
  for (const parts of [
    [],
    [pilot, pilot],
    [wing, pilot],
    [pilot, wing],
    [pilot, [...wing, 'rudder']],
    [['toString', 0, 0, 0, 0, 0, 0]],
    [[...wing, 'head']],
    [['wing', null, 0, 0, 0, 0, 0]],
    [['wing', 1e100, 0, 0, 0, 0, 0]],
    Array(257).fill(wing),
    Array(5000).fill(wing),
  ]) {
    const raw = JSON.stringify(['Test', parts])
    await assert.rejects(decodeBuild('FC1-' + deflateSync(raw).toString('base64url')))
  }
  await assert.rejects(decodeBuild('FC2-AABB'))
})
