/** A person's own picture as the stamp background. It never leaves the browser. */

export interface Photo {
  image: CanvasImageSource & { width: number; height: number }
  /** 1 fills the frame; higher crops in. */
  zoom: number
  /** Which part shows, from 0 (left or top) to 1 (right or bottom). */
  x: number
  y: number
  /** How much to darken it so the stars stay visible, 0 to 1. */
  dim: number
}

const LARGEST = 2400

/** Reads a chosen file, turned the right way up and no bigger than a stamp needs. */
export async function readPhoto(file: File): Promise<Photo['image']> {
  const full = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, LARGEST / Math.max(full.width, full.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(full.width * scale)
  canvas.height = Math.round(full.height * scale)
  canvas.getContext('2d')!.drawImage(full, 0, 0, canvas.width, canvas.height)
  full.close()
  return canvas
}

/** Fills the box with the photo, cropping whatever overflows. */
export function paintPhoto(ctx: CanvasRenderingContext2D, photo: Photo, x: number, y: number, w: number, h: number) {
  const { image } = photo
  const scale = Math.max(w / image.width, h / image.height) * photo.zoom
  const sw = w / scale
  const sh = h / scale
  ctx.drawImage(image, (image.width - sw) * photo.x, (image.height - sh) * photo.y, sw, sh, x, y, w, h)
  ctx.fillStyle = `rgba(4, 6, 20, ${photo.dim})`
  ctx.fillRect(x, y, w, h)
}
