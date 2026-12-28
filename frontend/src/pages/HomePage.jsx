import { useState } from 'react'
import TopHeader from '../components/TopHeader'
import HeroBanner from '../components/dashboard/HeroBanner'
import QuickAiTools from '../components/dashboard/QuickAiTools'
import ModelStatusCard from '../components/dashboard/ModelStatusCard'
import RecentPredictionsCard from '../components/dashboard/RecentPredictionsCard'
import WeatherCard from '../components/dashboard/WeatherCard'
import CropSuitabilityCard from '../components/dashboard/CropSuitabilityCard'
import FarmingCalendarCard from '../components/dashboard/FarmingCalendarCard'
import FieldAlertsCard from '../components/dashboard/FieldAlertsCard'

export default function HomePage({
  isSidebarOpen,
  onToggleSidebar,
  onSelectNav,
  district = 'Erode',
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [liveWeather, setLiveWeather] = useState(null)

  const activeWeather =
    liveWeather?.district?.toLowerCase() === district.toLowerCase()
      ? liveWeather
      : null

  return (
    <main className="homepage" aria-label="Dashboard">
      <TopHeader
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={onToggleSidebar}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <div className="dashboard-content">
        <HeroBanner onExplore={() => onSelectNav?.('disease')} />

        <QuickAiTools onSelectTool={(toolId) => onSelectNav?.(toolId)} />

        <section className="dashboard-grid dashboard-grid--middle" aria-label="Models, predictions, and weather">
          <ModelStatusCard onOpenModel={(modelId) => onSelectNav?.(modelId)} />
          <RecentPredictionsCard onViewAll={() => onSelectNav?.('history')} />
          <WeatherCard district={district} onWeatherLoaded={setLiveWeather} />
        </section>

        <section className="dashboard-grid dashboard-grid--bottom" aria-label="Suitability map, calendar, and alerts">
          <CropSuitabilityCard district={district} />
          <FarmingCalendarCard />
          <FieldAlertsCard
            district={district}
            weather={activeWeather}
            onSelectAlert={(navTarget) => onSelectNav?.(navTarget)}
          />
        </section>
      </div>
    </main>
  )
}
