import {
  ArrowLeftIcon,
  BellIcon,
  ChevronDownIcon,
  SearchIcon,
  SidebarToggleIcon,
} from './Icons'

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
              Good Morning, Nijanth! <span aria-hidden="true">👋</span>
            </h1>
          )}
          <p className="top-header__subtitle">
            {subtitle ||
              'Your AI-powered agriculture assistant for smarter and sustainable farming.'}
          </p>
        </div>
      </div>

      <div className="top-header__right">
        {showSearch && (
          <label
            className="search-box"
            aria-label="Search crops, diseases, pests, or ask a question"
          >
            <SearchIcon size={16} />
            <input
              type="search"
              className="search-box__input"
              placeholder="Search crops, diseases, pests, or ask a question..."
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
            />
          </label>
        )}

        <button type="button" className="icon-btn" aria-label="Notifications">
          <BellIcon size={22} />
          <span className="icon-btn__dot" aria-hidden="true" />
        </button>

        <button type="button" className="user-pill" aria-label="User profile">
          <span className="user-pill__avatar">N</span>
          <span className="user-pill__name">Nijanth</span>
          <ChevronDownIcon size={14} />
        </button>
      </div>
    </header>
  )
}
