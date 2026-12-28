import {
  AlertTriangleIcon,
  ArrowRightIcon,
  BellIcon,
  InfoCircleIcon,
} from '../Icons'

const ALERTS = [
  {
    id: 'disease-risk',
    title: 'Disease Risk Alert',
    message: 'Higher chance of Brown Spot in rice. Monitor your field.',
    tone: 'red',
    icon: AlertTriangleIcon,
  },
  {
    id: 'rainfall',
    title: 'Rainfall Update',
    message: 'Below normal rainfall expected next week.',
    tone: 'amber',
    icon: AlertTriangleIcon,
  },
  {
    id: 'fertilizer',
    title: 'Fertilizer Reminder',
    message: 'Schedule nitrogen application for better yield.',
    tone: 'green',
    icon: InfoCircleIcon,
  },
]

export default function FieldAlertsCard({ onSelectAlert }) {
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
        {ALERTS.map((alert) => {
          const Icon = alert.icon
          return (
            <button
              key={alert.id}
              type="button"
              className={`alert-item alert-item--${alert.tone}`}
              onClick={() => onSelectAlert?.(alert.id)}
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
