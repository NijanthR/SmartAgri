import { useState } from 'react'
import TopHeader from '../components/TopHeader'
import { SearchIcon } from '../components/Icons'
import historyHeaderIcon from '../assets/nav-history-icon.png'
import diseaseIcon from '../assets/model-disease-icon.png'
import pestIcon from '../assets/model-pest-icon.png'
import yieldIcon from '../assets/model-yield-icon.png'
import cropIcon from '../assets/model-crop-icon.png'
import {
  trCrop,
  trDateText,
  trDistrict,
  trResultText,
} from '../config/tamilData'
import { useLanguage } from '../config/useLanguage'

const TASKS = {
  Disease: { nav: 'disease', tone: 'green', icon: diseaseIcon, labelKey: 'filterDisease' },
  Pest: { nav: 'pest', tone: 'red', icon: pestIcon, labelKey: 'filterPest' },
  Yield: { nav: 'yield', tone: 'green', icon: yieldIcon, labelKey: 'filterYield' },
  Recommend: { nav: 'crop', tone: 'green', icon: cropIcon, labelKey: 'filterRecommend' },
}

const INITIAL_HISTORY = [
  { id: 1, crop: 'Rice', task: 'Disease', result: 'Brown Spot', confidence: 93.7, district: 'Erode', date: 'Dec 26, 2026' },
  { id: 2, crop: 'Maize', task: 'Pest', result: 'Fall Armyworm', confidence: 95.1, district: 'Erode', date: 'Dec 25, 2026' },
  { id: 3, crop: 'Rice', task: 'Yield', result: '4,280 kg/ha', confidence: 92.8, district: 'Erode', date: 'Dec 24, 2026' },
  { id: 4, crop: 'Rice', task: 'Recommend', result: 'Top Match (94%)', confidence: 94.0, district: 'Coimbatore', date: 'Dec 23, 2026' },
  { id: 5, crop: 'Cotton', task: 'Pest', result: 'Silverleaf Whitefly', confidence: 94.4, district: 'Salem', date: 'Dec 21, 2026' },
  { id: 6, crop: 'Groundnut', task: 'Recommend', result: 'Suitable (89%)', confidence: 89.4, district: 'Coimbatore', date: 'Dec 19, 2026' },
  { id: 7, crop: 'Maize', task: 'Disease', result: 'Common Leaf Rust', confidence: 95.3, district: 'Thanjavur', date: 'Dec 17, 2026' },
  { id: 8, crop: 'Maize', task: 'Yield', result: '5,620 kg/ha', confidence: 93.2, district: 'Madurai', date: 'Dec 15, 2026' },
]

const FILTER_TABS = [
  { id: 'All', labelKey: 'filterAll' },
  { id: 'Disease', labelKey: 'filterDisease' },
  { id: 'Pest', labelKey: 'filterPest' },
  { id: 'Yield', labelKey: 'filterYield' },
  { id: 'Recommend', labelKey: 'filterRecommend' },
]

export default function HistoryPage({
  isSidebarOpen,
  onToggleSidebar,
  onBack,
  onSelectNav,
}) {
  const { lang, t } = useLanguage()
  const [records, setRecords] = useState(INITIAL_HISTORY)
  const [activeTab, setActiveTab] = useState('All')
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()
  const filtered = records.filter((item) => {
    const matchesTab = activeTab === 'All' || item.task === activeTab
    const matchesQuery =
      !q ||
      item.crop.toLowerCase().includes(q) ||
      trCrop(item.crop, lang).toLowerCase().includes(q) ||
      item.result.toLowerCase().includes(q) ||
      trResultText(item.result, lang).toLowerCase().includes(q) ||
      item.district.toLowerCase().includes(q) ||
      trDistrict(item.district, lang).toLowerCase().includes(q)
    return matchesTab && matchesQuery
  })

  return (
    <main className="homepage history-page" aria-label={t('historyTitle')}>
      <TopHeader
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={onToggleSidebar}
        onBack={onBack}
        titleIconSrc={historyHeaderIcon}
        title={t('historyTitle')}
        subtitle={t('historySub')}
        showSearch={false}
      />

      <section className="history-workspace" aria-label={t('historyTitle')}>
        <article className="dash-card history-table-card">
          <div className="history-toolbar">
            <div className="history-tabs" role="tablist" aria-label={t('colType')}>
              {FILTER_TABS.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`history-tab ${isActive ? 'history-tab--active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {t(tab.labelKey)}
                  </button>
                )
              })}
            </div>

            <label className="history-search" aria-label={t('historySearchPlaceholder')}>
              <SearchIcon size={15} />
              <input
                type="search"
                placeholder={t('historySearchPlaceholder')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>

          <div className="history-table-scroll">
            {filtered.length === 0 ? (
              <div className="history-empty">
                <p>{t('noRecords')}</p>
              </div>
            ) : (
              <table className="predictions-table history-table">
                <thead>
                  <tr>
                    <th>{t('colCrop')}</th>
                    <th>{t('colType')}</th>
                    <th>{t('colResult')}</th>
                    <th>{t('colConfidence')}</th>
                    <th>{t('colDistrict')}</th>
                    <th>{t('colDate')}</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => {
                    const task = TASKS[row.task]
                    return (
                      <tr key={row.id} className="history-row">
                        <td className="cell-bold">{trCrop(row.crop, lang)}</td>
                        <td>
                          <span className={`task-pill task-pill--${task.tone}`}>
                            <img src={task.icon} alt="" className="task-pill__icon-img" />
                            <span>{t(task.labelKey)}</span>
                          </span>
                        </td>
                        <td className="cell-bold">{trResultText(row.result, lang)}</td>
                        <td>
                          <span className="confidence-pill">{row.confidence.toFixed(1)}%</span>
                        </td>
                        <td>{trDistrict(row.district, lang)}</td>
                        <td className="cell-muted">{trDateText(row.date, lang)}</td>
                        <td className="history-row-actions">
                          <button
                            type="button"
                            className="history-row-btn"
                            onClick={() => onSelectNav?.(task.nav)}
                          >
                            {t('openBtn')}
                          </button>
                          <button
                            type="button"
                            className="history-row-btn history-row-btn--danger"
                            onClick={() =>
                              setRecords((prev) => prev.filter((r) => r.id !== row.id))
                            }
                          >
                            {t('deleteBtn')}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </article>
      </section>
    </main>
  )
}
