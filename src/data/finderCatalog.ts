import { FundCategoryKey, SuitableCategoryInfo } from '../types/fund';

export const MANDATORY_DISCLAIMER =
  'FundLens is an educational mutual fund research and comparison project. Its results are based on available historical data and user-selected preferences. They are not guaranteed returns or personalised financial advice. Mutual fund investments are subject to market risks. Please read all scheme-related documents and consider consulting a qualified financial advisor before investing.';

export interface VerifiedFundCandidate {
  schemeCode: number;
  categoryKey: FundCategoryKey;
  displayLabel: string;
  amcHint: string;
  expectedRiskLabel: 'Low' | 'Low–Moderate' | 'Moderate' | 'Moderate–High' | 'High';
  minHorizonYears: number;
  liquidityFriendly: boolean;
  styleNote: string;
  consideration: string;
}

/**
 * Every scheme code below was verified live against https://api.mfapi.in/mf/{schemeCode}
 * (Direct Plan, Growth option, active 2026 NAV history). Live NAV, dates, categories,
 * returns, and risk metrics are always fetched directly from MFAPI at runtime.
 */
export const VERIFIED_CANDIDATES: VerifiedFundCandidate[] = [
  // Liquid
  {
    schemeCode: 143269,
    categoryKey: 'liquid',
    displayLabel: 'Parag Parikh Liquid Fund - Direct Plan - Growth',
    amcHint: 'PPFAS Mutual Fund',
    expectedRiskLabel: 'Low',
    minHorizonYears: 0,
    liquidityFriendly: true,
    styleNote: 'Invests in very short-term money market instruments to prioritise stability and easy access.',
    consideration: 'Returns track short-term interest rates and are usually not meant for beating inflation over 7+ years.',
  },
  {
    schemeCode: 119800,
    categoryKey: 'liquid',
    displayLabel: 'SBI LIQUID FUND - Direct Plan - Growth',
    amcHint: 'SBI Mutual Fund',
    expectedRiskLabel: 'Low',
    minHorizonYears: 0,
    liquidityFriendly: true,
    styleNote: 'Large, long-running liquid category option suited for parking short-term cash.',
    consideration: 'Gains are taxed as per your income tax slab; check exit load rules for redemptions within 7 days.',
  },
  {
    schemeCode: 119091,
    categoryKey: 'liquid',
    displayLabel: 'HDFC Liquid Fund - Direct Plan - Growth Option',
    amcHint: 'HDFC Mutual Fund',
    expectedRiskLabel: 'Low',
    minHorizonYears: 0,
    liquidityFriendly: true,
    styleNote: 'Designed for near-term money needs with low day-to-day NAV fluctuation.',
    consideration: 'Interest-rate changes and very rare credit events can still cause minor short-term dips.',
  },

  // Short Duration / Corporate Bond / Ultra Short Debt
  {
    schemeCode: 145034,
    categoryKey: 'short_duration',
    displayLabel: 'HDFC Ultra Short Term Fund - Direct Plan - Growth Option',
    amcHint: 'HDFC Mutual Fund',
    expectedRiskLabel: 'Low–Moderate',
    minHorizonYears: 0.5,
    liquidityFriendly: true,
    styleNote: 'Targets slightly longer maturities than liquid funds while keeping volatility controlled.',
    consideration: 'Best suited for holding periods of several months to 2 years rather than overnight needs.',
  },
  {
    schemeCode: 118987,
    categoryKey: 'short_duration',
    displayLabel: 'HDFC Corporate Bond Fund - Direct Plan - Growth Option',
    amcHint: 'HDFC Mutual Fund',
    expectedRiskLabel: 'Low–Moderate',
    minHorizonYears: 2,
    liquidityFriendly: false,
    styleNote: 'Focuses on high-rated corporate debt securities for steady accrual over 1–3+ years.',
    consideration: 'Bond prices move slightly opposite to interest rates; better for medium-short horizons.',
  },

  // Conservative Hybrid
  {
    schemeCode: 148958,
    categoryKey: 'conservative_hybrid',
    displayLabel: 'Parag Parikh Conservative Hybrid Fund - Direct Plan - Growth',
    amcHint: 'PPFAS Mutual Fund',
    expectedRiskLabel: 'Low–Moderate',
    minHorizonYears: 3,
    liquidityFriendly: false,
    styleNote: 'Mostly debt securities with a small equity sleeve for modest long-term growth potential.',
    consideration: 'The small equity portion can still create short-term dips; review the debt-to-equity mix before investing.',
  },

  // Balanced Advantage / Dynamic Asset Allocation
  {
    schemeCode: 118968,
    categoryKey: 'balanced_advantage',
    displayLabel: 'HDFC Balanced Advantage Fund - Direct Plan - Growth Option',
    amcHint: 'HDFC Mutual Fund',
    expectedRiskLabel: 'Moderate',
    minHorizonYears: 3,
    liquidityFriendly: false,
    styleNote: 'Shifts allocation between equity and debt dynamically to help soften sharp market swings.',
    consideration: 'Still carries meaningful equity exposure during market downturns; suited for 3–5+ year horizons.',
  },
  {
    schemeCode: 152468,
    categoryKey: 'balanced_advantage',
    displayLabel: 'Parag Parikh Dynamic Asset Allocation Fund - Direct Plan - Growth',
    amcHint: 'PPFAS Mutual Fund',
    expectedRiskLabel: 'Moderate',
    minHorizonYears: 3,
    liquidityFriendly: false,
    styleNote: 'Dynamic hybrid category option aimed at smoother compounding across market cycles.',
    consideration: 'Relatively newer launch with shorter historical return track record compared to older peers.',
  },

  // Aggressive Hybrid
  {
    schemeCode: 119062,
    categoryKey: 'aggressive_hybrid',
    displayLabel: 'HDFC Aggressive Hybrid Fund - Direct Plan - Growth Option',
    amcHint: 'HDFC Mutual Fund',
    expectedRiskLabel: 'Moderate–High',
    minHorizonYears: 5,
    liquidityFriendly: false,
    styleNote: 'Pairs a majority equity allocation with a meaningful debt cushion inside one scheme.',
    consideration: 'Although gentler than pure mid/small-cap equity, falls of 15–25% are possible in bear markets.',
  },

  // Nifty 50 Index
  {
    schemeCode: 120716,
    categoryKey: 'index_nifty50',
    displayLabel: 'UTI Nifty 50 Index Fund - Direct Plan - Growth',
    amcHint: 'UTI Mutual Fund',
    expectedRiskLabel: 'Moderate–High',
    minHorizonYears: 5,
    liquidityFriendly: false,
    styleNote: 'Passively tracks India’s 50 largest listed companies with a simple, rules-based approach.',
    consideration: 'Will fall directly with the Nifty 50 index; no fund manager steps aside during corrections.',
  },

  // Large Cap
  {
    schemeCode: 120586,
    categoryKey: 'large_cap',
    displayLabel: 'ICICI Prudential Large Cap Fund (erstwhile Bluechip Fund) - Direct Plan - Growth',
    amcHint: 'ICICI Prudential Mutual Fund',
    expectedRiskLabel: 'Moderate–High',
    minHorizonYears: 5,
    liquidityFriendly: false,
    styleNote: 'Actively managed portfolio focused primarily on established large-cap Indian businesses.',
    consideration: 'Active large-cap funds do not always beat low-cost Nifty 50 index funds in every cycle.',
  },
  {
    schemeCode: 118825,
    categoryKey: 'large_cap',
    displayLabel: 'Mirae Asset Large Cap Fund - Direct Plan - Growth',
    amcHint: 'Mirae Asset Mutual Fund',
    expectedRiskLabel: 'Moderate–High',
    minHorizonYears: 5,
    liquidityFriendly: false,
    styleNote: 'Invests predominantly in large, liquid market leaders suited for patient equity learners.',
    consideration: 'Equity volatility remains significant over horizons shorter than 5 years.',
  },

  // Flexi Cap
  {
    schemeCode: 122639,
    categoryKey: 'flexi_cap',
    displayLabel: 'Parag Parikh Flexi Cap Fund - Direct Plan - Growth',
    amcHint: 'PPFAS Mutual Fund',
    expectedRiskLabel: 'Moderate–High',
    minHorizonYears: 5,
    liquidityFriendly: false,
    styleNote: 'Broad flexi-cap mandate allowing allocation across large, mid, and small companies.',
    consideration: 'Value-oriented style may look quieter during fast speculative rallies; suited for 5+ years.',
  },
  {
    schemeCode: 118955,
    categoryKey: 'flexi_cap',
    displayLabel: 'HDFC Flexi Cap Fund - Direct Plan - Growth Option',
    amcHint: 'HDFC Mutual Fund',
    expectedRiskLabel: 'Moderate–High',
    minHorizonYears: 5,
    liquidityFriendly: false,
    styleNote: 'Long-running flexi-cap scheme that shifts across company sizes based on opportunity.',
    consideration: 'Experiences full equity drawdowns in weak markets; verify risk comfort before starting.',
  },

  // Large & Mid Cap
  {
    schemeCode: 119721,
    categoryKey: 'large_mid_cap',
    displayLabel: 'SBI LARGE & MIDCAP FUND - Direct Plan - Growth',
    amcHint: 'SBI Mutual Fund',
    expectedRiskLabel: 'High',
    minHorizonYears: 7,
    liquidityFriendly: false,
    styleNote: 'Balances established large caps with faster-moving mid-sized companies.',
    consideration: 'Mid-cap allocation raises ups and downs compared to pure large-cap or index funds.',
  },

  // Mid Cap
  {
    schemeCode: 118989,
    categoryKey: 'mid_cap',
    displayLabel: 'HDFC Mid Cap Fund - Direct Plan - Growth Option',
    amcHint: 'HDFC Mutual Fund',
    expectedRiskLabel: 'High',
    minHorizonYears: 7,
    liquidityFriendly: false,
    styleNote: 'Dedicated mid-cap exposure aimed at long-term wealth building over full market cycles.',
    consideration: 'Mid-cap funds can fall sharply (25–40%+) in corrections and require patience of 7+ years.',
  },

  // Small Cap
  {
    schemeCode: 118778,
    categoryKey: 'small_cap',
    displayLabel: 'Nippon India Small Cap Fund - Direct Plan - Growth Option',
    amcHint: 'Nippon India Mutual Fund',
    expectedRiskLabel: 'High',
    minHorizonYears: 7,
    liquidityFriendly: false,
    styleNote: 'Invests mainly in smaller businesses with higher growth potential and higher risk.',
    consideration: 'Very volatile and unsuitable for short horizons, emergency money, or nervous investors.',
  },

  // ELSS
  {
    schemeCode: 147481,
    categoryKey: 'elss',
    displayLabel: 'Parag Parikh ELSS Tax Saver Fund - Direct Plan - Growth',
    amcHint: 'PPFAS Mutual Fund',
    expectedRiskLabel: 'Moderate–High',
    minHorizonYears: 5,
    liquidityFriendly: false,
    styleNote: 'Equity-linked savings scheme with a mandatory 3-year lock-in period per investment.',
    consideration: 'Only useful if you specifically need Old Regime Section 80C tax savings and can lock in money.',
  },
];

export const CATEGORY_INFO: Record<FundCategoryKey, SuitableCategoryInfo> = {
  liquid: {
    key: 'liquid',
    label: 'Liquid Funds',
    riskLabel: 'Low',
    typicalHorizon: 'A few weeks to 1 year',
    whySuitable: 'Helps keep short-term cash accessible with very small day-to-day price changes.',
    watchOut: 'Not designed for long-term wealth building or beating inflation over many years.',
  },
  short_duration: {
    key: 'short_duration',
    label: 'Short-Duration / Ultra Short Debt Funds',
    riskLabel: 'Low–Moderate',
    typicalHorizon: '6 months to 3 years',
    whySuitable: 'Aims for steadier accrual returns without heavy stock-market ups and downs.',
    watchOut: 'Returns depend on interest-rate trends and credit quality of held bonds.',
  },
  conservative_hybrid: {
    key: 'conservative_hybrid',
    label: 'Conservative Hybrid Funds',
    riskLabel: 'Low–Moderate',
    typicalHorizon: '2 to 4 years',
    whySuitable: 'Mostly debt with a modest equity slice to cushion swings while adding gentle growth.',
    watchOut: 'Can still experience brief negative months when both stocks and bonds dip.',
  },
  balanced_advantage: {
    key: 'balanced_advantage',
    label: 'Balanced Advantage / Dynamic Hybrid Funds',
    riskLabel: 'Moderate',
    typicalHorizon: '3 to 5+ years',
    whySuitable: 'Adjusts the equity and debt mix automatically as market valuations move.',
    watchOut: 'Returns can trail pure equity funds during strong bull markets.',
  },
  aggressive_hybrid: {
    key: 'aggressive_hybrid',
    label: 'Aggressive Hybrid Funds',
    riskLabel: 'Moderate–High',
    typicalHorizon: '5+ years',
    whySuitable: 'Combines long-term equity growth potential with a built-in debt cushion.',
    watchOut: 'Still equity-heavy, so be prepared for temporary drops during market corrections.',
  },
  index_nifty50: {
    key: 'index_nifty50',
    label: 'Nifty 50 Index Funds',
    riskLabel: 'Moderate–High',
    typicalHorizon: '5+ years',
    whySuitable: 'Simple, transparent way to mirror India’s top 50 listed companies without stock-picking bias.',
    watchOut: 'Moves fully with the broader market; requires patience through down cycles.',
  },
  large_cap: {
    key: 'large_cap',
    label: 'Large Cap Equity Funds',
    riskLabel: 'Moderate–High',
    typicalHorizon: '5+ years',
    whySuitable: 'Focuses on established, financially stronger companies with relatively steadier earnings.',
    watchOut: 'Still subject to broad stock-market falls and active-management underperformance.',
  },
  flexi_cap: {
    key: 'flexi_cap',
    label: 'Flexi Cap Equity Funds',
    riskLabel: 'Moderate–High',
    typicalHorizon: '5 to 7+ years',
    whySuitable: 'Gives fund managers flexibility to move across large, mid, and small companies.',
    watchOut: 'Diversified, but can see noticeable drawdowns during market-wide sell-offs.',
  },
  large_mid_cap: {
    key: 'large_mid_cap',
    label: 'Large & Mid Cap Funds',
    riskLabel: 'High',
    typicalHorizon: '7+ years',
    whySuitable: 'Pairs large-cap stability with faster-growing mid-cap companies for patient investors.',
    watchOut: 'Higher volatility than pure large-cap or index options.',
  },
  mid_cap: {
    key: 'mid_cap',
    label: 'Mid Cap Equity Funds',
    riskLabel: 'High',
    typicalHorizon: '7+ years',
    whySuitable: 'Targets expanding mid-sized businesses for stronger long-term compounding potential.',
    watchOut: 'Prone to sharp corrections and multi-year flat stretches; avoid for near-term goals.',
  },
  small_cap: {
    key: 'small_cap',
    label: 'Small Cap Equity Funds',
    riskLabel: 'High',
    typicalHorizon: '7 to 10+ years',
    whySuitable: 'Only fits investors comfortable with steep swings in exchange for long-term growth potential.',
    watchOut: 'Can fall 30–50% in tough markets and take years to recover. Never use for near-term money.',
  },
  elss: {
    key: 'elss',
    label: 'ELSS (Tax-Saver) Equity Funds',
    riskLabel: 'Moderate–High',
    typicalHorizon: '5+ years (3-year lock-in)',
    whySuitable: 'Combines diversified equity growth potential with Section 80C eligibility under the old tax regime.',
    watchOut: 'Each investment is locked in for 3 years; compare tax regime rules first.',
  },
};
