import { useEffect, useState } from 'react'
import {
  CloudRainIcon,
  DropletIcon,
  MapPinIcon,
  SunCloudIcon,
  ThermometerIcon,
  WindIcon,
} from '../Icons'
import { backgroundImages } from '../../config/backgrounds'
import { trDistrict, trUnitText, trWeatherCond } from '../../config/tamilData'
import { useLanguage } from '../../config/useLanguage'

const FALLBACK_WEATHER = {
  temp_display: '28°C',
  condition: 'Partly Cloudy',
  condition_main: 'Clouds',
  humidity_display: '68%',
  wind_display: '12 km/h',
  rainfall_display: '0 mm',
  feels_like_display: '31°C',
}

async function fetchDistrictWeather(district, signal) {
  const encoded = encodeURIComponent(district)
  const endpoints = [
    `/api/weather?district=${encoded}`,
    `http://127.0.0.1:8000/api/weather?district=${encoded}`,
  ]

  let lastError = null
  for (const url of endpoints) {
    try {
      const res = await fetch(url, { signal })
      const contentType = res.headers.get('content-type') || ''
      if (res.ok && contentType.includes('application/json')) {
        return await res.json()
      }
      lastError = new Error(`Weather API responded with ${res.status}`)
    } catch (err) {
      if (err?.name === 'AbortError') throw err
      lastError = err
    }
  }
  throw lastError || new Error('Unable to fetch weather data')
}

function WeatherConditionGraphic({ conditionMain }) {
  const key = String(conditionMain || '').toLowerCase()

  if (key.includes('rain') || key.includes('drizzle') || key.includes('thunder')) {
    return (
      <svg width={54} height={54} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path
          d="M18 40h28a9 9 0 0 0 1.4-17.9A12.5 12.5 0 0 0 23 19.5 8.8 8.8 0 0 0 18 40Z"
          fill="#f1f5f9"
          stroke="#cbd5e1"
          strokeWidth="1.5"
        />
        <g stroke="#2563eb" strokeWidth="2.8" strokeLinecap="round">
          <line x1="23" y1="46" x2="20" y2="54" />
          <line x1="33" y1="46" x2="30" y2="54" />
          <line x1="43" y1="46" x2="40" y2="54" />
        </g>
      </svg>
    )
  }

  if (key === 'clear') {
    return (
      <svg width={54} height={54} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="13" fill="#facc15" />
        <g stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round">
          <line x1="32" y1="8" x2="32" y2="13" />
          <line x1="32" y1="51" x2="32" y2="56" />
          <line x1="8" y1="32" x2="13" y2="32" />
          <line x1="51" y1="32" x2="56" y2="32" />
          <line x1="15" y1="15" x2="18.8" y2="18.8" />
          <line x1="45.2" y1="45.2" x2="49" y2="49" />
          <line x1="15" y1="49" x2="18.8" y2="45.2" />
          <line x1="45.2" y1="18.8" x2="49" y2="15" />
        </g>
      </svg>
    )
  }

  return <SunCloudIcon size={54} />
}

export default function WeatherCard({ district = 'Erode', onWeatherLoaded }) {
  const { lang, t } = useLanguage()
  const [weather, setWeather] = useState(FALLBACK_WEATHER)
  const [loadedDistrict, setLoadedDistrict] = useState(null)
  const isLoading = loadedDistrict !== district

  useEffect(() => {
    const controller = new AbortController()

    fetchDistrictWeather(district, controller.signal)
      .then((data) => {
        setWeather(data)
        setLoadedDistrict(district)
        onWeatherLoaded?.(data)
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return
        setLoadedDistrict(district)
      })

    return () => controller.abort()
  }, [district, onWeatherLoaded])

  const weatherBgStyle = backgroundImages.weather
    ? { backgroundImage: `url(${backgroundImages.weather})` }
    : undefined

  const metrics = [
    { label: t('humidity'), value: weather.humidity_display, icon: DropletIcon },
    { label: t('wind'), value: trUnitText(weather.wind_display, lang), icon: WindIcon },
    { label: t('rainfall'), value: trUnitText(weather.rainfall_display, lang), icon: CloudRainIcon },
    { label: t('feelsLike'), value: weather.feels_like_display, icon: ThermometerIcon },
  ]

  return (
    <article className="dash-card weather-card" aria-busy={isLoading}>
      <div className="dash-card__header">
        <span className="dash-card__header-icon dash-card__header-icon--green">
          <MapPinIcon size={20} />
        </span>
        <div>
          <h3 className="dash-card__title">{t('weatherTitle')}</h3>
          <p className="dash-card__subtitle weather-card__location">
            {trDistrict(district, lang)}, {lang === 'ta' ? 'தமிழ்நாடு' : 'Tamil Nadu'}
          </p>
        </div>
      </div>

      <div
        className={`weather-showcase ${backgroundImages.weather ? 'has-bg-image' : ''}`}
        style={weatherBgStyle}
      >
        <div className="weather-showcase__left">
          <WeatherConditionGraphic conditionMain={weather.condition_main} />
          <div>
            <div className="weather-showcase__temp">{weather.temp_display}</div>
            <div className="weather-showcase__cond">
              {isLoading ? t('updating') : trWeatherCond(weather.condition, lang)}
            </div>
          </div>
        </div>

        <div className="weather-metrics">
          {metrics.map((item) => {
            const Icon = item.icon
            return (
              <div key={item.label} className="weather-metrics__row">
                <span className="weather-metrics__label">
                  <Icon size={14} />
                  <span>{item.label}</span>
                </span>
                <strong className="weather-metrics__value">{item.value}</strong>
              </div>
            )
          })}
        </div>
      </div>
    </article>
  )
}
