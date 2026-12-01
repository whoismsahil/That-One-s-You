/** The about panel's one picture: a real name as stars, each marked with its letter. */
import { couple } from './couple.ts'
import { displayName } from './myth.ts'
import { constellation, letters } from './sky.ts'

const NS = 'http://www.w3.org/2000/svg'
const WIDTH = 328
const HEIGHT = 200
const PAD = 28

function el(tag: string, attributes: Record<string, string | number>, text = ''): SVGElement {
  const node = document.createElementNS(NS, tag)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value))
  node.textContent = text
  return node
}

export function drawDiagram(figure: HTMLElement, typed: string) {
  const first = couple(typed)?.[0] ?? typed
  const name = letters(first).length ? displayName(first) : 'Sahil'
  const { stars, edges } = constellation(name)
  const xs = stars.map((s) => s.x)
  const ys = stars.map((s) => s.y)
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const scale = Math.min((WIDTH - PAD * 2) / (right - left || 1), (HEIGHT - PAD * 2) / (bottom - top || 1))
  const at = stars.map((s) => ({
    x: WIDTH / 2 + (s.x - (left + right) / 2) * scale,
    y: HEIGHT / 2 + (s.y - (top + bottom) / 2) * scale,
  }))

  const svg = el('svg', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, role: 'img', 'aria-label': `${name} drawn as stars` })
  svg.append(
    ...edges.map(({ from, to }) => el('line', { x1: at[from].x, y1: at[from].y, x2: at[to].x, y2: at[to].y })),
    ...stars.flatMap((star, i) => {
      const lead = i === 0
      const dot = el('circle', { cx: at[i].x, cy: at[i].y, r: lead ? 4.5 : star.letter ? 3 : 1.8, class: lead ? 'lead' : '' })
      if (!star.letter) return [dot]
      // Put the letter on the side facing away from the middle of the figure.
      const dx = at[i].x - WIDTH / 2
      const dy = at[i].y - HEIGHT / 2
      const length = Math.hypot(dx, dy) || 1
      const label = el('text', { x: at[i].x + (dx / length) * 15, y: at[i].y + (dy / length) * 15, class: lead ? 'lead' : '' }, star.letter)
      return [dot, label]
    }),
  )

  const count = letters(name).length
  const extra = stars.length - count
  const caption = document.createElement('figcaption')
  caption.textContent = `${name} has ${count} ${count === 1 ? 'letter' : 'letters'}${
    extra ? ` and ${extra} faint companion ${extra === 1 ? 'star' : 'stars'}` : `, so ${count} stars`
  }. The first letter shines brightest`
  figure.replaceChildren(svg, caption)
}
