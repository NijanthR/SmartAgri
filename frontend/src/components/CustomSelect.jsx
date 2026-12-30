import { useEffect, useRef, useState } from 'react'
import { CheckIcon, ChevronDownIcon, SearchIcon } from './Icons'

export default function CustomSelect({
  value,
  onChange,
  options = [],
  getOptionLabel,
  searchPlaceholder = 'Search...',
  emptyText = 'No matches',
  icon = null,
  ariaLabel,
  searchable,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const rootRef = useRef(null)
  const searchInputRef = useRef(null)

  const showSearch = searchable ?? options.length > 10
  const resolveLabel = (opt) => (getOptionLabel ? getOptionLabel(opt) : String(opt))

  useEffect(() => {
    if (!isOpen) return undefined

    const handlePointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setIsOpen(false)
        setSearch('')
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
        setSearch('')
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && showSearch) {
      searchInputRef.current?.focus()
    }
  }, [isOpen, showSearch])

  const query = search.trim().toLowerCase()
  const filteredOptions = query
    ? options.filter((opt) => {
        const raw = String(opt).toLowerCase()
        const lbl = resolveLabel(opt).toLowerCase()
        return raw.includes(query) || lbl.includes(query)
      })
    : options

  const handleSelect = (opt) => {
    onChange(opt)
    setIsOpen(false)
    setSearch('')
  }

  return (
    <div
      ref={rootRef}
      className={`custom-select ${isOpen ? 'custom-select--open' : ''}`}
    >
      <button
        type="button"
        className="yield-input-wrap custom-select__trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        {icon && <span className="yield-input__icon">{icon}</span>}
        <span className="custom-select__value">{resolveLabel(value)}</span>
        <span
          className={`yield-select__chevron custom-select__chevron ${isOpen ? 'custom-select__chevron--open' : ''}`}
        >
          <ChevronDownIcon size={14} />
        </span>
      </button>

      {isOpen && (
        <div className="custom-select__menu" role="listbox" aria-label={ariaLabel}>
          {showSearch && (
            <div className="custom-select__search">
              <SearchIcon size={13} />
              <input
                ref={searchInputRef}
                type="search"
                className="custom-select__search-input"
                placeholder={searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          <div className="custom-select__list">
            {filteredOptions.length === 0 ? (
              <div className="custom-select__empty">{emptyText}</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt === value
                return (
                  <button
                    key={opt}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`custom-select__option ${isSelected ? 'custom-select__option--selected' : ''}`}
                    onClick={() => handleSelect(opt)}
                  >
                    <span>{resolveLabel(opt)}</span>
                    {isSelected && (
                      <span className="custom-select__check" aria-hidden="true">
                        <CheckIcon size={14} />
                      </span>
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
