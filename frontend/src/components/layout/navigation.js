import {
  Calculator,
  Compass,
  GitCompareArrows,
  HelpCircle,
  LayoutDashboard,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UsersRound,
} from 'lucide-react'










export const navigation = [
  {
    title: 'Workspace',
    items: [
      {
        label: 'Overview',
        to: '/dashboard',
        icon: LayoutDashboard,
        description: 'Market pulse, activity, and recent insights',
      },
      {
        label: 'Market Explorer',
        to: '/market-explorer',
        icon: Compass,
        description: 'Explore localities, density, and opportunity',
      },
      {
        label: 'Competitor Intelligence',
        to: '/competitor-intelligence',
        icon: UsersRound,
        description: 'Nearby players, concentration, and positioning',
      },
      {
        label: 'Market Trends',
        to: '/market-trends',
        icon: TrendingUp,
        description: 'Registration history and category momentum',
      },
    ],
  },
  {
    title: 'Decision tools',
    items: [
      {
        label: 'Risk Analysis',
        to: '/risk-analysis',
        icon: ShieldAlert,
        description: 'Assess location and financial risk',
      },
      {
        label: 'Location Comparison',
        to: '/location-comparison',
        icon: GitCompareArrows,
        description: 'Compare localities side by side',
      },
      {
        label: 'Financial Feasibility',
        to: '/financial-feasibility',
        icon: Calculator,
        description: 'Test margins and break-even',
      },
    ],
  },
  {
    title: 'Intelligence',
    items: [
      {
        label: 'Market Assistant',
        to: '/market-assistant',
        icon: Sparkles,
        description: 'Ask questions about the selected market',
      },
      {
        label: 'Market FAQs',
        to: '/faqs',
        icon: HelpCircle,
        description: '56 Hyderabad localities & business guide',
      },
    ],
  },
]

export const allNavItems = navigation.flatMap((group) => group.items)
