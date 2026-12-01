/** Each hover over the wordmark plays one of several animations, never the same twice running. */

export const EFFECTS = ['light-up', 'twinkle', 'flip', 'scatter', 'comet', 'drop', 'orbit', 'decode'] as const

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789*+✦·'
const random = (spread: number) => (Math.random() - 0.5) * 2 * spread

export function startWordmark(brand: HTMLElement) {
  const letters = Array.from(brand.querySelectorAll<HTMLElement>('i'))
  const original = letters.map((letter) => letter.textContent!)
  let last = ''
  let timer = 0

  function restore() {
    clearInterval(timer)
    letters.forEach((letter, i) => (letter.textContent = original[i]))
  }

  /** Letters flicker through random characters and settle from left to right. */
  function decode() {
    let step = 0
    timer = window.setInterval(() => {
      step++
      letters.forEach((letter, i) => {
        letter.textContent = step > i + 4 ? original[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
      })
      if (step > letters.length + 4) restore()
    }, 55)
  }

  function play() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const choices = EFFECTS.filter((effect) => effect !== last)
    last = choices[Math.floor(Math.random() * choices.length)]

    restore()
    delete brand.dataset.effect
    // Give every letter fresh randomness, then restart the animation.
    letters.forEach((letter) => {
      letter.style.setProperty('--dx', `${random(10).toFixed(1)}px`)
      letter.style.setProperty('--dy', `${random(10).toFixed(1)}px`)
      letter.style.setProperty('--turn', `${random(70).toFixed(0)}deg`)
      letter.style.setProperty('--wait', `${(Math.random() * 450).toFixed(0)}ms`)
    })
    void brand.offsetWidth
    brand.dataset.effect = last
    if (last === 'decode') decode()
  }

  brand.addEventListener('pointerenter', play)
  // Touch screens have no hover, so a tap plays it too.
  brand.addEventListener('click', play)
}
