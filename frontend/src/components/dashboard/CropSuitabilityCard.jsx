import { MapPinIcon } from '../Icons'
import tamilNaduMap from '../../assets/tamilnadu-map.png'
import {
  getDistrictMapPosition,
  getTopCropsForDistrict,
} from '../../config/districts'
import { trCrop, trDistrict } from '../../config/tamilData'
import { useLanguage } from '../../config/useLanguage'

export default function CropSuitabilityCard({ district = 'Erode' }) {
  const { lang, t } = useLanguage()
  const pinPosition = getDistrictMapPosition(district)
  const recommendedCrops = getTopCropsForDistrict(district)

  return (
    <article className="dash-card">
      <div className="dash-card__header">
        <span className="dash-card__header-icon dash-card__header-icon--green">
          <MapPinIcon size={20} />
        </span>
        <div>
          <h3 className="dash-card__title">{t('suitabilityTitle')}</h3>
          <p className="dash-card__subtitle">
            {t('suitabilitySub', { district: trDistrict(district, lang) })}
          </p>
        </div>
      </div>

      <div className="suitability-body">
        <div
          className="suitability-map"
          aria-label={`Regional crop suitability map showing ${district}`}
        >
          <div className="suitability-map__canvas">
            <img
              src={tamilNaduMap}
              alt="Tamil Nadu crop suitability map"
              className="region-map-img"
            />
            <svg
              viewBox="0 0 28 36"
              className="region-map-pin"
              style={pinPosition}
              aria-hidden="true"
            >
              <title>{district}</title>
              <path
                d="M14 2 C7.4 2 2 7.4 2 14 C2 23 14 34 14 34 C14 34 26 23 26 14 C26 7.4 20.6 2 14 2 Z"
                fill="#15803d"
                stroke="#ffffff"
                strokeWidth="2.5"
              />
              <circle cx="14" cy="14" r="4.5" fill="#ffffff" />
            </svg>
          </div>
        </div>

        <div className="suitability-list-box">
          <h4 className="suitability-list-box__title">{t('topCropsTitle')}</h4>
          <ul className="suitability-list">
            {recommendedCrops.map((crop) => (
              <li key={crop.rank} className="suitability-list__item">
                <div className="suitability-list__left">
                  <span className="rank-badge">{crop.rank}</span>
                  <span className="suitability-list__name">{trCrop(crop.name, lang)}</span>
                </div>
                <span className="confidence-pill">{crop.score}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  )
}
