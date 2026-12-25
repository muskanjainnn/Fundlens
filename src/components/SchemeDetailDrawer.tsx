import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  Check,
  Database,
  Loader2,
  Plus,
  X,
} from 'lucide-react';
import { useFundLens } from '../context/FundLensContext';
import { SchemeAnalysis } from '../types/fund';
import {
  formatDisplayDate,
  formatNav,
  formatPercent,
  formatRatio,
  formatTimestamp,
} from '../utils/formatters';
import { InfoTooltip } from './InfoTooltip';

export const SchemeDetailDrawer: React.FC = () => {
  const {
    inspectedSchemeCode,
    closeSchemeDetail,
    getSchemeAnalysis,
    selectedCompareCodes,
    toggleCompare,
    setActivePage,
    openBuddy,
  } = useFundLens();

  const [analysis, setAnalysis] = useState<SchemeAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    if (inspectedSchemeCode === null) {
      setAnalysis(null);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getSchemeAnalysis(inspectedSchemeCode)
      .then((res) => {
        if (!cancelled) setAnalysis(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load scheme details.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [inspectedSchemeCode, getSchemeAnalysis, retryTick]);

  if (inspectedSchemeCode === null) return null;

  const isSelected = selectedCompareCodes.includes(inspectedSchemeCode);

  return (
    <div className="print:hidden fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-[#142636]/25 backdrop-blur-[2px]"
        onClick={closeSchemeDetail}
        aria-hidden="true"
      />
      <div className="animate-fl-enter relative flex h-full w-full max-w-lg flex-col border-l border-[#E6E2DA] bg-[#FAF9F6] shadow-2xl shadow-[#142636]/15">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E2DA] bg-white px-6 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#6B7A88]">
              AMFI Scheme Code <span className="font-mono text-[#334656]">{inspectedSchemeCode}</span>
            </p>
            <h2 className="mt-1 text-[16px] leading-snug font-semibold text-[#142636]">
              {analysis?.schemeName || (error ? `Scheme ${inspectedSchemeCode}` : 'Loading scheme details…')}
            </h2>
            {analysis && (
              <p className="mt-1 text-[12px] text-[#5C6D7C]">
                {analysis.amc} · {analysis.category}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={closeSchemeDetail}
            aria-label="Close scheme drawer"
            className="rounded-lg p-1.5 text-[#6B7A88] transition-colors hover:bg-[#F7F6F2] hover:text-[#142636]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 text-[#5C6D7C]">
              <Loader2 className="h-6 w-6 animate-spin text-[#0F766E]" />
              <p className="mt-3 text-[13px]">Fetching live NAV history from MFAPI…</p>
            </div>
          )}

          {error && !loading && (
            <div className="rounded-xl border border-[#C63D2F]/25 bg-[#FDECE9] p-4 text-[13px] text-[#9E2B20]">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="space-y-2.5">
                  <div>
                    <p className="font-semibold">Unable to fetch scheme data</p>
                    <p className="mt-1 opacity-90">{error}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRetryTick((t) => t + 1)}
                    className="rounded-lg border border-[#C63D2F]/35 bg-white px-3 py-1.5 text-[12px] font-semibold text-[#9E2B20] hover:bg-[#FAF1EF]"
                  >
                    Retry
                  </button>
                </div>
              </div>
            </div>
          )}

          {analysis && !loading && (
            <>
              {/* Latest NAV */}
              <div className="rounded-xl border border-[#E6E2DA] bg-white p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#5C6D7C]">
                      Price of one fund unit (NAV)
                      <InfoTooltip text="Net Asset Value (NAV) is the current market price of one unit of this mutual fund after daily expenses." />
                    </p>
                    <p className="tabular-nums mt-1 font-mono text-[26px] font-semibold text-[#142636]">
                      {analysis.latestNav !== null ? formatNav(analysis.latestNav) : 'Not Available'}
                    </p>
                  </div>
                  {analysis.dayChangePct !== null && (
                    <span
                      className={`tabular-nums rounded-md px-2 py-0.5 font-mono text-[12px] font-semibold ${
                        analysis.dayChangePct >= 0
                          ? 'bg-[#E6F4EC] text-[#1F7A52]'
                          : 'bg-[#FDECE9] text-[#B83227]'
                      }`}
                    >
                      {formatPercent(analysis.dayChangePct, { decimals: 2, showPlus: true })} (1D)
                    </span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#F0EDE6] pt-3 text-[11.5px] text-[#5C6D7C]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#0F766E]" />
                    NAV date: <strong className="font-medium text-[#142636]">{formatDisplayDate(analysis.latestNavDate)}</strong>
                  </span>
                  <span>
                    Plan: <strong className="font-medium text-[#142636]">{analysis.plan}</strong> · Option:{' '}
                    <strong className="font-medium text-[#142636]">{analysis.option}</strong>
                  </span>
                </div>
              </div>

              {/* Returns */}
              <div className="rounded-xl border border-[#E6E2DA] bg-white p-4">
                <h3 className="text-[13px] font-semibold text-[#142636]">
                  Historical Returns
                  <span className="ml-2 text-[11.5px] font-normal text-[#5C6D7C]">
                    (average yearly growth for 1Y+)
                  </span>
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {[
                    { label: '1 Year', metric: analysis.returns.oneYear },
                    { label: '3 Year CAGR', metric: analysis.returns.threeYear },
                    { label: '5 Year CAGR', metric: analysis.returns.fiveYear },
                    { label: 'Since Inception', metric: analysis.returns.sinceInception },
                  ].map(({ label, metric }) => (
                    <div
                      key={label}
                      className="rounded-lg border border-[#EFECE4] bg-[#FAF9F6] px-3 py-2.5"
                    >
                      <p className="text-[11px] font-medium text-[#5C6D7C]">{label}</p>
                      <p
                        className={`tabular-nums mt-0.5 font-mono text-[15px] font-semibold ${
                          metric.value === null
                            ? 'text-[#7B8A98]'
                            : metric.value >= 0
                            ? 'text-[#1F7A52]'
                            : 'text-[#B83227]'
                        }`}
                      >
                        {metric.value !== null ? formatPercent(metric.value, { decimals: 2, showPlus: true }) : 'Not Available'}
                      </p>
                      {metric.startDate && (
                        <p className="mt-0.5 text-[10px] text-[#7B8A98]">
                          From {formatDisplayDate(metric.startDate)}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Risk Metrics */}
              <div className="rounded-xl border border-[#E6E2DA] bg-white p-4">
                <h3 className="text-[13px] font-semibold text-[#142636]">Risk Snapshot</h3>
                <p className="mt-0.5 text-[11.5px] text-[#5C6D7C]">{analysis.risk.windowLabel}</p>
                {analysis.risk.insufficientHistoryReason && (
                  <p className="mt-2 rounded-lg border border-[#E5CE99] bg-[#FCF7E8] px-3 py-2 text-[11.5px] text-[#7A5714]">
                    {analysis.risk.insufficientHistoryReason}
                  </p>
                )}
                <div className="mt-3 space-y-2.5 text-[12.5px]">
                  <div className="flex items-center justify-between border-b border-[#F2EFE8] pb-2">
                    <span className="inline-flex items-center gap-1 text-[#4A5D6E]">
                      How much returns fluctuate (Std Dev)
                      <InfoTooltip text="Annualised Standard Deviation measures how much returns jump up and down. Lower means a steadier ride." />
                    </span>
                    <span className="tabular-nums font-mono font-semibold text-[#142636]">
                      {analysis.risk.standardDeviation !== null
                        ? `${analysis.risk.standardDeviation.toFixed(2)}%`
                        : 'Not Available'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-[#F2EFE8] pb-2">
                    <span className="inline-flex items-center gap-1 text-[#4A5D6E]">
                      Biggest fall from high (Max Drawdown)
                      <InfoTooltip text="The largest peak-to-trough decline observed in this fund's historical NAV window." />
                    </span>
                    <span
                      className={`tabular-nums font-mono font-semibold ${
                        analysis.risk.maxDrawdown !== null ? 'text-[#B83227]' : 'text-[#7B8A98]'
                      }`}
                    >
                      {analysis.risk.maxDrawdown !== null
                        ? `${analysis.risk.maxDrawdown.toFixed(2)}%`
                        : 'Not Available'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[#4A5D6E]">
                      Return vs risk taken (Sharpe Ratio)
                      <InfoTooltip text="Extra annual return above a 6.5% risk-free proxy divided by fluctuation. Higher generally means smoother risk-adjusted performance." />
                    </span>
                    <span className="tabular-nums font-mono font-semibold text-[#142636]">
                      {formatRatio(analysis.risk.sharpeRatio, 2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Fields honestly unavailable */}
              <div className="rounded-xl border border-[#E6E2DA] bg-white p-4">
                <h3 className="text-[13px] font-semibold text-[#142636]">Additional Facts</h3>
                <p className="mt-0.5 text-[11px] text-[#6B7A88]">
                  Not supplied by the free AMFI/MFAPI feed — FundLens never invents missing values.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
                  {[
                    ['Annual fee (Expense Ratio)', analysis.expenseRatio],
                    ['Fund size (AUM)', analysis.aum],
                    ['Fund Manager', analysis.fundManager],
                    ['Official Benchmark', analysis.benchmark],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="rounded-lg bg-[#FAF9F6] px-3 py-2">
                      <p className="text-[10.5px] text-[#6B7A88]">{k}</p>
                      <p className="mt-0.5 font-medium text-[#7B8A98]">{v || 'Not Available'}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Source footer */}
              <div className="flex items-start gap-2 rounded-lg bg-[#F0EFE9] px-3 py-2.5 text-[11px] text-[#5C6D7C]">
                <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                <div>
                  <p>Source: {analysis.sourceName}</p>
                  <p className="mt-0.5">
                    Fetched: {formatTimestamp(analysis.lastFetchedAt)} · History points:{' '}
                    {analysis.navHistory.length.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Sticky footer actions */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#E6E2DA] bg-white px-6 py-3.5">
          <button
            type="button"
            onClick={() => toggleCompare(inspectedSchemeCode)}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-semibold transition-colors ${
              isSelected
                ? 'border border-[#0F766E]/30 bg-[#0F766E]/10 text-[#0F766E]'
                : 'bg-[#0F766E] text-white hover:bg-[#0D665F]'
            }`}
          >
            {isSelected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {isSelected ? 'Added to Compare' : 'Add to Compare'}
          </button>
          <button
            type="button"
            onClick={() => {
              closeSchemeDetail();
              setActivePage('compare');
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#DCD7CC] bg-white px-3.5 py-2 text-[13px] font-medium text-[#142636] transition-colors hover:bg-[#F7F6F2]"
          >
            Compare
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              closeSchemeDetail();
              openBuddy('Explain my comparison funds');
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#DCD7CC] bg-white px-3 py-2 text-[13px] font-medium text-[#0F766E] transition-colors hover:bg-[#0F766E]/5"
          >
            Ask Buddy
          </button>
        </div>
      </div>
    </div>
  );
};
