import {
  AlertTriangleIcon,
  ArrowRightIcon,
  BellIcon,
  InfoCircleIcon,
} from '../Icons'
import { getDistrictAlerts } from '../../config/districts'

export default function FieldAlertsCard({
  district = 'Erode',
  weather = null,
  onSelectAlert,
}) {
  const alerts = getDistrictAlerts(district, weather)

  return (
    <article className="dash-card">
      <div className="dash-card__header">
        <span className="dash-card__header-icon dash-card__header-icon--green">
          <BellIcon size={22} />
        </span>
        <div>
          <h3 className="dash-card__title">Field Alerts &amp; Recommendations</h3>
        </div>
      </div>

      <div className="alerts-list">
        {alerts.map((alert) => {
          const Icon =
            alert.kind === 'info' ? InfoCircleIcon : AlertTriangleIcon
          return (
            <button
              key={alert.id}
              type="button"
              className={`alert-item alert-item--${alert.tone}`}
              onClick={() => onSelectAlert?.(alert.navTarget)}
            >
              <span className={`alert-item__icon alert-item__icon--${alert.tone}`}>
                <Icon size={18} />
              </span>
              <span className="alert-item__body">
                <strong className="alert-item__title">{alert.title}</strong>
                <span className="alert-item__message">{alert.message}</span>
              </span>
              <span className="alert-item__arrow" aria-hidden="true">
                <ArrowRightIcon size={15} />
              </span>
            </button>
          )
        })}
      </div>
    </article>
  )
}
