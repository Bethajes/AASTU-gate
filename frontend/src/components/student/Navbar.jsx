import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { buildPhotoUrl } from '../../utils/photoUrl'
import AASTULogo from '../AASTULogo'

export default function Navbar({ unreadCount }) {
  const { user } = useAuth()
  const photoSrc = buildPhotoUrl(user?.photo)
  const [failedSrc, setFailedSrc] = useState(null)

  return (
    <header className="sticky top-0 z-30 h-14 lg:h-16 flex items-center gap-1 pl-4 pr-2 lg:px-8 bg-white border-b border-slate-200">
      <Link to="/student" className="lg:hidden" aria-label="Home">
        <AASTULogo orientation="horizontal" showText style={{ maxHeight: 34 }} />
      </Link>

      <Link
        to="/student/notifications"
        className="ml-auto relative w-11 h-11 grid place-items-center rounded-xl text-slate-700 hover:bg-slate-100"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
      >
        <Bell size={22} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[11px] font-bold leading-[18px] text-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Link>

      <Link
        to="/student/profile"
        className="flex items-center gap-3 min-h-[44px] px-1.5 lg:pl-3 rounded-xl hover:bg-slate-100"
        aria-label="My profile"
      >
        <span className="hidden lg:block text-right leading-tight">
          <span className="block text-sm font-semibold text-slate-800">{user?.name}</span>
          <span className="block text-sm text-slate-500">{user?.studentId}</span>
        </span>
        {photoSrc && failedSrc !== photoSrc ? (
          <img
            src={photoSrc}
            alt=""
            onError={() => setFailedSrc(photoSrc)}
            className="w-9 h-9 rounded-full object-cover bg-slate-100"
          />
        ) : (
          <span className="w-9 h-9 rounded-full grid place-items-center bg-aastu-blue text-white font-bold">
            {user?.name?.charAt(0) || '?'}
          </span>
        )}
      </Link>
    </header>
  )
}
