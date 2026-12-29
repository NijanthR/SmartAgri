import { useEffect, useState } from 'react'
import TopHeader from '../components/TopHeader'
import CustomSelect from '../components/CustomSelect'
import {
  BagIcon,
  BarChartIcon,
  CalendarOutlineIcon,
  ClipboardCheckIcon,
  CoinsStackIcon,
  DropletIcon,
  FieldPlotIcon,
  HarvestBundleIcon,
  InfoOutlineIcon,
  LeafIcon,
  LeafSquareBadgeIcon,
  MapPinIcon,
  RupeeBagIcon,
  ShieldCheckIcon,
  SoilMoundIcon,
  TargetIcon,
  ThermometerIcon,
  TrendArrowUpIcon,
  TrendUpBarsIcon,
} from '../components/Icons'
import yieldHeaderIcon from '../assets/model-yield-icon.png'
import yieldBannerBg from '../assets/yield-banner-bg.jpg'
import { TAMIL_NADU_DISTRICTS } from '../config/districts'
import { useLanguage } from '../config/useLanguage'

const PRODUCTION_CROPS = [
  'Rice',
  'Maize',
  'Groundnut',
  'Sugarcane',
  'Turmeric',
  'Banana',
  'Cotton (Lint)',
  'Coconut',
  'Arecanut',
  'Arhar/Tur',
  'Bajra',
  'Cashewnut',
  'Castor Seed',
  'Coriander',
  'Dry Chillies',
  'Gram',
  'Horse-gram',
  'Jowar (Sorghum)',
  'Moong (Green Gram)',
  'Onion',
  'Ragi',
  'Sesamum',
  'Sunflower',
  'Sweet Potato',
  'Tapioca',
  'Urad',
]

const DEFAULT_FACTORS = {
  optimalPh: [6.0, 7.5],
  optimalRain: [600, 1100],
  optimalTemp: [23, 32],
  optimalNpk: { n: '80 – 120', p: '40 – 60', k: '40 – 60' },
}

const DISTRICTS = TAMIL_NADU_DISTRICTS
const SEASONS = ['Kharif', 'Rabi', 'Summer / Zaid', 'Whole Year', 'Autumn', 'Winter']
const YEARS = ['2026', '2020', '2018', '2015', '2012', '2010', '2005']

function formatINR(amount) {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—'
  const rounded = Math.round(amount)
  const sign = rounded < 0 ? '-₹' : '₹'
  return `${sign}${Math.abs(rounded).toLocaleString('en-IN')}`
}

async function requestProductionPrediction(form, signal) {
  const body = JSON.stringify({
    crop: form.crop,
    district: form.district,
    season: form.season,
    year: parseInt(form.year, 10) || 2026,
    area: Math.max(0.1, parseFloat(form.area) || 2.5),
  })

  const endpoints = [
    '/api/predict-production',
    'http://127.0.0.1:8000/api/predict-production',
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
      lastError = new Error(`Prediction API responded with ${res.status}`)
    } catch (err) {
      if (err?.name === 'AbortError') throw err
      lastError = err
    }
  }
  throw lastError || new Error('Unable to reach FastAPI prediction server')
}

function mapApiResult(data) {
  return {
    crop: data.crop,
    district: data.district,
    yieldDisplay: data.yield_display,
    confidence: data.confidence,
    totalProductionDisplay: data.total_production_display,
    expectedRevenue: data.expected_revenue,
    estimatedCost: data.estimated_cost,
    netProfit: data.net_profit,
    districtAvgDisplay: data.district_avg_display,
    diffPct: data.diff_pct,
    modelFile: data.model_file,
    profile: {
      optimalPh: data.optimal_ph || DEFAULT_FACTORS.optimalPh,
      optimalRain: data.optimal_rain || DEFAULT_FACTORS.optimalRain,
      optimalTemp: data.optimal_temp || DEFAULT_FACTORS.optimalTemp,
      optimalNpk: data.optimal_npk || DEFAULT_FACTORS.optimalNpk,
    },
  }
}

export default function YieldPredictionPage({
  isSidebarOpen,
  onToggleSidebar,
  onBack,
  defaultDistrict = 'Erode',
}) {
  const { t } = useLanguage()
  const [form, setForm] = useState(() => ({
    crop: 'Rice',
    district: defaultDistrict,
    season: 'Kharif',
    year: '2026',
    area: '2.5',
  }))
  const [result, setResult] = useState(null)
  const [isPredicting, setIsPredicting] = useState(true)
  const [apiError, setApiError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const timerId = window.setTimeout(() => {
      setIsPredicting(true)
      setApiError('')
      requestProductionPrediction(form, controller.signal)
        .then((data) => {
          setResult(mapApiResult(data))
          setIsPredicting(false)
        })
        .catch((err) => {
          if (err?.name === 'AbortError') return
          setApiError(
            'Unable to reach FastAPI backend (port 8000). Start uvicorn to run live CatBoost predictions.',
          )
          setIsPredicting(false)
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
    setIsPredicting(true)
    setApiError('')
    try {
      const data = await requestProductionPrediction(form)
      setResult(mapApiResult(data))
    } catch {
      setApiError(
        'Unable to reach FastAPI backend (port 8000). Start uvicorn to run live CatBoost predictions.',
      )
    } finally {
      setIsPredicting(false)
    }
  }

  const isAboveAvg = (result?.diffPct ?? 0) >= 0
  const absDiffText = result ? `${Math.abs(result.diffPct).toFixed(1)}%` : '0.0%'
  const factors = result?.profile || DEFAULT_FACTORS

  return (
    <main className="homepage yield-page" aria-label="Yield Prediction">
      <TopHeader
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={onToggleSidebar}
        onBack={onBack}
        titleIconSrc={yieldHeaderIcon}
        title={t('yieldPageTitle')}
        subtitle={t('yieldPageSub')}
        showSearch={false}
      />

      {/* Middle 2-column form + prediction result layout */}
      <section className="yield-main-layout" aria-label={t('yieldPageTitle')}>
        {/* Left Card: Crop & Location Form */}
        <form className="dash-card yield-form-card" onSubmit={handleSubmit}>
          <div className="yield-section-banner">
            <LeafSquareBadgeIcon size={22} />
            <h2>{t('cropLocationDetails')}</h2>
          </div>

          <div className="yield-grid-2">
            <div className="yield-field">
              <span className="yield-field__label">
                {t('cropLabel')} <span className="yield-req">*</span>
              </span>
              <CustomSelect
                value={form.crop}
                onChange={(val) => updateField('crop', val)}
                options={PRODUCTION_CROPS}
                icon={<LeafIcon size={15} />}
                ariaLabel={t('cropLabel')}
              />
            </div>

            <div className="yield-field">
              <span className="yield-field__label">
                {t('districtLabel')} <span className="yield-req">*</span>
              </span>
              <CustomSelect
                value={form.district}
                onChange={(val) => updateField('district', val)}
                options={DISTRICTS}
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
                icon={<CalendarOutlineIcon size={15} />}
                ariaLabel={t('seasonLabel')}
              />
            </div>

            <div className="yield-field">
              <span className="yield-field__label">
                {t('yearLabel')} <span className="yield-req">*</span>
              </span>
              <CustomSelect
                value={form.year}
                onChange={(val) => updateField('year', val)}
                options={YEARS}
                icon={<CalendarOutlineIcon size={15} />}
                ariaLabel={t('yearLabel')}
              />
            </div>
          </div>

          <label className="yield-field">
            <span className="yield-field__label">
              {t('areaLabel')} <span className="yield-req">*</span>
            </span>
            <div className="yield-input-wrap">
              <span className="yield-input__icon">
                <FieldPlotIcon size={15} />
              </span>
              <input
                type="number"
                step="0.1"
                min="0.1"
                className="yield-input"
                value={form.area}
                onChange={(e) => updateField('area', e.target.value)}
                required
              />
            </div>
          </label>

          {apiError && (
            <p className="pest-upload-error" role="alert">
              {apiError}
            </p>
          )}

          <button type="submit" className="yield-submit-btn" disabled={isPredicting}>
            <BarChartIcon size={19} />
            <span>{isPredicting ? t('predictingBtn') : t('predictYieldBtn')}</span>
          </button>
        </form>

        {/* Right Card: Prediction Result */}
        <article className="dash-card yield-result-card" aria-busy={isPredicting}>
          <div className="yield-section-banner">
            <span className="yield-section-banner__icon">
              <TargetIcon size={20} />
            </span>
            <h2>{t('predictionResult')}</h2>
          </div>

          <div
            className="yield-hero-banner"
            style={{ backgroundImage: `url(${yieldBannerBg})` }}
          >
            <div className="yield-hero-banner__content">
              <span className="yield-hero-banner__eyebrow">
                {t('estimatedYield')} • {result?.district || form.district}
              </span>
              <div className="yield-hero-banner__value">
                {result ? result.yieldDisplay : isPredicting ? t('predictingBtn') : '—'}
              </div>
              <div className="yield-hero-banner__confidence">
                <ShieldCheckIcon size={15} />
                <span>
                  {result
                    ? `${t('confidenceLabel')} ${result.confidence} • ${result.modelFile}`
                    : t('waitingCatboost')}
                </span>
              </div>
            </div>
          </div>

          <div className="yield-stats-grid">
            <div className="yield-stat-card yield-stat-card--green">
              <span className="yield-stat-card__icon">
                <HarvestBundleIcon size={24} />
              </span>
              <span className="yield-stat-card__label">{t('totalProduction')}</span>
              <strong className="yield-stat-card__value">
                {result ? result.totalProductionDisplay : '—'}
              </strong>
            </div>

            <div className="yield-stat-card yield-stat-card--green">
              <span className="yield-stat-card__icon">
                <CoinsStackIcon size={24} />
              </span>
              <span className="yield-stat-card__label">{t('expectedRevenue')}</span>
              <strong className="yield-stat-card__value">
                {formatINR(result?.expectedRevenue)}
              </strong>
            </div>

            <div className="yield-stat-card yield-stat-card--orange">
              <span className="yield-stat-card__icon">
                <RupeeBagIcon size={24} />
              </span>
              <span className="yield-stat-card__label">{t('estimatedCost')}</span>
              <strong className="yield-stat-card__value">
                {formatINR(result?.estimatedCost)}
              </strong>
            </div>

            <div className="yield-stat-card yield-stat-card--green">
              <span className="yield-stat-card__icon">
                <TrendUpBarsIcon size={24} />
              </span>
              <span className="yield-stat-card__label">{t('netProfit')}</span>
              <strong className="yield-stat-card__value">
                {formatINR(result?.netProfit)}
              </strong>
            </div>
          </div>

          <div className="yield-insight-box">
            <span className="yield-insight-box__icon">
              <InfoOutlineIcon size={20} />
            </span>
            <div className="yield-insight-box__body">
              <strong>{t('insightTitle')}</strong>
              <p>
                {result
                  ? `In ${result.district}, predicted yield is ${isAboveAvg ? 'higher' : 'lower'} than the whole-year baseline (${result.districtAvgDisplay}) by ${absDiffText}.`
                  : t('insightDefault')}
              </p>
            </div>
            {result && (
              <span
                className={`yield-insight-pill ${isAboveAvg ? 'yield-insight-pill--up' : 'yield-insight-pill--down'}`}
              >
                <TrendArrowUpIcon size={13} />
                <span>
                  {isAboveAvg ? '+' : '-'}
                  {absDiffText}
                </span>
              </span>
            )}
          </div>
        </article>
      </section>

      {/* Bottom full-width strip: Key Factors */}
      <section className="dash-card yield-factors-card" aria-label={t('keyFactors')}>
        <div className="yield-factors__brand">
          <span className="yield-factors__brand-icon">
            <ClipboardCheckIcon size={23} />
          </span>
          <h3>{t('keyFactors')}</h3>
        </div>

        <div className="yield-factors__items">
          <div className="yield-factors__item">
            <span className="yield-factors__icon">
              <LeafIcon size={20} />
            </span>
            <div>
              <h4>{t('cropLabel')}</h4>
              <p>{result?.crop || form.crop}</p>
            </div>
          </div>

          <div className="yield-factors__item">
            <span className="yield-factors__icon">
              <SoilMoundIcon size={21} />
            </span>
            <div>
              <h4>{t('soilPhLabel')}</h4>
              <p>
                {factors.optimalPh[0].toFixed(1)} – {factors.optimalPh[1].toFixed(1)}
                <br />
                {t('optimalLabel')}
              </p>
            </div>
          </div>

          <div className="yield-factors__item">
            <span className="yield-factors__icon">
              <DropletIcon size={20} />
            </span>
            <div>
              <h4>{t('rainfall')}</h4>
              <p>
                {factors.optimalRain[0].toLocaleString('en-IN')} –{' '}
                {factors.optimalRain[1].toLocaleString('en-IN')} mm
                <br />
                {t('idealLabel')}
              </p>
            </div>
          </div>

          <div className="yield-factors__item">
            <span className="yield-factors__icon">
              <ThermometerIcon size={20} />
            </span>
            <div>
              <h4>{t('temperatureLabel')}</h4>
              <p>
                {factors.optimalTemp[0]} – {factors.optimalTemp[1]} °C
                <br />
                {t('optimalLabel')}
              </p>
            </div>
          </div>

          <div className="yield-factors__item">
            <span className="yield-factors__icon">
              <BagIcon size={21} />
            </span>
            <div>
              <h4>{t('npkLabel')}</h4>
              <p>
                N: {factors.optimalNpk.n}
                <br />
                P: {factors.optimalNpk.p}
                <br />
                K: {factors.optimalNpk.k}
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
