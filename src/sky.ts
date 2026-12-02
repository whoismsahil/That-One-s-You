/**
 * Turns a name into a constellation, following star-chart conventions:
 * a clear brightness hierarchy, stick figures made of chains and branches with
 * the odd closed shape, no crossing lines, and Bayer letters ranked by brightness.
 *
 * Positions come from the whole name, so names that start alike (Pavan, Pavani)
 * still draw different figures. Each star keeps its colour and brightness while
 * typing, since those depend only on the letters up to it.
 */
import { couple } from './couple.ts'
import { seeded, type Random } from './random.ts'

export interface Star {
  key: string
  x: number
  y: number
  /** Apparent magnitude: lower is brighter. */
  magnitude: number
  color: string
  /** The letter this star stands for; empty for companion stars. */
  letter: string
  designation: string
}

export interface Edge {
  from: number
  to: number
}

export interface Constellation {
  stars: Star[]
  edges: Edge[]
  /** Where the heart sits between two people's figures. */
  heart?: { x: number; y: number }
}

export const MAX_LETTERS = 18
const MIN_STARS = 5
const MIN_SEPARATION = 62
const LINE_CLEARANCE = 30
const MAX_DEGREE = 3
const GREEK = 'αβγδεζηθικλμνξοπρστυφχψω'
// Spectral classes, hot to cool.
const COLORS = ['#8fb0ff', '#bcd0ff', '#eef2ff', '#ffe6b0', '#ffc572', '#ff9f6e']

type Point = { x: number; y: number }

/** The letters and digits of a name, in any script. */
export function letters(name: string): string[] {
  const text = name.normalize('NFC')
  // Older browsers lack Intl.Segmenter; splitting by code point is close enough there.
  const parts =
    typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), (s) => s.segment)
      : Array.from(text)
  return parts
    .filter((s) => /[\p{L}\p{N}]/u.test(s))
    .slice(0, MAX_LETTERS)
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return distance(p, { x: a.x + t * dx, y: a.y + t * dy })
}

const side = (a: Point, b: Point, c: Point) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))

/** True when the two segments cross somewhere other than a shared end. */
export function crosses(a: Point, b: Point, c: Point, d: Point): boolean {
  if (a === c || a === d || b === c || b === d) return false
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)
}

const neighbours = (edges: Edge[], i: number) =>
  edges.flatMap((e) => (e.from === i ? [e.to] : e.to === i ? [e.from] : []))

/** Smallest angle in radians between a new line from `anchor` and its existing lines. */
function openness(points: Point[], edges: Edge[], anchor: number, target: Point): number {
  const a = points[anchor]
  const heading = Math.atan2(target.y - a.y, target.x - a.x)
  return neighbours(edges, anchor).reduce((smallest, n) => {
    const other = Math.atan2(points[n].y - a.y, points[n].x - a.x)
    const gap = Math.abs(((heading - other + Math.PI * 3) % (Math.PI * 2)) - Math.PI)
    return Math.min(smallest, gap)
  }, Math.PI)
}

function canJoin(points: Point[], edges: Edge[], from: number, target: Point, skip: number[] = []): boolean {
  const a = points[from]
  return (
    edges.every((e) => !crosses(a, target, points[e.from], points[e.to])) &&
    points.every((p, i) => i === from || skip.includes(i) || p === target || distanceToSegment(p, a, target) >= LINE_CLEARANCE)
  )
}

/** The habits of one name's figure: how it branches, bends, stretches and closes. */
interface Style {
  branch: number
  loop: number
  short: number
  long: number
  stretch: number
  bend: number
}

function styleOf(rng: Random): Style {
  return {
    branch: 0.05 + rng() * 0.45,
    loop: 0.15 + rng() * 0.75,
    short: 70 + rng() * 45,
    long: 60 + rng() * 170,
    stretch: 0.55 + rng() * 1.2,
    bend: 1.3 + rng() * 1.4,
  }
}

function place(points: Point[], edges: Edge[], rng: Random, style: Style): { point: Point; anchor: number } {
  const last = points.length - 1
  // Mostly extend the chain; sometimes branch from an earlier star.
  const branch = last > 1 && rng() < style.branch
  const preferred = branch ? Math.floor(rng() * last) : last
  const centre = {
    x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
    y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
  }
  let best: { point: Point; anchor: number; score: number } | undefined

  for (let attempt = 0; attempt < 240; attempt++) {
    const anchor = attempt < 80 ? preferred : Math.floor(rng() * points.length)
    if (neighbours(edges, anchor).length >= MAX_DEGREE) continue
    const angle = rng() * Math.PI * 2
    const length = style.short + rng() * rng() * style.long
    const point = { x: points[anchor].x + Math.cos(angle) * length, y: points[anchor].y + Math.sin(angle) * length }

    if (points.some((p) => distance(p, point) < MIN_SEPARATION)) continue
    if (edges.some((e) => distanceToSegment(point, points[e.from], points[e.to]) < LINE_CLEARANCE)) continue
    const open = openness(points, edges, anchor, point)
    if (open < 0.65 || !canJoin(points, edges, anchor, point)) continue

    // Favour a visible bend (about 115°) over a straight run, and a compact, slightly wide figure.
    const bend = neighbours(edges, anchor).length ? -Math.abs(open - style.bend) * 70 : 0
    const spread = Math.hypot((point.x - centre.x) / style.stretch, (point.y - centre.y) * style.stretch)
    const score = bend - spread * 0.75 + rng() * 120 + (anchor === preferred ? 60 : 0)
    if (!best || score > best.score) best = { point, anchor, score }
  }
  if (best) return best

  // Boxed in: step outwards from the rightmost star, which is always clear.
  const anchor = points.reduce((m, p, i) => (p.x > points[m].x ? i : m), 0)
  return { anchor, point: { x: points[anchor].x + 110, y: points[anchor].y + (rng() - 0.5) * 80 } }
}

/** Sometimes closes a shape of four or more stars, like the Square of Pegasus. */
function closeLoop(points: Point[], edges: Edge[], rng: Random, chance: number): void {
  const i = points.length - 1
  const loops = edges.length - (points.length - 1)
  if (loops >= (points.length > 9 ? 2 : 1) || i < 3 || rng() > chance) return
  const adjacent = neighbours(edges, i)
  const twoAway = adjacent.flatMap((n) => neighbours(edges, n))
  const candidates = points
    .map((_, j) => j)
    .filter((j) => j !== i && !adjacent.includes(j) && !twoAway.includes(j))
    .filter((j) => neighbours(edges, j).length < MAX_DEGREE && distance(points[i], points[j]) < 230)
    .filter((j) => openness(points, edges, i, points[j]) > 0.6 && openness(points, edges, j, points[i]) > 0.6)
    .filter((j) => canJoin(points, edges, i, points[j], [j]))
    .sort((a, b) => distance(points[i], points[a]) - distance(points[i], points[b]))
  if (candidates.length) edges.push({ from: i, to: candidates[0] })
}

/** Ratio of the thinnest to the widest spread of the stars: 0 is a straight line. */
function thickness(stars: Point[]): number {
  const mean = (f: (s: Point) => number) => stars.reduce((total, s) => total + f(s), 0) / stars.length
  const mx = mean((s) => s.x)
  const my = mean((s) => s.y)
  const xx = mean((s) => (s.x - mx) ** 2)
  const yy = mean((s) => (s.y - my) ** 2)
  const xy = mean((s) => (s.x - mx) * (s.y - my))
  const spread = Math.hypot((xx - yy) / 2, xy)
  return Math.sqrt(Math.max(0, (xx + yy) / 2 - spread) / ((xx + yy) / 2 + spread || 1))
}

/** Each name of a pair gets the same space, this far either side of the heart. */
const SLOT = { w: 340, h: 280 }
/** How far a figure may be stretched one way to fill its space. */
const STRETCH = 1.5
const GAP = 150
/** Stacked figures leave the heart a little more room, so it never touches a star. */
const GAP_STACKED = 210

/**
 * Fits a figure to its slot and centres it there. A tall figure is turned on its side
 * and then stretched a little, so both halves of a pair look even.
 */
function settle(figure: Star[], at: Point, side: string): Star[] {
  const span = (key: 'x' | 'y') => Math.max(...figure.map((s) => s[key])) - Math.min(...figure.map((s) => s[key]))
  const stars = span('y') > span('x') ? figure.map((s) => ({ ...s, x: s.y, y: -s.x })) : figure
  const xs = stars.map((s) => s.x)
  const ys = stars.map((s) => s.y)
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const fill = { x: SLOT.w / (right - left || 1), y: SLOT.h / (bottom - top || 1) }
  const least = Math.min(fill.x, fill.y)
  const scale = { x: Math.min(fill.x, least * STRETCH), y: Math.min(fill.y, least * STRETCH) }
  return stars.map((s) => ({
    ...s,
    key: side + s.key,
    x: at.x + (s.x - (left + right) / 2) * scale.x,
    y: at.y + (s.y - (top + bottom) / 2) * scale.y,
  }))
}

/** Two names mirrored about the heart: side by side, or one above the other where the space is tall. */
function together([first, second]: [string, string], stacked: boolean): Constellation {
  const a = single(first)
  const b = single(second)
  const reach = stacked ? { x: 0, y: (GAP_STACKED + SLOT.h) / 2 } : { x: (GAP + SLOT.w) / 2, y: 0 }
  const offset = a.stars.length
  return {
    stars: [...settle(a.stars, { x: -reach.x, y: -reach.y }, 'a'), ...settle(b.stars, reach, 'b')],
    edges: [...a.edges, ...b.edges.map((e) => ({ from: e.from + offset, to: e.to + offset }))],
    heart: { x: 0, y: 0 },
  }
}

export function constellation(name: string, stacked = false): Constellation {
  const pair = couple(name)
  return pair ? together(pair, stacked) : single(name)
}

function single(name: string): Constellation {
  // A figure that comes out nearly straight is drawn again, the same way every time.
  let best = draw(name, 0)
  let widest = thickness(best.stars)
  for (let attempt = 1; attempt < 8 && best.stars.length && widest < 0.24; attempt++) {
    const next = draw(name, attempt)
    const width = thickness(next.stars)
    if (width > widest) [best, widest] = [next, width]
  }
  return best
}

function draw(name: string, attempt: number): Constellation {
  const chars = letters(name)
  const stars: Star[] = []
  const points: Point[] = []
  const edges: Edge[] = []
  if (!chars.length) return { stars, edges }

  const total = Math.max(chars.length, MIN_STARS)
  const whole = chars.join('').toLocaleLowerCase()
  const salt = attempt ? `${whole}#${attempt}` : whole
  const style = styleOf(seeded(`style:${salt}`))
  let prefix = ''
  for (let i = 0; i < total; i++) {
    const letter = chars[i] ?? ''
    // Companions are seeded by the whole name so short names get their own figure.
    prefix += letter ? letter.toLocaleLowerCase() : '·'
    const rng = seeded(`look:${prefix}`)
    const placing = seeded(`sky:${salt}:${i}`)

    if (i === 0) points.push({ x: 0, y: 0 })
    else {
      const { point, anchor } = place(points, edges, placing, style)
      points.push(point)
      edges.push({ from: anchor, to: i })
      closeLoop(points, edges, placing, style.loop)
    }

    // Few bright stars, many faint ones. The first letter leads.
    const roll = rng()
    const magnitude = !letter
      ? 4.2 + rng() * 0.8
      : i === 0
        ? 0.6 + rng() * 0.6
        : roll < 0.12
          ? 1.4 + rng() * 0.6
          : roll < 0.5
            ? 2.1 + rng() * 0.9
            : 3.1 + rng() * 1.1

    stars.push({
      key: `${i}:${prefix}`,
      ...points[i],
      magnitude: Math.round(magnitude * 10) / 10,
      color: COLORS[Math.floor(rng() * COLORS.length)],
      letter: letter.toLocaleUpperCase(),
      designation: '',
    })
  }

  ;[...stars].sort((a, b) => a.magnitude - b.magnitude).forEach((star, rank) => (star.designation = GREEK[rank]))
  return { stars, edges }
}
