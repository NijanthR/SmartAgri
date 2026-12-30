import { useEffect, useState } from 'react'
import TopHeader from '../components/TopHeader'
import CustomSelect from '../components/CustomSelect'
import {
  CalendarOutlineIcon,
  CheckIcon,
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
import { TAMIL_NADU_DISTRICTS } from '../config/districts'
import {
  trCrop,
  trDistrict,
  trSeason,
  trSoil,
} from '../config/tamilData'
import { useLanguage } from '../config/useLanguage'

const DISTRICTS = TAMIL_NADU_DISTRICTS

const SEASONS = ['Rabi', 'Kharif', 'Summer / Zaid', 'Whole Year']

const SOIL_TYPES = [
  'Loamy',
  'Alluvial',
  'Clayey',
  'Clay Loam',
  'Red Loam',
  'Red Soil',
  'Black Cotton',
  'Black Soil',
  'Sandy Loam',
  'Sandy',
  'Laterite',
]

const IMAGE_BY_KEY = {
  rice: cropRiceImg,
  groundnut: cropGroundnutImg,
  maize: cropMaizeImg,
}

async function fetchDistrictWeather(district, signal) {
  const query = encodeURIComponent(district)
  const urls = [
    `/api/weather?district=${query}`,
    `http://127.0.0.1:8000/api/weather?district=${query}`,
  ]
  for (const url of urls) {
    try {
      const res = await fetch(url, { signal })
      const contentType = res.headers.get('content-type') || ''
      if (res.ok && contentType.includes('application/json')) {
        return await res.json()
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err
    }
  }
  return null
}

async function requestCropRecommendations(form, signal) {
  const humidityVal = parseFloat(form.humidity)
  const body = JSON.stringify({
    district: form.district,
    season: form.season,
    soil_type: form.soilType,
    soil_ph: parseFloat(form.soilPh) || 6.8,
    n: parseFloat(form.n) || 90,
    p: parseFloat(form.p) || 48,
    k: parseFloat(form.k) || 55,
    humidity: Number.isFinite(humidityVal) ? humidityVal : 78,
    temperature: parseFloat(form.temperature) || 27,
  })

  const endpoints = [
    '/api/recommend-crop',
    'http://127.0.0.1:8000/api/recommend-crop',
  ]

  let lastError = null
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal,
      })
      const contentType = res.headers.get('content-type') || ''
      if (res.ok && contentType.includes('application/json')) {
        return await res.json()
      }
      lastError = new Error(`Recommendation API responded with ${res.status}`)
    } catch (err) {
      if (err?.name === 'AbortError') throw err
      lastError = err
    }
  }
  throw lastError || new Error('Unable to reach FastAPI backend')
}

function mapApiRecommendations(data, appliedForm) {
  return {
    appliedForm: { ...appliedForm },
    recommendations: (data?.recommendations || []).map((item) => ({
      ...item,
      image: IMAGE_BY_KEY[item.image_key] || cropMaizeImg,
    })),
  }
}

export default function CropRecommendationPage({
  isSidebarOpen,
  onToggleSidebar,
  onBack,
  defaultDistrict = 'Coimbatore',
}) {
  const { lang, t } = useLanguage()
  const [form, setForm] = useState(() => ({
    district: defaultDistrict,
    season: 'Rabi',
    soilType: 'Loamy',
    soilPh: '7.1',
    n: '110',
    p: '55',
    k: '60',
    humidity: '78',
    temperature: '27',
  }))
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [hasApiError, setHasApiError] = useState(false)

  // Auto-fill temperature & relative humidity when District changes
  useEffect(() => {
    const controller = new AbortController()
    fetchDistrictWeather(form.district, controller.signal)
      .then((weather) => {
        if (!weather) return
        setForm((prev) => ({
          ...prev,
          temperature:
            weather.temp_c !== undefined
              ? String(weather.temp_c)
              : prev.temperature,
          humidity:
            weather.humidity_pct !== undefined
              ? String(weather.humidity_pct)
              : prev.humidity,
        }))
      })
      .catch(() => {
        // Keep manual climate values if weather API is unavailable
      })
    return () => controller.abort()
  }, [form.district])

  // Run live ML crop recommendation whenever inputs change (debounced 150ms)
  useEffect(() => {
    const controller = new AbortController()
    const snapshot = { ...form }
    const timerId = window.setTimeout(() => {
      setLoading(true)
      setHasApiError(false)
      requestCropRecommendations(snapshot, controller.signal)
        .then((data) => {
          if (Array.isArray(data?.recommendations) && data.recommendations.length > 0) {
            setResult(mapApiRecommendations(data, snapshot))
          }
          setLoading(false)
        })
        .catch((err) => {
          if (err?.name === 'AbortError') return
          setHasApiError(true)
          setLoading(false)
        })
    }, 150)

    return () => {
      window.clearTimeout(timerId)
      controller.abort()
    }
  }, [form])

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const snapshot = { ...form }
    setLoading(true)
    setHasApiError(false)
    try {
      const data = await requestCropRecommendations(snapshot)
      if (Array.isArray(data?.recommendations) && data.recommendations.length > 0) {
        setResult(mapApiRecommendations(data, snapshot))
      }
    } catch {
      setHasApiError(true)
    } finally {
      setLoading(false)
    }
  }

  const apiError = hasApiError
    ? lang === 'ta'
      ? 'FastAPI சர்வரை (port 8000) இணைக்க முடியவில்லை. பயிர் பரிந்துரை மாதிரிக்கு uvicorn இயக்கவும்.'
      : 'Unable to reach FastAPI backend (port 8000). Start uvicorn to run live Crop Recommendation predictions.'
    : ''

  const recommendations = result?.recommendations || []
  const topCrop = recommendations[0] || null
  const summaryForm = result?.appliedForm || form

  return (
    <main className="homepage crop-rec-page" aria-label="Crop Recommendation">
      <TopHeader
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={onToggleSidebar}
        onBack={onBack}
        titleIconSrc={cropHeaderIcon}
        title={t('cropRecTitle')}
        subtitle={t('cropRecSub')}
        showSearch={false}
      />

      {/* Middle 2-column layout: Field Information form on left, Recommended Crops on right */}
      <section
        className="crop-rec-layout"
        aria-label={t('cropRecTitle')}
      >
        {/* Left Card: Field Information */}
        <form className="dash-card crop-form-card" onSubmit={handleSubmit}>
          <div className="yield-section-banner">
            <span className="yield-section-banner__icon">
              <LayersIcon size={20} />
            </span>
            <h2>{t('fieldInfoTitle')}</h2>
          </div>

          <div className="yield-grid-2">
            <div className="yield-field">
              <span className="yield-field__label">
                {t('districtLabel')} <span className="yield-req">*</span>
              </span>
              <CustomSelect
                value={form.district}
                onChange={(val) => updateField('district', val)}
                options={DISTRICTS}
                getOptionLabel={(v) => trDistrict(v, lang)}
                searchPlaceholder={lang === 'ta' ? 'தேடுக...' : 'Search...'}
                emptyText={lang === 'ta' ? 'பொருத்தமில்லை' : 'No matches'}
                icon={<MapPinIcon size={15} />}
                ariaLabel={t('districtLabel')}
              />
            </div>

            <div className="yield-field">
              <span className="yield-field__label">
                {t('seasonLabel')} <span className="yield-req">*</span>
              </span>
              <CustomSelect
                value={form.season}
                onChange={(val) => updateField('season', val)}
                options={SEASONS}
                getOptionLabel={(v) => trSeason(v, lang)}
                icon={<CalendarOutlineIcon size={15} />}
                ariaLabel={t('seasonLabel')}
              />
            </div>

            <div className="yield-field">
              <span className="yield-field__label">
                {t('soilTypeLabel')} <span className="yield-req">*</span>
              </span>
              <CustomSelect
                value={form.soilType}
                onChange={(val) => updateField('soilType', val)}
                options={SOIL_TYPES}
                getOptionLabel={(v) => trSoil(v, lang)}
                icon={<SoilMoundIcon size={16} />}
                ariaLabel={t('soilTypeLabel')}
              />
            </div>

            <label className="yield-field">
              <span className="yield-field__label">{t('soilPhLabel')}</span>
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
              <span className="yield-field__label">{t('humidityLabel')}</span>
              <div className="yield-input-wrap">
                <span className="yield-input__icon">
                  <DropletIcon size={16} />
                </span>
                <input
                  type="number"
                  step="1"
                  min="5"
                  max="100"
                  className="yield-input"
                  value={form.humidity}
                  onChange={(e) => updateField('humidity', e.target.value)}
                />
              </div>
            </label>

            <label className="yield-field">
              <span className="yield-field__label">{t('avgTempLabel')}</span>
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

          {apiError && (
            <p className="pest-upload-error" role="alert">
              {apiError}
            </p>
          )}

          <button type="submit" className="yield-submit-btn" disabled={loading}>
            <LeafIcon size={19} />
            <span>
              {loading
                ? lang === 'ta'
                  ? 'கணிக்கிறது...'
                  : 'Analyzing...'
                : t('getRecommendationsBtn')}
            </span>
          </button>
        </form>

        {/* Right Card: Recommended Crops */}
        <article className="dash-card crop-results-card">
          <div className="yield-section-banner">
            <SolidLeafIcon size={21} />
            <h2>{t('recommendedCropsTitle')}</h2>
          </div>

          <div className="rec-crop-list">
            {recommendations.length > 0 ? (
              recommendations.map((crop) => (
                <div key={crop.id} className="rec-crop-item">
                  <div className="rec-crop-item__thumb">
                    <img src={crop.image} alt={crop.name} />
                  </div>

                  <div className="rec-crop-item__body">
                    <div className="rec-crop-item__top">
                      <div className="rec-crop-item__title-group">
                        <span className="rec-crop-rank">#{crop.rank}</span>
                        <h3 className="rec-crop-name">
                          {lang === 'ta' && crop.name_ta
                            ? crop.name_ta
                            : trCrop(crop.name, lang)}
                        </h3>
                      </div>

                      <span className="rec-crop-suitability">
                        <CheckIcon size={14} />
                        <span>{t('suitabilityLabel')} {crop.suitability}%</span>
                      </span>
                    </div>

                    <p className="rec-crop-desc">
                      {lang === 'ta' && (crop.description_ta || crop.descriptionTa)
                        ? crop.description_ta || crop.descriptionTa
                        : crop.description}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="rec-crop-item">
                <div className="rec-crop-item__body">
                  <p className="rec-crop-desc">
                    {lang === 'ta'
                      ? 'மாதிரி கணிப்பை ஏற்றுகிறது...'
                      : 'Running 57-crop Random Forest recommendation model...'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </article>
      </section>

      {/* Bottom full-width strip: Recommendation Summary */}
      <section
        className="dash-card crop-summary-card"
        aria-label={t('recommendationSummary').replace('\n', ' ')}
      >
        <div className="crop-summary__brand">
          <span className="crop-summary__brand-icon">
            <SolidBarsIcon size={24} />
          </span>
          <h3>
            {t('recommendationSummary').split('\n')[0]}
            <br />
            {t('recommendationSummary').split('\n')[1] || ''}
          </h3>
        </div>

        <div className="crop-summary__items">
          <div className="crop-summary__item">
            <span className="crop-summary__icon">
              <SproutIcon size={20} />
            </span>
            <div>
              <h4>{t('topCropLabel')}</h4>
              <p>
                {topCrop
                  ? `${
                      lang === 'ta' && topCrop.name_ta
                        ? topCrop.name_ta
                        : trCrop(topCrop.name, lang)
                    } (${topCrop.suitability}%)`
                  : '—'}
              </p>
            </div>
          </div>

          <div className="crop-summary__item">
            <span className="crop-summary__icon">
              <LayersIcon size={20} />
            </span>
            <div>
              <h4>{t('soilTypeLabel')}</h4>
              <p>{trSoil(summaryForm.soilType, lang)}</p>
            </div>
          </div>

          <div className="crop-summary__item">
            <span className="crop-summary__icon">
              <DropletIcon size={20} />
            </span>
            <div>
              <h4>{t('humidity')}</h4>
              <p>{summaryForm.humidity}%</p>
            </div>
          </div>

          <div className="crop-summary__item">
            <span className="crop-summary__icon">
              <ThermometerIcon size={20} />
            </span>
            <div>
              <h4>{t('temperatureLabel')}</h4>
              <p>{summaryForm.temperature} °C</p>
            </div>
          </div>

          <div className="crop-summary__item">
            <span className="crop-summary__icon">
              <FlaskIcon size={19} />
            </span>
            <div>
              <h4>{t('soilPhLabel')}</h4>
              <p>{summaryForm.soilPh}</p>
            </div>
          </div>

          <div className="crop-summary__item">
            <span className="crop-summary__icon">
              <LeafIcon size={20} />
            </span>
            <div>
              <h4>{t('seasonLabel')}</h4>
              <p>{trSeason(summaryForm.season, lang)}</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
