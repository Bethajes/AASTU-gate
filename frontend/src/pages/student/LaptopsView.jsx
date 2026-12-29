import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Filter, Laptop, Plus, Search, X } from 'lucide-react'
import API from '../../api/axios'
import LaptopCard from '../../components/student/LaptopCard'

const FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'ACTIVE', label: 'Active' },
  { id: 'LOST', label: 'Lost' },
  { id: 'STOLEN', label: 'Stolen' },
  { id: 'ON_CAMPUS', label: 'On Campus' },
  { id: 'OFF_CAMPUS', label: 'Off Campus' },
]

export default function LaptopsView() {
  const navigate = useNavigate()
  const location = useLocation()
  const [laptops, setLaptops] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState(location.state?.search || '')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [regeneratingId, setRegeneratingId] = useState(null)
  const [regeneratedById, setRegeneratedById] = useState({})
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [reportPanel, setReportPanel] = useState(null)
  const [reportComment, setReportComment] = useState('')
  const [reportSubmitting, setReportSubmitting] = useState(false)

  useEffect(() => {
    if (location.state?.search !== undefined) {
      setSearchQuery(location.state.search)
    }
  }, [location.state?.search, location.key])

  const fetchLaptops = useCallback(async () => {
    try {
      setLoading(true)
      const res = await API.get('/laptops/my')
      setLaptops(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your laptops.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLaptops()
  }, [fetchLaptops])

  const filteredLaptops = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return laptops.filter((laptop) => {
      const matchesQuery =
        !query ||
        [laptop.brand, laptop.model, laptop.serial_number, laptop.qr_code]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query))
      if (!matchesQuery) return false
      if (statusFilter === 'ALL') return true
      if (statusFilter === 'ACTIVE') return (laptop.security_status || 'ACTIVE') === 'ACTIVE'
      if (statusFilter === 'LOST') return laptop.security_status === 'LOST'
      if (statusFilter === 'STOLEN') return laptop.security_status === 'STOLEN'
      if (statusFilter === 'ON_CAMPUS') return Boolean(laptop.is_in_campus)
      if (statusFilter === 'OFF_CAMPUS') return !laptop.is_in_campus
      return true
    })
  }, [laptops, searchQuery, statusFilter])

  const handleRegenerate = async (id) => {
    if (!window.confirm('Are you sure you want to regenerate the QR code? The old one will become invalid.')) {
      return
    }
    try {
      setRegeneratingId(id)
      setError('')
      setSuccess('')
      const res = await API.post(`/laptops/${id}/regenerate-code`)
      setRegeneratedById((prev) => ({ ...prev, [id]: res.data }))
      setSuccess('QR code regenerated successfully!')
      await fetchLaptops()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to regenerate QR code.')
    } finally {
      setRegeneratingId(null)
    }
  }

  const openReportPanel = (laptop, status) => {
    setReportPanel({ laptop, status })
    setReportComment('')
    setError('')
    setSuccess('')
  }

  const closeReportPanel = () => {
    setReportPanel(null)
    setReportComment('')
  }

  const submitReport = async (e) => {
    e.preventDefault()
    if (!reportPanel || !reportComment.trim()) return
    const { laptop, status } = reportPanel
    setReportSubmitting(true)
    setError('')
    setSuccess('')
    try {
      if (status === 'FOUND') {
        await API.post(`/laptops/${laptop.id}/found`, { note: reportComment.trim() })
        setSuccess('Laptop marked active. Security staff have been notified that it was found.')
      } else {
        await API.post(`/laptops/${laptop.id}/report-security-status`, {
          status,
          reason: reportComment.trim(),
        })
        setSuccess(`${laptop.brand} ${laptop.model} marked as ${status.toLowerCase()}.`)
      }
      closeReportPanel()
      await fetchLaptops()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit report.')
    } finally {
      setReportSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-48 bg-gray-100 rounded-2xl"></div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">My Laptops</h1>
          <p className="text-sm text-gray-500">Manage your registered devices and security status</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/student/register')}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-aastu-blue text-white rounded-xl font-bold shadow-lg shadow-aastu-blue/20 hover:bg-blue-700 transition-all"
        >
          <Plus size={20} /> Register New Laptop
        </button>
      </div>

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-700 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 size={18} /> {success}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-sm font-medium flex items-center gap-2">
          <AlertTriangle size={18} /> {error}
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by brand, model, serial, or gate code..."
              className="w-full pl-10 pr-10 py-2.5 bg-white border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-aastu-blue/10 focus:border-aastu-blue/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-100 rounded-xl text-sm font-medium text-gray-500">
            <Filter size={16} />
            {filteredLaptops.length} of {laptops.length} device{laptops.length === 1 ? '' : 's'}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setStatusFilter(filter.id)}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                statusFilter === filter.id
                  ? 'bg-aastu-blue text-white border-aastu-blue'
                  : 'bg-white text-gray-500 border-gray-100 hover:border-aastu-blue/30 hover:text-aastu-blue'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {filteredLaptops.length > 0 ? (
          filteredLaptops.map((laptop) => (
            <div key={laptop.id} className="space-y-4">
              <LaptopCard
                laptop={laptop}
                onEdit={(item) => navigate('/student/register', { state: { edit: item } })}
                onRegenerate={handleRegenerate}
                onReport={openReportPanel}
                onFound={(item) => openReportPanel(item, 'FOUND')}
                regenerating={regeneratingId === laptop.id}
                regenerated={regeneratedById[laptop.id] || null}
              />

              {reportPanel?.laptop.id === laptop.id && (
                <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-6">
                  <div className="flex items-center gap-2 text-base font-bold text-gray-800 mb-4">
                    {reportPanel.status === 'FOUND' ? (
                      <>
                        <CheckCircle2 size={18} className="text-emerald-600" /> Found laptop? Notify security staff
                      </>
                    ) : (
                      <>
                        <AlertTriangle size={18} className="text-amber-600" /> Report as {reportPanel.status.toLowerCase()}
                      </>
                    )}
                  </div>
                  <form onSubmit={submitReport} className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        {reportPanel.status === 'FOUND' ? 'Comment for security staff' : 'Reason / description'}
                      </label>
                      <textarea
                        value={reportComment}
                        onChange={(e) => setReportComment(e.target.value)}
                        placeholder={
                          reportPanel.status === 'FOUND'
                            ? 'Where was it found? Add any details security staff should verify.'
                            : 'Describe what happened and where or when you last had it.'
                        }
                        rows={3}
                        required
                        className="w-full px-4 py-3 rounded-xl border border-amber-200 bg-white text-sm focus:outline-none focus:border-aastu-blue"
                      />
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={reportSubmitting || !reportComment.trim()}
                        className="px-5 py-2.5 bg-aastu-blue text-white rounded-xl font-bold text-sm hover:bg-blue-700 disabled:opacity-50 transition-all"
                      >
                        {reportSubmitting
                          ? 'Submitting…'
                          : reportPanel.status === 'FOUND'
                            ? 'Notify Security'
                            : 'Submit Report'}
                      </button>
                      <button
                        type="button"
                        onClick={closeReportPanel}
                        className="px-5 py-2.5 bg-white text-gray-600 border border-gray-200 rounded-xl font-bold text-sm hover:bg-gray-50 transition-all"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="bg-white p-20 rounded-3xl border border-dashed border-gray-200 text-center">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Laptop className="text-gray-200" size={40} />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">
              {searchQuery || statusFilter !== 'ALL' ? 'No Results Found' : 'No Laptops Found'}
            </h3>
            <p className="text-gray-500 text-sm max-w-sm mx-auto mb-8">
              {searchQuery
                ? `We couldn't find any laptops matching "${searchQuery}".`
                : statusFilter !== 'ALL'
                  ? 'No laptops match the selected filter. Try choosing another status.'
                  : "You haven't registered any laptops yet. Register your device to ensure campus security."}
            </p>
            {!searchQuery && statusFilter === 'ALL' && (
              <button
                type="button"
                onClick={() => navigate('/student/register')}
                className="px-8 py-3 bg-aastu-blue text-white rounded-xl font-bold shadow-lg shadow-aastu-blue/20"
              >
                Register First Laptop
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
