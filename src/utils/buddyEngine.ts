import { InvestmentReport, SchemeAnalysis } from '../types/fund';
import { formatDisplayDate, formatNav, formatPercent } from './formatters';

export interface BuddyContextData {
  selectedSchemes: SchemeAnalysis[];
  report: InvestmentReport | null;
}

export interface BuddyReply {
  text: string;
  topicId: string;
  followUps: string[];
}

export const STARTER_PROMPTS = [
  'What is NAV in simple words?',
  'Direct vs Regular plan — what is the difference?',
  'How does a SIP work?',
  'Explain my comparison funds',
  'What do Expense Ratio and CAGR mean?',
  'How do I read my Investment Report?',
];

interface KnowledgeTopic {
  id: string;
  keywords: string[];
  answer: string;
  followUps: string[];
}

const KNOWLEDGE_TOPICS: KnowledgeTopic[] = [
  {
    id: 'mutual_fund_basics',
    keywords: ['what is a mutual fund', 'mutual fund', 'how do mutual funds work', 'beginner', 'start investing'],
    answer:
      'A mutual fund pools money from many investors and uses a professional fund manager to invest it in shares (equity), bonds (debt), or both.\n\nInstead of buying individual stocks yourself, you buy "units" of the fund. When the investments inside grow or fall, your unit price moves too.\n\nNote: Returns are never guaranteed, and FundLens is educational only — not a SEBI-registered advisor.',
    followUps: ['What is NAV in simple words?', 'Equity vs Debt vs Hybrid funds?', 'How does a SIP work?'],
  },
  {
    id: 'nav',
    keywords: ['nav', 'net asset value', 'unit price', 'price of one unit'],
    answer:
      'NAV (Net Asset Value) is simply the price of one unit of a mutual fund.\n\nThink of it like this: if a fund owns ₹100 crore of investments (after costs) and has 1 crore units, the NAV is ₹100.\n\nA lower NAV does NOT mean a fund is "cheaper" or better. What matters is the percentage growth over time and the risk taken.',
    followUps: ['What is CAGR?', 'Explain my comparison funds', 'Direct vs Regular plan — what is the difference?'],
  },
  {
    id: 'sip',
    keywords: ['sip', 'systematic investment', 'monthly investment', 'lumpsum', 'one-time'],
    answer:
      'A SIP (Systematic Investment Plan) means investing a fixed amount regularly — usually every month — instead of putting in a big amount all at once.\n\nWhy beginners like it:\n• It builds a steady saving habit.\n• You buy more units when prices are low and fewer when prices are high (rupee-cost averaging).\n• Try the SIP Calculator page to see hypothetical projections (never guaranteed).',
    followUps: ['What is CAGR?', 'Equity vs Debt vs Hybrid funds?', 'Direct vs Regular plan — what is the difference?'],
  },
  {
    id: 'cagr',
    keywords: ['cagr', 'average yearly growth', 'annualised', 'annualized', 'trailing return', 'return mean'],
    answer:
      'CAGR (Compound Annual Growth Rate) is the smoothed "average yearly growth" of an investment over more than one year.\n\nExample: If ₹1,000 grows to ₹1,331 in 3 years, the CAGR is about 10% per year — even if individual years jumped up and down.\n\nRemember: Past CAGR never guarantees future returns.',
    followUps: ['What is Maximum Drawdown?', 'What is Standard Deviation?', 'Explain my comparison funds'],
  },
  {
    id: 'expense_ratio',
    keywords: ['expense ratio', 'ter', 'annual fee', 'management cost', 'charges', 'fees'],
    answer:
      'Expense Ratio (annual fund management cost) is the yearly percentage fee a fund house charges to run the scheme. It is already adjusted inside the daily NAV you see.\n\nLower is usually better among similar funds because more of your growth stays with you.\n\nImportant: The free AMFI/MFAPI feed used by FundLens does not include expense ratios, so FundLens honestly displays "Not Available" instead of guessing.',
    followUps: ['Direct vs Regular plan — what is the difference?', 'What is AUM?', 'What is NAV in simple words?'],
  },
  {
    id: 'direct_regular',
    keywords: ['direct', 'regular', 'plan difference', 'direct vs regular'],
    answer:
      'Same fund, two ways to buy:\n• Direct Plan: Bought without a distributor commission, so its expense ratio (annual fee) is lower and its NAV tends to be slightly higher over time.\n• Regular Plan: Bought through a distributor or advisor who receives an ongoing commission paid from the fund’s expense ratio.\n\nFundLens keeps both variants separate so you can inspect the exact scheme name and code.',
    followUps: ['Growth vs IDCW — what is the difference?', 'What do Expense Ratio and CAGR mean?'],
  },
  {
    id: 'growth_idcw',
    keywords: ['idcw', 'dividend', 'growth option', 'growth vs idcw', 'payout'],
    answer:
      '• Growth option: Any profits stay inside the fund and compound, reflected in a rising NAV over time.\n• IDCW (Income Distribution cum Capital Withdrawal, formerly Dividend): The fund may occasionally pay out part of the gains/capital to your bank account, reducing the NAV by that amount.\n\nIDCW payouts are never guaranteed and are taxed differently from Growth gains.',
    followUps: ['Direct vs Regular plan — what is the difference?', 'How does a SIP work?'],
  },
  {
    id: 'categories',
    keywords: ['equity', 'debt', 'hybrid', 'liquid', 'index fund', 'small cap', 'mid cap', 'large cap', 'flexi cap', 'elss', 'types of fund', 'category'],
    answer:
      'Three main building blocks:\n• Equity funds (invest in company shares): Higher long-term growth potential, bigger short-term drops. Best for 5+ year goals.\n• Debt funds (invest in bonds/treasury bills): Calmer day-to-day movement, suited for shorter goals (Liquid, Short Duration).\n• Hybrid funds (mix of both): Designed to smooth the ride compared with pure equity.\n\nWithin equity, Large Cap focuses on big established firms, Mid/Small Cap carry steeper swings, and Index funds simply mirror an index like Nifty 50.',
    followUps: ['What is risk appetite?', 'What is Maximum Drawdown?', 'How do I choose using Find My Fund?'],
  },
  {
    id: 'risk_metrics',
    keywords: ['standard deviation', 'volatility', 'fluctuate', 'sharpe', 'drawdown', 'beta', 'risk metric', 'risk mean'],
    answer:
      'Simple meanings for the risk numbers inside FundLens:\n• Standard Deviation (How much returns fluctuate): Higher % means a bumpier ride.\n• Maximum Drawdown (Biggest fall from a previous high): Shows the worst historical drop during the measured period.\n• Sharpe Ratio (Return compared with risk taken): Higher is generally better per unit of fluctuation (FundLens uses a 6.5% risk-free proxy).\n• Beta (Sensitivity vs Nifty 50): ~1 moves roughly with the market; below 1 swings less.',
    followUps: ['Explain my comparison funds', 'What is CAGR?', 'How do I read the Analytics charts?'],
  },
  {
    id: 'risk_appetite',
    keywords: ['risk appetite', 'risk tolerance', 'safe fund', 'best fund', 'which fund should i buy', 'recommend'],
    answer:
      'I cannot tell you to buy or sell a specific fund (FundLens is educational, not a SEBI-registered advisor).\n\nInstead, look at three questions:\n1. When will you need the money? (Horizon)\n2. Could you watch a temporary 15% dip without panicking? (Risk comfort)\n3. Do you already have emergency savings?\n\nTry the Find My Fund questionnaire to see suitable categories and real funds to research.',
    followUps: ['How do I read my Investment Report?', 'Equity vs Debt vs Hybrid funds?', 'What is Maximum Drawdown?'],
  },
  {
    id: 'aum_meta',
    keywords: ['aum', 'fund manager', 'benchmark', 'not available', 'missing data'],
    answer:
      'You will see "Not Available" for Expense Ratio, AUM (Assets Under Management — total money held in a fund), Fund Manager, and official Benchmark.\n\nWhy? Because the free public AMFI/MFAPI feed only supplies scheme metadata and daily NAV history. FundLens deliberately refuses to invent or guess missing numbers.',
    followUps: ['What do Expense Ratio and CAGR mean?', 'How does FundLens calculate returns?'],
  },
  {
    id: 'charts_analytics',
    keywords: ['chart', 'analytics', 'rolling return', 'scatter', 'how to read', 'indexed'],
    answer:
      'On the Analytics page:\n• Performance Line Chart: Shows how ₹100 invested at the start of the period would have moved (makes comparing different NAV prices fair).\n• Return Comparison Bars: Side-by-side 1Y, 3Y, 5Y, and Since Inception returns.\n• Risk vs Return Scatter: Plots bumpiness (left-to-right) against yearly growth (bottom-to-top). Top-left means higher return with lower swings historically.\n• Rolling 1Y Returns: Checks what a 1-year investor experienced across many different start dates (shown only when 2+ years of real data exist).',
    followUps: ['Explain my comparison funds', 'What is Standard Deviation?'],
  },
  {
    id: 'finder_howto',
    keywords: ['find my fund', 'questionnaire', 'how do i choose', 'quiz'],
    answer:
      'Find My Fund asks 7 quick beginner questions (plus 1 optional emergency-savings question), one at a time.\n\nIt uses transparent rules — for example, short time horizons or anytime-liquidity needs never get volatile small/mid-cap funds — and builds a printable Investment Report with up to 3 real schemes to research.',
    followUps: ['How do I read my Investment Report?', 'What is risk appetite?'],
  },
  {
    id: 'sip_calculator_howto',
    keywords: ['calculator', 'use sip', 'step-up', 'estimate'],
    answer:
      'In the SIP Calculator:\n1. Pick your monthly amount in ₹.\n2. Choose a hypothetical expected yearly return (e.g., 10–12% is common for long-term equity illustrations, never guaranteed).\n3. Set your duration in years (optional annual step-up increases your SIP each year).\n\nThe chart separates what you actually put in vs estimated compounding gains.',
    followUps: ['How does a SIP work?', 'What is CAGR?'],
  },
  {
    id: 'disclaimer',
    keywords: ['sebi', 'advice', 'guarantee', 'tax', 'accurate', 'real data', 'source'],
    answer:
      'FundLens pulls live daily NAV history directly from the public AMFI/MFAPI feed (api.mfapi.in). It does NOT promise returns, does NOT give personalised buy/sell recommendations, and is NOT a SEBI-registered investment advisor.\n\nAlways verify expense ratios, exit loads, and tax rules in official scheme documents before investing.',
    followUps: ['What do Expense Ratio and CAGR mean?', 'How do I read my Investment Report?'],
  },
];

function buildComparisonSummary(schemes: SchemeAnalysis[]): BuddyReply {
  if (schemes.length === 0) {
    return {
      text: 'You have not loaded any funds in your comparison basket yet. Visit Explore Funds or Compare Funds, select 2 to 4 schemes, and ask me again — I will read their live NAV and historical stats with you.',
      topicId: 'compare_live',
      followUps: ['How do I choose using Find My Fund?', 'What is NAV in simple words?'],
    };
  }

  const lines = schemes.slice(0, 4).map((s) => {
    const navText = s.latestNav !== null ? `${formatNav(s.latestNav)} (${formatDisplayDate(s.latestNavDate)})` : 'Not Available';
    const r3 = s.returns.threeYear.value !== null ? formatPercent(s.returns.threeYear.value, { decimals: 1, showPlus: true }) : 'Not Available';
    const r1 = s.returns.oneYear.value !== null ? formatPercent(s.returns.oneYear.value, { decimals: 1, showPlus: true }) : 'Not Available';
    const dd = s.risk.maxDrawdown !== null ? `${s.risk.maxDrawdown.toFixed(1)}%` : 'Not Available';
    const sd = s.risk.standardDeviation !== null ? `${s.risk.standardDeviation.toFixed(1)}%` : 'Not Available';
    return `• ${s.schemeName}\n  NAV: ${navText} | 1Y: ${r1} | 3Y CAGR: ${r3} | Fluctuation: ${sd} | Biggest fall: ${dd}`;
  });

  const note =
    schemes.length >= 2
      ? '\nTip: Don’t only compare the highest return! Check the "Biggest fall" (Max Drawdown) and "Fluctuation" (Std Dev) to see which ride feels manageable.'
      : '\nAdd at least one more fund on the Compare Funds page to see side-by-side differences.';

  return {
    text: `Here is a plain-language snapshot of your current live comparison basket (from MFAPI):\n\n${lines.join('\n')}\n${note}`,
    topicId: 'compare_live',
    followUps: ['What is Maximum Drawdown?', 'What is CAGR?', 'Explain my report'],
  };
}

function buildReportSummary(report: InvestmentReport | null): BuddyReply {
  if (!report) {
    return {
      text: 'You haven’t generated an Investment Report yet. Open "Find My Fund", answer 7 short questions, and your personalised educational report will appear with suitable categories and live fund matches.',
      topicId: 'report_live',
      followUps: ['How do I choose using Find My Fund?', 'What is risk appetite?'],
    };
  }

  const catNames = report.suitableCategories.map((c) => c.label).join(', ');
  const safeguard = report.safeguardNotice ? `\n\nImportant note: ${report.safeguardNotice}` : '';

  return {
    text: `Your latest FundLens Investment Report:\n• Profile: ${report.profileLabel}\n• Goal & Horizon: ${report.goalLabel} (${report.durationLabel})\n• Suitable Categories: ${catNames}\n• Main Risk to Watch: ${report.summary.mainRisk}${safeguard}\n\nRemember: The allocation chart and matches are educational illustrations — not guaranteed returns or personalised financial advice.`,
    topicId: 'report_live',
    followUps: ['Explain my comparison funds', 'How does a SIP work?', 'What do Expense Ratio and CAGR mean?'],
  };
}

/**
 * Offline, zero-API-key educational assistant powered by a reliable knowledge base
 * plus live FundLens context (selected comparison funds & generated Investment Report).
 */
export function askFundLensBuddy(
  question: string,
  context: BuddyContextData,
  lastTopicId?: string
): BuddyReply {
  const clean = question.trim().toLowerCase();
  if (!clean) {
    return {
      text: 'Ask me anything about mutual funds, NAV, SIPs, risk metrics, or how to read your FundLens comparison and Investment Report.',
      topicId: 'intro',
      followUps: STARTER_PROMPTS.slice(0, 3),
    };
  }

  // Greeting
  if (/^(hi|hello|hey|namaste|good morning|good evening)\b/.test(clean) && clean.length < 30) {
    return {
      text: 'Hi! I am FundLens Buddy, your calm educational guide to Indian mutual funds. I explain terms in plain English and can walk through the funds you are comparing right now — no jargon, no sales pitches.',
      topicId: 'intro',
      followUps: ['What is NAV in simple words?', 'Explain my comparison funds', 'How do I read my Investment Report?'],
    };
  }

  // Handle "tell me more" / follow-up depth requests
  if (/^(more|tell me more|explain more|why|example|in detail|elaborate)/.test(clean) && lastTopicId) {
    const prevTopic = KNOWLEDGE_TOPICS.find((t) => t.id === lastTopicId);
    if (prevTopic) {
      return {
        text: `Here is a bit more context:\n\n${prevTopic.answer}\n\nWant to see this in action with real data? Open Compare Funds or Analytics to view how live AMFI numbers behave side by side.`,
        topicId: prevTopic.id,
        followUps: prevTopic.followUps,
      };
    }
  }

  // Live app-data queries: Comparison basket
  if (
    /compar(e|ison|ing)|my funds|selected fund|these funds|basket/.test(clean) &&
    !/direct|regular|growth|idcw/.test(clean)
  ) {
    return buildComparisonSummary(context.selectedSchemes);
  }

  // Live app-data queries: Report
  if (/my report|investment report|my profile|shortlist|explain my report/.test(clean)) {
    return buildReportSummary(context.report);
  }

  // Score knowledge base topics by keyword match count
  let bestTopic: KnowledgeTopic | null = null;
  let bestScore = 0;

  for (const topic of KNOWLEDGE_TOPICS) {
    let score = 0;
    for (const kw of topic.keywords) {
      if (clean.includes(kw)) {
        score += kw.includes(' ') ? 3 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic;
    }
  }

  if (bestTopic && bestScore > 0) {
    return {
      text: bestTopic.answer,
      topicId: bestTopic.id,
      followUps: bestTopic.followUps,
    };
  }

  // Helpful fallback
  return {
    text: 'I don’t have a specific answer for that yet, and I never invent fund numbers or give personalised buy/sell advice.\n\nI can help with: NAV, SIPs, CAGR, Expense Ratio, Direct vs Regular, Growth vs IDCW, risk metrics (Std Dev, Sharpe, Drawdown), your live comparison funds, or your Investment Report.',
    topicId: 'fallback',
    followUps: ['What is NAV in simple words?', 'Explain my comparison funds', 'How do I read my Investment Report?'],
  };
}
