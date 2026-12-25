import { CATEGORY_INFO, VERIFIED_CANDIDATES } from '../data/finderCatalog';
import {
  AllocationSlice,
  FinderAnswers,
  FundCategoryKey,
  InvestmentDuration,
  InvestmentGoal,
  InvestmentMethod,
  InvestmentReport,
  InvestorProfileLabel,
  ReportCandidateMatch,
} from '../types/fund';
import { formatINR } from './formatters';

export const DEFAULT_FINDER_ANSWERS: FinderAnswers = {
  amountBand: '5k_25k',
  method: 'sip',
  goal: 'wealth',
  duration: '5_7y',
  riskComfort: 'moderate',
  lossReaction: 'monitor',
  liquidityNeed: 'several_years',
  emergencySavings: 'skip',
};

export function getAmountBandLabel(answers: FinderAnswers): string {
  switch (answers.amountBand) {
    case 'below_5k':
      return 'Below ₹5,000';
    case '5k_25k':
      return '₹5,000 – ₹25,000';
    case '25k_1l':
      return '₹25,000 – ₹1 lakh';
    case '1l_5l':
      return '₹1 lakh – ₹5 lakh';
    case 'above_5l':
      return 'Above ₹5 lakh';
    case 'custom':
      return answers.customAmountInr && answers.customAmountInr > 0
        ? formatINR(answers.customAmountInr)
        : 'Custom amount';
  }
}

export function getMethodLabel(method: InvestmentMethod): string {
  switch (method) {
    case 'sip':
      return 'Monthly SIP (Systematic Investment Plan)';
    case 'lumpsum':
      return 'One-time investment (Lumpsum)';
    case 'both':
      return 'Both / Not sure yet';
  }
}

export function getGoalLabel(goal: InvestmentGoal): string {
  switch (goal) {
    case 'wealth':
      return 'Building long-term wealth';
    case 'big_purchase':
      return 'Saving for a big purchase';
    case 'short_term':
      return 'Short-term financial goal';
    case 'retirement':
      return 'Retirement planning';
    case 'regular_income':
      return 'Creating a regular income';
    case 'learning':
      return 'Exploring mutual funds / learning to invest';
  }
}

export function getDurationLabel(duration: InvestmentDuration): string {
  switch (duration) {
    case 'lt_1y':
      return 'Less than 1 year';
    case '1_3y':
      return '1 – 3 years';
    case '3_5y':
      return '3 – 5 years';
    case '5_7y':
      return '5 – 7 years';
    case 'gt_7y':
      return 'More than 7 years';
  }
}

export function getRiskComfortLabel(risk: FinderAnswers['riskComfort']): string {
  switch (risk) {
    case 'low':
      return 'Low risk (prefer steadier value)';
    case 'moderate':
      return 'Moderate risk (comfortable with balanced swings)';
    case 'high':
      return 'High risk (okay with larger short-term dips)';
  }
}

/**
 * Deterministic, transparent matching engine.
 * Safeguards strictly prevent short horizons or anytime-liquidity needs from receiving
 * volatile equity funds, and ensure long horizons alone never force a high-risk profile.
 */
export function generateInvestmentReport(answers: FinderAnswers): InvestmentReport {
  // 1. Score risk comfort (0..100) using transparent weighted factors
  let score = 50;

  const durationPts: Record<InvestmentDuration, number> = {
    lt_1y: -35,
    '1_3y': -22,
    '3_5y': 0,
    '5_7y': 14,
    gt_7y: 22,
  };
  score += durationPts[answers.duration];

  const riskPts: Record<FinderAnswers['riskComfort'], number> = {
    low: -28,
    moderate: 2,
    high: 22,
  };
  score += riskPts[answers.riskComfort];

  const reactionPts: Record<FinderAnswers['lossReaction'], number> = {
    withdraw: -24,
    monitor: 0,
    stay: 16,
  };
  score += reactionPts[answers.lossReaction];

  const liquidityPts: Record<FinderAnswers['liquidityNeed'], number> = {
    anytime: -35,
    '1_3y': -16,
    several_years: 10,
  };
  score += liquidityPts[answers.liquidityNeed];

  if (answers.goal === 'short_term') score -= 18;
  if (answers.goal === 'regular_income') score -= 12;
  if (answers.goal === 'retirement' || answers.goal === 'wealth') score += 5;

  // Optional emergency savings nudge — gentle caution if not yet built
  if (answers.emergencySavings === 'not_yet') {
    score -= 10;
  } else if (answers.emergencySavings === 'building') {
    score -= 4;
  }

  score = Math.max(5, Math.min(95, Math.round(score)));

  // 2. Hard safety caps so short horizon / high liquidity / low comfort never map to aggressive equity
  const isVeryShort = answers.duration === 'lt_1y' || answers.liquidityNeed === 'anytime';
  const isShort = answers.duration === '1_3y' || answers.liquidityNeed === '1_3y' || answers.goal === 'short_term';
  const isLowTolerance = answers.riskComfort === 'low' || answers.lossReaction === 'withdraw';

  let profileLabel: InvestorProfileLabel;
  if (isVeryShort || score < 32) {
    profileLabel = 'Conservative';
  } else if (isShort || isLowTolerance || score < 50) {
    profileLabel = 'Moderate';
  } else if (score < 74) {
    profileLabel = 'Balanced';
  } else {
    profileLabel = 'Growth-oriented';
  }

  let safeguardNotice: string | null = null;
  if (isVeryShort) {
    safeguardNotice =
      'Because you may need this money within a year or at any time, FundLens has excluded volatile equity funds and focused strictly on liquid and ultra-short debt options.';
  } else if (isShort) {
    safeguardNotice =
      'With a 1–3 year need or shorter goal, equity markets can drop right when you need your money. Shortlisted categories focus on stability and gentle hybrid blends rather than pure mid/small-cap funds.';
  } else if (answers.riskComfort === 'low' && (answers.duration === '5_7y' || answers.duration === 'gt_7y')) {
    safeguardNotice =
      'Even though your time horizon is long, your comfort with fluctuations is low. FundLens respects that preference and avoids aggressive mid/small-cap recommendations.';
  } else if (answers.emergencySavings === 'not_yet') {
    safeguardNotice =
      'You mentioned emergency savings are not in place yet. Many beginners first build 3–6 months of living expenses in a safe, liquid option before taking stock-market risk.';
  }

  // 3. Determine suitable categories strictly by profile + horizon + liquidity
  let categoryKeys: FundCategoryKey[];
  let allocation: AllocationSlice[];
  let mainRisk: string;

  if (isVeryShort) {
    categoryKeys = ['liquid', 'short_duration'];
    allocation = [
      {
        label: 'Liquid Funds',
        percent: 75,
        color: '#0F766E',
        description: 'Easily accessible core reserve with very low day-to-day fluctuation.',
      },
      {
        label: 'Ultra Short / Short-Term Debt',
        percent: 25,
        color: '#142636',
        description: 'Slightly longer debt option for money likely untouched for 6–12 months.',
      },
    ];
    mainRisk = 'Modest returns that may trail inflation over long periods, plus minor interest-rate movements.';
  } else if (profileLabel === 'Conservative') {
    categoryKeys = ['liquid', 'short_duration', 'conservative_hybrid'];
    allocation = [
      {
        label: 'Short-Duration Debt',
        percent: 50,
        color: '#0F766E',
        description: 'Stability-focused debt anchor for shorter goals.',
      },
      {
        label: 'Liquid Funds',
        percent: 30,
        color: '#3B82A0',
        description: 'Quick-access buffer for unexpected cash needs.',
      },
      {
        label: 'Conservative Hybrid',
        percent: 20,
        color: '#1F7A52',
        description: 'Small equity sleeve only if staying invested beyond 2–3 years.',
      },
    ];
    mainRisk = 'Interest-rate shifts and small dips in the hybrid portion during weak equity months.';
  } else if (profileLabel === 'Moderate') {
    categoryKeys = isShort
      ? ['short_duration', 'conservative_hybrid', 'liquid']
      : ['conservative_hybrid', 'balanced_advantage', 'index_nifty50'];
    allocation = isShort
      ? [
          {
            label: 'Short-Duration Debt',
            percent: 55,
            color: '#0F766E',
            description: 'Helps protect principal for goals 1–3 years away.',
          },
          {
            label: 'Conservative Hybrid',
            percent: 30,
            color: '#1F7A52',
            description: 'Adds a modest growth cushion with lower equity weight.',
          },
          {
            label: 'Liquid Funds',
            percent: 15,
            color: '#3B82A0',
            description: 'Accessible reserve to avoid selling during a dip.',
          },
        ]
      : [
          {
            label: 'Conservative Hybrid',
            percent: 45,
            color: '#0F766E',
            description: 'Debt-first mix to keep portfolio swings manageable.',
          },
          {
            label: 'Balanced Advantage',
            percent: 35,
            color: '#1F7A52',
            description: 'Automatically adjusts equity and debt exposure.',
          },
          {
            label: 'Large Cap / Index Equity',
            percent: 20,
            color: '#142636',
            description: 'Modest long-term growth exposure for 5+ year portions.',
          },
        ];
    mainRisk = 'Short-term price dips in equity/hybrid portions if withdrawn earlier than planned.';
  } else if (profileLabel === 'Balanced') {
    categoryKeys =
      answers.goal === 'learning'
        ? ['index_nifty50', 'balanced_advantage', 'flexi_cap']
        : ['balanced_advantage', 'flexi_cap', 'index_nifty50'];
    allocation = [
      {
        label: 'Core Large Cap / Index / Flexi Cap',
        percent: 50,
        color: '#0F766E',
        description: 'Broad, diversified equity core for 5+ year compounding.',
      },
      {
        label: 'Hybrid / Balanced Advantage',
        percent: 30,
        color: '#1F7A52',
        description: 'Helps soften sharp market drops inside one blended category.',
      },
      {
        label: 'Short-Term Debt / Liquid Buffer',
        percent: 20,
        color: '#142636',
        description: 'Provides stability and reduces pressure to sell equities in a downturn.',
      },
    ];
    mainRisk = 'Temporary falls of 15–25% during broader stock-market corrections.';
  } else {
    // Growth-oriented (only reachable with longer horizon, no anytime liquidity need, comfortable with volatility)
    categoryKeys =
      answers.duration === 'gt_7y'
        ? ['flexi_cap', 'index_nifty50', 'mid_cap']
        : ['flexi_cap', 'large_cap', 'aggressive_hybrid'];
    allocation = [
      {
        label: 'Flexi Cap / Large Cap Core',
        percent: 55,
        color: '#0F766E',
        description: 'Diversified anchor across established and adaptable businesses.',
      },
      {
        label: answers.duration === 'gt_7y' ? 'Mid / Growth Equity' : 'Index / Aggressive Hybrid',
        percent: 30,
        color: '#1F7A52',
        description: 'Longer-term growth sleeve suited for staying invested through full cycles.',
      },
      {
        label: 'Liquid / Debt Cushion',
        percent: 15,
        color: '#142636',
        description: 'Optional calmer reserve to stay disciplined during steep market falls.',
      },
    ];
    mainRisk = 'Substantial market swings (20–35%+ drawdowns in mid/small-cap cycles) requiring strong patience.';
  }

  // Note: If the user chose regular income + long horizon, ensure conservative_hybrid / balanced_advantage appears
  if (answers.goal === 'regular_income' && !isVeryShort && !categoryKeys.includes('conservative_hybrid')) {
    categoryKeys = ['conservative_hybrid', 'balanced_advantage', 'short_duration'];
  }

  // 4. Select up to 3 verified real mutual fund candidates (never ranking purely by highest returns)
  const slotLabels: Array<ReportCandidateMatch['slotLabel']> = [
    'Best Match',
    'Alternative Match',
    'Another Option to Explore',
  ];

  const pickedCodes = new Set<number>();
  const matches: ReportCandidateMatch[] = [];

  for (let i = 0; i < categoryKeys.length && matches.length < 3; i++) {
    const catKey = categoryKeys[i];
    const pool = VERIFIED_CANDIDATES.filter((c) => c.categoryKey === catKey && !pickedCodes.has(c.schemeCode));
    if (pool.length === 0) continue;
    const candidate = pool[0];
    pickedCodes.add(candidate.schemeCode);

    const criteria: string[] = [];
    if (isVeryShort || isShort) {
      criteria.push(`Matches ${getDurationLabel(answers.duration)} horizon without heavy equity risk`);
    } else {
      criteria.push(`Fits ${getDurationLabel(answers.duration)} investment horizon`);
    }
    criteria.push(`Aligned with ${profileLabel.toLowerCase()} fluctuation comfort`);
    if (answers.liquidityNeed === 'anytime' && candidate.liquidityFriendly) {
      criteria.push('High short-term liquidity suitability');
    } else {
      criteria.push('Direct Plan – Growth variant for transparent comparison');
    }

    const baseMatchScore = Math.max(72, Math.min(94, 92 - i * 6 + (isLowTolerance && candidate.expectedRiskLabel === 'Low' ? 2 : 0)));

    matches.push({
      slotLabel: slotLabels[matches.length],
      schemeCode: candidate.schemeCode,
      categoryKey: catKey,
      categoryDisplay: CATEGORY_INFO[catKey].label,
      expectedRiskLabel: candidate.expectedRiskLabel,
      matchScore: baseMatchScore,
      matchCriteria: criteria,
      whyShortlisted: candidate.styleNote,
      thingsToConsider: [
        candidate.consideration,
        'Review actual historical ups and downs (drawdown) in the Compare page before deciding.',
      ],
    });
  }

  // If only 2 categories (e.g. very short horizon), offer a second verified Liquid option as Slot 3
  if (matches.length < 3) {
    const extraPool = VERIFIED_CANDIDATES.filter(
      (c) => categoryKeys.includes(c.categoryKey) && !pickedCodes.has(c.schemeCode)
    );
    for (const candidate of extraPool) {
      if (matches.length >= 3) break;
      pickedCodes.add(candidate.schemeCode);
      matches.push({
        slotLabel: slotLabels[matches.length],
        schemeCode: candidate.schemeCode,
        categoryKey: candidate.categoryKey,
        categoryDisplay: CATEGORY_INFO[candidate.categoryKey].label,
        expectedRiskLabel: candidate.expectedRiskLabel,
        matchScore: Math.max(70, 86 - matches.length * 4),
        matchCriteria: [
          `Fits ${getDurationLabel(answers.duration)} horizon`,
          'Different AMC to compare consistency side by side',
        ],
        whyShortlisted: candidate.styleNote,
        thingsToConsider: [
          candidate.consideration,
          'Compare NAV history and risk stability alongside your top match.',
        ],
      });
    }
  }

  const profileExplanations: Record<InvestorProfileLabel, string> = {
    Conservative:
      'Your answers prioritise protecting your money and keeping access simple over chasing higher returns. Calmer debt-oriented categories fit this stage best.',
    Moderate:
      'You prefer a steadier journey where growth potential is balanced with caution. Blends of debt and measured equity help reduce sharp emotional swings.',
    Balanced:
      'You have enough time and patience to ride out normal market dips while still valuing diversification. Combining core equity with calmer options supports steady progress.',
    'Growth-oriented':
      'Your longer horizon and comfort with short-term fluctuations allow room for diversified equity categories. Staying disciplined through market falls matters more than timing highs.',
  };

  const horizonFit = isVeryShort
    ? 'With less than 1 year (or money needed anytime), keeping price swings tiny is far more important than squeezing out extra return.'
    : isShort
    ? 'A 1–3 year horizon is too short to rely on stock markets recovering from a sharp dip, so debt and conservative hybrid categories take the lead.'
    : answers.duration === '3_5y'
    ? 'A 3–5 year window can handle measured equity exposure, making balanced hybrid and steady core funds easier to hold comfortably.'
    : 'A 5+ year horizon gives compounding time to work and helps absorb normal market ups and downs along the way.';

  const riskComfortFit =
    answers.lossReaction === 'withdraw'
      ? 'Since a temporary 15% drop would make you want to withdraw, calmer categories reduce the chance of locking in a loss during a nervous moment.'
      : answers.lossReaction === 'monitor'
      ? 'You prefer to wait and monitor dips rather than react hastily, which pairs well with diversified, balanced categories.'
      : 'Being comfortable staying invested through a 15% temporary dip helps you ride out equity cycles instead of exiting at lows.';

  const understandBeforeInvesting = [
    'Past returns show what happened before — they do not guarantee what a fund will earn next.',
    answers.method === 'sip'
      ? 'With a monthly SIP, your money buys more units when prices dip and fewer when prices rise.'
      : 'With a one-time lumpsum, entering during a calm market or staggering across months reduces timing risk.',
    'Expense ratio (annual fee) and exit loads are charged by the AMC and are not supplied by the free MFAPI NAV feed — check the fund’s official factsheet or SID before investing.',
    'Mutual fund taxation depends on fund category (equity vs debt) and holding period under current Indian tax rules.',
  ];

  const whatCouldMakeUnsuitable = [
    'You suddenly need this money much earlier than the horizon selected above.',
    'You do not yet have a separate emergency fund for unexpected medical or family expenses.',
    answers.goal === 'regular_income'
      ? 'You rely on guaranteed fixed monthly payouts — mutual fund returns and IDCW payouts fluctuate and are never guaranteed.'
      : 'Seeing a temporary drop in value would cause you to stop investing or withdraw at a loss.',
  ];

  const suitableCategories = categoryKeys.map((k) => CATEGORY_INFO[k]);

  return {
    generatedAt: new Date().toISOString(),
    answers,
    amountLabel: getAmountBandLabel(answers),
    methodLabel: getMethodLabel(answers.method),
    goalLabel: getGoalLabel(answers.goal),
    durationLabel: getDurationLabel(answers.duration),
    riskComfortLabel: getRiskComfortLabel(answers.riskComfort),
    profileLabel,
    profileScore: score,
    profileExplanation: profileExplanations[profileLabel],
    safeguardNotice,
    suitableCategories,
    matches,
    explanation: {
      horizonFit,
      riskComfortFit,
      understandBeforeInvesting,
      whatCouldMakeUnsuitable,
    },
    allocation,
    summary: {
      topCategory: suitableCategories[0]?.label || 'Liquid Funds',
      mainRisk,
      nextStep:
        'Use the buttons below to compare the shortlisted funds side by side, inspect each fund’s live NAV history, or test monthly projections in the SIP Calculator.',
    },
  };
}
