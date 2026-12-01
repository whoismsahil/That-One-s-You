/** A small colour picker that speaks only hex. */
import { hexToHsv, hsvToHex, normaliseHex } from './color.ts'

const clamp = (value: number) => Math.max(0, Math.min(1, value))

export function createPicker(root: HTMLElement, initial: string, onChange: () => void) {
  const area = root.querySelector<HTMLElement>('.area')!
  const dot = area.querySelector<HTMLElement>('i')!
  const hue = root.querySelector<HTMLInputElement>('.hue')!
  const field = root.querySelector<HTMLInputElement>('.hex')!
  const chip = root.querySelector<HTMLElement>('.chosen')!
  let color = hexToHsv(initial)
  let value = initial

  function paint(typing = false) {
    area.style.setProperty('--hue', `${color.h}`)
    dot.style.left = `${color.s * 100}%`
    dot.style.top = `${(1 - color.v) * 100}%`
    hue.value = `${Math.round(color.h)}`
    chip.style.background = value
    // Leave the text alone while it is being typed.
    if (!typing) field.value = value.toUpperCase()
    area.setAttribute('aria-valuetext', value)
  }

  function choose(next: Partial<typeof color>) {
    color = { ...color, ...next }
    value = hsvToHex(color)
    paint()
    onChange()
  }

  function fromPointer(event: PointerEvent) {
    const box = area.getBoundingClientRect()
    choose({ s: clamp((event.clientX - box.left) / box.width), v: 1 - clamp((event.clientY - box.top) / box.height) })
  }
  area.addEventListener('pointerdown', (event) => {
    area.setPointerCapture(event.pointerId)
    fromPointer(event)
  })
  area.addEventListener('pointermove', (event) => {
    if (area.hasPointerCapture(event.pointerId)) fromPointer(event)
  })
  area.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, 0.02], ArrowDown: [0, -0.02] }[event.key]
    if (!step) return
    event.preventDefault()
    choose({ s: clamp(color.s + step[0]), v: clamp(color.v + step[1]) })
  })
  hue.addEventListener('input', () => choose({ h: Number(hue.value) }))

  field.addEventListener('input', () => {
    const hex = normaliseHex(field.value)
    // Wait for all six digits so a half-typed code is not applied.
    if (!hex || field.value.replace('#', '').length < 6) return
    value = hex
    color = hexToHsv(hex)
    paint(true)
    onChange()
  })
  field.addEventListener('change', () => {
    // Short codes are applied on leaving the field; nonsense is put back.
    const hex = normaliseHex(field.value)
    if (hex) {
      value = hex
      color = hexToHsv(hex)
    }
    paint()
    onChange()
  })

  paint()
  return { get value() { return value } }
}
