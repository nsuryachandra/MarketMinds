import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleHelp,
  Command,
  Loader2,
  MapPin,
  Menu,
  Search,
  SlidersHorizontal,
  Store,
  X,
} from 'lucide-react'
import { useMarket } from '../../context/MarketContext'
import { allNavItems } from './navigation'
import { cn } from '../../lib/utils'

function radiusLabel(value) {
  if (!value) return ''
  return `${Number((value / 1000).toFixed(1))} km`
}

function ContextTrigger({ onOpen, open, category, locality, business, radius, isBusinessMode, triggerRef }) {
  const title = isBusinessMode ? business?.name : category?.shortName ?? category?.name
  return (
    <button
      ref={triggerRef}
      type="button"
      onClick={onOpen}
      aria-expanded={open}
      aria-haspopup="dialog"
      aria-label={`Change market focus: ${title || 'market analysis'}`}
      className={cn(
        'group flex min-w-0 items-center gap-2.5 rounded-lg border border-line bg-white p-2 text-left transition-all duration-200 hover:border-line-strong hover:shadow-soft sm:px-3 sm:py-1.5',
        open && 'border-amber-400 bg-amber-50/40 ring-4 ring-amber-500/10',
      )}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-amber-200 bg-amber-50/70 text-[#C8792C]">
        {isBusinessMode ? <Store className="h-3.5 w-3.5" /> : <MapPin className="h-3.5 w-3.5" />}
      </span>
      <span className="hidden min-w-0 leading-tight sm:block">
        <span className="block max-w-[150px] truncate text-[12px] font-bold text-ink xl:max-w-[210px]">
          {title || 'Loading market'}
        </span>
        <span className="mt-0.5 block truncate text-[10px] font-semibold text-ink-faint">
          {locality?.name ?? 'Hyderabad'} · {radiusLabel(radius)} radius
        </span>
      </span>
      <span className="max-w-[88px] truncate text-[11px] font-bold text-ink sm:hidden">
        {title || 'Market'}
      </span>
      <ChevronDown
        className={cn(
          'ml-0.5 h-3.5 w-3.5 shrink-0 text-ink-faint transition-transform duration-200 sm:block',
          open && 'rotate-180 text-[#C8792C]',
        )}
      />
    </button>
  )
}

function AnalysisPopover({
  localities,
  locality,
  radius,
  radiusOptions,
  category,
  business,
  isBusinessMode,
  setLocalityId,
  setRadius,
  clearBusiness,
  runSearch,
  resolveSearchLocality,
  chooseBusiness,
  chooseCategory,
  searchStatus,
  searchResult,
  onClose,
}) {
  const activeBusinessLabel = isBusinessMode
    ? business?.name ?? ''
    : category?.shortName ?? category?.name ?? ''
  const [businessInput, setBusinessInput] = useState(activeBusinessLabel)
  const [areaInput, setAreaInput] = useState(locality?.name ?? '')
  const [areaFocused, setAreaFocused] = useState(false)
  const [localError, setLocalError] = useState('')
  const [submittedHere, setSubmittedHere] = useState(false)

  const matchedLocality = useMemo(() => {
    const term = areaInput.trim().toLowerCase()
    if (!term) return null
    return (
      localities.find(
        (item) => item.name.toLowerCase() === term || item.id.toLowerCase() === term,
      ) ?? null
    )
  }, [areaInput, localities])

  const areaSuggestions = useMemo(() => {
    const term = areaInput.trim().toLowerCase()
    if (!term) return localities.slice(0, 8)
    return localities
      .filter(
        (item) =>
          item.name.toLowerCase().includes(term) ||
          item.zone?.toLowerCase().includes(term),
      )
      .slice(0, 8)
  }, [areaInput, localities])

  const loading = searchStatus === 'loading'

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLocalError('')
    const trimmedBiz = businessInput.trim()
    const trimmedArea = areaInput.trim()

    if (!trimmedBiz && !trimmedArea) {
      setLocalError('Enter a business type or area to update.')
      return
    }

    // If user only changed the area and left the current business unchanged
    if (
      matchedLocality &&
      (!trimmedBiz || trimmedBiz.toLowerCase() === activeBusinessLabel.toLowerCase())
    ) {
      setLocalityId(matchedLocality.id)
      onClose()
      return
    }

    setSubmittedHere(true)
    let result = null
    if (matchedLocality) {
      result = await runSearch(trimmedBiz, matchedLocality.id)
    } else if (trimmedArea && !trimmedBiz.toLowerCase().includes(' in ')) {
      result = await runSearch(`${trimmedBiz} in ${trimmedArea}`)
    } else {
      result = await runSearch(trimmedBiz || trimmedArea)
    }

    if (result?.match_status === 'matched') {
      onClose()
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Enter business and area"
      className="fixed left-3 right-3 top-[72px] z-[70] max-h-[calc(100dvh-84px)] w-auto overflow-y-auto scroll-slim rounded-2xl border border-line bg-white shadow-lift sm:absolute sm:left-auto sm:right-0 sm:top-[calc(100%+9px)] sm:w-[380px]"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3.5">
        <div>
          <p className="font-display text-[14px] font-bold text-ink">Market focus</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-mute">
            Enter your business and Hyderabad area to update all views.
          </p>
        </div>
        <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-900">
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5 p-4">
        {isBusinessMode && business && (
          <div className="flex items-start gap-2.5 rounded-lg border border-sea-200 bg-sea-50/70 p-2.5">
            <Store className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sea-700" />
            <div className="min-w-0 flex-1">
              <p className="label text-sea-700">Focused business</p>
              <p className="truncate text-[12px] font-semibold text-ink">{business.name}</p>
            </div>
            <button
              type="button"
              onClick={clearBusiness}
              className="icon-button h-6 w-6 border-sea-200 bg-white text-sea-700"
              aria-label="Clear business focus"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        <div>
          <label htmlFor="topbar-business-input" className="label mb-1.5 block">
            Business or idea
          </label>
          <div className="relative">
            <Store className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
            <input
              id="topbar-business-input"
              type="text"
              value={businessInput}
              onChange={(event) => {
                setBusinessInput(event.target.value)
                setLocalError('')
              }}
              placeholder="e.g. Bakery, Tea stall, Pharmacy, or brand"
              className="field h-10 pl-9 pr-8 text-[12.5px] font-medium"
            />
            {businessInput && (
              <button
                type="button"
                onClick={() => setBusinessInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-ink-faint hover:text-ink"
                aria-label="Clear business input"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="relative">
          <label htmlFor="topbar-area-input" className="label mb-1.5 block">
            Area / Locality
          </label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#C8792C]" />
            <input
              id="topbar-area-input"
              type="text"
              value={areaInput}
              onFocus={() => setAreaFocused(true)}
              onBlur={() => window.setTimeout(() => setAreaFocused(false), 160)}
              onChange={(event) => {
                setAreaInput(event.target.value)
                setLocalError('')
              }}
              placeholder="e.g. Moti Nagar, Ameerpet, Gachibowli"
              className="field h-10 pl-9 pr-8 text-[12.5px] font-medium"
            />
            {areaInput && (
              <button
                type="button"
                onClick={() => setAreaInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-ink-faint hover:text-ink"
                aria-label="Clear area input"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {areaFocused && areaSuggestions.length > 0 && (
            <div className="mt-1.5 max-h-[156px] overflow-y-auto scroll-slim rounded-xl border border-line bg-white p-1 shadow-soft">
              {areaSuggestions.map((item) => {
                const isSelected = matchedLocality?.id === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={(event) => {
                      event.preventDefault()
                    }}
                    onClick={() => {
                      setAreaInput(item.name)
                      setAreaFocused(false)
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] transition-colors',
                      isSelected
                        ? 'bg-amber-50 font-bold text-[#C8792C]'
                        : 'font-medium text-ink hover:bg-stone-50',
                    )}
                  >
                    <span className="truncate">{item.name}</span>
                    {item.zone && (
                      <span className="shrink-0 text-[10px] text-ink-faint">{item.zone}</span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="label">Search radius</label>
            <span className="text-[10.5px] font-semibold text-ink-faint">
              {radiusLabel(radius)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {radiusOptions.map((option) => {
              const selected = option === radius
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setRadius(option)}
                  className={cn(
                    'flex h-8 items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold transition-all',
                    selected
                      ? 'border-[#C8792C] bg-[#C8792C] text-white shadow-xs'
                      : 'border-line bg-white text-ink-mute hover:border-line-strong hover:text-ink',
                  )}
                >
                  {selected && <Check className="h-3 w-3" />}
                  {radiusLabel(option)}
                </button>
              )
            })}
          </div>
        </div>

        {localError && (
          <p className="rounded-lg border border-coral-200 bg-coral-50 px-2.5 py-1.5 text-[11px] font-semibold text-coral-800">
            {localError}
          </p>
        )}

        {submittedHere && searchResult && searchStatus === 'needs_clarification' && searchResult.clarification && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-2.5 space-y-2">
            <div className="flex items-start gap-1.5">
              <CircleHelp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C8792C]" />
              <p className="text-[11px] font-semibold text-ink">
                {searchResult.clarification.message}
              </p>
            </div>
            {searchResult.clarification.type === 'locality' && (
              <div className="flex max-h-[110px] flex-wrap gap-1 overflow-y-auto scroll-slim">
                {(searchResult.clarification.options ?? localities).slice(0, 12).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={async () => {
                      const next = await resolveSearchLocality(item.id)
                      if (next?.match_status === 'matched') onClose()
                    }}
                    className="rounded-md border border-line bg-white px-2 py-1 text-[10.5px] font-semibold text-ink hover:border-amber-300"
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            )}
            {searchResult.clarification.type === 'business' && (
              <div className="space-y-1">
                {searchResult.business_matches.slice(0, 4).map((match) => (
                  <button
                    key={match.osm_id}
                    type="button"
                    onClick={() => {
                      chooseBusiness(match)
                      onClose()
                    }}
                    className="flex w-full items-center justify-between rounded-md border border-line bg-white px-2.5 py-1.5 text-left text-[11px] font-semibold text-ink hover:border-amber-300"
                  >
                    <span className="truncate">{match.name}</span>
                    <span className="ml-2 shrink-0 text-[10px] text-ink-faint">
                      {match.nearest_locality?.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {searchResult.clarification.type === 'category' && (
              <div className="flex flex-wrap gap-1">
                {searchResult.clarification.options.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      chooseCategory(item, searchResult.locality ?? matchedLocality ?? locality)
                      onClose()
                    }}
                    className="rounded-md border border-line bg-white px-2 py-1 text-[10.5px] font-semibold text-ink hover:border-amber-300"
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {submittedHere && searchResult && searchStatus === 'not_found' && (
          <div className="rounded-xl border border-gold-200 bg-gold-50/70 p-2.5 space-y-2">
            <p className="text-[11px] font-medium text-ink-mute">
              {searchResult.message || 'Try a business type (e.g. Bakery, Tea stall, Pharmacy) and area.'}
            </p>
            {searchResult.category_hint && (
              <button
                type="button"
                onClick={() => {
                  chooseCategory(searchResult.category_hint, searchResult.locality ?? matchedLocality ?? locality)
                  onClose()
                }}
                className="btn-secondary h-8 w-full justify-center text-[11px]"
              >
                Use closest match: {searchResult.category_hint.name}
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary h-10 w-full justify-center text-[12.5px] font-semibold"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          <span>{loading ? 'Updating market…' : 'Update market'}</span>
          {!loading && <ArrowRight className="h-3.5 w-3.5" />}
        </button>
      </form>
    </div>
  )
}

export function Topbar({ onOpenMenu, onOpenSearch }) {
  const location = useLocation()
  const {
    localities,
    radius,
    radiusOptions,
    category,
    locality,
    business,
    isBusinessMode,
    setLocalityId,
    setRadius,
    clearBusiness,
    runSearch,
    resolveSearchLocality,
    chooseBusiness,
    chooseCategory,
    searchStatus,
    searchResult,
  } = useMarket()
  const [contextOpen, setContextOpen] = useState(false)
  const contextRef = useRef(null)
  const triggerRef = useRef(null)

  const currentPage = allNavItems.find((item) => item.to === location.pathname)

  useEffect(() => {
    setContextOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!contextOpen) return undefined
    const handleOutside = (event) => {
      if (!contextRef.current?.contains(event.target)) setContextOpen(false)
    }
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        setContextOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [contextOpen])

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur-xl">
      <div className="flex h-[64px] items-center gap-2.5 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          className="icon-button h-9 w-9 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="hidden min-w-0 lg:block">
          <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink-faint">
            Workspace <span className="text-line-strong">/</span> Hyderabad
          </p>
          <p className="truncate font-display text-[13.5px] font-bold tracking-[-0.02em] text-ink">
            {currentPage?.label ?? 'Market workspace'}
          </p>
        </div>

        <div ref={contextRef} className="relative ml-1 min-w-0 lg:ml-2">
          <ContextTrigger
            triggerRef={triggerRef}
            onOpen={() => setContextOpen((current) => !current)}
            open={contextOpen}
            category={category}
            locality={locality}
            business={business}
            radius={radius}
            isBusinessMode={isBusinessMode}
          />
          {contextOpen && (
            <AnalysisPopover
              localities={localities}
              locality={locality}
              radius={radius}
              radiusOptions={radiusOptions}
              category={category}
              business={business}
              isBusinessMode={isBusinessMode}
              setLocalityId={setLocalityId}
              setRadius={setRadius}
              clearBusiness={clearBusiness}
              runSearch={runSearch}
              resolveSearchLocality={resolveSearchLocality}
              chooseBusiness={chooseBusiness}
              chooseCategory={chooseCategory}
              searchStatus={searchStatus}
              searchResult={searchResult}
              onClose={() => setContextOpen(false)}
            />
          )}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="group hidden h-9 w-[210px] items-center gap-2 rounded-lg border border-line bg-[#FBFCFE] px-3 text-left text-[12px] font-medium text-ink-faint transition-all duration-200 hover:border-line-strong hover:bg-white hover:shadow-soft xl:w-[280px] md:flex"
          >
            <Search className="h-3.5 w-3.5 text-ink-faint transition-colors group-hover:text-stone-900" />
            <span className="flex-1 truncate">Search markets, localities, businesses</span>
            <span className="flex items-center gap-0.5 rounded border border-line bg-white px-1.5 py-0.5 text-[9px] font-bold text-ink-faint">
              <Command className="h-2.5 w-2.5" />K
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="icon-button h-9 w-9 md:hidden"
            aria-label="Search market intelligence"
          >
            <Search className="h-4 w-4" />
          </button>

          <div className="ml-0.5 hidden items-center gap-2 border-l border-line pl-3 sm:flex">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white">
              MM
            </span>
            <div className="hidden leading-tight xl:block">
              <p className="text-[10.5px] font-bold text-ink">Market analyst</p>
              <p className="text-[9.5px] font-medium text-ink-faint">Local workspace</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
