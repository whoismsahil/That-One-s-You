/** The About page's section list: press one to go there, and it follows as you scroll. */
export function startSpy(page: HTMLElement) {
  const links = Array.from(page.querySelectorAll<HTMLButtonElement>('.spy button'))
  const targets = links.map((link) => page.querySelector<HTMLElement>(`#${link.dataset.to}`)!)
  const calm = matchMedia('(prefers-reduced-motion: reduce)')

  function mark() {
    // The current section is the last one to have passed a third of the way down.
    const line = page.clientHeight * 0.35
    let current = 0
    targets.forEach((target, i) => {
      if (target.getBoundingClientRect().top <= line) current = i
    })
    // The final sections may be too short to ever reach the line.
    if (page.scrollTop + page.clientHeight >= page.scrollHeight - 4) current = targets.length - 1
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'true')
      else link.removeAttribute('aria-current')
    })
  }

  links.forEach((link, i) =>
    link.addEventListener('click', () => targets[i].scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' })),
  )
  page.addEventListener('scroll', mark, { passive: true })
  return mark
}
