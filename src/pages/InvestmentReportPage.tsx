import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Compass,
  Loader2,
  MessageCircle,
  Printer,
  RotateCcw,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { AllocationDonutChart } from '../components/Charts';
import { InfoTooltip } from '../components/InfoTooltip';
import { useFundLens } from '../context/FundLensContext';
import { MANDATORY_DISCLAIMER } from '../data/finderCatalog';
import { SchemeAnalysis } from '../types/fund';
import { formatDisplayDate, formatNav, formatPercent, formatTimestamp } from '../utils/formatters';

export const InvestmentReportPage: React.FC = () => {
  const {
    report,
    setActivePage,
    getSchemeAnalysis,
    loadComparisonSet,
    openSchemeDetail,
    openBuddy,
  } = useFundLens();

  const [analyses, setAnalyses] = useState<Record<number, SchemeAnalysis>>({});
  const [loadingCodes, setLoadingCodes] = useState<Record<number, boolean>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});

  const fetchMatch = (code: number) => {
    setLoadingCodes((prev) => ({ ...prev, [code]: true }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[code];
      return next;
    });
    return getSchemeAnalysis(code)
      .then((res) => {
        setAnalyses((prev) => ({ ...prev, [code]: res }));
      })
      .catch((err) => {
        setErrors((prev) => ({
          ...prev,
          [code]: err instanceof Error ? err.message : 'Unable to fetch live NAV.',
        }));
      })
      .finally(() => {
        setLoadingCodes((prev) => ({ ...prev, [code]: false }));
      });
  };

  useEffect(() => {
    if (!report) return;
    let cancelled = false;
    for (const match of report.matches) {
      const code = match.schemeCode;
      setLoadingCodes((prev) => ({ ...prev, [code]: true }));
      getSchemeAnalysis(code)
        .then((res) => {
          if (!cancelled) {
            setAnalyses((prev) => ({ ...prev, [code]: res }));
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setErrors((prev) => ({
              ...prev,
              [code]: err instanceof Error ? err.message : 'Unable to fetch live NAV.',
            }));
          }
        })
        .finally(() => {
          if (!cancelled) {
            setLoadingCodes((prev) => ({ ...prev, [code]: false }));
          }
        });
    }
    return () => {
      cancelled = true;
    };
  }, [report, getSchemeAnalysis]);

  if (!report) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[#E6E2DA] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F766E]/10 text-[#0F766E]">
          <Compass className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-[22px] font-bold text-[#142636]">No Investment Report Yet</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[#5C6D7C]">
          Answer 7 quick beginner questions inside Find My Fund to generate your personalised educational report with suitable categories and live AMFI fund matches.
        </p>
        <button
          type="button"
          onClick={() => setActivePage('finder')}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#0D665F]"
        >
          <Compass className="h-4 w-4" />
          Start Find My Fund
        </button>
      </div>
    );
  }

  const bestMatch = report.matches[0];
  const altMatch = report.matches[1];
  const shortlistedCodes = report.matches.map((m) => m.schemeCode);

  return (
    <div className="space-y-6 pb-8">
      {/* Top Report Header */}
      <section className="print-card rounded-2xl border border-[#E6E2DA] bg-white p-6 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-[11.5px] font-bold tracking-wider text-[#0F766E]">
              YOUR FUNDLENS INVESTMENT REPORT
            </p>
            <h1 className="text-[26px] font-bold tracking-tight text-[#142636]">
              {report.profileLabel} Investor Profile
            </h1>
            <p className="text-[12px] text-[#6B7A88]">
              Generated on {formatTimestamp(report.generatedAt)} · Live NAVs fetched from api.mfapi.in
            </p>
          </div>

          <div className="print:hidden flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => loadComparisonSet(shortlistedCodes, true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0D665F]"
            >
              <Scale className="h-3.5 w-3.5" />
              Compare Shortlisted Funds
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD7CC] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#142636] hover:bg-[#FAF9F6]"
            >
              <Printer className="h-3.5 w-3.5" />
              Download / Print Report
            </button>
            <button
              type="button"
              onClick={() => setActivePage('finder')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD7CC] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#4A5D6E] hover:bg-[#FAF9F6]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retake
            </button>
          </div>
        </div>

        {report.safeguardNotice && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#1F7A52]/25 bg-[#F1F9F4] px-4 py-3 text-[12.5px] text-[#145338]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1F7A52]" />
            <p>{report.safeguardNotice}</p>
          </div>
        )}
      </section>

      {/* A. Your Investor Profile */}
      <section className="print-card rounded-2xl border border-[#E6E2DA] bg-white p-6">
        <h2 className="text-[16px] font-semibold text-[#142636]">A. Your Investor Profile</h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[#4A5D6E]">
          {report.profileExplanation}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Investment amount', report.amountLabel],
            ['Investment method', report.methodLabel],
            ['Main goal', report.goalLabel],
            ['Time horizon', report.durationLabel],
            ['Comfort with swings', report.riskComfortLabel],
            ['Profile label', `${report.profileLabel} (Score ${report.profileScore}/100)`],
          ].map(([label, val]) => (
            <div key={label} className="rounded-xl border border-[#EFECE4] bg-[#FAF9F6] px-3.5 py-3">
              <p className="text-[11px] font-medium text-[#6B7A88]">{label}</p>
              <p className="mt-0.5 text-[13px] font-semibold text-[#142636]">{val}</p>
            </div>
          ))}
        </div>
      </section>

      {/* B. Suitable Fund Categories */}
      <section className="print-card rounded-2xl border border-[#E6E2DA] bg-white p-6">
        <h2 className="text-[16px] font-semibold text-[#142636]">B. Suitable Fund Categories</h2>
        <p className="mt-1 text-[12.5px] text-[#5C6D7C]">
          Filtered by your time horizon, liquidity need, and fluctuation comfort — never by highest past return alone.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {report.suitableCategories.map((cat) => (
            <div key={cat.key} className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[14px] font-semibold text-[#142636]">{cat.label}</h3>
              </div>
              <p className="mt-1 text-[11.5px] font-medium text-[#0F766E]">
                Risk: {cat.riskLabel} · Horizon: {cat.typicalHorizon}
              </p>
              <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#4A5D6E]">
                {cat.whySuitable}
              </p>
              <p className="mt-2 border-t border-[#ECE8E0] pt-2 text-[11.5px] text-[#6B7A88]">
                <strong className="text-[#4A5D6E]">Watch out:</strong> {cat.watchOut}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* C. Recommended Fund Matches (live MFAPI data) */}
      <section className="print-card rounded-2xl border border-[#E6E2DA] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold text-[#142636]">
              C. Fund Matches to Research (Live AMFI / MFAPI Data)
            </h2>
            <p className="mt-1 text-[12.5px] text-[#5C6D7C]">
              Educational shortlist of real Direct Plan – Growth schemes. Missing metrics (like Expense Ratio &amp; AUM) are honestly shown as Not Available.
            </p>
          </div>
          <InfoTooltip text="Matches are chosen by horizon fit, liquidity safety, and category alignment — never ranked purely by highest historical return." />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {report.matches.map((match) => {
            const fund = analyses[match.schemeCode];
            const isLoading = loadingCodes[match.schemeCode];
            const err = errors[match.schemeCode];
            return (
              <div
                key={match.schemeCode}
                className="flex flex-col rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      match.slotLabel === 'Best Match'
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-[#E6E2DA] text-[#142636]'
                    }`}
                  >
                    {match.slotLabel}
                  </span>
                  <span className="tabular-nums font-mono text-[11.5px] font-semibold text-[#0F766E]">
                    Fit {match.matchScore}/100
                  </span>
                </div>

                {isLoading && !fund && (
                  <div className="flex items-center gap-2 py-6 text-[12.5px] text-[#5C6D7C]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
                    Fetching live NAV ({match.schemeCode})…
                  </div>
                )}

                {err && !fund && !isLoading && (
                  <div className="mt-3 space-y-2 rounded-lg bg-[#FDECE9] p-3 text-[12px] text-[#9E2B20]">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{err}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => fetchMatch(match.schemeCode)}
                      className="rounded border border-[#C63D2F]/35 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#9E2B20] hover:bg-[#FAF1EF]"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {fund && (
                  <div className="mt-3 flex flex-1 flex-col space-y-3">
                    <div>
                      <h3 className="text-[13.5px] leading-snug font-semibold text-[#142636]">
                        {fund.schemeName}
                      </h3>
                      <p className="mt-1 text-[11.5px] text-[#5C6D7C]">
                        {fund.amc} · {fund.category}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-[#7B8A98]">
                        AMFI Code {fund.schemeCode} · Expected risk: {match.expectedRiskLabel}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#ECE8E0] bg-white p-2.5 text-[11.5px]">
                      <div>
                        <p className="text-[10.5px] text-[#6B7A88]">Latest NAV</p>
                        <p className="tabular-nums font-mono font-semibold text-[#142636]">
                          {fund.latestNav !== null ? formatNav(fund.latestNav) : 'Not Available'}
                        </p>
                        <p className="text-[9.5px] text-[#7B8A98]">
                          {formatDisplayDate(fund.latestNavDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10.5px] text-[#6B7A88]">3Y Avg / yr</p>
                        <p
                          className={`tabular-nums font-mono font-semibold ${
                            fund.returns.threeYear.value === null
                              ? 'text-[#7B8A98]'
                              : fund.returns.threeYear.value >= 0
                              ? 'text-[#1F7A52]'
                              : 'text-[#B83227]'
                          }`}
                        >
                          {formatPercent(fund.returns.threeYear.value, { decimals: 1, showPlus: true })}
                        </p>
                        <p className="text-[9.5px] text-[#7B8A98]">
                          1Y: {formatPercent(fund.returns.oneYear.value, { decimals: 1, showPlus: true })}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10.5px] text-[#6B7A88]">Biggest fall</p>
                        <p className="tabular-nums font-mono font-semibold text-[#B83227]">
                          {fund.risk.maxDrawdown !== null
                            ? `${fund.risk.maxDrawdown.toFixed(1)}%`
                            : 'Not Available'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10.5px] text-[#6B7A88]">Annual fee (TER)</p>
                        <p className="font-medium text-[#7B8A98]">Not Available</p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[12px] text-[#4A5D6E]">
                      <p>
                        <strong className="text-[#142636]">Why shortlisted:</strong>{' '}
                        {match.whyShortlisted}
                      </p>
                      <p className="text-[11.5px] text-[#5C6D7C]">
                        <strong className="text-[#334656]">Things to consider:</strong>{' '}
                        {match.thingsToConsider[0]}
                      </p>
                    </div>

                    <div className="print:hidden mt-auto flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => openSchemeDetail(fund.schemeCode)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#DCD7CC] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#142636] hover:bg-[#F2F0EA]"
                      >
                        Explore Fund
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* D. Simple Explanation + E. Illustrative Allocation */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="print-card lg:col-span-6 rounded-2xl border border-[#E6E2DA] bg-white p-6 space-y-4">
          <h2 className="text-[16px] font-semibold text-[#142636]">
            D. Simple Explanation: Why These Options?
          </h2>
          <div className="space-y-3 text-[13px] leading-relaxed text-[#4A5D6E]">
            <div>
              <p className="font-semibold text-[#142636]">Horizon fit</p>
              <p className="mt-0.5">{report.explanation.horizonFit}</p>
            </div>
            <div>
              <p className="font-semibold text-[#142636]">Risk comfort fit</p>
              <p className="mt-0.5">{report.explanation.riskComfortFit}</p>
            </div>
            <div>
              <p className="font-semibold text-[#142636]">What to understand before investing</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-[12.5px]">
                {report.explanation.understandBeforeInvesting.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-[#142636]">What could make this unsuitable</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-[12.5px]">
                {report.explanation.whatCouldMakeUnsuitable.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="print-card lg:col-span-6 rounded-2xl border border-[#E6E2DA] bg-white p-6 space-y-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#142636]">
              E. Investment Allocation Illustration
            </h2>
            <p className="mt-1 text-[12px] text-[#5C6D7C]">
              Educational illustration only — not a personalised financial plan or guaranteed percentage mix.
            </p>
          </div>
          <AllocationDonutChart slices={report.allocation} />
        </section>
      </div>

      {/* F. Final Summary */}
      <section className="print-card rounded-2xl border border-[#0F766E]/25 bg-[#F2F8F7] p-6">
        <h2 className="text-[16px] font-semibold text-[#142636]">F. Final Summary</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-white p-3.5 border border-[#DCE5E3]">
            <p className="text-[11px] font-medium text-[#6B7A88]">Your Profile</p>
            <p className="mt-0.5 text-[14px] font-semibold text-[#142636]">{report.profileLabel}</p>
          </div>
          <div className="rounded-xl bg-white p-3.5 border border-[#DCE5E3]">
            <p className="text-[11px] font-medium text-[#6B7A88]">Top Category</p>
            <p className="mt-0.5 text-[13.5px] font-semibold text-[#142636]">
              {report.summary.topCategory}
            </p>
          </div>
          <div className="rounded-xl bg-white p-3.5 border border-[#DCE5E3]">
            <p className="text-[11px] font-medium text-[#6B7A88]">Best Match</p>
            <p className="mt-0.5 truncate text-[12.5px] font-semibold text-[#0F766E]">
              {bestMatch ? analyses[bestMatch.schemeCode]?.schemeName || `Scheme ${bestMatch.schemeCode}` : 'Not Available'}
            </p>
          </div>
          <div className="rounded-xl bg-white p-3.5 border border-[#DCE5E3]">
            <p className="text-[11px] font-medium text-[#6B7A88]">Alternative Match</p>
            <p className="mt-0.5 truncate text-[12.5px] font-semibold text-[#142636]">
              {altMatch ? analyses[altMatch.schemeCode]?.schemeName || `Scheme ${altMatch.schemeCode}` : 'Not Available'}
            </p>
          </div>
        </div>
        <p className="mt-4 text-[13px] text-[#334656]">
          <strong>Main risk to watch:</strong> {report.summary.mainRisk}
        </p>
        <p className="mt-1.5 text-[13px] text-[#334656]">
          <strong>Next step:</strong> {report.summary.nextStep}
        </p>

        <div className="print:hidden mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => loadComparisonSet(shortlistedCodes, true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0D665F]"
          >
            <Scale className="h-4 w-4" />
            Compare Shortlisted Funds
          </button>
          {bestMatch && (
            <button
              type="button"
              onClick={() => openSchemeDetail(bestMatch.schemeCode)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD7CC] bg-white px-4 py-2 text-[13px] font-semibold text-[#142636] hover:bg-[#FAF9F6]"
            >
              Explore Selected Fund
              <ArrowUpRight className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => openBuddy('How do I read my Investment Report?')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD7CC] bg-white px-4 py-2 text-[13px] font-semibold text-[#0F766E] hover:bg-[#0F766E]/5"
          >
            <MessageCircle className="h-4 w-4" />
            Ask Buddy to explain
          </button>
        </div>
      </section>

      {/* Mandatory Disclaimer prominent on report */}
      <div className="print-card rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-4 py-3 text-[11.5px] leading-relaxed text-[#5C6D7C]">
        <strong className="text-[#142636]">Important Disclaimer: </strong>
        {MANDATORY_DISCLAIMER}
      </div>
    </div>
  );
};
