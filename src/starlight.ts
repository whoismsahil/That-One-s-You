/** One way of drawing a figure star, shared by the page and the exports. */

const alpha = (hex: string, a: number) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, stops: [number, string][]) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
  for (const [at, color] of stops) gradient.addColorStop(at, color)
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()
}

/** How far the light of a star of radius r reaches. */
export const REACH = 6

export function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'

  // A faint, wide bloom.
  glow(ctx, x, y, r * REACH, [
    [0, alpha(color, 0.22)],
    [0.18, alpha(color, 0.09)],
    [0.45, alpha(color, 0.025)],
    [1, alpha(color, 0)],
  ])
  // A close corona that carries the star's colour.
  glow(ctx, x, y, r * 2.6, [
    [0, alpha(color, 0.95)],
    [0.3, alpha(color, 0.45)],
    [0.62, alpha(color, 0.1)],
    [1, alpha(color, 0)],
  ])
  // A small, crisp white heart.
  glow(ctx, x, y, r * 0.9, [
    [0, '#ffffff'],
    [0.55, '#ffffff'],
    [1, alpha(color, 0)],
  ])
  ctx.restore()
}

const sprites = new Map<string, string>()

/** The same star as an image, for use inside the page's SVG. */
export function starSprite(r: number, color: string): string {
  const key = `${r}|${color}`
  let url = sprites.get(key)
  if (!url) {
    const scale = 4
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = Math.ceil(r * REACH * 2 * scale)
    const ctx = canvas.getContext('2d')!
    ctx.scale(scale, scale)
    drawStar(ctx, r * REACH, r * REACH, r, color)
    url = canvas.toDataURL()
    sprites.set(key, url)
  }
  return url
}
