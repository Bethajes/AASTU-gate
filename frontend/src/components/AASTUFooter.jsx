import { useTranslation } from 'react-i18next'
import '../styles/public.css'

export default function AASTUFooter() {
  const { t } = useTranslation()

  return (
    <footer className="site-footer">
      <p className="site-footer__name">{t('home.footerName')}</p>
      <p className="site-footer__meta">
        <span>{t('home.footerAddress')}</span>
        <span>© {new Date().getFullYear()} AASTU</span>
      </p>
    </footer>
  )
}
