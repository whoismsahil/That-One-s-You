import './fonts.css'
import './style.css'
import './float.css'
import './studio.css'
import './about.css'
import { cleanName } from './input.ts'
import { drawKeepsakes } from './keepsakes.ts'
import { runLoader } from './loader.ts'
import { asPage } from './pages.ts'
import { startBackdrop } from './backdrop.ts'
import { couple, HEART_BOX } from './couple.ts'
import { drawDiagram } from './diagram.ts'
import { startMotes } from './motes.ts'
import { startSpy } from './spy.ts'
import { myth, remember, unknownName } from './myth.ts'
import { seeded } from './random.ts'
import { constellation, type Star } from './sky.ts'
import { paintSpace } from './space.ts'
import { REACH, starSprite } from './starlight.ts'
import { createStudio } from './studio.ts'
import { lookup, pageTitle } from './wiktionary.ts'
import { startWordmark } from './wordmark.ts'

const NS = 'http://www.w3.org/2000/svg'
/** On a phone, a pair of names is stacked (first above, second below) instead of side by side. */
const phone = matchMedia('(max-width: 600px)')
const byId = <T extends Element>(id: string) => document.getElementById(id) as unknown as T
const sky = byId<SVGSVGElement>('sky')
const space = byId<HTMLCanvasElement>('space')
const figure = byId<SVGGElement>('figure')
const lines = byId<SVGGElement>('lines')
const starLayer = byId<SVGGElement>('stars')
const input = byId<HTMLInputElement>('name')
const mythBox = byId<HTMLElement>('myth')

function el(tag: string, attributes: Record<string, string | number>, text?: string): SVGElement {
  const node = document.createElementNS(NS, tag)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value))
  if (text) node.textContent = text
  return node
}

const radius = (magnitude: number) => Math.max(2, 6.6 - magnitude)

/** Gives the heart the same entrance as a star: dust gathers, it ignites, a ring bursts. */
function dressHeart() {
  const heart = byId<SVGElement>('heart')
  const middle = HEART_BOX / 2
  // The heart's box is 154 units across but 32px on screen.
  const unit = HEART_BOX / 32
  const rng = seeded('heart')
  const dust = Array.from({ length: 18 }, () => {
    const angle = rng() * Math.PI * 2
    const reach = (30 + rng() * 55) * unit
    const mote = el('circle', { class: 'dust', cx: middle, cy: middle, r: (0.8 + rng() * 1.2) * unit, fill: '#fff' })
    mote.style.transform = `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px)`
    mote.style.animationDelay = `${rng() * 0.15}s`
    return mote
  })
  const ring = el('circle', { class: 'flash', cx: middle, cy: middle, r: middle * 0.6, 'vector-effect': 'non-scaling-stroke' })
  ring.style.transformOrigin = `${middle}px ${middle}px`
  heart.prepend(...dust, ring)
}

function paintBackdrop() {
  const ratio = Math.min(devicePixelRatio, 2)
  const { innerWidth: width, innerHeight: height } = window
  space.width = width * ratio
  space.height = height * ratio
  const context = space.getContext('2d')!
  context.scale(ratio, ratio)
  paintSpace(context, width, height)

  const rng = seeded('twinkles')
  byId<HTMLElement>('twinkles').replaceChildren(
    ...Array.from({ length: 45 }, () => {
      const dot = document.createElement('i')
      dot.style.cssText = `left:${rng() * 100}%;top:${rng() * 100}%;animation-delay:${-rng() * 5}s`
      return dot
    }),
  )
}

/** A star with the dust that gathers to form it. */
function starNode(star: Star): SVGElement {
  const r = radius(star.magnitude)
  const group = el('g', { class: 'star', 'data-key': star.key })
  group.style.transform = `translate(${star.x}px, ${star.y}px)`
  group.setAttribute('data-letter', star.letter)
  group.setAttribute('data-color', star.color)
  const rng = seeded(`dust:${star.key}`)
  const dust = Array.from({ length: 14 }, () => {
    const angle = rng() * Math.PI * 2
    const reach = 35 + rng() * 75
    const mote = el('circle', { class: 'dust', r: 0.7 + rng() * 1.4, fill: star.color })
    mote.style.transform = `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px)`
    mote.style.animationDelay = `${rng() * 0.15}s`
    return mote
  })
  // The inner group lets fit() keep stars from ballooning as the figure grows.
  const body = el('g', { class: 'body' })
  const delay = `animation-delay:0.4s, ${-rng() * 6}s`
  const lift = el('g', { class: 'lift' })
  lift.append(
    el('image', {
      class: 'light',
      style: delay,
      href: starSprite(r, star.color),
      x: -r * REACH,
      y: -r * REACH,
      width: r * REACH * 2,
      height: r * REACH * 2,
    }),
    // Pale backgrounds swap the glow for a printed dot, with a ring on the first letter only.
    el('circle', { class: 'ink', r }),
    ...(star.magnitude < 1.3 ? [el('circle', { class: 'ink-ring', r: r + 4, 'vector-effect': 'non-scaling-stroke' })] : []),
  )
  body.append(
    ...dust,
    el('circle', { class: 'flash', r: r * 2 }),
    el('circle', { class: 'ripple', r: r * 2.2, stroke: star.color }),
    el('circle', { class: 'ripple late', r: r * 2.2, stroke: star.color }),
    lift,
    el('circle', { r: 18, fill: 'transparent' }),
  )
  group.append(body)
  return group
}

/** Removes children that are gone and appends new ones, leaving the rest untouched. */
function sync(layer: SVGGElement, keys: string[], create: (index: number) => SVGElement) {
  const wanted = new Set(keys)
  for (const node of Array.from(layer.children)) if (!wanted.has(node.getAttribute('data-key')!)) node.remove()
  const present = new Set(Array.from(layer.children, (n) => n.getAttribute('data-key')))
  keys.forEach((key, i) => {
    if (!present.has(key)) layer.append(create(i))
  })
}

function draw() {
  const { stars, edges, heart } = constellation(input.value, phone.matches)

  // Keep stars that have not changed: moving a node would replay its formation.
  sync(starLayer, stars.map((star) => star.key), (i) => starNode(stars[i]))
  // Stars already in the sky glide to their place in the new figure.
  for (const node of starLayer.querySelectorAll<SVGElement>('.star')) {
    const star = stars.find((s) => s.key === node.getAttribute('data-key'))
    if (star) node.style.transform = `translate(${star.x}px, ${star.y}px)`
  }

  const at = (s: Star) => `${s.key}@${Math.round(s.x)},${Math.round(s.y)}`
  const keys = edges.map(({ from, to }) => `${at(stars[from])}|${at(stars[to])}`)
  sync(lines, keys, (i) => {
    const a = stars[edges[i].from]
    const b = stars[edges[i].to]
    // Stop short of each star, as printed atlases do.
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    const ux = (b.x - a.x) / length
    const uy = (b.y - a.y) / length
    const start = radius(a.magnitude) + 7
    const end = radius(b.magnitude) + 7
    return el('line', {
      class: 'line',
      'data-key': keys[i],
      pathLength: 1,
      x1: a.x + ux * start,
      y1: a.y + uy * start,
      x2: b.x - ux * end,
      y2: b.y - uy * end,
    })
  })

  fit(stars, heart)
  sky.setAttribute(
    'aria-label',
    stars.length ? `Constellation of ${input.value.trim()}, ${stars.length} stars` : 'An empty night sky',
  )
}

/** Centres the figure and scales it to the space available. */
function fit(stars: Star[], heart?: { x: number; y: number }) {
  const box = sky.getBoundingClientRect()
  const { width } = box
  // With a keyboard up the sky can be tiny; never let the scale reach zero or turn negative.
  const height = Math.max(box.height, 90)
  const mark = byId<SVGElement>('heart')
  if (!heart) mark.classList.remove('shown')
  if (!stars.length) return
  const xs = stars.map((s) => s.x)
  const ys = stars.map((s) => s.y)
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  // Clear space kept on each side, so no star or its glow touches the edge of the screen.
  const side = Math.max(36, Math.min(140, width * 0.09))
  const above = 32
  let scale = Math.min(2.4, (width - side * 2) / (right - left || 1), (height - above * 2) / (bottom - top || 1))
  let x = width / 2 - ((left + right) / 2) * scale
  let y = height / 2 - ((top + bottom) / 2) * scale
  if (heart) {
    // The heart sits in the middle of the screen (nudged up only if the words would cover it).
    // Scale by the farther side so both figures fit around it without being cut off.
    // On a phone the pair is stacked, so the heart sits in the middle of the sky itself.
    const centre = phone.matches ? box.top + box.height / 2 : Math.min(innerHeight / 2, box.bottom - 40)
    mark.style.top = `${centre}px`
    const cx = innerWidth / 2 - box.left
    const cy = centre - box.top
    scale = Math.min(
      2.4,
      (Math.min(cx, width - cx) - side) / Math.max(heart.x - left, right - heart.x),
      (cy - above) / (heart.y - top),
      (height - cy - above) / (bottom - heart.y),
    )
    x = cx - heart.x * scale
    y = cy - heart.y * scale
  }
  // Stars grow less than the figure does, and shrink less when two must share the screen.
  const body = 1 / Math.sqrt(heart ? scale : Math.max(1, scale))
  for (const node of starLayer.querySelectorAll('.body')) node.setAttribute('transform', `scale(${body})`)
  lines.style.strokeWidth = String(1 / scale)
  figure.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
}

let pause: number | undefined

function show(name: string) {
  const { epithet, language, meaning, story, source } = myth(name)
  byId<HTMLElement>('epithet').textContent = epithet
  const text = byId<HTMLElement>('story')
  text.textContent = story

  // Built-in legends already grow from the meaning; looked-up names state it first, with credit.
  if (source !== 'wiktionary') return
  const first = name.trim().split(/[\s-]/)[0]
  const title = pageTitle(first)
  const article = /^[AEIOU]/.test(language) ? 'an' : 'a'
  const link = document.createElement('a')
  link.href = `https://en.wiktionary.org/wiki/${encodeURIComponent(title)}`
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.textContent = 'Wiktionary'
  const fact = `${title} is ${language ? `${article} ${language} name` : 'a name'}${meaning ? ` meaning “${meaning}”` : ''} (`
  text.replaceChildren(fact, link, '). ', story)
}

const story = byId<HTMLElement>('story')

/**
 * The page cannot scroll, so a long legend has to fit above the bottom edge: shrink its
 * text a little, and only as a last resort show the first lines of it.
 */
function fitLegend() {
  story.removeAttribute('style')
  const typing = document.body.classList.contains('keyboard')
  const limit = typing ? parseFloat(document.body.style.getPropertyValue('--seen')) - 6 : innerHeight - 16
  const over = () => story.getBoundingClientRect().bottom > limit
  let size = parseFloat(getComputedStyle(story).fontSize)
  while (over() && size > (typing ? 10 : 11)) {
    size -= 0.5
    story.style.fontSize = `${size}px`
  }
  if (!over()) return
  const line = parseFloat(getComputedStyle(story).lineHeight)
  const lines = Math.max(2, Math.floor((limit - story.getBoundingClientRect().top) / line))
  story.style.display = '-webkit-box'
  story.style.setProperty('-webkit-box-orient', 'vertical')
  story.style.setProperty('-webkit-line-clamp', String(lines))
  story.style.overflow = 'hidden'
}
addEventListener('resize', fitLegend)
document.fonts.ready.then(fitLegend)

/**
 * Phones handle the on-screen keyboard differently: iPhone Safari lays it over the page,
 * Android shrinks the page. Either way, fit everything (the legend included) into the part
 * of the screen that can still be seen, so it can be read while typing.
 */
const seen = window.visualViewport
const touch = matchMedia('(pointer: coarse)')
// The most that has been visible at this width: what the screen offers with no keyboard.
let tallest = { width: 0, height: 0 }
function fitKeyboard() {
  if (!seen) return
  // Pinch-zooming also shrinks the visible part, so measure in unzoomed pixels.
  const visible = Math.round(seen.height * seen.scale)
  if (innerWidth !== tallest.width) tallest = { width: innerWidth, height: 0 }
  tallest.height = Math.max(tallest.height, visible, document.activeElement === input ? 0 : innerHeight)
  const up = touch.matches && document.activeElement === input && tallest.height - visible > 120
  document.body.classList.toggle('keyboard', up)
  document.body.style.setProperty('--seen', `${visible}px`)
  // Safari pushes the page upwards to reveal the field; it no longer needs to.
  if (up) scrollTo(0, 0)
  // The name is smaller while typing, so measure it and the legend again once restyled.
  requestAnimationFrame(() => {
    fitName()
    fitLegend()
  })
}
seen?.addEventListener('resize', fitKeyboard)
seen?.addEventListener('scroll', fitKeyboard)
// Safari may scroll the page to the field after the keyboard has finished opening.
addEventListener('scroll', fitKeyboard, { passive: true })
input.addEventListener('focus', () => setTimeout(fitKeyboard, 300))
input.addEventListener('blur', () => setTimeout(fitKeyboard, 100))
fitKeyboard()

const chip = byId<HTMLElement>('chip')

/** The label that floats above the star under the pointer. */
function showChip(star: Element) {
  const letter = star.getAttribute('data-letter')
  const box = star.getBoundingClientRect()
  const centre = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  chip.querySelector('b')!.textContent = letter || '✦'
  chip.querySelector('span')!.textContent = letter ? `The star for ${letter}` : 'A companion star'
  chip.style.setProperty('--star', star.getAttribute('data-color'))
  // Above the star, or below it when there is no room; never off the sides.
  const below = centre.y < 110
  const half = chip.offsetWidth / 2 + 8
  chip.style.left = `${Math.max(half, Math.min(innerWidth - half, centre.x))}px`
  chip.style.top = `${centre.y}px`
  chip.classList.toggle('below', below)
  chip.classList.add('shown')
}

starLayer.addEventListener('pointerover', (event) => {
  const star = (event.target as Element).closest('.star')
  if (star) showChip(star)
})
starLayer.addEventListener('pointerout', (event) => {
  const star = (event.target as Element).closest('.star')
  if (!star?.contains(event.relatedTarget as Node | null)) chip.classList.remove('shown')
})

/**
 * The field capitalises every word, which would give "Loves". For a pair, capitalise
 * the names here instead. Only the case changes, so the cursor stays where it was.
 */
function casePair() {
  const pair = couple(input.value) !== null
  input.classList.toggle('pair', pair)
  if (!pair) return
  const cased = input.value
    .replace(/(^|[\s-])(\p{Ll})/gu, (_, gap, letter) => gap + letter.toLocaleUpperCase())
    .replace(/(\s)loves(?=\s)/i, '$1loves')
  if (cased === input.value || cased.length !== input.value.length) return
  const { selectionStart, selectionEnd } = input
  input.value = cased
  input.setSelectionRange(selectionStart, selectionEnd)
}

/** Shrinks the typed name until all of it fits, rather than letting the start scroll away. */
function fitName() {
  input.style.fontSize = ''
  if (input.scrollWidth <= input.clientWidth) return
  const size = parseFloat(getComputedStyle(input).fontSize)
  input.style.fontSize = `${Math.max(18, Math.floor((size * input.clientWidth) / input.scrollWidth) - 1)}px`
}
addEventListener('resize', fitName)
// Turning a phone, or crossing the breakpoint, lays a pair out the other way.
phone.addEventListener('change', draw)
// Letter widths change when the web font arrives.
document.fonts.ready.then(fitName)

function update() {
  casePair()
  fitName()
  chip.classList.remove('shown')
  draw()
  clearTimeout(pause)
  mythBox.classList.remove('shown')
  byId<SVGElement>('heart').classList.remove('shown')
  const name = input.value.trim()
  byId<HTMLElement>('keep').classList.toggle('shown', constellation(name).stars.length > 0)
  if (!constellation(name).stars.length) return
  // The myth arrives once the typing stops.
  pause = window.setTimeout(async () => {
    const reveal = () => {
      if (input.value.trim() !== name) return
      show(name)
      fitLegend()
      mythBox.classList.add('shown')
      // The heart arrives last, once the typing has stopped.
      byId<SVGElement>('heart').classList.toggle('shown', couple(name) !== null)
    }
    const first = unknownName(name)
    if (!first) return reveal()
    // Wait briefly for the meaning, so the legend can be written from it.
    const asked = lookup(first)
      .then((found) => found && remember(first, found))
      .catch(() => {}) // Offline or refused: an invented legend will do.
    await Promise.race([asked, new Promise((done) => setTimeout(done, 2500))])
    reveal()
    // A slow answer still gets used when it lands.
    await asked
    reveal()
  }, 900)
}

input.addEventListener('input', update)

input.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.isComposing) return
  input.value = ''
  input.dispatchEvent(new Event('input'))
})

new ResizeObserver(() => {
  const { stars, heart } = constellation(input.value, phone.matches)
  fit(stars, heart)
}).observe(sky)

// Repaint only when the width changes much or the height grows, so a phone keyboard does not redraw the sky.
let painted = { width: 0, height: 0 }
function resize() {
  if (Math.abs(innerWidth - painted.width) < 2 && innerHeight <= painted.height) return
  painted = { width: innerWidth, height: innerHeight }
  paintBackdrop()
}
addEventListener('resize', resize)
resize()

startMotes(byId<HTMLCanvasElement>('motes'))

const about = byId<HTMLDialogElement>('about')
const showAbout = asPage(about)
const markSection = startSpy(about)
byId<HTMLButtonElement>('info').addEventListener('click', () => {
  drawDiagram(byId<HTMLElement>('diagram'), input.value)
  drawKeepsakes(about, input.value)
  showAbout()
  markSection()
})
dressHeart()
startBackdrop(byId<HTMLElement>('backdrop'))
const brand = document.querySelector<HTMLAnchorElement>('.brand')!
startWordmark(brand)
// A tap on the logo empties the sky where it is. Following the link would reload the page
// behind the opening screen, which on a phone looks like a new tab being opened.
// Clicks that ask for a new tab (⌘, Ctrl, Shift) are left to the browser.
brand.addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  input.value = ''
  input.blur()
  input.dispatchEvent(new Event('input'))
})

const openStudio = createStudio()
byId<HTMLButtonElement>('share').addEventListener('click', () => openStudio(input.value.trim(), 'postcard'))

// A link that carries a name (/?name=Priya) opens with that sky. The name is read once and
// then taken off the address, so it is not left showing, and a reload starts afresh.
// Names typed here are never written to the address.
const shared = cleanName(new URLSearchParams(location.search).get('name') ?? '', input.maxLength)
if (location.search) history.replaceState(null, '', location.pathname)
input.value = shared
// Ready to type on a computer. Not on touch screens: iPhone Safari answers a field that
// focuses itself by zooming the whole page to about double size.
if (matchMedia('(hover: hover) and (pointer: fine)').matches) input.focus({ preventScroll: true })
// A shared sky starts forming as the opening screen parts, so it is not missed.
runLoader(document.getElementById('loader')).then(update)
