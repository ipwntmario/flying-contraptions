import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nextName } from './build-names.js'

test('renaming a flown design starts its new series at Mk 2', () => {
  const db = { count: 17, builds: [{ name: 'The Viper' }], log: [{ name: 'Prototype Mk 17' }] }
  assert.equal(nextName(db, 'The Viper', true), 'The Viper Mk 2')
  assert.equal(nextName(db, 'Prototype Mk 17', true), 'Prototype Mk 18')
  assert.equal(nextName(db, 'The Kestrel', true), 'The Kestrel Mk 2')
})

test('editing an older build respects later archived and flown revisions of the same name', () => {
  const db = {
    builds: [{ name: 'The Viper Mk 4', archived: true }, { name: 'The Viper II Mk 39' }],
    log: [{ name: 'the viper Mk 7' }, {}],
  }
  assert.equal(nextName(db, 'The Viper Mk 2', true), 'The Viper Mk 8')
  assert.equal(nextName(db, 'The Viper II', true), 'The Viper II Mk 40')
  assert.equal(nextName(db, 'The Viper Mk 4', true), 'The Viper Mk 8')
})

test('default build numbers are independent and digits in custom names are preserved', () => {
  const db = { builds: [{ name: 'Prototype 4' }, { name: 'Daredevil 1' }], log: [] }
  assert.equal(nextName(db, 'Prototype'), 'Prototype 5')
  assert.equal(nextName(db, 'Daredevil'), 'Daredevil 2')
  assert.equal(nextName(db, 'Model 1903', true), 'Model 1903 Mk 2')
})

test('long names leave space for unique marks within the workshop limit', () => {
  const db = { builds: [], log: [] }
  const base = 'X'.repeat(38)
  const first = nextName(db, base, true)
  assert.equal(first.length, 38)
  db.builds.push({ name: first })
  assert.equal(nextName(db, base, true), 'X'.repeat(33) + ' Mk 3')
})
