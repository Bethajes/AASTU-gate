import { Bell, CheckCircle2, ShieldAlert } from 'lucide-react'

const ALERT_TYPES = new Set(['SECURITY', 'LAPTOP_BLOCKED', 'LAPTOP_LOST', 'LAPTOP_STOLEN'])
const GOOD_TYPES = new Set(['SUCCESS', 'LAPTOP_FOUND'])

export default function NotificationItem({ notification }) {
  const look = ALERT_TYPES.has(notification.type)
    ? { Icon: ShieldAlert, className: 'bg-rose-50 text-rose-700' }
    : GOOD_TYPES.has(notification.type)
      ? { Icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-700' }
      : { Icon: Bell, className: 'bg-slate-100 text-slate-700' }

  return (
    <div className="flex items-start gap-3 px-4 sm:px-5 py-3.5">
      <span className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${look.className}`}>
        <look.Icon size={19} aria-hidden="true" />
      </span>
      <div className="flex-1 min-w-0">
        <p className={`text-slate-800 ${notification.unread ? 'font-bold' : 'font-semibold'}`}>{notification.title}</p>
        <p className="text-sm text-slate-600 leading-relaxed break-words">{notification.message}</p>
        <p className="text-sm text-slate-500 mt-0.5">{notification.time}</p>
      </div>
      {notification.unread && (
        <span className="w-2.5 h-2.5 mt-1.5 rounded-full bg-aastu-blue shrink-0" role="img" aria-label="Unread" />
      )}
    </div>
  )
}
