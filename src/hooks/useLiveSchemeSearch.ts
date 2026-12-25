import { useCallback, useEffect, useRef, useState } from 'react';
import { searchSchemesServer } from '../services/mfapi';
import { MfSearchResult, ParsedSchemeIndexItem } from '../types/fund';

interface UseLiveSchemeSearchOptions {
  debounceMs?: number;
  minLength?: number;
  enabled?: boolean;
}

interface UseLiveSchemeSearchState {
  items: ParsedSchemeIndexItem[];
  loading: boolean;
  error: string | null;
  hasSearched: boolean;
  executedQuery: string;
  isServerCapLikely: boolean;
  resolvedByCode: boolean;
  sourceName: string;
  retry: () => void;
  clear: () => void;
}

export function useLiveSchemeSearch(
  query: string,
  options: UseLiveSchemeSearchOptions = {}
): UseLiveSchemeSearchState {
  const { debounceMs = 350, minLength = 2, enabled = true } = options;

  const [items, setItems] = useState<ParsedSchemeIndexItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [executedQuery, setExecutedQuery] = useState<string>('');
  const [isServerCapLikely, setIsServerCapLikely] = useState<boolean>(false);
  const [resolvedByCode, setResolvedByCode] = useState<boolean>(false);
  const [sourceName, setSourceName] = useState<string>('MFAPI (api.mfapi.in / AMFI NAV Feed)');
  const [retryTick, setRetryTick] = useState<number>(0);

  const abortRef = useRef<AbortController | null>(null);

  const clear = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setItems([]);
    setLoading(false);
    setError(null);
    setHasSearched(false);
    setExecutedQuery('');
    setIsServerCapLikely(false);
    setResolvedByCode(false);
  }, []);

  const retry = useCallback(() => {
    setRetryTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();

    if (!enabled || trimmed.length < minLength) {
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      setItems([]);
      setLoading(false);
      setError(null);
      setHasSearched(false);
      setExecutedQuery('');
      setIsServerCapLikely(false);
      setResolvedByCode(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      abortRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const res: MfSearchResult = await searchSchemesServer(trimmed, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        setItems(res.items);
        setHasSearched(true);
        setExecutedQuery(res.query);
        setIsServerCapLikely(res.isServerCapLikely);
        setResolvedByCode(res.resolvedByCode);
        setSourceName(res.sourceName);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (controller.signal.aborted) return;

        setItems([]);
        setHasSearched(true);
        setExecutedQuery(trimmed);
        setIsServerCapLikely(false);
        setResolvedByCode(false);
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to complete live scheme search. Please retry.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, debounceMs, minLength, enabled, retryTick]);

  return {
    items,
    loading,
    error,
    hasSearched,
    executedQuery,
    isServerCapLikely,
    resolvedByCode,
    sourceName,
    retry,
    clear,
  };
}
