import {
  MfApiSchemeResponse,
  MfBrowsePageResult,
  MfSchemeIndexItem,
  MfSearchResult,
  ParsedSchemeIndexItem,
  SchemeAnalysis,
} from '../types/fund';
import { buildSchemeAnalysis } from '../utils/financialMath';
import { parseSchemeIndexItem } from '../utils/schemeParser';

const PROXY_BASE = '/api/mf';
const DIRECT_MFAPI_BASE = 'https://api.mfapi.in/mf';
const LIVE_SOURCE_LABEL = 'MFAPI (api.mfapi.in / AMFI NAV Feed)';

export const DEFAULT_BROWSE_LIMIT = 100;
export const MFAPI_SEARCH_SERVER_CAP = 15;

export const NIFTY_50_PROXY_CODE = 120716; // UTI Nifty 50 Index Fund - Direct Plan - Growth

export const DEFAULT_COMPARE_CODES: number[] = [122639, 118989, 120716];

// In-memory caches only for fetched scheme details and resolved API metadata
const schemeCache = new Map<number, SchemeAnalysis>();
const schemeInFlight = new Map<number, Promise<SchemeAnalysis>>();
const resolvedMetaCache = new Map<number, { fundHouse: string | null; category: string | null }>();
const browsePageCache = new Map<string, ParsedSchemeIndexItem[]>();

function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

async function fetchJsonWithTimeout(
  url: string,
  options: { timeoutMs?: number; signal?: AbortSignal } = {}
): Promise<Response> {
  const { timeoutMs = 15000, signal: externalSignal } = options;
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      const abortErr = new Error('Request cancelled');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    return await fetch(url, { signal: controller.signal });
  } catch (err) {
    if (timedOut) {
      throw new Error('Request to MFAPI timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/**
 * Fetches via same-origin Express proxy (/api/mf/*) first to avoid intermittent
 * api.mfapi.in CDN cache CORS mismatches, falling back to direct api.mfapi.in
 * only if the proxy endpoint is not mounted (e.g. static-only hosting).
 */
async function fetchMfApiEndpoint(
  relativePath: string,
  options: { timeoutMs?: number; signal?: AbortSignal } = {}
): Promise<Response> {
  try {
    const proxyRes = await fetchJsonWithTimeout(`${PROXY_BASE}${relativePath}`, options);
    const ct = proxyRes.headers.get('content-type') || '';
    if (ct.includes('application/json') || (proxyRes.ok && proxyRes.status !== 204)) {
      return proxyRes;
    }
  } catch (err) {
    if (isAbortError(err)) throw err;
    // Fall through to direct public MFAPI endpoint if proxy is unavailable
  }
  return fetchJsonWithTimeout(`${DIRECT_MFAPI_BASE}${relativePath}`, options);
}

function decorateWithResolvedMeta(item: MfSchemeIndexItem): ParsedSchemeIndexItem {
  return parseSchemeIndexItem(item, resolvedMetaCache.get(item.schemeCode));
}

export function getResolvedMetaSnapshot(): Map<
  number,
  { fundHouse: string | null; category: string | null }
> {
  return new Map(resolvedMetaCache);
}

/**
 * Paginated directory browse: GET /mf?limit={limit}&offset={offset}
 * Deduplicates entries inside each page by schemeCode.
 */
export async function fetchSchemesPage(params: {
  limit?: number;
  offset?: number;
  forceRefresh?: boolean;
  signal?: AbortSignal;
}): Promise<MfBrowsePageResult> {
  const limit = Math.max(1, Math.min(500, params.limit ?? DEFAULT_BROWSE_LIMIT));
  const offset = Math.max(0, params.offset ?? 0);
  const cacheKey = `${limit}:${offset}`;

  if (!params.forceRefresh && browsePageCache.has(cacheKey)) {
    const cached = browsePageCache.get(cacheKey)!;
    const hydrated = cached.map((item) =>
      parseSchemeIndexItem(item, resolvedMetaCache.get(item.schemeCode))
    );
    return {
      items: hydrated,
      limit,
      offset,
      hasMore: cached.length >= limit,
      sourceName: LIVE_SOURCE_LABEL,
      isDemo: false,
    };
  }

  try {
    const res = await fetchMfApiEndpoint(`?limit=${limit}&offset=${offset}`, {
      timeoutMs: 15000,
      signal: params.signal,
    });
    if (!res.ok) {
      throw new Error(`MFAPI directory returned HTTP ${res.status}.`);
    }
    const raw: MfSchemeIndexItem[] = await res.json();
    if (!Array.isArray(raw)) {
      throw new Error('MFAPI directory returned an unexpected response format.');
    }

    const seen = new Set<number>();
    const uniqueRaw: MfSchemeIndexItem[] = [];
    for (const row of raw) {
      if (row && typeof row.schemeCode === 'number' && !seen.has(row.schemeCode)) {
        seen.add(row.schemeCode);
        uniqueRaw.push(row);
      }
    }

    const parsed = uniqueRaw.map(decorateWithResolvedMeta);
    browsePageCache.set(cacheKey, parsed);

    return {
      items: parsed,
      limit,
      offset,
      hasMore: raw.length >= limit,
      sourceName: LIVE_SOURCE_LABEL,
      isDemo: false,
    };
  } catch (err) {
    if (isAbortError(err)) throw err;
    throw new Error(
      err instanceof Error
        ? `${err.message} (Check your connection and click Retry.)`
        : 'Unable to load mutual fund schemes from api.mfapi.in.'
    );
  }
}

/**
 * Live server-side search: GET /mf/search?q={encodedSearchTerm}
 * Also supports direct numeric schemeCode lookup via GET /mf/{schemeCode}
 * since MFAPI /mf/search only matches scheme names.
 */
export async function searchSchemesServer(
  rawQuery: string,
  options: { signal?: AbortSignal } = {}
): Promise<MfSearchResult> {
  const query = rawQuery.trim();
  if (!query) {
    return {
      items: [],
      query: '',
      isServerCapLikely: false,
      resolvedByCode: false,
      sourceName: LIVE_SOURCE_LABEL,
      isDemo: false,
    };
  }

  if (/^\d{4,10}$/.test(query)) {
    const code = Number.parseInt(query, 10);
    try {
      const analysis = await fetchSchemeAnalysis(code, false, options.signal);
      const item = parseSchemeIndexItem(
        {
          schemeCode: analysis.schemeCode,
          schemeName: analysis.schemeName,
          isinGrowth: analysis.isinGrowth,
          isinDivReinvestment: analysis.isinDivReinvestment,
        },
        {
          fundHouse: analysis.amc !== 'Not Available' ? analysis.amc : null,
          category: analysis.category !== 'Not Available' ? analysis.category : null,
        }
      );
      return {
        items: [item],
        query,
        isServerCapLikely: false,
        resolvedByCode: true,
        sourceName: analysis.sourceName,
        isDemo: false,
      };
    } catch (err) {
      if (isAbortError(err)) throw err;
      return {
        items: [],
        query,
        isServerCapLikely: false,
        resolvedByCode: true,
        sourceName: LIVE_SOURCE_LABEL,
        isDemo: false,
      };
    }
  }

  const encoded = encodeURIComponent(query);
  const res = await fetchMfApiEndpoint(`/search?q=${encoded}`, {
    timeoutMs: 15000,
    signal: options.signal,
  });

  if (!res.ok) {
    throw new Error(`MFAPI search returned HTTP ${res.status}. Please retry.`);
  }

  const raw: MfSchemeIndexItem[] = await res.json();
  if (!Array.isArray(raw)) {
    throw new Error('MFAPI search returned an unexpected response format.');
  }

  const seen = new Set<number>();
  const items: ParsedSchemeIndexItem[] = [];
  for (const row of raw) {
    if (row && typeof row.schemeCode === 'number' && !seen.has(row.schemeCode)) {
      seen.add(row.schemeCode);
      items.push(decorateWithResolvedMeta(row));
    }
  }

  return {
    items,
    query,
    isServerCapLikely: raw.length >= MFAPI_SEARCH_SERVER_CAP,
    resolvedByCode: false,
    sourceName: LIVE_SOURCE_LABEL,
    isDemo: false,
  };
}

/**
 * Fetches full live metadata and NAV history for ONE scheme on demand:
 * GET /mf/{schemeCode}
 * Never falls back to fabricated or test datasets in production.
 */
export async function fetchSchemeAnalysis(
  schemeCode: number,
  forceRefresh = false,
  signal?: AbortSignal
): Promise<SchemeAnalysis> {
  if (!forceRefresh && schemeCache.has(schemeCode)) {
    return schemeCache.get(schemeCode)!;
  }
  if (!forceRefresh && !signal && schemeInFlight.has(schemeCode)) {
    return schemeInFlight.get(schemeCode)!;
  }

  const task = (async () => {
    try {
      const res = await fetchMfApiEndpoint(`/${schemeCode}`, {
        timeoutMs: 15000,
        signal,
      });
      if (!res.ok) {
        throw new Error(`Failed to load scheme ${schemeCode} (HTTP ${res.status}).`);
      }
      const raw: MfApiSchemeResponse = await res.json();
      if (!raw || !raw.meta || !Array.isArray(raw.data) || raw.data.length === 0) {
        throw new Error(`No NAV history returned for scheme ${schemeCode}.`);
      }
      const analysis = buildSchemeAnalysis(raw, {
        isDemoData: false,
        sourceName: LIVE_SOURCE_LABEL,
      });

      schemeCache.set(schemeCode, analysis);
      resolvedMetaCache.set(schemeCode, {
        fundHouse:
          raw.meta.fund_house && raw.meta.fund_house.trim() !== ''
            ? raw.meta.fund_house
            : null,
        category:
          raw.meta.scheme_category && raw.meta.scheme_category.trim() !== ''
            ? raw.meta.scheme_category
            : null,
      });

      return analysis;
    } catch (err) {
      if (isAbortError(err)) throw err;
      throw err instanceof Error
        ? err
        : new Error(`Unable to fetch NAV data for scheme ${schemeCode}.`);
    } finally {
      if (!signal) {
        schemeInFlight.delete(schemeCode);
      }
    }
  })();

  if (!signal) {
    schemeInFlight.set(schemeCode, task);
  }
  return task;
}

export function clearSchemeCaches(): void {
  browsePageCache.clear();
  schemeCache.clear();
  resolvedMetaCache.clear();
}
