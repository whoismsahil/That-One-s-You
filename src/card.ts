/** Draws postcard and stamp keepsakes on a canvas. */
import { myth, type Myth } from './myth.ts'
import { paintPhoto, type Photo } from './photo.ts'
import { HEART_BOX, HEART_PATH } from './couple.ts'
import { DEEP_SPACE, paintSpace, type SpacePalette } from './space.ts'
import { drawStar } from './starlight.ts'
import { constellation, type Constellation } from './sky.ts'

export type Format = 'postcard' | 'stamp'

export interface Theme extends SpacePalette {
  label: string
  text: string
  accent: string
  /** The card or stamp margin around the artwork. */
  mount: string
  mountInk: string
}

const dark = { star: '#ffffff', text: '#f4f2ee', accent: '#cfd6e8', mount: '#f4efe3', mountInk: '#232338' }

export const THEMES = {
  haze: {
    ...dark, label: 'Blue haze', scene: 'dream', base: ['#13306b', '#050d2b'], band: [0, 0, 0], core: [0, 0, 0],
    sky: [[0, '#050d2b'], [0.5, '#13306b'], [1, '#4a72b4']], clouds: [[66, 84, 196], [78, 138, 224], [150, 194, 246], [226, 238, 255]], stretch: [1.9, 2.6],
    mount: '#edf2fb', mountInk: '#12234a',
  },
  dream: {
    ...dark, label: 'Dream clouds', scene: 'dream', base: ['#3a2d6e', '#171540'], band: [0, 0, 0], core: [0, 0, 0],
    sky: [[0, '#171540'], [0.5, '#3a2d6e'], [1, '#7a4a86']], clouds: [[96, 104, 214], [190, 112, 200], [255, 160, 176], [255, 210, 176]], stretch: [2.3, 2.9],
    mount: '#f8eef4', mountInk: '#33244f',
  },
  rose: {
    ...dark, label: 'Rose dawn', scene: 'dream', base: ['#7a3f6b', '#2b1a45'], band: [0, 0, 0], core: [0, 0, 0],
    sky: [[0, '#2b1a45'], [0.5, '#7a3f6b'], [1, '#d9808a']], clouds: [[150, 92, 170], [232, 122, 152], [255, 168, 150], [255, 222, 190]], stretch: [1.6, 3.6],
    mount: '#fbf0ec', mountInk: '#4a2038',
  },
  golden: {
    ...dark, label: 'Golden hour', scene: 'dream', base: ['#4d3560', '#16183c'], band: [0, 0, 0], core: [0, 0, 0],
    sky: [[0, '#16183c'], [0.5, '#4d3560'], [1, '#b8683f']], clouds: [[110, 80, 150], [206, 104, 108], [255, 160, 86], [255, 214, 130]], stretch: [1.2, 4.4],
    mount: '#faf1e1', mountInk: '#40261a',
  },
  lagoon: {
    ...dark, label: 'Mint lagoon', scene: 'dream', base: ['#0f4a5e', '#071a33'], band: [0, 0, 0], core: [0, 0, 0],
    sky: [[0, '#071a33'], [0.5, '#0f4a5e'], [1, '#3a8f87']], clouds: [[60, 110, 180], [44, 170, 178], [120, 220, 190], [224, 246, 214]], stretch: [2.8, 2.4],
    mount: '#ecf6f1', mountInk: '#0f3638',
  },
  berry: {
    ...dark, label: 'Berry storm', scene: 'dream', base: ['#48164f', '#170a2c'], band: [0, 0, 0], core: [0, 0, 0],
    sky: [[0, '#170a2c'], [0.5, '#48164f'], [1, '#8f2a5e']], clouds: [[88, 58, 170], [166, 52, 150], [232, 72, 122], [255, 150, 140]], stretch: [3.4, 3.4],
    mount: '#f9ecf1', mountInk: '#3d1030',
  },
  space: { ...dark, ...DEEP_SPACE, label: 'Milky Way' },
  aurora: { ...dark, label: 'Northern lights', scene: 'aurora', base: ['#0a2038', '#040b1e'], band: [0, 0, 0], core: [0, 0, 0], mount: '#e9f2ec', mountInk: '#10302b' },
  mountains: { ...dark, label: 'Misty peaks', scene: 'mountains', base: ['#14264a', '#060b1f'], band: [0, 0, 0], core: [0, 0, 0], mount: '#edf0f4', mountInk: '#14264a' },
  paper: {
    label: 'Paper atlas',
    scene: 'atlas',
    base: ['#f3ead4', '#e6d9bb'], band: [0, 0, 0], core: [0, 0, 0],
    paper: true,
    star: '#27304a', text: '#232a42', accent: '#8a5a22', mount: '#fbf6ea', mountInk: '#27304a',
  },
} satisfies Record<string, Theme>

export type ThemeName = keyof typeof THEMES

export interface Design {
  format: Format
  name: string
  theme: ThemeName
  /** Postcard: 'full' bleeds the sky to the edges, 'framed' mounts it on card. */
  layout: 'full' | 'framed'
  story: boolean
  /** Postcard only: which side, and what is written on the back. */
  side: 'front' | 'back'
  to: string
  address: string
  from: string
  postmark: boolean
  /** Set while the card is being written on over the preview, so words are not drawn twice. */
  hideWriting?: boolean
  /** Stamp only: pixel size, tooth density (0 for a straight edge) and paper colour ('' follows the sky). */
  width: number
  height: number
  perforation: number
  paper: string
  /** Replaces the painted sky. */
  photo?: Photo
}

export const POSTCARD: [number, number] = [1800, 1200]

export const HAND = '"Shadows Into Light Two", cursive'

/** Where the handwritten address sits on the back, in card pixels. */
export const ADDRESS = { x: 1134, y: 650, gap: 110, width: 570, size: 58, lines: 4 }
/** The ruled lines: where each starts, how long it is, and how far below the writing it sits. */
export const RULE = { x: 1120, width: 590, drop: 18 }
export const MESSAGE = { x: 100, y: 130, width: 860, size: 38, lineHeight: 58, lines: 11 }
export const SIGNATURE = { x: 100, y: 980, width: 620 }

/** The ink colour for the writing side. */
export function writingInk(design: Design): string {
  return design.paper ? inkFor(design.paper) : THEMES[design.theme].mountInk
}

/** Dark or light lettering, whichever reads on the paper colour. */
function inkFor(paper: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(paper.slice(i, i + 2), 16))
  return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? '#1d1f2e' : '#f6f4ee'
}

const FONT = '"Manrope", system-ui, sans-serif'

export async function loadFonts() {
  await Promise.all([
    ...[300, 400, 700].map((weight) => document.fonts.load(`${weight} 40px ${FONT}`)),
    document.fonts.load(`400 40px ${HAND}`),
  ])
}

type Box = { x: number; y: number; w: number; h: number }

function figure(ctx: CanvasRenderingContext2D, sky: Constellation, box: Box, theme: Theme, heartSize: number, weight = 1) {
  const { stars, edges, heart } = sky
  if (!stars.length) return
  const xs = stars.map((s) => s.x)
  const ys = stars.map((s) => s.y)
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  // A single figure is centred on its own bounds. A pair is centred on the heart,
  // scaled by the farther side so that neither figure is cut off.
  const middle = heart ?? { x: (left + right) / 2, y: (top + bottom) / 2 }
  const halfWidth = Math.max(middle.x - left, right - middle.x) || 1
  const halfHeight = Math.max(middle.y - top, bottom - middle.y) || 1
  const scale = Math.min(box.w / (halfWidth * 2), box.h / (halfHeight * 2), box.w / 280)
  const point = (i: number) => ({
    x: box.x + box.w / 2 + (stars[i].x - middle.x) * scale,
    y: box.y + box.h / 2 + (stars[i].y - middle.y) * scale,
  })
  const unit = (box.w / 900) * weight
  const radius = (m: number) => Math.max(3.4, 11 - m * 1.7) * unit

  ctx.save()
  ctx.strokeStyle = theme.accent
  ctx.globalAlpha = theme.paper ? 0.65 : 0.4
  ctx.lineWidth = 1.6 * unit
  for (const { from, to } of edges) {
    const a = point(from)
    const b = point(to)
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    const gapA = radius(stars[from].magnitude) + 10 * unit
    const gapB = radius(stars[to].magnitude) + 10 * unit
    ctx.beginPath()
    ctx.moveTo(a.x + ((b.x - a.x) / length) * gapA, a.y + ((b.y - a.y) / length) * gapA)
    ctx.lineTo(b.x - ((b.x - a.x) / length) * gapB, b.y - ((b.y - a.y) / length) * gapB)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  if (heart) {
    const size = heartSize
    ctx.save()
    ctx.translate(box.x + box.w / 2 - size / 2, box.y + box.h / 2 - size / 2)
    ctx.scale(size / HEART_BOX, size / HEART_BOX)
    // White, except on the pale paper sky where it would vanish.
    ctx.fillStyle = theme.paper ? theme.star : '#ffffff'
    ctx.fill(new Path2D(HEART_PATH))
    ctx.restore()
  }

  stars.forEach((star, i) => {
    const { x, y } = point(i)
    const r = radius(star.magnitude)
    if (!theme.paper) return drawStar(ctx, x, y, r, star.color)
    // On paper, stars are plain ink.
    ctx.fillStyle = theme.star
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.restore()
}

/** Largest font size, up to `size`, at which the text fits the width. */
function fitText(ctx: CanvasRenderingContext2D, text: string, width: number, size: number, style: string): number {
  ctx.font = `${style} ${size}px ${FONT}`
  const measured = ctx.measureText(text).width
  const fitted = measured > width ? Math.floor((size * width) / measured) : size
  ctx.font = `${style} ${fitted}px ${FONT}`
  return fitted
}

/** Wraps text and returns the lines, adding an ellipsis if it overruns. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= width || !line) line = next
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    lines.length = maxLines
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;]$/, '')}…`
  }
  return lines
}

function sky(ctx: CanvasRenderingContext2D, box: Box, theme: Theme, seed: string) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(box.x, box.y, box.w, box.h)
  ctx.clip()
  ctx.translate(box.x, box.y)
  paintSpace(ctx, box.w, box.h, theme, seed)
  ctx.restore()
}

/** Lettering shared by the keepsakes. */
const NAME_STYLE = { weight: '300', size: 92 }
// Reads as 10px on a stamp shown about 400px wide.
const TAGLINE_SIZE = 30

/** Uppercase with 8% letter spacing, shrunk only if it would not fit. */
function tagline(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number) {
  const words = text.toLocaleUpperCase()
  ctx.letterSpacing = `${TAGLINE_SIZE * 0.08}px`
  fitText(ctx, words, width, TAGLINE_SIZE, '400')
  ctx.fillText(words, x, y)
  ctx.letterSpacing = '0px'
}

function wordmark(ctx: CanvasRenderingContext2D, art: Box, theme: Theme) {
  ctx.fillStyle = theme.text
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `400 24px ${FONT}`
  ctx.fillText('THAT ONE’S YOU', art.x + 44, art.y + 74)
}

function postcardFront(ctx: CanvasRenderingContext2D, d: Design, theme: Theme) {
  const [W, H] = POSTCARD
  const tale = myth(d.name)
  const framed = d.layout === 'framed'
  const edge = framed ? 70 : 100
  const paper = d.paper || theme.mount

  // Measure the words first, so the sky takes whatever room they leave.
  const storyFont = `400 30px ${FONT}`
  ctx.font = storyFont
  const story = d.story ? wrap(ctx, tale.story, framed ? 880 : 1120, 5) : []
  // Framed cards set the story beside the name; full-bleed cards stack it underneath.
  const storyHeight = story.length ? (story.length - 1) * 46 + 30 : 0
  const block = framed ? Math.max(142, storyHeight) : 142 + (story.length ? 40 + storyHeight : 0)
  const top = H - (framed ? 80 : 88) - block
  const art: Box = framed ? { x: 70, y: 70, w: W - 140, h: top - 52 - 70 } : { x: 0, y: 0, w: W, h: H }

  if (framed) {
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, W, H)
  }
  if (d.photo) paintPhoto(ctx, d.photo, art.x, art.y, art.w, art.h)
  else sky(ctx, art, theme, d.name)

  if (!framed && !theme.paper) {
    const shade = ctx.createLinearGradient(0, top - 200, 0, H)
    // Painted scenes keep their horizon glow; the text gets a soft shadow instead.
    const scenic = theme.scene !== 'milkyway'
    shade.addColorStop(0, '#00000000')
    shade.addColorStop(0.55, scenic ? '#04061444' : '#04061499')
    shade.addColorStop(1, scenic ? '#04061499' : '#040614d9')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, W, H)
  }

  const bottom = framed ? art.y + art.h - 80 : top - 50
  ctx.save()
  if (d.photo) {
    ctx.shadowColor = '#000000b3'
    ctx.shadowBlur = 14
  }
  // 40px in this large image reads as about 16px when the card is viewed at screen size.
  figure(ctx, constellation(d.name), { x: 150, y: 160, w: W - 300, h: bottom - 160 }, theme, 40)
  wordmark(ctx, art, theme)
  ctx.restore()

  ctx.save()
  ctx.fillStyle = framed ? (d.paper ? inkFor(d.paper) : theme.mountInk) : theme.text
  if (!framed && !theme.paper) {
    ctx.shadowColor = '#040614cc'
    ctx.shadowBlur = 14
  }
  ctx.textAlign = 'left'
  const nameWidth = framed ? 640 : 1200
  // In a frame, the tagline and the story's last line sit on the same baseline.
  const drop = framed ? block - 142 : 0
  fitText(ctx, tale.name, nameWidth, NAME_STYLE.size, NAME_STYLE.weight)
  ctx.fillText(tale.name, edge, top + drop + 70)
  tagline(ctx, tale.epithet, edge, top + drop + 134, nameWidth)
  ctx.font = storyFont
  ctx.globalAlpha = 0.85
  const [x, y] = framed ? [W - edge - 880, top + drop + 134 - (story.length - 1) * 46] : [edge, top + 142 + 70]
  story.forEach((line, i) => ctx.fillText(line, x, y + i * 46))
  ctx.restore()
}

/** Letters set one by one around a circle, centred on the top or the bottom. */
function arcText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, radius: number, bottom: boolean) {
  const spacing = 5
  const glyphs = [...text]
  const widths = glyphs.map((g) => ctx.measureText(g).width + spacing)
  const sweep = widths.reduce((sum, w) => sum + w, 0) / radius
  // Along the bottom the letters stand upright, so they run the other way.
  const direction = bottom ? -1 : 1
  let angle = (bottom ? Math.PI / 2 : -Math.PI / 2) - (direction * sweep) / 2
  glyphs.forEach((glyph, i) => {
    const step = widths[i] / radius
    const middle = angle + (direction * step) / 2
    ctx.save()
    ctx.translate(x + Math.cos(middle) * radius, y + Math.sin(middle) * radius)
    ctx.rotate(middle + (direction * Math.PI) / 2)
    ctx.fillText(glyph, 0, 0)
    ctx.restore()
    angle += direction * step
  })
}

/** A round date stamp with the wavy lines that cancel a postage stamp. */
function postmark(ctx: CanvasRenderingContext2D, x: number, y: number, ink: string) {
  const outer = 112
  const inner = 76
  const band = (outer + inner) / 2
  ctx.save()
  ctx.strokeStyle = ctx.fillStyle = ink
  ctx.globalAlpha = 0.6
  ctx.lineCap = 'round'
  for (const [r, width] of [[outer, 3.5], [inner, 2]]) {
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 21px ${FONT}`
  arcText(ctx, 'NIGHT POST', x, y, band, false)
  arcText(ctx, 'THE SKY', x, y, band, true)
  // A dot on each side separates the two words around the ring.
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.arc(x + side * band, y, 4, 0, Math.PI * 2)
    ctx.fill()
  }

  const now = new Date()
  const day = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase()
  ctx.font = `700 28px ${FONT}`
  ctx.fillText(day, x, y - 14)
  ctx.font = `500 24px ${FONT}`
  ctx.fillText(String(now.getFullYear()), x, y + 22)

  ctx.lineWidth = 3
  for (let row = -2; row <= 2; row++) {
    ctx.beginPath()
    for (let i = 0; i <= 200; i += 4) ctx.lineTo(x + outer + 16 + i, y + row * 24 + Math.sin(i / 16) * 7)
    ctx.stroke()
  }
  ctx.restore()
}

/** The writing side: message on the left; stamp, postmark and address on the right. */
function postcardBack(ctx: CanvasRenderingContext2D, d: Design, theme: Theme) {
  const [W, H] = POSTCARD
  const tale = myth(d.name)
  const paper = d.paper || theme.mount
  const ink = d.paper ? inkFor(d.paper) : theme.mountInk
  const middle = 1040

  ctx.fillStyle = paper
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = ctx.strokeStyle = ink
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  ctx.globalAlpha = 0.4
  ctx.fillRect(middle, 130, 2, H - 230)
  ctx.globalAlpha = 1

  // The legend is printed; only the signature and address are written by hand.
  ctx.font = `400 ${MESSAGE.size}px ${FONT}`
  wrap(ctx, tale.story, MESSAGE.width, MESSAGE.lines).forEach((line, i) =>
    ctx.fillText(line, MESSAGE.x, MESSAGE.y + i * MESSAGE.lineHeight),
  )
  if (d.from.trim() && !d.hideWriting) {
    ctx.font = `400 ${ADDRESS.size}px ${HAND}`
    ctx.fillText(`- ${d.from.trim()}`, SIGNATURE.x, SIGNATURE.y)
  }
  ctx.font = `400 24px ${FONT}`
  ctx.globalAlpha = 0.6
  ctx.fillText(`${tale.name}, ${tale.epithet}  ·  That One’s You`, 100, H - 70)
  ctx.globalAlpha = 1

  // The constellation as a postage stamp.
  const mini = document.createElement('canvas')
  mini.width = 1200
  mini.height = 1500
  stamp(mini.getContext('2d')!, { ...d, width: 1200, height: 1500, perforation: 1, paper: '' }, theme)
  ctx.save()
  ctx.shadowColor = '#00000040'
  ctx.shadowBlur = 18
  ctx.shadowOffsetY = 6
  ctx.drawImage(mini, W - 360, 80, 272, 340)
  ctx.restore()
  if (d.postmark) postmark(ctx, W - 500, 250, ink)

  ctx.fillStyle = ink
  ctx.textAlign = 'left'
  const address = [d.to, ...d.address.split('\n')].map((line) => line.trim()).slice(0, ADDRESS.lines)
  // While writing, every ruled line shows. A finished card keeps only the filled ones,
  // moved down so that they close up and end where the last line would.
  const rows = d.hideWriting ? Array.from({ length: ADDRESS.lines }, (_, i) => address[i] ?? '') : address.filter(Boolean)
  const first = ADDRESS.lines - rows.length
  rows.forEach((text, i) => {
    const y = ADDRESS.y + (first + i) * ADDRESS.gap
    ctx.globalAlpha = 0.4
    ctx.fillRect(RULE.x, y + RULE.drop, RULE.width, 2)
    ctx.globalAlpha = 1
    if (text && !d.hideWriting) {
      // Shrink a long line to fit, as a writer would.
      ctx.font = `400 ${ADDRESS.size}px ${HAND}`
      const size = Math.min(ADDRESS.size, Math.floor((ADDRESS.size * ADDRESS.width) / ctx.measureText(text).width))
      ctx.font = `400 ${size}px ${HAND}`
      ctx.fillText(text, ADDRESS.x, y)
    }
  })
  if (rows.length) {
    ctx.font = `700 26px ${FONT}`
    ctx.globalAlpha = 0.6
    ctx.fillText('TO', RULE.x, ADDRESS.y + first * ADDRESS.gap - 90)
    ctx.globalAlpha = 1
  }
}

/**
 * Name and legend sit bottom left on the mount, the wordmark bottom right on the
 * legend's baseline. A long legend takes the whole line and the wordmark drops below.
 */
function stampTitles(ctx: CanvasRenderingContext2D, tale: Myth, art: Box, ink: string) {
  const [left, right, foot] = [art.x, art.x + art.w, art.y + art.h]
  const mark = 'THAT ONE’S YOU'
  const markFont = () => {
    ctx.font = `400 26px ${FONT}`
    ctx.letterSpacing = '2px'
  }
  ctx.save()
  ctx.fillStyle = ink
  ctx.textBaseline = 'alphabetic'

  markFont()
  const taken = ctx.measureText(mark).width
  ctx.font = `400 ${TAGLINE_SIZE}px ${FONT}`
  ctx.letterSpacing = `${TAGLINE_SIZE * 0.08}px`
  const beside = ctx.measureText(tale.epithet.toLocaleUpperCase()).width <= art.w - taken - 40
  const lift = beside ? 0 : 20

  ctx.textAlign = 'left'
  ctx.letterSpacing = '0px'
  fitText(ctx, tale.name, art.w, NAME_STYLE.size, NAME_STYLE.weight)
  ctx.fillText(tale.name, left, foot + 114 - lift)
  tagline(ctx, tale.epithet, left, foot + 178 - lift, art.w)

  markFont()
  ctx.textAlign = 'right'
  ctx.globalAlpha = 0.7
  ctx.fillText(mark, right, foot + (beside ? 178 : 210))
  ctx.restore()
}

/**
 * Bites round holes out of the four edges. Every side has a whole number of steps
 * and a hole on each corner, so the corners come out alike.
 */
function perforate(ctx: CanvasRenderingContext2D, edge: Box, radius: number) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  const hole = (x: number, y: number) => {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
  }
  const across = Math.max(2, Math.round(edge.w / (radius * 2.9)))
  const down = Math.max(2, Math.round(edge.h / (radius * 2.9)))
  for (let i = 0; i <= across; i++) {
    const x = edge.x + (edge.w * i) / across
    hole(x, edge.y)
    hole(x, edge.y + edge.h)
  }
  for (let i = 1; i < down; i++) {
    const y = edge.y + (edge.h * i) / down
    hole(edge.x, y)
    hole(edge.x + edge.w, y)
  }
  ctx.restore()
}

function stamp(ctx: CanvasRenderingContext2D, d: Design, theme: Theme) {
  const [W, H] = [d.width, d.height]
  const margin = 36
  const inset = 116
  const ink = d.paper ? inkFor(d.paper) : theme.mountInk
  ctx.fillStyle = d.paper || theme.mount
  ctx.fillRect(margin, margin, W - margin * 2, H - margin * 2)

  const art: Box = { x: inset, y: inset, w: W - inset * 2, h: H - inset - 296 }
  if (d.photo) paintPhoto(ctx, d.photo, art.x, art.y, art.w, art.h)
  else sky(ctx, art, theme, d.name)
  // A fine rule just outside the picture, as on an engraved stamp.
  ctx.save()
  ctx.strokeStyle = ink
  ctx.globalAlpha = 0.35
  ctx.lineWidth = 2
  ctx.strokeRect(art.x - 13, art.y - 13, art.w + 26, art.h + 26)
  ctx.restore()

  ctx.save()
  // Over a photo, a soft shadow keeps the stars readable.
  if (d.photo) {
    ctx.shadowColor = '#000000b3'
    ctx.shadowBlur = 14
  }
  const room: Box = { x: art.x + 60, y: art.y + 90, w: art.w - 120, h: art.h - 180 }
  figure(ctx, constellation(d.name, art.h > art.w * 0.9), room, theme, 36, 1.35)
  ctx.restore()
  stampTitles(ctx, myth(d.name), art, ink)

  // The holes are cut right through, so the PNG keeps a transparent perforated edge.
  // A higher setting means smaller, closer teeth.
  if (d.perforation > 0) {
    perforate(ctx, { x: margin, y: margin, w: W - margin * 2, h: H - margin * 2 }, 19 / Math.max(0.5, d.perforation))
  }
}

export function render(canvas: HTMLCanvasElement, design: Design) {
  const [width, height] = design.format === 'postcard' ? POSTCARD : [design.width, design.height]
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  // A photo takes the dark theme's lettering and star colours.
  const theme: Theme = design.photo ? THEMES.space : THEMES[design.theme]
  if (design.format === 'stamp') stamp(ctx, design, theme)
  else if (design.side === 'back') postcardBack(ctx, design, theme)
  else postcardFront(ctx, design, theme)
}
