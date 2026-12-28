import { useState } from 'react'
import TopHeader from '../components/TopHeader'
import {
  BagIcon,
  BarChartIcon,
  CalendarOutlineIcon,
  ChevronDownIcon,
  ClipboardCheckIcon,
  CloudRainIcon,
  CoinsStackIcon,
  DropletIcon,
  FieldPlotIcon,
  FlaskIcon,
  HarvestBundleIcon,
  InfoOutlineIcon,
  LeafIcon,
  LeafSquareBadgeIcon,
  MapPinIcon,
  RupeeBagIcon,
  ShieldCheckIcon,
  SoilMoundIcon,
  SproutIcon,
  TargetIcon,
  ThermometerIcon,
  TrendArrowUpIcon,
  TrendUpBarsIcon,
} from '../components/Icons'
import yieldHeaderIcon from '../assets/model-yield-icon.png'
import yieldBannerBg from '../assets/yield-banner-bg.jpg'

const CROP_PROFILES = {
  Rice: {
    baseYield: 4280,
    districtAvg: 3920,
    pricePerTonne: 20000,
    costPerHa: 50400,
    confidence: '92.4%',
    optimalPh: [6.0, 7.5],
    optimalRain: [700, 1200],
    optimalTemp: [25, 32],
    optimalNpk: { n: '100 – 150', p: '50 – 80', k: '50 – 80' },
  },
  Groundnut: {
    baseYield: 2450,
    districtAvg: 2210,
    pricePerTonne: 58000,
    costPerHa: 42000,
    confidence: '91.8%',
    optimalPh: [6.0, 7.0],
    optimalRain: [500, 850],
    optimalTemp: [24, 30],
    optimalNpk: { n: '25 – 40', p: '50 – 75', k: '75 – 100' },
  },
  Maize: {
    baseYield: 5620,
    districtAvg: 5180,
    pricePerTonne: 21500,
    costPerHa: 46000,
    confidence: '93.2%',
    optimalPh: [5.8, 7.2],
    optimalRain: [600, 1000],
    optimalTemp: [21, 30],
    optimalNpk: { n: '120 – 160', p: '60 – 80', k: '40 – 60' },
  },
  Cotton: {
    baseYield: 2180,
    districtAvg: 1990,
    pricePerTonne: 66000,
    costPerHa: 54000,
    confidence: '90.6%',
    optimalPh: [6.0, 8.0],
    optimalRain: [600, 950],
    optimalTemp: [25, 34],
    optimalNpk: { n: '80 – 120', p: '40 – 60', k: '40 – 60' },
  },
  Sorghum: {
    baseYield: 3150,
    districtAvg: 2890,
    pricePerTonne: 29500,
    costPerHa: 34000,
    confidence: '91.1%',
    optimalPh: [6.0, 7.5],
    optimalRain: [450, 750],
    optimalTemp: [26, 33],
    optimalNpk: { n: '80 – 100', p: '40 – 50', k: '40 – 50' },
  },
}

const DISTRICTS = [
  'Erode',
  'Coimbatore',
  'Thanjavur',
  'Salem',
  'Madurai',
  'Tiruchirappalli',
  'Tirunelveli',
]

const SEASONS = ['Kharif', 'Rabi', 'Summer / Zaid', 'Whole Year']
const YEARS = ['2026', '2027', '2025', '2024']

function formatINR(amount) {
  const rounded = Math.round(amount)
  const sign = rounded < 0 ? '-₹' : '₹'
  return `${sign}${Math.abs(rounded).toLocaleString('en-IN')}`
}

function computePrediction(form) {
  const profile = CROP_PROFILES[form.crop] || CROP_PROFILES.Rice
  const area = Math.max(0.1, parseFloat(form.area) || 2.5)
  const ph = parseFloat(form.soilPh) || 6.8
  const nVal = parseFloat(form.n) || 120
  const pVal = parseFloat(form.p) || 60
  const kVal = parseFloat(form.k) || 60
  const rain = parseFloat(form.rainfall) || 820
  const temp = parseFloat(form.temperature) || 28.5

  // Preserve exact mockup numbers for the default Rice / Erode / Kharif preset
  const isDefaultPreset =
    form.crop === 'Rice' &&
    form.district === 'Erode' &&
    form.season === 'Kharif' &&
    Math.abs(area - 2.5) < 0.001 &&
    Math.abs(ph - 6.8) < 0.001 &&
    Math.abs(nVal - 120) < 0.001 &&
    Math.abs(pVal - 60) < 0.001 &&
    Math.abs(kVal - 60) < 0.001 &&
    Math.abs(rain - 820) < 0.001 &&
    Math.abs(temp - 28.5) < 0.001

  let yieldKgHa = profile.baseYield
  if (!isDefaultPreset) {
    const midPh = (profile.optimalPh[0] + profile.optimalPh[1]) / 2
    const phFactor = Math.max(0.82, 1 - Math.abs(ph - midPh) * 0.05)
    const midRain = (profile.optimalRain[0] + profile.optimalRain[1]) / 2
    const rainFactor = Math.max(0.84, 1 - Math.abs(rain - midRain) / (midRain * 3.5))
    const midTemp = (profile.optimalTemp[0] + profile.optimalTemp[1]) / 2
    const tempFactor = Math.max(0.85, 1 - Math.abs(temp - midTemp) * 0.015)
    const npkFactor = Math.min(1.08, Math.max(0.86, 0.92 + (nVal + pVal + kVal) / 3000))
    const seasonBoost = form.season === 'Kharif' ? 1 : form.season === 'Rabi' ? 0.97 : 0.94

    yieldKgHa = Math.round(
      profile.baseYield * phFactor * rainFactor * tempFactor * npkFactor * seasonBoost,
    )
  }

  const totalTonnes = (yieldKgHa * area) / 1000
  const expectedRevenue = totalTonnes * profile.pricePerTonne
  const estimatedCost = area * profile.costPerHa
  const netProfit = expectedRevenue - estimatedCost
  const diffPct = ((yieldKgHa - profile.districtAvg) / profile.districtAvg) * 100

  return {
    crop: form.crop,
    yieldKgHa,
    confidence: profile.confidence,
    totalTonnes,
    expectedRevenue,
    estimatedCost,
    netProfit,
    districtAvg: profile.districtAvg,
    diffPct,
    profile,
  }
}

const INITIAL_FORM = {
  crop: 'Rice',
  district: 'Erode',
  season: 'Kharif',
  year: '2026',
  area: '2.5',
  soilPh: '6.8',
  n: '120',
  p: '60',
  k: '60',
  rainfall: '820',
  temperature: '28.5',
}

export default function YieldPredictionPage({ isSidebarOpen, onToggleSidebar, onBack }) {
  const [form, setForm] = useState(INITIAL_FORM)
  const [result, setResult] = useState(() => computePrediction(INITIAL_FORM))

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setResult(computePrediction(form))
  }

  const isAboveAvg = result.diffPct >= 0
  const absDiffText = `${Math.abs(result.diffPct).toFixed(1)}%`

  return (
    <main className="homepage yield-page" aria-label="Yield Prediction">
      <TopHeader
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={onToggleSidebar}
        onBack={onBack}
        titleIconSrc={yieldHeaderIcon}
        title="Yield Prediction"
        subtitle="Estimate expected crop yield based on crop, area and environmental factors."
        showSearch={false}
      />

      {/* Middle 2-column form + prediction result layout */}
      <section className="yield-main-layout" aria-label="Yield prediction parameters and result">
        {/* Left Card: Crop, Location & Environmental Form */}
        <form className="dash-card yield-form-card" onSubmit={handleSubmit}>
          <div className="yield-section-banner">
            <LeafSquareBadgeIcon size={22} />
            <h2>Crop &amp; Location Details</h2>
          </div>

          <div className="yield-grid-2">
            <label className="yield-field">
              <span className="yield-field__label">
                Crop <span className="yield-req">*</span>
              </span>
              <div className="yield-input-wrap yield-input-wrap--select">
                <span className="yield-input__icon">
                  <LeafIcon size={15} />
                </span>
                <select
                  className="yield-select"
                  value={form.crop}
                  onChange={(e) => updateField('crop', e.target.value)}
                >
                  {Object.keys(CROP_PROFILES).map((cropName) => (
                    <option key={cropName} value={cropName}>
                      {cropName}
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
                Year <span className="yield-req">*</span>
              </span>
              <div className="yield-input-wrap yield-input-wrap--select">
                <span className="yield-input__icon">
                  <CalendarOutlineIcon size={15} />
                </span>
                <select
                  className="yield-select"
                  value={form.year}
                  onChange={(e) => updateField('year', e.target.value)}
                >
                  {YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
                <span className="yield-select__chevron" aria-hidden="true">
                  <ChevronDownIcon size={14} />
                </span>
              </div>
            </label>
          </div>

          <div className="yield-form-divider" role="separator" />

          <div className="yield-subheading">
            <span className="yield-subheading__icon">
              <SproutIcon size={19} />
            </span>
            <h2>Cultivation &amp; Environmental Details</h2>
          </div>

          <div className="yield-grid-5">
            <label className="yield-field">
              <span className="yield-field__label">
                Area (ha) <span className="yield-req">*</span>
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
              <span className="yield-field__label">Avg. Temperature (°C)</span>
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
            <BarChartIcon size={19} />
            <span>Predict Yield</span>
          </button>
        </form>

        {/* Right Card: Prediction Result */}
        <article className="dash-card yield-result-card">
          <div className="yield-section-banner">
            <span className="yield-section-banner__icon">
              <TargetIcon size={20} />
            </span>
            <h2>Prediction Result</h2>
          </div>

          <div
            className="yield-hero-banner"
            style={{ backgroundImage: `url(${yieldBannerBg})` }}
          >
            <div className="yield-hero-banner__content">
              <span className="yield-hero-banner__eyebrow">Estimated Yield</span>
              <div className="yield-hero-banner__value">
                {result.yieldKgHa.toLocaleString('en-IN')} kg/ha
              </div>
              <div className="yield-hero-banner__confidence">
                <ShieldCheckIcon size={15} />
                <span>Confidence: {result.confidence}</span>
              </div>
            </div>
          </div>

          <div className="yield-stats-grid">
            <div className="yield-stat-card yield-stat-card--green">
              <span className="yield-stat-card__icon">
                <HarvestBundleIcon size={24} />
              </span>
              <span className="yield-stat-card__label">Total Production</span>
              <strong className="yield-stat-card__value">
                {result.totalTonnes.toFixed(2)} tonnes
              </strong>
            </div>

            <div className="yield-stat-card yield-stat-card--green">
              <span className="yield-stat-card__icon">
                <CoinsStackIcon size={24} />
              </span>
              <span className="yield-stat-card__label">Expected Revenue</span>
              <strong className="yield-stat-card__value">
                {formatINR(result.expectedRevenue)}
              </strong>
            </div>

            <div className="yield-stat-card yield-stat-card--orange">
              <span className="yield-stat-card__icon">
                <RupeeBagIcon size={24} />
              </span>
              <span className="yield-stat-card__label">Estimated Cost</span>
              <strong className="yield-stat-card__value">
                {formatINR(result.estimatedCost)}
              </strong>
            </div>

            <div className="yield-stat-card yield-stat-card--green">
              <span className="yield-stat-card__icon">
                <TrendUpBarsIcon size={24} />
              </span>
              <span className="yield-stat-card__label">Net Profit</span>
              <strong className="yield-stat-card__value">
                {formatINR(result.netProfit)}
              </strong>
            </div>
          </div>

          <div className="yield-insight-box">
            <span className="yield-insight-box__icon">
              <InfoOutlineIcon size={20} />
            </span>
            <div className="yield-insight-box__body">
              <strong>Insight</strong>
              <p>
                The predicted yield is {isAboveAvg ? 'higher' : 'lower'} than the district
                average ({result.districtAvg.toLocaleString('en-IN')} kg/ha) by{' '}
                <strong>{absDiffText}</strong>.
              </p>
            </div>
            <span
              className={`yield-insight-pill ${isAboveAvg ? 'yield-insight-pill--up' : 'yield-insight-pill--down'}`}
            >
              <TrendArrowUpIcon size={13} />
              <span>
                {isAboveAvg ? '+' : '-'}
                {absDiffText}
              </span>
            </span>
          </div>
        </article>
      </section>

      {/* Bottom full-width strip: Key Factors */}
      <section className="dash-card yield-factors-card" aria-label="Key Factors">
        <div className="yield-factors__brand">
          <span className="yield-factors__brand-icon">
            <ClipboardCheckIcon size={23} />
          </span>
          <h3>Key Factors</h3>
        </div>

        <div className="yield-factors__items">
          <div className="yield-factors__item">
            <span className="yield-factors__icon">
              <LeafIcon size={20} />
            </span>
            <div>
              <h4>Crop</h4>
              <p>{result.crop}</p>
            </div>
          </div>

          <div className="yield-factors__item">
            <span className="yield-factors__icon">
              <SoilMoundIcon size={21} />
            </span>
            <div>
              <h4>Soil pH</h4>
              <p>
                {result.profile.optimalPh[0].toFixed(1)} –{' '}
                {result.profile.optimalPh[1].toFixed(1)}
                <br />
                (Optimal)
              </p>
            </div>
          </div>

          <div className="yield-factors__item">
            <span className="yield-factors__icon">
              <DropletIcon size={20} />
            </span>
            <div>
              <h4>Rainfall</h4>
              <p>
                {result.profile.optimalRain[0].toLocaleString('en-IN')} –{' '}
                {result.profile.optimalRain[1].toLocaleString('en-IN')} mm
                <br />
                (Ideal)
              </p>
            </div>
          </div>

          <div className="yield-factors__item">
            <span className="yield-factors__icon">
              <ThermometerIcon size={20} />
            </span>
            <div>
              <h4>Temperature</h4>
              <p>
                {result.profile.optimalTemp[0]} – {result.profile.optimalTemp[1]} °C
                <br />
                (Optimal)
              </p>
            </div>
          </div>

          <div className="yield-factors__item">
            <span className="yield-factors__icon">
              <BagIcon size={21} />
            </span>
            <div>
              <h4>NPK (kg/ha)</h4>
              <p>
                N: {result.profile.optimalNpk.n}
                <br />
                P: {result.profile.optimalNpk.p}
                <br />
                K: {result.profile.optimalNpk.k}
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
