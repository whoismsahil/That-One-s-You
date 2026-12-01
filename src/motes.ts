/** Slow floating dust. It does not react to the pointer. */

interface Mote {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  age: number
  color: string
}

const COLORS = ['#ffffff', '#cfdcff', '#ffe9bd']
const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)]

export function startMotes(canvas: HTMLCanvasElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const ctx = canvas.getContext('2d')!
  let width = 0
  let height = 0
  let ambient: Mote[] = []

  function resize() {
    const ratio = Math.min(devicePixelRatio, 2)
    width = innerWidth
    height = innerHeight
    canvas.width = width * ratio
    canvas.height = height * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ambient = Array.from({ length: Math.min(90, Math.round((width * height) / 16000)) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 2 + Math.random() * 6,
      vy: -1 - Math.random() * 3,
      size: 0.4 + Math.random() * 1.1,
      age: Math.random() * 20,
      color: pick(),
    }))
  }

  addEventListener('resize', resize)
  resize()

  let then = performance.now()
  function frame(now: number) {
    const dt = Math.min(0.05, (now - then) / 1000)
    then = now
    ctx.clearRect(0, 0, width, height)

    const draw = (mote: Mote, alpha: number) => {
      mote.x += mote.vx * dt
      mote.y += mote.vy * dt
      mote.age += dt
      ctx.fillStyle = mote.color
      ctx.globalAlpha = alpha * 0.18
      ctx.beginPath()
      ctx.arc(mote.x, mote.y, mote.size * 3.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = alpha
      ctx.beginPath()
      ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2)
      ctx.fill()
    }

    for (const mote of ambient) {
      draw(mote, 0.18 + 0.2 * (0.5 + 0.5 * Math.sin(mote.age * 0.9)))
      if (mote.x > width) mote.x = 0
      if (mote.y < 0) mote.y = height
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
