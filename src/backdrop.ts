/** Lets a visitor swap the Milky Way for a flat colour. The choice is remembered in this browser. */

const KEY = 'thats-one-youre:backdrop'

export const BACKDROPS = [
  { id: 'milkyway', label: 'Milky Way', color: '' },
  { id: 'black', label: 'Black', color: '#000000' },
  // The cream from the stamp's paper colours. Pale grounds switch the page to dark ink.
  { id: 'beige', label: 'Beige', color: '#f1e6cc', pale: true },
]

export function startBackdrop(group: HTMLElement) {
  let saved = ''
  try {
    saved = localStorage.getItem(KEY) ?? ''
  } catch {
    // Storage can be unavailable; the default applies.
  }

  function apply(id: string) {
    const choice = BACKDROPS.find((b) => b.id === id) ?? BACKDROPS[0]
    document.body.classList.toggle('flat', Boolean(choice.color))
    document.body.classList.toggle('pale', Boolean(choice.pale))
    document.body.style.setProperty('--flat', choice.color)
    return choice.id
  }
  const current = apply(saved)

  group.append(
    ...BACKDROPS.map(({ id, label, color }) => {
      const option = document.createElement('label')
      option.title = label
      const input = document.createElement('input')
      input.type = 'radio'
      input.name = 'backdrop'
      input.value = id
      input.checked = id === current
      input.setAttribute('aria-label', label)
      const swatch = document.createElement('span')
      if (color) swatch.style.background = color
      else swatch.className = 'milky'
      option.append(input, swatch)
      return option
    }),
  )

  group.addEventListener('change', (event) => {
    const id = apply((event.target as HTMLInputElement).value)
    try {
      localStorage.setItem(KEY, id)
    } catch {
      // Not remembered, but still applied.
    }
  })
}
