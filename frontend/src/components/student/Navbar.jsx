import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Search, ChevronDown, Menu } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import API from '../../api/axios'
import { buildPhotoUrl } from '../../utils/photoUrl'

export default function Navbar({ onMenuClick }) {
  const { user } = useAuth()
  const { socket } = useSocket()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [unreadCount, setUnreadCount] = useState(0)

  const loadUnread = useCallback(async () => {
    try {
      const res = await API.get('/laptops/my/notifications')
      const items = Array.isArray(res.data) ? res.data : []
      setUnreadCount(items.filter((n) => !n.isRead).length)
    } catch {
      /* non-critical */
    }
  }, [])

  useEffect(() => {
    loadUnread()
  }, [loadUnread])

  useEffect(() => {
    if (!socket) return undefined
    const handleNotification = () => loadUnread()
    socket.on('notification:new', handleNotification)
    return () => socket.off('notification:new', handleNotification)
  }, [socket, loadUnread])

  const handleSearch = (e) => {
    e.preventDefault()
    const value = query.trim()
    navigate('/student/laptops', { state: value ? { search: value } : undefined })
  }

  return (
    <div className="h-16 bg-white border-b border-gray-200 px-4 md:px-8 flex items-center justify-between sticky top-0 z-40">
      {/* Mobile Menu Toggle */}
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 text-gray-500 hover:bg-gray-50 rounded-lg mr-2"
        aria-label="Open menu"
      >
        <Menu size={24} />
      </button>

      {/* Search Bar - Hidden on small mobile */}
      <form onSubmit={handleSearch} className="flex-1 max-w-md hidden sm:block">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-aastu-blue transition-colors" size={18} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search laptops, serials, or gate codes..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-transparent rounded-xl text-sm focus:outline-none focus:bg-white focus:border-aastu-blue/20 transition-all"
          />
        </div>
      </form>

      {/* Right Actions */}
      <div className="flex items-center gap-2 md:gap-6">
        {/* Notifications */}
        <button
          type="button"
          onClick={() => navigate('/student/notifications')}
          className="relative p-2 text-gray-400 hover:text-aastu-blue hover:bg-gray-50 rounded-lg transition-all"
          aria-label="Open notifications"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 bg-red-500 rounded-full border-2 border-white text-[9px] font-bold text-white flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* Profile */}
        <button
          type="button"
          onClick={() => navigate('/student/profile')}
          className="flex items-center gap-3 md:pl-6 md:border-l border-gray-100 group cursor-pointer"
        >
          <div className="hidden md:flex flex-col items-end">
            <span className="text-sm font-semibold text-gray-700 leading-tight">{user?.name}</span>
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">{user?.studentId}</span>
          </div>
          <div className="relative">
            {user?.photo ? (
              <img
                src={buildPhotoUrl(user.photo)}
                alt={user.name}
                className="w-9 h-9 rounded-xl object-cover ring-2 ring-gray-50 group-hover:ring-aastu-blue/10 transition-all"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-aastu-blue/10 flex items-center justify-center text-aastu-blue font-bold ring-2 ring-gray-50 group-hover:ring-aastu-blue/10 transition-all">
                {user?.name?.charAt(0)}
              </div>
            )}
          </div>
          <ChevronDown size={16} className="text-gray-400 group-hover:text-aastu-blue transition-all" />
        </button>
      </div>
    </div>
  )
}
