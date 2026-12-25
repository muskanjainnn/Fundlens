export type AppPage =
  | 'home'
  | 'explorer'
  | 'compare'
  | 'finder'
  | 'report'
  | 'analytics'
  | 'sip'
  | 'buddy'
  | 'learn';

export type PlanType = 'Direct' | 'Regular' | 'Unspecified';
export type OptionType = 'Growth' | 'IDCW' | 'Bonus' | 'Other';

export interface MfSchemeIndexItem {
  schemeCode: number;
  schemeName: string;
  isinGrowth?: string | null;
  isinDivReinvestment?: string | null;
}

export interface ParsedSchemeIndexItem {
  schemeCode: number;
  schemeName: string;
  isinGrowth: string | null;
  isinDivReinvestment: string | null;
  // Populated ONLY when returned by GET /mf/{schemeCode} meta — never guessed
  amc: string | null;
  category: string | null;
  // Parsed strictly from explicit API name/ISIN tokens (never guessed)
  plan: PlanType;
  option: OptionType;
}

export interface MfBrowsePageResult {
  items: ParsedSchemeIndexItem[];
  limit: number;
  offset: number;
  hasMore: boolean;
  sourceName: string;
  isDemo: boolean;
}

export interface MfSearchResult {
  items: ParsedSchemeIndexItem[];
  query: string;
  /** True when /mf/search returned 15 items (api.mfapi.in's server-side cap) */
  isServerCapLikely: boolean;
  /** True when a numeric scheme code lookup was resolved via GET /mf/{schemeCode} */
  resolvedByCode: boolean;
  sourceName: string;
  isDemo: boolean;
}

export interface RawNavPoint {
  date: string; // DD-MM-YYYY
  nav: string;
}

export interface MfApiSchemeMeta {
  fund_house: string;
  scheme_type: string;
  scheme_category: string;
  scheme_code: number;
  scheme_name: string;
  isin_growth: string | null;
  isin_div_reinvestment: string | null;
}

export interface MfApiSchemeResponse {
  meta: MfApiSchemeMeta;
  data: RawNavPoint[];
  status?: string;
}

export interface NavObservation {
  dateStr: string; // DD-MM-YYYY
  isoDate: string; // YYYY-MM-DD
  timestamp: number; // UTC midnight ms
  nav: number;
}

export interface ReturnMetric {
  value: number | null; // percentage e.g. 18.42 for 18.42%
  isAnnualized: boolean;
  startDate: string | null;
  endDate: string | null;
  observationDays: number | null;
}

export interface RiskMetrics {
  standardDeviation: number | null; // annualized %
  sharpeRatio: number | null;
  maxDrawdown: number | null; // negative percentage e.g. -19.45
  maxDrawdownPeakDate: string | null;
  maxDrawdownTroughDate: string | null;
  observationCount: number;
  windowLabel: string;
  insufficientHistoryReason: string | null;
}

export interface RollingReturnPoint {
  isoDate: string;
  dateStr: string;
  timestamp: number;
  value: number; // 1-year rolling return %
}

export interface SchemeAnalysis {
  schemeCode: number;
  schemeName: string;
  amc: string;
  category: string;
  schemeType: string;
  plan: PlanType;
  option: OptionType;
  isinGrowth: string | null;
  isinDivReinvestment: string | null;
  latestNav: number | null;
  latestNavDate: string | null;
  previousNav: number | null;
  dayChangePct: number | null;
  inceptionDate: string | null;
  lastFetchedAt: string; // ISO string
  sourceName: string;
  isDemoData: boolean;
  navHistory: NavObservation[]; // oldest to newest
  returns: {
    oneMonth: ReturnMetric;
    sixMonth: ReturnMetric;
    oneYear: ReturnMetric;
    threeYear: ReturnMetric;
    fiveYear: ReturnMetric;
    sinceInception: ReturnMetric;
  };
  risk: RiskMetrics;
  // Explicitly unavailable fields in MFAPI (never fabricated)
  expenseRatio: string | null;
  aum: string | null;
  fundManager: string | null;
  benchmark: string | null;
}

export interface RecentComparisonEntry {
  id: string;
  schemeCodes: number[];
  schemeNames: string[];
  comparedAt: string; // ISO
}

export interface SipYearlyRow {
  year: number;
  investedAmount: number;
  estimatedValue: number;
  estimatedGain: number;
}

export interface SipCalculationResult {
  monthlyInvestment: number;
  annualReturnRate: number;
  years: number;
  stepUpPercent: number;
  totalInvested: number;
  estimatedValue: number;
  estimatedGains: number;
  wealthMultiplier: number;
  yearlyBreakdown: SipYearlyRow[];
}

export type ChartPeriod = '1M' | '3M' | '6M' | '1Y' | '3Y' | '5Y' | 'MAX';
export type ChartDisplayMode = 'indexed' | 'percent' | 'nav';

// ---- Find My Fund & Investment Report ----

export type InvestmentAmountBand =
  | 'below_5k'
  | '5k_25k'
  | '25k_1l'
  | '1l_5l'
  | 'above_5l'
  | 'custom';

export type InvestmentMethod = 'sip' | 'lumpsum' | 'both';

export type InvestmentGoal =
  | 'wealth'
  | 'big_purchase'
  | 'short_term'
  | 'retirement'
  | 'regular_income'
  | 'learning';

export type InvestmentDuration = 'lt_1y' | '1_3y' | '3_5y' | '5_7y' | 'gt_7y';

export type RiskComfort = 'low' | 'moderate' | 'high';

export type LossReaction = 'withdraw' | 'monitor' | 'stay';

export type LiquidityNeed = 'anytime' | '1_3y' | 'several_years';

export type EmergencySavingsStatus = 'yes' | 'building' | 'not_yet' | 'skip';

export interface FinderAnswers {
  amountBand: InvestmentAmountBand;
  customAmountInr?: number;
  method: InvestmentMethod;
  goal: InvestmentGoal;
  duration: InvestmentDuration;
  riskComfort: RiskComfort;
  lossReaction: LossReaction;
  liquidityNeed: LiquidityNeed;
  emergencySavings?: EmergencySavingsStatus;
}

export type InvestorProfileLabel =
  | 'Conservative'
  | 'Moderate'
  | 'Balanced'
  | 'Growth-oriented';

export type FundCategoryKey =
  | 'liquid'
  | 'short_duration'
  | 'conservative_hybrid'
  | 'balanced_advantage'
  | 'aggressive_hybrid'
  | 'index_nifty50'
  | 'large_cap'
  | 'flexi_cap'
  | 'large_mid_cap'
  | 'mid_cap'
  | 'small_cap'
  | 'elss';

export interface SuitableCategoryInfo {
  key: FundCategoryKey;
  label: string;
  riskLabel: 'Low' | 'Low–Moderate' | 'Moderate' | 'Moderate–High' | 'High';
  typicalHorizon: string;
  whySuitable: string;
  watchOut: string;
}

export interface ReportCandidateMatch {
  slotLabel: 'Best Match' | 'Alternative Match' | 'Another Option to Explore';
  schemeCode: number;
  categoryKey: FundCategoryKey;
  categoryDisplay: string;
  expectedRiskLabel: 'Low' | 'Low–Moderate' | 'Moderate' | 'Moderate–High' | 'High';
  matchScore: number;
  matchCriteria: string[];
  whyShortlisted: string;
  thingsToConsider: string[];
}

export interface AllocationSlice {
  label: string;
  percent: number;
  color: string;
  description: string;
}

export interface InvestmentReport {
  generatedAt: string;
  answers: FinderAnswers;
  amountLabel: string;
  methodLabel: string;
  goalLabel: string;
  durationLabel: string;
  riskComfortLabel: string;
  profileLabel: InvestorProfileLabel;
  profileScore: number;
  profileExplanation: string;
  safeguardNotice: string | null;
  suitableCategories: SuitableCategoryInfo[];
  matches: ReportCandidateMatch[];
  explanation: {
    horizonFit: string;
    riskComfortFit: string;
    understandBeforeInvesting: string[];
    whatCouldMakeUnsuitable: string[];
  };
  allocation: AllocationSlice[];
  summary: {
    topCategory: string;
    mainRisk: string;
    nextStep: string;
  };
}

// ---- Gamified Journey & Achievements ----

export interface JourneyState {
  usedSearch: boolean;
  inspectedFund: boolean;
  completedComparison: boolean;
  exploredAnalytics: boolean;
  usedSip: boolean;
  completedFinder: boolean;
  chattedBuddy: boolean;
  recentlyViewedCodes: number[];
  unlockedBadgeIds: string[];
}

export interface AchievementBadge {
  id: 'first_comparison' | 'risk_explorer' | 'investment_ready';
  title: string;
  subtitle: string;
  unlocked: boolean;
}

// ---- FundLens Buddy ----

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  followUps?: string[];
  topicId?: string;
}
