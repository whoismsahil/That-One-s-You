import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crc32, zip } from '../src/zip.ts'

test('crc32 matches the published check value', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926)
})

test('zip holds each file and its directory', () => {
  const files = [
    { name: 'front.png', data: new Uint8Array([1, 2, 3]) },
    { name: 'प्रिया-back.png', data: new Uint8Array([4, 5]) },
  ]
  const out = new Uint8Array(Buffer.concat(zip(files)))
  const view = new DataView(out.buffer, out.byteOffset)
  assert.equal(view.getUint32(0, true), 0x04034b50)
  assert.equal(view.getUint32(out.length - 22, true), 0x06054b50)
  assert.equal(view.getUint16(out.length - 12, true), 2)
})
