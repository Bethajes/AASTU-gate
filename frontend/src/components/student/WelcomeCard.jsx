import { buildPhotoUrl } from '../../utils/photoUrl'
import { BadgeCheck, GraduationCap, Calendar, User as UserIcon } from 'lucide-react'

export default function WelcomeCard({ user, laptops = [], onNavigate }) {
  const total = laptops.length
  const verified = laptops.filter((l) => l.verification_status === 'VERIFIED').length
  const pending = laptops.filter((l) => l.verification_status === 'PENDING').length
  const alerts = laptops.filter(
    (l) => ['LOST', 'STOLEN'].includes(l.security_status) || l.verification_status === 'BLOCKED'
  ).length

  const statusLabel = alerts > 0
    ? `${alerts} SECURITY ALERT${alerts !== 1 ? 'S' : ''}`
    : pending > 0
      ? `${pending} PENDING VERIFICATION`
      : total > 0
        ? 'ALL DEVICES VERIFIED'
        : 'NO LAPTOPS REGISTERED'

  const statusClasses = alerts > 0
    ? 'bg-rose-100 text-rose-700 border-rose-200'
    : pending > 0
      ? 'bg-amber-100 text-amber-700 border-amber-200'
      : 'bg-emerald-100 text-emerald-700 border-emerald-200'

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden relative">
      <div className="absolute top-0 right-0 w-64 h-64 bg-aastu-blue/5 rounded-full -mr-20 -mt-20 blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-aastu-gold/5 rounded-full -ml-10 -mb-10 blur-2xl"></div>

      <div className="p-8 flex flex-col md:flex-row items-center gap-8 relative z-10">
        <div className="relative">
          {user?.photo ? (
            <img
              src={buildPhotoUrl(user.photo)}
              alt={user.name}
              className="w-32 h-32 rounded-3xl object-cover shadow-xl ring-4 ring-white"
            />
          ) : (
            <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-aastu-blue to-blue-700 flex items-center justify-center text-white text-4xl font-bold shadow-xl ring-4 ring-white">
              {user?.name?.charAt(0)}
            </div>
          )}
          <div className="absolute -bottom-2 -right-2 bg-white p-2 rounded-xl shadow-lg border border-gray-50">
            <BadgeCheck className="text-aastu-blue" size={24} />
          </div>
        </div>

        <div className="flex-1 text-center md:text-left">
          <div className="flex flex-col md:flex-row md:items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold text-gray-800">Welcome back, {user?.name?.split(' ')[0]}!</h1>
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${statusClasses}`}>
              {statusLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
            <div className="flex items-center gap-3 text-gray-500">
              <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center">
                <UserIcon size={16} />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400">Student ID</span>
                <span className="text-sm font-semibold text-gray-700">{user?.studentId || '—'}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-gray-500">
              <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center">
                <GraduationCap size={16} />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400">Department</span>
                <span className="text-sm font-semibold text-gray-700">{user?.department || 'Not Assigned'}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-gray-500">
              <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center">
                <Calendar size={16} />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400">Registered Laptops</span>
                <span className="text-sm font-semibold text-gray-700">{total}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="md:border-l border-gray-100 md:pl-8 flex flex-col items-center justify-center">
          <div className="text-center mb-4">
            <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400 block mb-1">Verified Devices</span>
            <div className="text-3xl font-black text-aastu-blue">{verified}/{total}</div>
          </div>
          <button
            type="button"
            onClick={onNavigate}
            className="px-6 py-2.5 bg-aastu-blue text-white rounded-xl font-semibold text-sm hover:bg-blue-700 transition-all shadow-lg shadow-aastu-blue/20"
          >
            Manage Laptops
          </button>
        </div>
      </div>
    </div>
  )
}
