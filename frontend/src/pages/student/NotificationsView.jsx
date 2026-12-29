import { useOutletContext } from 'react-router-dom'
import Alert from '../../components/student/Alert'
import NotificationItem from '../../components/student/NotificationItem'
import PageHeader from '../../components/student/PageHeader'

export default function NotificationsView() {
  const { notifications } = useOutletContext()
  const { items, unreadCount, loading, error, reload, markRead } = notifications

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <PageHeader
        title="Notifications"
        description="Changes to the status of your laptops."
        action={
          unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markRead(items.map((item) => item.id))}
              className="self-start min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-aastu-blue hover:bg-slate-50"
            >
              Mark all as read
            </button>
          )
        }
      />

      {error && <Alert onRetry={reload}>{error}</Alert>}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {items.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item.id} className={item.unread ? 'bg-blue-50/60' : ''}>
                <button type="button" onClick={() => markRead([item.id])} className="w-full text-left">
                  <NotificationItem notification={item} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-6 py-12 text-center">
            <p className="font-semibold">{loading ? 'Loading…' : 'No notifications yet'}</p>
            {!loading && (
              <p className="text-slate-600 mt-1">You will hear here when a laptop is blocked, reported or found.</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
