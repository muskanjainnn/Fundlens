import React from 'react';
import { BookOpen, Database, ShieldCheck } from 'lucide-react';
import { MANDATORY_DISCLAIMER } from '../data/finderCatalog';
import { useFundLens } from '../context/FundLensContext';

const GLOSSARY = [
  {
    term: 'NAV (Net Asset Value)',
    plain: 'Price of one fund unit',
    detail: 'Calculated after each market day by dividing total fund value (minus daily expenses) by total units.',
  },
  {
    term: 'CAGR',
    plain: 'Average yearly growth',
    detail: 'Smooths out ups and downs into one compound yearly percentage over periods longer than 1 year.',
  },
  {
    term: 'Standard Deviation',
    plain: 'How much returns fluctuate',
    detail: 'Annualised volatility derived from daily NAV changes (× √252). Lower usually means a steadier ride.',
  },
  {
    term: 'Maximum Drawdown',
    plain: 'Biggest fall from a previous high',
    detail: 'Worst peak-to-trough percentage drop observed in the measured NAV window.',
  },
  {
    term: 'Sharpe Ratio',
    plain: 'Return compared with risk taken',
    detail: 'Measures excess annualised return above a 6.5% Indian T-Bill proxy per unit of volatility.',
  },
  {
    term: 'Expense Ratio (TER)',
    plain: 'Annual fund management cost',
    detail: 'Yearly fee deducted inside the NAV. Shown as Not Available here because MFAPI does not supply it.',
  },
  {
    term: 'Direct vs Regular Plan',
    plain: 'Lower-fee vs distributor plan',
    detail: 'Direct plans skip distributor commissions. FundLens preserves both variants separately with exact AMFI codes.',
  },
  {
    term: 'Growth vs IDCW',
    plain: 'Reinvest vs payout option',
    detail: 'Growth keeps profits compounding inside the NAV; IDCW may pay out distributions (not guaranteed).',
  },
];

export const MethodologyPage: React.FC = () => {
  const { setActivePage } = useFundLens();

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="flex items-center gap-2 text-[24px] font-bold tracking-tight text-[#142636]">
          <BookOpen className="h-6 w-6 text-[#0F766E]" />
          Learn &amp; Methodology
        </h1>
        <p className="mt-1 text-[13.5px] text-[#5C6D7C]">
          Plain-English definitions, exact formulas, live data transparency, and what FundLens intentionally leaves blank.
        </p>
      </div>

      {/* Beginner Glossary */}
      <section className="overflow-hidden rounded-2xl border border-[#E6E2DA] bg-white">
        <div className="border-b border-[#EFECE4] px-5 py-4">
          <h2 className="text-[16px] font-semibold text-[#142636]">Beginner Glossary</h2>
        </div>
        <div className="divide-y divide-[#F2EFE8]">
          {GLOSSARY.map((item) => (
            <div key={item.term} className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-12 sm:gap-4">
              <div className="sm:col-span-3">
                <p className="text-[13.5px] font-semibold text-[#142636]">{item.term}</p>
              </div>
              <div className="sm:col-span-3">
                <p className="text-[12.5px] font-medium text-[#0F766E]">{item.plain}</p>
              </div>
              <div className="sm:col-span-6">
                <p className="text-[12.5px] text-[#4A5D6E]">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Formulas */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 space-y-2.5">
          <h2 className="text-[15px] font-semibold text-[#142636]">Return &amp; Risk Formulas</h2>
          <ul className="space-y-2 text-[12.5px] leading-relaxed text-[#4A5D6E]">
            <li>
              <strong className="text-[#142636]">CAGR (1Y+):</strong>{' '}
              <code className="rounded bg-[#FAF9F6] px-1.5 py-0.5 font-mono text-[11.5px]">
                (NAV_end / NAV_start)^(365.25 / days) - 1
              </code>
            </li>
            <li>
              <strong className="text-[#142636]">Rolling 1Y Returns:</strong> Calculated across sampled historical dates once a scheme has roughly 2+ years of real NAV records.
            </li>
            <li>
              <strong className="text-[#142636]">Risk Metrics Window:</strong> Trailing 3 years (minimum 200 daily return observations required; otherwise marked Not Available).
            </li>
            <li>
              <strong className="text-[#142636]">Sharpe Risk-Free Proxy:</strong> Fixed at 6.50% p.a. (Indian 91-day T-Bill approximation).
            </li>
            <li>
              <strong className="text-[#142636]">SIP Formula:</strong>{' '}
              <code className="rounded bg-[#FAF9F6] px-1.5 py-0.5 font-mono text-[11.5px]">
                FV = P × [((1+i)^n - 1) / i] × (1+i)
              </code>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 space-y-2.5">
          <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-[#142636]">
            <Database className="h-4 w-4 text-[#0F766E]" />
            Data Sources &amp; Known Limitations
          </h2>
          <ul className="space-y-2 text-[12.5px] leading-relaxed text-[#4A5D6E]">
            <li>
              <strong className="text-[#142636]">Live API:</strong> Public Indian mutual fund feed at{' '}
              <code className="rounded bg-[#FAF9F6] px-1.5 py-0.5 font-mono text-[11.5px]">
                api.mfapi.in
              </code>{' '}
              (proxied server-side via <code>/api/mf/*</code> to avoid CDN CORS issues). No API keys or subscriptions required.
            </li>
            <li>
              <strong className="text-[#142636]">Search API Cap:</strong> The upstream{' '}
              <code>/mf/search?q=</code> endpoint caps results at 15 schemes per query. Use specific search terms or <strong>Browse All Schemes</strong> pagination (100 schemes per page).
            </li>
            <li>
              <strong className="text-[#142636]">No Invented Metadata:</strong> MFAPI does not publish Expense Ratio, AUM, Fund Manager, or official Benchmark — FundLens always shows <em>Not Available</em>.
            </li>
            <li>
              <strong className="text-[#142636]">FundLens Buddy:</strong> Powered by a built-in educational knowledge base plus your live comparison/report state — works offline with zero AI API keys.
            </li>
          </ul>
        </div>
      </section>

      {/* Regulatory & Educational Disclaimer */}
      <section className="rounded-2xl border border-[#DCE5E3] bg-[#F2F8F7] p-5">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-[#142636]">
          <ShieldCheck className="h-4 w-4 text-[#1F7A52]" />
          Educational Use Disclaimer
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-[#334656]">{MANDATORY_DISCLAIMER}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActivePage('finder')}
            className="rounded-lg bg-[#0F766E] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0D665F]"
          >
            Try Find My Fund
          </button>
          <button
            type="button"
            onClick={() => setActivePage('buddy')}
            className="rounded-lg border border-[#DCD7CC] bg-white px-4 py-2 text-[12.5px] font-semibold text-[#142636] hover:bg-[#FAF9F6]"
          >
            Ask FundLens Buddy
          </button>
        </div>
      </section>
    </div>
  );
};
