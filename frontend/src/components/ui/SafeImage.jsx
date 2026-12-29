import { useState } from 'react'

/** An image that shows `fallback` when there is no source or the file is missing. */
export default function SafeImage({ src, fallback, alt = '', ...props }) {
  const [failedSrc, setFailedSrc] = useState(null)
  if (!src || failedSrc === src) return fallback
  return <img src={src} alt={alt} onError={() => setFailedSrc(src)} {...props} />
}
