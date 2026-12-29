import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import API from '../../api/axios'
import Alert from '../../components/student/Alert'
import GatePassModal from '../../components/student/GatePassModal'
import LaptopCard from '../../components/student/LaptopCard'
import PageHeader from '../../components/student/PageHeader'
import Modal from '../../components/ui/Modal'
import { needsAttention } from '../../utils/laptopStatus'

const FILTERS = [
  { id: 'ALL', label: 'All', test: () => true },
  { id: 'ON', label: 'On campus', test: (l) => Boolean(l.is_in_campus) },
  { id: 'OFF', label: 'Off campus', test: (l) => !l.is_in_campus },
  { id: 'ATTENTION', label: 'Needs attention', test: needsAttention },
]
// Search and filters only help once there are several laptops to go through.
const SHOW_FILTERS_FROM = 4

const primaryButton =
  'min-h-[48px] px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-aastu-blue text-white font-semibold hover:bg-blue-800 disabled:opacity-50'
const plainButton =
  'min-h-[48px] px-5 rounded-xl border border-slate-300 font-semibold hover:bg-slate-50 disabled:opacity-50'

export default function LaptopsView() {
  const navigate = useNavigate()
  const [laptops, setLaptops] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [filterId, setFilterId] = useState('ALL')
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [passId, setPassId] = useState(null)
  const [dialog, setDialog] = useState(null) // { type: 'report' | 'found' | 'regenerate', laptop }

  const fetchLaptops = useCallback(
    () =>
      API.get('/laptops/my')
        .then((res) => {
          setLaptops(Array.isArray(res.data) ? res.data : [])
          setError('')
        })
        .catch((err) => setError(err.response?.data?.message || 'Your laptops could not be loaded.'))
        .finally(() => setLoading(false)),
    []
  )

  useEffect(() => {
    fetchLaptops()
  }, [fetchLaptops])

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase()
    const filter = FILTERS.find((item) => item.id === filterId)
    return laptops.filter(
      (laptop) =>
        filter.test(laptop) &&
        (!text ||
          [`${laptop.brand} ${laptop.model}`, laptop.serial_number, laptop.qr_code].some((value) =>
            String(value || '').toLowerCase().includes(text)
          ))
    )
  }, [laptops, query, filterId])

  const openDialog = (type, laptop) => {
    setSuccess('')
    setDialog({ type, laptop })
  }

  const handleDone = async (message, { showPass = false } = {}) => {
    const { laptop } = dialog
    setDialog(null)
    await fetchLaptops()
    setSuccess(message)
    if (showPass) setPassId(laptop.id)
  }

  const passLaptop = laptops.find((laptop) => laptop.id === passId)

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse" aria-label="Loading">
        <div className="h-12 bg-slate-200 rounded-xl w-1/2" />
        <div className="h-60 bg-slate-200 rounded-2xl" />
        <div className="h-60 bg-slate-200 rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="My laptops"
        action={
          <Link to="/student/register" className={`${primaryButton} hidden sm:inline-flex`}>
            <Plus size={20} aria-hidden="true" /> Register a laptop
          </Link>
        }
      />

      {success && <Alert tone="success">{success}</Alert>}
      {error && <Alert onRetry={fetchLaptops}>{error}</Alert>}

      {laptops.length >= SHOW_FILTERS_FROM && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={19} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Brand, model, serial or gate number"
              aria-label="Search my laptops"
              className="w-full min-h-[48px] pl-11 pr-4 bg-white border border-slate-300 rounded-xl"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1 sm:mx-0 sm:px-0">
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={filterId === filter.id}
                onClick={() => setFilterId(filter.id)}
                className={`min-h-[42px] px-4 rounded-full border text-sm font-semibold whitespace-nowrap ${
                  filterId === filter.id
                    ? 'bg-aastu-blue border-aastu-blue text-white'
                    : 'bg-white border-slate-300 text-slate-700'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {visible.length > 0 ? (
        <div className="grid xl:grid-cols-2 gap-4 items-start">
          {visible.map((laptop) => (
            <LaptopCard
              key={laptop.id}
              laptop={laptop}
              onShowPass={(item) => setPassId(item.id)}
              onEdit={(item) => navigate('/student/register', { state: { edit: item } })}
              onRegenerate={(item) => openDialog('regenerate', item)}
              onReport={(item) => openDialog('report', item)}
              onFound={(item) => openDialog('found', item)}
            />
          ))}
        </div>
      ) : (
        !error && (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl px-6 py-10 text-center">
            <p className="font-semibold text-lg">
              {laptops.length ? 'No laptop matches' : 'You have not registered a laptop yet'}
            </p>
            <p className="text-slate-600 mt-1">
              {laptops.length
                ? 'Change the search or the filter.'
                : 'Register it once to get the QR code guards scan at the gate.'}
            </p>
            {!laptops.length && (
              <Link to="/student/register" className={`${primaryButton} mt-5`}>
                <Plus size={20} aria-hidden="true" /> Register a laptop
              </Link>
            )}
          </div>
        )
      )}

      {passLaptop && <GatePassModal laptop={passLaptop} onClose={() => setPassId(null)} />}
      {dialog?.type === 'regenerate' && (
        <RegenerateDialog laptop={dialog.laptop} onClose={() => setDialog(null)} onDone={handleDone} />
      )}
      {(dialog?.type === 'report' || dialog?.type === 'found') && (
        <ReportDialog
          laptop={dialog.laptop}
          found={dialog.type === 'found'}
          onClose={() => setDialog(null)}
          onDone={handleDone}
        />
      )}
    </div>
  )
}

function RegenerateDialog({ laptop, onClose, onDone }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleConfirm = async () => {
    setBusy(true)
    setError('')
    try {
      await API.post(`/laptops/${laptop.id}/regenerate-code`)
      await onDone('The laptop has a new gate number and QR code.', { showPass: true })
    } catch (err) {
      setError(err.response?.data?.message || 'The new code could not be created.')
      setBusy(false)
    }
  }

  return (
    <Modal title="Get a new code?" onClose={onClose} busy={busy}>
      <p className="text-slate-700 leading-relaxed">
        The current QR code and number of your {laptop.brand} {laptop.model} will stop working. If a printed
        code is stuck on the laptop, replace it.
      </p>
      {error && <div className="mt-4"><Alert>{error}</Alert></div>}
      <div className="grid grid-cols-2 gap-2.5 mt-5">
        <button type="button" onClick={onClose} disabled={busy} className={plainButton}>Cancel</button>
        <button type="button" onClick={handleConfirm} disabled={busy} className={primaryButton}>
          {busy ? 'Creating…' : 'Get new code'}
        </button>
      </div>
    </Modal>
  )
}

function ReportDialog({ laptop, found, onClose, onDone }) {
  const [status, setStatus] = useState('LOST')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const name = `${laptop.brand} ${laptop.model}`

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (found) {
        await API.post(`/laptops/${laptop.id}/found`, { note: comment.trim() })
        await onDone(`${name} is active again. Security has been told it was found.`)
      } else {
        await API.post(`/laptops/${laptop.id}/report-security-status`, { status, reason: comment.trim() })
        await onDone(`${name} is reported as ${status.toLowerCase()}. Security has been told.`)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'The report could not be sent.')
      setBusy(false)
    }
  }

  return (
    <Modal title={found ? 'Laptop found' : 'Report lost or stolen'} onClose={onClose} busy={busy}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-slate-700">
          {found ? `Security will be told that your ${name} was found.` : `Security will be told about your ${name}.`}
        </p>

        {!found && (
          <fieldset className="grid grid-cols-2 gap-2.5">
            <legend className="mb-1.5 text-sm font-semibold">What happened?</legend>
            {[
              { id: 'LOST', label: 'Lost' },
              { id: 'STOLEN', label: 'Stolen' },
            ].map((option) => (
              <label
                key={option.id}
                className={`min-h-[48px] flex items-center justify-center gap-2 rounded-xl border-2 font-semibold cursor-pointer ${
                  status === option.id ? 'border-aastu-blue bg-blue-50 text-aastu-blue' : 'border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="report-status"
                  value={option.id}
                  checked={status === option.id}
                  onChange={() => setStatus(option.id)}
                />
                {option.label}
              </label>
            ))}
          </fieldset>
        )}

        <div>
          <label htmlFor="report-comment" className="block mb-1.5 text-sm font-semibold">
            {found ? 'Where was it found?' : 'Where and when did you last have it?'}
          </label>
          <textarea
            id="report-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            required
            className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-white"
          />
        </div>

        {error && <Alert>{error}</Alert>}

        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onClose} disabled={busy} className={plainButton}>Cancel</button>
          <button type="submit" disabled={busy || !comment.trim()} className={primaryButton}>
            {busy ? 'Sending…' : found ? 'Mark as found' : 'Send report'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
