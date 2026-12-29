import { useState } from 'react'
import API from '../api/axios'
import Alert from '../components/student/Alert'
import Modal from '../components/ui/Modal'

export default function DeleteConfirmModal({ student, onSuccess, onClose }) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState(null)

  const handleConfirm = async () => {
    setDeleting(true)
    setError(null)
    try {
      await API.delete(`/students/${encodeURIComponent(student.id)}`)
      onSuccess(student.id)
      onClose()
    } catch (err) {
      setError(err?.response?.data?.message ?? 'Failed to delete student. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Modal title="Delete Student" onClose={onClose} busy={deleting}>
      <p className="text-slate-700 leading-relaxed">
        Are you sure you want to delete <strong>{student.name}</strong>
        {student.id ? ` (${student.id})` : ''}? This action cannot be undone.
      </p>
      {error && <div className="mt-4"><Alert>{error}</Alert></div>}
      <div className="grid grid-cols-2 gap-2.5 mt-5">
        <button type="button" className="ui-btn ui-btn-plain" onClick={onClose} disabled={deleting}>Cancel</button>
        <button type="button" className="ui-btn ui-btn-danger" onClick={handleConfirm} disabled={deleting}>
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </Modal>
  )
}
