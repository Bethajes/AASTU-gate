import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bell } from 'lucide-react'
import API from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { formatRelativeTime } from '../../utils/time'
import NotificationItem from '../../components/student/NotificationItem'

function loadReadIds(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey)
    const parsed = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(parsed) ? parsed : [])
  } catch {
    return new Set()
  }
}

export default function NotificationsView() {
  const { user } = useAuth()
  const { socket } = useSocket()
  const storageKey = `studentPortalReadNotifications:${user?.id || 'guest'}`
  const [notifications, setNotifications] = useState([])
  const [readIds, setReadIds] = useState(() => loadReadIds(storageKey))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setReadIds(loadReadIds(storageKey))
  }, [storageKey])

  const loadNotifications = useCallback(async () => {
    try {
      setError('')
      const res = await API.get('/laptops/my/notifications')
      setNotifications(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadNotifications()
  }, [loadNotifications])

  useEffect(() => {
    if (!socket) return undefined
    const handleNewNotification = () => loadNotifications()
    socket.on('notification:new', handleNewNotification)
    return () => socket.off('notification:new', handleNewNotification)
  }, [socket, loadNotifications])

  const persistReadIds = (next) => {
    setReadIds(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify([...next]))
    } catch {
      /* Storage can be unavailable in private browsing; read state stays in memory. */
    }
  }

  const markRead = (id) => {
    if (readIds.has(id)) return
    const next = new Set(readIds)
    next.add(id)
    persistReadIds(next)
  }

  const markAllRead = () => {
    const next = new Set(readIds)
    notifications.forEach((notification) => next.add(notification.id))
    persistReadIds(next)
  }

  const items = useMemo(
    () =>
      notifications.map((notification) => ({
        id: notification.id,
        type: notification.type,
        title: notification.title,
        message: notification.body || notification.message || '',
        time: formatRelativeTime(notification.createdAt),
        unread: !notification.isRead && !readIds.has(notification.id),
      })),
    [notifications, readIds]
  )

  const unreadCount = items.filter((item) => item.unread).length

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-16 bg-gray-100 rounded-2xl"></div>
        <div className="h-24 bg-gray-100 rounded-2xl"></div>
        <div className="h-24 bg-gray-100 rounded-2xl"></div>
        <div className="h-24 bg-gray-100 rounded-2xl"></div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Notifications</h1>
          <p className="text-sm text-gray-500">
            Security alerts and laptop status updates for your registered devices
          </p>
        </div>
        <button
          type="button"
          onClick={markAllRead}
          disabled={unreadCount === 0}
          className="text-sm font-bold text-aastu-blue hover:text-blue-700 disabled:text-gray-300 disabled:cursor-not-allowed transition-colors"
        >
          Mark all as read{unreadCount > 0 ? ` (${unreadCount})` : ''}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-sm font-medium flex items-center justify-between gap-4">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadNotifications}
            className="px-4 py-2 bg-white border border-rose-200 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all"
          >
            Retry
          </button>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        {items.length > 0 ? (
          <div className="divide-y divide-gray-50">
            {items.map((notification) => (
              <div
                key={notification.id}
                className={notification.unread ? 'bg-blue-50/30' : 'hover:bg-gray-50/50'}
              >
                <button
                  type="button"
                  onClick={() => markRead(notification.id)}
                  className="w-full text-left"
                  aria-label={notification.unread ? 'Mark notification as read' : 'Notification'}
                >
                  <NotificationItem notification={notification} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-20 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Bell className="text-gray-200" size={32} />
            </div>
            <p className="text-gray-500 font-medium">No notifications yet</p>
            <p className="text-xs text-gray-400 mt-1">
              Updates about verification, lost or stolen reports, and recoveries will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
