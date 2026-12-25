// Turns any photo the browser can read (plus HEIC and TIFF) into a small web image,
// so the original file size does not matter
export async function prepareImage(file) {
  if (/\.(gif|svg)$/i.test(file.name)) return file // keep animation and vectors

  let source = file
  if (/\.(heic|heif)$/i.test(file.name)) {
    const { default: heic2any } = await import('heic2any')
    source = await heic2any({ blob: file, toType: 'image/jpeg' })
  } else if (/\.tiff?$/i.test(file.name)) {
    const UTIF = (await import('utif')).default
    const buf = await file.arrayBuffer()
    const [page] = UTIF.decode(buf)
    UTIF.decodeImage(buf, page)
    const c = new OffscreenCanvas(page.width, page.height)
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(UTIF.toRGBA8(page)), page.width, page.height), 0, 0)
    source = await c.convertToBlob()
  }

  const img = await createImageBitmap(source)
  const scale = Math.min(1, 2000 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise(done => canvas.toBlob(done, 'image/webp', 0.85))
  const ext = blob.type.split('/')[1]
  return new File([blob], `cover.${ext}`, { type: blob.type })
}
