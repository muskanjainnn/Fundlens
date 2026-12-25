import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useFundLens } from '../context/FundLensContext';
import { useLiveSchemeSearch } from '../hooks/useLiveSchemeSearch';
import { OptionType, PlanType } from '../types/fund';
import { formatIndianNumber } from '../utils/formatters';

type ExplorerMode = 'search' | 'browse';

export const FundExplorerPage: React.FC = () => {
  const {
    browseItems,
    browseLimit,
    browseCurrentOffset,
    browseHasMore,
    browseTotalKnown,
    browseLoading,
    browseLoadingMore,
    browseError,
    browseViewMode,
    loadBrowseOffset,
    loadMoreSchemes,
    selectedCompareCodes,
    toggleCompare,
    openSchemeDetail,
    setActivePage,
    markJourneyStep,
  } = useFundLens();

  const [mode, setMode] = useState<ExplorerMode>('search');
  const [searchInput, setSearchInput] = useState('');
  const [planFilter, setPlanFilter] = useState<PlanType | 'ALL'>('ALL');
  const [optionFilter, setOptionFilter] = useState<OptionType | 'ALL'>('ALL');
  const [amcFilter, setAmcFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const liveSearch = useLiveSchemeSearch(mode === 'search' ? searchInput : '');
  const activeQuery = mode === 'search' ? searchInput.trim() : '';
  const isShowingSearchResults = mode === 'search' && activeQuery.length >= 2;

  const baseList = isShowingSearchResults ? liveSearch.items : browseItems;

  // Honest filters: only show Fund House / Category values actually returned by metadata
  const verifiedAmcs = useMemo(
    () =>
      Array.from(new Set(baseList.map((i) => i.amc).filter((v): v is string => Boolean(v)))).sort(),
    [baseList]
  );

  const verifiedCategories = useMemo(
    () =>
      Array.from(
        new Set(baseList.map((i) => i.category).filter((v): v is string => Boolean(v)))
      ).sort(),
    [baseList]
  );

  const filteredList = useMemo(
    () =>
      baseList.filter((item) => {
        if (planFilter !== 'ALL' && item.plan !== planFilter) return false;
        if (optionFilter !== 'ALL' && item.option !== optionFilter) return false;
        if (amcFilter !== 'ALL' && item.amc !== amcFilter) return false;
        if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
        return true;
      }),
    [baseList, planFilter, optionFilter, amcFilter, categoryFilter]
  );

  const hasActiveFilters =
    planFilter !== 'ALL' ||
    optionFilter !== 'ALL' ||
    amcFilter !== 'ALL' ||
    categoryFilter !== 'ALL';

  const resetFilters = () => {
    setPlanFilter('ALL');
    setOptionFilter('ALL');
    setAmcFilter('ALL');
    setCategoryFilter('ALL');
  };

  const quickQueries = ['HDFC', 'SBI', 'ICICI', 'Nippon', 'Parag Parikh', 'UTI Nifty 50'];

  const startNum = browseItems.length === 0 ? 0 : browseViewMode === 'append' ? 1 : browseCurrentOffset + 1;
  const endNum =
    browseItems.length === 0
      ? 0
      : browseViewMode === 'append'
      ? browseItems.length
      : browseCurrentOffset + browseItems.length;

  return (
    <div className="space-y-5 pb-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#142636]">Explore Funds</h1>
          <p className="mt-1 text-[13.5px] text-[#5C6D7C]">
            Live server-side search and paginated browsing of Indian mutual funds via AMFI / MFAPI. Direct, Regular, Growth, and IDCW variants stay separate.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#E6E2DA] bg-white p-1">
          <button
            type="button"
            onClick={() => setMode('search')}
            className={`rounded-lg px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
              mode === 'search' ? 'bg-[#0F766E] text-white' : 'text-[#4A5D6E] hover:text-[#142636]'
            }`}
          >
            Live Search
          </button>
          <button
            type="button"
            onClick={() => setMode('browse')}
            className={`rounded-lg px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
              mode === 'browse' ? 'bg-[#0F766E] text-white' : 'text-[#4A5D6E] hover:text-[#142636]'
            }`}
          >
            Browse All Schemes
          </button>
        </div>
      </div>

      {/* Search / Browse Controls */}
      <div className="rounded-2xl border border-[#E6E2DA] bg-white p-4 sm:p-5 space-y-4">
        {mode === 'search' ? (
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8A98]" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (e.target.value.trim().length >= 2) markJourneyStep('usedSearch');
                }}
                placeholder="Search full scheme name or exact AMFI code (e.g. HDFC Flexi Cap, 122639)…"
                className="w-full rounded-xl border border-[#DCD7CC] bg-[#FAF9F6] py-2.5 pl-10 pr-10 text-[13.5px] text-[#142636] placeholder-[#8A99A8] outline-none transition-colors focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
              />
              {liveSearch.loading ? (
                <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#0F766E]" />
              ) : (
                searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[#7B8A98] hover:text-[#142636]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
              <span className="text-[#6B7A88]">Try:</span>
              {quickQueries.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setSearchInput(q);
                    markJourneyStep('usedSearch');
                  }}
                  className="rounded-md border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-1 font-medium text-[#334656] transition-colors hover:border-[#0F766E]/40 hover:text-[#0F766E]"
                >
                  {q}
                </button>
              ))}
            </div>
            {isShowingSearchResults && liveSearch.isServerCapLikely && (
              <div className="flex items-start gap-2 rounded-lg border border-[#E5CE99] bg-[#FCF7E8] px-3 py-2 text-[11.5px] text-[#7A5714]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p>
                  Showing 15 results — the public <code>api.mfapi.in/mf/search</code> endpoint caps each search response at 15 schemes. Type a more specific name (like &ldquo;HDFC Mid Cap Direct Growth&rdquo;) or switch to <strong>Browse All Schemes</strong>.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-[12.5px] text-[#4A5D6E]">
              <Database className="mr-1.5 inline h-4 w-4 text-[#0F766E]" />
              Showing schemes{' '}
              <strong className="tabular-nums text-[#142636]">
                {formatIndianNumber(startNum)} – {formatIndianNumber(endNum)}
              </strong>
              {browseTotalKnown !== null && (
                <span> of {formatIndianNumber(browseTotalKnown)}</span>
              )}{' '}
              from <code>GET /mf?limit={browseLimit}&amp;offset={browseCurrentOffset}</code>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={browseCurrentOffset === 0 || browseLoading}
                onClick={() => loadBrowseOffset(Math.max(0, browseCurrentOffset - browseLimit), 'page')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCD7CC] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#334656] hover:bg-[#FAF9F6] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev 100
              </button>
              <button
                type="button"
                disabled={!browseHasMore || browseLoading}
                onClick={() => loadBrowseOffset(browseCurrentOffset + browseLimit, 'page')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCD7CC] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#334656] hover:bg-[#FAF9F6] disabled:opacity-40"
              >
                Next 100
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => loadBrowseOffset(browseCurrentOffset, 'page', true)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCD7CC] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#4A5D6E] hover:bg-[#FAF9F6]"
                title="Refresh this page"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Honest Filters */}
        <div className="grid grid-cols-2 gap-3 border-t border-[#EFECE4] pt-4 sm:grid-cols-4">
          <label className="block text-[11.5px] font-medium text-[#5C6D7C]">
            Plan Type
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value as PlanType | 'ALL')}
              className="mt-1 w-full rounded-lg border border-[#DCD7CC] bg-[#FAF9F6] px-2.5 py-1.5 text-[12.5px] text-[#142636] outline-none focus:border-[#0F766E]"
            >
              <option value="ALL">All Plans</option>
              <option value="Direct">Direct</option>
              <option value="Regular">Regular</option>
              <option value="Unspecified">Unspecified</option>
            </select>
          </label>
          <label className="block text-[11.5px] font-medium text-[#5C6D7C]">
            Option
            <select
              value={optionFilter}
              onChange={(e) => setOptionFilter(e.target.value as OptionType | 'ALL')}
              className="mt-1 w-full rounded-lg border border-[#DCD7CC] bg-[#FAF9F6] px-2.5 py-1.5 text-[12.5px] text-[#142636] outline-none focus:border-[#0F766E]"
            >
              <option value="ALL">All Options</option>
              <option value="Growth">Growth</option>
              <option value="IDCW">IDCW</option>
              <option value="Bonus">Bonus</option>
              <option value="Other">Other</option>
            </select>
          </label>
          <label className="block text-[11.5px] font-medium text-[#5C6D7C]">
            Fund House (verified only)
            <select
              value={amcFilter}
              onChange={(e) => setAmcFilter(e.target.value)}
              disabled={verifiedAmcs.length === 0}
              className="mt-1 w-full rounded-lg border border-[#DCD7CC] bg-[#FAF9F6] px-2.5 py-1.5 text-[12.5px] text-[#142636] outline-none focus:border-[#0F766E] disabled:opacity-55"
            >
              <option value="ALL">
                {verifiedAmcs.length > 0 ? 'All Loaded AMCs' : 'Inspect a fund first'}
              </option>
              {verifiedAmcs.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[11.5px] font-medium text-[#5C6D7C]">
            Category (verified only)
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              disabled={verifiedCategories.length === 0}
              className="mt-1 w-full rounded-lg border border-[#DCD7CC] bg-[#FAF9F6] px-2.5 py-1.5 text-[12.5px] text-[#142636] outline-none focus:border-[#0F766E] disabled:opacity-55"
            >
              <option value="ALL">
                {verifiedCategories.length > 0 ? 'All Loaded Categories' : 'Inspect a fund first'}
              </option>
              {verifiedCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#6B7A88]">
          <span>
            Showing <strong className="tabular-nums text-[#142636]">{filteredList.length}</strong>{' '}
            of <strong className="tabular-nums text-[#142636]">{baseList.length}</strong> loaded schemes
            {mode === 'search' && !isShowingSearchResults && ' (type 2+ characters to search server-side, or switch to Browse All)'}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-[#0F766E] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Error State */}
      {(isShowingSearchResults ? liveSearch.error : browseError) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C63D2F]/25 bg-[#FDECE9] px-4 py-3 text-[13px] text-[#9E2B20]">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {isShowingSearchResults ? liveSearch.error : browseError}
          </span>
          <button
            type="button"
            onClick={() =>
              isShowingSearchResults ? liveSearch.retry() : loadBrowseOffset(browseCurrentOffset, 'page', true)
            }
            className="rounded-md border border-[#C63D2F]/40 bg-white px-3 py-1 text-[12px] font-semibold hover:bg-[#FAF1EF]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Results Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E6E2DA] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[13px]">
            <thead className="border-b border-[#EFECE4] bg-[#FAF9F6] text-[11.5px] font-semibold text-[#5C6D7C]">
              <tr>
                <th className="px-4 py-3">Full Scheme Name (AMFI)</th>
                <th className="px-3 py-3 w-[100px]">Code</th>
                <th className="px-3 py-3 w-[105px]">Plan</th>
                <th className="px-3 py-3 w-[95px]">Option</th>
                <th className="px-4 py-3 text-right w-[190px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EFE8]">
              {(isShowingSearchResults ? liveSearch.loading : browseLoading) &&
                filteredList.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-[#5C6D7C]">
                      <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#0F766E]" />
                      <p className="mt-2 text-[12.5px]">Loading live mutual fund schemes…</p>
                    </td>
                  </tr>
                )}

              {!(isShowingSearchResults ? liveSearch.loading : browseLoading) &&
                filteredList.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-[#5C6D7C]">
                      {isShowingSearchResults
                        ? 'No schemes matched your search. Try a simpler term or check the AMFI code.'
                        : 'No schemes match the selected filters in this loaded batch.'}
                    </td>
                  </tr>
                )}

              {filteredList.map((item) => {
                const selected = selectedCompareCodes.includes(item.schemeCode);
                return (
                  <tr key={item.schemeCode} className="transition-colors hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openSchemeDetail(item.schemeCode)}
                        className="text-left font-medium text-[#142636] hover:text-[#0F766E]"
                      >
                        {item.schemeName}
                      </button>
                      {(item.amc || item.category) && (
                        <p className="mt-0.5 text-[11px] text-[#6B7A88]">
                          {[item.amc, item.category].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="tabular-nums px-3 py-3 font-mono text-[12px] text-[#5C6D7C]">
                      {item.schemeCode}
                    </td>
                    <td className="px-3 py-3 text-[12px] text-[#334656]">{item.plan}</td>
                    <td className="px-3 py-3 text-[12px] text-[#334656]">{item.option}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openSchemeDetail(item.schemeCode)}
                          className="rounded-md border border-[#DCD7CC] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#334656] hover:bg-[#F2F0EA]"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.schemeCode)}
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                            selected
                              ? 'bg-[#0F766E] text-white'
                              : 'border border-[#0F766E]/30 bg-[#0F766E]/5 text-[#0F766E] hover:bg-[#0F766E]/10'
                          }`}
                        >
                          {selected ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                          {selected ? 'Added' : 'Compare'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Load More pagination footer (Browse mode) */}
        {mode === 'browse' && browseHasMore && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE4] bg-[#FAF9F6] px-4 py-3">
            <span className="text-[12px] text-[#5C6D7C]">
              Fetch next {browseLimit} unique schemes (offset {browseCurrentOffset + browseLimit})
            </span>
            <button
              type="button"
              disabled={browseLoadingMore}
              onClick={loadMoreSchemes}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0D665F] disabled:opacity-50"
            >
              {browseLoadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {browseLoadingMore ? 'Loading more…' : 'Load More Schemes'}
            </button>
          </div>
        )}
      </div>

      {/* Bottom shortcut when funds are selected */}
      {selectedCompareCodes.length >= 2 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0F766E]/25 bg-[#F2F8F7] px-4 py-3 text-[13px]">
          <span className="text-[#142636]">
            <strong>{selectedCompareCodes.length} schemes</strong> ready in your comparison basket.
          </span>
          <button
            type="button"
            onClick={() => setActivePage('compare')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#0D665F]"
          >
            Compare Side by Side
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
