import {
  MfApiSchemeResponse,
  NavObservation,
  ReturnMetric,
  RiskMetrics,
  RollingReturnPoint,
  SchemeAnalysis,
  SipCalculationResult,
  SipYearlyRow,
} from '../types/fund';
import { detectExplicitOption, detectExplicitPlan } from './schemeParser';

const MS_PER_DAY = 86_400_000;
export const RISK_FREE_RATE_PCT = 6.5; // 91-day Indian T-Bill proxy (6.50% p.a.)
const MIN_RISK_OBSERVATIONS = 200;

export function parseDdMmYyyyToUtc(dateStr: string): { isoDate: string; timestamp: number } | null {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return null;
  const day = Number(parts[0]);
  const month = Number(parts[1]);
  const year = Number(parts[2]);
  if (
    !Number.isInteger(day) ||
    !Number.isInteger(month) ||
    !Number.isInteger(year) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    year < 1980 ||
    year > 2100
  ) {
    return null;
  }
  const timestamp = Date.UTC(year, month - 1, day);
  const check = new Date(timestamp);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  const isoDate = `${year.toString().padStart(4, '0')}-${month
    .toString()
    .padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
  return { isoDate, timestamp };
}

export function subtractCalendarTime(
  baseTimestamp: number,
  unit: 'months' | 'years',
  amount: number
): number {
  const d = new Date(baseTimestamp);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth();
  const day = d.getUTCDate();

  let targetYear = year;
  let targetMonth = month;
  if (unit === 'years') {
    targetYear -= amount;
  } else {
    targetMonth -= amount;
  }

  // Clamp day to last day of target month (e.g. Feb 29 -> Feb 28)
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDayOfTargetMonth);
  return Date.UTC(targetYear, targetMonth, clampedDay);
}

export function normalizeNavHistory(raw: Array<{ date: string; nav: string }>): NavObservation[] {
  const map = new Map<number, NavObservation>();
  for (const row of raw) {
    const navVal = Number.parseFloat(row.nav);
    if (!Number.isFinite(navVal) || navVal <= 0) continue;
    const parsed = parseDdMmYyyyToUtc(row.date);
    if (!parsed) continue;
    if (!map.has(parsed.timestamp)) {
      map.set(parsed.timestamp, {
        dateStr: row.date,
        isoDate: parsed.isoDate,
        timestamp: parsed.timestamp,
        nav: navVal,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.timestamp - b.timestamp);
}

export function findObservationNearDate(
  history: NavObservation[],
  targetTimestamp: number,
  maxBeforeDays = 14,
  maxAfterDays = 7
): NavObservation | null {
  if (history.length === 0) return null;

  // Binary search for largest index with timestamp <= targetTimestamp
  let lo = 0;
  let hi = history.length - 1;
  let bestLeIdx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (history[mid].timestamp <= targetTimestamp) {
      bestLeIdx = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (bestLeIdx >= 0) {
    const obs = history[bestLeIdx];
    const diffDays = (targetTimestamp - obs.timestamp) / MS_PER_DAY;
    if (diffDays <= maxBeforeDays) {
      return obs;
    }
  }

  // Check slightly after targetTimestamp (in case target falls on weekend near inception)
  const nextIdx = bestLeIdx + 1;
  if (nextIdx < history.length) {
    const obs = history[nextIdx];
    const diffDays = (obs.timestamp - targetTimestamp) / MS_PER_DAY;
    if (diffDays <= maxAfterDays) {
      return obs;
    }
  }

  return null;
}

const EMPTY_RETURN: ReturnMetric = {
  value: null,
  isAnnualized: false,
  startDate: null,
  endDate: null,
  observationDays: null,
};

export function calculateTrailingReturn(
  history: NavObservation[],
  unit: 'months' | 'years',
  amount: number,
  annualize: boolean
): ReturnMetric {
  if (history.length < 2) return EMPTY_RETURN;
  const latest = history[history.length - 1];
  const earliest = history[0];
  const targetTimestamp = subtractCalendarTime(latest.timestamp, unit, amount);

  // Ensure history actually spans back to the target window (allow 10 days holiday tolerance)
  if (earliest.timestamp > targetTimestamp + 10 * MS_PER_DAY) {
    return EMPTY_RETURN;
  }

  const startObs = findObservationNearDate(history, targetTimestamp, 15, 7);
  if (!startObs || startObs.timestamp >= latest.timestamp || startObs.nav <= 0) {
    return EMPTY_RETURN;
  }

  const elapsedDays = (latest.timestamp - startObs.timestamp) / MS_PER_DAY;
  if (elapsedDays < 15) return EMPTY_RETURN;

  const ratio = latest.nav / startObs.nav;
  if (annualize && elapsedDays >= 355) {
    const cagr = (Math.pow(ratio, 365.25 / elapsedDays) - 1) * 100;
    return {
      value: Number.isFinite(cagr) ? cagr : null,
      isAnnualized: true,
      startDate: startObs.dateStr,
      endDate: latest.dateStr,
      observationDays: Math.round(elapsedDays),
    };
  }

  const absPct = (ratio - 1) * 100;
  return {
    value: Number.isFinite(absPct) ? absPct : null,
    isAnnualized: false,
    startDate: startObs.dateStr,
    endDate: latest.dateStr,
    observationDays: Math.round(elapsedDays),
  };
}

export function calculateSinceInceptionReturn(history: NavObservation[]): ReturnMetric {
  if (history.length < 2) return EMPTY_RETURN;
  const earliest = history[0];
  const latest = history[history.length - 1];
  const elapsedDays = (latest.timestamp - earliest.timestamp) / MS_PER_DAY;

  if (elapsedDays < 30 || earliest.nav <= 0) return EMPTY_RETURN;

  const ratio = latest.nav / earliest.nav;
  if (elapsedDays >= 365) {
    const cagr = (Math.pow(ratio, 365.25 / elapsedDays) - 1) * 100;
    return {
      value: Number.isFinite(cagr) ? cagr : null,
      isAnnualized: true,
      startDate: earliest.dateStr,
      endDate: latest.dateStr,
      observationDays: Math.round(elapsedDays),
    };
  }

  const absPct = (ratio - 1) * 100;
  return {
    value: Number.isFinite(absPct) ? absPct : null,
    isAnnualized: false,
    startDate: earliest.dateStr,
    endDate: latest.dateStr,
    observationDays: Math.round(elapsedDays),
  };
}

export function calculateRiskMetrics(history: NavObservation[]): RiskMetrics {
  if (history.length < MIN_RISK_OBSERVATIONS + 1) {
    return {
      standardDeviation: null,
      sharpeRatio: null,
      maxDrawdown: null,
      maxDrawdownPeakDate: null,
      maxDrawdownTroughDate: null,
      observationCount: Math.max(0, history.length - 1),
      windowLabel: 'Insufficient history',
      insufficientHistoryReason: `Requires at least ${MIN_RISK_OBSERVATIONS} daily NAV observations (${Math.max(
        0,
        history.length - 1
      )} available).`,
    };
  }

  const latest = history[history.length - 1];
  const threeYearsAgo = subtractCalendarTime(latest.timestamp, 'years', 3);
  const windowObs = history.filter((obs) => obs.timestamp >= threeYearsAgo);
  const effectiveObs = windowObs.length >= MIN_RISK_OBSERVATIONS + 1 ? windowObs : history;

  const dailyReturns: number[] = [];
  for (let i = 1; i < effectiveObs.length; i++) {
    const prev = effectiveObs[i - 1];
    const curr = effectiveObs[i];
    const gapDays = (curr.timestamp - prev.timestamp) / MS_PER_DAY;
    // Skip anomalous long data gaps (> 20 days) when computing daily return std dev
    if (gapDays > 0 && gapDays <= 20 && prev.nav > 0) {
      dailyReturns.push((curr.nav - prev.nav) / prev.nav);
    }
  }

  if (dailyReturns.length < MIN_RISK_OBSERVATIONS) {
    return {
      standardDeviation: null,
      sharpeRatio: null,
      maxDrawdown: null,
      maxDrawdownPeakDate: null,
      maxDrawdownTroughDate: null,
      observationCount: dailyReturns.length,
      windowLabel: 'Insufficient contiguous history',
      insufficientHistoryReason: `Only ${dailyReturns.length} contiguous daily return observations available (minimum ${MIN_RISK_OBSERVATIONS} required).`,
    };
  }

  const mean = dailyReturns.reduce((acc, r) => acc + r, 0) / dailyReturns.length;
  const variance =
    dailyReturns.reduce((acc, r) => acc + Math.pow(r - mean, 2), 0) / (dailyReturns.length - 1);
  const dailyStdDev = Math.sqrt(variance);
  const annualizedStdDev = dailyStdDev * Math.sqrt(252) * 100;

  // Annualized geometric return over the exact risk window
  const firstObs = effectiveObs[0];
  const lastObs = effectiveObs[effectiveObs.length - 1];
  const windowDays = (lastObs.timestamp - firstObs.timestamp) / MS_PER_DAY;
  let sharpeRatio: number | null = null;
  if (windowDays >= 270 && firstObs.nav > 0 && annualizedStdDev > 0.05) {
    const windowAnnualReturnPct =
      (Math.pow(lastObs.nav / firstObs.nav, 365.25 / windowDays) - 1) * 100;
    sharpeRatio = (windowAnnualReturnPct - RISK_FREE_RATE_PCT) / annualizedStdDev;
  }

  // Maximum Drawdown across the effective window
  let peakNav = effectiveObs[0].nav;
  let peakDate = effectiveObs[0].dateStr;
  let maxDrawdown = 0;
  let ddPeakDate: string | null = null;
  let ddTroughDate: string | null = null;

  for (const obs of effectiveObs) {
    if (obs.nav > peakNav) {
      peakNav = obs.nav;
      peakDate = obs.dateStr;
    }
    const drawdownPct = ((obs.nav - peakNav) / peakNav) * 100;
    if (drawdownPct < maxDrawdown) {
      maxDrawdown = drawdownPct;
      ddPeakDate = peakDate;
      ddTroughDate = obs.dateStr;
    }
  }

  const spanYears = (windowDays / 365.25).toFixed(1);
  const windowLabel =
    windowObs.length >= MIN_RISK_OBSERVATIONS + 1
      ? `3Y trailing (${dailyReturns.length} daily obs)`
      : `${spanYears}Y available (${dailyReturns.length} daily obs)`;

  return {
    standardDeviation: Number.isFinite(annualizedStdDev) ? annualizedStdDev : null,
    sharpeRatio: sharpeRatio !== null && Number.isFinite(sharpeRatio) ? sharpeRatio : null,
    maxDrawdown: Number.isFinite(maxDrawdown) ? maxDrawdown : null,
    maxDrawdownPeakDate: ddPeakDate,
    maxDrawdownTroughDate: ddTroughDate,
    observationCount: dailyReturns.length,
    windowLabel,
    insufficientHistoryReason: null,
  };
}

export function calculateProxyBeta(
  fundHistory: NavObservation[],
  benchmarkHistory: NavObservation[]
): { beta: number | null; pairCount: number } {
  if (fundHistory.length < MIN_RISK_OBSERVATIONS || benchmarkHistory.length < MIN_RISK_OBSERVATIONS) {
    return { beta: null, pairCount: 0 };
  }

  const latestFund = fundHistory[fundHistory.length - 1];
  const cutoff = subtractCalendarTime(latestFund.timestamp, 'years', 3);

  const benchMap = new Map<string, number>();
  for (const obs of benchmarkHistory) {
    if (obs.timestamp >= cutoff) {
      benchMap.set(obs.isoDate, obs.nav);
    }
  }

  const aligned: Array<{ timestamp: number; fundNav: number; benchNav: number }> = [];
  for (const obs of fundHistory) {
    if (obs.timestamp >= cutoff) {
      const bNav = benchMap.get(obs.isoDate);
      if (bNav !== undefined && bNav > 0 && obs.nav > 0) {
        aligned.push({ timestamp: obs.timestamp, fundNav: obs.nav, benchNav: bNav });
      }
    }
  }

  const fundRet: number[] = [];
  const benchRet: number[] = [];
  for (let i = 1; i < aligned.length; i++) {
    const gapDays = (aligned[i].timestamp - aligned[i - 1].timestamp) / MS_PER_DAY;
    if (gapDays > 0 && gapDays <= 10) {
      fundRet.push((aligned[i].fundNav - aligned[i - 1].fundNav) / aligned[i - 1].fundNav);
      benchRet.push((aligned[i].benchNav - aligned[i - 1].benchNav) / aligned[i - 1].benchNav);
    }
  }

  if (fundRet.length < MIN_RISK_OBSERVATIONS) {
    return { beta: null, pairCount: fundRet.length };
  }

  const meanF = fundRet.reduce((a, b) => a + b, 0) / fundRet.length;
  const meanB = benchRet.reduce((a, b) => a + b, 0) / benchRet.length;

  let cov = 0;
  let varB = 0;
  for (let i = 0; i < fundRet.length; i++) {
    const df = fundRet[i] - meanF;
    const db = benchRet[i] - meanB;
    cov += df * db;
    varB += db * db;
  }

  if (varB <= 0) return { beta: null, pairCount: fundRet.length };
  const beta = cov / varB;
  return {
    beta: Number.isFinite(beta) ? beta : null,
    pairCount: fundRet.length,
  };
}

export function buildSchemeAnalysis(
  raw: MfApiSchemeResponse,
  options: { isDemoData?: boolean; sourceName?: string } = {}
): SchemeAnalysis {
  const history = normalizeNavHistory(raw.data || []);
  const latest = history.length > 0 ? history[history.length - 1] : null;
  const previous = history.length > 1 ? history[history.length - 2] : null;
  const earliest = history.length > 0 ? history[0] : null;

  const dayChangePct =
    latest && previous && previous.nav > 0
      ? ((latest.nav - previous.nav) / previous.nav) * 100
      : null;

  const schemeName = raw.meta?.scheme_name || `Scheme ${raw.meta?.scheme_code || ''}`;
  const isinGrowth = raw.meta?.isin_growth ?? null;
  const isinDiv = raw.meta?.isin_div_reinvestment ?? null;

  return {
    schemeCode: raw.meta.scheme_code,
    schemeName,
    amc: raw.meta.fund_house || 'Not Available',
    category: raw.meta.scheme_category || 'Not Available',
    schemeType: raw.meta.scheme_type || 'Not Available',
    plan: detectExplicitPlan(schemeName),
    option: detectExplicitOption(schemeName, isinGrowth, isinDiv),
    isinGrowth,
    isinDivReinvestment: isinDiv,
    latestNav: latest ? latest.nav : null,
    latestNavDate: latest ? latest.dateStr : null,
    previousNav: previous ? previous.nav : null,
    dayChangePct: dayChangePct !== null && Number.isFinite(dayChangePct) ? dayChangePct : null,
    inceptionDate: earliest ? earliest.dateStr : null,
    lastFetchedAt: new Date().toISOString(),
    sourceName: options.sourceName || 'MFAPI (api.mfapi.in / AMFI NAV Feed)',
    isDemoData: Boolean(options.isDemoData),
    navHistory: history,
    returns: {
      oneMonth: calculateTrailingReturn(history, 'months', 1, false),
      sixMonth: calculateTrailingReturn(history, 'months', 6, false),
      oneYear: calculateTrailingReturn(history, 'years', 1, true),
      threeYear: calculateTrailingReturn(history, 'years', 3, true),
      fiveYear: calculateTrailingReturn(history, 'years', 5, true),
      sinceInception: calculateSinceInceptionReturn(history),
    },
    risk: calculateRiskMetrics(history),
    // Never invent metadata not returned by MFAPI
    expenseRatio: null,
    aum: null,
    fundManager: null,
    benchmark: null,
  };
}

export function calculateSip(
  monthlyInvestment: number,
  annualReturnRate: number,
  years: number,
  stepUpPercent = 0
): SipCalculationResult {
  const P = Math.max(0, monthlyInvestment);
  const r = Math.max(0, annualReturnRate);
  const Y = Math.max(1, Math.min(50, Math.round(years)));
  const stepUp = Math.max(0, Math.min(50, stepUpPercent));

  const monthlyRate = r / 12 / 100;
  const yearlyBreakdown: SipYearlyRow[] = [];

  if (stepUp === 0) {
    // Exact closed-form monthly SIP formula: FV = P * [((1 + i)^n - 1) / i] * (1 + i)
    for (let yr = 1; yr <= Y; yr++) {
      const n = yr * 12;
      const investedAmount = P * n;
      const estimatedValue =
        monthlyRate === 0
          ? investedAmount
          : P * ((Math.pow(1 + monthlyRate, n) - 1) / monthlyRate) * (1 + monthlyRate);
      yearlyBreakdown.push({
        year: yr,
        investedAmount,
        estimatedValue,
        estimatedGain: estimatedValue - investedAmount,
      });
    }
  } else {
    let runningValue = 0;
    let totalInvested = 0;
    let currentMonthly = P;
    for (let yr = 1; yr <= Y; yr++) {
      for (let m = 0; m < 12; m++) {
        totalInvested += currentMonthly;
        runningValue = (runningValue + currentMonthly) * (1 + monthlyRate);
      }
      yearlyBreakdown.push({
        year: yr,
        investedAmount: totalInvested,
        estimatedValue: runningValue,
        estimatedGain: runningValue - totalInvested,
      });
      currentMonthly = currentMonthly * (1 + stepUp / 100);
    }
  }

  const finalRow = yearlyBreakdown[yearlyBreakdown.length - 1];
  const totalInvested = finalRow ? finalRow.investedAmount : 0;
  const estimatedValue = finalRow ? finalRow.estimatedValue : 0;
  const estimatedGains = estimatedValue - totalInvested;
  const wealthMultiplier = totalInvested > 0 ? estimatedValue / totalInvested : 0;

  return {
    monthlyInvestment: P,
    annualReturnRate: r,
    years: Y,
    stepUpPercent: stepUp,
    totalInvested,
    estimatedValue,
    estimatedGains,
    wealthMultiplier,
    yearlyBreakdown,
  };
}

/**
 * Computes rolling 1-year trailing returns from real historical NAV observations.
 * Returns an empty array unless the scheme has roughly 2+ years of history so the
 * rolling chart is never misleading on short histories.
 */
export function calculateRollingOneYearReturns(
  history: NavObservation[],
  maxPoints = 90
): RollingReturnPoint[] {
  if (history.length < 360) return [];
  const earliest = history[0];
  const latest = history[history.length - 1];
  const totalSpanDays = (latest.timestamp - earliest.timestamp) / MS_PER_DAY;
  if (totalSpanDays < 700) return [];

  const minEndTimestamp = earliest.timestamp + 365 * MS_PER_DAY;
  const eligibleIndices: number[] = [];
  for (let i = 0; i < history.length; i++) {
    if (history[i].timestamp >= minEndTimestamp) {
      eligibleIndices.push(i);
    }
  }
  if (eligibleIndices.length < 20) return [];

  // Sample evenly across the eligible history window, always keeping the latest point
  const step = Math.max(1, Math.floor(eligibleIndices.length / maxPoints));
  const sampled: number[] = [];
  for (let i = 0; i < eligibleIndices.length; i += step) {
    sampled.push(eligibleIndices[i]);
  }
  const lastEligible = eligibleIndices[eligibleIndices.length - 1];
  if (sampled[sampled.length - 1] !== lastEligible) {
    sampled.push(lastEligible);
  }

  const points: RollingReturnPoint[] = [];
  for (const idx of sampled) {
    const endObs = history[idx];
    const targetStartTs = subtractCalendarTime(endObs.timestamp, 'years', 1);
    const startObs = findObservationNearDate(history, targetStartTs, 15, 7);
    if (!startObs || startObs.nav <= 0 || startObs.timestamp >= endObs.timestamp) continue;
    const elapsedDays = (endObs.timestamp - startObs.timestamp) / MS_PER_DAY;
    if (elapsedDays < 340) continue;
    const annualized = (Math.pow(endObs.nav / startObs.nav, 365.25 / elapsedDays) - 1) * 100;
    if (!Number.isFinite(annualized)) continue;
    points.push({
      isoDate: endObs.isoDate,
      dateStr: endObs.dateStr,
      timestamp: endObs.timestamp,
      value: annualized,
    });
  }

  return points;
}

