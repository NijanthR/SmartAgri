import { ArrowRightIcon } from '../Icons'
import { backgroundImages } from '../../config/backgrounds'

export default function HeroBanner({ onExplore }) {
  const bgStyle = backgroundImages.hero
    ? { backgroundImage: `url(${backgroundImages.hero})` }
    : undefined

  return (
    <section
      className={`hero-banner ${backgroundImages.hero ? 'has-bg-image' : ''}`}
      style={bgStyle}
      aria-label="Smart Agriculture with AI"
    >
      <div className="hero-banner__overlay" aria-hidden="true" />
      <div className="hero-banner__content">
        <h2 className="hero-banner__title">Smart Agriculture with AI</h2>
        <p className="hero-banner__desc">
          Detect diseases, identify pests, predict yield, get crop recommendations, and
          chat with an AI farm expert.
        </p>
        <button type="button" className="hero-banner__cta" onClick={onExplore}>
          <span>Explore AI Tools</span>
          <ArrowRightIcon size={15} />
        </button>
      </div>
    </section>
  )
}
