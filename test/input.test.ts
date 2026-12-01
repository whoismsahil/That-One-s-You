import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanName } from '../src/input.ts'

test('shared-link names are cleaned without breaking characters', () => {
  assert.equal(cleanName('a'.repeat(39) + '\u{1F600}', 40), 'a'.repeat(39))
  assert.equal(cleanName('Sa\u0000hil\n', 40), 'Sahil')
  assert.equal(cleanName('x\ud800y', 40), 'xy')
  assert.doesNotThrow(() => encodeURIComponent(cleanName('\u{1F600}'.repeat(30), 41)))
})
