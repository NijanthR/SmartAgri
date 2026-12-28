import { useState } from 'react'
import TopHeader from '../components/TopHeader'
import {
  CalendarOutlineIcon,
  CheckIcon,
  ChevronDownIcon,
  CloudRainIcon,
  DropletIcon,
  FlaskIcon,
  LayersIcon,
  LeafIcon,
  MapPinIcon,
  SoilMoundIcon,
  SolidBarsIcon,
  SolidLeafIcon,
  SproutIcon,
  ThermometerIcon,
} from '../components/Icons'
import cropHeaderIcon from '../assets/model-crop-icon.png'
import cropRiceImg from '../assets/crop-rice.jpg'
import cropGroundnutImg from '../assets/crop-groundnut.jpg'
import cropMaizeImg from '../assets/crop-maize.jpg'

const DISTRICTS = [
  'Coimbatore',
  'Erode',
  'Thanjavur',
  'Salem',
  'Madurai',
  'Tiruchirappalli',
  'Tirunelveli',
]

const SEASONS = ['Rabi', 'Kharif', 'Summer / Zaid', 'Whole Year']

const SOIL_TYPES = [
  'Loamy',
  'Alluvial',
  'Clayey',
  'Red Loam',
  'Black Cotton',
  'Sandy Loam',
]

const CANDIDATE_CROPS = [
  {
    id: 'rice',
    name: 'Rice',
    image: cropRiceImg,
    baseScore: 94,
    idealRain: [700, 1300],
    idealTemp: [24, 32],
    idealPh: [6.0, 7.5],
    preferredSoils: ['Loamy', 'Alluvial', 'Clayey'],
    description: 'High yield and well-suited for your soil and climate.',
  },
  {
    id: 'groundnut',
    name: 'Groundnut',
    image: cropGroundnutImg,
    baseScore: 89,
    idealRain: [450, 850],
    idealTemp: [24, 31],
    idealPh: [6.0, 7.3],
    preferredSoils: ['Loamy', 'Red Loam', 'Sandy Loam'],
    description: 'Good soil compatibility and profitable crop.',
  },
  {
    id: 'maize',
    name: 'Maize',
    image: cropMaizeImg,
    baseScore: 86,
    idealRain: [550, 1000],
    idealTemp: [21, 30],
    idealPh: [5.8, 7.4],
    preferredSoils: ['Loamy', 'Alluvial', 'Red Loam', 'Black Cotton'],
    description: 'Suitable for the current season with moderate input.',
  },
]

const INITIAL_FORM = {
  district: 'Coimbatore',
  season: 'Rabi',
  soilType: 'Loamy',
  soilPh: '7.1',
  n: '110',
  p: '55',
  k: '60',
  rainfall: '760',
  temperature: '27',
}

function buildRecommendations(form) {
  const ph = parseFloat(form.soilPh) || 7.1
  const nVal = parseFloat(form.n) || 110
  const pVal = parseFloat(form.p) || 55
  const kVal = parseFloat(form.k) || 60
  const rain = parseFloat(form.rainfall) || 760
  const temp = parseFloat(form.temperature) || 27

  const isDefaultPreset =
    form.district === 'Coimbatore' &&
    form.season === 'Rabi' &&
    form.soilType === 'Loamy' &&
    Math.abs(ph - 7.1) < 0.001 &&
    Math.abs(nVal - 110) < 0.001 &&
    Math.abs(pVal - 55) < 0.001 &&
    Math.abs(kVal - 60) < 0.001 &&
    Math.abs(rain - 760) < 0.001 &&
    Math.abs(temp - 27) < 0.001

  if (isDefaultPreset) {
    return {
      appliedForm: { ...form },
      recommendations: CANDIDATE_CROPS.map((crop, idx) => ({
        ...crop,
        rank: idx + 1,
        suitability: crop.baseScore,
      })),
    }
  }

  const scored = CANDIDATE_CROPS.map((crop) => {
    let score = crop.baseScore
    if (crop.preferredSoils.includes(form.soilType)) {
      score += 2
    } else {
      score -= 6
    }

    const midRain = (crop.idealRain[0] + crop.idealRain[1]) / 2
    score -= Math.min(12, Math.abs(rain - midRain) / 55)

    const midTemp = (crop.idealTemp[0] + crop.idealTemp[1]) / 2
    score -= Math.min(8, Math.abs(temp - midTemp) * 0.9)

    const midPh = (crop.idealPh[0] + crop.idealPh[1]) / 2
    score -= Math.min(7, Math.abs(ph - midPh) * 3.5)

    if (crop.id === 'rice' && nVal >= 100) score += 1.5
    if (crop.id === 'groundnut' && kVal >= 55 && nVal <= 80) score += 3.5
    if (crop.id === 'maize' && nVal >= 120) score += 2.5

    const clamped = Math.max(68, Math.min(98, Math.round(score)))
    return { ...crop, suitability: clamped }
  })
    .sort((a, b) => b.suitability - a.suitability)
    .map((item, idx) => ({ ...item, rank: idx + 1 }))

  return {
    appliedForm: { ...form },
    recommendations: scored,
  }
}

export default function CropRecommendationPage({
  isSidebarOpen,
  onToggleSidebar,
  onBack,
}) {
  const [form, setForm] = useState(INITIAL_FORM)
  const [result, setResult] = useState(() => buildRecommendations(INITIAL_FORM))

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setResult(buildRecommendations(form))
  }

  const topCrop = result.recommendations[0]
  const summaryForm = result.appliedForm

  return (
    <main className="homepage crop-rec-page" aria-label="Crop Recommendation">
      <TopHeader
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={onToggleSidebar}
        onBack={onBack}
        titleIconSrc={cropHeaderIcon}
        title="Crop Recommendation"
        subtitle="Get the most suitable crops for your land and season."
        showSearch={false}
      />

      {/* Middle 2-column layout: Field Information form on left, Recommended Crops on right */}
      <section
        className="crop-rec-layout"
        aria-label="Field parameters and recommended crops"
      >
        {/* Left Card: Field Information */}
        <form className="dash-card crop-form-card" onSubmit={handleSubmit}>
          <div className="yield-section-banner">
            <span className="yield-section-banner__icon">
              <LayersIcon size={20} />
            </span>
            <h2>Field Information</h2>
          </div>

          <div className="yield-grid-2">
            <label className="yield-field">
              <span className="yield-field__label">
                District <span className="yield-req">*</span>
              </span>
              <div className="yield-input-wrap yield-input-wrap--select">
                <span className="yield-input__icon">
                  <MapPinIcon size={15} />
                </span>
                <select
                  className="yield-select"
                  value={form.district}
                  onChange={(e) => updateField('district', e.target.value)}
                >
                  {DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <span className="yield-select__chevron" aria-hidden="true">
                  <ChevronDownIcon size={14} />
                </span>
              </div>
            </label>

            <label className="yield-field">
              <span className="yield-field__label">
                Season <span className="yield-req">*</span>
              </span>
              <div className="yield-input-wrap yield-input-wrap--select">
                <span className="yield-input__icon">
                  <CalendarOutlineIcon size={15} />
                </span>
                <select
                  className="yield-select"
                  value={form.season}
                  onChange={(e) => updateField('season', e.target.value)}
                >
                  {SEASONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <span className="yield-select__chevron" aria-hidden="true">
                  <ChevronDownIcon size={14} />
                </span>
              </div>
            </label>

            <label className="yield-field">
              <span className="yield-field__label">
                Soil Type <span className="yield-req">*</span>
              </span>
              <div className="yield-input-wrap yield-input-wrap--select">
                <span className="yield-input__icon">
                  <SoilMoundIcon size={16} />
                </span>
                <select
                  className="yield-select"
                  value={form.soilType}
                  onChange={(e) => updateField('soilType', e.target.value)}
                >
                  {SOIL_TYPES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <span className="yield-select__chevron" aria-hidden="true">
                  <ChevronDownIcon size={14} />
                </span>
              </div>
            </label>

            <label className="yield-field">
              <span className="yield-field__label">Soil pH</span>
              <div className="yield-input-wrap">
                <span className="yield-input__icon">
                  <FlaskIcon size={15} />
                </span>
                <input
                  type="number"
                  step="0.1"
                  min="3"
                  max="10"
                  className="yield-input"
                  value={form.soilPh}
                  onChange={(e) => updateField('soilPh', e.target.value)}
                />
              </div>
            </label>
          </div>

          <div className="crop-grid-3">
            <label className="yield-field">
              <span className="yield-field__label">N (kg/ha)</span>
              <div className="yield-input-wrap">
                <span className="yield-npk-badge" aria-hidden="true">
                  N
                </span>
                <input
                  type="number"
                  step="1"
                  min="0"
                  className="yield-input"
                  value={form.n}
                  onChange={(e) => updateField('n', e.target.value)}
                />
              </div>
            </label>

            <label className="yield-field">
              <span className="yield-field__label">P (kg/ha)</span>
              <div className="yield-input-wrap">
                <span className="yield-npk-badge" aria-hidden="true">
                  P
                </span>
                <input
                  type="number"
                  step="1"
                  min="0"
                  className="yield-input"
                  value={form.p}
                  onChange={(e) => updateField('p', e.target.value)}
                />
              </div>
            </label>

            <label className="yield-field">
              <span className="yield-field__label">K (kg/ha)</span>
              <div className="yield-input-wrap">
                <span className="yield-npk-badge" aria-hidden="true">
                  K
                </span>
                <input
                  type="number"
                  step="1"
                  min="0"
                  className="yield-input"
                  value={form.k}
                  onChange={(e) => updateField('k', e.target.value)}
                />
              </div>
            </label>
          </div>

          <div className="yield-grid-2">
            <label className="yield-field">
              <span className="yield-field__label">Annual Rainfall (mm)</span>
              <div className="yield-input-wrap">
                <span className="yield-input__icon">
                  <CloudRainIcon size={16} />
                </span>
                <input
                  type="number"
                  step="1"
                  min="0"
                  className="yield-input"
                  value={form.rainfall}
                  onChange={(e) => updateField('rainfall', e.target.value)}
                />
              </div>
            </label>

            <label className="yield-field">
              <span className="yield-field__label">Temperature (°C)</span>
              <div className="yield-input-wrap">
                <span className="yield-input__icon">
                  <ThermometerIcon size={16} />
                </span>
                <input
                  type="number"
                  step="0.1"
                  className="yield-input"
                  value={form.temperature}
                  onChange={(e) => updateField('temperature', e.target.value)}
                />
              </div>
            </label>
          </div>

          <button type="submit" className="yield-submit-btn">
            <LeafIcon size={19} />
            <span>Get Recommendations</span>
          </button>
        </form>

        {/* Right Card: Recommended Crops */}
        <article className="dash-card crop-results-card">
          <div className="yield-section-banner">
            <SolidLeafIcon size={21} />
            <h2>Recommended Crops</h2>
          </div>

          <div className="rec-crop-list">
            {result.recommendations.map((crop) => (
              <div key={crop.id} className="rec-crop-item">
                <div className="rec-crop-item__thumb">
                  <img src={crop.image} alt={crop.name} />
                </div>

                <div className="rec-crop-item__body">
                  <div className="rec-crop-item__top">
                    <div className="rec-crop-item__title-group">
                      <span className="rec-crop-rank">#{crop.rank}</span>
                      <h3 className="rec-crop-name">{crop.name}</h3>
                    </div>

                    <span className="rec-crop-suitability">
                      <CheckIcon size={14} />
                      <span>Suitability: {crop.suitability}%</span>
                    </span>
                  </div>

                  <p className="rec-crop-desc">{crop.description}</p>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Bottom full-width strip: Recommendation Summary */}
      <section
        className="dash-card crop-summary-card"
        aria-label="Recommendation Summary"
      >
        <div className="crop-summary__brand">
          <span className="crop-summary__brand-icon">
            <SolidBarsIcon size={24} />
          </span>
          <h3>
            Recommendation
            <br />
            Summary
          </h3>
        </div>

        <div className="crop-summary__items">
          <div className="crop-summary__item">
            <span className="crop-summary__icon">
              <SproutIcon size={20} />
            </span>
            <div>
              <h4>Top Crop</h4>
              <p>
                {topCrop.name} ({topCrop.suitability}%)
              </p>
            </div>
          </div>

          <div className="crop-summary__item">
            <span className="crop-summary__icon">
              <LayersIcon size={20} />
            </span>
            <div>
              <h4>Soil Type</h4>
              <p>{summaryForm.soilType}</p>
            </div>
          </div>

          <div className="crop-summary__item">
            <span className="crop-summary__icon">
              <DropletIcon size={20} />
            </span>
            <div>
              <h4>Rainfall</h4>
              <p>{summaryForm.rainfall} mm</p>
            </div>
          </div>

          <div className="crop-summary__item">
            <span className="crop-summary__icon">
              <ThermometerIcon size={20} />
            </span>
            <div>
              <h4>Temperature</h4>
              <p>{summaryForm.temperature} °C</p>
            </div>
          </div>

          <div className="crop-summary__item">
            <span className="crop-summary__icon">
              <FlaskIcon size={19} />
            </span>
            <div>
              <h4>Soil pH</h4>
              <p>{summaryForm.soilPh}</p>
            </div>
          </div>

          <div className="crop-summary__item">
            <span className="crop-summary__icon">
              <LeafIcon size={20} />
            </span>
            <div>
              <h4>Season</h4>
              <p>{summaryForm.season}</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
