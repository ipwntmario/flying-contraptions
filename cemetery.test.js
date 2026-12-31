import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cemetery, clearForTree } from './cemetery.js'
const history = (n) => Array.from({ length: n }, (_, i) => ({ pilot: 'Alfred ' + (n - i) }))
test('first hundred are individual graves and only nearby trees are cleared', () => {
  const first = cemetery(history(100))
  assert.equal(first.length, 100)
  assert.ok(first.every((p) => p.caskets === 0))
  assert.deepEqual(first.slice(0, 9), cemetery(history(9)))
  const tree = { ...first.at(-1), h: 3 }
  assert.equal(clearForTree(first.slice(0, 9), tree), true)
  assert.equal(clearForTree(first, tree), false)
})
test('mausoleums fill six places before another plot opens and persist across reloads', () => {
  const plots = cemetery(history(250))
  const index = plots.findIndex((p) => p.caskets)
  assert.ok(index >= 100)
  for (let count = 1; count <= 6; count++) {
    const current = cemetery(history(index + count))
    assert.equal(current.length, index + 1)
    assert.equal(current.at(-1).caskets, count)
    assert.deepEqual(current.slice(0, index), plots.slice(0, index))
  }
  assert.equal(cemetery(history(index + 7)).length, index + 2)
  assert.deepEqual(cemetery(structuredClone(history(250))), plots)
})
test('one thousand losses occupy distinct plots safely inside the summit', () => {
  const plots = cemetery(history(1000))
  assert.equal(
    plots.reduce((n, p) => n + (p.caskets || 1), 0),
    1000,
  )
  const used = new Set()
  for (const { x, z, caskets } of plots) {
    assert.ok(Math.hypot(Math.abs(x + 51) + 1.3, Math.abs(z) + (caskets ? 2.2 : 0.7)) < 42.3)
    assert.ok(x + 1.3 < -14.2)
    for (const col of caskets ? [z - 1.5, z, z + 1.5] : [z]) {
      assert.ok(!used.has(x + ',' + col))
      used.add(x + ',' + col)
    }
  }
})
