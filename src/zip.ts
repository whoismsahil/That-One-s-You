/**
 * A minimal ZIP writer, so a postcard's two sides arrive as one download.
 * Files are stored without compression: PNGs are already compressed.
 */

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i++) crc = TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

/** Little-endian fields: each is [value, bytes]. */
function record(...fields: [number, 2 | 4][]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(fields.reduce((total, [, size]) => total + size, 0))
  const view = new DataView(out.buffer)
  let at = 0
  for (const [value, size] of fields) {
    if (size === 2) view.setUint16(at, value, true)
    else view.setUint32(at, value, true)
    at += size
  }
  return out
}

export function zip(files: { name: string; data: Uint8Array<ArrayBuffer> }[], now = new Date()): Uint8Array<ArrayBuffer>[] {
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()
  const UTF8 = 0x0800
  const parts: Uint8Array<ArrayBuffer>[] = []
  const directory: Uint8Array<ArrayBuffer>[] = []
  let offset = 0

  for (const file of files) {
    const name = new TextEncoder().encode(file.name)
    const crc = crc32(file.data)
    const size = file.data.length
    const local = record([0x04034b50, 4], [20, 2], [UTF8, 2], [0, 2], [time, 2], [date, 2], [crc, 4], [size, 4], [size, 4], [name.length, 2], [0, 2])
    parts.push(local, name, file.data)
    directory.push(
      record([0x02014b50, 4], [20, 2], [20, 2], [UTF8, 2], [0, 2], [time, 2], [date, 2], [crc, 4], [size, 4], [size, 4],
        [name.length, 2], [0, 2], [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]),
      name,
    )
    offset += local.length + name.length + size
  }

  const length = directory.reduce((total, part) => total + part.length, 0)
  const end = record([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [length, 4], [offset, 4], [0, 2])
  return [...parts, ...directory, end]
}
