import { useRef, useState } from 'react'
import API from '../api/axios'
import Alert from '../components/student/Alert'
import Modal from '../components/ui/Modal'

const ACCEPTED_TYPES = '.zip'

export default function BulkPhotoUploadModal({ onSuccess, onClose }) {
  const [file, setFile] = useState(null)
  const [error, setError] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [summary, setSummary] = useState(null)
  const fileInputRef = useRef(null)

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0]
    setSummary(null)
    setError(null)
    if (!selected) return
    if (!selected.name.toLowerCase().endsWith('.zip')) {
      setFile(null)
      setError('Only .zip files are supported.')
      return
    }
    setFile(selected)
  }

  const handleUpload = async () => {
    if (!file) {
      setError('Choose a ZIP file first.')
      return
    }

    setUploading(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.append('photos', file)
      const res = await API.post('/students/photos', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setSummary(res.data)
      onSuccess()
    } catch (err) {
      setError(err?.response?.data?.message ?? 'Failed to upload student photos.')
    } finally {
      setUploading(false)
    }
  }

  const reset = () => {
    setFile(null)
    setError(null)
    setSummary(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <Modal title="Import student photos" onClose={onClose} busy={uploading} maxWidth="sm:max-w-xl">
      <div>
        <p className="text-slate-700 leading-relaxed mb-4">
          Upload a <strong>.zip</strong> containing image files named by username:
          <code className="px-1.5 py-0.5 rounded bg-slate-100 text-sm break-words"> ETS02315.jpg</code>
        </p>

        <label className="ui-btn ui-btn-primary cursor-pointer focus-within:ring-2" htmlFor="bulk-photo-input">
          Choose ZIP
        </label>
        <input
          id="bulk-photo-input"
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Choose student photo ZIP"
        />

        {file && <p className="mt-3 text-sm font-medium break-all">{file.name}</p>}
        {error && <div className="mt-4"><Alert>{error}</Alert></div>}

        {summary && (
          <div className="p-4 mt-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1" role="status">
            <p><strong>{summary.matched}</strong> photo{summary.matched !== 1 ? 's' : ''} matched and saved</p>
            <p>{summary.skippedUnmatched} unmatched, {summary.skippedNonImage} non-image, {summary.skippedDuplicate} duplicate, {summary.failed} failed</p>
            {summary.skipped?.length > 0 && (
              <p className="text-sm text-slate-600 break-words">
                First skipped: {summary.skipped.slice(0, 5).map(item => `${item.file} (${item.reason})`).join(', ')}
              </p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2.5 mt-6">
          <button type="button" className="ui-btn ui-btn-plain" onClick={summary ? reset : onClose} disabled={uploading}>
            {summary ? 'Upload Another' : 'Cancel'}
          </button>
          <button type="button" className="ui-btn ui-btn-primary" onClick={summary ? onClose : handleUpload} disabled={uploading || (!file && !summary)}>
            {summary ? 'Done' : uploading ? 'Uploading...' : 'Upload Photos'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
