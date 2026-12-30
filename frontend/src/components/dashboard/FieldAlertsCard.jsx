import { useEffect, useState } from 'react'
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  BellIcon,
  CalendarOutlineIcon,
  InfoCircleIcon,
} from '../Icons'
import { getDistrictAlerts } from '../../config/districts'
import {
  CALENDAR_NOTES_EVENT,
  getCalendarReminders,
} from '../../config/calendarNotes'
import { useLanguage } from '../../config/useLanguage'

export default function FieldAlertsCard({
  district = 'Erode',
  weather = null,
  onSelectAlert,
}) {
  const { lang, t } = useLanguage()
  const [calendarReminders, setCalendarReminders] = useState(() =>
    getCalendarReminders(undefined, lang),
  )

  useEffect(() => {
    const syncReminders = () =>
      setCalendarReminders(getCalendarReminders(undefined, lang))
    syncReminders()
    window.addEventListener(CALENDAR_NOTES_EVENT, syncReminders)
    window.addEventListener('storage', syncReminders)
    return () => {
      window.removeEventListener(CALENDAR_NOTES_EVENT, syncReminders)
      window.removeEventListener('storage', syncReminders)
    }
  }, [lang])

  const calendarAlertItems = calendarReminders
    .filter((item) => item.isToday)
    .map((item) => ({
      id: item.id,
      title: `${t('calendarReminderLabel')} • ${item.dateLabel}`,
      message: item.text,
      tone: 'amber',
      kind: 'calendar',
      navTarget: null,
    }))

  const districtAlerts = getDistrictAlerts(district, weather, lang)
  const allAlerts = [...calendarAlertItems, ...districtAlerts]

  return (
    <article className="dash-card">
      <div className="dash-card__header">
        <span className="dash-card__header-icon dash-card__header-icon--green">
          <BellIcon size={22} />
        </span>
        <div>
          <h3 className="dash-card__title">{t('alertsTitle')}</h3>
        </div>
      </div>

      <div className="alerts-list">
        {allAlerts.map((alert) => {
          const Icon =
            alert.kind === 'calendar'
              ? CalendarOutlineIcon
              : alert.kind === 'info'
                ? InfoCircleIcon
                : AlertTriangleIcon
          return (
            <button
              key={alert.id}
              type="button"
              className={`alert-item alert-item--${alert.tone}`}
              onClick={() => {
                if (alert.navTarget) onSelectAlert?.(alert.navTarget)
              }}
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
