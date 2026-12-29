import { useTranslation } from 'react-i18next'
import '../styles/public.css'

const LANGUAGES = [
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'am', short: 'አማ', label: 'አማርኛ' },
]

export default function LanguageSwitcher() {
  const { i18n } = useTranslation()
  const current = i18n.language?.startsWith('am') ? 'am' : 'en'

  return (
    <div className="lang-switch" role="group" aria-label="Language">
      {LANGUAGES.map(({ code, short, label }) => (
        <button
          key={code}
          type="button"
          className="lang-switch__btn"
          aria-pressed={current === code}
          title={label}
          lang={code}
          onClick={() => i18n.changeLanguage(code)}
        >
          {short}
        </button>
      ))}
    </div>
  )
}
