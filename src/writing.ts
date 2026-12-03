/** Writing straight onto the back of the postcard: signature and address. */
import { ADDRESS, POSTCARD, RULE, SIGNATURE } from './card.ts'

type Box = { x: number; baseline: number; width: number; size: number; lineHeight: number; indent?: number }

export function createWriting(layer: HTMLElement, canvas: HTMLCanvasElement, form: HTMLFormElement, onChange: () => void) {
  // The values live in hidden fields so the design can read them like any other option.
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement
  const boxes: [HTMLElement, Box][] = []

  function add<T extends HTMLElement>(element: T, box: Box): T {
    boxes.push([element, box])
    layer.append(element)
    return element
  }

  function line(label: string, placeholder: string) {
    const input = document.createElement('input')
    input.type = 'text'
    input.maxLength = 36
    input.autocomplete = 'off'
    input.spellcheck = false
    input.placeholder = placeholder
    input.setAttribute('aria-label', label)
    return input
  }

  const hand = { size: ADDRESS.size, lineHeight: ADDRESS.size * 1.4 }
  const dash = add(document.createElement('span'), { x: SIGNATURE.x, baseline: SIGNATURE.y, width: 40, ...hand })
  dash.textContent = '-'
  const from = add(line('Your name', 'Your name'), { x: SIGNATURE.x + 52, baseline: SIGNATURE.y, width: SIGNATURE.width, ...hand })

  const address = ['Their name', 'Street', 'City', 'Postcode'].map((placeholder, i) =>
    add(line(i === 0 ? 'Recipient name' : `Address line ${i}`, placeholder), {
      // Each field spans its ruled line exactly, with the writing set in from the start.
      x: RULE.x,
      indent: ADDRESS.x - RULE.x,
      baseline: ADDRESS.y + i * ADDRESS.gap,
      width: RULE.width,
      ...hand,
    }),
  )

  function store() {
    field('from').value = from.value
    field('to').value = address[0].value
    field('address').value = address
      .slice(1)
      .map((input) => input.value)
      .join('\n')
      .replace(/\n+$/, '')
    onChange()
  }
  for (const input of [from, ...address]) input.addEventListener('input', store)

  address.forEach((input, i) => {
    input.addEventListener('keydown', (event) => {
      const next = event.key === 'Enter' || event.key === 'ArrowDown' ? i + 1 : event.key === 'ArrowUp' ? i - 1 : null
      if (next === null) return
      event.preventDefault()
      address[next]?.focus()
    })
  })
  from.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') event.preventDefault()
  })

  const touch = matchMedia('(pointer: coarse)')

  /** Lays the fields over the card, whatever size it is shown at. */
  function place() {
    const card = canvas.getBoundingClientRect()
    const stage = layer.parentElement!.getBoundingClientRect()
    const scale = card.width / POSTCARD[0]
    layer.style.left = `${card.left - stage.left}px`
    layer.style.top = `${card.top - stage.top}px`
    for (const [element, box] of boxes) {
      // Line boxes centre the letters, so step back from the baseline by half the leading.
      const top = box.baseline - box.size * 0.35 - box.lineHeight / 2
      // iPhone Safari zooms the page when a field's text is under 16px. So on touch screens
      // a small field is laid out larger, at 16px, and shrunk back to size with a transform.
      const grow = touch.matches ? Math.max(1, 16 / (box.size * scale)) : 1
      const unit = scale * grow
      element.style.left = `${box.x * scale}px`
      element.style.top = `${top * scale}px`
      element.style.transformOrigin = '0 0'
      element.style.transform = grow > 1 ? `scale(${1 / grow})` : ''
      element.style.width = `${box.width * unit}px`
      element.style.height = `${box.lineHeight * unit}px`
      element.style.fontSize = `${box.size * unit}px`
      element.style.lineHeight = `${box.lineHeight * unit}px`
      element.style.paddingLeft = `${(box.indent ?? 0) * unit}px`
      // Where the ruled line falls, measured up from the bottom of the field.
      const rule = box.baseline + RULE.drop + 1
      element.style.setProperty('--lift', `${(top + box.lineHeight - rule) * unit}px`)
    }
  }
  new ResizeObserver(place).observe(canvas)

  return {
    /** Lays the fields over the card again; called whenever the card may have moved. */
    place,
    /** Shows the fields on the back, filled with what has been written. */
    sync(visible: boolean, ink: string) {
      layer.hidden = !visible
      if (!visible) return
      const written = [field('to').value, ...field('address').value.split('\n')]
      address.forEach((input, i) => {
        if (input !== document.activeElement) input.value = written[i] ?? ''
      })
      if (from !== document.activeElement) from.value = field('from').value
      layer.style.color = ink
      place()
    },
  }
}
