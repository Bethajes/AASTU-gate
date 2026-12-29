import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import API from '../../api/axios'
import ActivityList from '../../components/student/ActivityList'
import Alert from '../../components/student/Alert'
import LaptopPhoto from '../../components/student/LaptopPhoto'
import PageHeader from '../../components/student/PageHeader'
import StatusBadge from '../../components/student/StatusBadge'

export default function SecurityView() {
  const [laptops, setLaptops] = useState([])
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchData = useCallback(
    () =>
      Promise.all([API.get('/laptops/my'), API.get('/laptops/my/activity')])
        .then(([laptopsRes, activityRes]) => {
          setLaptops(Array.isArray(laptopsRes.data) ? laptopsRes.data : [])
          setActivity(Array.isArray(activityRes.data) ? activityRes.data : [])
          setError('')
        })
        .catch((err) => setError(err.response?.data?.message || 'Your gate activity could not be loaded.'))
        .finally(() => setLoading(false)),
    []
  )

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const refresh = () => {
    setLoading(true)
    fetchData()
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-3">
        <PageHeader title="Gate activity" description="Where your laptops are and when they passed the gate." />
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="w-11 h-11 grid place-items-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-60 shrink-0"
          aria-label="Refresh"
        >
          <RefreshCw size={19} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {error && <Alert onRetry={refresh}>{error}</Alert>}

      {laptops.length > 0 && (
        <ul className="grid sm:grid-cols-2 gap-3">
          {laptops.map((laptop) => (
            <li key={laptop.id} className="flex items-center gap-3 p-3.5 bg-white border border-slate-200 rounded-2xl">
              <LaptopPhoto laptop={laptop} className="w-14 h-14" />
              <div className="min-w-0">
                <p className="font-bold text-slate-900 break-words">{laptop.brand} {laptop.model}</p>
                <p className="text-sm text-slate-600 mb-1">{laptop.is_in_campus ? 'On campus' : 'Off campus'}</p>
                <StatusBadge laptop={laptop} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <section>
        <h2 className="mb-2 text-lg font-bold text-slate-900">History</h2>
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {loading && !activity.length ? (
            <p className="px-5 py-8 text-center text-slate-600">Loading…</p>
          ) : (
            <ActivityList entries={activity} showGuard />
          )}
        </div>
      </section>
    </div>
  )
}
