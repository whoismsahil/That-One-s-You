/** The export dialog: choose a format, style it, download it. */
import { loadFonts, POSTCARD, render, THEMES, writingInk, type Design, type ThemeName } from './card.ts'
import { createPicker } from './picker.ts'
import { paintPhoto, readPhoto, type Photo } from './photo.ts'
import { asPage } from './pages.ts'
import { paintSpace } from './space.ts'
import { zip } from './zip.ts'
import { createWriting } from './writing.ts'
import { DPI, inches, printSize, tagDpi } from './print.ts'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

const DEFAULT_THEME: ThemeName = 'haze'

export function createStudio() {
  const dialog = $<HTMLDialogElement>('studio')
  const canvas = $<HTMLCanvasElement>('preview')
  const form = $<HTMLFormElement>('options')
  const panel = $<HTMLElement>('picker')
  const card = createWriting($<HTMLElement>('writing'), canvas, form, () => redraw())
  const picker = createPicker(panel, '#d9c7f2', () => redraw())
  const show = asPage(dialog)
  let name = ''
  let frame = 0

  // Each choice shows a small painting of its own sky.
  $('themes').replaceChildren(
    ...Object.entries(THEMES).map(([key, theme]) => {
      const label = document.createElement('label')
      label.className = 'sky-option'
      label.title = theme.label
      label.innerHTML = `<input type="radio" name="theme" value="${key}" ${key === DEFAULT_THEME ? 'checked' : ''}><canvas width="480" height="360" aria-hidden="true"></canvas><span>${theme.label}</span>`
      return label
    }),
  )
  // The last tile holds the person's own picture.
  const own = document.createElement('label')
  own.className = 'sky-option'
  own.title = 'Your photo'
  own.innerHTML = '<input type="radio" name="theme" value="photo"><canvas width="480" height="360" aria-hidden="true"></canvas><span>Your photo</span>'
  // The cross sits beside the label, not inside it, so pressing it does not select the tile.
  const ownTile = document.createElement('div')
  ownTile.className = 'own-tile'
  const remove = document.createElement('button')
  remove.type = 'button'
  remove.className = 'remove'
  remove.setAttribute('aria-label', 'Remove your photo')
  remove.title = 'Remove photo'
  remove.textContent = '✕'
  remove.hidden = true
  ownTile.append(own, remove)
  $('themes').append(ownTile)

  // On a narrow screen the sky tiles sit in a row that scrolls; fade whichever end has more.
  const strip = $('themes')
  function markEdges() {
    const room = strip.scrollWidth - strip.clientWidth
    const more = []
    if (strip.scrollLeft > 4) more.push('before')
    if (room - strip.scrollLeft > 4) more.push('after')
    strip.dataset.more = more.join(' ')
  }
  strip.addEventListener('scroll', markEdges, { passive: true })
  new ResizeObserver(markEdges).observe(strip)

  let painted = false
  function paintThumbnails() {
    if (painted) return
    painted = true
    paintTile()
    for (const label of $('themes').children) {
      if (label === ownTile) continue
      const theme = THEMES[label.querySelector('input')!.value as ThemeName]
      paintSpace(label.querySelector('canvas')!.getContext('2d')!, 480, 360, theme, 'thumb')
    }
  }

  let picture: Photo['image'] | undefined
  const file = $<HTMLInputElement>('photo-file')
  const failed = $<HTMLElement>('photo-error')
  const ownRadio = own.querySelector('input')!

  /** The tile shows the photo, or a plus before there is one. */
  function paintTile() {
    remove.hidden = !picture
    const ctx = own.querySelector('canvas')!.getContext('2d')!
    const pale = document.body.classList.contains('pale')
    ctx.fillStyle = pale ? '#e9dfc4' : '#1a1b23'
    ctx.fillRect(0, 0, 480, 360)
    if (picture) return paintPhoto(ctx, { image: picture, zoom: 1, x: 0.5, y: 0.5, dim: 0 }, 0, 0, 480, 360)
    ctx.fillStyle = pale ? '#545870' : '#a4a5b2'
    // Heavy enough to survive being shown on a small square tile.
    ctx.fillRect(180, 171, 120, 18)
    ctx.fillRect(231, 120, 18, 120)
  }

  // Without a photo, choosing the tile asks for one and leaves the current sky selected.
  ownRadio.addEventListener('click', (event) => {
    if (picture) return
    event.preventDefault()
    file.click()
  })
  $('photo-change').addEventListener('click', () => file.click())
  remove.addEventListener('click', () => {
    picture = undefined
    // The next photo starts from a fresh crop.
    for (const input of form.querySelectorAll<HTMLInputElement>('.photo-field input')) input.value = input.defaultValue
    const standard = form.querySelector<HTMLInputElement>(`input[name="theme"][value="${DEFAULT_THEME}"]`)!
    standard.checked = true
    standard.focus({ preventScroll: true })
    paintTile()
    redraw()
  })
  file.addEventListener('change', async () => {
    const chosen = file.files?.[0]
    file.value = ''
    if (!chosen) return
    if (!chosen.type.startsWith('image/') || chosen.size > 30 * 1024 * 1024) {
      failed.textContent = 'Choose an image under 30 MB, such as a JPG or PNG'
      failed.hidden = false
      return
    }
    try {
      picture = await readPhoto(chosen)
    } catch {
      failed.textContent = 'That file could not be opened. Try a JPG or PNG'
      failed.hidden = false
      return
    }
    failed.hidden = true
    ownRadio.checked = true
    paintTile()
    redraw()
  })

  function design(): Design {
    const data = new FormData(form)
    const usePhoto = picture && data.get('theme') === 'photo'
    return {
      name,
      format: data.get('format') as Design['format'],
      theme: data.get('theme') === 'photo' ? DEFAULT_THEME : (data.get('theme') as ThemeName),
      photo: usePhoto
        ? { image: picture!, zoom: Number(data.get('zoom')), x: Number(data.get('px')), y: Number(data.get('py')), dim: Number(data.get('dim')) }
        : undefined,
      layout: data.get('layout') as Design['layout'],
      width: Number(data.get('width')),
      height: Number(data.get('height')),
      perforation: Number(data.get('perforation')),
      paper: data.get('paper') === 'custom' ? picker.value : String(data.get('paper') ?? ''),
      story: data.has('story'),
      side: data.get('side') as Design['side'],
      to: String(data.get('to') ?? ''),
      address: String(data.get('address') ?? ''),
      from: String(data.get('from') ?? ''),
      postmark: data.has('postmark'),
    }
  }

  function redraw() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const current = design()
      form.dataset.photo = String(Boolean(current.photo))
      // A change of format eases in; the first draw, and ordinary edits, do not.
      if (form.dataset.format && form.dataset.format !== current.format) {
        dialog.classList.remove('swapping')
        void dialog.offsetWidth
        dialog.classList.add('swapping')
        setTimeout(() => dialog.classList.remove('swapping'), 500)
      }
      form.dataset.format = current.format
      action.textContent = current.format === 'postcard' ? 'Download both sides' : 'Download PNG'
      // The sky tiles have no visible names, so the chosen one is named here.
      const sky = current.photo ? 'Your photo' : THEMES[current.theme].label
      const [width, height] = current.format === 'stamp' ? [current.width, current.height] : POSTCARD
      // The first paper swatch shows the colours it will actually use.
      const used = current.photo ? THEMES.space : THEMES[current.theme]
      const auto = form.querySelector<HTMLElement>('.swatches .auto')!
      auto.style.setProperty('--sky', used.base[0])
      auto.style.setProperty('--mount', used.mount)
      const detail = current.format === 'stamp' ? '' : current.side === 'front' ? ' · Front' : ' · Back'
      $('caption').textContent = `${sky}${detail} · ${printSize(width, height)}`
      $('print-size').textContent = `${current.width} × ${current.height} px, printed at ${DPI} dpi`
      form.dataset.side = current.side
      flip.hidden = current.format !== 'postcard'
      const label = current.side === 'front' ? 'Flip to back' : 'Flip to front'
      flip.setAttribute('aria-label', label)
      flip.title = label
      form.dataset.layout = current.layout
      // The picker is open only while "your colour" is the chosen paper.
      const custom = new FormData(form).get('paper') === 'custom'
      if (panel.hidden === custom) {
        panel.hidden = !custom
        if (custom) panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      }
      for (const input of form.querySelectorAll<HTMLInputElement>('.slider input')) {
        const value = Number(input.value)
        input.nextElementSibling!.textContent =
          input.name === 'perforation'
            ? value === 0 ? 'Off' : `${Math.max(0.5, value).toFixed(1)}×`
            : input.name === 'zoom'
              ? `${value.toFixed(1)}×`
              : ['px', 'py', 'dim'].includes(input.name)
                ? `${Math.round(value * 100)}%`
                : inches(value)
      }
      const writing = current.format === 'postcard' && current.side === 'back'
      render(canvas, { ...current, hideWriting: writing })
      card.sync(writing, writingInk(current))
      canvas.setAttribute('aria-label', `Preview of the ${current.format} for ${name}`)
      placeFlip()
    })
  }

  const flip = $<HTMLButtonElement>('flip')
  const side = form.elements.namedItem('side') as HTMLInputElement
  flip.addEventListener('click', () => {
    side.value = side.value === 'front' ? 'back' : 'front'
    redraw()
  })

  /** Keeps the flip button just outside the card's top right corner. */
  function placeFlip() {
    const card = canvas.getBoundingClientRect()
    const stage = canvas.parentElement!.getBoundingClientRect()
    flip.style.left = `${card.right - stage.left - flip.offsetWidth}px`
    flip.style.top = `${card.top - stage.top - flip.offsetHeight - 8}px`
  }
  new ResizeObserver(placeFlip).observe(canvas)

  /**
   * The card can move without changing size (a layout shift, a rotated phone), which no
   * resize observer reports. While the page is open, notice that and put the rotate
   * button and the writing fields back where they belong.
   */
  let watching = false
  function followCard() {
    if (watching) return
    watching = true
    let last = ''
    const tick = () => {
      if (!dialog.open) {
        watching = false
        return
      }
      const box = canvas.getBoundingClientRect()
      const stage = canvas.parentElement!.getBoundingClientRect()
      const where = [box.left - stage.left, box.top - stage.top, box.width, box.height].map((n) => n.toFixed(1)).join('|')
      if (where !== last) {
        last = where
        placeFlip()
        card.place()
      }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }

  form.addEventListener('input', redraw)
  form.addEventListener('submit', (event) => event.preventDefault())
  $('close').addEventListener('click', () => dialog.close())


  const button = $<HTMLButtonElement>('download')
  const action = button.querySelector('span')!
  const downloadError = $<HTMLElement>('download-error')

  /** Draws one design off screen, so the preview (and the fields over it) is left alone. */
  function pictureOf(chosen: Design): Promise<Blob> {
    const output = document.createElement('canvas')
    render(output, chosen)
    return new Promise((resolve, reject) =>
      output.toBlob(async (blob) => {
        if (!blob) return reject(new Error('Could not draw the image'))
        const tagged = tagDpi(new Uint8Array(await blob.arrayBuffer()))
        resolve(new Blob([tagged], { type: 'image/png' }))
      }, 'image/png'),
    )
  }

  function save(blob: Blob, filename: string) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = filename
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
  }

  button.addEventListener('click', async () => {
    const current = design()
    const slug = name.trim().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').toLocaleLowerCase() || 'sky'
    const stem = `that-ones-you-${slug}`
    button.disabled = true
    downloadError.hidden = true
    try {
      if (current.format === 'stamp') {
        save(await pictureOf(current), `${stem}-stamp.png`)
      } else {
        // A postcard has two sides, so both go into one ZIP.
        const files = []
        for (const side of ['front', 'back'] as const) {
          const blob = await pictureOf({ ...current, side })
          files.push({ name: `${stem}-postcard-${side}.png`, data: new Uint8Array(await blob.arrayBuffer()) })
        }
        save(new Blob(zip(files), { type: 'application/zip' }), `${stem}-postcard.zip`)
      }
    } catch {
      downloadError.hidden = false
    } finally {
      button.disabled = false
    }
  })

  return async function open(forName: string, format: Design['format']) {
    name = forName
    form.querySelector<HTMLInputElement>(`input[name="format"][value="${format}"]`)!.checked = true
    // A font that cannot be fetched must not stop the studio opening.
    await loadFonts().catch(() => {})
    paintThumbnails()
    paintTile()
    show()
    dialog.focus({ preventScroll: true })
    redraw()
    followCard()
  }
}
