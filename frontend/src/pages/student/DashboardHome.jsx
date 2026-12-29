import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { AlertTriangle, ChevronRight, Plus, QrCode } from 'lucide-react'
import API from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import ActivityList from '../../components/student/ActivityList'
import Alert from '../../components/student/Alert'
import GatePassModal from '../../components/student/GatePassModal'
import LaptopPhoto from '../../components/student/LaptopPhoto'
import NotificationItem from '../../components/student/NotificationItem'
import StatusBadge from '../../components/student/StatusBadge'
import { laptopStatus, needsAttention } from '../../utils/laptopStatus'
import { loadPreferences } from '../../utils/studentPreferences'

// Passes that work at the gate come first.
const PASS_ORDER = { ok: 0, wait: 1, bad: 2 }
const byReadiness = (a, b) => PASS_ORDER[laptopStatus(a).tone] - PASS_ORDER[laptopStatus(b).tone]

function Section({ title, to, linkLabel, children }) {
  return (
    <section>
      <div className="flex items-center justify-between gap-3 mb-2">
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        {to && (
          <Link to={to} className="inline-flex items-center min-h-[44px] pl-3 text-sm font-semibold text-aastu-blue hover:underline">
            {linkLabel} <ChevronRight size={17} aria-hidden="true" />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

export default function DashboardHome() {
  const { user } = useAuth()
  const { socket } = useSocket()
  const { notifications } = useOutletContext()
  const [preferences] = useState(() => loadPreferences(user?.id))
  const [laptops, setLaptops] = useState([])
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [passLaptop, setPassLaptop] = useState(null)

  const fetchData = useCallback(
    () =>
      Promise.all([
        API.get('/laptops/my'),
        API.get('/laptops/my/activity').catch(() => ({ data: [] })),
      ])
        .then(([laptopsRes, activityRes]) => {
          setLaptops(Array.isArray(laptopsRes.data) ? [...laptopsRes.data].sort(byReadiness) : [])
          setActivity(Array.isArray(activityRes.data) ? activityRes.data : [])
          setError('')
        })
        .catch((err) => setError(err.response?.data?.message || 'Your laptops could not be loaded.'))
        .finally(() => setLoading(false)),
    []
  )

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    if (!socket) return undefined
    socket.on('notification:new', fetchData)
    return () => socket.off('notification:new', fetchData)
  }, [socket, fetchData])

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse" aria-label="Loading">
        <div className="h-16 bg-slate-200 rounded-xl w-2/3" />
        <div className="h-28 bg-slate-200 rounded-2xl" />
        <div className="h-28 bg-slate-200 rounded-2xl" />
        <div className="h-48 bg-slate-200 rounded-2xl" />
      </div>
    )
  }

  const alerts = laptops.filter(needsAttention)
  const latest = notifications.items.slice(0, 3)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">
          Hello, {user?.name?.split(' ')[0] || 'student'}
        </h1>
        <p className="text-slate-600">
          {[user?.studentId, user?.department].filter(Boolean).join(', ')}
        </p>
      </div>

      {error && <Alert onRetry={fetchData}>{error}</Alert>}

      {preferences.securityAlerts && alerts.length > 0 && (
        <Link
          to="/student/laptops"
          className="flex items-center gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900"
        >
          <AlertTriangle size={24} className="text-rose-700 shrink-0" aria-hidden="true" />
          <span className="flex-1">
            <span className="block font-bold">
              {alerts.length === 1
                ? `${alerts[0].brand} ${alerts[0].model} needs attention`
                : `${alerts.length} laptops need attention`}
            </span>
            <span className="block text-sm">Lost, stolen or blocked laptops cannot use the gate normally.</span>
          </span>
          <ChevronRight size={20} className="shrink-0" aria-hidden="true" />
        </Link>
      )}

      <div className="grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
        <div className="space-y-6">
          <Section
            title="Your gate passes"
            to={laptops.length ? '/student/laptops' : null}
            linkLabel="Manage"
          >
            {laptops.length > 0 ? (
              <ul className="space-y-3">
                {laptops.map((laptop) => (
                  <li key={laptop.id} className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:flex sm:items-center sm:gap-4">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <LaptopPhoto laptop={laptop} />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 break-words">{laptop.brand} {laptop.model}</p>
                        <p className="text-sm text-slate-600 mb-1">{laptop.is_in_campus ? 'On campus' : 'Off campus'}</p>
                        <StatusBadge laptop={laptop} />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPassLaptop(laptop)}
                      className="w-full sm:w-auto mt-3 sm:mt-0 min-h-[48px] px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-aastu-blue text-white font-semibold hover:bg-blue-800 shrink-0"
                    >
                      <QrCode size={20} aria-hidden="true" /> Show pass
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              !error && (
                <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-6 text-center">
                  <p className="font-semibold">You have not registered a laptop yet</p>
                  <p className="text-slate-600 mt-1 mb-4">Register it once to get the QR code guards scan at the gate.</p>
                  <Link
                    to="/student/register"
                    className="min-h-[48px] px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-aastu-blue text-white font-semibold hover:bg-blue-800"
                  >
                    <Plus size={20} aria-hidden="true" /> Register a laptop
                  </Link>
                </div>
              )
            )}
          </Section>

          {preferences.gateActivity && (
            <Section title="Recent gate activity" to={activity.length ? '/student/security' : null} linkLabel="See all">
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <ActivityList entries={activity.slice(0, 4)} />
              </div>
            </Section>
          )}
        </div>

        <Section title="Notifications" to={latest.length ? '/student/notifications' : null} linkLabel="See all">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
            {latest.length > 0 ? (
              latest.map((item) => <NotificationItem key={item.id} notification={item} />)
            ) : (
              <p className="px-5 py-8 text-center text-slate-600">Nothing new.</p>
            )}
          </div>
        </Section>
      </div>

      {passLaptop && <GatePassModal laptop={passLaptop} onClose={() => setPassLaptop(null)} />}
    </div>
  )
}
