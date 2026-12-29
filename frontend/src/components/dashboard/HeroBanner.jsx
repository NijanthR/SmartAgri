import { ArrowRightIcon } from '../Icons'
import { backgroundImages } from '../../config/backgrounds'
import { useLanguage } from '../../config/useLanguage'

export default function HeroBanner({ onExplore }) {
  const { t } = useLanguage()
  const heroBgStyle = backgroundImages.hero
    ? { backgroundImage: `url(${backgroundImages.hero})` }
    : undefined

  return (
    <section
      className="hero-banner"
      style={heroBgStyle}
      aria-label={t('heroTitle')}
    >
      <div className="hero-banner__overlay" aria-hidden="true" />
      <div className="hero-banner__content">
        <h2 className="hero-banner__title">{t('heroTitle')}</h2>
        <p className="hero-banner__desc">{t('heroDesc')}</p>
        <button
          type="button"
          className="hero-banner__cta"
          onClick={onExplore}
        >
          <span>{t('heroCta')}</span>
          <ArrowRightIcon size={15} />
        </button>
      </div>
    </section>
  )
}
