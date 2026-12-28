import appLogo from '../assets/app-logo.png'
import dashboardIcon from '../assets/nav-dashboard-icon.png'
import diseaseIcon from '../assets/model-disease-icon.png'
import pestIcon from '../assets/model-pest-icon.png'
import yieldIcon from '../assets/model-yield-icon.png'
import cropIcon from '../assets/model-crop-icon.png'
import historyIcon from '../assets/nav-history-icon.png'
import settingsIcon from '../assets/nav-settings-icon.png'
import { backgroundImages } from '../config/backgrounds'

const PRIMARY_NAV = [
  { id: 'dashboard', label: 'Dashboard', iconSrc: dashboardIcon },
  { id: 'disease', label: 'Disease Prediction', iconSrc: diseaseIcon },
  { id: 'pest', label: 'Pest Detection', iconSrc: pestIcon },
  { id: 'yield', label: 'Yield Prediction', iconSrc: yieldIcon },
  { id: 'crop', label: 'Crop Recommendation', iconSrc: cropIcon },
]

const SECONDARY_NAV = [
  { id: 'history', label: 'History', iconSrc: historyIcon },
  { id: 'settings', label: 'Settings', iconSrc: settingsIcon },
]

export default function Sidebar({ isOpen, activeNav, onSelectNav }) {
  const sidebarBgStyle = backgroundImages.sidebar
    ? { backgroundImage: `url(${backgroundImages.sidebar})` }
    : undefined

  return (
    <aside
      className={`sidebar ${isOpen ? 'sidebar--open' : 'sidebar--closed'} ${backgroundImages.sidebar ? 'sidebar--has-bg' : ''}`}
      aria-label="Sidebar"
      aria-hidden={!isOpen}
    >
      <div
        className={`sidebar__bg-slot ${backgroundImages.sidebar ? 'has-bg-image' : ''}`}
        style={sidebarBgStyle}
        aria-hidden="true"
      />
      <div className="sidebar__inner">
        <div className="sidebar__brand">
          <div className="sidebar__logo">
            <img src={appLogo} alt="SmartAgri AI logo" className="sidebar__logo-img" />
          </div>
          <div className="sidebar__brand-text">
            <span className="sidebar__brand-name">SmartAgri AI</span>
            <span className="sidebar__brand-sub">Intelligent Agriculture Platform</span>
          </div>
        </div>

        <nav className="sidebar__nav" aria-label="Main navigation">
          <ul className="sidebar__list">
            {PRIMARY_NAV.map((item) => {
              const isActive = activeNav === item.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`sidebar__item ${isActive ? 'sidebar__item--active' : ''}`}
                    onClick={() => onSelectNav(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <img
                      src={item.iconSrc}
                      alt=""
                      aria-hidden="true"
                      className="sidebar__item-icon"
                    />
                    <span>{item.label}</span>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="sidebar__divider" role="separator" />

          <ul className="sidebar__list">
            {SECONDARY_NAV.map((item) => {
              const isActive = activeNav === item.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`sidebar__item ${isActive ? 'sidebar__item--active' : ''}`}
                    onClick={() => onSelectNav(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <img
                      src={item.iconSrc}
                      alt=""
                      aria-hidden="true"
                      className="sidebar__item-icon"
                    />
                    <span>{item.label}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </aside>
  )
}
