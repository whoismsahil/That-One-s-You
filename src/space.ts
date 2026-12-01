/**
 * Paints the skies. The default is modelled on long-exposure photographs of the Milky Way:
 * a nearly black ground, one muted band cut by dust lanes, and very many tiny stars.
 * Used by both the page and the exports.
 */
import { seeded, type Random } from './random.ts'

type RGB = [number, number, number]

export type Scene = 'milkyway' | 'dream' | 'aurora' | 'mountains' | 'atlas'

export interface SpacePalette {
  scene: Scene
  base: [string, string]
  /** Colour of the band's outer light and of its brighter heart. */
  band: RGB
  core: RGB
  star: string
  /** Cloud skies: gradient from top to bottom, cloud colours from high to low, and how stretched they are. */
  sky?: [number, string][]
  clouds?: RGB[]
  stretch?: [number, number]
  /** Paper themes use a plain ground with ink stars and no glow. */
  paper?: boolean
}

export const DEEP_SPACE: SpacePalette = {
  scene: 'milkyway',
  base: ['#080a10', '#030407'],
  band: [92, 98, 118],
  core: [168, 142, 112],
  star: '#ffffff',
}

const STAR_TINTS = ['#ffffff', '#ffffff', '#e6ecff', '#cbd8ff', '#fff1dc', '#ffdcb8']

/** Smooth value noise summed over several octaves, in 0..1. */
function noise(rng: Random) {
  const size = 256
  const grid = Float32Array.from({ length: size * size }, () => rng())
  const at = (x: number, y: number) => grid[((y & 255) << 8) | (x & 255)]
  const smooth = (x: number, y: number) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const fx = x - xi
    const fy = y - yi
    const u = fx * fx * (3 - 2 * fx)
    const v = fy * fy * (3 - 2 * fy)
    const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * u
    const bottom = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * u
    return top + (bottom - top) * v
  }
  return (x: number, y: number) => {
    let total = 0
    let amplitude = 0.5
    for (let octave = 0; octave < 6; octave++) {
      total += smooth(x, y) * amplitude
      x = x * 2.07 + 17
      y = y * 2.07 + 31
      amplitude *= 0.52
    }
    return total
  }
}

const SLOPE = 0.45
const clamp = (v: number) => Math.max(0, Math.min(1, v))

/** The band's glow and dust, computed small and scaled up smoothly. */
function milkyWay(width: number, height: number, palette: SpacePalette, seed: string): HTMLCanvasElement {
  const scale = Math.min(1, 640 / Math.max(width, height))
  const w = Math.max(1, Math.round(width * scale))
  const h = Math.max(1, Math.round(height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const context = canvas.getContext('2d')!
  const image = context.createImageData(w, h)
  const rng = seeded(`milkyway:${seed}`)
  const cloud = noise(rng)
  const dust = noise(rng)
  const unit = Math.max(w, h)
  const tilt = Math.hypot(1, SLOPE)

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Coordinates along and across the band.
      const dx = (x - w / 2) / unit
      const dy = (y - h / 2) / unit
      const along = (dx - dy * SLOPE) / tilt
      const across = (dy + dx * SLOPE) / tilt + (cloud(along * 3 + 5, 2) - 0.5) * 0.09

      const halo = Math.exp(-((across / 0.17) ** 2))
      const heart = Math.exp(-((across / 0.065) ** 2) - ((along - 0.12) / 0.34) ** 2)
      const texture = clamp((cloud(along * 9, across * 14) - 0.28) * 2.1)
      const lane = Math.exp(-(((across - 0.008) / 0.045) ** 2))
      const rift = clamp((dust(along * 13 + 40, across * 30 + 40) - 0.45) * 4.5)
      const shade = 1 - lane * rift * 0.85

      const outer = halo * (0.18 + texture * 0.5) * shade * 0.62
      const inner = heart * (0.15 + texture * 0.95) * shade * 0.72
      const grain = (rng() - 0.5) * 3

      const p = (y * w + x) * 4
      for (let c = 0; c < 3; c++) image.data[p + c] = palette.band[c] * outer + palette.core[c] * inner + grain
      image.data[p + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
  return canvas
}

type Ctx = CanvasRenderingContext2D

/** Computes a soft layer pixel by pixel at a small size, then scales it up. */
function field(width: number, height: number, shade: (x: number, y: number, w: number, h: number) => [number, number, number, number]) {
  const scale = Math.min(1, 640 / Math.max(width, height))
  const w = Math.max(1, Math.round(width * scale))
  const h = Math.max(1, Math.round(height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const context = canvas.getContext('2d')!
  const image = context.createImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) image.data.set(shade(x, y, w, h), (y * w + x) * 4)
  context.putImageData(image, 0, 0)
  return canvas
}

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const rgba = (c: RGB, a: number) => `rgba(${c.map(Math.round).join(',')},${a})`

function vertical(ctx: Ctx, width: number, height: number, stops: [number, string][]) {
  const sky = ctx.createLinearGradient(0, 0, 0, height)
  for (const [at, color] of stops) sky.addColorStop(at, color)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
}

function halo(ctx: Ctx, x: number, y: number, radius: number, color: RGB, alpha: number) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius)
  light.addColorStop(0, rgba(color, alpha))
  light.addColorStop(0.35, rgba(color, alpha * 0.35))
  light.addColorStop(1, rgba(color, 0))
  ctx.fillStyle = light
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

/** A hill or mountain silhouette whose crest sits around `top` (a fraction of the height). */
function ridge(ctx: Ctx, width: number, height: number, rng: Random, top: number, rise: number, detail: number, color: string) {
  const shape = noise(rng)
  const offset = rng() * 50
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, height)
  for (let i = 0; i <= 200; i++) {
    const t = i / 200
    ctx.lineTo(t * width, height * (top + (shape(t * detail + offset, offset) - 0.5) * rise))
  }
  ctx.lineTo(width, height)
  ctx.fill()
}

function pines(ctx: Ctx, width: number, height: number, rng: Random, base: number, color: string) {
  const unit = Math.min(width, height)
  ctx.fillStyle = color
  for (let x = 0; x < width; x += unit * (0.008 + rng() * 0.016)) {
    const edge = Math.abs(x / width - 0.5) * 2
    const tall = unit * (0.012 + rng() * 0.03 + edge ** 3 * 0.09)
    const foot = height * base
    for (let tier = 0; tier < 4; tier++) {
      const y = foot - tall * (tier / 5)
      const half = tall * 0.2 * (1 - tier / 5)
      ctx.beginPath()
      ctx.moveTo(x - half, y)
      ctx.lineTo(x, y - tall * 0.42)
      ctx.lineTo(x + half, y)
      ctx.fill()
    }
  }
  ctx.fillRect(0, height * base - 1, width, height * (1 - base) + 1)
}

/** Soft painted clouds, like a watercolour sky. */
function dream(ctx: Ctx, width: number, height: number, rng: Random, palette: SpacePalette) {
  const warp = noise(rng)
  const gas = noise(rng)
  const tones = palette.clouds!
  const [across, down] = palette.stretch ?? [2.3, 2.9]
  const layer = field(width, height, (x, y, w, h) => {
    const unit = Math.min(w, h)
    const nx = x / unit
    const ny = y / unit
    const bend = warp(nx * 1.7, ny * 1.7) * 2
    const body = gas(nx * across + bend, ny * down + bend)
    // Clouds gather low and thin out overhead.
    const lift = clamp((y / h - 0.12) * 1.35)
    const density = clamp((body - 0.36) * 2.8) * lift
    const t = clamp((y / h - 0.35) * 1.5 + (body - 0.5) * 1.6) * (tones.length - 1)
    const i = Math.min(tones.length - 2, Math.floor(t))
    const [r, g, b] = mix(tones[i], tones[i + 1], t - i)
    return [r, g, b, density * 235]
  })
  ctx.drawImage(layer, 0, 0, width, height)
  halo(ctx, width * 0.22, height * 0.78, width * 0.5, tones[tones.length - 2], 0.28)
}

/** Flowing ribbons of northern light over a pine shore and its reflection. */
function aurora(ctx: Ctx, width: number, height: number, rng: Random) {
  const wave = noise(rng)
  const layer = field(width, height, (x, y, w, h) => {
    const nx = x / w
    const ny = y / h
    let r = 0
    let g = 0
    let b = 0
    for (const [base, swing, strength, phase] of [[0.56, 0.2, 1, 1.2], [0.42, 0.26, 0.6, 4.1]]) {
      const hem = base + Math.sin(nx * 5.2 + phase) * swing * 0.4 + (wave(nx * 2.5 + phase, phase) - 0.5) * swing
      const above = hem - ny
      const fall = above >= 0 ? Math.exp(-above / 0.2) : Math.exp(above / 0.025)
      const rays = 0.55 + wave(nx * 26 + phase * 3, ny * 0.8) * 0.9
      const [cr, cg, cb] = mix([70, 245, 170], [150, 90, 230], clamp(above / 0.3))
      const k = fall * rays * strength * clamp(wave(nx * 1.8 + phase * 7, 9) * 2.4 - 0.45)
      r += cr * k
      g += cg * k
      b += cb * k
    }
    return [r, g, b, Math.min(255, Math.max(r, g, b))]
  })
  ctx.globalCompositeOperation = 'screen'
  ctx.drawImage(layer, 0, 0, width, height)
  ctx.globalCompositeOperation = 'source-over'

  const shore = 0.82
  ridge(ctx, width, height, rng, shore - 0.07, 0.09, 4, '#0a2230')
  pines(ctx, width, height, rng, shore, '#03111a')
  // The lights again, faint and upside down in the water.
  const water = height * (shore + 0.015)
  ctx.fillStyle = '#041320'
  ctx.fillRect(0, water, width, height - water)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, water, width, height - water)
  ctx.clip()
  ctx.translate(0, water * 2)
  ctx.scale(1, -1)
  ctx.globalAlpha = 0.35
  ctx.globalCompositeOperation = 'screen'
  ctx.drawImage(layer, 0, height * 0.2, width, height)
  ctx.restore()
}

/** Misty blue mountain ranges, one behind another. */
function mountains(ctx: Ctx, width: number, height: number, rng: Random) {
  halo(ctx, width * 0.5, height * 0.66, width * 0.6, [150, 190, 235], 0.3)
  const ranges: [number, number, number, string][] = [
    [0.64, 0.3, 3.5, '#4a6591'],
    [0.73, 0.24, 4, '#324b74'],
    [0.82, 0.2, 4.5, '#1e3254'],
    [0.91, 0.15, 5, '#0e1b33'],
  ]
  for (const [top, rise, detail, color] of ranges) {
    ridge(ctx, width, height, rng, top, rise, detail, color)
    // Mist pooling at the foot of each range.
    const mist = ctx.createLinearGradient(0, height * top, 0, height * (top + 0.11))
    mist.addColorStop(0, 'rgba(150,180,220,0)')
    mist.addColorStop(1, 'rgba(150,180,220,0.17)')
    ctx.fillStyle = mist
    ctx.fillRect(0, height * top, width, height * 0.11)
  }
}

const SCENES = { dream, aurora, mountains }

/** Gradient skies drawn behind the stars. */
const SKIES: Partial<Record<Scene, [number, string][]>> = {
  aurora: [[0, '#040b1e'], [0.55, '#0a2038'], [1, '#0d3040']],
  mountains: [[0, '#060b1f'], [0.4, '#14264a'], [0.68, '#4a6c9c'], [1, '#4a6c9c']],
}

/** The ruled grid of a printed star atlas. */
function atlasGrid(ctx: Ctx, width: number, height: number, ink: string) {
  const unit = Math.min(width, height)
  ctx.strokeStyle = ink
  ctx.globalAlpha = 0.16
  ctx.lineWidth = Math.max(0.5, unit / 800)
  for (let i = 1; i < 9; i++) {
    ctx.beginPath()
    ctx.arc(width / 2, -height * 0.9, height * 0.9 + (height * i) / 8, 0, Math.PI)
    ctx.stroke()
  }
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath()
    ctx.moveTo(width / 2, -height * 0.9)
    ctx.lineTo(width / 2 + i * width * 0.17, height * 1.1)
    ctx.stroke()
  }
}

export function paintSpace(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: SpacePalette = DEEP_SPACE,
  seed = 'home',
) {
  const rng = seeded(`space:${seed}`)
  const unit = Math.max(0.8, Math.min(width, height) / 900)
  context.save()

  const ground = context.createRadialGradient(width / 2, height * 0.4, 0, width / 2, height / 2, Math.max(width, height) * 0.75)
  ground.addColorStop(0, palette.base[0])
  ground.addColorStop(1, palette.base[1])
  context.fillStyle = ground
  context.fillRect(0, 0, width, height)

  context.imageSmoothingQuality = 'high'
  const sceneRng = seeded(`${palette.scene}:${seed}:${palette.clouds ?? ''}`)
  const sky = palette.sky ?? SKIES[palette.scene]
  if (sky) vertical(context, width, height, sky)
  if (palette.scene === 'milkyway') {
    context.globalCompositeOperation = 'lighter'
    context.drawImage(milkyWay(width, height, palette, seed), 0, 0, width, height)
  }
  if (palette.scene === 'atlas') atlasGrid(context, width, height, palette.star)

  context.globalCompositeOperation = 'source-over'
  const span = Math.max(width, height)
  const count = Math.round((width * height) / (unit * unit) / (palette.paper ? 3000 : palette.scene === 'milkyway' ? 130 : 520))
  for (let i = 0; i < count; i++) {
    const inBand = palette.scene === 'milkyway' && rng() < 0.45
    let x = rng() * width
    let y = rng() * height * (palette.scene in SCENES ? 0.68 : 1)
    if (inBand) y = height / 2 - (x - width / 2) * SLOPE + (rng() + rng() + rng() - 1.5) * span * 0.11
    // Most stars are barely there; very few are bright.
    const size = rng() ** 14
    x = Math.round(x * 2) / 2
    context.globalAlpha = Math.min(1, 0.07 + rng() ** 2 * 0.38 + size * 0.7)
    context.fillStyle = palette.paper ? palette.star : STAR_TINTS[Math.floor(rng() * STAR_TINTS.length)]
    const diameter = (0.6 + rng() * 0.5 + size * 1.7) * unit
    if (diameter < 1.6) context.fillRect(x, y, diameter, diameter)
    else {
      context.beginPath()
      context.arc(x, y, diameter / 2, 0, Math.PI * 2)
      context.fill()
    }
  }
  // Landscapes, moons and clouds sit in front of the stars.
  if (palette.scene in SCENES) {
    context.globalAlpha = 1
    context.globalCompositeOperation = 'source-over'
    SCENES[palette.scene as keyof typeof SCENES](context, width, height, sceneRng, palette)
  }
  context.restore()
}
