import { useEffect, useId, useRef, useState } from 'react'
import { Camera, RefreshCw, Trash2 } from 'lucide-react'
import { MAX_PHOTO_BYTES, PHOTO_ACCEPT, photoProblem, shrinkPhoto } from '../../utils/image'

/**
 * Photo field with preview. On phones the file dialog offers the camera and gallery.
 * `value` is the chosen File (or null); `existingUrl` is an already stored photo.
 */
export default function PhotoPicker({ label, value, onChange, existingUrl = null, alt = 'Laptop', disabled = false }) {
  const inputId = useId()
  const inputRef = useRef(null)
  const [preview, setPreview] = useState({ file: null, url: null })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => () => {
    if (preview.url) URL.revokeObjectURL(preview.url)
  }, [preview.url])

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const problem = photoProblem(file)
    if (problem) {
      setError(problem)
      return
    }

    setBusy(true)
    const ready = await shrinkPhoto(file)
    setBusy(false)
    if (ready.size > MAX_PHOTO_BYTES) {
      setError('The photo is larger than 5 MB. Choose a smaller one.')
      return
    }
    setError('')
    setPreview({ file: ready, url: URL.createObjectURL(ready) })
    onChange(ready)
  }

  const handleRemove = () => {
    setPreview({ file: null, url: null })
    setError('')
    onChange(null)
  }

  // Only trust the local preview while the parent still holds that same file.
  const src = value && preview.file === value ? preview.url : existingUrl
  const open = () => inputRef.current?.click()
  const actionClass =
    'min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-slate-300 bg-white text-sm font-semibold hover:bg-slate-50 disabled:opacity-50'

  return (
    <div>
      <label htmlFor={inputId} className="block mb-1.5 text-sm font-semibold text-slate-700">{label}</label>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={PHOTO_ACCEPT}
        onChange={handleFile}
        disabled={disabled || busy}
        className="sr-only"
        tabIndex={-1}
      />

      {src ? (
        <div className="rounded-xl border border-slate-300 overflow-hidden">
          <img src={src} alt={alt} className="w-full max-h-64 object-contain bg-slate-100" />
          <div className="flex flex-wrap gap-2 p-3 border-t border-slate-200">
            <button type="button" className={`${actionClass} text-aastu-blue`} onClick={open} disabled={disabled || busy}>
              <RefreshCw size={16} aria-hidden="true" /> Change photo
            </button>
            {value && (
              <button type="button" className={`${actionClass} text-rose-700`} onClick={handleRemove} disabled={disabled || busy}>
                <Trash2 size={16} aria-hidden="true" /> Remove
              </button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={open}
          disabled={disabled || busy}
          className="w-full min-h-[104px] flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-aastu-blue hover:bg-blue-50 disabled:opacity-60"
        >
          <Camera size={26} className="text-aastu-blue" aria-hidden="true" />
          <span className="font-semibold text-aastu-blue">{busy ? 'Preparing photo…' : 'Take or choose a photo'}</span>
          <span className="text-sm text-slate-500">JPG, PNG or WEBP</span>
        </button>
      )}

      {error && <p role="alert" className="mt-2 text-sm font-medium text-rose-700">{error}</p>}
    </div>
  )
}
