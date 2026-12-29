import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import AASTULogo from './AASTULogo'
import LanguageSwitcher from './LanguageSwitcher'

const ROLE_LABELS = { STUDENT: 'Student', GUARD: 'Security', ADMIN: 'Administrator' }

/** Header for signed-in staff pages. */
export default function AASTUHeader({ subtitle = 'Portal' }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="pub-header">
      <div className="pub-header__brand">
        <AASTULogo orientation="horizontal" showText={false} tone="onDark" className="pub-header__logo" />
        <span className="pub-header__titles">
          <span className="pub-header__title">{t('home.brandTitle')}</span>
          <span className="pub-header__sub">{subtitle}</span>
        </span>
      </div>

      <div className="pub-header__actions">
        <LanguageSwitcher />
        <span className="hidden md:flex flex-col items-end leading-tight text-white">
          <span className="text-sm font-semibold max-w-[200px] truncate">{user?.name}</span>
          <span className="text-xs text-white/75">{ROLE_LABELS[user?.role]}</span>
        </span>
        <button
          type="button"
          onClick={handleLogout}
          aria-label={t('nav.logout')}
          className="min-w-[44px] min-h-[40px] px-3 inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 text-white text-sm font-semibold hover:bg-white/10"
        >
          <LogOut size={18} aria-hidden="true" />
          <span className="hidden sm:inline">{t('nav.logout')}</span>
        </button>
      </div>
    </header>
  )
}
