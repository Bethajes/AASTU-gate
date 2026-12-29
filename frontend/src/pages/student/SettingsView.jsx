import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/student/PageHeader'
import { loadPreferences, savePreferences } from '../../utils/studentPreferences'

const OPTIONS = [
  { key: 'securityAlerts', label: 'Security warning', desc: 'Show a warning on Home when a laptop is lost, stolen or blocked.' },
  { key: 'gateActivity', label: 'Recent gate activity', desc: 'Show the latest entries and exits on Home.' },
]

export default function SettingsView() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [preferences, setPreferences] = useState(() => loadPreferences(user?.id))

  const toggle = (key) => {
    const next = { ...preferences, [key]: !preferences[key] }
    setPreferences(next)
    savePreferences(user?.id, next)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader title="Settings" />

      <section>
        <h2 className="mb-2 text-lg font-bold text-slate-900">Home page</h2>
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {OPTIONS.map((option) => {
            const enabled = Boolean(preferences[option.key])
            return (
              <button
                key={option.key}
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => toggle(option.key)}
                className="w-full flex items-center justify-between gap-5 px-4 sm:px-5 py-4 text-left"
              >
                <span>
                  <span className="block font-semibold text-slate-800">{option.label}</span>
                  <span className="block text-sm text-slate-600">{option.desc}</span>
                </span>
                <span className={`relative w-12 h-7 rounded-full shrink-0 transition-colors ${enabled ? 'bg-aastu-blue' : 'bg-slate-400'}`}>
                  <span className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${enabled ? 'left-6' : 'left-1'}`} />
                </span>
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-sm text-slate-600">These choices are kept on this device.</p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold text-slate-900">Account</h2>
        <div className="grid sm:grid-cols-2 gap-2.5">
          <Link
            to="/forgot-password"
            className="min-h-[50px] px-5 inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white font-semibold hover:bg-slate-50"
          >
            Reset password
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[50px] px-5 rounded-xl border border-rose-200 bg-white font-semibold text-rose-700 hover:bg-rose-50"
          >
            Sign out
          </button>
        </div>
      </section>
    </div>
  )
}
