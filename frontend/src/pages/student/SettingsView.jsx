import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, KeyRound, LogOut, Settings as SettingsIcon, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const DEFAULT_PREFERENCES = {
  securityAlerts: true,
  gateActivity: true,
}

function loadPreferences(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey)
    const parsed = raw ? JSON.parse(raw) : {}
    return { ...DEFAULT_PREFERENCES, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }
}

export default function SettingsView() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const storageKey = `studentPortalSettings:${user?.id || 'guest'}`
  const [preferences, setPreferences] = useState(() => loadPreferences(storageKey))

  useEffect(() => {
    setPreferences(loadPreferences(storageKey))
  }, [storageKey])

  const togglePreference = (key) => {
    const next = { ...preferences, [key]: !preferences[key] }
    setPreferences(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      /* Storage can be unavailable in private browsing; the toggle still updates in memory. */
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const preferenceItems = [
    {
      key: 'securityAlerts',
      label: 'Security alert banners',
      desc: 'Highlight lost, stolen, or blocked laptops on your dashboard.',
      icon: ShieldCheck,
    },
    {
      key: 'gateActivity',
      label: 'Gate activity summaries',
      desc: 'Show recent entry and exit scans for your registered devices.',
      icon: Bell,
    },
  ]

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Settings</h1>
        <p className="text-sm text-gray-500">Customize your portal experience and manage your account</p>
      </div>

      <div className="space-y-6">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-50 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <SettingsIcon size={20} />
            </div>
            <h3 className="font-bold text-gray-800">Portal Preferences</h3>
          </div>
          <div className="divide-y divide-gray-50">
            {preferenceItems.map((item) => {
              const Icon = item.icon
              const enabled = Boolean(preferences[item.key])
              return (
                <div
                  key={item.key}
                  className="p-6 flex items-center justify-between gap-6 hover:bg-gray-50/50 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <Icon size={18} className="text-gray-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold text-gray-700 text-sm">{item.label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={item.label}
                    onClick={() => togglePreference(item.key)}
                    className={`w-12 h-6 rounded-full transition-all relative shrink-0 ${
                      enabled ? 'bg-aastu-blue' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                        enabled ? 'left-7' : 'left-1'
                      }`}
                    />
                  </button>
                </div>
              )
            })}
          </div>
          <div className="px-6 pb-5 text-[11px] text-gray-400">
            Preferences are stored locally on this device.
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-50 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <KeyRound size={20} />
            </div>
            <h3 className="font-bold text-gray-800">Account &amp; Security</h3>
          </div>
          <div className="divide-y divide-gray-50">
            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-bold text-gray-700 text-sm">Reset password</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Request a verification code and choose a new password for your account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/forgot-password')}
                className="px-5 py-2.5 bg-gray-50 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-100 transition-all"
              >
                Reset Password
              </button>
            </div>
            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-bold text-gray-700 text-sm">Sign out</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  End your session on this device and return to the sign-in page.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-rose-50 text-rose-600 rounded-xl font-bold text-sm hover:bg-rose-100 transition-all"
              >
                <LogOut size={16} /> Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
