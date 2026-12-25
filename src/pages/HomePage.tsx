import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  Check,
  Compass,
  History,
  Loader2,
  MessageCircle,
  Scale,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useFundLens } from '../context/FundLensContext';
import { useLiveSchemeSearch } from '../hooks/useLiveSchemeSearch';
import { formatDisplayDate, formatNav, formatPercent } from '../utils/formatters';

export const HomePage: React.FC = () => {
  const {
    setActivePage,
    selectedCompareCodes,
    compareAnalyses,
    recentlyCompared,
    loadComparisonSet,
    openSchemeDetail,
    toggleCompare,
    badges,
    journey,
    journeyPercent,
    markJourneyStep,
    report,
    openBuddy,
  } = useFundLens();

  const [query, setQuery] = useState('');
  const liveSearch = useLiveSchemeSearch(query);

  const handleSearchChange = (value: string) => {
    setQuery(value);
    if (value.trim().length >= 2) {
      markJourneyStep('usedSearch');
    }
  };

  const recentlyViewed = useMemo(
    () =>
      journey.recentlyViewedCodes
        .map((c) => compareAnalyses[c])
        .filter((a): a is NonNullable<typeof a> => Boolean(a))
        .slice(0, 3),
    [journey.recentlyViewedCodes, compareAnalyses]
  );

  const quickSteps = [
    { label: 'Try live search', done: journey.usedSearch, onClick: () => setActivePage('explorer') },
    { label: 'Inspect a fund', done: journey.inspectedFund, onClick: () => openSchemeDetail(selectedCompareCodes[0] || 122639) },
    { label: 'Compare 2+ funds', done: journey.completedComparison, onClick: () => setActivePage('compare') },
    { label: 'Explore risk charts', done: journey.exploredAnalytics, onClick: () => setActivePage('analytics') },
    { label: 'Complete Find My Fund', done: journey.completedFinder || Boolean(report), onClick: () => setActivePage('finder') },
  ];

  const featuredSample = [
    { label: 'Parag Parikh vs HDFC vs UTI Nifty 50', codes: [122639, 118955, 120716] },
    { label: 'Direct Liquid vs Conservative Hybrid', codes: [143269, 119800, 148958] },
  ];

  return (
    <div className="space-y-8 pb-4">
      {/* Calm Welcome Hero */}
      <section className="rounded-2xl border border-[#E6E2DA] bg-white p-6 shadow-sm shadow-[#142636]/[0.03] sm:p-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-[12px] font-semibold tracking-wide text-[#0F766E]">
              WELCOME TO FUNDLENS
            </p>
            <h1 className="text-[28px] leading-[1.18] font-bold tracking-tight text-[#142636] sm:text-[34px]">
              Understand Indian mutual funds with calm, clear numbers.
            </h1>
            <p className="max-w-xl text-[14.5px] leading-relaxed text-[#4A5D6E]">
              Built for beginners who want honest AMFI NAV data without noisy charts or jargon.
              Find categories that fit your horizon, compare funds side by side, and ask FundLens Buddy whenever a term feels confusing.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setActivePage('finder')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-sm shadow-[#0F766E]/20 transition-colors hover:bg-[#0D665F]"
              >
                <Compass className="h-4 w-4" />
                Find My Fund
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActivePage('compare')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#DCD7CC] bg-[#FAF9F6] px-5 py-2.5 text-[13.5px] font-semibold text-[#142636] transition-colors hover:bg-[#F2F0EA]"
              >
                <Scale className="h-4 w-4 text-[#0F766E]" />
                Compare Funds
              </button>
              {report && (
                <button
                  type="button"
                  onClick={() => setActivePage('report')}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1F7A52] hover:underline"
                >
                  View My Report ({report.profileLabel})
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right compact search card */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-4">
              <label
                htmlFor="home-fund-search"
                className="block text-[12.5px] font-semibold text-[#142636]"
              >
                Search live Indian mutual funds
              </label>
              <p className="mt-0.5 text-[11.5px] text-[#6B7A88]">
                Try &ldquo;HDFC&rdquo;, &ldquo;SBI&rdquo;, &ldquo;Parag Parikh&rdquo;, or an AMFI code like 122639
              </p>
              <div className="relative mt-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8A98]" />
                <input
                  id="home-fund-search"
                  type="text"
                  value={query}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search scheme name or AMFI code…"
                  className="w-full rounded-lg border border-[#DCD7CC] bg-white py-2.5 pl-9 pr-9 text-[13px] text-[#142636] placeholder-[#8A99A8] outline-none transition-colors focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
                {liveSearch.loading && (
                  <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#0F766E]" />
                )}
              </div>

              {/* Search results inline preview */}
              {query.trim().length >= 2 && (
                <div className="mt-2.5 max-h-56 overflow-y-auto rounded-lg border border-[#E6E2DA] bg-white divide-y divide-[#F2EFE8]">
                  {liveSearch.loading && liveSearch.items.length === 0 && (
                    <p className="px-3 py-3 text-[12px] text-[#6B7A88]">Searching api.mfapi.in…</p>
                  )}
                  {liveSearch.error && (
                    <div className="px-3 py-3 text-[12px] text-[#B83227]">
                      {liveSearch.error}{' '}
                      <button
                        type="button"
                        onClick={liveSearch.retry}
                        className="font-semibold underline"
                      >
                        Retry
                      </button>
                    </div>
                  )}
                  {!liveSearch.loading && !liveSearch.error && liveSearch.items.length === 0 && (
                    <p className="px-3 py-3 text-[12px] text-[#6B7A88]">
                      No matching schemes found. Try a broader term or browse all schemes.
                    </p>
                  )}
                  {liveSearch.items.slice(0, 6).map((item) => {
                    const selected = selectedCompareCodes.includes(item.schemeCode);
                    return (
                      <div
                        key={item.schemeCode}
                        className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-[#FAF9F6]"
                      >
                        <button
                          type="button"
                          onClick={() => openSchemeDetail(item.schemeCode)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-[12px] font-medium text-[#142636]">
                            {item.schemeName}
                          </p>
                          <p className="text-[10.5px] text-[#6B7A88]">
                            Code {item.schemeCode} · {item.plan} · {item.option}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.schemeCode)}
                          className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                            selected
                              ? 'bg-[#0F766E]/10 text-[#0F766E]'
                              : 'border border-[#DCD7CC] text-[#334656] hover:bg-[#F2F0EA]'
                          }`}
                        >
                          {selected ? 'Added' : 'Compare'}
                        </button>
                      </div>
                    );
                  })}
                  {liveSearch.items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActivePage('explorer')}
                      className="block w-full bg-[#FAF9F6] px-3 py-2 text-center text-[11.5px] font-semibold text-[#0F766E] hover:underline"
                    >
                      Open full Fund Explorer ({liveSearch.items.length} shown
                      {liveSearch.isServerCapLikely ? ' · 15-item API search limit' : ''})
                    </button>
                  )}
                </div>
              )}

              <div className="mt-3 flex items-center justify-between text-[11.5px]">
                <button
                  type="button"
                  onClick={() => setActivePage('explorer')}
                  className="font-medium text-[#0F766E] hover:underline"
                >
                  Browse full AMFI directory →
                </button>
                <span className="text-[#7B8A98]">Live MFAPI</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Beginner Journey & Achievement Badges */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-sm shadow-[#142636]/[0.02]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-[#142636]">Your Beginner Journey</h2>
              <p className="text-[12px] text-[#5C6D7C]">
                Explore at your own pace — no rush, no jargon.
              </p>
            </div>
            <span className="tabular-nums font-mono text-[14px] font-bold text-[#0F766E]">
              {journeyPercent}%
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFECE4]">
            <div
              className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
              style={{ width: `${journeyPercent}%` }}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {quickSteps.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={s.onClick}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  s.done
                    ? 'border-[#1F7A52]/25 bg-[#E6F4EC] text-[#145338]'
                    : 'border-[#E6E2DA] bg-[#FAF9F6] text-[#334656] hover:border-[#0F766E]/40 hover:text-[#0F766E]'
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full ${
                    s.done ? 'bg-[#1F7A52] text-white' : 'border border-[#C9C3B7] bg-white'
                  }`}
                >
                  {s.done && <Check className="h-2.5 w-2.5" />}
                </span>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#E6E2DA] bg-white p-5 shadow-sm shadow-[#142636]/[0.02]">
          <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-[#142636]">
            <Award className="h-4 w-4 text-[#0F766E]" />
            Milestones
          </h2>
          <p className="text-[12px] text-[#5C6D7C]">Small badges as you learn the basics.</p>
          <div className="mt-3 space-y-2">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                  b.unlocked
                    ? 'border-[#1F7A52]/25 bg-[#F1F9F4]'
                    : 'border-[#EFECE4] bg-[#FAF9F6]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-[#142636]">{b.title}</p>
                  <p className="truncate text-[11px] text-[#5C6D7C]">{b.subtitle}</p>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    b.unlocked
                      ? 'bg-[#1F7A52] text-white'
                      : 'bg-[#E8E4DC] text-[#6B7A88]'
                  }`}
                >
                  {b.unlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recently Compared / Quick Starter Comparisons */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[16px] font-semibold text-[#142636]">
            <History className="h-4 w-4 text-[#0F766E]" />
            {recentlyCompared.length > 0 ? 'Recently Compared Funds' : 'Starter Comparisons'}
          </h2>
          <button
            type="button"
            onClick={() => setActivePage('compare')}
            className="text-[12.5px] font-semibold text-[#0F766E] hover:underline"
          >
            Open Compare →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(recentlyCompared.length > 0 ? recentlyCompared.slice(0, 2) : []).map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => loadComparisonSet(entry.schemeCodes, true)}
              className="group rounded-2xl border border-[#E6E2DA] bg-white p-4 text-left transition-all hover:border-[#0F766E]/40 hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#6B7A88]">
                  {entry.schemeCodes.length} schemes saved
                </span>
                <ArrowRight className="h-4 w-4 text-[#7B8A98] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F766E]" />
              </div>
              <div className="mt-2 space-y-1">
                {entry.schemeNames.map((n, i) => (
                  <p key={i} className="truncate text-[13px] font-medium text-[#142636]">
                    {n}
                  </p>
                ))}
              </div>
            </button>
          ))}

          {recentlyCompared.length === 0 &&
            featuredSample.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => loadComparisonSet(sample.codes, true)}
                className="group rounded-2xl border border-[#E6E2DA] bg-white p-4 text-left transition-all hover:border-[#0F766E]/40 hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#0F766E]">Guided Example</span>
                  <ArrowRight className="h-4 w-4 text-[#7B8A98] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F766E]" />
                </div>
                <p className="mt-2 text-[14.5px] font-semibold text-[#142636]">{sample.label}</p>
                <p className="mt-1 text-[12px] text-[#5C6D7C]">
                  Loads live AMFI NAV history for side-by-side return and risk comparison.
                </p>
              </button>
            ))}
        </div>

        {/* Recently Viewed Live Cards if any */}
        {recentlyViewed.length > 0 && (
          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
            {recentlyViewed.map((fund) => (
              <button
                key={fund.schemeCode}
                type="button"
                onClick={() => openSchemeDetail(fund.schemeCode)}
                className="rounded-xl border border-[#E6E2DA] bg-white p-3.5 text-left transition-colors hover:border-[#0F766E]/40"
              >
                <p className="truncate text-[12.5px] font-semibold text-[#142636]">
                  {fund.schemeName}
                </p>
                <div className="mt-2 flex items-baseline justify-between text-[12px]">
                  <span className="tabular-nums font-mono font-semibold text-[#142636]">
                    {fund.latestNav !== null ? formatNav(fund.latestNav) : 'Not Available'}
                  </span>
                  <span
                    className={`tabular-nums font-mono text-[11.5px] font-semibold ${
                      fund.returns.oneYear.value === null
                        ? 'text-[#7B8A98]'
                        : fund.returns.oneYear.value >= 0
                        ? 'text-[#1F7A52]'
                        : 'text-[#B83227]'
                    }`}
                  >
                    1Y: {formatPercent(fund.returns.oneYear.value, { decimals: 1, showPlus: true })}
                  </span>
                </div>
                <p className="mt-1 text-[10.5px] text-[#7B8A98]">
                  NAV date: {formatDisplayDate(fund.latestNavDate)}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Small Beginner Market Education Cards */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-[16px] font-semibold text-[#142636]">
          <Sparkles className="h-4 w-4 text-[#0F766E]" />
          Quick Mutual Fund Basics
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5">
            <TrendingUp className="h-5 w-5 text-[#0F766E]" />
            <h3 className="mt-3 text-[14px] font-semibold text-[#142636]">Returns move with time</h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#5C6D7C]">
              Equity funds jump up and down in the short term. Matching your goal duration to the right category matters more than chasing last year&apos;s top fund.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5">
            <Calculator className="h-5 w-5 text-[#1F7A52]" />
            <h3 className="mt-3 text-[14px] font-semibold text-[#142636]">Start small with SIP</h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#5C6D7C]">
              A monthly SIP turns saving into a calm habit and spreads out market highs and lows. Test realistic scenarios inside our SIP Calculator.
            </p>
            <button
              type="button"
              onClick={() => setActivePage('sip')}
              className="mt-3 text-[12px] font-semibold text-[#0F766E] hover:underline"
            >
              Open SIP Calculator →
            </button>
          </div>
          <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5">
            <MessageCircle className="h-5 w-5 text-[#142636]" />
            <h3 className="mt-3 text-[14px] font-semibold text-[#142636]">Ask without hesitation</h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#5C6D7C]">
              Confused by Direct vs Regular, Growth vs IDCW, or Expense Ratio? FundLens Buddy explains terms simply and reads your live comparison basket.
            </p>
            <button
              type="button"
              onClick={() => openBuddy('Direct vs Regular plan — what is the difference?')}
              className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F766E] hover:underline"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Ask FundLens Buddy →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
