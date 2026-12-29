import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, CircleCheck, DatabaseZap, GraduationCap, ShieldCheck } from 'lucide-react'
import AASTUFooter from '../components/AASTUFooter'
import PublicHeader from '../components/PublicHeader'
import SampleQr from '../components/SampleQr'

export default function CampusLanding() {
  const { t } = useTranslation()
  const location = useLocation()

  useEffect(() => {
    if (!location.hash) return
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [location.hash])

  const steps = [1, 2, 3, 4].map((n) => ({
    n,
    title: t(`login.step${n}Title`),
    desc: t(`login.step${n}Desc`),
  }))

  const roles = [
    { icon: GraduationCap, key: 'student' },
    { icon: ShieldCheck, key: 'guard' },
    { icon: DatabaseZap, key: 'admin' },
  ]

  return (
    <div className="pub-page">
      <PublicHeader
        showSignIn
        nav={
          <nav className="pub-nav" aria-label={t('home.navLabel')}>
            <a href="#how-it-works">{t('home.navHow')}</a>
            <a href="#who-it-is-for">{t('home.navWho')}</a>
          </nav>
        }
      />

      <main>
        <section className="home-hero">
          <div className="home-hero__inner">
            <div className="home-hero__copy">
              <h1>{t('home.heroTitle')}</h1>
              <p>{t('home.heroDesc')}</p>
              <div className="home-hero__cta">
                <Link to="/activate" className="pub-btn pub-btn--gold">
                  {t('login.activate')}
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link to="/login/signin" className="pub-btn pub-btn--ghost">
                  {t('login.submit')}
                </Link>
              </div>
            </div>

            <div className="home-hero__visual">
              <picture>
                <source media="(max-width: 767px)" srcSet="/hero/campus-hero-mobile.jpg" />
                <img
                  src="/hero/campus-hero-1200.jpg"
                  alt={t('home.heroAlt')}
                  width="1200"
                  height="900"
                  fetchPriority="high"
                />
              </picture>

              <figure className="gate-pass">
                <figcaption className="gate-pass__head">
                  <span>{t('home.passTitle')}</span>
                  <span className="gate-pass__sample">{t('home.passSample')}</span>
                </figcaption>
                <SampleQr className="gate-pass__qr" />
                <div className="gate-pass__code">4827 1935</div>
                <div className="gate-pass__status">
                  <CircleCheck size={16} aria-hidden="true" />
                  {t('home.passVerified')}
                </div>
              </figure>
            </div>
          </div>
        </section>

        <section className="home-section" id="how-it-works" aria-labelledby="how-title">
          <div className="home-section__head">
            <h2 id="how-title">{t('home.howTitle')}</h2>
            <p>{t('home.howDesc')}</p>
          </div>
          <ol className="home-steps">
            {steps.map((step) => (
              <li key={step.n}>
                <span className="home-steps__num" aria-hidden="true">{step.n}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="home-section home-section--tint" id="who-it-is-for" aria-labelledby="who-title">
          <div className="home-section__head">
            <h2 id="who-title">{t('home.whoTitle')}</h2>
          </div>
          <div className="home-roles">
            {roles.map((role) => {
              const Icon = role.icon
              return (
                <article key={role.key}>
                  <Icon size={26} aria-hidden="true" />
                  <h3>{t(`home.${role.key}Title`)}</h3>
                  <ul>
                    {[1, 2, 3].map((n) => (
                      <li key={n}>{t(`home.${role.key}${n}`)}</li>
                    ))}
                  </ul>
                </article>
              )
            })}
          </div>
        </section>

        <section className="home-cta">
          <div>
            <h2>{t('home.ctaTitle')}</h2>
            <p>{t('home.ctaDesc')}</p>
          </div>
          <Link to="/activate" className="pub-btn pub-btn--gold">
            {t('login.activate')}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </section>
      </main>

      <AASTUFooter />
    </div>
  )
}
