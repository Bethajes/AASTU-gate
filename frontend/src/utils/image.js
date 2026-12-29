export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp'
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024

const RESIZE_ABOVE_BYTES = 1.5 * 1024 * 1024
const MAX_SIDE = 1600

/** Returns a message when the file cannot be used as a photo, otherwise ''. */
export function photoProblem(file) {
  if (!file) return 'Choose a photo'
  if (!/\.(jpe?g|png|webp)$/i.test(file.name || '') || !PHOTO_ACCEPT.split(',').includes(file.type)) {
    return 'Use a JPG, PNG or WEBP image'
  }
  return ''
}

/**
 * Phone cameras produce photos of several megabytes. Shrinking them first makes
 * uploads quick on mobile data and keeps them below the server's 5 MB limit.
 * Falls back to the original file if the browser cannot decode it.
 */
export async function shrinkPhoto(file) {
  if (file.size <= RESIZE_ABOVE_BYTES || typeof createImageBitmap !== 'function') return file
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close?.()
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' })
  } catch {
    return file
  }
}
