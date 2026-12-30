import { useState } from 'react'
import TopHeader from '../components/TopHeader'
import CustomSelect from '../components/CustomSelect'
import { TAMIL_NADU_DISTRICTS } from '../config/districts'
import { trDistrict, trSoil } from '../config/tamilData'
import { useLanguage } from '../config/useLanguage'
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

function loadSavedSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

function SelectField({ label, value, onChange, options, getOptionLabel, searchPlaceholder, emptyText, icon }) {
  return (
    <div className="yield-field">
      <span className="yield-field__label">{label}</span>
      <CustomSelect
        value={value}
        onChange={onChange}
        options={options}
        getOptionLabel={getOptionLabel}
        searchPlaceholder={searchPlaceholder}
        emptyText={emptyText}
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
  language = 'English',
  onLanguageChange,
}) {
  const { lang, t } = useLanguage()
  const [settings, setSettings] = useState(() => ({
    ...loadSavedSettings(),
    district,
    language,
  }))
  const [saved, setSaved] = useState(false)

  const persist = (next) => {
    const merged = { ...next, theme, language: next.language || language }
    setSettings(merged)
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(merged))
    } catch {
      // ignore storage errors
    }
    if (merged.district) {
      onDistrictChange?.(merged.district)
    }
    if (merged.language) {
      onLanguageChange?.(merged.language)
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
    if (field === 'language') {
      onLanguageChange?.(val)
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

  const alertItems = [
    { key: 'alertsDiseasePest', label: t('alertDiseasePest'), hint: t('alertDiseasePestHint') },
    { key: 'alertsWeather', label: t('alertWeather'), hint: t('alertWeatherHint') },
    { key: 'alertsCalendar', label: t('alertCalendar'), hint: t('alertCalendarHint') },
  ]

  return (
    <main className="homepage settings-page" aria-label={t('settingsTitle')}>
      <TopHeader
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={onToggleSidebar}
        onBack={onBack}
        titleIconSrc={settingsHeaderIcon}
        title={t('settingsTitle')}
        subtitle={t('settingsSub')}
        showSearch={false}
      />

      <section className="settings-workspace" aria-label={t('settingsTitle')}>
        <form className="dash-card settings-profile-card" onSubmit={handleSubmit}>
          <div className="yield-section-banner">
            <span className="yield-section-banner__icon">
              <AgentIcon size={18} />
            </span>
            <h2>{t('profileDefaultsTitle')}</h2>
          </div>

          <label className="yield-field">
            <span className="yield-field__label">{t('fullName')}</span>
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
              label={t('districtLabel')}
              value={settings.district}
              onChange={handleSelectChange('district')}
              options={TAMIL_NADU_DISTRICTS}
              getOptionLabel={(v) => trDistrict(v, lang)}
              searchPlaceholder={lang === 'ta' ? 'தேடுக...' : 'Search...'}
              emptyText={lang === 'ta' ? 'பொருத்தமில்லை' : 'No matches'}
              icon={<MapPinIcon size={15} />}
            />
            <label className="yield-field">
              <span className="yield-field__label">{t('farmAreaLabel')}</span>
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
              label={t('soilTypeLabel')}
              value={settings.soilType}
              onChange={handleSelectChange('soilType')}
              options={SOIL_TYPES}
              getOptionLabel={(v) => trSoil(v, lang)}
            />
            <SelectField
              label={t('languageLabel')}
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
                  <span>{t('savedPill')}</span>
                </span>
              )}
            </div>
            <div className="settings-actions__buttons">
              <button type="submit" className="settings-save-btn">
                {t('saveSettingsBtn')}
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
              <h2>{t('appearanceTitle')}</h2>
            </div>

            <div className="settings-theme-grid" role="radiogroup" aria-label={t('appearanceTitle')}>
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'light'}
                className={`settings-theme-option ${theme === 'light' ? 'settings-theme-option--active' : ''}`}
                onClick={() => handleSelectTheme('light')}
              >
                <span className="settings-theme-swatch settings-theme-swatch--light" aria-hidden="true" />
                <span className="settings-theme-option__meta">
                  <strong>{t('lightMode')}</strong>
                  <span>{t('lightModeSub')}</span>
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
                  <strong>{t('darkMode')}</strong>
                  <span>{t('darkModeSub')}</span>
                </span>
              </button>
            </div>
          </article>

          <article className="dash-card settings-card">
            <div className="yield-section-banner">
              <span className="yield-section-banner__icon">
                <BellIcon size={18} />
              </span>
              <h2>{t('notificationsTitle')}</h2>
            </div>

            <div className="settings-toggle-list">
              {alertItems.map((opt) => (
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
