/** Conversions between hex and hue / saturation / value. */
export interface HSV {
  h: number // 0..360
  s: number // 0..1
  v: number // 0..1
}

export function hsvToHex({ h, s, v }: HSV): string {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6
    const value = v - v * s * Math.max(0, Math.min(k, 4 - k, 1))
    return Math.round(value * 255).toString(16).padStart(2, '0')
  }
  return `#${channel(5)}${channel(3)}${channel(1)}`
}

/** Accepts "#abc", "abc", "#aabbcc" or "aabbcc"; anything else gives null. */
export function normaliseHex(text: string): string | null {
  const digits = text.trim().replace(/^#/, '').toLowerCase()
  if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/.test(digits)) return null
  return `#${digits.length === 3 ? digits.replace(/./g, '$&$&') : digits}`
}

export function hexToHsv(hex: string): HSV {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const range = max - Math.min(r, g, b)
  const sector = !range ? 0 : max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4
  return { h: sector * 60, s: max ? range / max : 0, v: max }
}
