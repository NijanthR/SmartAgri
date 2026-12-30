import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangleIcon,
  BellIcon,
  CalendarOutlineIcon,
  ChevronDownIcon,
  InfoCircleIcon,
  SearchIcon,
  SidebarToggleIcon,
  ArrowLeftIcon,
} from './Icons'
import {
  CALENDAR_NOTES_EVENT,
  getCalendarReminders,
} from '../config/calendarNotes'
import { getDistrictAlerts } from '../config/districts'
import { trDistrict } from '../config/tamilData'
import { useLanguage } from '../config/useLanguage'

function getActiveDistrict() {
  try {
    const raw = window.localStorage.getItem('smartagri_settings_v1')
    if (!raw) return 'Erode'
    return JSON.parse(raw)?.district || 'Erode'
  } catch {
    return 'Erode'
  }
}

export default function TopHeader({
  isSidebarOpen,
  onToggleSidebar,
  searchQuery = '',
  onSearchChange,
  title,
  subtitle,
  titleIconSrc,
  onBack,
  showSearch = true,
}) {
  const { lang, t } = useLanguage()
  const [isNotifOpen, setIsNotifOpen] = useState(false)
  const [calendarReminders, setCalendarReminders] = useState(() =>
    getCalendarReminders(undefined, lang),
  )
  const notifRef = useRef(null)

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

  useEffect(() => {
    if (!isNotifOpen) return undefined
    const handlePointerDown = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsNotifOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isNotifOpen])

  const todayNotes = calendarReminders.filter((item) => item.isToday)
  const district = getActiveDistrict()
  const districtAlerts = getDistrictAlerts(district, null, lang)
  const totalCount = todayNotes.length + districtAlerts.length

  return (
    <header className="top-header">
      <div className="top-header__left">
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          aria-expanded={isSidebarOpen}
          title={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
        >
          <SidebarToggleIcon size={18} />
        </button>

        {onBack && (
          <button
            type="button"
            className="header-back-btn"
            onClick={onBack}
            aria-label="Back to Dashboard"
            title="Back to Dashboard"
          >
            <ArrowLeftIcon size={18} />
          </button>
        )}

        {titleIconSrc && (
          <img
            src={titleIconSrc}
            alt=""
            aria-hidden="true"
            className="top-header__title-icon"
          />
        )}

        <div className="top-header__greeting">
          {title ? (
            <h1 className="top-header__title">{title}</h1>
          ) : (
            <h1 className="top-header__title">
              {t('goodMorning', { name: 'Nijanth' })} <span aria-hidden="true">👋</span>
            </h1>
          )}
          <p className="top-header__subtitle">
            {subtitle || t('headerSubtitle')}
          </p>
        </div>
      </div>

      <div className="top-header__right">
        {showSearch && (
          <label
            className="search-box"
            aria-label={t('searchPlaceholder')}
          >
            <SearchIcon size={16} />
            <input
              type="search"
              className="search-box__input"
              placeholder={t('searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
            />
          </label>
        )}

        <div className="notif-wrap" ref={notifRef}>
          <button
            type="button"
            className="icon-btn"
            aria-label={`Notifications (${totalCount})`}
            aria-expanded={isNotifOpen}
            onClick={() => setIsNotifOpen((open) => !open)}
          >
            <BellIcon size={22} />
            {totalCount > 0 && (
              <span className="icon-btn__dot" aria-hidden="true" />
            )}
          </button>

          {isNotifOpen && (
            <div
              className="notifications-popover"
              role="dialog"
              aria-label="Notifications and calendar reminders"
            >
              <div className="notifications-popover__header">
                <strong>{t('notifications')}</strong>
                <span className="notifications-popover__count">
                  {totalCount}
                </span>
              </div>

              <div className="notifications-popover__body">
                <div className="notifications-popover__section-title">
                  {t('todayReminders')}
                </div>
                {todayNotes.length === 0 ? (
                  <p className="notifications-popover__empty">
                    {t('noTodayReminders')}
                  </p>
                ) : (
                  todayNotes.map((item) => (
                    <div
                      key={item.id}
                      className="notifications-popover__item notifications-popover__item--amber"
                    >
                      <span className="notifications-popover__item-icon">
                        <CalendarOutlineIcon size={16} />
                      </span>
                      <div className="notifications-popover__item-text">
                        <strong>{item.dateLabel}</strong>
                        <span>{item.text}</span>
                      </div>
                    </div>
                  ))
                )}

                <div className="notifications-popover__section-title">
                  {t('fieldAlertsRegion', { district: trDistrict(district, lang) })}
                </div>
                {districtAlerts.map((alert) => {
                  const Icon =
                    alert.kind === 'info' ? InfoCircleIcon : AlertTriangleIcon
                  return (
                    <div
                      key={alert.id}
                      className={`notifications-popover__item notifications-popover__item--${alert.tone}`}
                    >
                      <span className="notifications-popover__item-icon">
                        <Icon size={16} />
                      </span>
                      <div className="notifications-popover__item-text">
                        <strong>{alert.title}</strong>
                        <span>{alert.message}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <button type="button" className="user-pill" aria-label="User profile">
          <span className="user-pill__avatar">N</span>
          <span className="user-pill__name">Nijanth</span>
          <ChevronDownIcon size={14} />
        </button>
      </div>
    </header>
  )
}
