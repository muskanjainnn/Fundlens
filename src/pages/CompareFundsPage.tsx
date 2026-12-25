import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { InfoTooltip } from '../components/InfoTooltip';
import { useFundLens } from '../context/FundLensContext';
import { useLiveSchemeSearch } from '../hooks/useLiveSchemeSearch';
import { SchemeAnalysis } from '../types/fund';
import { calculateProxyBeta } from '../utils/financialMath';
import {
  formatDisplayDate,
  formatNav,
  formatPercent,
  formatRatio,
} from '../utils/formatters';

export const CompareFundsPage: React.FC = () => {
  const {
    selectedCompareCodes,
    compareAnalyses,
    compareLoading,
    compareErrors,
    niftyProxyAnalysis,
    addToCompare,
    removeFromCompare,
    retryScheme,
    openSchemeDetail,
    openBuddy,
    setActivePage,
  } = useFundLens();

  const [pickerQuery, setPickerQuery] = useState('');
  const [showBeta, setShowBeta] = useState(true);
  const pickerSearch = useLiveSchemeSearch(pickerQuery);

  const schemes: Array<{ code: number; data: SchemeAnalysis | null; loading: boolean; error?: string }> =
    useMemo(
      () =>
        selectedCompareCodes.map((code) => ({
          code,
          data: compareAnalyses[code] || null,
          loading: Boolean(compareLoading[code]),
          error: compareErrors[code],
        })),
      [selectedCompareCodes, compareAnalyses, compareLoading, compareErrors]
    );

  const loadedSchemes = schemes.map((s) => s.data).filter((d): d is SchemeAnalysis => Boolean(d));

  const exportCsv = () => {
    if (loadedSchemes.length === 0) return;
    const headers = ['Metric', ...loadedSchemes.map((s) => `"${s.schemeName.replace(/"/g, '""')}"`)];
    const rows: Array<string[]> = [
      ['AMFI Scheme Code', ...loadedSchemes.map((s) => String(s.schemeCode))],
      ['Fund House (AMC)', ...loadedSchemes.map((s) => `"${s.amc}"`)],
      ['Category', ...loadedSchemes.map((s) => `"${s.category}"`)],
      ['Plan / Option', ...loadedSchemes.map((s) => `${s.plan} / ${s.option}`)],
      ['Latest NAV (INR)', ...loadedSchemes.map((s) => (s.latestNav !== null ? s.latestNav.toFixed(4) : 'Not Available'))],
      ['NAV Date', ...loadedSchemes.map((s) => s.latestNavDate || 'Not Available')],
      ['1Y Return (%)', ...loadedSchemes.map((s) => (s.returns.oneYear.value !== null ? s.returns.oneYear.value.toFixed(2) : 'Not Available'))],
      ['3Y CAGR (%)', ...loadedSchemes.map((s) => (s.returns.threeYear.value !== null ? s.returns.threeYear.value.toFixed(2) : 'Not Available'))],
      ['5Y CAGR (%)', ...loadedSchemes.map((s) => (s.returns.fiveYear.value !== null ? s.returns.fiveYear.value.toFixed(2) : 'Not Available'))],
      ['Since Inception CAGR (%)', ...loadedSchemes.map((s) => (s.returns.sinceInception.value !== null ? s.returns.sinceInception.value.toFixed(2) : 'Not Available'))],
      ['Std Dev (%)', ...loadedSchemes.map((s) => (s.risk.standardDeviation !== null ? s.risk.standardDeviation.toFixed(2) : 'Not Available'))],
      ['Sharpe Ratio', ...loadedSchemes.map((s) => (s.risk.sharpeRatio !== null ? s.risk.sharpeRatio.toFixed(2) : 'Not Available'))],
      ['Max Drawdown (%)', ...loadedSchemes.map((s) => (s.risk.maxDrawdown !== null ? s.risk.maxDrawdown.toFixed(2) : 'Not Available'))],
      ['Expense Ratio', ...loadedSchemes.map(() => 'Not Available')],
      ['AUM', ...loadedSchemes.map(() => 'Not Available')],
      ['Fund Manager', ...loadedSchemes.map(() => 'Not Available')],
      ['Benchmark', ...loadedSchemes.map(() => 'Not Available')],
    ];
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fundlens-comparison.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#142636]">Compare Funds</h1>
          <p className="mt-1 text-[13.5px] text-[#5C6D7C]">
            Side-by-side comparison for 2 to 4 Indian mutual funds. Unavailable fields are clearly marked <strong>Not Available</strong> — never guessed.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openBuddy('Explain my comparison funds')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD7CC] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#0F766E] hover:bg-[#0F766E]/5"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Explain with Buddy
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={loadedSchemes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD7CC] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#142636] hover:bg-[#FAF9F6] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Add-scheme quick live search */}
      {selectedCompareCodes.length < 4 && (
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <p className="text-[12.5px] font-semibold text-[#142636]">
              Add a fund to compare ({selectedCompareCodes.length}/4 selected)
            </p>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] text-[#5C6D7C]">
              <input
                type="checkbox"
                checked={showBeta}
                onChange={(e) => setShowBeta(e.target.checked)}
                className="accent-[#0F766E]"
              />
              Show Beta vs Nifty 50 proxy
            </label>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8A98]" />
            <input
              type="text"
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder="Search scheme name or AMFI code (e.g. UTI Nifty 50, SBI Liquid)…"
              className="w-full rounded-lg border border-[#DCD7CC] bg-[#FAF9F6] py-2 pl-9 pr-9 text-[13px] text-[#142636] placeholder-[#8A99A8] outline-none focus:border-[#0F766E] focus:bg-white"
            />
            {pickerSearch.loading && (
              <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#0F766E]" />
            )}
          </div>
          {pickerQuery.trim().length >= 2 && (
            <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-[#EFECE4] bg-white divide-y divide-[#F2EFE8]">
              {pickerSearch.items.length === 0 && !pickerSearch.loading && (
                <p className="px-3 py-2.5 text-[12px] text-[#6B7A88]">No schemes found.</p>
              )}
              {pickerSearch.items.slice(0, 6).map((item) => {
                const already = selectedCompareCodes.includes(item.schemeCode);
                return (
                  <div
                    key={item.schemeCode}
                    className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-[#FAF9F6]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium text-[#142636]">
                        {item.schemeName}
                      </p>
                      <p className="text-[10.5px] text-[#6B7A88]">
                        Code {item.schemeCode} · {item.plan} · {item.option}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={already}
                      onClick={() => {
                        addToCompare(item.schemeCode);
                        setPickerQuery('');
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#0F766E] px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-[#0D665F] disabled:bg-[#E6E2DA] disabled:text-[#6B7A88]"
                    >
                      <Plus className="h-3 w-3" />
                      {already ? 'Added' : 'Add'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Side-by-side table */}
      {selectedCompareCodes.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-10 text-center">
          <p className="text-[15px] font-semibold text-[#142636]">No funds selected yet</p>
          <p className="mt-1 text-[13px] text-[#5C6D7C]">
            Use the search bar above or visit Explore Funds to pick 2 to 4 mutual funds.
          </p>
          <button
            type="button"
            onClick={() => setActivePage('explorer')}
            className="mt-4 rounded-lg bg-[#0F766E] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0D665F]"
          >
            Explore Funds
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#E6E2DA] bg-white shadow-sm shadow-[#142636]/[0.02]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[#E6E2DA] bg-[#FAF9F6] align-top">
                  <th className="w-[230px] px-4 py-4 text-[12px] font-semibold text-[#5C6D7C]">
                    Metric (Plain meaning)
                  </th>
                  {schemes.map(({ code, data, loading, error }) => (
                    <th key={code} className="min-w-[180px] border-l border-[#EFECE4] px-4 py-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono text-[10.5px] font-medium text-[#6B7A88]">
                            Code {code}
                          </span>
                          <button
                            type="button"
                            onClick={() => openSchemeDetail(code)}
                            className="mt-0.5 block text-left text-[13px] leading-snug font-semibold text-[#142636] hover:text-[#0F766E]"
                          >
                            {data?.schemeName || (loading ? 'Loading scheme…' : `Scheme ${code}`)}
                          </button>
                          {error && (
                            <div className="mt-1.5 space-y-1">
                              <span className="inline-flex items-center gap-1 text-[11px] font-normal text-[#B83227]">
                                <AlertCircle className="h-3 w-3 shrink-0" /> {error}
                              </span>
                              <button
                                type="button"
                                onClick={() => retryScheme(code)}
                                className="block rounded border border-[#C63D2F]/30 bg-[#FDECE9] px-2 py-0.5 text-[10.5px] font-semibold text-[#9E2B20] hover:bg-[#FADCD7]"
                              >
                                Retry
                              </button>
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCompare(code)}
                          aria-label={`Remove scheme ${code}`}
                          className="shrink-0 rounded p-1 text-[#7B8A98] hover:bg-[#EFECE4] hover:text-[#B83227]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EFE8]">
                <SectionRow colSpan={schemes.length + 1} label="Snapshot" />
                <MetricRow
                  label="Price of one fund unit"
                  sublabel="NAV (Net Asset Value)"
                  tooltip="Current market price of one unit of this fund. A lower NAV does not mean cheaper or better."
                  values={schemes.map((s) =>
                    s.data && s.data.latestNav !== null ? formatNav(s.data.latestNav) : 'Not Available'
                  )}
                  mono
                />
                <MetricRow
                  label="NAV Date"
                  values={schemes.map((s) => (s.data ? formatDisplayDate(s.data.latestNavDate) : '—'))}
                />
                <MetricRow
                  label="Fund House (AMC)"
                  values={schemes.map((s) => s.data?.amc || 'Not Available')}
                />
                <MetricRow
                  label="Category"
                  values={schemes.map((s) => s.data?.category || 'Not Available')}
                />
                <MetricRow
                  label="Plan / Option"
                  values={schemes.map((s) => (s.data ? `${s.data.plan} · ${s.data.option}` : '—'))}
                />

                <SectionRow colSpan={schemes.length + 1} label="Historical Returns (not guaranteed)" />
                <ReturnRow
                  label="1 Year Return"
                  sublabel="Average yearly growth"
                  tooltip="Exact 1-year date-matched trailing return calculated from real AMFI NAV observations."
                  values={schemes.map((s) => s.data?.returns.oneYear.value ?? null)}
                />
                <ReturnRow
                  label="3 Year Return"
                  sublabel="CAGR (Average yearly growth)"
                  tooltip="Compound Annual Growth Rate over the trailing 3-year window."
                  values={schemes.map((s) => s.data?.returns.threeYear.value ?? null)}
                />
                <ReturnRow
                  label="5 Year Return"
                  sublabel="CAGR (Average yearly growth)"
                  tooltip="Compound Annual Growth Rate over the trailing 5-year window."
                  values={schemes.map((s) => s.data?.returns.fiveYear.value ?? null)}
                />
                <ReturnRow
                  label="Since Inception"
                  sublabel="CAGR since earliest NAV"
                  tooltip="Annualised return from the first available NAV record in MFAPI."
                  values={schemes.map((s) => s.data?.returns.sinceInception.value ?? null)}
                />

                <SectionRow colSpan={schemes.length + 1} label="Risk & Stability" />
                <MetricRow
                  label="How much returns fluctuate"
                  sublabel="Standard Deviation (annualised)"
                  tooltip="Measures how widely daily returns swing around the average. Lower means a calmer ride."
                  values={schemes.map((s) =>
                    s.data?.risk.standardDeviation !== null && s.data?.risk.standardDeviation !== undefined
                      ? `${s.data.risk.standardDeviation.toFixed(2)}%`
                      : 'Not Available'
                  )}
                  mono
                />
                <MetricRow
                  label="Return compared with risk taken"
                  sublabel="Sharpe Ratio (6.5% risk-free proxy)"
                  tooltip="Return earned above a 6.5% T-Bill proxy per unit of volatility. Higher generally means better risk-adjusted performance."
                  values={schemes.map((s) => formatRatio(s.data?.risk.sharpeRatio ?? null, 2))}
                  mono
                />
                <MetricRow
                  label="Biggest fall from a previous high"
                  sublabel="Maximum Drawdown"
                  tooltip="Largest peak-to-trough percentage drop recorded in the measured historical window."
                  values={schemes.map((s) =>
                    s.data?.risk.maxDrawdown !== null && s.data?.risk.maxDrawdown !== undefined
                      ? `${s.data.risk.maxDrawdown.toFixed(2)}%`
                      : 'Not Available'
                  )}
                  mono
                  tone="negative"
                />
                {showBeta && (
                  <MetricRow
                    label="Market sensitivity (Proxy Beta)"
                    sublabel="vs UTI Nifty 50 Index proxy"
                    tooltip="Approximates how strongly a fund moves compared with the Nifty 50 index. ~1.0 moves with the market."
                    values={schemes.map((s) => {
                      if (!s.data || !niftyProxyAnalysis) return 'Not Available';
                      const { beta } = calculateProxyBeta(s.data.navHistory, niftyProxyAnalysis.navHistory);
                      return formatRatio(beta, 2);
                    })}
                    mono
                  />
                )}

                <SectionRow colSpan={schemes.length + 1} label="Unavailable in Free AMFI Feed" />
                <MetricRow
                  label="Annual fund management cost"
                  sublabel="Expense Ratio (TER)"
                  tooltip="Yearly percentage fee deducted by the fund house. Check the official factsheet or SID."
                  values={schemes.map(() => 'Not Available')}
                  muted
                />
                <MetricRow
                  label="Fund Size"
                  sublabel="AUM (Assets Under Management)"
                  tooltip="Total money managed in the scheme. Not published by api.mfapi.in."
                  values={schemes.map(() => 'Not Available')}
                  muted
                />
                <MetricRow
                  label="Fund Manager"
                  values={schemes.map(() => 'Not Available')}
                  muted
                />
                <MetricRow
                  label="Official Benchmark"
                  values={schemes.map(() => 'Not Available')}
                  muted
                />
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#EFECE4] bg-[#FAF9F6] px-4 py-2.5 text-[11px] text-[#6B7A88]">
            Source: Public AMFI NAV feed via api.mfapi.in. Returns are historical and never guaranteed.
          </div>
        </div>
      )}
    </div>
  );
};

const SectionRow: React.FC<{ colSpan: number; label: string }> = ({ colSpan, label }) => (
  <tr className="bg-[#F5F3EE]">
    <td colSpan={colSpan} className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-[#5C6D7C]">
      {label}
    </td>
  </tr>
);

const MetricRow: React.FC<{
  label: string;
  sublabel?: string;
  tooltip?: string;
  values: string[];
  mono?: boolean;
  muted?: boolean;
  tone?: 'negative';
}> = ({ label, sublabel, tooltip, values, mono, muted, tone }) => (
  <tr>
    <td className="px-4 py-3">
      <div className="flex items-center gap-1 font-medium text-[#142636]">
        <span>{label}</span>
        {tooltip && <InfoTooltip text={tooltip} />}
      </div>
      {sublabel && <p className="text-[11px] text-[#6B7A88]">{sublabel}</p>}
    </td>
    {values.map((v, i) => (
      <td
        key={i}
        className={`border-l border-[#F2EFE8] px-4 py-3 ${mono ? 'tabular-nums font-mono font-medium' : ''} ${
          v === 'Not Available' || muted
            ? 'text-[#8A99A8]'
            : tone === 'negative'
            ? 'text-[#B83227] font-semibold'
            : 'text-[#142636]'
        }`}
      >
        {v}
      </td>
    ))}
  </tr>
);

const ReturnRow: React.FC<{
  label: string;
  sublabel?: string;
  tooltip?: string;
  values: Array<number | null>;
}> = ({ label, sublabel, tooltip, values }) => (
  <tr>
    <td className="px-4 py-3">
      <div className="flex items-center gap-1 font-medium text-[#142636]">
        <span>{label}</span>
        {tooltip && <InfoTooltip text={tooltip} />}
      </div>
      {sublabel && <p className="text-[11px] text-[#6B7A88]">{sublabel}</p>}
    </td>
    {values.map((v, i) => (
      <td
        key={i}
        className={`tabular-nums border-l border-[#F2EFE8] px-4 py-3 font-mono font-semibold ${
          v === null ? 'text-[#8A99A8] font-normal' : v >= 0 ? 'text-[#1F7A52]' : 'text-[#B83227]'
        }`}
      >
        {v !== null ? formatPercent(v, { decimals: 2, showPlus: true }) : 'Not Available'}
      </td>
    ))}
  </tr>
);
