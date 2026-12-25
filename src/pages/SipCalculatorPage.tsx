import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, Info } from 'lucide-react';
import { SipGrowthChart } from '../components/Charts';
import { InfoTooltip } from '../components/InfoTooltip';
import { useFundLens } from '../context/FundLensContext';
import { calculateSip } from '../utils/financialMath';
import { formatINR } from '../utils/formatters';

export const SipCalculatorPage: React.FC = () => {
  const { markJourneyStep } = useFundLens();
  const [monthly, setMonthly] = useState(10000);
  const [expectedReturn, setExpectedReturn] = useState(12);
  const [years, setYears] = useState(10);
  const [stepUp, setStepUp] = useState(0);

  useEffect(() => {
    markJourneyStep('usedSip');
  }, [markJourneyStep]);

  const result = useMemo(
    () => calculateSip(monthly, expectedReturn, years, stepUp),
    [monthly, expectedReturn, years, stepUp]
  );

  const presets = [5000, 10000, 25000, 50000];

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="flex items-center gap-2 text-[24px] font-bold tracking-tight text-[#142636]">
          <Calculator className="h-6 w-6 text-[#0F766E]" />
          SIP Calculator
        </h1>
        <p className="mt-1 text-[13.5px] text-[#5C6D7C]">
          See how regular monthly investing can compound over time. All projections are <strong>hypothetical illustrations</strong> — actual mutual fund returns vary and are never guaranteed.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <section className="lg:col-span-5 rounded-2xl border border-[#E6E2DA] bg-white p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <label className="text-[13px] font-semibold text-[#142636]">
                Monthly SIP amount
              </label>
              <span className="tabular-nums rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] px-3 py-1 font-mono text-[14px] font-bold text-[#0F766E]">
                {formatINR(monthly)}
              </span>
            </div>
            <input
              type="range"
              min={500}
              max={100000}
              step={500}
              value={monthly}
              onChange={(e) => setMonthly(Number(e.target.value))}
              className="fundlens-range mt-3"
            />
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {presets.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setMonthly(amt)}
                  className={`rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                    monthly === amt
                      ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E]'
                      : 'border-[#E6E2DA] bg-[#FAF9F6] text-[#4A5D6E] hover:bg-[#F2F0EA]'
                  }`}
                >
                  {formatINR(amt)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#142636]">
                Expected yearly return (hypothetical)
                <InfoTooltip text="Assumed average annual return for illustration only. Mutual funds do not offer fixed or guaranteed interest rates." />
              </label>
              <span className="tabular-nums rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] px-3 py-1 font-mono text-[14px] font-bold text-[#142636]">
                {expectedReturn.toFixed(1)}%
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={20}
              step={0.5}
              value={expectedReturn}
              onChange={(e) => setExpectedReturn(Number(e.target.value))}
              className="fundlens-range mt-3"
            />
            <p className="mt-1.5 text-[11px] text-[#6B7A88]">
              Typical illustration ranges: ~6–7% debt · ~9–11% hybrid · ~11–13% long-term equity (never guaranteed).
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-[13px] font-semibold text-[#142636]">Time period</label>
              <span className="tabular-nums rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] px-3 py-1 font-mono text-[14px] font-bold text-[#142636]">
                {years} {years === 1 ? 'year' : 'years'}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={35}
              step={1}
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="fundlens-range mt-3"
            />
          </div>

          <div className="border-t border-[#EFECE4] pt-4">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#334656]">
                Optional annual step-up
                <InfoTooltip text="Increases your monthly SIP by this percentage once every year as income grows." />
              </label>
              <span className="tabular-nums font-mono text-[13px] font-semibold text-[#0F766E]">
                {stepUp}% / yr
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              step={1}
              value={stepUp}
              onChange={(e) => setStepUp(Number(e.target.value))}
              className="fundlens-range mt-2.5"
            />
          </div>
        </section>

        {/* Results & Chart */}
        <section className="lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E6E2DA] bg-white p-4">
              <p className="text-[11.5px] font-medium text-[#5C6D7C]">Total invested</p>
              <p className="tabular-nums mt-1 font-mono text-[20px] font-bold text-[#142636]">
                {formatINR(result.totalInvested)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E6E2DA] bg-white p-4">
              <p className="text-[11.5px] font-medium text-[#5C6D7C]">Hypothetical gains</p>
              <p className="tabular-nums mt-1 font-mono text-[20px] font-bold text-[#1F7A52]">
                {formatINR(result.estimatedGains)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#0F766E]/30 bg-[#F2F8F7] p-4">
              <p className="text-[11.5px] font-medium text-[#0F766E]">Estimated value</p>
              <p className="tabular-nums mt-1 font-mono text-[20px] font-bold text-[#142636]">
                {formatINR(result.estimatedValue)}
              </p>
              <p className="mt-0.5 text-[10.5px] text-[#4A5D6E]">
                {result.wealthMultiplier.toFixed(2)}× invested
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-[#142636]">
                Year-by-Year Growth (Hypothetical)
              </h2>
              <div className="flex items-center gap-4 text-[11.5px] text-[#5C6D7C]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#142636]" /> You put in
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#0F766E]" /> Est. gains
                </span>
              </div>
            </div>
            <SipGrowthChart rows={result.yearlyBreakdown} />
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#FAF9F6] px-3 py-2 text-[11.5px] text-[#5C6D7C]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
              <p>
                Calculated using the standard monthly SIP compounding formula before taxes and exit loads. Actual mutual fund returns fluctuate year to year and are not guaranteed.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Yearly Table */}
      <section className="overflow-hidden rounded-2xl border border-[#E6E2DA] bg-white">
        <div className="border-b border-[#EFECE4] px-5 py-3.5">
          <h2 className="text-[14.5px] font-semibold text-[#142636]">
            Annual Breakdown Table (Hypothetical)
          </h2>
        </div>
        <div className="max-h-72 overflow-auto">
          <table className="w-full min-w-[520px] text-left text-[12.5px]">
            <thead className="sticky top-0 border-b border-[#EFECE4] bg-[#FAF9F6] text-[11.5px] font-semibold text-[#5C6D7C]">
              <tr>
                <th className="px-5 py-2.5">Year</th>
                <th className="px-4 py-2.5 text-right">Amount Invested</th>
                <th className="px-4 py-2.5 text-right">Estimated Gains</th>
                <th className="px-5 py-2.5 text-right">Estimated Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EFE8]">
              {result.yearlyBreakdown.map((row) => (
                <tr key={row.year} className="hover:bg-[#FAF9F6]">
                  <td className="px-5 py-2 font-medium text-[#142636]">Year {row.year}</td>
                  <td className="tabular-nums px-4 py-2 text-right font-mono text-[#334656]">
                    {formatINR(row.investedAmount)}
                  </td>
                  <td className="tabular-nums px-4 py-2 text-right font-mono text-[#1F7A52]">
                    {formatINR(row.estimatedGain)}
                  </td>
                  <td className="tabular-nums px-5 py-2 text-right font-mono font-semibold text-[#142636]">
                    {formatINR(row.estimatedValue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
