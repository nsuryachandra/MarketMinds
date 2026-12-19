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

// Exact 54 Hyderabad Localities matching the MarketMinds workspace dataset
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
  'Somajiguda',
  'Srinagar Colony',
  'Tarnaka',
  'Tolichowki',
  'Uppal',
]

// Concise verified quick-navigation context (no rent or footfall estimates)
const LOCALITY_PROFILES = {
  'Moti Nagar': {
    highlight: 'Compare local competitors, transit access, and opportunity score in this residential-commercial area.',
  },
  'Srinagar Colony': {
    highlight: 'Review business category distribution and nearby competition around Srinagar Colony.',
  },
  Ameerpet: {
    highlight: 'Central transit hub near Ameerpet station; inspect competitor density and category mix by radius.',
  },
  Gachibowli: {
    highlight: 'Western commercial corridor; compare competition and opportunity across 0.5 km, 1 km, and 2 km radii.',
  },
  Kukatpally: {
    highlight: 'High-density retail area; inspect mapped competitors and locality rankings side by side.',
  },
  'Banjara Hills': {
    highlight: 'Established central commercial corridor; compare category concentration and access scores.',
  },
  'Financial District': {
    highlight: 'Western office corridor; inspect mapped supply and data completeness before deciding.',
  },
}

// Product & Methodology FAQs — grounded strictly in verified MarketMinds behavior and data
const FAQS = [
  {
    id: 'comparing-localities',
    category: 'Locality Comparison',
    locality: 'Moti Nagar',
    relatedLocalities: ['Moti Nagar', 'Srinagar Colony', 'Ameerpet', 'Gachibowli'],
    question: 'How should I compare Hyderabad localities like Moti Nagar and Srinagar Colony?',
    answer: `Open **Location Comparison** (or shortlist 2 to 4 areas in **Market Explorer**) while keeping your business category and search radius constant.

- **Relative Opportunity vs. Competition**: Check whether a higher opportunity score is accompanied by heavy local competition in your chosen category.
- **Radius Check**: Switch between **0.5 km**, **1 km**, and **2 km** in the workspace header, because nearby localities have overlapping search radii and counts should not be added together.
- **Your Own Quotes**: Because MarketMinds does not invent local rents or customer spending, collect landlord rent quotes separately and compare them inside **Financial Feasibility**.`,
  },
  {
    id: 'understanding-competition',
    category: 'Competition Analysis',
    locality: 'All Localities',
    relatedLocalities: ['All 54 Localities'],
    question: 'How does MarketMinds measure competition and market concentration?',
    answer: `**Competitor Intelligence** counts businesses in your selected category from OpenStreetMap within **0.5 km**, **1 km**, or **2 km** of the selected locality centre (or around a specific business you searched).

- **Competition Score (0–100)**: Compares how many same-category businesses are mapped in the selected radius relative to the highest-density locality at that radius.
- **Market Concentration (HHI, 0–10,000)**: Measures whether mapped businesses across all 13 categories are spread evenly across many types (lower score) or dominated by a few categories (higher score).
- **Important Check**: OpenStreetMap is community-maintained and incomplete, so a low mapped count can indicate missing records rather than an empty market. Always verify key streets on the ground.`,
  },
  {
    id: 'business-density',
    category: 'Business Density',
    locality: 'Kukatpally',
    relatedLocalities: ['Kukatpally', 'Ameerpet', 'Banjara Hills'],
    question: 'How should I interpret business density and mapped outlet counts?',
    answer: `Business density is calculated as mapped outlets divided by the circular search area in square kilometres (**0.5 km**, **1 km**, or **2 km** radius).

- **Check Both Density and Unnamed Rows**: MarketMinds explicitly labels businesses whose name is missing in OpenStreetMap so gaps stay visible.
- **Use Density with Category Share**: A high total count across all categories indicates an active commercial cluster, whereas a high share in your exact category highlights direct competition.
- **Do Not Sum Across Localities**: Circular search radii around nearby localities overlap, so totals cannot be added across neighbourhoods to get unique city counts.`,
  },
  {
    id: 'opportunity-score',
    category: 'Scoring Model',
    locality: 'All Localities',
    relatedLocalities: ['All 54 Localities'],
    question: 'What does the Opportunity Score represent, and is it a forecast of success?',
    answer: `No — the **Opportunity Score (0–100)** is a relative comparison index across the 54 supported Hyderabad localities, not a prediction of revenue or business success.

- **What It Combines**: Relative mapped supply in your category, surrounding competition balance, transit and school accessibility, GHMC circle licence activity context, and data completeness.
- **How to Use It**: Use it as a starting shortlist to identify areas worth field-checking, then validate customer demand, visibility, and unit economics independently.`,
  },
  {
    id: 'business-risk-score',
    category: 'Risk Analysis',
    locality: 'All Localities',
    relatedLocalities: ['All 54 Localities'],
    question: 'How is estimated business risk calculated, and what factors affect it?',
    answer: `The **Business Risk Score (0–100)** combines available local market signals with optional operating cost inputs that you enter yourself.

- **Market Factors**: Local competition score, GHMC circle-level licence application activity (2022–2023), transit accessibility context, and mapped-data completeness.
- **Optional Operating Costs**: If you enter expected monthly revenue along with rent, staff, and other expenses, MarketMinds applies your cost-to-revenue pressure as an extra factor.
- **Crucial Distinction**: An estimated risk score is **not a probability of business failure**. If data completeness is lower, treat the score more cautiously.`,
  },
  {
    id: 'ghmc-licence-applications',
    category: 'Historical Trends',
    locality: 'All Localities',
    relatedLocalities: ['All 54 Localities'],
    question: 'How should I use GHMC trade licence application data and Google Trends?',
    answer: `**Market Trends** displays two historical series for context only — neither measures today's footfall or actual revenue.

- **GHMC Licence Applications (2022–2023)**: Across all recorded GHMC circles, total reported applications grew by **+31.7%** from 2022 to 2023. These are circle-level administrative filings, not confirmed store openings, and circles do not map one-to-one onto individual localities.
- **Google Trends**: Relative search interest (0–100 in Telangana) is available for five supported categories (**Restaurants**, **Grocery**, **Fashion**, **Pharmacy**, and **Fitness**).
- **No Long-Term Administrative Forecast**: Because historical GHMC records do not outperform a simple baseline in holdout testing, MarketMinds does not extrapolate future municipal filings.`,
  },
  {
    id: 'financial-feasibility-calc',
    category: 'Financial Feasibility',
    locality: 'All Localities',
    relatedLocalities: ['All 54 Localities'],
    question: 'How does the Financial Feasibility calculator work without prefilled market rents?',
    answer: `MarketMinds never guesses local rents, customer footfall, or ticket sizes because no verified commercial lease or sales dataset is included. Instead, **Financial Feasibility** models your own numbers transparently:

1. **Monthly Operating Costs**: Adds your entered monthly rent, staff wages, and other operating expenses.
2. **Monthly Profit & Margin**: Subtracts your total entered monthly operating expenses from your entered monthly revenue (entered directly or estimated from daily customers × average order value × working days). Net feasibility depends on including all relevant costs in your expense inputs.
3. **Break-Even & Payback**: Computes the monthly revenue needed to cover fixed operating costs and estimates payback months on your upfront investment across **Conservative (-15%)**, **Base**, and **Optimistic (+15%)** revenue scenarios.`,
  },
  {
    id: 'accessibility-signals',
    category: 'Accessibility',
    locality: 'Ameerpet',
    relatedLocalities: ['Ameerpet', 'Gachibowli', 'Banjara Hills', 'Kukatpally'],
    question: 'What does the Accessibility score measure across Hyderabad localities?',
    answer: `The **Access Index (0–100)** summarizes nearby public transport stops and educational context within your selected radius:

- **Transit Stops**: Counts mapped bus stops and Hyderabad Metro stations within **0.5 km**, **1 km**, or **2 km** of the selected locality centre.
- **School Context**: Incorporates ward-level UDISE+ 2024–25 school counts (mapped at ward level where exact school coordinates are unavailable).
- **What It Does Not Show**: Transit counts describe physical proximity to stops, not passenger volume, parking availability, or street-level walking ease.`,
  },
  {
    id: 'using-market-explorer',
    category: 'Using MarketMinds',
    locality: 'All Localities',
    relatedLocalities: ['All 54 Localities'],
    question: 'How do I use Market Explorer to find and compare localities?',
    answer: `**Market Explorer** lets you screen all **54** covered Hyderabad localities for any of the **13** supported business categories:

- **Map Modes**: Switch between **Opportunity** (higher is stronger) and **Competition** (lower is lighter). Map positions use approximate locality reference points, not exact neighbourhood boundary polygons.
- **Filters & Rankings**: Search by locality or zone name, sort rankings by opportunity, competition, mapped count, or density, and click any row to inspect its summary card.
- **Shortlist to Compare**: Select **2 to 4 localities** using the shortlist toggle and click **Compare shortlist** in the top header to open a side-by-side scorecard.`,
  },
  {
    id: 'data-sources-and-limitations',
    category: 'Data & Limitations',
    locality: 'All Localities',
    relatedLocalities: ['All 54 Localities'],
    question: 'What data sources does MarketMinds use, and what are the important limitations?',
    answer: `MarketMinds combines five public data foundations rather than inventing estimates. Keep these practical boundaries in mind when evaluating a location:

- **OpenStreetMap Business Places**: Mapped businesses come from an OpenStreetMap Hyderabad extract and are community-maintained rather than a complete official register. A low count is not proof of zero competition.
- **Overlapping Search Areas**: Locality centres and circular search radii are approximate; nearby search areas overlap, so locality counts cannot be added into city totals.
- **Missing Commercial Datasets**: Rental prices, store revenues, footfall counts, and business closures are unavailable and are never fabricated — enter your own quotes in **Financial Feasibility** and **Risk Analysis**.
- **Civic, Transit & Search Records**: GHMC records reflect 2022–2023 circle-level licence applications, UDISE+ 2024–25 schools are mapped at ward level, and Google Trends shows relative search interest for five categories.`,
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
  const { localities, setLocalityId } = useMarket()

  const [searchQuery, setSearchQuery] = usePageState('faqs:search', '')
  const [selectedLocality, setSelectedLocality] = usePageState('faqs:locality', 'All Localities')
  const [openFaqIds, setOpenFaqIds] = usePageState(
    'faqs:openIds',
    () => new Set(['comparing-localities', 'understanding-competition']),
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
    const matched = localities.find((item) => item.name.toLowerCase() === localityName.toLowerCase())
    setLocalityId(matched?.id ?? localityName.toLowerCase().replace(/\s+/g, '-'))
    navigate('/dashboard')
  }

  const localityOptions = useMemo(
    () =>
      localities.length
        ? localities.map((item) => item.name).sort((a, b) => a.localeCompare(b))
        : ALL_HYDERABAD_LOCALITIES,
    [localities],
  )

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
              Product guidance and data methodology across all {localityOptions.length} covered Hyderabad localities.
            </p>
          </div>

          <div className="mt-2 sm:mt-0 flex items-center gap-2">
            <span className="text-[11.5px] font-semibold text-ink-faint">
              {localityOptions.length} Localities Covered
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
              placeholder="Search by topic or locality (e.g. 'Competition', 'GHMC', 'Break-even')..."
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

          {/* Clean 54-Locality Dropdown Picker */}
          <div className="shrink-0">
            <select
              value={selectedLocality}
              onChange={(e) => setSelectedLocality(e.target.value)}
              aria-label="Filter by locality"
              className="h-10 rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-ink shadow-xs focus:border-[#C8792C] focus:outline-none focus:ring-2 focus:ring-amber-400/20 cursor-pointer"
            >
              <option value="All Localities">All {localityOptions.length} Hyderabad Localities</option>
              {localityOptions.map((loc) => (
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
