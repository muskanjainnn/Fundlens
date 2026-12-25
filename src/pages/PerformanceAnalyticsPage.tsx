import React, { useMemo, useState } from 'react';
import { AlertCircle, Calculator, Loader2, MessageCircle } from 'lucide-react';
import {
  BENCHMARK_COLOR,
  CHART_COLORS,
  ChartSeriesInput,
  DrawdownChart,
  PerformanceChart,
  ReturnComparisonBarChart,
  RiskComparisonChart,
  RiskReturnScatterChart,
  RollingReturnsChart,
  RollingSeriesInput,
} from '../components/Charts';
import { InfoTooltip } from '../components/InfoTooltip';
import { useFundLens } from '../context/FundLensContext';
import { ChartDisplayMode, ChartPeriod, SchemeAnalysis } from '../types/fund';
import { calculateRollingOneYearReturns } from '../utils/financialMath';

const PERIODS: ChartPeriod[] = ['1M', '3M', '6M', '1Y', '3Y', '5Y', 'MAX'];

export const PerformanceAnalyticsPage: React.FC = () => {
  const {
    selectedCompareCodes,
    compareAnalyses,
    compareLoading,
    compareErrors,
    retryScheme,
    niftyProxyAnalysis,
    setActivePage,
    openBuddy,
  } = useFundLens();

  const [period, setPeriod] = useState<ChartPeriod>('3Y');
  const [displayMode, setDisplayMode] = useState<ChartDisplayMode>('indexed');
  const [includeBenchmark, setIncludeBenchmark] = useState<boolean>(true);

  const loadedSchemes = useMemo(
    () =>
      selectedCompareCodes
        .map((c) => compareAnalyses[c])
        .filter((a): a is SchemeAnalysis => Boolean(a)),
    [selectedCompareCodes, compareAnalyses]
  );

  const anyLoading = selectedCompareCodes.some((c) => Boolean(compareLoading[c]));
  const erroredCodes = selectedCompareCodes.filter((c) => Boolean(compareErrors[c]));

  const lineSeries: ChartSeriesInput[] = useMemo(() => {
    const items: ChartSeriesInput[] = loadedSchemes.map((s, idx) => ({
      id: String(s.schemeCode),
      label: s.schemeName,
      color: CHART_COLORS[idx % CHART_COLORS.length],
      analysis: s,
    }));
    if (
      includeBenchmark &&
      niftyProxyAnalysis &&
      !selectedCompareCodes.includes(niftyProxyAnalysis.schemeCode)
    ) {
      items.push({
        id: 'nifty-proxy',
        label: 'Nifty 50 Proxy (UTI Index)',
        color: BENCHMARK_COLOR,
        dashed: true,
        analysis: niftyProxyAnalysis,
      });
    }
    return items;
  }, [loadedSchemes, includeBenchmark, niftyProxyAnalysis, selectedCompareCodes]);

  const rollingSeries: RollingSeriesInput[] = useMemo(
    () =>
      loadedSchemes
        .map((s, idx) => ({
          id: String(s.schemeCode),
          label: s.schemeName,
          color: CHART_COLORS[idx % CHART_COLORS.length],
          points: calculateRollingOneYearReturns(s.navHistory),
        }))
        .filter((s) => s.points.length >= 10),
    [loadedSchemes]
  );

  if (selectedCompareCodes.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E6E2DA] bg-white p-10 text-center">
        <h1 className="text-[20px] font-bold text-[#142636]">Select Funds to See Analytics</h1>
        <p className="mt-2 text-[13.5px] text-[#5C6D7C]">
          Pick 2 to 4 mutual funds in Explore Funds or Compare Funds to plot real historical growth, risk, and rolling returns.
        </p>
        <button
          type="button"
          onClick={() => setActivePage('explorer')}
          className="mt-4 rounded-xl bg-[#0F766E] px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#0D665F]"
        >
          Explore Funds
        </button>
      </div>
    );
  }

  if (loadedSchemes.length === 0 && anyLoading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E6E2DA] bg-white py-16 text-[#5C6D7C]">
        <Loader2 className="h-6 w-6 animate-spin text-[#0F766E]" />
        <p className="mt-3 text-[13.5px]">Loading live AMFI historical NAV data…</p>
      </div>
    );
  }

  if (loadedSchemes.length === 0 && erroredCodes.length > 0) {
    return (
      <div className="rounded-2xl border border-[#C63D2F]/25 bg-[#FDECE9] p-6 text-center text-[#9E2B20]">
        <AlertCircle className="mx-auto h-6 w-6" />
        <h1 className="mt-3 text-[18px] font-bold">Unable to load chart data</h1>
        <p className="mt-1 text-[13px] opacity-90">{compareErrors[erroredCodes[0]]}</p>
        <button
          type="button"
          onClick={() => erroredCodes.forEach((c) => retryScheme(c))}
          className="mt-4 rounded-lg border border-[#C63D2F]/40 bg-white px-4 py-2 text-[13px] font-semibold hover:bg-[#FAF1EF]"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#142636]">Analytics</h1>
          <p className="mt-1 text-[13.5px] text-[#5C6D7C]">
            Visual charts built directly from live AMFI historical NAV observations — explained in plain language.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openBuddy('How do I read the Analytics charts?')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD7CC] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#0F766E] hover:bg-[#0F766E]/5"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          Explain these charts
        </button>
      </div>

      {/* Shared Legend */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E6E2DA] bg-white px-4 py-3 text-[12px]">
        {lineSeries.map((s) => (
          <span key={s.id} className="inline-flex items-center gap-2 min-w-0">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            <span className="truncate max-w-[260px] text-[#334656]" title={s.label}>
              {s.label}
            </span>
          </span>
        ))}
      </div>

      {/* 1. Performance Line Chart */}
      <section className="rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-1.5 text-[16px] font-semibold text-[#142636]">
              Fund Performance Over Time
              <InfoTooltip text="Indexed ₹100 view treats every fund as starting at ₹100 on the chosen start date so comparing different NAV prices is fair." />
            </h2>
            <p className="text-[12px] text-[#5C6D7C]">
              Interactive historical NAV comparison across selectable periods
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#E6E2DA] bg-[#FAF9F6] p-0.5 text-[11.5px]">
              {PERIODS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    period === p ? 'bg-white text-[#0F766E] shadow-sm' : 'text-[#5C6D7C] hover:text-[#142636]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <select
              value={displayMode}
              onChange={(e) => setDisplayMode(e.target.value as ChartDisplayMode)}
              className="rounded-lg border border-[#DCD7CC] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#142636] outline-none"
            >
              <option value="indexed">₹100 Invested View</option>
              <option value="percent">% Return View</option>
              <option value="nav">Actual NAV (₹)</option>
            </select>
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[#5C6D7C]">
          <input
            type="checkbox"
            checked={includeBenchmark}
            onChange={(e) => setIncludeBenchmark(e.target.checked)}
            className="accent-[#0F766E]"
          />
          Overlay Nifty 50 Index proxy (dashed line)
        </label>

        <PerformanceChart series={lineSeries} period={period} mode={displayMode} />

        <p className="border-t border-[#EFECE4] pt-3 text-[12px] leading-relaxed text-[#5C6D7C]">
          <strong>How to read this:</strong> Higher lines grew more over the selected period, but also look at how steeply they dip along the way. Past growth does not guarantee future results.
        </p>
      </section>

      {/* 2. Side-by-Side Return Comparison Bar Graph */}
      <section className="rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="flex items-center gap-1.5 text-[16px] font-semibold text-[#142636]">
            Side-by-Side Return Comparison
            <InfoTooltip text="CAGR (average yearly growth) smooths out ups and downs into a yearly percentage for periods of 1 year or more." />
          </h2>
          <p className="text-[12px] text-[#5C6D7C]">
            1-year, 3-year average yearly growth (CAGR), 5-year CAGR, and since-inception returns (%)
          </p>
        </div>
        <ReturnComparisonBarChart schemes={loadedSchemes} />
        <p className="border-t border-[#EFECE4] pt-3 text-[12px] leading-relaxed text-[#5C6D7C]">
          <strong>How to read this:</strong> Missing bars mean that scheme does not yet have enough real NAV history for that period. Longer windows (3Y, 5Y) give a calmer picture than 1Y alone.
        </p>
      </section>

      {/* 3. Risk Comparison Chart */}
      <section className="rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="flex items-center gap-1.5 text-[16px] font-semibold text-[#142636]">
            Risk Comparison: Fluctuation &amp; Biggest Fall
            <InfoTooltip text="Two beginner-friendly views of risk: how much a fund bounces around (Std Dev) and the worst historical drop from its peak (Max Drawdown)." />
          </h2>
          <p className="text-[12px] text-[#5C6D7C]">
            Comparing bumpiness and downside drops across your selected schemes
          </p>
        </div>
        <RiskComparisonChart schemes={loadedSchemes} />
        <p className="border-t border-[#EFECE4] pt-3 text-[12px] leading-relaxed text-[#5C6D7C]">
          <strong>How to read this:</strong> Shorter bars mean a calmer ride. Before picking a higher-return fund, ask yourself whether you could comfortably sit through its biggest fall.
        </p>
      </section>

      {/* 4. Rolling 1-Year Returns Chart (only real data >= 2Y) */}
      <section className="rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="flex items-center gap-1.5 text-[16px] font-semibold text-[#142636]">
            Rolling 1-Year Returns (Consistency Check)
            <InfoTooltip text="Instead of picking one lucky end date, rolling returns show what a 1-year investor earned across many different start dates." />
          </h2>
          <p className="text-[12px] text-[#5C6D7C]">
            Computed from real historical NAV observations (requires roughly 2+ years of history)
          </p>
        </div>
        <RollingReturnsChart series={rollingSeries} />
        <p className="border-t border-[#EFECE4] pt-3 text-[12px] leading-relaxed text-[#5C6D7C]">
          <strong>How to read this:</strong> Lines that stay closer together and dip below 0% less often have historically delivered a more predictable 1-year experience.
        </p>
      </section>

      {/* 5. Risk vs Return Scatter + Peak-to-Trough Drawdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E6E2DA] bg-white p-5 space-y-3">
          <div>
            <h2 className="text-[15.5px] font-semibold text-[#142636]">Risk vs Return Map</h2>
            <p className="text-[12px] text-[#5C6D7C]">
              Fluctuation (horizontal) vs 3Y/1Y average yearly return (vertical)
            </p>
          </div>
          <RiskReturnScatterChart schemes={loadedSchemes} />
          <p className="border-t border-[#EFECE4] pt-2.5 text-[11.5px] text-[#5C6D7C]">
            Dots closer to the shaded top-left zone achieved higher historical returns with smaller ups and downs.
          </p>
        </section>

        <section className="rounded-2xl border border-[#E6E2DA] bg-white p-5 space-y-3">
          <div>
            <h2 className="text-[15.5px] font-semibold text-[#142636]">
              Falls from Previous Highs (Drawdown)
            </h2>
            <p className="text-[12px] text-[#5C6D7C]">
              Percentage below each fund&apos;s peak NAV across the {period} period
            </p>
          </div>
          <DrawdownChart series={lineSeries} period={period} />
          <p className="border-t border-[#EFECE4] pt-2.5 text-[11.5px] text-[#5C6D7C]">
            A line at 0% means the fund was at an all-time high for that window. Deeper dips show longer or sharper recovery periods.
          </p>
        </section>
      </div>

      {/* Link to SIP growth chart */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE5E3] bg-[#F2F8F7] px-5 py-4">
        <div>
          <p className="text-[14px] font-semibold text-[#142636]">
            Want to see how a monthly SIP could grow over time?
          </p>
          <p className="text-[12px] text-[#4A5D6E]">
            Explore our hypothetical SIP Growth Chart with INR formatting and optional annual step-up.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActivePage('sip')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0D665F]"
        >
          <Calculator className="h-4 w-4" />
          Open SIP Calculator
        </button>
      </div>
    </div>
  );
};
