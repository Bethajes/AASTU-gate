import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import CampusLanding from './pages/CampusLanding'
import Login from './pages/Login'
import Activate from './pages/Activate'
import ForgotPassword from './pages/ForgotPassword'
import StudentPortal from './pages/StudentPortal'
import DashboardHome from './pages/student/DashboardHome'
import LaptopsView from './pages/student/LaptopsView'
import RegisterLaptopView from './pages/student/RegisterLaptopView'
import SecurityView from './pages/student/SecurityView'
import NotificationsView from './pages/student/NotificationsView'
import ProfileView from './pages/student/ProfileView'
import SettingsView from './pages/student/SettingsView'

// Staff pages carry the QR scanner and charts, so students never download them.
const GuardDashboard = lazy(() => import('./pages/GuardDashboard'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))

const PrivateRoute = ({ children, roles }) => {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" />
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p className="p-8 text-center text-slate-600">Loading…</p>}>
        <Routes>
          <Route path="/login" element={<CampusLanding />} />
          <Route path="/login/signin" element={<Login />} />
          <Route path="/activate" element={<Activate />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route
            path="/student"
            element={
              <PrivateRoute roles={['STUDENT']}>
                <StudentPortal />
              </PrivateRoute>
            }
          >
            <Route index element={<DashboardHome />} />
            <Route path="laptops" element={<LaptopsView />} />
            <Route path="register" element={<RegisterLaptopView />} />
            <Route path="security" element={<SecurityView />} />
            <Route path="notifications" element={<NotificationsView />} />
            <Route path="profile" element={<ProfileView />} />
            <Route path="settings" element={<SettingsView />} />
          </Route>
          <Route path="/guard" element={
            <PrivateRoute roles={['GUARD']}>
              <GuardDashboard />
            </PrivateRoute>
          } />
          <Route path="/admin" element={
            <PrivateRoute roles={['ADMIN']}>
              <AdminDashboard />
            </PrivateRoute>
          } />
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
