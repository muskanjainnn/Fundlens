import { MfSchemeIndexItem, OptionType, ParsedSchemeIndexItem, PlanType } from '../types/fund';

/**
 * Extracts plan type ONLY when explicitly stated in the API schemeName.
 * Never guesses missing plan types.
 */
export function detectExplicitPlan(schemeName: string): PlanType {
  if (/\bdirect\b/i.test(schemeName)) return 'Direct';
  if (/\bregular\b/i.test(schemeName)) return 'Regular';
  return 'Unspecified';
}

/**
 * Extracts option type ONLY when explicitly stated in the API schemeName or ISIN fields.
 * Never guesses missing option types.
 */
export function detectExplicitOption(
  schemeName: string,
  isinGrowth: string | null,
  isinDiv: string | null
): OptionType {
  const lower = schemeName.toLowerCase();
  if (
    /\b(idcw|dividend|div\b|payout|reinvest|monthly div|quarterly div|annual div|weekly div|daily div)/i.test(
      lower
    )
  ) {
    return 'IDCW';
  }
  if (/\bbonus\b/i.test(lower)) {
    return 'Bonus';
  }
  if (/\bgrowth\b/i.test(lower) || (isinGrowth && !isinDiv)) {
    return 'Growth';
  }
  if (isinDiv && !isinGrowth) {
    return 'IDCW';
  }
  return 'Other';
}

/**
 * Maps raw list/search items from /mf or /mf/search WITHOUT guessing AMC or category.
 * Real fund_house and scheme_category are populated only from GET /mf/{schemeCode}.
 */
export function parseSchemeIndexItem(
  item: MfSchemeIndexItem,
  resolvedMeta?: { fundHouse: string | null; category: string | null }
): ParsedSchemeIndexItem {
  const isinGrowth = item.isinGrowth ?? null;
  const isinDivReinvestment = item.isinDivReinvestment ?? null;

  return {
    schemeCode: item.schemeCode,
    schemeName: item.schemeName,
    isinGrowth,
    isinDivReinvestment,
    amc: resolvedMeta?.fundHouse ?? null,
    category: resolvedMeta?.category ?? null,
    plan: detectExplicitPlan(item.schemeName),
    option: detectExplicitOption(item.schemeName, isinGrowth, isinDivReinvestment),
  };
}

/**
 * Appends new scheme rows while preventing duplicate schemeCode entries.
 */
export function mergeUniqueSchemes(
  existing: ParsedSchemeIndexItem[],
  incoming: ParsedSchemeIndexItem[]
): { merged: ParsedSchemeIndexItem[]; addedCount: number } {
  const seen = new Set<number>(existing.map((s) => s.schemeCode));
  const merged = [...existing];
  let addedCount = 0;

  for (const item of incoming) {
    if (!seen.has(item.schemeCode)) {
      seen.add(item.schemeCode);
      merged.push(item);
      addedCount += 1;
    }
  }

  return { merged, addedCount };
}
