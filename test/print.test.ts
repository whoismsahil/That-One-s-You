import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inches, printSize, tagDpi } from '../src/print.ts'
import { crc32 } from '../src/zip.ts'

test('pixel sizes are shown as lengths at 300 dpi', () => {
  assert.equal(inches(1200), '4 in')
  assert.equal(inches(1180), '3.93 in')
  assert.equal(printSize(1800, 1200), '6 × 4 in (15.2 × 10.2 cm)')
})

test('a PNG is tagged with 300 dpi straight after its header', () => {
  const png = Uint8Array.from({ length: 45 }, (_, i) => i)
  const out = tagDpi(png)
  const view = new DataView(out.buffer)
  assert.equal(out.length, png.length + 21)
  assert.deepEqual(out.subarray(0, 33), png.subarray(0, 33))
  assert.equal(new TextDecoder().decode(out.subarray(37, 41)), 'pHYs')
  assert.equal(view.getUint32(41), 11811)
  assert.equal(view.getUint32(45), 11811)
  assert.equal(out[49], 1)
  assert.equal(view.getUint32(50), crc32(out.subarray(37, 50)))
  assert.deepEqual(out.subarray(54), png.subarray(33))
})
