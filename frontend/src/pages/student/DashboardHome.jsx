import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Laptop,
  MapPin,
  Plus,
  ShieldCheck,
} from 'lucide-react'
import API from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { buildPhotoUrl } from '../../utils/photoUrl'
import { formatDateTime, formatRelativeTime } from '../../utils/time'
import WelcomeCard from '../../components/student/WelcomeCard'
import StatCard from '../../components/student/StatCard'
import NotificationItem from '../../components/student/NotificationItem'

const mapNotification = (notification) => ({
  id: notification.id,
  type: notification.type,
  title: notification.title,
  message: notification.body || notification.message || '',
  time: formatRelativeTime(notification.createdAt),
  unread: !notification.isRead,
})

export default function DashboardHome() {
  const { user } = useAuth()
  const { socket } = useSocket()
  const navigate = useNavigate()
  const [laptops, setLaptops] = useState([])
  const [notifications, setNotifications] = useState([])
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchData = useCallback(async () => {
    try {
      setError('')
      const [laptopsRes, notificationsRes, activityRes] = await Promise.all([
        API.get('/laptops/my'),
        API.get('/laptops/my/notifications').catch(() => ({ data: [] })),
        API.get('/laptops/my/activity').catch(() => ({ data: [] })),
      ])
      setLaptops(Array.isArray(laptopsRes.data) ? laptopsRes.data : [])
      setNotifications(Array.isArray(notificationsRes.data) ? notificationsRes.data : [])
      setActivity(Array.isArray(activityRes.data) ? activityRes.data : [])
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load your dashboard right now.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    if (!socket) return undefined
    const handleUpdate = () => fetchData()
    socket.on('notification:new', handleUpdate)
    return () => socket.off('notification:new', handleUpdate)
  }, [socket, fetchData])

  const summary = useMemo(() => {
    const verified = laptops.filter((laptop) => laptop.verification_status === 'VERIFIED').length
    const onCampus = laptops.filter((laptop) => laptop.is_in_campus).length
    const alerts = laptops.filter(
      (laptop) =>
        ['LOST', 'STOLEN'].includes(laptop.security_status) ||
        laptop.verification_status === 'BLOCKED'
    ).length
    return { total: laptops.length, verified, onCampus, alerts }
  }, [laptops])

  const previewNotifications = useMemo(
    () => notifications.slice(0, 4).map(mapNotification),
    [notifications]
  )

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-64 bg-gray-100 rounded-3xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-32 bg-gray-100 rounded-2xl"></div>
          ))}
        </div>
        <div className="h-96 bg-gray-100 rounded-3xl"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8 pb-12">
      <WelcomeCard user={user} laptops={laptops} onNavigate={() => navigate('/student/laptops')} />

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-5 py-4 rounded-2xl flex items-center justify-between gap-4">
          <span className="text-sm font-medium">{error}</span>
          <button
            type="button"
            onClick={fetchData}
            className="px-4 py-2 bg-white border border-rose-200 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all"
          >
            Retry
          </button>
        </div>
      )}

      {summary.alerts > 0 && (
        <div className="bg-rose-50 border border-rose-200 p-6 rounded-3xl flex flex-col sm:flex-row sm:items-center gap-4 text-rose-800 shadow-sm">
          <div className="w-12 h-12 bg-rose-100 rounded-2xl flex items-center justify-center shrink-0">
            <AlertTriangle className="text-rose-600" size={24} />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-lg leading-tight">Security attention required</h3>
            <p className="text-sm opacity-80 mt-1">
              {summary.alerts} registered device{summary.alerts !== 1 ? 's are' : ' is'} marked lost,
              stolen, or blocked. Review the device status and contact campus security if needed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/laptops')}
            className="px-4 py-2 bg-rose-600 text-white rounded-xl font-bold text-xs hover:bg-rose-700 transition-all"
          >
            Review Devices
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <button
          type="button"
          onClick={() => navigate('/student/laptops')}
          className="text-left w-full"
        >
          <StatCard
            title="Registered Laptops"
            value={summary.total}
            subtext="Devices"
            icon={Laptop}
            color="blue"
          />
        </button>
        <button
          type="button"
          onClick={() => navigate('/student/security')}
          className="text-left w-full"
        >
          <StatCard
            title="Verified Devices"
            value={summary.verified}
            subtext="Gate approved"
            icon={ShieldCheck}
            color="green"
          />
        </button>
        <button
          type="button"
          onClick={() => navigate('/student/security')}
          className="text-left w-full"
        >
          <StatCard
            title="On Campus"
            value={summary.onCampus}
            subtext="Currently inside"
            icon={MapPin}
            color="indigo"
          />
        </button>
        <button
          type="button"
          onClick={() => navigate('/student/laptops')}
          className="text-left w-full"
        >
          <StatCard
            title="Security Alerts"
            value={summary.alerts}
            subtext="Needs attention"
            icon={AlertTriangle}
            color={summary.alerts > 0 ? 'red' : 'gold'}
          />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">My Laptops</h2>
              <button
                type="button"
                onClick={() => navigate('/student/laptops')}
                className="text-sm font-bold text-aastu-blue flex items-center gap-2 hover:gap-3 transition-all"
              >
                Manage All <ArrowRight size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {laptops.length > 0 ? (
                laptops.slice(0, 2).map((laptop) => {
                  const hasAlert = ['LOST', 'STOLEN'].includes(laptop.security_status)
                  return (
                    <div
                      key={laptop.id}
                      className="bg-white p-4 rounded-2xl border border-gray-100 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        {laptop.photo_url ? (
                          <img
                            src={buildPhotoUrl(laptop.photo_url)}
                            alt={laptop.brand}
                            className="w-12 h-12 rounded-xl object-cover bg-gray-50 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center shrink-0">
                            <Laptop className="text-aastu-blue" size={24} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="font-bold text-gray-800 text-sm truncate">
                            {laptop.brand} {laptop.model}
                          </h4>
                          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider truncate">
                            {laptop.serial_number}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            hasAlert
                              ? 'bg-rose-50 text-rose-600'
                              : laptop.verification_status === 'VERIFIED'
                                ? 'bg-emerald-50 text-emerald-600'
                                : 'bg-amber-50 text-amber-600'
                          }`}
                        >
                          {hasAlert ? laptop.security_status : laptop.verification_status}
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate('/student/laptops')}
                          className="p-2 text-gray-400 hover:text-aastu-blue hover:bg-gray-50 rounded-lg transition-all"
                          aria-label={`Open ${laptop.brand} ${laptop.model}`}
                        >
                          <ArrowRight size={18} />
                        </button>
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="bg-white p-8 rounded-2xl border border-dashed border-gray-200 text-center">
                  <p className="text-gray-400 text-sm mb-4">No laptops registered yet.</p>
                  <button
                    type="button"
                    onClick={() => navigate('/student/register')}
                    className="text-aastu-blue font-bold text-sm flex items-center gap-2 mx-auto"
                  >
                    <Plus size={16} /> Register New Laptop
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">Recent Gate Activity</h2>
              <button
                type="button"
                onClick={() => navigate('/student/security')}
                className="text-sm font-bold text-aastu-blue flex items-center gap-2 hover:gap-3 transition-all"
              >
                Security Status <ArrowRight size={16} />
              </button>
            </div>

            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
              {activity.length > 0 ? (
                <div className="divide-y divide-gray-50">
                  {activity.slice(0, 4).map((entry) => (
                    <div key={entry.id} className="p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            entry.action === 'ENTRY'
                              ? 'bg-emerald-50 text-emerald-600'
                              : entry.action === 'EXIT'
                                ? 'bg-blue-50 text-blue-600'
                                : 'bg-rose-50 text-rose-600'
                          }`}
                        >
                          {entry.action === 'ENTRY' ? (
                            <Activity size={18} />
                          ) : entry.action === 'EXIT' ? (
                            <CheckCircle2 size={18} />
                          ) : (
                            <AlertTriangle size={18} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-gray-800 truncate">
                            {entry.brand} {entry.model}
                            <span className="ml-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                              {entry.action}
                            </span>
                          </p>
                          <p className="text-xs text-gray-400 flex items-center gap-1.5 mt-0.5">
                            <Clock size={12} /> {formatDateTime(entry.scanned_at)}
                            {entry.scanned_by_name ? ` · ${entry.scanned_by_name}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider shrink-0">
                        {entry.scan_type || 'GATE'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <p className="text-gray-400 text-sm">No gate activity recorded for your laptops yet.</p>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="space-y-8">
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">Notifications</h2>
              <button
                type="button"
                onClick={() => navigate('/student/notifications')}
                className="text-xs font-bold text-aastu-blue uppercase tracking-widest hover:underline"
              >
                View All
              </button>
            </div>
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm divide-y divide-gray-50 overflow-hidden">
              {previewNotifications.length > 0 ? (
                previewNotifications.map((notification) => (
                  <NotificationItem key={notification.id} notification={notification} />
                ))
              ) : (
                <div className="p-8 text-center">
                  <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Bell className="text-gray-200" size={22} />
                  </div>
                  <p className="text-gray-400 text-sm">No notifications yet</p>
                </div>
              )}
            </div>
          </section>

          <section className="bg-gradient-to-br from-gray-900 to-blue-900 rounded-3xl p-8 text-white relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-150 duration-700"></div>
            <h3 className="text-lg font-bold mb-2">Protect Your Device</h3>
            <p className="text-sm text-gray-400 mb-6">
              Register every laptop you bring to campus and keep its photo and serial number up to date.
            </p>
            <button
              type="button"
              onClick={() => navigate('/student/register')}
              className="w-full py-3 bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2"
            >
              <Plus size={16} /> Register Laptop
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}
