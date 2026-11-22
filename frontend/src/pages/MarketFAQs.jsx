import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  ChevronDown,
  HelpCircle,
  MapPin,
  TrendingUp,
  ShieldCheck,
  Building2,
  Train,
  Calculator,
  ArrowRight,
  ExternalLink,
  Sparkles,
  Layers,
  Store,
  CheckCircle2,
} from 'lucide-react'
import { useMarket } from '../context/MarketContext'
import { Badge } from '../components/ui/Badge'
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

// Locality Profiles for Quick Insights
const LOCALITY_PROFILES = {
  'Moti Nagar': {
    zone: 'High-Density Residential & Transit Sub-hub',
    zoneType: 'Residential Commercial Spine',
    footfallTier: 'High Footfall (84/100)',
    rentBenchmark: '₹45 – ₹85 / sq.ft',
    metroAccess: 'Bharat Nagar / Erragadda Metro (800m)',
    topCategories: 'Pharmacies, Neighborhood Bakeries, Daily Grocery, Apparel',
    saturationRisk: 'Low – Medium',
    highlight: 'Dense middle-class residential catchment with strong recurring neighborhood demand and low commercial vacancy.',
  },
  'Srinagar Colony': {
    zone: 'Affluent Residential & Commercial Enclave',
    zoneType: 'High-Income Commercial Mixed',
    footfallTier: 'Medium – High Footfall (82/100)',
    rentBenchmark: '₹90 – ₹160 / sq.ft',
    metroAccess: 'Yusufguda / Panjagutta Metro (900m)',
    topCategories: 'Specialty Cafes, Organic Retail, Salons, Wellness Clinics',
    saturationRisk: 'Moderate',
    highlight: 'Premium spending capacity, adjacent to Banjara Hills and Jubilee Hills, ideal for high-ticket boutique brands.',
  },
  Ameerpet: {
    zone: 'Mega Commercial & Student Coaching Corridor',
    zoneType: 'High Footfall Transit Hub',
    footfallTier: 'Very High Footfall (98/100)',
    rentBenchmark: '₹85 – ₹145 / sq.ft',
    metroAccess: 'Ameerpet Metro Interchange (Red & Blue Lines)',
    topCategories: 'Quick-Service Cafes, Bakeries, Tech Retail, Stationery',
    saturationRisk: 'High in Cafes / Budget QSR',
    highlight: 'Over 120,000 daily floating students and IT trainees; highest pedestrian density in Central Hyderabad.',
  },
  Gachibowli: {
    zone: 'Primary IT & Financial Corridor',
    zoneType: 'Corporate & Upscale Residential',
    footfallTier: 'High (89/100)',
    rentBenchmark: '₹120 – ₹210 / sq.ft',
    metroAccess: 'Raidurg Metro / Upcoming Airport Express',
    topCategories: 'Fine Dining, Specialty Fitness, Breweries, Supermarkets',
    saturationRisk: 'Moderate to High',
    highlight: 'Premium corporate workforce disposable income; peak revenues during weekday evenings and weekend leisure dining.',
  },
  Kukatpally: {
    zone: 'Major Commercial & Retail Arterial Spine',
    zoneType: 'High-Street Retail Corridor',
    footfallTier: 'Very High Footfall (94/100)',
    rentBenchmark: '₹95 – ₹175 / sq.ft',
    metroAccess: 'Kukatpally & KPHB Colony Metro Stations',
    topCategories: 'Apparel, Electronics, Family Dining, Sweet Houses',
    saturationRisk: 'High in Traditional Retail',
    highlight: 'Massive residential hinterland connecting Miyapur, Nizampet, and Pragathi Nagar.',
  },
  'Banjara Hills': {
    zone: 'Ultra-Luxury Retail & Lifestyle District',
    zoneType: 'Prime Commercial & Luxury F&B',
    footfallTier: 'High Targeted Footfall (91/100)',
    rentBenchmark: '₹150 – ₹280 / sq.ft',
    metroAccess: 'Panjagutta / Irrum Manzil Metro (1.2km)',
    topCategories: 'Luxury Boutiques, Fine Dining, Cosmetic Clinics, Jewelers',
    saturationRisk: 'High in Gourmet Dining',
    highlight: 'Hyderabad’s premier high-ticket shopping and dining destination with established brand prestige.',
  },
  'Financial District': {
    zone: 'Corporate Headquarters & High-Rise Living',
    zoneType: 'Tier-1 Enterprise Campus Hub',
    footfallTier: 'High Corporate Footfall (86/100)',
    rentBenchmark: '₹130 – ₹220 / sq.ft',
    metroAccess: 'Dedicated ORR Transit Spine',
    topCategories: 'Executive Cafes, Corporate Catering, Convenience Retail',
    saturationRisk: 'Low in Daily Convenience',
    highlight: 'Rapidly expanding commercial office towers with underserved micro-markets in daily essentials.',
  },
}

// Master FAQ Database with real questions asked by founders & investors
const FAQS = [
  {
    id: 'moti-nagar-vs-srinagar-colony',
    category: '56 Locality Catchments',
    locality: 'Moti Nagar',
    relatedLocalities: ['Moti Nagar', 'Srinagar Colony', 'Erragadda', 'Sanath Nagar'],
    question: 'How do Moti Nagar and Srinagar Colony compare for opening a retail store or boutique food outlet?',
    answer: `While geographically separated by only a few kilometers, Moti Nagar and Srinagar Colony represent two distinct commercial demographic profiles:

1. **Moti Nagar Profile**:
   - **Target Demographics**: Dense middle-to-upper-middle-class residential families, young working professionals, and established local trade communities.
   - **Footfall & Dynamics**: Very high recurring neighborhood footfall with constant street activity along the main road connecting Erragadda and Borabanda.
   - **Rental Economics**: Commercial rentals typically range between **₹45 – ₹85 per sq.ft**, allowing significantly lower operational break-even thresholds.
   - **Ideal Businesses**: Neighborhood pharmacies, artisanal bakeries, daily fresh grocery, budget-to-mid apparel, and family dining.

2. **Srinagar Colony Profile**:
   - **Target Demographics**: High-net-worth individuals (HNWIs), affluent residential enclaves, doctors, media executives, and tech leadership.
   - **Footfall & Dynamics**: Controlled, high-ticket destination footfall. Customers value ambiance, brand exclusivity, parking, and hygiene.
   - **Rental Economics**: Commercial leases range between **₹90 – ₹160 per sq.ft**, commanding higher capital expenditure (CapEx).
   - **Ideal Businesses**: Specialty single-origin coffee roasteries, organic and health food markets, bespoke salon/spas, premium pet clinics, and niche lifestyle boutiques.

**Verdict**: Choose **Moti Nagar** for volume-driven, recurring daily essentials with rapid break-even. Choose **Srinagar Colony** if your business model relies on high Average Order Value (AOV > ₹600) and premium brand perception.`,
  },
  {
    id: 'ameerpet-high-density',
    category: '56 Locality Catchments',
    locality: 'Ameerpet',
    relatedLocalities: ['Ameerpet', 'SR Nagar', 'Panjagutta'],
    question: 'Why is Ameerpet considered one of Hyderabad’s highest footfall catchments for QSRs and bakeries?',
    answer: `Ameerpet functions as the nerve center of educational coaching and software training in Telangana, housing over **120,000+ enrolled students and daily trainees** across 500+ private institutes.

Key market advantages include:
- **Transit Super-Hub**: Ameerpet Metro Interchange directly bridges the Red Line (Miyapur – LB Nagar) and Blue Line (Nagole – Raidurg), creating unprecedented commuter transfer volume of 80,000+ passengers daily.
- **Consumption Velocity**: High turnover demand for fast food, tea/coffee counters, bakeries, quick breakfast spots, and computer peripheral retail.
- **Operating Hours**: Active trading window spans from 7:00 AM to 11:30 PM without mid-day lull.
- **Consideration**: Extremely high competition in quick-service food means margin discipline and rapid counter turnaround time are mandatory.`,
  },
  {
    id: 'gachibowli-hitec-ticket-sizes',
    category: '56 Locality Catchments',
    locality: 'Gachibowli',
    relatedLocalities: ['Gachibowli', 'HITEC City', 'Financial District', 'Madhapur', 'Kondapur'],
    question: 'Why do Gachibowli and HITEC City command significantly higher transaction sizes despite high commercial rents?',
    answer: `The Western IT corridor (Gachibowli, HITEC City, Madhapur, Financial District) is characterized by India's highest IT white-collar density:
- **Disposable Income**: Average household income in Gachibowli and Kondapur exceeds 2.8x the Hyderabad metropolitan median.
- **Weekday vs Weekend Balance**: Weekdays drive heavy corporate lunches, group team catering, and evening coffee meets; weekends drive high-margin family and group leisure spending.
- **Price Elasticity**: Consumers demonstrate high willingness to pay premium prices for hygiene, organic sourcing, fast WiFi, aesthetic interiors, and convenient delivery.
- **Rental Feasibility**: Even at ₹120–₹210/sq.ft, healthy unit economics are achievable if gross margins exceed 65% and Average Order Value (AOV) is structured above ₹450 per customer.`,
  },
  {
    id: 'kukatpally-kphb-saturation',
    category: '56 Locality Catchments',
    locality: 'Kukatpally',
    relatedLocalities: ['Kukatpally', 'KPHB Colony', 'Miyapur', 'Nizampet', 'Chandanagar'],
    question: 'Is Kukatpally (KPHB Colony) saturated for retail, or is there still expansion headroom?',
    answer: `While Kukatpally Main Road and KPHB Phase 1 have high brand saturation in traditional apparel and jewelry, substantial headroom remains in specific segments:
- **Under-served Niches**: Healthy fast-casual dining, specialty children’s activities/learning hubs, premium fitness centers, and late-night dessert parlors.
- **Shift to Internal Phases**: Modern retail growth has moved deeper into KPHB 3rd to 7th phases and Malaysian Township roads, where residential density is high and street parking is more manageable.
- **Catchment Multiplier**: Kukatpally acts as the primary weekend commercial magnet for surrounding areas like Nizampet, Bachupally, and Pragathi Nagar, serving a total catchment population exceeding 600,000 residents.`,
  },
  {
    id: 'tellapur-kokapet-emerging',
    category: '56 Locality Catchments',
    locality: 'Tellapur',
    relatedLocalities: ['Tellapur', 'Kokapet', 'Nallagandla', 'Financial District'],
    question: 'What are the commercial opportunities in emerging corridors like Tellapur, Kokapet, and Nallagandla?',
    answer: `Tellapur, Kokapet, and Nallagandla represent the fastest-growing residential handover corridors in Hyderabad:
- **Residential Influx**: Over 35,000+ premium gated community villas and luxury high-rise apartments have been delivered or are nearing completion.
- **Commercial Supply Deficit**: High street retail and daily convenience infrastructure lag behind residential occupancy. Residents currently travel 4–7 km to Gachibowli or Kondapur for specialty dining and retail.
- **Early-Mover Advantage**: Commercial rents are still reasonable compared to HITEC City, while early entrants secure dominant neighborhood loyalty for grocery supermarkets, preschools, diagnostic clinics, pharmacies, and family cafes.`,
  },
  {
    id: 'ghmc-filing-velocity',
    category: 'GHMC Trade Licensing',
    locality: 'All Localities',
    relatedLocalities: ['All 56 Localities'],
    question: 'What does GHMC trade license filing velocity (+14.2% YoY) indicate, and how should I use it?',
    answer: `**GHMC (Greater Hyderabad Municipal Corporation) Filing Velocity** measures the year-over-year rate of new commercial trade license applications filed in each ward.

Why it matters for decision makers:
1. **Leading Economic Indicator**: Business filings precede visible customer footfall by 3 to 6 months (as spaces are leased and interior work begins).
2. **Expansion Clusters**: A positive filing velocity (>10% YoY) signals a rapidly activating market where consumer spending is growing and landlord capital is flowing.
3. **Over-crowding Warning**: If filing velocity in a single micro-category (e.g. coffee kiosks) surges beyond +35% in a single ward, it warns of upcoming supply saturation and aggressive price competition.`,
  },
  {
    id: 'ghmc-trade-license-requirements',
    category: 'GHMC Trade Licensing',
    locality: 'All Localities',
    relatedLocalities: ['All 56 Localities'],
    question: 'What civic permits and licenses are required to legally operate a business in Hyderabad?',
    answer: `To establish a compliant commercial or retail establishment across GHMC jurisdictions, the standard statutory requirements include:
1. **GHMC Trade License**: Mandatory under the GHMC Act, 1955. Applied online via the official GHMC citizen portal with property tax index number (PTIN), lease agreement, and layout drawing.
2. **Fire Safety NOC**: Required for commercial buildings exceeding 15 meters in height or restaurants/gatherings exceeding specified occupancy thresholds.
3. **FSSAI Food License / Registration**: Mandatory for all F&B, cloud kitchens, grocery stores, and bakeries under the Food Safety and Standards Authority of India.
4. **Labor Department Registration**: Shops and Establishments Act registration within 30 days of commercial opening.
5. **Signboard Permission**: GHMC advertisement wing permit for storefront neon or LED fascia signage.
6. **Pollution Control Consent (TSPCB)**: For dry cleaners, automotive workshops, industrial laundries, or manufacturing units.`,
  },
  {
    id: 'metro-transit-footfall-impact',
    category: 'Metro Transit & Footfall',
    locality: 'All Localities',
    relatedLocalities: ['Ameerpet', 'Kukatpally', 'Dilsukhnagar', 'SR Nagar', 'Habsiguda', 'HITEC City'],
    question: 'How much footfall uplift does proximity to a Hyderabad Metro station generate?',
    answer: `Independent spatial analysis of Hyderabad retail strips indicates substantial measurable advantages for businesses situated within pedestrian walking distance of metro stations:
- **0 to 250m from Metro Gate**: Experiences a **28% to 44% increase in pedestrian footfall** compared to locations 800m away on the same commercial road.
- **Impulse Purchase Multiplier**: Commuters exiting stations between 5:30 PM and 8:30 PM drive strong impulse purchases for bakeries, juices, pharmacies, supermarkets, and mobile accessories.
- **Interchange Stations (Ameerpet, Parade Ground, MGBS)**: Create exponential transfer footfall that supports continuous day-long trade, reducing dependency on weather or seasonal dips.`,
  },
  {
    id: 'catchment-radius-explanation',
    category: 'Metro Transit & Footfall',
    locality: 'All Localities',
    relatedLocalities: ['All 56 Localities'],
    question: 'What is the practical difference between a 500m, 1,000m, and 2,000m catchment radius in MarketMinds?',
    answer: `MarketMinds divides spatial intelligence into 3 distinct operational catchment tiers:

1. **500m Catchment (Immediate Walk-in)**:
   - Represents a **5 to 7 minute comfortable walk**.
   - Primary trade zone for impulse purchases, daily bakeries, chai points, local convenience groceries, and urgent pharmacy requirements.
   - Consumers in this radius visit 3 to 6 times per week.

2. **1,000m Catchment (Neighborhood Core)**:
   - Represents a **10 to 12 minute walk or 3-minute two-wheeler trip**.
   - Core decision boundary for dining restaurants, gyms, diagnostic clinics, boutique salons, and banks.
   - Typically captures 60–70% of a neighborhood retail store's recurring revenue.

3. **2,000m Catchment (Extended Destination / Drive)**:
   - Represents a **5 to 10 minute vehicle commute**.
   - Vital for destination retail, luxury apparel, specialty hospitals, automobile dealerships, and mega supermarkets.`,
  },
  {
    id: 'commercial-rental-benchmarks',
    category: 'Financial & Commercial Leases',
    locality: 'All Localities',
    relatedLocalities: ['Banjara Hills', 'Jubilee Hills', 'HITEC City', 'Madhapur', 'Ameerpet', 'Moti Nagar'],
    question: 'What are the current commercial rental benchmarks across Hyderabad’s top retail zones?',
    answer: `Commercial lease rates per square foot (carpet area) as tracked across verified market transactions:

| Commercial Zone | Typical Rent Range (₹ / sq.ft / mo) | Deposit Multiplier | Key Advantage |
| :--- | :--- | :--- | :--- |
| **Jubilee Hills / Banjara Hills** | ₹140 – ₹280 | 6 – 10 months | Highest Brand Prestige & HNWI Spending |
| **HITEC City / Madhapur** | ₹110 – ₹210 | 6 – 9 months | High-Density Tech White Collar Disposable Income |
| **Gachibowli / Financial District** | ₹120 – ₹220 | 6 – 9 months | Rapid Corporate Expansion & High Weekend Dining |
| **Kukatpally / KPHB Colony** | ₹90 – ₹170 | 4 – 6 months | Immense Retail Mass & Middle-Class Volume |
| **Ameerpet / SR Nagar** | ₹80 – ₹140 | 4 – 6 months | Continuous Student & Commuter Walk-in Volume |
| **Srinagar Colony / Somajiguda** | ₹85 – ₹155 | 6 months | Affluent Residential Neighborhood Spending |
| **Moti Nagar / Sanath Nagar** | ₹45 – ₹85 | 3 – 5 months | High-Density Family Base with Low Overhead Costs |
| **Dilsukhnagar / LB Nagar** | ₹65 – ₹115 | 4 – 6 months | Dense South-East Transit and Commercial Hub |
| **Uppal / Habsiguda** | ₹50 – ₹95 | 3 – 5 months | Affordable Entry with Blue Line Metro Connection |
| **Tellapur / Kokapet** | ₹60 – ₹110 | 4 – 6 months | High Growth Potential in Newly Handed Over Villas |`,
  },
  {
    id: 'calculate-break-even-footfall',
    category: 'Financial & Commercial Leases',
    locality: 'All Localities',
    relatedLocalities: ['All 56 Localities'],
    question: 'How do I calculate break-even footfall for a retail store or food business in Hyderabad?',
    answer: `To determine how many paying customers your store needs each day to cover expenses:

1. **Calculate Total Monthly Fixed Costs**:
   - Rent + Maintenance + Salaries + Utilities (Electricity/Water) + Loan/Depreciation + Miscellaneous.
   - *Example*: ₹75,000 (Rent) + ₹50,000 (Staff) + ₹15,000 (Electricity) + ₹10,000 (Misc) = **₹150,000 / month**.

2. **Determine Gross Margin Percentage**:
   - Gross Margin = (Selling Price - Cost of Goods Sold) / Selling Price.
   - *Example*: For an artisanal bakery with 65% gross margin, multiplier is 0.65.

3. **Find Required Monthly Revenue**:
   - Revenue needed = Fixed Costs / Gross Margin % = ₹150,000 / 0.65 = **₹230,769 per month**.

4. **Calculate Daily Paying Customers**:
   - Daily Revenue Required = ₹230,769 / 30 days = **₹7,692 per day**.
   - If Average Order Value (AOV) is ₹180:
     - Daily Paying Customers = ₹7,692 / ₹180 = **~43 paying customers per day**.
   - With an average retail conversion rate of 25%:
     - You need **~172 footfall pedestrians entering your store daily**.`,
  },
  {
    id: 'charminar-koti-traditional',
    category: '56 Locality Catchments',
    locality: 'Charminar',
    relatedLocalities: ['Charminar', 'Koti', 'Abids', 'Malakpet'],
    question: 'How do traditional heritage corridors like Charminar, Koti, and Abids perform in modern retail?',
    answer: `Old City and Central commercial heritage hubs operate on unique market dynamics that differ from suburban malls:
- **Charminar & Laad Bazaar**: Global tourist landmark and premier wedding destination. Footfall spikes astronomically during Ramadan, festive seasons, and weekends. Highest retail density in traditional textiles, pearls, jewelry, and authentic Hyderabadi culinary heritage.
- **Koti**: Telangana's primary books, stationery, healthcare electronics, and surgical equipment wholesale spine. High repeat B2B and institutional footfall from medical colleges and educational universities.
- **Abids**: Established electronics, optical, apparel, and banking corridor with high trust and generational customer loyalty. Street parking remains a constraint, but pedestrian sidewalk density remains steady.`,
  },
  {
    id: 'secunderabad-begumpet-profile',
    category: '56 Locality Catchments',
    locality: 'Secunderabad',
    relatedLocalities: ['Secunderabad', 'Begumpet', 'Malkajgiri', 'Bowenpally'],
    question: 'What is the commercial potential in mature hubs like Secunderabad and Begumpet?',
    answer: `Secunderabad and Begumpet provide an extremely stable, mature commercial ecosystem:
- **Institutional & Transit Anchors**: Secunderabad Junction Railway Station, army cantonment zones, major corporate bank offices, and long-standing multispecialty hospital clusters.
- **Demographic Loyalty**: Multi-generational households with established brand preferences. Customers exhibit very low volatility compared to tech-heavy rental corridors.
- **Prime Opportunities**: Modernization of legacy spaces, premium bakery brands, organized healthcare clinics, and curated family dining.`,
  },
  {
    id: 'dilsukhnagar-lb-nagar-growth',
    category: '56 Locality Catchments',
    locality: 'Dilsukhnagar',
    relatedLocalities: ['Dilsukhnagar', 'LB Nagar', 'Malakpet', 'Santoshnagar'],
    question: 'What makes Dilsukhnagar and LB Nagar commercial powerhouses in East Hyderabad?',
    answer: `Dilsukhnagar and LB Nagar dominate commerce in Eastern and South-Eastern Hyderabad:
- **Commercial Density**: Dilsukhnagar is the historic hub for competitive exam coaching, apparel showrooms, and gold jewelers catering to entire districts of eastern Telangana.
- **LB Nagar Transit Confluence**: Serves as the gateway for southern highway traffic (Vijayawada highway), metro terminal, and major bus transit. High conversion rates for electronics, family fashion malls, and quick food chains.
- **Rental Efficiency**: Commercial rents offer strong value for high volume, making East Hyderabad attractive for mass-market retail operations.`,
  },
]

const CATEGORIES = [
  'All Questions',
  '56 Locality Catchments',
  'Competitor Saturation',
  'GHMC Trade Licensing',
  'Metro Transit & Footfall',
  'Financial & Commercial Leases',
]

export function MarketFAQs() {
  const navigate = useNavigate()
  const { setLocalityId } = useMarket()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All Questions')
  const [selectedLocality, setSelectedLocality] = useState('All Localities')
  const [openFaqIds, setOpenFaqIds] = useState(new Set(['moti-nagar-vs-srinagar-colony', 'ameerpet-high-density']))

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

  // Filter FAQs based on Search, Category, and Selected Locality
  const filteredFaqs = useMemo(() => {
    return FAQS.filter((faq) => {
      // Category filter
      if (selectedCategory !== 'All Questions' && faq.category !== selectedCategory) {
        return false
      }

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
        const matchLoc = faq.relatedLocalities?.some((loc) => loc.toLowerCase().includes(q))
        if (!matchTitle && !matchAns && !matchLoc) {
          return false
        }
      }

      return true
    })
  }, [searchQuery, selectedCategory, selectedLocality])

  const handleAnalyzeLocality = (localityName) => {
    setLocalityId(localityName.toLowerCase().replace(/\s+/g, '-'))
    navigate('/dashboard')
  }

  const activeProfile = LOCALITY_PROFILES[selectedLocality]

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Header */}
      <div className="rounded-3xl border border-stone-200/80 bg-white/90 p-6 shadow-soft backdrop-blur-xl sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-[760px]">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200/90 bg-amber-50/60 px-3 py-1 text-[11px] font-semibold text-[#C8792C]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>56 Hyderabad Catchments Verified · Senior Market Intelligence</span>
            </div>
            <h1 className="mt-3 font-display text-[30px] font-bold tracking-[-0.04em] text-ink sm:text-[38px]">
              Hyderabad Market Intelligence & Location FAQs
            </h1>
            <p className="mt-2 text-[14.5px] leading-relaxed text-ink-mute sm:text-[15.5px]">
              Authoritative answers to critical commercial questions across all 56 Hyderabad catchments — footfall
              dynamics, GHMC trade licensing, competitor saturation, metro transit uplift, and break-even leasing.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2.5 sm:flex-row lg:flex-col lg:items-end">
            <button
              type="button"
              onClick={() => navigate('/market-assistant')}
              className="btn-primary btn-luminous group h-10 px-5 text-[12.5px] font-semibold"
            >
              <Sparkles className="h-4 w-4" />
              <span>Ask Market Assistant</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
            <p className="text-[11px] font-medium text-ink-faint">Instant AI deep dive on any specific address</p>
          </div>
        </div>

        {/* Real-time Search Input */}
        <div className="mt-6">
          <div className="relative max-w-[720px]">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions (e.g. 'Moti Nagar vs Srinagar Colony', 'GHMC licenses', 'Metro footfall', 'Rentals')..."
              className="h-11 w-full rounded-2xl border border-line bg-[#FAF8F5] pl-11 pr-4 text-[13.5px] font-medium text-ink placeholder:text-ink-faint focus:border-[#C8792C] focus:bg-white focus:outline-none focus:ring-3 focus:ring-amber-400/20 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[11px] font-bold text-ink-faint hover:text-ink"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Category Navigation Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-line/70 pt-4">
          {CATEGORIES.map((cat) => {
            const isCatActive = selectedCategory === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'rounded-xl px-3.5 py-1.5 text-[12px] font-semibold transition-all duration-200 cursor-pointer',
                  isCatActive
                    ? 'bg-[#141416] text-white shadow-xs'
                    : 'bg-white/80 text-ink-mute hover:bg-amber-50 hover:text-[#C8792C] border border-line/70',
                )}
              >
                {cat}
              </button>
            )
          })}
        </div>
      </div>

      {/* 56 Locations Interactive Selector Panel */}
      <div className="rounded-2xl border border-line/80 bg-white/95 p-5 shadow-xs backdrop-blur-md">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#C8792C]" />
            <h2 className="font-display text-[15px] font-bold text-ink">
              All 56 Hyderabad Localities Directory
            </h2>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-[#C8792C]">
              56 Covered
            </span>
          </div>

          {selectedLocality !== 'All Localities' && (
            <button
              type="button"
              onClick={() => setSelectedLocality('All Localities')}
              className="text-[11.5px] font-bold text-[#C8792C] hover:underline cursor-pointer"
            >
              Reset to All 56 Localities
            </button>
          )}
        </div>

        <p className="mt-1 text-[12px] text-ink-faint">
          Click any locality name to filter questions and view instant catchment benchmarks:
        </p>

        {/* 56 Chips Grid */}
        <div className="mt-3.5 flex flex-wrap gap-1.5 max-h-[160px] overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => setSelectedLocality('All Localities')}
            className={cn(
              'rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all duration-150 cursor-pointer',
              selectedLocality === 'All Localities'
                ? 'bg-[#C8792C] text-white shadow-xs font-bold'
                : 'bg-stone-100/80 text-ink-mute hover:bg-amber-50 hover:text-[#C8792C]',
            )}
          >
            All 56 Localities
          </button>
          {ALL_HYDERABAD_LOCALITIES.map((loc) => {
            const isSelected = selectedLocality === loc
            return (
              <button
                key={loc}
                type="button"
                onClick={() => setSelectedLocality(loc)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all duration-150 cursor-pointer',
                  isSelected
                    ? 'bg-[#C8792C] text-white shadow-xs font-bold'
                    : 'bg-[#FAF8F5] text-ink border border-line/60 hover:bg-amber-50 hover:border-amber-300 hover:text-[#C8792C]',
                )}
              >
                {loc}
              </button>
            )
          })}
        </div>

        {/* Active Locality Profile Card */}
        <AnimatePresence mode="wait">
          {activeProfile && (
            <motion.div
              key={selectedLocality}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-4 rounded-xl border border-amber-200/90 bg-gradient-to-r from-amber-50/50 via-white to-amber-50/20 p-4 shadow-2xs"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-[16px] font-bold text-ink">
                      {selectedLocality} Catchment Summary
                    </span>
                    <span className="rounded bg-amber-100/80 px-2 py-0.5 text-[10px] font-bold text-[#C8792C]">
                      {activeProfile.zoneType}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] text-ink-mute">{activeProfile.highlight}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleAnalyzeLocality(selectedLocality)}
                  className="btn-primary group h-8.5 shrink-0 px-3.5 text-[11.5px] font-semibold"
                >
                  <span>Analyze {selectedLocality} in Workspace</span>
                  <ArrowRight className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-amber-200/60 pt-3 sm:grid-cols-4 text-[11px]">
                <div>
                  <span className="font-bold text-ink-faint uppercase text-[9.5px]">Rent Benchmark</span>
                  <p className="font-bold text-ink mt-0.5">{activeProfile.rentBenchmark}</p>
                </div>
                <div>
                  <span className="font-bold text-ink-faint uppercase text-[9.5px]">Pedestrian Footfall</span>
                  <p className="font-bold text-[#C8792C] mt-0.5">{activeProfile.footfallTier}</p>
                </div>
                <div>
                  <span className="font-bold text-ink-faint uppercase text-[9.5px]">Metro Connectivity</span>
                  <p className="font-semibold text-ink mt-0.5 truncate">{activeProfile.metroAccess}</p>
                </div>
                <div>
                  <span className="font-bold text-ink-faint uppercase text-[9.5px]">High-Growth Niches</span>
                  <p className="font-semibold text-ink mt-0.5 truncate">{activeProfile.topCategories}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* FAQs List Accordion */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <p className="text-[12.5px] font-semibold text-ink-mute">
            Showing <span className="font-bold text-ink">{filteredFaqs.length}</span> question{filteredFaqs.length === 1 ? '' : 's'}
            {selectedLocality !== 'All Localities' && (
              <span> for <strong className="text-[#C8792C]">{selectedLocality}</strong></span>
            )}
          </p>

          <button
            type="button"
            onClick={() => {
              if (openFaqIds.size === filteredFaqs.length) {
                setOpenFaqIds(new Set())
              } else {
                setOpenFaqIds(new Set(filteredFaqs.map((f) => f.id)))
              }
            }}
            className="text-[11.5px] font-bold text-ink-mute hover:text-[#C8792C] cursor-pointer"
          >
            {openFaqIds.size === filteredFaqs.length ? 'Collapse All' : 'Expand All'}
          </button>
        </div>

        {filteredFaqs.length === 0 ? (
          <div className="rounded-2xl border border-line bg-white p-10 text-center shadow-soft">
            <HelpCircle className="mx-auto h-8 w-8 text-ink-faint" />
            <h3 className="mt-3 font-display text-[16px] font-bold text-ink">No questions found</h3>
            <p className="mt-1 text-[13px] text-ink-mute">
              No matching FAQs for &ldquo;{searchQuery || selectedLocality}&rdquo;. You can ask Market Assistant directly.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setSelectedCategory('All Questions')
                setSelectedLocality('All Localities')
              }}
              className="btn-secondary mt-4"
            >
              Clear filters
            </button>
          </div>
        ) : (
          filteredFaqs.map((faq) => {
            const isOpen = openFaqIds.has(faq.id)
            return (
              <div
                key={faq.id}
                className="overflow-hidden rounded-2xl border border-line/80 bg-white shadow-soft transition-all duration-200 hover:border-amber-300/80"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(faq.id)}
                  className="flex w-full items-start justify-between gap-4 p-5 text-left cursor-pointer select-none"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-[#C8792C]">
                        {faq.category}
                      </span>
                      {faq.relatedLocalities?.map((loc) => (
                        <span
                          key={loc}
                          className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-ink-mute"
                        >
                          {loc}
                        </span>
                      ))}
                    </div>
                    <h3 className="font-display text-[16px] font-bold tracking-[-0.02em] text-ink sm:text-[17px]">
                      {faq.question}
                    </h3>
                  </div>

                  <div
                    className={cn(
                      'mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line transition-transform duration-200',
                      isOpen ? 'rotate-180 bg-amber-50 border-amber-300 text-[#C8792C]' : 'text-ink-mute',
                    )}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-line/60 bg-[#FAF8F5]/60 px-5 pb-5 pt-4 text-[13.5px] leading-relaxed text-ink-mute">
                        <div className="prose prose-stone max-w-none text-ink-mute text-[13.5px] leading-[1.75] space-y-3">
                          {faq.answer.split('\n\n').map((paragraph, idx) => {
                            if (paragraph.startsWith('|')) {
                              // Render simple markdown table
                              const lines = paragraph.trim().split('\n')
                              const headers = lines[0].split('|').map((h) => h.trim()).filter(Boolean)
                              const rows = lines.slice(2).map((l) => l.split('|').map((c) => c.trim()).filter(Boolean))
                              return (
                                <div key={idx} className="overflow-x-auto my-3 rounded-xl border border-line bg-white">
                                  <table className="w-full text-left text-[11.5px]">
                                    <thead className="bg-[#FAF8F5] border-b border-line text-ink font-bold">
                                      <tr>
                                        {headers.map((h, i) => (
                                          <th key={i} className="px-3.5 py-2.5">{h}</th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-line/70">
                                      {rows.map((row, rIdx) => (
                                        <tr key={rIdx} className="hover:bg-amber-50/40">
                                          {row.map((cell, cIdx) => (
                                            <td key={cIdx} className="px-3.5 py-2 text-ink-mute font-medium">{cell}</td>
                                          ))}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )
                            }
                            return <p key={idx}>{paragraph}</p>
                          })}
                        </div>

                        {faq.locality && faq.locality !== 'All Localities' && (
                          <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3 text-[11.5px]">
                            <span className="font-medium text-ink-faint">
                              Want deeper data on {faq.locality}?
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

      {/* Still Have Questions CTA */}
      <div className="rounded-3xl border border-amber-300/80 bg-gradient-to-br from-amber-50/70 via-white to-amber-100/40 p-6 shadow-soft sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-[620px]">
            <h3 className="font-display text-[20px] font-bold text-ink">
              Have a specific street address or custom business model?
            </h3>
            <p className="mt-1 text-[13.5px] text-ink-mute">
              Use our AI Market Assistant to evaluate any specific commercial building, competitive radius, or break-even
              hypothesis across Hyderabad.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/market-assistant')}
            className="btn-primary btn-luminous shrink-0 h-10 px-5 text-[12.5px] font-semibold"
          >
            <Sparkles className="h-4 w-4" />
            <span>Launch Market Assistant</span>
          </button>
        </div>
      </div>
    </div>
  )
}
