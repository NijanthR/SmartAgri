import { useState } from 'react'
import TopHeader from '../components/TopHeader'
import CustomSelect from '../components/CustomSelect'
import { TAMIL_NADU_DISTRICTS } from '../config/districts'
import {
  AgentIcon,
  BellIcon,
  CheckCircleSolidIcon,
  LayersIcon,
  MapPinIcon,
} from '../components/Icons'
import settingsHeaderIcon from '../assets/nav-settings-icon.png'

const SETTINGS_STORAGE_KEY = 'smartagri_settings_v1'

const DEFAULT_SETTINGS = {
  fullName: 'Nijanth',
  district: 'Erode',
  farmArea: '2.5',
  soilType: 'Loamy',
  language: 'English',
  alertsDiseasePest: true,
  alertsWeather: true,
  alertsCalendar: true,
  theme: 'light',
}

const SOIL_TYPES = ['Loamy', 'Clayey', 'Sandy Loam', 'Red Loam', 'Alluvial']
const LANGUAGES = ['English', 'தமிழ் (Tamil)']

const ALERT_OPTIONS = [
  { key: 'alertsDiseasePest', label: 'Disease & pest alerts', hint: 'Warn me about outbreaks near my farm.' },
  { key: 'alertsWeather', label: 'Weather alerts', hint: 'Heavy rain, humidity and dry spells.' },
  { key: 'alertsCalendar', label: 'Calendar reminders', hint: 'Remind me about my saved farming notes.' },
]

function loadSavedSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

function SelectField({ label, value, onChange, options, icon }) {
  return (
    <div className="yield-field">
      <span className="yield-field__label">{label}</span>
      <CustomSelect
        value={value}
        onChange={onChange}
        options={options}
        icon={icon}
        ariaLabel={label}
      />
    </div>
  )
}

export default function SettingsPage({
  isSidebarOpen,
  onToggleSidebar,
  onBack,
  theme = 'light',
  onThemeChange,
  district = 'Erode',
  onDistrictChange,
}) {
  const [settings, setSettings] = useState(() => ({
    ...loadSavedSettings(),
    district,
  }))
  const [saved, setSaved] = useState(false)

  const persist = (next) => {
    const merged = { ...next, theme }
    setSettings(merged)
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(merged))
    } catch {
      // ignore storage errors
    }
    if (merged.district) {
      onDistrictChange?.(merged.district)
    }
    setSaved(true)
  }

  const handleChange = (field) => (e) => {
    const val = e.target.value
    setSettings((prev) => ({ ...prev, [field]: val }))
    if (field === 'district') {
      onDistrictChange?.(val)
    }
    setSaved(false)
  }

  const handleSelectChange = (field) => (val) => {
    setSettings((prev) => ({ ...prev, [field]: val }))
    if (field === 'district') {
      onDistrictChange?.(val)
    }
    setSaved(false)
  }

  const handleToggle = (field) => () => persist({ ...settings, [field]: !settings[field] })

  const handleSelectTheme = (nextTheme) => {
    setSettings((prev) => ({ ...prev, theme: nextTheme }))
    onThemeChange?.(nextTheme)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    persist(settings)
  }

  return (
    <main className="homepage settings-page" aria-label="Settings">
      <TopHeader
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={onToggleSidebar}
        onBack={onBack}
        titleIconSrc={settingsHeaderIcon}
        title="Settings"
        subtitle="Your profile, theme and farm alerts."
        showSearch={false}
      />

      <section className="settings-workspace" aria-label="Settings">
        <form className="dash-card settings-profile-card" onSubmit={handleSubmit}>
          <div className="yield-section-banner">
            <span className="yield-section-banner__icon">
              <AgentIcon size={18} />
            </span>
            <h2>Profile &amp; Farm Defaults</h2>
          </div>

          <label className="yield-field">
            <span className="yield-field__label">Full Name</span>
            <div className="yield-input-wrap">
              <input
                type="text"
                className="yield-input"
                value={settings.fullName}
                onChange={handleChange('fullName')}
                required
              />
            </div>
          </label>

          <div className="yield-grid-2">
            <SelectField
              label="District"
              value={settings.district}
              onChange={handleSelectChange('district')}
              options={TAMIL_NADU_DISTRICTS}
              icon={<MapPinIcon size={15} />}
            />
            <label className="yield-field">
              <span className="yield-field__label">Farm Area (ha)</span>
              <div className="yield-input-wrap">
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  className="yield-input"
                  value={settings.farmArea}
                  onChange={handleChange('farmArea')}
                />
              </div>
            </label>
            <SelectField
              label="Soil Type"
              value={settings.soilType}
              onChange={handleSelectChange('soilType')}
              options={SOIL_TYPES}
            />
            <SelectField
              label="Language"
              value={settings.language}
              onChange={handleSelectChange('language')}
              options={LANGUAGES}
            />
          </div>

          <div className="settings-actions">
            <div className="settings-actions__status">
              {saved && (
                <span className="settings-saved-pill" role="status">
                  <CheckCircleSolidIcon size={14} />
                  <span>Saved</span>
                </span>
              )}
            </div>
            <div className="settings-actions__buttons">
              <button type="submit" className="settings-save-btn">
                Save Settings
              </button>
            </div>
          </div>
        </form>

        <div className="settings-right-stack">
          <article className="dash-card settings-card">
            <div className="yield-section-banner">
              <span className="yield-section-banner__icon">
                <LayersIcon size={18} />
              </span>
              <h2>Appearance</h2>
            </div>

            <div className="settings-theme-grid" role="radiogroup" aria-label="App color mode">
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'light'}
                className={`settings-theme-option ${theme === 'light' ? 'settings-theme-option--active' : ''}`}
                onClick={() => handleSelectTheme('light')}
              >
                <span className="settings-theme-swatch settings-theme-swatch--light" aria-hidden="true" />
                <span className="settings-theme-option__meta">
                  <strong>Light Mode</strong>
                  <span>Clean white background</span>
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={theme === 'dark'}
                className={`settings-theme-option ${theme === 'dark' ? 'settings-theme-option--active' : ''}`}
                onClick={() => handleSelectTheme('dark')}
              >
                <span className="settings-theme-swatch settings-theme-swatch--dark" aria-hidden="true" />
                <span className="settings-theme-option__meta">
                  <strong>Dark Mode</strong>
                  <span>Forest green gradient</span>
                </span>
              </button>
            </div>
          </article>

          <article className="dash-card settings-card">
            <div className="yield-section-banner">
              <span className="yield-section-banner__icon">
                <BellIcon size={18} />
              </span>
              <h2>Notifications</h2>
            </div>

            <div className="settings-toggle-list">
              {ALERT_OPTIONS.map((opt) => (
                <div className="settings-toggle-row" key={opt.key}>
                  <div className="settings-toggle-row__text">
                    <strong>{opt.label}</strong>
                    <span>{opt.hint}</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings[opt.key]}
                    aria-label={`Toggle ${opt.label}`}
                    className={`settings-switch ${settings[opt.key] ? 'settings-switch--on' : ''}`}
                    onClick={handleToggle(opt.key)}
                  >
                    <span className="settings-switch__thumb" />
                  </button>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>
    </main>
  )
}
