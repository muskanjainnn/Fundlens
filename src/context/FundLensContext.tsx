import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearSchemeCaches,
  DEFAULT_BROWSE_LIMIT,
  DEFAULT_COMPARE_CODES,
  fetchSchemeAnalysis,
  fetchSchemesPage,
  NIFTY_50_PROXY_CODE,
} from '../services/mfapi';
import {
  AchievementBadge,
  AppPage,
  ChatMessage,
  FinderAnswers,
  InvestmentReport,
  JourneyState,
  ParsedSchemeIndexItem,
  RecentComparisonEntry,
  SchemeAnalysis,
} from '../types/fund';
import { askFundLensBuddy, STARTER_PROMPTS } from '../utils/buddyEngine';
import { DEFAULT_FINDER_ANSWERS, generateInvestmentReport } from '../utils/finderEngine';
import { mergeUniqueSchemes } from '../utils/schemeParser';

const COMPARE_STORAGE_KEY = 'fundlens_compare_codes_v1';
const RECENT_STORAGE_KEY = 'fundlens_recent_comparisons_v1';
const FINDER_ANSWERS_KEY = 'fundlens_finder_answers_v1';
const REPORT_STORAGE_KEY = 'fundlens_report_v1';
const JOURNEY_STORAGE_KEY = 'fundlens_journey_v1';
const BUDDY_HISTORY_KEY = 'fundlens_buddy_history_v1';

interface ToastNotice {
  id: number;
  message: string;
  tone: 'info' | 'warning' | 'error' | 'celebrate';
}

interface FundLensContextValue {
  activePage: AppPage;
  setActivePage: (page: AppPage) => void;
  // Paginated directory browse state (GET /mf?limit=100&offset=N)
  browseItems: ParsedSchemeIndexItem[];
  browseLimit: number;
  browseCurrentOffset: number;
  browseNextOffset: number;
  browseHasMore: boolean;
  browseTotalKnown: number | null;
  browseLoading: boolean;
  browseLoadingMore: boolean;
  browseError: string | null;
  browseSourceName: string;
  browseViewMode: 'append' | 'page';
  loadBrowseOffset: (offset: number, mode?: 'append' | 'page', forceRefresh?: boolean) => Promise<void>;
  loadMoreSchemes: () => Promise<void>;
  selectedCompareCodes: number[];
  compareAnalyses: Record<number, SchemeAnalysis>;
  compareLoading: Record<number, boolean>;
  compareErrors: Record<number, string>;
  niftyProxyAnalysis: SchemeAnalysis | null;
  recentlyCompared: RecentComparisonEntry[];
  inspectedSchemeCode: number | null;
  openSchemeDetail: (code: number) => void;
  closeSchemeDetail: () => void;
  addToCompare: (code: number) => void;
  removeFromCompare: (code: number) => void;
  toggleCompare: (code: number) => void;
  loadComparisonSet: (codes: number[], navigateToCompare?: boolean) => void;
  retryScheme: (code: number) => Promise<void>;
  retryLiveApi: () => Promise<void>;
  getSchemeAnalysis: (code: number) => Promise<SchemeAnalysis>;
  toast: ToastNotice | null;
  dismissToast: () => void;
  // Find My Fund & Report
  finderAnswers: FinderAnswers;
  setFinderAnswers: React.Dispatch<React.SetStateAction<FinderAnswers>>;
  report: InvestmentReport | null;
  submitFinderAnswers: (answers: FinderAnswers) => InvestmentReport;
  // Gamified beginner journey
  journey: JourneyState;
  badges: AchievementBadge[];
  journeyPercent: number;
  markJourneyStep: (
    step: 'usedSearch' | 'inspectedFund' | 'completedComparison' | 'exploredAnalytics' | 'usedSip' | 'completedFinder' | 'chattedBuddy'
  ) => void;
  // FundLens Buddy chat (global drawer + dedicated page share the same conversation)
  buddyOpen: boolean;
  openBuddy: (presetQuestion?: string) => void;
  closeBuddy: () => void;
  toggleBuddy: () => void;
  buddyMessages: ChatMessage[];
  sendBuddyMessage: (question: string) => void;
  resetBuddyChat: () => void;
}

const FundLensContext = createContext<FundLensContextValue | null>(null);

const DEFAULT_JOURNEY: JourneyState = {
  usedSearch: false,
  inspectedFund: false,
  completedComparison: false,
  exploredAnalytics: false,
  usedSip: false,
  completedFinder: false,
  chattedBuddy: false,
  recentlyViewedCodes: [],
  unlockedBadgeIds: [],
};

const WELCOME_BUDDY_MESSAGE: ChatMessage = {
  id: 'welcome-buddy',
  role: 'assistant',
  text: 'Hi! I am FundLens Buddy. Ask me anything about mutual funds, NAV, SIPs, fees, or risk — I explain everything in plain English and can also walk through the funds you are comparing.',
  timestamp: new Date().toISOString(),
  followUps: STARTER_PROMPTS.slice(0, 3),
  topicId: 'intro',
};

function loadInitialCompareCodes(): number[] {
  try {
    const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.length <= 4 &&
        parsed.every((c) => typeof c === 'number' && Number.isFinite(c))
      ) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_COMPARE_CODES;
}

function loadInitialRecentComparisons(): RecentComparisonEntry[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.slice(0, 6);
      }
    }
  } catch {
    // Ignore
  }
  return [];
}

function loadInitialFinderAnswers(): FinderAnswers {
  try {
    const raw = localStorage.getItem(FINDER_ANSWERS_KEY);
    if (raw) return { ...DEFAULT_FINDER_ANSWERS, ...JSON.parse(raw) };
  } catch {
    // Ignore
  }
  return DEFAULT_FINDER_ANSWERS;
}

function loadInitialReport(): InvestmentReport | null {
  try {
    const raw = localStorage.getItem(REPORT_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as InvestmentReport;
  } catch {
    // Ignore
  }
  return null;
}

function loadInitialJourney(): JourneyState {
  try {
    const raw = localStorage.getItem(JOURNEY_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_JOURNEY, ...JSON.parse(raw) };
    }
  } catch {
    // Ignore
  }
  return DEFAULT_JOURNEY;
}

function loadInitialBuddyMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(BUDDY_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.slice(-30);
      }
    }
  } catch {
    // Ignore
  }
  return [WELCOME_BUDDY_MESSAGE];
}

export const FundLensProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePageState] = useState<AppPage>('home');

  // Paginated browse state (starts at limit=100, offset=0)
  const [browseItems, setBrowseItems] = useState<ParsedSchemeIndexItem[]>([]);
  const [browseLimit] = useState<number>(DEFAULT_BROWSE_LIMIT);
  const [browseCurrentOffset, setBrowseCurrentOffset] = useState<number>(0);
  const [browseNextOffset, setBrowseNextOffset] = useState<number>(0);
  const [browseHasMore, setBrowseHasMore] = useState<boolean>(true);
  const [browseTotalKnown, setBrowseTotalKnown] = useState<number | null>(null);
  const [browseLoading, setBrowseLoading] = useState<boolean>(false);
  const [browseLoadingMore, setBrowseLoadingMore] = useState<boolean>(false);
  const [browseError, setBrowseError] = useState<string | null>(null);
  const [browseSourceName, setBrowseSourceName] = useState<string>(
    'MFAPI (api.mfapi.in / AMFI NAV Feed)'
  );
  const [browseViewMode, setBrowseViewMode] = useState<'append' | 'page'>('append');
  const [browseInitialized, setBrowseInitialized] = useState<boolean>(false);

  const [selectedCompareCodes, setSelectedCompareCodes] =
    useState<number[]>(loadInitialCompareCodes);
  const [compareAnalyses, setCompareAnalyses] = useState<Record<number, SchemeAnalysis>>({});
  const [compareLoading, setCompareLoading] = useState<Record<number, boolean>>({});
  const [compareErrors, setCompareErrors] = useState<Record<number, string>>({});
  const [niftyProxyAnalysis, setNiftyProxyAnalysis] = useState<SchemeAnalysis | null>(null);

  const [recentlyCompared, setRecentlyCompared] = useState<RecentComparisonEntry[]>(
    loadInitialRecentComparisons
  );
  const [inspectedSchemeCode, setInspectedSchemeCode] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const [finderAnswers, setFinderAnswers] = useState<FinderAnswers>(loadInitialFinderAnswers);
  const [report, setReport] = useState<InvestmentReport | null>(loadInitialReport);
  const [journey, setJourney] = useState<JourneyState>(loadInitialJourney);

  const [buddyOpen, setBuddyOpen] = useState<boolean>(false);
  const [buddyMessages, setBuddyMessages] = useState<ChatMessage[]>(loadInitialBuddyMessages);

  const showToast = useCallback((message: string, tone: ToastNotice['tone'] = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.tone === 'celebrate' ? 5000 : 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist journey
  useEffect(() => {
    try {
      localStorage.setItem(JOURNEY_STORAGE_KEY, JSON.stringify(journey));
    } catch {
      // Ignore
    }
  }, [journey]);

  // Persist buddy history
  useEffect(() => {
    try {
      localStorage.setItem(BUDDY_HISTORY_KEY, JSON.stringify(buddyMessages.slice(-30)));
    } catch {
      // Ignore
    }
  }, [buddyMessages]);

  const markJourneyStep = useCallback(
    (
      step:
        | 'usedSearch'
        | 'inspectedFund'
        | 'completedComparison'
        | 'exploredAnalytics'
        | 'usedSip'
        | 'completedFinder'
        | 'chattedBuddy'
    ) => {
      setJourney((prev) => {
        if (prev[step]) return prev;
        const next: JourneyState = { ...prev, [step]: true };
        const unlocked = new Set(prev.unlockedBadgeIds);

        // Unlock celebratory achievement badges politely (only once per badge)
        if (step === 'completedComparison' && !unlocked.has('first_comparison')) {
          unlocked.add('first_comparison');
          next.unlockedBadgeIds = Array.from(unlocked);
          setTimeout(() => showToast('Badge unlocked: First Comparison', 'celebrate'), 120);
        } else if (step === 'exploredAnalytics' && !unlocked.has('risk_explorer')) {
          unlocked.add('risk_explorer');
          next.unlockedBadgeIds = Array.from(unlocked);
          setTimeout(() => showToast('Badge unlocked: Risk Explorer', 'celebrate'), 120);
        } else if (step === 'completedFinder' && !unlocked.has('investment_ready')) {
          unlocked.add('investment_ready');
          next.unlockedBadgeIds = Array.from(unlocked);
          setTimeout(() => showToast('Badge unlocked: Investment Ready', 'celebrate'), 120);
        }
        return next;
      });
    },
    [showToast]
  );

  const setActivePage = useCallback(
    (page: AppPage) => {
      setActivePageState(page);
      if (page === 'analytics') {
        markJourneyStep('exploredAnalytics');
      } else if (page === 'compare' && selectedCompareCodes.length >= 2) {
        markJourneyStep('completedComparison');
      } else if (page === 'buddy') {
        setBuddyOpen(false);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [markJourneyStep, selectedCompareCodes.length]
  );

  const loadBrowseOffset = useCallback(
    async (offset: number, mode: 'append' | 'page' = 'page', forceRefresh = false) => {
      const safeOffset = Math.max(0, offset);
      if (mode === 'append' && safeOffset > 0) {
        setBrowseLoadingMore(true);
      } else {
        setBrowseLoading(true);
      }
      setBrowseError(null);
      setBrowseViewMode(mode);

      try {
        const res = await fetchSchemesPage({
          limit: browseLimit,
          offset: safeOffset,
          forceRefresh,
        });

        setBrowseSourceName(res.sourceName);

        if (mode === 'append' && safeOffset > 0) {
          setBrowseItems((prev) => mergeUniqueSchemes(prev, res.items).merged);
        } else {
          setBrowseItems(res.items);
        }

        setBrowseCurrentOffset(safeOffset);
        setBrowseNextOffset(safeOffset + browseLimit);
        setBrowseHasMore(res.hasMore);
        setBrowseInitialized(true);

        if (!res.hasMore) {
          setBrowseTotalKnown(safeOffset + res.items.length);
        } else if (safeOffset === 0) {
          setBrowseTotalKnown(null);
        }
      } catch (err) {
        setBrowseError(
          err instanceof Error ? err.message : 'Failed to load mutual fund directory page.'
        );
      } finally {
        setBrowseLoading(false);
        setBrowseLoadingMore(false);
      }
    },
    [browseLimit]
  );

  const loadMoreSchemes = useCallback(async () => {
    if (browseLoading || browseLoadingMore || !browseHasMore) return;
    await loadBrowseOffset(browseNextOffset, 'append', false);
  }, [browseLoading, browseLoadingMore, browseHasMore, browseNextOffset, loadBrowseOffset]);

  // Fetch only the first 100 schemes on boot (GET /mf?limit=100&offset=0), never all 38k+ at once
  useEffect(() => {
    if (!browseInitialized && !browseLoading && !browseError) {
      loadBrowseOffset(0, 'append', false);
    }
  }, [browseInitialized, browseLoading, browseError, loadBrowseOffset]);

  const hydrateBrowseItemMeta = useCallback((analysis: SchemeAnalysis) => {
    const fundHouse = analysis.amc && analysis.amc !== 'Not Available' ? analysis.amc : null;
    const category =
      analysis.category && analysis.category !== 'Not Available' ? analysis.category : null;
    if (!fundHouse && !category) return;
    setBrowseItems((prev) =>
      prev.map((item) =>
        item.schemeCode === analysis.schemeCode
          ? { ...item, amc: fundHouse ?? item.amc, category: category ?? item.category }
          : item
      )
    );
  }, []);

  const getSchemeAnalysis = useCallback(
    async (code: number): Promise<SchemeAnalysis> => {
      const analysis = await fetchSchemeAnalysis(code);
      setCompareAnalyses((prev) => ({ ...prev, [code]: analysis }));
      hydrateBrowseItemMeta(analysis);
      return analysis;
    },
    [hydrateBrowseItemMeta]
  );

  // Keep selected compare schemes fetched (skip ones already loaded, loading, or errored until user clicks Retry)
  useEffect(() => {
    let cancelled = false;
    for (const code of selectedCompareCodes) {
      if (compareAnalyses[code] || compareErrors[code] || compareLoading[code]) continue;
      setCompareLoading((prev) => ({ ...prev, [code]: true }));
      fetchSchemeAnalysis(code)
        .then((analysis) => {
          if (cancelled) return;
          setCompareAnalyses((prev) => ({ ...prev, [code]: analysis }));
          hydrateBrowseItemMeta(analysis);
        })
        .catch((err) => {
          if (cancelled) return;
          setCompareErrors((prev) => ({
            ...prev,
            [code]: err instanceof Error ? err.message : 'Unable to fetch scheme data.',
          }));
        })
        .finally(() => {
          if (cancelled) return;
          setCompareLoading((prev) => ({ ...prev, [code]: false }));
        });
    }
    return () => {
      cancelled = true;
    };
  }, [selectedCompareCodes, compareAnalyses, compareErrors, compareLoading, hydrateBrowseItemMeta]);

  // Fetch Nifty 50 proxy silently for optional Beta / benchmark overlay
  useEffect(() => {
    let cancelled = false;
    fetchSchemeAnalysis(NIFTY_50_PROXY_CODE)
      .then((res) => {
        if (!cancelled) setNiftyProxyAnalysis(res);
      })
      .catch(() => {
        // Silent failure for optional proxy
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist selected compare codes
  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(selectedCompareCodes));
    } catch {
      // Ignore storage error
    }
  }, [selectedCompareCodes]);

  // Record recently compared entry when 2+ schemes in selection are loaded
  useEffect(() => {
    if (selectedCompareCodes.length < 2) return;
    const loadedNames = selectedCompareCodes
      .map((c) => compareAnalyses[c]?.schemeName)
      .filter((n): n is string => Boolean(n));
    if (loadedNames.length !== selectedCompareCodes.length) return;

    const signature = [...selectedCompareCodes].sort((a, b) => a - b).join('-');
    setRecentlyCompared((prev) => {
      const filtered = prev.filter(
        (entry) => [...entry.schemeCodes].sort((a, b) => a - b).join('-') !== signature
      );
      const updated: RecentComparisonEntry[] = [
        {
          id: signature,
          schemeCodes: [...selectedCompareCodes],
          schemeNames: loadedNames,
          comparedAt: new Date().toISOString(),
        },
        ...filtered,
      ].slice(0, 6);
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore
      }
      return updated;
    });
  }, [selectedCompareCodes, compareAnalyses]);

  const addToCompare = useCallback(
    (code: number) => {
      setSelectedCompareCodes((prev) => {
        if (prev.includes(code)) return prev;
        if (prev.length >= 4) {
          showToast(
            'You can compare up to 4 funds at once. Remove one before adding another.',
            'warning'
          );
          return prev;
        }
        return [...prev, code];
      });
    },
    [showToast]
  );

  const removeFromCompare = useCallback((code: number) => {
    setSelectedCompareCodes((prev) => prev.filter((c) => c !== code));
  }, []);

  const toggleCompare = useCallback(
    (code: number) => {
      setSelectedCompareCodes((prev) => {
        if (prev.includes(code)) {
          return prev.filter((c) => c !== code);
        }
        if (prev.length >= 4) {
          showToast(
            'You can compare up to 4 funds at once. Remove one before adding another.',
            'warning'
          );
          return prev;
        }
        return [...prev, code];
      });
    },
    [showToast]
  );

  const loadComparisonSet = useCallback(
    (codes: number[], navigateToCompare = true) => {
      const unique = Array.from(new Set(codes)).slice(0, 4);
      setSelectedCompareCodes(unique);
      if (unique.length >= 2) {
        markJourneyStep('completedComparison');
      }
      if (navigateToCompare) {
        setActivePageState('compare');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [markJourneyStep]
  );

  const retryScheme = useCallback(
    async (code: number) => {
      setCompareLoading((prev) => ({ ...prev, [code]: true }));
      setCompareErrors((prev) => {
        const next = { ...prev };
        delete next[code];
        return next;
      });
      try {
        const analysis = await fetchSchemeAnalysis(code, true);
        setCompareAnalyses((prev) => ({ ...prev, [code]: analysis }));
        hydrateBrowseItemMeta(analysis);
      } catch (err) {
        setCompareErrors((prev) => ({
          ...prev,
          [code]: err instanceof Error ? err.message : 'Unable to fetch scheme data.',
        }));
      } finally {
        setCompareLoading((prev) => ({ ...prev, [code]: false }));
      }
    },
    [hydrateBrowseItemMeta]
  );

  const retryLiveApi = useCallback(async () => {
    clearSchemeCaches();
    setCompareAnalyses({});
    setCompareErrors({});
    setBrowseTotalKnown(null);
    await loadBrowseOffset(0, 'append', true);
    try {
      const proxy = await fetchSchemeAnalysis(NIFTY_50_PROXY_CODE, true);
      setNiftyProxyAnalysis(proxy);
    } catch {
      // ignore
    }
  }, [loadBrowseOffset]);

  const openSchemeDetail = useCallback(
    (code: number) => {
      setInspectedSchemeCode(code);
      markJourneyStep('inspectedFund');
      setJourney((prev) => ({
        ...prev,
        recentlyViewedCodes: [code, ...prev.recentlyViewedCodes.filter((c) => c !== code)].slice(0, 6),
      }));
    },
    [markJourneyStep]
  );

  const closeSchemeDetail = useCallback(() => {
    setInspectedSchemeCode(null);
  }, []);

  const submitFinderAnswers = useCallback(
    (answers: FinderAnswers): InvestmentReport => {
      setFinderAnswers(answers);
      const generated = generateInvestmentReport(answers);
      setReport(generated);
      try {
        localStorage.setItem(FINDER_ANSWERS_KEY, JSON.stringify(answers));
        localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(generated));
      } catch {
        // Ignore storage errors
      }
      markJourneyStep('completedFinder');
      return generated;
    },
    [markJourneyStep]
  );

  const sendBuddyMessage = useCallback(
    (question: string) => {
      const trimmed = question.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text: trimmed,
        timestamp: now,
      };
      const selectedSchemes = selectedCompareCodes
        .map((c) => compareAnalyses[c])
        .filter((a): a is SchemeAnalysis => Boolean(a));
      const lastTopicId = [...buddyMessages].reverse().find((m) => m.role === 'assistant')?.topicId;
      const reply = askFundLensBuddy(trimmed, { selectedSchemes, report }, lastTopicId);
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now() + 1}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: reply.text,
        timestamp: new Date().toISOString(),
        followUps: reply.followUps,
        topicId: reply.topicId,
      };
      setBuddyMessages((prev) => [...prev, userMsg, assistantMsg].slice(-40));
      markJourneyStep('chattedBuddy');
    },
    [buddyMessages, compareAnalyses, markJourneyStep, report, selectedCompareCodes]
  );

  const openBuddy = useCallback(
    (presetQuestion?: string) => {
      if (activePage !== 'buddy') {
        setBuddyOpen(true);
      }
      if (presetQuestion) {
        setTimeout(() => sendBuddyMessage(presetQuestion), 60);
      }
    },
    [activePage, sendBuddyMessage]
  );

  const closeBuddy = useCallback(() => setBuddyOpen(false), []);
  const toggleBuddy = useCallback(() => setBuddyOpen((v) => !v), []);

  const resetBuddyChat = useCallback(() => {
    setBuddyMessages([
      {
        ...WELCOME_BUDDY_MESSAGE,
        id: `welcome-${Date.now()}`,
        timestamp: new Date().toISOString(),
      },
    ]);
  }, []);

  const badges: AchievementBadge[] = useMemo(
    () => [
      {
        id: 'first_comparison',
        title: 'First Comparison',
        subtitle: 'Compare 2 or more mutual funds side by side',
        unlocked: journey.completedComparison || journey.unlockedBadgeIds.includes('first_comparison'),
      },
      {
        id: 'risk_explorer',
        title: 'Risk Explorer',
        subtitle: 'Explore volatility, drawdowns, and rolling charts',
        unlocked: journey.exploredAnalytics || journey.unlockedBadgeIds.includes('risk_explorer'),
      },
      {
        id: 'investment_ready',
        title: 'Investment Ready',
        subtitle: 'Complete Find My Fund and view your report',
        unlocked: journey.completedFinder || Boolean(report) || journey.unlockedBadgeIds.includes('investment_ready'),
      },
    ],
    [journey, report]
  );

  const journeyPercent = useMemo(() => {
    const flags = [
      journey.usedSearch,
      journey.inspectedFund,
      journey.completedComparison,
      journey.exploredAnalytics,
      journey.usedSip,
      journey.completedFinder || Boolean(report),
      journey.chattedBuddy,
    ];
    const done = flags.filter(Boolean).length;
    return Math.round((done / flags.length) * 100);
  }, [journey, report]);

  return (
    <FundLensContext.Provider
      value={{
        activePage,
        setActivePage,
        browseItems,
        browseLimit,
        browseCurrentOffset,
        browseNextOffset,
        browseHasMore,
        browseTotalKnown,
        browseLoading,
        browseLoadingMore,
        browseError,
        browseSourceName,
        browseViewMode,
        loadBrowseOffset,
        loadMoreSchemes,
        selectedCompareCodes,
        compareAnalyses,
        compareLoading,
        compareErrors,
        niftyProxyAnalysis,
        recentlyCompared,
        inspectedSchemeCode,
        openSchemeDetail,
        closeSchemeDetail,
        addToCompare,
        removeFromCompare,
        toggleCompare,
        loadComparisonSet,
        retryScheme,
        retryLiveApi,
        getSchemeAnalysis,
        toast,
        dismissToast,
        finderAnswers,
        setFinderAnswers,
        report,
        submitFinderAnswers,
        journey,
        badges,
        journeyPercent,
        markJourneyStep,
        buddyOpen,
        openBuddy,
        closeBuddy,
        toggleBuddy,
        buddyMessages,
        sendBuddyMessage,
        resetBuddyChat,
      }}
    >
      {children}
    </FundLensContext.Provider>
  );
};

export function useFundLens(): FundLensContextValue {
  const ctx = useContext(FundLensContext);
  if (!ctx) {
    throw new Error('useFundLens must be used inside FundLensProvider');
  }
  return ctx;
}
