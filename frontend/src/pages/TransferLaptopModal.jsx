import { useState, useEffect, useMemo } from 'react'
import { X } from 'lucide-react'
import API from '../api/axios'
import Alert from '../components/student/Alert'
import Modal from '../components/ui/Modal'

const MAX_RESULTS = 30

/**
 * TransferLaptopModal
 *
 * Props:
 *   laptop    – current laptop object (id, brand, model, serial_number, owner_name, student_id)
 *   onClose   – called when the modal should close without a transfer
 *   onSuccess – called after a successful transfer
 *
 * Requirements: 2.1, 2.2, 2.3, 2.4
 */
export default function TransferLaptopModal({ laptop, onClose, onSuccess }) {
  const [students, setStudents]       = useState([])
  const [loadingStudents, setLoadingStudents] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [submitting, setSubmitting]   = useState(false)
  const [apiError, setApiError]       = useState(null)
  const [success, setSuccess]         = useState(false)

  // Fetch the full student list once on mount (Requirement 2.2)
  useEffect(() => {
    let cancelled = false
    setLoadingStudents(true)
    API.get('/students')
      .then(res => {
        if (!cancelled) setStudents(res.data?.students ?? [])
      })
      .catch(() => {
        if (!cancelled) setStudents([])
      })
      .finally(() => {
        if (!cancelled) setLoadingStudents(false)
      })
    return () => { cancelled = true }
  }, [])

  // Filter students by name or student ID (Requirement 2.2)
  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []
    return students.filter(s => {
      const name = (s.full_name ?? s.name ?? '').trim().toLowerCase()
      const sid  = (s.student_id ?? s.id ?? '').trim().toLowerCase()
      return name.includes(q) || sid.includes(q)
    })
  }, [students, searchQuery])

  const handleSelectStudent = (student) => {
    setSelectedStudent(student)
    setSearchQuery(student.full_name ?? student.name ?? '')
    setApiError(null)
  }

  // Execute the transfer (Requirement 2.3)
  const handleConfirm = async () => {
    if (!selectedStudent) return
    setSubmitting(true)
    setApiError(null)
    try {
      await API.post(`/laptops/${laptop.id}/transfer`, {
        targetStudentId: selectedStudent.student_id ?? selectedStudent.id,
      })
      setSuccess(true)
      onSuccess()
    } catch (err) {
      // Display error inline without closing the modal (Requirement 2.4)
      setApiError(err?.response?.data?.message ?? 'Transfer failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal title="Transfer Laptop" onClose={onClose} busy={submitting}>
      <div className="space-y-4">
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
          <p className="font-bold text-slate-900">{laptop.brand} {laptop.model}</p>
          <p className="text-sm text-slate-600 break-all">Serial {laptop.serial_number}</p>
          <p className="text-sm text-slate-600">
            Current owner: {laptop.owner_name}{laptop.student_id ? ` (${laptop.student_id})` : ''}
          </p>
        </div>

        {apiError && <Alert>{apiError}</Alert>}
        {success && <Alert tone="success">Laptop transferred successfully.</Alert>}

        {!success && (
          <>
            {selectedStudent ? (
              <div className="flex items-center gap-2 pl-4 pr-1 py-1.5 rounded-lg bg-blue-50 border border-blue-200">
                <p className="flex-1 text-sm">
                  New owner: <strong>{selectedStudent.full_name ?? selectedStudent.name}</strong>{' '}
                  ({selectedStudent.student_id ?? selectedStudent.id})
                </p>
                <button
                  type="button"
                  className="ui-icon-btn"
                  onClick={() => { setSelectedStudent(null); setSearchQuery('') }}
                  disabled={submitting}
                  aria-label="Clear selection"
                >
                  <X size={18} />
                </button>
              </div>
            ) : (
              <div>
                <label htmlFor="transfer-search" className="ui-label">Search for new owner</label>
                <input
                  id="transfer-search"
                  type="text"
                  value={searchQuery}
                  onChange={e => {
                    setSearchQuery(e.target.value)
                    setApiError(null)
                  }}
                  placeholder="Name or student ID"
                  className="ui-input"
                  autoComplete="off"
                  disabled={submitting}
                />
                {searchQuery.trim() && (
                  <div className="mt-2 max-h-56 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100" role="listbox" aria-label="Matching students">
                    {loadingStudents && <p className="px-4 py-3 text-sm text-slate-600">Loading students…</p>}
                    {!loadingStudents && filteredStudents.length === 0 && (
                      <p className="px-4 py-3 text-sm text-slate-600">No matching students found.</p>
                    )}
                    {!loadingStudents && filteredStudents.slice(0, MAX_RESULTS).map(student => {
                      const sid = student.student_id ?? student.id
                      return (
                        <button
                          key={sid}
                          type="button"
                          role="option"
                          aria-selected="false"
                          onClick={() => handleSelectStudent(student)}
                          className="w-full min-h-[46px] px-4 py-2 flex flex-wrap justify-between gap-x-3 text-left text-sm hover:bg-slate-50"
                        >
                          <span className="font-semibold">{student.full_name ?? student.name}</span>
                          <span className="text-slate-600">{sid}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button className="ui-btn ui-btn-plain" type="button" onClick={onClose} disabled={submitting}>Cancel</button>
              <button className="ui-btn ui-btn-primary" type="button" onClick={handleConfirm} disabled={!selectedStudent || submitting}>
                {submitting ? 'Transferring…' : 'Confirm Transfer'}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
