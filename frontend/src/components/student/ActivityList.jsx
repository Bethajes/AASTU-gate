import { LogIn, LogOut, ShieldAlert } from 'lucide-react'
import { formatDateTime } from '../../utils/time'

const KINDS = {
  ENTRY: { verb: 'Entered campus', Icon: LogIn, className: 'bg-emerald-50 text-emerald-700' },
  EXIT: { verb: 'Left campus', Icon: LogOut, className: 'bg-blue-50 text-aastu-blue' },
}
const OTHER = { verb: 'Checked at gate', Icon: ShieldAlert, className: 'bg-slate-100 text-slate-700' }

export default function ActivityList({ entries, showGuard = false }) {
  if (!entries.length) {
    return (
      <p className="px-5 py-8 text-center text-slate-600">
        No gate activity yet. Entries and exits will show up here.
      </p>
    )
  }

  return (
    <ul className="divide-y divide-slate-100">
      {entries.map((entry) => {
        const kind = KINDS[entry.action || (entry.scan_type === 'IN' ? 'ENTRY' : 'EXIT')] || OTHER
        return (
          <li key={entry.id} className="flex items-center gap-3 px-4 sm:px-5 py-3">
            <span className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${kind.className}`}>
              <kind.Icon size={19} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-slate-800">{kind.verb}</p>
              <p className="text-sm text-slate-600 break-words">{entry.brand} {entry.model}</p>
              <p className="text-sm text-slate-500">
                {formatDateTime(entry.scanned_at)}
                {showGuard && entry.scanned_by_name ? `, by ${entry.scanned_by_name}` : ''}
              </p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
