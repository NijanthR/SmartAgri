import { useState } from 'react'
import { CalendarIcon } from '../Icons'
import { backgroundImages } from '../../config/backgrounds'
import {
  loadSavedCalendarNotes,
  saveCalendarNotes,
  toDateKey,
} from '../../config/calendarNotes'
import { MONTH_NAMES_TA, WEEKDAYS_TA } from '../../config/tamilData'
import { useLanguage } from '../../config/useLanguage'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function formatReadableDate(dateKey, lang = 'en') {
  const [y, m, d] = dateKey.split('-').map(Number)
  const monthLabel =
    lang === 'ta' ? MONTH_NAMES_TA[m - 1] : MONTH_NAMES[m - 1]
  return `${monthLabel} ${d}, ${y}`
}

export default function FarmingCalendarCard() {
  const { lang, t } = useLanguage()
  const weekdayLabels = lang === 'ta' ? WEEKDAYS_TA : WEEKDAYS
  const monthLabel = lang === 'ta' ? MONTH_NAMES_TA : MONTH_NAMES
  const [today] = useState(() => new Date())
  const todayKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate())

  const [viewYear, setViewYear] = useState(() => today.getFullYear())
  const [viewMonth, setViewMonth] = useState(() => today.getMonth())
  const [notes, setNotes] = useState(loadSavedCalendarNotes)
  const [activeDateKey, setActiveDateKey] = useState(null)
  const [draftNote, setDraftNote] = useState('')

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay()
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()

  const cells = []
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null)
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(day)
  }
  while (cells.length < 42) {
    cells.push(null)
  }

  const persistNotes = (nextNotes) => {
    setNotes(nextNotes)
    saveCalendarNotes(nextNotes)
  }

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const handleSelectDay = (day) => {
    const key = toDateKey(viewYear, viewMonth, day)
    setActiveDateKey(key)
    setDraftNote(notes[key] || '')
  }

  const handleSaveNote = () => {
    if (!activeDateKey) return
    const trimmed = draftNote.trim()
    const nextNotes = { ...notes }
    if (trimmed) {
      nextNotes[activeDateKey] = trimmed
    } else {
      delete nextNotes[activeDateKey]
    }
    persistNotes(nextNotes)
    setActiveDateKey(null)
  }

  const handleDeleteNote = () => {
    if (!activeDateKey) return
    const nextNotes = { ...notes }
    delete nextNotes[activeDateKey]
    persistNotes(nextNotes)
    setActiveDateKey(null)
  }

  const handleCloseEditor = () => {
    setActiveDateKey(null)
  }

  const calendarBgStyle = backgroundImages.calendar
    ? { backgroundImage: `url(${backgroundImages.calendar})` }
    : undefined

  return (
    <article
      className={`dash-card calendar-card ${backgroundImages.calendar ? 'calendar-card--has-bg' : ''}`}
      style={calendarBgStyle}
    >
      <div className="dash-card__header dash-card__header--between">
        <div className="dash-card__header-group">
          <span className="dash-card__header-icon dash-card__header-icon--green">
            <CalendarIcon size={22} />
          </span>
          <div>
            <h3 className="dash-card__title">{t('calendarTitle')}</h3>
            <p className="dash-card__subtitle">{t('calendarSub')}</p>
          </div>
        </div>
      </div>

      <div className="simple-cal">
        <div className="simple-cal__nav">
          <button
            type="button"
            className="simple-cal__nav-btn"
            onClick={handlePrevMonth}
            aria-label="Previous month"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>

          <span className="simple-cal__month">
            {monthLabel[viewMonth]} {viewYear}
          </span>

          <button
            type="button"
            className="simple-cal__nav-btn"
            onClick={handleNextMonth}
            aria-label="Next month"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>

        <div className="simple-cal__weekdays" aria-hidden="true">
          {weekdayLabels.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>

        <div className="simple-cal__grid" role="grid" aria-label={`${monthLabel[viewMonth]} ${viewYear}`}>
          {cells.map((day, idx) => {
            if (day === null) {
              return <span key={`empty-${idx}`} className="simple-cal__empty" />
            }
            const key = toDateKey(viewYear, viewMonth, day)
            const savedNote = notes[key]
            const isToday = key === todayKey
            const isSelected = key === activeDateKey

            return (
              <button
                key={key}
                type="button"
                className={[
                  'simple-cal__day',
                  isToday ? 'simple-cal__day--today' : '',
                  savedNote ? 'simple-cal__day--has-note' : '',
                  isSelected ? 'simple-cal__day--selected' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => handleSelectDay(day)}
                title={savedNote ? `${formatReadableDate(key)}: ${savedNote}` : `Add note for ${formatReadableDate(key)}`}
                aria-label={savedNote ? `${formatReadableDate(key)}, note: ${savedNote}` : `Add note for ${formatReadableDate(key)}`}
              >
                <span>{day}</span>
                {savedNote && <span className="simple-cal__dot" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      </div>

      {activeDateKey && (
        <div
          className="cal-note-modal"
          role="dialog"
          aria-modal="false"
          aria-label={`Note for ${formatReadableDate(activeDateKey)}`}
        >
          <div className="cal-note-modal__header">
            <strong className="cal-note-modal__date">
              {formatReadableDate(activeDateKey, lang)}
            </strong>
            <button
              type="button"
              className="cal-note-modal__close"
              onClick={handleCloseEditor}
              aria-label="Close note editor"
            >
              ×
            </button>
          </div>

          <textarea
            className="cal-note-modal__input"
            rows={3}
            placeholder={t('notePlaceholder')}
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault()
                handleSaveNote()
              } else if (e.key === 'Escape') {
                e.preventDefault()
                handleCloseEditor()
              }
            }}
            autoFocus
          />

          <div className="cal-note-modal__actions">
            {notes[activeDateKey] && (
              <button
                type="button"
                className="cal-note-btn cal-note-btn--delete"
                onClick={handleDeleteNote}
              >
                {t('deleteBtn')}
              </button>
            )}
            <div className="cal-note-modal__right-actions">
              <button
                type="button"
                className="cal-note-btn cal-note-btn--cancel"
                onClick={handleCloseEditor}
              >
                {t('cancelBtn')}
              </button>
              <button
                type="button"
                className="cal-note-btn cal-note-btn--save"
                onClick={handleSaveNote}
              >
                {t('saveNoteBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  )
}
