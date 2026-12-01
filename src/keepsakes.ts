/** The pictures on the About page: real postcards and stamps of the visitor's own sky. */
import { loadFonts, render, type Design, type ThemeName } from './card.ts'
import { couple } from './couple.ts'
import { displayName } from './myth.ts'
import { letters } from './sky.ts'

/** The typed name, or a stand-in before anything has been typed. */
export const keepsakeName = (typed: string) => (letters(typed).length ? (couple(typed) ? typed : displayName(typed)) : 'Sahil')

export async function drawKeepsakes(page: HTMLElement, typed: string) {
  await loadFonts().catch(() => {})
  const name = keepsakeName(typed)
  // The scrapbook page is dated the day it is opened.
  const date = page.querySelector('.notebook .date')
  if (date) date.textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  for (const canvas of page.querySelectorAll<HTMLCanvasElement>('canvas[data-keepsake]')) {
    const format = canvas.dataset.keepsake as Design['format']
    render(canvas, {
      format,
      name,
      theme: canvas.dataset.sky as ThemeName,
      layout: 'framed',
      story: false,
      side: 'front',
      to: '',
      address: '',
      from: '',
      postmark: true,
      width: 1200,
      height: 1500,
      perforation: 1,
      paper: '',
    })
    canvas.setAttribute('aria-label', `A ${format} of the constellation for ${name}`)
  }
}
