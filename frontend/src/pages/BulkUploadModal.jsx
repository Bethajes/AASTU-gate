import { useState, useRef } from 'react'
import API from '../api/axios'
import Alert from '../components/student/Alert'
import Modal from '../components/ui/Modal'
import { parseFile } from '../utils/parseStudentFile'

const ACCEPTED_TYPES = '.csv,.xlsx'

// ─── Pure import logic (exported for testing) ─────────────────────────────────

/**
 * Sends one POST /students request per valid row.
 * Returns { succeeded, failed, failedIds }.
 *
 * @param {object[]} rows - valid student rows from parseFile
 * @param {function} postFn - async (row) => void, throws on failure
 * @returns {Promise<{ succeeded: number, failed: number, failedIds: string[] }>}
 */
export async function importRows(rows, postFn) {
  let succeeded = 0
  const failedIds = []
  for (const row of rows) {
    try {
      await postFn(row)
      succeeded++
    } catch {
      failedIds.push(row.id)
    }
  }
  return { succeeded, failed: failedIds.length, failedIds }
}

// ─── BulkUploadModal ──────────────────────────────────────────────────────────

export default function BulkUploadModal({ onSuccess, onClose }) {
  const [step, setStep]         = useState('pick')   // 'pick' | 'preview' | 'summary'
  const [parsedRows, setParsedRows] = useState([])
  const [skipped, setSkipped]   = useState(0)
  const [parseError, setParseError] = useState(null)
  const [importing, setImporting]   = useState(false)
  const [summary, setSummary]   = useState(null)     // { succeeded, failed, failedIds }
  const fileInputRef = useRef(null)

  // ── Step 1: file selected ──────────────────────────────────────────────────

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const name = file.name.toLowerCase()
    if (!name.endsWith('.csv') && !name.endsWith('.xlsx')) {
      setParseError('Only .csv and .xlsx files are supported.')
      return
    }

    setParseError(null)
    try {
      const { rows, skipped: sk } = await parseFile(file)
      setParsedRows(rows)
      setSkipped(sk)
      setStep('preview')
    } catch {
      setParseError('Could not parse file. Check the format and try again.')
    }
  }

  // ── Step 2: confirm import ─────────────────────────────────────────────────

  const handleImport = async () => {
    setImporting(true)
    const result = await importRows(parsedRows, (row) => API.post('/students', row))
    setSummary(result)
    setStep('summary')
    setImporting(false)
    onSuccess()
  }

  // ── Step 3: reset ──────────────────────────────────────────────────────────

  const handleReset = () => {
    setParsedRows([])
    setSkipped(0)
    setParseError(null)
    setSummary(null)
    setStep('pick')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <Modal title="Import student list" onClose={onClose} busy={importing} maxWidth="sm:max-w-xl">
      <div>
        {/* ── Step: pick ── */}
        {step === 'pick' && (
          <div>
            <p className="text-slate-700 leading-relaxed mb-4">
              Upload a <strong>.csv</strong> or <strong>.xlsx</strong> file with columns:
              <code className="px-1.5 py-0.5 rounded bg-slate-100 text-sm break-words"> student_id, full_name, department, photo (optional)</code>
            </p>

            <label className="ui-btn ui-btn-primary cursor-pointer focus-within:ring-2" htmlFor="bulk-file-input">
              Choose File
            </label>
            <input
              id="bulk-file-input"
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_TYPES}
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Choose CSV or Excel file"
            />

            {parseError && (
              <div className="mt-4"><Alert>{parseError}</Alert></div>
            )}

            <div className="flex justify-end gap-2.5 mt-6">
              <button type="button" className="ui-btn ui-btn-plain" onClick={onClose}>Cancel</button>
            </div>
          </div>
        )}

        {/* ── Step: preview ── */}
        {step === 'preview' && (
          <div>
            <p className="text-slate-700 leading-relaxed mb-4">
              <strong>{parsedRows.length}</strong> row{parsedRows.length !== 1 ? 's' : ''} ready to import.
              {skipped > 0 && (
                <span className="text-amber-800"> {skipped} row{skipped !== 1 ? 's' : ''} skipped (missing required fields).</span>
              )}
            </p>

            {parsedRows.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      {['Student ID', 'Username', 'Full Name', 'Department', 'Photo'].map(h => (
                        <th key={h} className="text-left px-3 py-2 bg-slate-50 border-b border-slate-200 font-semibold whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {parsedRows.slice(0, 10).map((row, i) => (
                      <tr key={i} className="border-b border-slate-100">
                        <td className="px-3 py-2 whitespace-nowrap max-w-[180px] truncate">{row.id}</td>
                        <td className="px-3 py-2 whitespace-nowrap max-w-[180px] truncate">{row.username}</td>
                        <td className="px-3 py-2 whitespace-nowrap max-w-[180px] truncate">{row.name}</td>
                        <td className="px-3 py-2 whitespace-nowrap max-w-[180px] truncate">{row.department}</td>
                        <td className="px-3 py-2 whitespace-nowrap max-w-[180px] truncate">{row.photo || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {parsedRows.length > 10 && (
                  <p className="py-2 text-center text-sm text-slate-600">…and {parsedRows.length - 10} more rows</p>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2.5 mt-6">
              <button type="button" className="ui-btn ui-btn-plain" onClick={handleReset} disabled={importing}>Back</button>
              <button
                type="button" className="ui-btn ui-btn-primary"
                onClick={handleImport}
                disabled={importing || parsedRows.length === 0}
              >
                {importing ? 'Importing…' : `Import ${parsedRows.length} Student${parsedRows.length !== 1 ? 's' : ''}`}
              </button>
            </div>
          </div>
        )}

        {/* ── Step: summary ── */}
        {step === 'summary' && summary && (
          <div>
            <div className="p-4 mt-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1" role="status">
              <p>
                <strong>{summary.succeeded}</strong> student{summary.succeeded !== 1 ? 's' : ''} added
              </p>
              {summary.failed > 0 && (
                <>
                  <p>
                    <strong>{summary.failed}</strong> failed
                  </p>
                  <p className="text-sm text-slate-600 break-words">
                    Failed IDs: {summary.failedIds.join(', ')}
                  </p>
                </>
              )}
            </div>

            <div className="flex justify-end gap-2.5 mt-6">
              <button type="button" className="ui-btn ui-btn-primary" onClick={onClose}>Done</button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
