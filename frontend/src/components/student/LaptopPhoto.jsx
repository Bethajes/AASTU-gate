import { useState } from 'react'
import { Laptop } from 'lucide-react'
import { buildPhotoUrl } from '../../utils/photoUrl'

export default function LaptopPhoto({ laptop, className = 'w-16 h-16' }) {
  const src = buildPhotoUrl(laptop.photo_url)
  const [failedSrc, setFailedSrc] = useState(null)

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => setFailedSrc(src)}
        className={`${className} rounded-xl object-cover bg-slate-100 shrink-0`}
      />
    )
  }
  return (
    <div className={`${className} rounded-xl bg-blue-50 text-aastu-blue grid place-items-center shrink-0`}>
      <Laptop size={26} aria-hidden="true" />
    </div>
  )
}
