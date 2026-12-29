import { CheckCircle, Laptop, QrCode, ShieldCheck, Sparkles } from 'lucide-react'
import { featureCards } from './campusData'

export default function HeroSection() {
  return (
    <section className="login-hero-panel campus-hero-panel" aria-labelledby="campus-services-title">
      <div className="login-hero-content campus-hero-content">
        <div className="campus-hero-copy-block">
          <div className="login-eyebrow">
            <ShieldCheck size={16} aria-hidden="true" />
            AASTU campus laptop security portal
          </div>

          <h1 id="campus-services-title">One Platform. Secure Laptop Gate Passes.</h1>
          <p className="login-hero-copy">
            Register your laptop, generate a QR gate pass, and keep campus entry and exit records
            accurate and secure from one integrated university platform.
          </p>
        </div>

        <CampusPortalGraphic />

        <div className="login-feature-grid campus-feature-grid">
          {featureCards.map((card) => {
            const Icon = card.icon
            return (
              <article className="login-feature-card" id={card.id} key={card.title}>
                <div className="login-feature-card-head">
                  <span className="login-feature-icon">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <h2>{card.title}</h2>
                </div>
                <ul>
                  {card.points.map((point) => (
                    <li key={point}>
                      <CheckCircle size={15} aria-hidden="true" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function CampusPortalGraphic() {
  return (
    <div className="campus-portal-graphic" aria-hidden="true">
      <div className="campus-portal-window">
        <div className="campus-window-bar">
          <span />
          <span />
          <span />
        </div>
        <div className="campus-window-body">
          <div className="campus-window-sidebar">
            <span className="is-active" />
            <span />
            <span />
            <span />
          </div>
          <div className="campus-window-main">
            <div className="campus-status-row">
              <div>
                <span className="campus-mini-label">Device verification</span>
                <strong>8 of 10 verified</strong>
              </div>
              <ShieldCheck size={24} />
            </div>
            <div className="campus-progress-track">
              <span />
            </div>
            <div className="campus-mini-card-grid">
              <span><Laptop size={18} /> Laptop pass</span>
              <span><QrCode size={18} /> QR verified</span>
            </div>
          </div>
        </div>
      </div>

      <div className="campus-floating-badge">
        <Sparkles size={17} />
        Campus gate online
      </div>
    </div>
  )
}
