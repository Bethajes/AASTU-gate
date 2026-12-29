import { useState, useEffect, useCallback } from 'react'
import { ArrowRightLeft, Camera, History, Laptop, Plus, Trash2 } from 'lucide-react'
import API from '../api/axios'
import Alert from '../components/student/Alert'
import ConfirmModal from '../components/ui/ConfirmModal'
import Modal from '../components/ui/Modal'
import SafeImage from '../components/ui/SafeImage'
import PhotoPicker from '../components/ui/PhotoPicker'
import { PHOTO_ACCEPT, photoProblem, shrinkPhoto } from '../utils/image'
import { buildPhotoUrl } from '../utils/photoUrl'
import { formatDateTime } from '../utils/time'
import TransferLaptopModal from './TransferLaptopModal'

const STATUS = {
  VERIFIED: { badge: 'badge-green', label: 'Verified' },
  PENDING: { badge: 'badge-amber', label: 'Not verified' },
  BLOCKED: { badge: 'badge-red', label: 'Blocked' },
}

// ─── Register Laptop Form ─────────────────────────────────────────────────────

function RegisterLaptopForm({ studentId, onSuccess, onCancel }) {
  const [form, setForm]         = useState({ serialNumber: '', brand: '', model: '' })
  const [photo, setPhoto]       = useState(null)
  const [errors, setErrors]     = useState({})
  const [apiError, setApiError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const handleChange = e => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: undefined }))
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setApiError(null)
    const errs = {}
    if (!form.serialNumber.trim()) errs.serialNumber = 'Serial number is required'
    if (!form.brand.trim())        errs.brand        = 'Brand is required'
    if (!form.model.trim())        errs.model        = 'Model is required'
    if (Object.keys(errs).length) { setErrors(errs); return }

    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('studentId',    studentId)
      fd.append('serialNumber', form.serialNumber.trim())
      fd.append('brand',        form.brand.trim())
      fd.append('model',        form.model.trim())
      if (photo) fd.append('photo', photo)

      await API.post('/laptops/admin-register', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      onSuccess()
    } catch (err) {
      setApiError(err?.response?.data?.message ?? 'Failed to register laptop.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 p-4 rounded-xl border border-slate-200 bg-slate-50">
      {[
        { name: 'brand', label: 'Brand', placeholder: 'e.g. Dell' },
        { name: 'model', label: 'Model', placeholder: 'e.g. XPS 15' },
        { name: 'serialNumber', label: 'Serial number', placeholder: 'e.g. SN123456' },
      ].map(({ name, label, placeholder }) => (
        <div key={name}>
          <label htmlFor={`admin-laptop-${name}`} className="ui-label">
            {label} <span className="text-rose-700">*</span>
          </label>
          <input
            id={`admin-laptop-${name}`}
            name={name}
            value={form[name]}
            onChange={handleChange}
            placeholder={placeholder}
            autoComplete="off"
            className="ui-input"
            aria-invalid={!!errors[name]}
          />
          {errors[name] && <span className="ui-error" role="alert">{errors[name]}</span>}
        </div>
      ))}
      <PhotoPicker label="Laptop photo" value={photo} onChange={setPhoto} disabled={submitting} />
      {apiError && <Alert>{apiError}</Alert>}
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" className="ui-btn ui-btn-plain" onClick={onCancel} disabled={submitting}>Cancel</button>
        <button type="submit" className="ui-btn ui-btn-primary" disabled={submitting}>
          {submitting ? 'Registering…' : 'Register laptop'}
        </button>
      </div>
    </form>
  )
}

// ─── StudentLaptopsPanel ──────────────────────────────────────────────────────

export default function StudentLaptopsPanel({ student, onClose }) {
  const [laptops, setLaptops]         = useState([])
  const [loading, setLoading]         = useState(false)
  const [error, setError]             = useState(null)
  const [showRegForm, setShowRegForm] = useState(false)
  const [confirmId, setConfirmId]     = useState(null)
  const [deleting, setDeleting]       = useState(false)
  const [uploadingPhotoId, setUploadingPhotoId] = useState(null)
  const [transferLaptop, setTransferLaptop] = useState(null)
  const [historyLaptopId, setHistoryLaptopId] = useState(null)
  const [transferLogs, setTransferLogs] = useState({})
  const [loadingHistory, setLoadingHistory] = useState(null)

  const studentId = student.student_id || student.id
  const studentName = student.full_name || student.name

  const fetchLaptops = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await API.get(`/laptops/by-student/${encodeURIComponent(studentId)}`)
      setLaptops(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      setError(err?.response?.data?.message ?? 'Failed to load laptops.')
    } finally {
      setLoading(false)
    }
  }, [studentId])

  useEffect(() => { fetchLaptops() }, [fetchLaptops])

  const toggleHistory = async (laptopId) => {
    if (historyLaptopId === laptopId) {
      setHistoryLaptopId(null)
      return
    }
    setHistoryLaptopId(laptopId)
    if (transferLogs[laptopId]) return // already fetched
    setLoadingHistory(laptopId)
    try {
      const res = await API.get(`/laptops/${laptopId}/transfer-logs`)
      setTransferLogs(prev => ({ ...prev, [laptopId]: Array.isArray(res.data) ? res.data : [] }))
    } catch {
      setTransferLogs(prev => ({ ...prev, [laptopId]: [] }))
    } finally {
      setLoadingHistory(null)
    }
  }

  const handleDelete = async () => {
    if (!confirmId) return
    setDeleting(true)
    try {
      await API.delete(`/laptops/${confirmId}`)
      setConfirmId(null)
      await fetchLaptops()
    } catch (err) {
      setError(err?.response?.data?.message ?? 'Failed to delete laptop.')
      setConfirmId(null)
    } finally {
      setDeleting(false)
    }
  }

  const handlePhotoUpload = async (laptopId, file) => {
    if (!file) return
    const problem = photoProblem(file)
    if (problem) {
      setError(problem)
      return
    }
    setUploadingPhotoId(laptopId)
    try {
      const fd = new FormData()
      fd.append('photo', await shrinkPhoto(file))
      await API.post(`/laptops/${laptopId}/admin-update-photo`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      await fetchLaptops()
    } catch (err) {
      setError(err?.response?.data?.message ?? 'Failed to upload photo.')
    } finally {
      setUploadingPhotoId(null)
    }
  }

  // Dialogs stack on top of each other, so only one of them is open at a time.
  if (transferLaptop) {
    return (
      <TransferLaptopModal
        laptop={transferLaptop}
        onClose={() => setTransferLaptop(null)}
        onSuccess={() => { setTransferLaptop(null); fetchLaptops() }}
      />
    )
  }

  if (confirmId) {
    return (
      <ConfirmModal
        title="Delete laptop"
        message="Delete this laptop? Its gate records stay but are no longer linked to it. This cannot be undone."
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />
    )
  }

  return (
    <Modal title="Laptops" onClose={onClose} maxWidth="sm:max-w-xl">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold text-slate-900">{studentName}</p>
            <p className="text-sm text-slate-600">{studentId}</p>
          </div>
          {!showRegForm && (
            <button type="button" className="ui-btn ui-btn-primary" onClick={() => setShowRegForm(true)}>
              <Plus size={17} aria-hidden="true" /> Register laptop
            </button>
          )}
        </div>

        {showRegForm && (
          <RegisterLaptopForm
            studentId={studentId}
            onSuccess={() => { setShowRegForm(false); fetchLaptops() }}
            onCancel={() => setShowRegForm(false)}
          />
        )}

        {error && <Alert onRetry={fetchLaptops}>{error}</Alert>}
        {loading && <p className="py-8 text-center text-slate-600">Loading laptops…</p>}
        {!loading && !error && laptops.length === 0 && (
          <p className="py-8 text-center text-slate-600">No laptops registered for this student.</p>
        )}

        {!loading && laptops.length > 0 && (
          <ul className="space-y-3">
            {laptops.map(laptop => {
              const status = STATUS[laptop.verification_status] ?? STATUS.PENDING
              const photo = buildPhotoUrl(laptop.photo_url)
              const name = `${laptop.brand} ${laptop.model}`
              const uploading = uploadingPhotoId === laptop.id
              const logs = transferLogs[laptop.id]
              return (
                <li key={laptop.id} className="border border-slate-200 rounded-xl">
                  <div className="flex items-start gap-3 p-3.5">
                    <SafeImage
                      src={photo}
                      className="w-16 h-16 rounded-lg object-cover bg-slate-100 shrink-0"
                      fallback={
                      <span className="w-16 h-16 rounded-lg grid place-items-center bg-slate-100 text-slate-500 shrink-0">
                        <Laptop size={24} aria-hidden="true" />
                      </span>
                      }
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 break-words">{name}</p>
                      <p className="text-sm text-slate-600 break-all">Serial {laptop.serial_number}</p>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <span className={`badge ${status.badge}`}>{status.label}</span>
                        <span className="badge badge-slate">{laptop.is_in_campus ? 'On campus' : 'Off campus'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 px-1.5 py-1 border-t border-slate-100">
                    <label className="ui-btn !px-1 !gap-1 !flex-col sm:!flex-row py-1.5 text-slate-700 hover:bg-slate-100 cursor-pointer">
                      <Camera size={17} aria-hidden="true" /> {uploading ? 'Saving…' : 'Photo'}
                      <input
                        type="file"
                        accept={PHOTO_ACCEPT}
                        className="sr-only"
                        disabled={uploading}
                        aria-label={`Change photo of ${name}`}
                        onChange={e => handlePhotoUpload(laptop.id, e.target.files?.[0])}
                      />
                    </label>
                    <button type="button" className="ui-btn !px-1 !gap-1 !flex-col sm:!flex-row py-1.5 text-slate-700 hover:bg-slate-100" onClick={() => toggleHistory(laptop.id)} aria-expanded={historyLaptopId === laptop.id}>
                      <History size={17} aria-hidden="true" /> History
                    </button>
                    <button type="button" className="ui-btn !px-1 !gap-1 !flex-col sm:!flex-row py-1.5 text-slate-700 hover:bg-slate-100" onClick={() => setTransferLaptop(laptop)}>
                      <ArrowRightLeft size={17} aria-hidden="true" /> Transfer
                    </button>
                    <button type="button" className="ui-btn !px-1 !gap-1 !flex-col sm:!flex-row py-1.5 text-rose-700 hover:bg-rose-50" onClick={() => setConfirmId(laptop.id)}>
                      <Trash2 size={16} aria-hidden="true" /> Delete
                    </button>
                  </div>

                  {historyLaptopId === laptop.id && (
                    <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 rounded-b-xl text-sm text-slate-700">
                      {loadingHistory === laptop.id && <p>Loading…</p>}
                      {logs?.length === 0 && <p>This laptop has never been transferred.</p>}
                      <ul className="space-y-3">
                        {logs?.map(log => (
                          <li key={log.id}>
                            <p>
                              From <strong>{log.from_owner_name}</strong> ({log.from_student_id}) to{' '}
                              <strong>{log.to_owner_name}</strong> ({log.to_student_id})
                            </p>
                            <p className="text-slate-600">
                              {formatDateTime(log.transferred_at)}, by {log.transferred_by_name}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Modal>
  )
}
