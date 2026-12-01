export const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', (error) => reject(error))
    image.setAttribute('crossOrigin', 'anonymous')
    image.src = url
  })

export async function getCroppedImg(
  imageSrc: string,
  pixelCrop: { x: number; y: number; width: number; height: number },
  rotation = 0,
  flip = { horizontal: false, vertical: false }
): Promise<string | null> {
  const image = await createImage(imageSrc)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')

  if (!ctx) {
    return null
  }

  const bBoxWidth =
    Math.abs(Math.cos(rotation) * image.width) +
    Math.abs(Math.sin(rotation) * image.height)
  const bBoxHeight =
    Math.abs(Math.sin(rotation) * image.width) +
    Math.abs(Math.cos(rotation) * image.height)

  canvas.width = bBoxWidth
  canvas.height = bBoxHeight

  ctx.translate(bBoxWidth / 2, bBoxHeight / 2)
  ctx.rotate((rotation * Math.PI) / 180)
  ctx.scale(flip.horizontal ? -1 : 1, flip.vertical ? -1 : 1)
  ctx.translate(-image.width / 2, -image.height / 2)

  ctx.drawImage(image, 0, 0)

  const data = ctx.getImageData(
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height
  )

  const maxSize = 320
  const scale = Math.min(1, maxSize / Math.max(pixelCrop.width, pixelCrop.height))
  const outWidth = Math.max(1, Math.round(pixelCrop.width * scale))
  const outHeight = Math.max(1, Math.round(pixelCrop.height * scale))

  const outCanvas = document.createElement('canvas')
  outCanvas.width = outWidth
  outCanvas.height = outHeight
  const outCtx = outCanvas.getContext('2d')
  if (!outCtx) return canvas.toDataURL('image/jpeg', 0.85)

  canvas.width = pixelCrop.width
  canvas.height = pixelCrop.height

  ctx.putImageData(data, 0, 0)
  outCtx.drawImage(canvas, 0, 0, outWidth, outHeight)

  return outCanvas.toDataURL('image/jpeg', 0.85)
}
