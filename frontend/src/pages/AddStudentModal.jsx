import { useState, useMemo } from 'react'
import API from '../api/axios'
import { uploadStudentPhoto } from '../api/students'
import Alert from '../components/student/Alert'
import Modal from '../components/ui/Modal'
import PhotoPicker from '../components/ui/PhotoPicker'

export const REQUIRED_FIELDS = ['id', 'name', 'department']

function deriveUsername(studentId) {
  return String(studentId || '').trim().replace(/\//g, '')
}

export function validateStudentForm(data) {
  const errs = {}
  for (const field of REQUIRED_FIELDS) {
    if (!data[field] || data[field].trim() === '') {
      errs[field] = `${field.charAt(0).toUpperCase() + field.slice(1)} is required`
    }
  }
  return errs
}

export default function AddStudentModal({ onSuccess, onClose }) {
  const [form, setForm] = useState({ id: '', name: '', department: '' })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const [photo, setPhoto] = useState(null)

  const derivedUsername = useMemo(() => deriveUsername(form.id), [form.id])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: undefined }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setApiError(null)
    const errs = validateStudentForm(form)
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setSubmitting(true)
    try {
      const photoPath = photo ? await uploadStudentPhoto(photo) : null
      await API.post('/students', {
        id: form.id.trim(),
        name: form.name.trim(),
        department: form.department.trim(),
        ...(photoPath ? { photo: photoPath } : {}),
      })
      onSuccess()
      onClose()
    } catch (err) {
      if (err?.response?.status === 409) {
        setApiError('A student with this ID already exists')
      } else {
        setApiError(err?.response?.data?.message ?? 'Failed to add student.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal title="Add Student" onClose={onClose} busy={submitting}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {[
          { field: 'id', label: 'Student ID', placeholder: 'e.g. ETS0001/15' },
          { field: 'name', label: 'Full Name', placeholder: 'e.g. John Doe' },
          { field: 'department', label: 'Department', placeholder: 'e.g. Computer Science' },
        ].map(({ field, label, placeholder }) => (
          <div key={field}>
            <label htmlFor={`as-${field}`} className="ui-label">
              {label} <span className="text-rose-700">*</span>
            </label>
            <input
              id={`as-${field}`}
              name={field}
              value={form[field]}
              onChange={handleChange}
              placeholder={placeholder}
              autoComplete="off"
              className="ui-input"
              aria-invalid={!!errors[field]}
            />
            {errors[field] && <span className="ui-error" role="alert">{errors[field]}</span>}
          </div>
        ))}

        {derivedUsername && (
          <p className="text-sm text-slate-600">
            Username: <strong className="text-slate-800">{derivedUsername}</strong>
          </p>
        )}

        <PhotoPicker label="Student photo" alt="Student" value={photo} onChange={setPhoto} disabled={submitting} />

        {apiError && <Alert>{apiError}</Alert>}

        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" className="ui-btn ui-btn-plain" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" className="ui-btn ui-btn-primary" disabled={submitting}>
            {submitting ? 'Adding…' : 'Add Student'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
