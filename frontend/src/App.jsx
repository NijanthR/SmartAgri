import { useEffect, useState } from 'react'
import { LanguageProvider } from './config/i18n'
import Sidebar from './components/Sidebar'
import AiAssistantSidebar from './components/AiAssistantSidebar'
import HomePage from './pages/HomePage'
import DiseasePredictionPage from './pages/DiseasePredictionPage'
import PestDetectionPage from './pages/PestDetectionPage'
import YieldPredictionPage from './pages/YieldPredictionPage'
import CropRecommendationPage from './pages/CropRecommendationPage'
import HistoryPage from './pages/HistoryPage'
import SettingsPage from './pages/SettingsPage'
import './App.css'

const SETTINGS_STORAGE_KEY = 'smartagri_settings_v1'

function loadStoredPrefs() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return { theme: 'light', district: 'Erode', language: 'English' }
    const parsed = JSON.parse(raw)
    return {
      theme: parsed?.theme === 'dark' ? 'dark' : 'light',
      district: parsed?.district || 'Erode',
      language: parsed?.language || 'English',
    }
  } catch {
    return { theme: 'light', district: 'Erode', language: 'English' }
  }
}

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [activeNav, setActiveNav] = useState('dashboard')
  const [isAssistantOpen, setIsAssistantOpen] = useState(false)
  const [theme, setTheme] = useState(() => loadStoredPrefs().theme)
  const [district, setDistrict] = useState(() => loadStoredPrefs().district)
  const [language, setLanguage] = useState(() => loadStoredPrefs().language)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const handleThemeChange = (nextTheme) => {
    const normalized = nextTheme === 'dark' ? 'dark' : 'light'
    setTheme(normalized)
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
      const parsed = raw ? JSON.parse(raw) : {}
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ ...parsed, theme: normalized }),
      )
    } catch {
      // ignore storage errors
    }
  }

  const handleDistrictChange = (nextDistrict) => {
    if (!nextDistrict) return
    setDistrict(nextDistrict)
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
      const parsed = raw ? JSON.parse(raw) : {}
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ ...parsed, district: nextDistrict }),
      )
    } catch {
      // ignore storage errors
    }
  }

  const handleLanguageChange = (nextLanguage) => {
    if (!nextLanguage) return
    setLanguage(nextLanguage)
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
      const parsed = raw ? JSON.parse(raw) : {}
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ ...parsed, language: nextLanguage }),
      )
    } catch {
      // ignore storage errors
    }
  }

  const handleToggleSidebar = () => setIsSidebarOpen((open) => !open)
  const handleBackToDashboard = () => setActiveNav('dashboard')

  let pageContent
  if (activeNav === 'disease') {
    pageContent = (
      <DiseasePredictionPage
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={handleToggleSidebar}
        onBack={handleBackToDashboard}
      />
    )
  } else if (activeNav === 'pest') {
    pageContent = (
      <PestDetectionPage
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={handleToggleSidebar}
        onBack={handleBackToDashboard}
      />
    )
  } else if (activeNav === 'yield') {
    pageContent = (
      <YieldPredictionPage
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={handleToggleSidebar}
        onBack={handleBackToDashboard}
        defaultDistrict={district}
      />
    )
  } else if (activeNav === 'crop') {
    pageContent = (
      <CropRecommendationPage
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={handleToggleSidebar}
        onBack={handleBackToDashboard}
        defaultDistrict={district}
      />
    )
  } else if (activeNav === 'history') {
    pageContent = (
      <HistoryPage
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={handleToggleSidebar}
        onBack={handleBackToDashboard}
        onSelectNav={setActiveNav}
      />
    )
  } else if (activeNav === 'settings') {
    pageContent = (
      <SettingsPage
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={handleToggleSidebar}
        onBack={handleBackToDashboard}
        theme={theme}
        onThemeChange={handleThemeChange}
        district={district}
        onDistrictChange={handleDistrictChange}
        language={language}
        onLanguageChange={handleLanguageChange}
      />
    )
  } else {
    pageContent = (
      <HomePage
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={handleToggleSidebar}
        onSelectNav={setActiveNav}
        district={district}
      />
    )
  }

  return (
    <LanguageProvider language={language}>
      <div className="app-layout">
        <Sidebar
          isOpen={isSidebarOpen}
          activeNav={activeNav}
          onSelectNav={setActiveNav}
        />
        {pageContent}
        <AiAssistantSidebar
          isOpen={isAssistantOpen}
          onOpen={() => setIsAssistantOpen(true)}
          onClose={() => setIsAssistantOpen(false)}
          district={district}
        />
      </div>
    </LanguageProvider>
  )
}

export default App
