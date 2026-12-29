import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BadgeCheck, ChevronRight, GraduationCap, LogOut, Mail, Settings, User } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { buildPhotoUrl } from '../../utils/photoUrl'
import PageHeader from '../../components/student/PageHeader'

export default function ProfileView() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const photoSrc = buildPhotoUrl(user?.photo)
  const [photoFailed, setPhotoFailed] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const details = [
    { label: 'Full name', value: user?.name, Icon: User },
    { label: 'Student ID', value: user?.studentId, Icon: BadgeCheck },
    { label: 'University email', value: user?.email, Icon: Mail },
    { label: 'Department', value: user?.department, Icon: GraduationCap },
  ]

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <PageHeader title="My profile" description="Your record, as security guards see it at the gate." />

      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center gap-4 p-5 sm:p-6 bg-aastu-deep text-white">
          {photoSrc && !photoFailed ? (
            <img
              src={photoSrc}
              alt={user?.name || 'Student'}
              onError={() => setPhotoFailed(true)}
              className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl object-cover bg-white shrink-0"
            />
          ) : (
            <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl bg-white/15 flex items-center justify-center text-3xl font-bold shrink-0">
              {user?.name?.charAt(0) || <User size={36} />}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-lg sm:text-2xl font-bold break-words">{user?.name || 'Student'}</h2>
            <p className="text-white/80 mt-0.5">{user?.studentId || 'No student ID'}</p>
          </div>
        </div>

        <dl className="divide-y divide-slate-100">
          {details.map((item) => (
            <div key={item.label} className="flex items-start gap-3 px-5 sm:px-6 py-4">
              <item.Icon size={20} className="text-aastu-blue mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <dt className="text-sm text-slate-500">{item.label}</dt>
                <dd className="font-semibold text-slate-800 break-words">{item.value || 'Not provided'}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <p className="text-sm text-slate-600 leading-relaxed">
        Your photo and details are managed by the university administration. If something is missing or
        wrong, contact the campus security office.
      </p>

      <div className="lg:hidden bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        <Link to="/student/settings" className="flex items-center gap-3 px-5 min-h-[56px] font-semibold">
          <Settings size={20} className="text-slate-600" aria-hidden="true" />
          <span className="flex-1">Settings</span>
          <ChevronRight size={19} className="text-slate-500" aria-hidden="true" />
        </Link>
        <button type="button" onClick={handleLogout} className="w-full flex items-center gap-3 px-5 min-h-[56px] font-semibold text-rose-700">
          <LogOut size={20} aria-hidden="true" /> Sign out
        </button>
      </div>
    </div>
  )
}
