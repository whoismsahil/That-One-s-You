/**
 * The opening: one star lights, a line runs from it to a second star, the label
 * rolls over, and the screen parts to show the sky. The drawing itself is in CSS,
 * so it plays before this script has loaded.
 */
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** Resolves as the screen starts to open, so the first animations are seen. */
export async function runLoader(loader: HTMLElement | null) {
  if (!loader) return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return loader.remove()

  // Long enough for the second star to light, never held up long by a slow font.
  await Promise.all([wait(1850), Promise.race([document.fonts.ready, wait(3500)])])
  loader.classList.add('done')
  await wait(550)
  loader.classList.add('open')
  setTimeout(() => loader.remove(), 900)
}
