import { SHORT_MONTHS_TA } from './tamilData'

export const CALENDAR_NOTES_STORAGE_KEY = 'smartagri_calendar_notes_v1'
export const CALENDAR_NOTES_EVENT = 'smartagri:calendar-notes-updated'

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

export function toDateKey(year, month, day) {
  const m = String(month + 1).padStart(2, '0')
  const d = String(day).padStart(2, '0')
  return `${year}-${m}-${d}`
}

export function loadSavedCalendarNotes() {
  try {
    const raw = window.localStorage.getItem(CALENDAR_NOTES_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveCalendarNotes(nextNotes) {
  try {
    window.localStorage.setItem(
      CALENDAR_NOTES_STORAGE_KEY,
      JSON.stringify(nextNotes),
    )
    window.dispatchEvent(new CustomEvent(CALENDAR_NOTES_EVENT))
  } catch {
    // Ignore storage quota errors
  }
}

function formatFriendlyDateLabel(dateKey, todayKey, tomorrowKey, lang = 'en') {
  if (dateKey === todayKey) return lang === 'ta' ? 'இன்று' : 'Today'
  if (dateKey === tomorrowKey) return lang === 'ta' ? 'நாளை' : 'Tomorrow'
  const [y, m, d] = dateKey.split('-').map(Number)
  if (!y || !m || !d) return dateKey
  const enMonth = SHORT_MONTHS[m - 1]
  const monthLabel = lang === 'ta' ? SHORT_MONTHS_TA[enMonth] || enMonth : enMonth
  return `${monthLabel} ${d}, ${y}`
}

export function getCalendarReminders(
  notesMap = loadSavedCalendarNotes(),
  lang = 'en',
) {
  const now = new Date()
  const todayKey = toDateKey(now.getFullYear(), now.getMonth(), now.getDate())
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  const tomorrowKey = toDateKey(
    tomorrow.getFullYear(),
    tomorrow.getMonth(),
    tomorrow.getDate(),
  )

  const entries = Object.entries(notesMap)
    .map(([dateKey, text]) => ({
      dateKey,
      text: String(text || '').trim(),
    }))
    .filter((item) => item.text.length > 0)

  const upcoming = entries
    .filter((item) => item.dateKey >= todayKey)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))

  const past = entries
    .filter((item) => item.dateKey < todayKey)
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))

  return [...upcoming, ...past].map((item) => ({
    id: `cal-${item.dateKey}`,
    dateKey: item.dateKey,
    dateLabel: formatFriendlyDateLabel(item.dateKey, todayKey, tomorrowKey, lang),
    isToday: item.dateKey === todayKey,
    isPast: item.dateKey < todayKey,
    text: item.text,
  }))
}
