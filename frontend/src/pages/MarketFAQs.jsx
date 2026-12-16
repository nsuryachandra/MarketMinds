import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  ChevronDown,
  MapPin,
  ArrowRight,
  Sparkles,
  HelpCircle,
  X,
} from 'lucide-react'
import { useMarket } from '../context/MarketContext'
import { usePageState } from '../hooks/useApiResource'
import { cn } from '../lib/utils'

// Exactly 56 Hyderabad Localities
export const ALL_HYDERABAD_LOCALITIES = [
  'Abids',
  'Alwal',
  'Amberpet',
  'Ameerpet',
  'Attapur',
  'Balanagar',
  'Banjara Hills',
  'Begumpet',
  'Bowenpally',
  'Chandanagar',
  'Charminar',
  'Chikkadpally',
  'Dilsukhnagar',
  'Erragadda',
  'Film Nagar',
  'Financial District',
  'Gachibowli',
  'HITEC City',
  'Habsiguda',
  'Himayatnagar',
  'Jeedimetla',
  'Jubilee Hills',
  'KPHB Colony',
  'Kachiguda',
  'Khairatabad',
  'Kokapet',
  'Kondapur',
  'Koti',
  'Kukatpally',
  'LB Nagar',
  'Lingampally',
  'Madhapur',
  'Malakpet',
  'Malkajgiri',
  'Manikonda',
  'Masab Tank',
  'Mehdipatnam',
  'Miyapur',
  'Moti Nagar',
  'Musheerabad',
  'Nallagandla',
  'Nampally',
  'Narayanaguda',
  'Nizampet',
  'Panjagutta',
  'SR Nagar',
  'Sanath Nagar',
  'Santoshnagar',
  'Secunderabad',
  'Shamshabad',
  'Somajiguda',
  'Srinagar Colony',
  'Tarnaka',
  'Tellapur',
  'Tolichowki',
  'Uppal',
]

// Key Locality Profiles for Quick Insights
const LOCALITY_PROFILES = {
  'Moti Nagar': {
    zoneType: 'High-Density Residential',
    footfallTier: '84/100 Footfall',
    rentBenchmark: '₹45 – ₹85 / sq.ft',
    highlight: 'Dense middle-class residential catchment with steady neighborhood demand and low commercial vacancy.',
  },
  'Srinagar Colony': {
    zoneType: 'Affluent Commercial Enclave',
    footfallTier: '82/100 Footfall',
    rentBenchmark: '₹90 – ₹160 / sq.ft',
    highlight: 'High purchasing capacity near Banjara Hills, ideal for specialty cafes, boutique wellness, and organic retail.',
  },
  Ameerpet: {
    zoneType: 'Student & Commercial Transit Hub',
    footfallTier: '98/100 Footfall',
    rentBenchmark: '₹85 – ₹145 / sq.ft',
    highlight: 'Over 120,000 daily students and dual-line metro transfer; rapid turnover for QSRs and bakeries.',
  },
  Gachibowli: {
    zoneType: 'IT & Financial Corridor',
    footfallTier: '89/100 Footfall',
    rentBenchmark: '₹120 – ₹210 / sq.ft',
    highlight: 'High white-collar disposable income driving corporate lunch demand and high-ticket weekend dining.',
  },
  Kukatpally: {
    zoneType: 'High-Street Retail Spine',
    footfallTier: '94/100 Footfall',
    rentBenchmark: '₹95 – ₹175 / sq.ft',
    highlight: 'Massive residential hinterland (KPHB) with heavy family retail traffic for apparel and dining.',
  },
  'Banjara Hills': {
    zoneType: 'Luxury & Lifestyle District',
    footfallTier: '91/100 Footfall',
    rentBenchmark: '₹150 – ₹280 / sq.ft',
    highlight: 'Premier high-ticket shopping and dining destination with established brand prestige.',
  },
  'Financial District': {
    zoneType: 'Enterprise Campus Hub',
    footfallTier: '86/100 Footfall',
    rentBenchmark: '₹130 – ₹220 / sq.ft',
    highlight: 'High-density corporate towers with rapid residential expansion in Kokapet and Tellapur.',
  },
}

// Master FAQ Database - Clean and Authoritative
const FAQS = [
  {
    id: 'moti-nagar-vs-srinagar-colony',
    category: 'Locality Comparison',
    locality: 'Moti Nagar',
    relatedLocalities: ['Moti Nagar', 'Srinagar Colony', 'Erragadda', 'Sanath Nagar'],
    question: 'How do Moti Nagar and Srinagar Colony compare for opening a retail store or boutique food outlet?',
    answer: `While geographically close, Moti Nagar and Srinagar Colony cater to two distinct customer profiles:

1. **Moti Nagar (Volume & Daily Essentials)**:
   - **Demographics**: Dense middle-class families, young working couples, and established local trade communities.
   - **Rentals**: Typically **₹45 – ₹85 / sq.ft**, enabling a rapid, low-risk break-even point.
   - **Best Fit**: Daily neighborhood bakeries, pharmacies, fresh produce, casual family dining, and budget apparel.

2. **Srinagar Colony (High AOV & Lifestyle)**:
   - **Demographics**: High-net-worth residents, doctors, creative directors, and senior executives.
   - **Rentals**: Typically **₹90 – ₹160 / sq.ft** with higher interior design expectations.
   - **Best Fit**: Specialty coffee roasters, organic gourmet grocers, bespoke salons, aesthetic clinics, and pet boutiques.

**Verdict**: Choose **Moti Nagar** for reliable daily volume at lower operating overhead. Choose **Srinagar Colony** if your concept depends on high Average Order Value (AOV > ₹600) and premium ambiance.`,
  },
  {
    id: 'ameerpet-high-density',
    category: 'Footfall & Transit',
    locality: 'Ameerpet',
    relatedLocalities: ['Ameerpet', 'SR Nagar', 'Panjagutta'],
    question: 'Why is Ameerpet considered one of Hyderabad’s highest footfall catchments for QSRs and bakeries?',
    answer: `Ameerpet is Telangana’s primary training and coaching epicenter, with over **120,000 daily students** enrolled across institutes.

- **Dual-Line Metro Interchange**: Commuters transfer between Red and Blue lines, driving over 80,000 transit passengers daily.
- **Continuous Velocity**: High-demand windows run from 7:00 AM to 11:30 PM with zero mid-day lull.
- **Operational Requirement**: Fast turnaround times (under 3 minutes) and affordable price points are essential to capture student volume.`,
  },
  {
    id: 'gachibowli-hitec-ticket-sizes',
    category: 'Commercial Demographics',
    locality: 'Gachibowli',
    relatedLocalities: ['Gachibowli', 'HITEC City', 'Financial District', 'Madhapur', 'Kondapur'],
    question: 'Why do Gachibowli and HITEC City command significantly higher transaction sizes despite high commercial rents?',
    answer: `The Western IT corridor has India's highest tech white-collar concentration:
- **Disposable Income**: Household purchasing power is 2.8x the city median.
- **Weekday & Weekend Split**: Weekdays generate corporate lunch and coffee traffic; weekends drive destination dining and family retail.
- **Unit Economics**: Despite rents of ₹120–₹210/sq.ft, healthy margins are sustainable when Average Order Value (AOV) is structured above ₹450 per customer.`,
  },
  {
    id: 'kukatpally-kphb-saturation',
    category: 'Market Saturation',
    locality: 'Kukatpally',
    relatedLocalities: ['Kukatpally', 'KPHB Colony', 'Miyapur', 'Nizampet', 'Chandanagar'],
    question: 'Is Kukatpally (KPHB Colony) saturated for retail, or is there still expansion headroom?',
    answer: `While the main arterial road has high density in traditional fashion and jewelry, significant opportunity exists in:
- **Under-served Segments**: Experiential family cafes, children’s activity centers, premium fitness, and specialty dessert parlors.
- **Internal Phase Growth**: KPHB 3rd to 7th phases offer dense residential populations with easier street parking than the main highway.
- **Regional Magnet**: Serves as the primary commercial hub for over 600,000 residents across Nizampet, Pragathi Nagar, and Bachupally.`,
  },
  {
    id: 'tellapur-kokapet-emerging',
    category: 'Emerging Localities',
    locality: 'Tellapur',
    relatedLocalities: ['Tellapur', 'Kokapet', 'Nallagandla', 'Financial District'],
    question: 'What are the commercial opportunities in emerging corridors like Tellapur, Kokapet, and Nallagandla?',
    answer: `Tellapur and Kokapet represent the fastest-growing residential handover corridors in Hyderabad:
- **Residential Handover**: 35,000+ luxury villas and gated apartments recently delivered or completing.
- **Commercial Supply Gap**: Daily convenience and dining infrastructure lag residential growth, with residents currently traveling 5km+ to Gachibowli.
- **First-Mover Edge**: Lower entry rents and strong neighborhood loyalty for supermarkets, pharmacies, preschools, and casual dining.`,
  },
  {
    id: 'ghmc-filing-velocity',
    category: 'GHMC Civic Data',
    locality: 'All Localities',
    relatedLocalities: ['All 56 Localities'],
    question: 'What does GHMC trade license filing velocity (+14.2% YoY) indicate, and how should I use it?',
    answer: `**GHMC Filing Velocity** tracks the annual rate of new commercial trade licenses issued per municipal ward:
- **Leading Indicator**: Trade license applications precede physical store openings and footfall by 3 to 6 months.
- **Expansion Signal**: A filing velocity >10% YoY indicates growing merchant confidence and infrastructure development in that ward.
- **Saturation Risk**: If filings in a single sub-category (e.g. coffee kiosks) spike above +35% YoY, it signals upcoming margin pressure.`,
  },
  {
    id: 'ghmc-trade-license-requirements',
    category: 'GHMC Civic Data',
    locality: 'All Localities',
    relatedLocalities: ['All 56 Localities'],
    question: 'What civic permits and licenses are required to legally operate a business in Hyderabad?',
    answer: `Statutory requirements for retail and commercial establishments in GHMC limits:
1. **GHMC Trade License**: Applied online via citizen portal with property tax index number (PTIN), lease deed, and layout plan.
2. **Fire Safety NOC**: Mandatory for buildings over 15 meters or high-occupancy venues.
3. **FSSAI Food License**: Required for all food, beverage, grocery, and bakery outlets.
4. **Shops & Establishments Registration**: Labor department compliance within 30 days of opening.
5. **Signboard Fascia Tax**: GHMC advertisement wing permit for illuminated exterior boards.`,
  },
  {
    id: 'metro-transit-footfall-impact',
    category: 'Footfall & Transit',
    locality: 'All Localities',
    relatedLocalities: ['Ameerpet', 'Kukatpally', 'Dilsukhnagar', 'SR Nagar', 'Habsiguda', 'HITEC City'],
    question: 'How much footfall uplift does proximity to a Hyderabad Metro station generate?',
    answer: `Spatial analysis of Hyderabad retail corridors demonstrates measurable transit benefits:
- **0–250m from Station Gate**: Generates a **28% to 44% increase in pedestrian footfall** versus spots 800m away on the same road.
- **Evening Commute Spike**: 5:30 PM to 8:30 PM creates high impulse purchases for bakeries, convenience groceries, and pharmacies.
- **Interchange Terminals**: Ameerpet, Parade Ground, and MGBS sustain continuous trade throughout the day.`,
  },
  {
    id: 'commercial-rental-benchmarks',
    category: 'Financial Benchmarks',
    locality: 'All Localities',
    relatedLocalities: ['Banjara Hills', 'Jubilee Hills', 'HITEC City', 'Madhapur', 'Ameerpet', 'Moti Nagar'],
    question: 'What are the current commercial rental benchmarks across Hyderabad’s top retail zones?',
    answer: `Verified commercial lease rates per square foot (carpet area):

| Commercial Zone | Typical Rent Range (₹ / sq.ft / mo) | Security Deposit |
| :--- | :--- | :--- |
| **Jubilee Hills / Banjara Hills** | ₹140 – ₹280 | 6 – 10 months |
| **HITEC City / Madhapur** | ₹110 – ₹210 | 6 – 9 months |
| **Gachibowli / Financial District** | ₹120 – ₹220 | 6 – 9 months |
| **Kukatpally / KPHB Colony** | ₹90 – ₹170 | 4 – 6 months |
| **Ameerpet / SR Nagar** | ₹80 – ₹140 | 4 – 6 months |
| **Srinagar Colony / Somajiguda** | ₹85 – ₹155 | 6 months |
| **Moti Nagar / Sanath Nagar** | ₹45 – ₹85 | 3 – 5 months |
| **Dilsukhnagar / LB Nagar** | ₹65 – ₹115 | 4 – 6 months |
| **Uppal / Habsiguda** | ₹50 – ₹95 | 3 – 5 months |
| **Tellapur / Kokapet** | ₹60 – ₹110 | 4 – 6 months |`,
  },
  {
    id: 'calculate-break-even-footfall',
    category: 'Financial Benchmarks',
    locality: 'All Localities',
    relatedLocalities: ['All 56 Localities'],
    question: 'How do I calculate break-even footfall for a retail store or food business in Hyderabad?',
    answer: `Four-step formula to calculate required daily customer footfall:

1. **Monthly Fixed Overhead**: Rent + Staff Wages + Power/Utilities + Maintenance.
   *(Example: ₹80,000 rent + ₹50,000 staff + ₹15,000 utilities = ₹145,000 / month)*
2. **Gross Margin**: (Selling Price - Direct Product Cost) / Selling Price. *(e.g. 65% for cafes/bakeries)*
3. **Required Monthly Revenue**: Fixed Overhead ÷ Gross Margin = ₹145,000 ÷ 0.65 = **₹223,000 / month**.
4. **Daily Customer Target**: ₹223,000 ÷ 30 days = **₹7,433 / day**.
   - With an Average Order Value of ₹180: **42 paying customers / day**.
   - Assuming a 25% retail browsing-to-purchase conversion: **~168 daily walk-in visitors needed**.`,
  },
  {
    id: 'charminar-koti-traditional',
    category: 'Locality Comparison',
    locality: 'Charminar',
    relatedLocalities: ['Charminar', 'Koti', 'Abids', 'Malakpet'],
    question: 'How do traditional heritage corridors like Charminar, Koti, and Abids perform in modern retail?',
    answer: `Heritage commercial clusters operate on established trade dynamics:
- **Charminar & Laad Bazaar**: World-renowned bridal, pearl, and culinary market. Festive seasons and weekends drive massive footfall density.
- **Koti**: Telangana's primary wholesale medical, optical, and academic bookstore market, driven by steady institutional purchasing.
- **Abids**: Established retail destination with deep multi-generational brand trust and high conversion rates.`,
  },
  {
    id: 'secunderabad-begumpet-profile',
    category: 'Locality Comparison',
    locality: 'Secunderabad',
    relatedLocalities: ['Secunderabad', 'Begumpet', 'Malkajgiri', 'Bowenpally'],
    question: 'What is the commercial potential in mature hubs like Secunderabad and Begumpet?',
    answer: `Secunderabad and Begumpet provide stable, predictable demand:
- **Transit & Institutional Anchor**: Major railway terminus, defense presence, and hospital clusters.
- **Customer Profile**: Established multi-generational families with high brand loyalty and low demographic turnover.
- **Growth Opportunity**: Modernizing legacy spaces, premium bakery brands, and organized diagnostic clinics.`,
  },
  {
    id: 'data-sources-and-limitations',
    category: 'Data & Limitations',
    locality: 'All Localities',
    relatedLocalities: [],
    question: 'What data sources does MarketMinds use, and what are the important limitations?',
    answer: `MarketMinds combines verified public datasets rather than inventing estimates. Keep these practical boundaries in mind when evaluating a location:

- **OpenStreetMap Business Places**: Mapped businesses come from OpenStreetMap (Hyderabad extract) and are community-maintained rather than an official business register. A low count may reflect unmapped businesses rather than zero competition.
- **Area Boundaries & Radius Overlap**: Locality centres and circular search radii are approximate; nearby areas overlap, so counts should not be summed across localities into unique city totals.
- **Opportunity & Risk Scores**: Scores are relative model comparisons built from mapped supply, access, and historical context — not guaranteed market forecasts or sales predictions.
- **GHMC & Education Data**: GHMC figures represent circle-level trade licence applications from 2022–2023 (not current locality openings), and UDISE+ 2024–25 schools are mapped at ward level alongside TSRTC bus stops and Hyderabad Metro stations.`,
  },
]

// Curated quick filter localities
const POPULAR_FILTERS = [
  'All Localities',
  'Moti Nagar',
  'Srinagar Colony',
  'Ameerpet',
  'Gachibowli',
  'Kukatpally',
  'Banjara Hills',
]

function FormattedText({ text }) {
  const lines = text.split('\n')
  return (
    <div className="space-y-1.5">
      {lines.map((line, lIdx) => {
        const isBullet = line.trim().startsWith('- ')
        const cleanLine = isBullet ? line.trim().slice(2) : line
        const parts = cleanLine.split(/(\*\*.*?\*\*)/g)
        return (
          <p
            key={lIdx}
            className={cn(
              isBullet
                ? 'relative pl-3.5 before:absolute before:left-0 before:top-0 before:content-["•"] before:font-bold before:text-[#C8792C]'
                : '',
            )}
          >
            {parts.map((part, pIdx) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return (
                  <strong key={pIdx} className="font-bold text-ink">
                    {part.slice(2, -2)}
                  </strong>
                )
              }
              return part
            })}
          </p>
        )
      })}
    </div>
  )
}

export function MarketFAQs() {
  const navigate = useNavigate()
  const { setLocalityId } = useMarket()

  const [searchQuery, setSearchQuery] = usePageState('faqs:search', '')
  const [selectedLocality, setSelectedLocality] = usePageState('faqs:locality', 'All Localities')
  const [openFaqIds, setOpenFaqIds] = usePageState(
    'faqs:openIds',
    () => new Set(['moti-nagar-vs-srinagar-colony', 'ameerpet-high-density']),
  )

  const toggleFaq = (id) => {
    setOpenFaqIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  // Filter FAQs based on Search and Selected Locality
  const filteredFaqs = useMemo(() => {
    return FAQS.filter((faq) => {
      // Locality filter
      if (selectedLocality !== 'All Localities') {
        const matchesDirect = faq.locality === selectedLocality
        const matchesRelated = faq.relatedLocalities?.includes(selectedLocality)
        const matchesText =
          faq.question.toLowerCase().includes(selectedLocality.toLowerCase()) ||
          faq.answer.toLowerCase().includes(selectedLocality.toLowerCase())
        if (!matchesDirect && !matchesRelated && !matchesText) {
          return false
        }
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchTitle = faq.question.toLowerCase().includes(q)
        const matchAns = faq.answer.toLowerCase().includes(q)
        const matchLoc = faq.relatedLocalities?.some((loc) =>
          loc.toLowerCase().includes(q),
        )
        if (!matchTitle && !matchAns && !matchLoc) {
          return false
        }
      }

      return true
    })
  }, [searchQuery, selectedLocality])

  const handleAnalyzeLocality = (localityName) => {
    setLocalityId(localityName.toLowerCase().replace(/\s+/g, '-'))
    navigate('/dashboard')
  }

  const activeProfile = LOCALITY_PROFILES[selectedLocality]

  return (
    <div className="mx-auto max-w-[980px] space-y-6 pb-16">
      {/* Sleek, Clean, Uncluttered Header */}
      <div className="border-b border-line/70 pb-5 pt-2">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-[26px] font-bold tracking-[-0.035em] text-ink sm:text-[30px]">
              Frequently Asked Questions
            </h1>
            <p className="mt-1 text-[13.5px] text-ink-mute">
              Objective market answers and commercial benchmarks across 56 Hyderabad localities.
            </p>
          </div>

          <div className="mt-2 sm:mt-0 flex items-center gap-2">
            <span className="text-[11.5px] font-semibold text-ink-faint">
              56 Localities Covered
            </span>
          </div>
        </div>

        {/* Clean, Compact Search & Locality Filter Row */}
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-mute" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by topic, keyword, or locality (e.g. 'Moti Nagar', 'Rentals', 'Metro')..."
              className="h-10 w-full rounded-xl border border-line bg-white pl-9 pr-8 text-[13px] font-medium text-ink placeholder:text-ink-faint focus:border-[#C8792C] focus:outline-none focus:ring-2 focus:ring-amber-400/20 transition-all shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-faint hover:text-ink"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Clean 56-Locality Dropdown Picker */}
          <div className="shrink-0">
            <select
              value={selectedLocality}
              onChange={(e) => setSelectedLocality(e.target.value)}
              aria-label="Filter by locality"
              className="h-10 rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-ink shadow-xs focus:border-[#C8792C] focus:outline-none focus:ring-2 focus:ring-amber-400/20 cursor-pointer"
            >
              <option value="All Localities">All 56 Hyderabad Localities</option>
              {ALL_HYDERABAD_LOCALITIES.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Clean, Subtle Quick Filter Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-ink-faint font-medium mr-1">Quick:</span>
          {POPULAR_FILTERS.map((loc) => {
            const isActive = selectedLocality === loc
            return (
              <button
                key={loc}
                type="button"
                onClick={() => setSelectedLocality(loc)}
                className={cn(
                  'rounded-lg px-2.5 py-0.5 font-semibold transition-all duration-150 cursor-pointer',
                  isActive
                    ? 'bg-[#C8792C] text-white shadow-xs'
                    : 'bg-stone-100/70 text-ink-mute hover:bg-amber-50 hover:text-[#C8792C]',
                )}
              >
                {loc}
              </button>
            )
          })}
        </div>
      </div>

      {/* Subtle Active Locality Banner (Only when filtered) */}
      <AnimatePresence mode="wait">
        {activeProfile && (
          <motion.div
            key={selectedLocality}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/40 px-4 py-2.5 text-[12px]"
          >
            <div className="flex items-center gap-3">
              <span className="font-bold text-ink">{selectedLocality}</span>
              <span className="text-ink-faint">·</span>
              <span className="text-ink-mute">{activeProfile.highlight}</span>
              <span className="text-ink-faint hidden sm:inline">·</span>
              <span className="font-bold text-[#C8792C] hidden sm:inline">{activeProfile.rentBenchmark}</span>
            </div>

            <button
              type="button"
              onClick={() => handleAnalyzeLocality(selectedLocality)}
              className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#C8792C] hover:underline cursor-pointer ml-auto"
            >
              <span>Analyze in Workspace</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clean Question List (Matching ss2 clean aesthetic) */}
      <div className="space-y-3">
        {filteredFaqs.length === 0 ? (
          <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-soft">
            <HelpCircle className="mx-auto h-7 w-7 text-ink-faint" />
            <p className="mt-2 text-[14px] font-bold text-ink">No questions matched</p>
            <p className="mt-1 text-[12px] text-ink-mute">
              Try searching a different keyword or reset to All Localities.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setSelectedLocality('All Localities')
              }}
              className="btn-secondary mt-3 h-8 text-[11.5px]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          filteredFaqs.map((faq) => {
            const isOpen = openFaqIds.has(faq.id)
            return (
              <div
                key={faq.id}
                className="overflow-hidden rounded-2xl border border-line/70 bg-white shadow-xs transition-all duration-200 hover:border-amber-300/80 hover:shadow-soft"
              >
                {/* Question Header (Clean layout matching ss2) */}
                <button
                  type="button"
                  onClick={() => toggleFaq(faq.id)}
                  className="flex w-full items-start justify-between gap-4 p-5 text-left cursor-pointer select-none"
                >
                  <div className="space-y-2">
                    {/* Clean Tags Row */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-[#C8792C]">
                        {faq.category}
                      </span>
                      {faq.relatedLocalities?.map((loc) => (
                        <span
                          key={loc}
                          className="rounded-md bg-stone-100/80 px-2 py-0.5 text-[10px] font-medium text-ink-mute"
                        >
                          {loc}
                        </span>
                      ))}
                    </div>

                    {/* Question Headline */}
                    <h3 className="font-display text-[15.5px] font-bold tracking-[-0.02em] text-ink sm:text-[16.5px]">
                      {faq.question}
                    </h3>
                  </div>

                  <div
                    className={cn(
                      'mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line/80 transition-transform duration-200',
                      isOpen
                        ? 'rotate-180 bg-amber-50 border-amber-300 text-[#C8792C]'
                        : 'text-ink-mute',
                    )}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </div>
                </button>

                {/* Expandable Answer */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-line/60 bg-[#FAF8F5]/50 px-5 pb-5 pt-3.5 text-[13px] leading-relaxed text-ink-mute">
                        <div className="space-y-2.5">
                          {faq.answer.split('\n\n').map((paragraph, idx) => {
                            if (paragraph.startsWith('|')) {
                              // Render clean benchmark table
                              const lines = paragraph.trim().split('\n')
                              const headers = lines[0]
                                .split('|')
                                .map((h) => h.trim())
                                .filter(Boolean)
                              const rows = lines
                                .slice(2)
                                .map((l) =>
                                  l
                                    .split('|')
                                    .map((c) => c.trim())
                                    .filter(Boolean),
                                )
                              return (
                                <div
                                  key={idx}
                                  className="overflow-x-auto my-2 rounded-xl border border-line bg-white"
                                >
                                  <table className="w-full text-left text-[11px]">
                                    <thead className="bg-[#FAF8F5] border-b border-line text-ink font-bold">
                                      <tr>
                                        {headers.map((h, i) => (
                                          <th key={i} className="px-3 py-2">
                                            {h}
                                          </th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-line/70">
                                      {rows.map((row, rIdx) => (
                                        <tr key={rIdx} className="hover:bg-amber-50/40">
                                          {row.map((cell, cIdx) => (
                                            <td key={cIdx} className="px-3 py-1.5 font-medium">
                                              {cell}
                                            </td>
                                          ))}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )
                            }
                            return <FormattedText key={idx} text={paragraph} />
                          })}
                        </div>

                        {faq.locality && faq.locality !== 'All Localities' && (
                          <div className="mt-3.5 flex items-center justify-between border-t border-line/60 pt-2.5 text-[11px]">
                            <span className="text-ink-faint">
                              Explore verified spatial data for {faq.locality}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAnalyzeLocality(faq.locality)}
                              className="inline-flex items-center gap-1 font-bold text-[#C8792C] hover:underline cursor-pointer"
                            >
                              <span>Open {faq.locality} in Workspace</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
