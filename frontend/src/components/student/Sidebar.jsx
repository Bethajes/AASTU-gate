import { NavLink, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import AASTULogo from '../AASTULogo'
import { SIDEBAR_ITEMS } from './navItems'

/** Desktop navigation. Phones and tablets use BottomNav instead. */
export default function Sidebar({ unreadCount }) {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 w-60 flex-col bg-white border-r border-slate-200">
      <div className="h-16 flex items-center px-5 border-b border-slate-200">
        <AASTULogo orientation="horizontal" showText style={{ maxHeight: 40 }} />
      </div>
      <nav aria-label="Student portal" className="flex-1 overflow-y-auto p-3 space-y-1">
        {SIDEBAR_ITEMS.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/student'}
            className={({ isActive }) =>
              `flex items-center gap-3 min-h-[46px] px-3.5 rounded-xl font-medium ${
                isActive ? 'bg-aastu-blue text-white' : 'text-slate-700 hover:bg-slate-100'
              }`
            }
          >
            <item.Icon size={20} aria-hidden="true" />
            <span className="flex-1">{item.name}</span>
            {item.name === 'Notifications' && unreadCount > 0 && (
              <span className="min-w-[22px] px-1.5 rounded-full bg-rose-600 text-white text-xs font-bold leading-[22px] text-center">
                {unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-slate-200">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 min-h-[46px] px-3.5 rounded-xl font-medium text-rose-700 hover:bg-rose-50"
        >
          <LogOut size={20} aria-hidden="true" /> Sign out
        </button>
      </div>
    </aside>
  )
}
