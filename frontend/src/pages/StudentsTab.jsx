import { useState, useEffect, useMemo, useCallback } from 'react'
import { Camera, FileSpreadsheet, Images, Laptop, Search, Trash2, User } from 'lucide-react'
import API from '../api/axios'
import Alert from '../components/student/Alert'
import ConfirmModal from '../components/ui/ConfirmModal'
import SafeImage from '../components/ui/SafeImage'
import Pagination from '../components/ui/Pagination'
import { buildPhotoUrl } from '../utils/photoUrl'
import StudentLaptopsPanel from './StudentLaptopsPanel'
import StudentPhotoModal from './StudentPhotoModal'

const PAGE_SIZE = 20

// ─── StudentsTab ──────────────────────────────────────────────────────────────

export default function StudentsTab({ onUploadFile, onUploadPhotos }) {
  const [students, setStudents]   = useState([])
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState(null)
  const [search, setSearch]       = useState('')
  const [page, setPage]           = useState(1)
  const [selected, setSelected]   = useState(new Set())
  const [deleting, setDeleting]   = useState(false)
  const [confirm, setConfirm]     = useState(null) // { ids: Set, message: string }
  const [photoStudent, setPhotoStudent] = useState(null)
  const [activeStudent, setActiveStudent] = useState(null) // student whose laptops panel is open

  const fetchStudents = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await API.get('/students')
      setStudents(Array.isArray(res.data) ? res.data : (res.data.students ?? []))
      setSelected(new Set())
    } catch (err) {
      setError(err?.response?.data?.message ?? 'Failed to load students.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchStudents() }, [fetchStudents])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    if (!q) return students
    return students.filter(s =>
      (s.student_id || s.id)?.toLowerCase().includes(q) ||
      s.username?.toLowerCase().includes(q) ||
      (s.full_name || s.name)?.toLowerCase().includes(q) ||
      s.department?.toLowerCase().includes(q)
    )
  }, [students, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const handleSearch = e => { setSearch(e.target.value); setPage(1) }

  // ── Selection helpers ──
  const toggleOne = id => setSelected(prev => {
    const next = new Set(prev)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  })

  const allPageIds    = paginated.map(s => s.id)
  const allPageChecked = allPageIds.length > 0 && allPageIds.every(id => selected.has(id))
  const somePageChecked = allPageIds.some(id => selected.has(id))

  const togglePage = () => {
    if (allPageChecked) {
      setSelected(prev => { const n = new Set(prev); allPageIds.forEach(id => n.delete(id)); return n })
    } else {
      setSelected(prev => { const n = new Set(prev); allPageIds.forEach(id => n.add(id)); return n })
    }
  }

  // ── Delete logic ──
  const executeDelete = async (ids) => {
    setDeleting(true)
    try {
      await Promise.all([...ids].map(id => API.delete(`/students/${encodeURIComponent(id)}`)))
      await fetchStudents()
    } catch (err) {
      setError(err?.response?.data?.message ?? 'Failed to delete student(s).')
    } finally {
      setDeleting(false)
      setConfirm(null)
    }
  }

  const askDeleteOne = (student) => {
    const name = student.full_name || student.name || student.id
    setConfirm({
      ids: new Set([student.id]),
      message: `Delete "${name}"? This cannot be undone.`,
    })
  }

  const askDeleteSelected = () => {
    setConfirm({
      ids: new Set(selected),
      message: `Delete ${selected.size} selected student${selected.size !== 1 ? 's' : ''}? This cannot be undone.`,
    })
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2.5 p-4 border-b border-slate-200">
        <div className="relative flex-1 basis-64">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <input
            className="ui-input !pl-10"
            type="search"
            placeholder="Student ID, name or department"
            value={search}
            onChange={handleSearch}
            aria-label="Search students"
          />
        </div>
        {onUploadFile && (
          <button type="button" className="ui-btn ui-btn-plain flex-1 sm:flex-none" onClick={onUploadFile}>
            <FileSpreadsheet size={17} aria-hidden="true" /> Import list
          </button>
        )}
        {onUploadPhotos && (
          <button type="button" className="ui-btn ui-btn-plain flex-1 sm:flex-none" onClick={onUploadPhotos}>
            <Images size={17} aria-hidden="true" /> Import photos
          </button>
        )}
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 bg-blue-50 border-b border-blue-100">
          <span className="text-sm font-semibold text-slate-700">{selected.size} selected</span>
          <div className="flex gap-2">
            <button type="button" className="ui-btn ui-btn-plain" onClick={() => setSelected(new Set())}>Clear</button>
            <button type="button" className="ui-btn ui-btn-danger" onClick={askDeleteSelected} disabled={deleting}>
              <Trash2 size={16} aria-hidden="true" /> Delete selected
            </button>
          </div>
        </div>
      )}

      {error && <div className="p-4"><Alert onRetry={fetchStudents}>{error}</Alert></div>}
      {loading && <p className="px-4 py-10 text-center text-slate-600">Loading students…</p>}
      {!loading && !error && students.length === 0 && (
        <p className="px-4 py-10 text-center text-slate-600">No students have been added yet.</p>
      )}
      {!loading && !error && students.length > 0 && filtered.length === 0 && (
        <p className="px-4 py-10 text-center text-slate-600">No results match your search.</p>
      )}

      {!loading && filtered.length > 0 && (
        <>
          <div className="table-wrapper">
            <table className="data-table student-table">
              <thead>
                <tr>
                  <th style={{ width: 44 }}>
                    <input
                      type="checkbox"
                      checked={allPageChecked}
                      ref={el => { if (el) el.indeterminate = somePageChecked && !allPageChecked }}
                      onChange={togglePage}
                      aria-label="Select all on this page"
                    />
                  </th>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Username</th>
                  <th>Department</th>
                  <th>Account</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {paginated.map(student => {
                  const name = student.full_name || student.name
                  return (
                    <tr key={student.id} className={selected.has(student.id) ? 'is-selected' : undefined}>
                      <td className="cell-check">
                        <input
                          type="checkbox"
                          checked={selected.has(student.id)}
                          onChange={() => toggleOne(student.id)}
                          aria-label={`Select ${name}`}
                        />
                      </td>
                      <td className="cell-main">
                        <div className="flex items-center gap-3">
                          <SafeImage
                            src={buildPhotoUrl(student.photo)}
                            className="w-11 h-11 rounded-lg object-cover bg-slate-100 shrink-0"
                            fallback={
                            <span className="w-11 h-11 rounded-lg grid place-items-center bg-slate-100 text-slate-500 shrink-0" title="No photo">
                              <User size={20} aria-hidden="true" />
                            </span>
                            }
                          />
                          <span className="font-semibold text-slate-800">{name}</span>
                        </div>
                      </td>
                      <td data-label="Student ID">{student.student_id || student.id}</td>
                      <td data-label="Username">{student.username}</td>
                      <td data-label="Department">{student.department}</td>
                      <td data-label="Account">
                        <span className={`badge ${student.isActivated ? 'badge-green' : 'badge-amber'}`}>
                          {student.isActivated ? 'Activated' : 'Not activated'}
                        </span>
                      </td>
                      <td className="cell-actions">
                        <div className="flex justify-end gap-1">
                          <button type="button" className="ui-icon-btn" onClick={() => setPhotoStudent(student)} title="Change photo" aria-label={`Change photo of ${name}`}>
                            <Camera size={19} />
                          </button>
                          <button type="button" className="ui-icon-btn" onClick={() => setActiveStudent(student)} title="Laptops" aria-label={`View laptops for ${name}`}>
                            <Laptop size={19} />
                          </button>
                          <button type="button" className="ui-icon-btn !text-rose-700" onClick={() => askDeleteOne(student)} disabled={deleting} title="Delete student" aria-label={`Delete ${name}`}>
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} total={filtered.length} pageSize={PAGE_SIZE} onPage={setPage} />
        </>
      )}

      {confirm && (
        <ConfirmModal
          title={confirm.ids.size === 1 ? 'Delete student' : 'Delete students'}
          message={confirm.message}
          busy={deleting}
          onConfirm={() => executeDelete(confirm.ids)}
          onCancel={() => setConfirm(null)}
        />
      )}
      {photoStudent && (
        <StudentPhotoModal student={photoStudent} onSuccess={fetchStudents} onClose={() => setPhotoStudent(null)} />
      )}
      {activeStudent && (
        <StudentLaptopsPanel student={activeStudent} onClose={() => setActiveStudent(null)} />
      )}
    </div>
  )
}
