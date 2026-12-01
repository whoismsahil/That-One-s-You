import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hexToHsv, hsvToHex, normaliseHex } from '../src/color.ts'

test('hex survives a round trip', () => {
  for (const hex of ['#000000', '#ffffff', '#ff0000', '#7a8fd6', '#f1e6cc', '#151827', '#d9c7f2'])
    assert.equal(hsvToHex(hexToHsv(hex)), hex)
})

test('normalises typed codes', () => {
  assert.equal(normaliseHex('ABC'), '#aabbcc')
  assert.equal(normaliseHex(' #7A8FD6 '), '#7a8fd6')
  assert.equal(normaliseHex('#12345'), null)
  assert.equal(normaliseHex('blue'), null)
})
