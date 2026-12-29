import AASTUFooter from './AASTUFooter'
import PublicHeader from './PublicHeader'
import '../styles/public.css'

/** Shell for the activation and password-reset pages: header, centred card, footer. */
export default function AuthPageLayout({ children }) {
  return (
    <div className="pub-page">
      <PublicHeader />
      <main className="auth-main">{children}</main>
      <AASTUFooter />
    </div>
  )
}
