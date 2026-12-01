/** Real-world sizes: exports are made for printing at 300 dots per inch. */
import { crc32 } from './zip.ts'

export const DPI = 300

export const inches = (px: number) => `${Number((px / DPI).toFixed(2))} in`

const centimetres = (px: number) => Number(((px / DPI) * 2.54).toFixed(1))

export const printSize = (width: number, height: number) =>
  `${Number((width / DPI).toFixed(2))} × ${inches(height)} (${centimetres(width)} × ${centimetres(height)} cm)`

/**
 * Records 300 dpi inside a PNG, so a printer or photo app opens it at the size
 * promised on screen. A canvas export carries no size of its own.
 */
export function tagDpi(png: Uint8Array): Uint8Array<ArrayBuffer> {
  // The signature (8 bytes) and the header chunk (25 bytes) always come first.
  const HEADER = 33
  const chunk = new Uint8Array(21)
  const view = new DataView(chunk.buffer)
  const perMetre = Math.round(DPI / 0.0254)
  view.setUint32(0, 9)
  chunk.set([0x70, 0x48, 0x59, 0x73], 4) // "pHYs"
  view.setUint32(8, perMetre)
  view.setUint32(12, perMetre)
  chunk[16] = 1 // the unit is the metre
  view.setUint32(17, crc32(chunk.subarray(4, 17)))
  const out = new Uint8Array(png.length + chunk.length)
  out.set(png.subarray(0, HEADER))
  out.set(chunk, HEADER)
  out.set(png.subarray(HEADER), HEADER + chunk.length)
  return out
}
