import { useState } from 'react'
import { updateStudent, uploadStudentPhoto } from '../api/students'
import Alert from '../components/student/Alert'
import Modal from '../components/ui/Modal'
import PhotoPicker from '../components/ui/PhotoPicker'
import { buildPhotoUrl } from '../utils/photoUrl'

/** Lets the administration add or replace the photo guards compare at the gate. */
export default function StudentPhotoModal({ student, onSuccess, onClose }) {
  const [photo, setPhoto] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const name = student.full_name || student.name

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!photo) return
    setSaving(true)
    setError('')
    try {
      const path = await uploadStudentPhoto(photo)
      await updateStudent(student.id, { photo: path })
      onSuccess()
      onClose()
    } catch (err) {
      setError(err?.response?.data?.message ?? 'The photo could not be saved. Try again.')
      setSaving(false)
    }
  }

  return (
    <Modal title="Student photo" onClose={onClose} busy={saving}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <PhotoPicker
          label={`${name} (${student.student_id || student.id})`}
          alt={name}
          value={photo}
          onChange={setPhoto}
          existingUrl={buildPhotoUrl(student.photo)}
          disabled={saving}
        />
        {error && <Alert>{error}</Alert>}
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" className="ui-btn ui-btn-plain" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="ui-btn ui-btn-primary" disabled={saving || !photo}>
            {saving ? 'Saving…' : 'Save photo'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
