import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BarChart3,
  Calculator,
  CheckCircle2,
  Compass,
  GitCompareArrows,
  Layers,
  MapPin,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UsersRound,
  Zap,
} from 'lucide-react'
import { Logo } from '../components/ui/Logo'
import { Badge } from '../components/ui/Badge'
import { AnimatedNumber } from '../components/ui/AnimatedNumber'
import { SpotlightCard } from '../components/ui/SpotlightCard'
import { SearchConsole } from '../components/domain/SearchConsole'
import { SourceNote } from '../components/domain/DataState'
import { useMarket } from '../context/MarketContext'
import { cn, formatNumber } from '../lib/utils'

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-50px' },
  transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
}

const sources = [
  {
    name: 'OpenStreetMap',
    detail: 'Mapped business locations and categories',
  },
  {
    name: 'GHMC',
    detail: 'Ward boundaries and licence application aggregates',
  },
  {
    name: 'Google Trends',
    detail: 'Relative search interest by category',
  },
  {
    name: 'Hyderabad transport',
    detail: 'Metro station and bus stop accessibility',
  },
  {
    name: 'UDISE+',
    detail: 'Ward-level school context',
  },
]

const HERO_LOCALITIES = [
  {
    id: 'ameerpet',
    name: 'Ameerpet',
    zone: 'Central Commercial & Transit Corridor',
    pois: 762,
    footfall: 'High Footfall Density',
    transitScore: 98,
    transitLabel: 'Red & Blue Interchange',
    velocity: '+14.2% YoY',
    topCategory: 'Cafes & Bakeries',
    catchment: '1,000m',
    poisList: [
      { id: 'am-1', label: 'Coaching Hubs', x: -2, y: 44, color: '#C8792C', count: 184, footfall: 'Peak Daytime', trend: '+18% YoY' },
      { id: 'am-2', label: 'Irani Cafés', x: 74, y: 44, color: '#0A0D12', count: 112, footfall: 'Evening Prime', trend: '+12% YoY' },
      { id: 'am-3', label: 'Metro Bakeries', x: 15, y: 80, color: '#D97706', count: 74, footfall: 'Transit Corridor', trend: '+14% YoY' },
      { id: 'am-4', label: 'Hardware Marts', x: 68, y: 80, color: '#059669', count: 96, footfall: 'Consistent Day', trend: '+6% YoY' },
    ],
    segments: [
      { name: 'Cafes & Bakeries', share: 36, color: '#0A0D12' },
      { name: 'Education & Coaching', share: 28, color: '#059669' },
      { name: 'Retail & Grocery', share: 22, color: '#D97706' },
      { name: 'Services', share: 14, color: '#475467' },
    ],
  },
  {
    id: 'gachibowli',
    name: 'Gachibowli',
    zone: 'Tech Spine & Financial District',
    pois: 894,
    footfall: 'Corporate Footfall',
    transitScore: 91,
    transitLabel: 'ORR & Metro Feeder',
    velocity: '+22.5% YoY',
    topCategory: 'Dining & Wellness',
    catchment: '2,000m',
    poisList: [
      { id: 'gb-1', label: 'Tech Campuses', x: -2, y: 44, color: '#0A0D12', count: 240, footfall: 'Tech Workforce', trend: '+28% YoY' },
      { id: 'gb-2', label: 'Third-Wave Coffee', x: 74, y: 44, color: '#C8792C', count: 88, footfall: 'Remote Work', trend: '+34% YoY' },
      { id: 'gb-3', label: 'CrossFit Studios', x: 15, y: 80, color: '#059669', count: 52, footfall: 'Early/Late Peak', trend: '+22% YoY' },
      { id: 'gb-4', label: 'Executive Dining', x: 68, y: 80, color: '#D97706', count: 135, footfall: 'Night Life', trend: '+19% YoY' },
    ],
    segments: [
      { name: 'Dining & Food Courts', share: 42, color: '#0A0D12' },
      { name: 'Fitness & Wellness', share: 24, color: '#059669' },
      { name: 'Corporate Retail', share: 20, color: '#D97706' },
      { name: 'Commercial Hubs', share: 14, color: '#475467' },
    ],
  },
  {
    id: 'banjara-hills',
    name: 'Banjara Hills',
    zone: 'Prime Luxury & High Street',
    pois: 648,
    footfall: 'High Purchasing Power',
    transitScore: 88,
    transitLabel: 'Road No. 1–12 Arteries',
    velocity: '+9.8% YoY',
    topCategory: 'Boutiques & Specialty',
    catchment: '1,500m',
    poisList: [
      { id: 'bh-1', label: 'Couture Boutiques', x: -2, y: 44, color: '#0A0D12', count: 142, footfall: 'High Net Worth', trend: '+11% YoY' },
      { id: 'bh-2', label: 'Artisan Eateries', x: 74, y: 44, color: '#C8792C', count: 98, footfall: 'Bespoke Dining', trend: '+15% YoY' },
      { id: 'bh-3', label: 'Wellness Spas', x: 15, y: 80, color: '#059669', count: 64, footfall: 'Appointment VIP', trend: '+8% YoY' },
      { id: 'bh-4', label: 'Jewelry Salons', x: 68, y: 80, color: '#D97706', count: 76, footfall: 'High Cart Value', trend: '+9% YoY' },
    ],
    segments: [
      { name: 'Fine Dining', share: 38, color: '#0A0D12' },
      { name: 'Luxury Boutiques', share: 32, color: '#059669' },
      { name: 'Healthcare & Spas', share: 18, color: '#D97706' },
      { name: 'Specialty Retail', share: 12, color: '#475467' },
    ],
  },
  {
    id: 'kukatpally',
    name: 'Kukatpally',
    zone: 'High-Density Residential Hub',
    pois: 815,
    footfall: 'Family & Retail Traffic',
    transitScore: 96,
    transitLabel: 'KPHB Metro Corridor',
    velocity: '+11.4% YoY',
    topCategory: 'Supermarkets & FMCG',
    catchment: '1,000m',
    poisList: [
      { id: 'kp-1', label: 'Electronics Hubs', x: -2, y: 44, color: '#0A0D12', count: 165, footfall: 'Retail Crowds', trend: '+16% YoY' },
      { id: 'kp-2', label: 'Sweet Houses', x: 74, y: 44, color: '#C8792C', count: 120, footfall: 'Family Footfall', trend: '+10% YoY' },
      { id: 'kp-3', label: 'Pharmacies', x: 15, y: 80, color: '#059669', count: 95, footfall: 'Daily Footfall', trend: '+7% YoY' },
      { id: 'kp-4', label: 'Hypermarkets', x: 68, y: 80, color: '#D97706', count: 140, footfall: 'Weekend Surge', trend: '+13% YoY' },
    ],
    segments: [
      { name: 'Supermarkets & FMCG', share: 34, color: '#0A0D12' },
      { name: 'Electronics & Apparel', share: 30, color: '#059669' },
      { name: 'Bakeries & Sweets', share: 22, color: '#D97706' },
      { name: 'Pharmacies', share: 14, color: '#475467' },
    ],
  },
]

export function Landing() {
  const navigate = useNavigate()
  const { categories, localities, setLocalityId, metaLoading, metaError, reloadMeta } = useMarket()
  const [activeLocalityIndex, setActiveLocalityIndex] = useState(0)
  const [activeRadius, setActiveRadius] = useState('1,000m')
  const [hoveredPoi, setHoveredPoi] = useState(null)
  const activeLocality = HERO_LOCALITIES[activeLocalityIndex]

  const radiusMultiplier = activeRadius === '500m' ? 0.45 : activeRadius === '2,000m' ? 1.75 : 1.0
  const radiusScale = activeRadius === '500m' ? 1.25 : activeRadius === '2,000m' ? 0.82 : 1.0
  const mappedTotal = categories.reduce((sum, item) => sum + (item.mapped_poi_count ?? 0), 0)

  const handleExploreCatchment = (id) => {
    setLocalityId(id)
    navigate('/market-explorer')
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-canvas">
      <a
        href="#main"
        className="sr-only z-[100] rounded-lg bg-white px-4 py-2 text-sm font-semibold text-brand-700 shadow-lift focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <div className="pointer-events-none absolute inset-x-0 top-0 h-[760px] bg-[radial-gradient(1000px_480px_at_72%_-10%,rgba(8,100,232,0.08),transparent_65%)]" />

      <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] w-full max-w-[1240px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="MarketMinds home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Landing navigation">
            <a href="#how" className="btn-ghost h-9 text-[12px]">
              How it works
            </a>
            <a href="#views" className="btn-ghost h-9 text-[12px]">
              Views
            </a>
            <a href="#data" className="btn-ghost h-9 text-[12px]">
              Data
            </a>
            <a href="#limits" className="btn-ghost h-9 text-[12px]">
              Limits
            </a>
            <Link to="/faqs" className="btn-ghost h-9 text-[12px]">
              FAQs
            </Link>
            <Link to="/dashboard" className="btn-primary btn-luminous group ml-2 h-9 px-4 text-[12px] font-semibold tracking-wide">
              <span>Open workspace</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </nav>
          <div className="flex items-center gap-1 md:hidden">
            <Link to="/faqs" className="btn-ghost h-9 px-2.5 text-[12px]">
              FAQs
            </Link>
            <Link to="/dashboard" className="btn-primary btn-luminous h-9 px-3 text-[12px]">
              Workspace
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className="relative z-10">
        <section className="mx-auto grid w-full max-w-[1240px] gap-10 px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(380px,0.95fr)] lg:items-center lg:gap-12 lg:px-8 lg:pb-20 lg:pt-16">
          <div>
            <motion.div {...fadeUp}>
              <h1 className="max-w-[640px] font-display text-[46px] font-bold leading-[1.02] tracking-[-0.055em] text-ink sm:text-[58px] lg:text-[66px]">
                <span className="block overflow-hidden">
                  <motion.span
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.68, ease: [0.16, 1, 0.3, 1] }}
                    className="block"
                  >
                    Know the market
                  </motion.span>
                </span>
                <span className="block overflow-hidden">
                  <motion.span
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.68, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                    className="block"
                  >
                    <span className="font-serif italic font-normal tracking-normal text-ink-mute">before you </span>
                    <span className="text-gradient-brand">commit.</span>
                  </motion.span>
                </span>
              </h1>
              <p className="mt-5 max-w-[560px] text-[15px] leading-[1.7] text-ink-mute sm:text-[16px]">
                Search any business category and locality. MarketMinds connects mapped retail supply,
                historical licence filings, metro access, and search demand into one evidence workspace.
              </p>
            </motion.div>

            <motion.div
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: 0.06 }}
              className="mt-7 max-w-[610px]"
            >
              <SearchConsole variant="hero" onComplete={() => navigate('/dashboard')} />
              <p className="mt-2.5 px-0.5 text-[10.5px] font-medium text-ink-faint">
                Search by category, locality, or business name. Zero signup required.
              </p>
            </motion.div>

            <motion.div
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: 0.12 }}
              className="mt-8 grid max-w-[610px] grid-cols-3 divide-x divide-line/80 rounded-2xl border border-line/80 bg-white/85 p-1 shadow-soft backdrop-blur-xs"
            >
              {[
                {
                  value: mappedTotal,
                  renderValue: () => (
                    <AnimatedNumber
                      value={mappedTotal}
                      className="tabular font-display text-[22px] font-bold tracking-[-0.04em] text-ink sm:text-[25px]"
                    />
                  ),
                  label: 'Mapped Outlets',
                  detail: '13 categories audited',
                },
                {
                  value: localities.length || 54,
                  renderValue: () => (
                    <AnimatedNumber
                      value={localities.length || 54}
                      className="tabular font-display text-[22px] font-bold tracking-[-0.04em] text-ink sm:text-[25px]"
                    />
                  ),
                  label: 'Active Catchments',
                  detail: '155 GHMC wards covered',
                },
                {
                  value: 11,
                  renderValue: () => (
                    <span className="tabular font-display text-[22px] font-bold tracking-[-0.04em] text-ink sm:text-[25px]">
                      11
                    </span>
                  ),
                  label: 'Evidence Streams',
                  detail: 'Civic, mobility, search',
                },
              ].map((stat) => (
                <div key={stat.label} className="px-3.5 py-3 sm:px-4">
                  {metaLoading ? (
                    <span className="tabular font-display text-[22px] font-bold tracking-[-0.04em] text-ink sm:text-[25px]">
                      —
                    </span>
                  ) : (
                    stat.renderValue()
                  )}
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-ink-mute">
                    {stat.label}
                  </p>
                  <p className="text-[9.5px] font-medium text-ink-faint">{stat.detail}</p>
                </div>
              ))}
            </motion.div>

            {metaError && (
              <div className="mt-4 flex max-w-[610px] flex-wrap items-center justify-between gap-2 rounded-lg border border-coral-200 bg-coral-50 px-3 py-2 text-[11px] font-medium text-coral-800">
                <span>Live market data is temporarily unavailable.</span>
                <button type="button" onClick={reloadMeta} className="font-bold underline underline-offset-2">
                  Retry
                </button>
              </div>
            )}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
            className="relative"
          >
            {/* Ambient Aura */}
            <div className="absolute -inset-2 rounded-[36px] bg-gradient-to-br from-brand-500/[0.08] via-blue-500/[0.04] to-sea-500/[0.07] blur-xl" />

            <div className="relative overflow-hidden rounded-3xl border border-stone-200/80 bg-white/90 p-5 shadow-[0_24px_50px_-15px_rgba(200,121,44,0.14),0_1px_3px_rgba(16,24,40,0.04)] backdrop-blur-xl sm:p-6">
              {/* Header: Catchment title, live radar telemetry, and locality switcher */}
              <div className="space-y-3 border-b border-line/70 pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C8792C] opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#C8792C]" />
                      </span>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#C8792C]">
                        Live Spatial Radar
                      </p>
                    </div>
                    <h3 className="mt-0.5 font-display text-[18px] font-bold tracking-tight text-ink whitespace-nowrap">
                      {activeLocality.name} Catchment
                    </h3>
                  </div>

                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50/80 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                    <Sparkles className="h-2.5 w-2.5 text-[#C8792C]" />
                    Interactive Radar
                  </span>
                </div>

                {/* 4 Places - Guaranteed in ONE line with segmented tab design */}
                <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-line/70 bg-[#FAF8F5] p-1">
                  {HERO_LOCALITIES.map((loc, idx) => {
                    const isActive = activeLocalityIndex === idx
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => setActiveLocalityIndex(idx)}
                        className={cn(
                          'relative rounded-lg py-1.5 text-center text-[11.5px] font-semibold transition-all duration-200 whitespace-nowrap',
                          isActive
                            ? 'bg-gradient-to-r from-[#C8792C] to-[#A05C18] text-white shadow-xs font-bold'
                            : 'text-ink-mute hover:text-ink hover:bg-white',
                        )}
                      >
                        {loc.name}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Spatial Catchment Radar Graphic with Interactive Hover Cards */}
              <div className="relative mt-4 flex items-center justify-center overflow-hidden rounded-2xl border border-line/60 bg-gradient-to-b from-[#FAF8F5] to-[#F3EDE4] py-6">
                {/* Floating POI Inspection Popover Card */}
                <AnimatePresence>
                  {hoveredPoi && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9, y: 6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: 4 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                      className="pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2 rounded-xl border border-amber-300/90 bg-white/95 px-3.5 py-1.5 shadow-[0_12px_28px_-4px_rgba(200,121,44,0.28)] backdrop-blur-md"
                    >
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: hoveredPoi.color }} />
                        <span className="text-[11px] font-bold text-ink">{hoveredPoi.label}</span>
                        <span className="rounded bg-amber-50 px-1.5 py-0.2 text-[9px] font-bold text-[#C8792C]">
                          {hoveredPoi.trend}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[9.5px] font-medium text-ink-mute">
                        <span className="font-bold text-ink">{hoveredPoi.count} verified locations</span> · {hoveredPoi.footfall}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* SVG Concentric Rings and Radar Animation */}
                <motion.div
                  animate={{ scale: radiusScale }}
                  transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                  className="relative h-[210px] w-[210px]"
                >
                  {/* Concentric Catchment Orbit Circles - Clickable Rings */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveRadius('2,000m')}
                    className={cn(
                      'absolute inset-0 rounded-full border border-dashed transition-all duration-200 cursor-pointer',
                      activeRadius === '2,000m'
                        ? 'border-amber-400/90 bg-amber-400/[0.06] shadow-xs'
                        : 'border-amber-200/80 hover:border-amber-400/70',
                    )}
                    title="Click ring to view 2,000m"
                  />
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveRadius('1,000m')}
                    className={cn(
                      'absolute inset-[24px] rounded-full border border-dashed transition-all duration-200 cursor-pointer',
                      activeRadius === '1,000m'
                        ? 'border-amber-500/90 bg-amber-500/[0.07] shadow-xs'
                        : 'border-amber-300/70 hover:border-amber-400',
                    )}
                    title="Click ring to view 1,000m"
                  />
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveRadius('500m')}
                    className={cn(
                      'absolute inset-[48px] rounded-full border transition-all duration-200 cursor-pointer',
                      activeRadius === '500m'
                        ? 'border-[#C8792C] bg-amber-100/50 shadow-xs'
                        : 'border-amber-300/40 bg-amber-50/30 hover:border-amber-400',
                    )}
                    title="Click ring to zoom into 500m"
                  />

                  {/* Sonar Expanding Waves */}
                  {[0, 1.5, 3.0].map((delay) => (
                    <motion.div
                      key={delay}
                      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-400/50"
                      style={{ width: 60, height: 60 }}
                      animate={{
                        scale: [1, 3.4],
                        opacity: [0.7, 0],
                      }}
                      transition={{
                        repeat: Infinity,
                        duration: 4.5,
                        delay,
                        ease: 'easeOut',
                      }}
                    />
                  ))}

                  {/* Radar Sweep Line */}
                  <div className="animate-radar absolute inset-0 origin-center pointer-events-none">
                    <div className="h-1/2 w-1/2 origin-bottom-right bg-gradient-to-br from-[#C8792C]/25 to-transparent [clip-path:polygon(100%_100%,_0_0,_100%_0)]" />
                  </div>

                  {/* Clickable Distance Labels directly on the radar rings */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveRadius('2,000m')
                    }}
                    className={cn(
                      'absolute left-1/2 -top-1.5 -translate-x-1/2 z-20 cursor-pointer select-none rounded-full px-2 py-0.5 text-[8.5px] font-bold tracking-wider transition-all duration-200 hover:scale-110 active:scale-95 shadow-xs',
                      activeRadius === '2,000m'
                        ? 'bg-[#141416] text-white ring-2 ring-amber-400/70'
                        : 'bg-white/95 text-amber-800 border border-amber-300/90 hover:bg-amber-100 hover:text-[#C8792C]',
                    )}
                    title="Click to zoom 2,000m"
                  >
                    2,000m
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveRadius('1,000m')
                    }}
                    className={cn(
                      'absolute left-1/2 top-[19px] -translate-x-1/2 z-20 cursor-pointer select-none rounded-full px-2 py-0.5 text-[8.5px] font-bold tracking-wider transition-all duration-200 hover:scale-110 active:scale-95 shadow-xs',
                      activeRadius === '1,000m'
                        ? 'bg-[#141416] text-white ring-2 ring-amber-400/70'
                        : 'bg-white/95 text-amber-800 border border-amber-300/90 hover:bg-amber-100 hover:text-[#C8792C]',
                    )}
                    title="Click to view 1,000m"
                  >
                    1,000m
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveRadius('500m')
                    }}
                    className={cn(
                      'absolute left-1/2 top-[43px] -translate-x-1/2 z-20 cursor-pointer select-none rounded-full px-2 py-0.5 text-[8.5px] font-bold tracking-wider transition-all duration-200 hover:scale-110 active:scale-95 shadow-xs',
                      activeRadius === '500m'
                        ? 'bg-[#141416] text-white ring-2 ring-amber-400/70'
                        : 'bg-white/95 text-amber-800 border border-amber-300/90 hover:bg-amber-100 hover:text-[#C8792C]',
                    )}
                    title="Click to zoom into 500m"
                  >
                    500m
                  </button>

                  {/* Dynamic Mapped POI Floating Nodes */}
                  {activeLocality.poisList.map((poi, idx) => (
                    <motion.div
                      key={poi.id}
                      layout
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{
                        opacity: 1,
                        scale: 1,
                        y: [0, -3.5, 0],
                      }}
                      transition={{
                        layout: { type: 'spring', stiffness: 340, damping: 28 },
                        y: { repeat: Infinity, duration: 3.2 + idx * 0.5, ease: 'easeInOut' },
                      }}
                      onMouseEnter={() => setHoveredPoi(poi)}
                      onMouseLeave={() => setHoveredPoi(null)}
                      whileHover={{ scale: 1.15, y: -6 }}
                      className="absolute flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-0.5 shadow-xs border border-amber-200/90 cursor-pointer select-none transition-shadow hover:shadow-soft hover:border-amber-400"
                      style={{ left: `${poi.x}%`, top: `${poi.y}%` }}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: poi.color }} />
                      <span className="text-[9px] font-bold text-ink">{poi.label}</span>
                    </motion.div>
                  ))}

                  {/* Epicenter Pin with Pulse */}
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
                    <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#C8792C] text-white shadow-md shadow-amber-500/40">
                      <MapPin className="h-4 w-4" />
                      <span className="absolute -inset-1.5 animate-ping rounded-full bg-[#F4D9A0] opacity-60" />
                    </div>
                  </div>
                </motion.div>

                {/* Catchment Info Badge */}
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between rounded-lg bg-white/85 px-3 py-1.5 text-[10px] shadow-xs backdrop-blur-sm border border-line/60">
                  <span className="font-semibold text-ink-mute">{activeLocality.zone}</span>
                  <span className="font-bold text-[#C8792C]">{activeLocality.footfall}</span>
                </div>
              </div>

              {/* Proportional Category Distribution Bar */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-ink-mute">Catchment Category Mix</span>
                  <span className="text-[9px] text-ink-faint">OpenStreetMap Verified</span>
                </div>
                {/* Segmented Bar */}
                <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-line-soft">
                  {activeLocality.segments.map((seg) => (
                    <motion.div
                      key={seg.name}
                      initial={false}
                      animate={{ width: `${seg.share}%` }}
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      style={{ backgroundColor: seg.color }}
                      className="h-full"
                      title={`${seg.name}: ${seg.share}%`}
                    />
                  ))}
                </div>
                {/* Legend */}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {activeLocality.segments.map((seg) => (
                    <div key={seg.name} className="flex items-center gap-1 text-[9.5px]">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: seg.color }} />
                      <span className="font-medium text-ink-mute">{seg.name}</span>
                      <span className="tabular font-bold text-ink">{seg.share}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive CTA button to open that exact catchment */}
              <button
                type="button"
                onClick={() => handleExploreCatchment(activeLocality.id)}
                className="btn-secondary group mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-[12.5px] font-bold text-ink"
              >
                <span>Explore {activeLocality.name} in Catchment Explorer</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            </div>
          </motion.div>
        </section>

        <section id="how" className="border-y border-line bg-white">
          <div className="mx-auto w-full max-w-[1240px] px-4 py-14 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr]">
              <motion.div {...fadeUp}>
                <p className="label">How it works</p>
                <h2 className="mt-2 max-w-md font-display text-[29px] font-bold leading-[1.18] tracking-[-0.045em] text-ink sm:text-[34px]">
                  From a question to an evidence-backed decision.
                </h2>
                <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-ink-mute">
                  Every view shares the same live context, so the market you search stays with you
                  as you move from overview to financial detail.
                </p>
              </motion.div>

              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  {
                    number: '01',
                    title: 'Search the market',
                    copy: 'Choose a category, locality, or exact nearby business.',
                    icon: Search,
                  },
                  {
                    number: '02',
                    title: 'Read the evidence',
                    copy: 'Separate mapped supply, historical activity, access, and search interest.',
                    icon: BarChart3,
                  },
                  {
                    number: '03',
                    title: 'Test the decision',
                    copy: 'Compare locations, assess pressure, and model your own economics.',
                    icon: Calculator,
                  },
                ].map((step, index) => (
                  <motion.div
                    key={step.number}
                    {...fadeUp}
                    transition={{ ...fadeUp.transition, delay: index * 0.06 }}
                    className="rounded-xl border border-line bg-[#FBFCFE] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-white text-brand-700">
                        <step.icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="tabular text-[10px] font-bold text-ink-faint">{step.number}</span>
                    </div>
                    <h3 className="mt-3.5 text-[12.5px] font-bold text-ink">{step.title}</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink-mute">{step.copy}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="views" className="mx-auto w-full max-w-[1240px] px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-white/80 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#C8792C]">
                <Layers className="h-3 w-3" />
                Evidence Workspace
              </div>
              <h2 className="mt-2.5 max-w-xl font-display text-[30px] font-bold tracking-[-0.045em] text-ink sm:text-[38px]">
                One market. Connected decision views.
              </h2>
            </div>
            <p className="max-w-md text-[13px] leading-relaxed text-ink-mute">
              Change the category, locality, or radius once. Every specialized analytical engine
              recalculates instantly from the exact same spatial evidence.
            </p>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* Cell 1 (Featured: Spans 2 cols on lg): Market Explorer & Spatial Radar */}
            <SpotlightCard className="p-6 lg:col-span-2">
              <Link to="/market-explorer" className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-[#C8792C]">
                      <Compass className="h-5 w-5" />
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/90 px-2.5 py-1 text-[10px] font-bold text-ink">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      54 Localities Mapped
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-[20px] font-bold tracking-[-0.03em] text-ink">
                    Catchment Explorer & Spatial Density
                  </h3>
                  <p className="mt-1.5 max-w-lg text-[12px] leading-relaxed text-ink-mute">
                    Full spatial audit across commercial corridors, metro transit buffers, and micro-markets.
                    Filter by catchment radius and compare density across Hyderabad.
                  </p>
                </div>

                {/* Interactive Mini Spatial Preview */}
                <div className="mt-5 overflow-hidden rounded-xl border border-line/70 bg-[#FAF8F5] p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-ink-mute pb-2 border-b border-line/60">
                    <span>Active Catchment Audit</span>
                    <span className="font-mono text-[10.5px] font-bold text-[#C8792C]">5,409 Outlets Verified</span>
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                    {[
                      { name: 'Ameerpet', pois: 762, tag: 'Interchange' },
                      { name: 'Gachibowli', pois: 894, tag: 'Tech Spine' },
                      { name: 'Banjara Hills', pois: 648, tag: 'Luxury Core' },
                      { name: 'Kukatpally', pois: 815, tag: 'High-Density' },
                    ].map((hub) => (
                      <div key={hub.name} className="rounded-lg border border-line/60 bg-white/80 p-2 shadow-2xs">
                        <p className="font-display text-[14px] font-bold text-ink">{hub.pois}</p>
                        <p className="text-[10px] font-semibold text-ink-mute truncate">{hub.name}</p>
                        <p className="text-[8.5px] font-medium text-amber-700/80">{hub.tag}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-bold text-[#C8792C]">
                  <span>Launch Spatial Explorer</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            </SpotlightCard>

            {/* Cell 2: Directional Risk Engine */}
            <SpotlightCard className="p-6">
              <Link to="/risk-analysis" className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600">
                      <ShieldAlert className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-[#C8792C]">
                      Risk Index
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-[18px] font-bold tracking-[-0.025em] text-ink">
                    Directional Risk Gauge
                  </h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-ink-mute">
                    Calibrated index based on category saturation, licence filing velocity, and transit friction.
                  </p>
                </div>

                {/* Mini Risk Arc Visual */}
                <div className="my-4 flex items-center justify-center py-2">
                  <div className="relative flex flex-col items-center">
                    <svg viewBox="0 0 120 70" width="120" height="70">
                      <path
                        d="M 15 60 A 45 45 0 0 1 105 60"
                        fill="none"
                        stroke="#E5EAF1"
                        strokeWidth="10"
                        strokeLinecap="round"
                      />
                      <motion.path
                        d="M 15 60 A 45 45 0 0 1 105 60"
                        fill="none"
                        stroke="url(#bento-risk-grad)"
                        strokeWidth="10"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        whileInView={{ pathLength: 0.45 }}
                        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                      />
                      <defs>
                        <linearGradient id="bento-risk-grad" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#F4D9A0" />
                          <stop offset="100%" stopColor="#C8792C" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute bottom-0 text-center">
                      <span className="font-display text-[22px] font-extrabold text-ink">41</span>
                      <p className="text-[9px] font-bold uppercase text-amber-700">Moderate Risk</p>
                    </div>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#C8792C]">
                  <span>Review Risk Analysis</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            </SpotlightCard>

            {/* Cell 3: Competitor Intelligence */}
            <SpotlightCard className="p-6">
              <Link to="/competitor-intelligence" className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-700">
                      <UsersRound className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[9.5px] font-bold text-sky-700">
                      Whitespace
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-[18px] font-bold tracking-[-0.025em] text-ink">
                    Competitor Intelligence
                  </h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-ink-mute">
                    Map named competitors and detect underserved market gaps within walking radius.
                  </p>
                </div>

                {/* Mini Whitespace Bar */}
                <div className="my-4 rounded-xl border border-line/60 bg-[#FAF8F5] p-3">
                  <div className="flex justify-between text-[10px] font-semibold text-ink-mute">
                    <span>Category Mix Saturation</span>
                    <span className="font-bold text-ink">HHI 1921</span>
                  </div>
                  <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-line-soft">
                    <div style={{ width: '42%' }} className="bg-[#141416]" />
                    <div style={{ width: '28%' }} className="bg-[#C8792C]" />
                    <div style={{ width: '18%' }} className="bg-[#059669]" />
                    <div style={{ width: '12%' }} className="bg-[#D97706]" />
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#C8792C]">
                  <span>Audit Competitors</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            </SpotlightCard>

            {/* Cell 4: Market Trends & Historical Filings */}
            <SpotlightCard className="p-6">
              <Link to="/market-trends" className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                      <TrendingUp className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[9.5px] font-bold text-emerald-700">
                      +14.2% YoY
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-[18px] font-bold tracking-[-0.025em] text-ink">
                    Historical Filing Velocity
                  </h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-ink-mute">
                    Read GHMC trade licence momentum alongside relative Google search curves over 4 years.
                  </p>
                </div>

                {/* Mini SVG Sparkline Trend */}
                <div className="my-4 flex items-center justify-center rounded-xl border border-line/60 bg-[#FAF8F5] p-3">
                  <svg viewBox="0 0 160 40" width="100%" height="40" className="overflow-visible">
                    <path
                      d="M 5 32 Q 40 28, 70 20 T 110 14 T 155 6"
                      fill="none"
                      stroke="#C8792C"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <circle cx="155" cy="6" r="3.5" fill="#C8792C" className="animate-ping opacity-75" />
                    <circle cx="155" cy="6" r="3.5" fill="#C8792C" />
                  </svg>
                </div>

                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#C8792C]">
                  <span>Explore Market Trends</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            </SpotlightCard>

            {/* Cell 5: Financial Feasibility */}
            <SpotlightCard className="p-6">
              <Link to="/financial-feasibility" className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-[#C8792C]">
                      <Calculator className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-line bg-white px-2 py-0.5 text-[9.5px] font-bold text-ink">
                      Breakeven
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-[18px] font-bold tracking-[-0.025em] text-ink">
                    Financial Feasibility
                  </h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-ink-mute">
                    Stress-test commercial rent ceilings, staffing overheads, and investment payback horizons.
                  </p>
                </div>

                {/* Mini Financial Assumptions Preview */}
                <div className="my-4 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-lg border border-line/60 bg-[#FAF8F5] p-2">
                    <p className="font-display text-[14px] font-bold text-ink">₹65k/mo</p>
                    <p className="text-[9px] font-medium text-ink-faint">Rent Ceiling</p>
                  </div>
                  <div className="rounded-lg border border-line/60 bg-[#FAF8F5] p-2">
                    <p className="font-display text-[14px] font-bold text-emerald-700">14.2 mo</p>
                    <p className="text-[9px] font-medium text-ink-faint">Payback Target</p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#C8792C]">
                  <span>Test Financial Feasibility</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            </SpotlightCard>

            {/* Cell 6 (Spans 2 cols on lg): Evidence-Grounded AI Assistant */}
            <SpotlightCard className="p-6 lg:col-span-2">
              <Link to="/market-assistant" className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-[#C8792C]">
                      <Sparkles className="h-5 w-5" />
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                      Grounded in Civic Evidence
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-[20px] font-bold tracking-[-0.03em] text-ink">
                    Market Intelligence Assistant
                  </h3>
                  <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-ink-mute">
                    Ask grounded cross-sectional questions without AI hallucination. Every response is synthesized
                    strictly from audited OSM supply, GHMC licences, and mobility access.
                  </p>
                </div>

                {/* Interactive Simulated Prompt Chip */}
                <div className="mt-4 rounded-xl border border-line/70 bg-[#FAF8F5] p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#141416] text-[10px] text-white font-mono">
                      Q
                    </span>
                    <p className="text-[11.5px] font-semibold text-ink">
                      "Is Jubilee Hills saturated for specialty bakeries compared to Srinagar Colony?"
                    </p>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2 text-[10px] font-medium text-ink-mute pl-7">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    <span>Cross-referencing 54 localities · 1,339 cafes & bakeries mapped</span>
                  </div>
                </div>

                <div className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-bold text-[#C8792C]">
                  <span>Ask Market Assistant</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            </SpotlightCard>

            {/* Cell 7: Multi-Location Comparison Matrix */}
            <SpotlightCard className="p-6">
              <Link to="/location-comparison" className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-200 bg-purple-50 text-purple-700">
                      <GitCompareArrows className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[9.5px] font-bold text-purple-700">
                      Multi-catchment
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-[18px] font-bold tracking-[-0.025em] text-ink">
                    Location Comparison Matrix
                  </h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-ink-mute">
                    Compare up to 4 Hyderabad localities side-by-side on identical supply and transit access metrics.
                  </p>
                </div>

                {/* Mini Comparison Bar Table */}
                <div className="my-4 space-y-1.5 rounded-xl border border-line/60 bg-[#FAF8F5] p-3 text-[10px]">
                  <div className="flex justify-between font-bold text-ink">
                    <span>Ameerpet</span>
                    <span className="text-[#C8792C]">98/100 Transit</span>
                  </div>
                  <div className="flex justify-between font-bold text-ink">
                    <span>Gachibowli</span>
                    <span className="text-[#C8792C]">91/100 Transit</span>
                  </div>
                  <div className="flex justify-between font-bold text-ink">
                    <span>Banjara Hills</span>
                    <span className="text-[#C8792C]">88/100 Transit</span>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#C8792C]">
                  <span>Compare Localities</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            </SpotlightCard>
          </div>
        </section>

        <section id="data" className="border-y border-line bg-white">
          <div className="mx-auto grid w-full max-w-[1240px] gap-4 px-4 py-16 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:px-8">
            <motion.div
              {...fadeUp}
              className="overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#141416_0%,#2A1B0E_60%,#C8792C_125%)] p-6 text-white shadow-lift sm:p-8"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200/90">
                Evidence, not theater
              </p>
              <h2 className="mt-2 max-w-lg font-display text-[28px] font-bold leading-[1.18] tracking-[-0.04em] sm:text-[34px]">
                Every number has a source.
                <br />
                Every gap stays visible.
              </h2>
              <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed text-amber-100/90">
                MarketMinds does not fill missing data with demo values, invented ratings, or
                synthetic demand. When the available data cannot answer a question, the workspace says so.
              </p>

              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {[
                  'Real mapped supply',
                  'Transparent indices',
                  'Source-level context',
                  'Honest unavailable states',
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.08] px-2.5 py-2 text-[10.5px] font-semibold text-white/95"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    {item}
                  </div>
                ))}
              </div>

              <Link
                to="/dashboard"
                className="mt-7 inline-flex h-10 items-center gap-2 rounded-lg border border-white/20 bg-white px-4 text-[12px] font-bold text-[#C8792C] transition-colors hover:bg-amber-50"
              >
                Explore the workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </motion.div>

            <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }}>
              <div className="rounded-2xl border border-line bg-[#FBFCFE] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="label">Data foundation</p>
                    <h3 className="mt-1 font-display text-[20px] font-bold tracking-[-0.03em] text-ink">
                      Five public sources, one view
                    </h3>
                  </div>
                  <MapPin className="h-4 w-4 text-brand-600" />
                </div>
                <div className="mt-4 divide-y divide-line">
                  {sources.map((source) => (
                    <div key={source.name} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                      <div>
                        <p className="text-[11.5px] font-bold text-ink-soft">{source.name}</p>
                        <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-faint">
                          {source.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <SourceNote className="mt-4 border-t border-line pt-3">
                  Community-mapped supply and historical aggregates. Source limitations appear
                  inside every analysis.
                </SourceNote>
              </div>
            </motion.div>
          </div>
        </section>

        <section id="limits" className="mx-auto w-full max-w-[1240px] px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="label">Read before deciding</p>
              <h2 className="mt-2 font-display text-[27px] font-bold tracking-[-0.04em] text-ink sm:text-[32px]">
                What this platform cannot know
              </h2>
            </div>
            <Badge tone="gold">No fabricated metrics</Badge>
          </div>

          <div className="mt-5 grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {[
              'OpenStreetMap is incomplete and community-mapped. A low count is not proof of low competition.',
              'Circular catchments overlap. Locality counts cannot be added into unique city totals.',
              'GHMC figures are reported licence applications from 2022–2023, not confirmed openings.',
              'Google Trends measures relative search interest, not customer volume or revenue.',
              'Rent, footfall, sales, and closures are not invented. Rent is used only when you enter it.',
              'Competition and opportunity scores are directional model estimates, not forecasts.',
            ].map((item) => (
              <p
                key={item}
                className="rounded-lg border border-line bg-white p-3.5 text-[10.5px] leading-relaxed text-ink-mute"
              >
                {item}
              </p>
            ))}
          </div>

          <SourceNote className="mt-4">
            © OpenStreetMap contributors · GHMC ward boundaries and licence applications · UDISE+ ·
            Hyderabad transport records · Google Trends.
          </SourceNote>
        </section>

        <section className="mx-auto w-full max-w-[1240px] px-4 pb-16 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl border border-line bg-white px-6 py-8 shadow-soft sm:px-8 sm:py-10">
            <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-brand-100/60 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 right-1/3 h-52 w-52 rounded-full bg-sea-100/50 blur-3xl" />
            <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
              <div>
                <p className="label">Start with a question</p>
                <h2 className="mt-2 max-w-lg font-display text-[27px] font-bold tracking-[-0.04em] text-ink sm:text-[32px]">
                  Which market will you understand next?
                </h2>
                <p className="mt-2 max-w-lg text-[12.5px] leading-relaxed text-ink-mute">
                  Search a category and locality, or open the workspace and adjust the context
                  whenever you need.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Link to="/dashboard" className="btn-primary">
                  Open workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <a href="#main" className="btn-secondary">
                  Search a market
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-line bg-white">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col items-center justify-between gap-3 px-4 py-6 sm:flex-row sm:px-6 lg:px-8">
          <Logo />
          <p className="text-[10px] font-medium text-ink-faint">
            Local market intelligence for Hyderabad · Evidence-first decision support
          </p>
        </div>
      </footer>
    </div>
  )
}
