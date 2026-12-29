import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import API from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import useStudentNotifications from '../../hooks/useStudentNotifications'
import BottomNav from './BottomNav'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

export default function StudentLayout() {
  const { pathname } = useLocation()
  const { updateUser } = useAuth()
  const notifications = useStudentNotifications()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // The administration can change a photo or name after the student signed in.
  useEffect(() => {
    let active = true
    API.get('/auth/me')
      .then((res) => {
        if (active && res.data?.user) updateUser(res.data.user)
      })
      .catch(() => {
        /* The details saved at sign-in stay in use. */
      })
    return () => {
      active = false
    }
  }, [updateUser])

  return (
    <div className="min-h-[100dvh] bg-background text-slate-800">
      <Sidebar unreadCount={notifications.unreadCount} />
      <div className="lg:pl-60">
        <Navbar unreadCount={notifications.unreadCount} />
        <main className="px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:p-8 max-w-6xl mx-auto">
          <Outlet context={{ notifications }} />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
