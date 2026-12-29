import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AASTULogo from './AASTULogo'
import LanguageSwitcher from './LanguageSwitcher'
import '../styles/public.css'

/** Header shared by the home, sign-in, activation and password pages. */
export default function PublicHeader({ showSignIn = false, nav = null }) {
  const { t } = useTranslation()

  return (
    <header className="pub-header">
      <Link to="/login" className="pub-header__brand" aria-label={t('home.navHome')}>
        <AASTULogo
          orientation="horizontal"
          showText={false}
          tone="onDark"
          className="pub-header__logo"
        />
        <span className="pub-header__titles">
          <span className="pub-header__title">{t('home.brandTitle')}</span>
          <span className="pub-header__sub">{t('home.brandSub')}</span>
        </span>
      </Link>

      {nav}

      <div className="pub-header__actions">
        <LanguageSwitcher />
        {showSignIn && (
          <Link to="/login/signin" className="pub-header__signin">
            {t('login.submit')}
          </Link>
        )}
      </div>
    </header>
  )
}
