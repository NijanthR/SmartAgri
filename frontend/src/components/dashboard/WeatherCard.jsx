import {
  CloudRainIcon,
  DropletIcon,
  MapPinIcon,
  SunCloudIcon,
  ThermometerIcon,
  WindIcon,
} from '../Icons'
import { backgroundImages } from '../../config/backgrounds'

const WEATHER_METRICS = [
  { label: 'Humidity', value: '68%', icon: DropletIcon },
  { label: 'Wind', value: '12 km/h', icon: WindIcon },
  { label: 'Rainfall', value: '0 mm', icon: CloudRainIcon },
  { label: 'Feels Like', value: '31°C', icon: ThermometerIcon },
]

export default function WeatherCard() {
  const weatherBgStyle = backgroundImages.weather
    ? { backgroundImage: `url(${backgroundImages.weather})` }
    : undefined

  return (
    <article className="dash-card weather-card">
      <div className="dash-card__header">
        <span className="dash-card__header-icon dash-card__header-icon--green">
          <MapPinIcon size={20} />
        </span>
        <div>
          <h3 className="dash-card__title">Weather &amp; Field Conditions</h3>
          <p className="dash-card__subtitle weather-card__location">
            Erode, Tamil Nadu
          </p>
        </div>
      </div>

      <div
        className={`weather-showcase ${backgroundImages.weather ? 'has-bg-image' : ''}`}
        style={weatherBgStyle}
      >
        <div className="weather-showcase__left">
          <SunCloudIcon size={54} />
          <div>
            <div className="weather-showcase__temp">28°C</div>
            <div className="weather-showcase__cond">Partly Cloudy</div>
          </div>
        </div>

        <div className="weather-metrics">
          {WEATHER_METRICS.map((item) => {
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
