import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Compass, ShieldCheck } from 'lucide-react';
import { useFundLens } from '../context/FundLensContext';
import {
  EmergencySavingsStatus,
  FinderAnswers,
  InvestmentAmountBand,
  InvestmentDuration,
  InvestmentGoal,
  InvestmentMethod,
  LiquidityNeed,
  LossReaction,
  RiskComfort,
} from '../types/fund';

interface OptionCardProps {
  selected: boolean;
  title: string;
  description?: string;
  onClick: () => void;
}

const OptionCard: React.FC<OptionCardProps> = ({ selected, title, description, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex w-full items-start justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-all ${
      selected
        ? 'border-[#0F766E] bg-[#0F766E]/[0.06] shadow-sm shadow-[#0F766E]/10'
        : 'border-[#E6E2DA] bg-white hover:border-[#C9C3B7] hover:bg-[#FAF9F6]'
    }`}
  >
    <div className="min-w-0">
      <p className={`text-[14px] font-semibold ${selected ? 'text-[#0F766E]' : 'text-[#142636]'}`}>
        {title}
      </p>
      {description && <p className="mt-0.5 text-[12.5px] text-[#5C6D7C]">{description}</p>}
    </div>
    <span
      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
        selected
          ? 'border-[#0F766E] bg-[#0F766E] text-white'
          : 'border-[#C9C3B7] bg-white'
      }`}
    >
      {selected && <Check className="h-3 w-3" />}
    </span>
  </button>
);

const TOTAL_STEPS = 8; // 7 core questions + 1 optional emergency savings question

export const FindMyFundPage: React.FC = () => {
  const { finderAnswers, submitFinderAnswers, setActivePage } = useFundLens();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<FinderAnswers>(finderAnswers);
  const [customInput, setCustomInput] = useState<string>(
    finderAnswers.customAmountInr ? String(finderAnswers.customAmountInr) : '15000'
  );

  const progressPct = Math.round(((step + 1) / TOTAL_STEPS) * 100);

  const handleNext = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
      return;
    }
    const finalAnswers: FinderAnswers = {
      ...draft,
      customAmountInr:
        draft.amountBand === 'custom'
          ? Math.max(100, Number(customInput) || 15000)
          : undefined,
    };
    submitFinderAnswers(finalAnswers);
    setActivePage('report');
  };

  const handleBack = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0F766E]/10 text-[#0F766E]">
          <Compass className="h-5 w-5" />
        </div>
        <h1 className="text-[26px] font-bold tracking-tight text-[#142636]">
          Find My Fund
        </h1>
        <p className="text-[13.5px] text-[#5C6D7C]">
          7 short questions (plus 1 optional check) to build your calm, educational FundLens Investment Report.
        </p>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[12px] font-medium text-[#5C6D7C]">
          <span>
            Question {step + 1} of {TOTAL_STEPS}
            {step === 7 && <span className="ml-1.5 text-[#0F766E]">(Optional)</span>}
          </span>
          <span className="tabular-nums font-mono text-[#0F766E]">{progressPct}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6E2DA]">
          <div
            className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card (one question per screen) */}
      <div
        key={step}
        className="animate-fl-enter rounded-2xl border border-[#E6E2DA] bg-white p-6 shadow-sm shadow-[#142636]/[0.03] sm:p-7"
      >
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-[19px] font-semibold text-[#142636]">
                How much are you thinking of investing (in ₹)?
              </h2>
              <p className="mt-1 text-[13px] text-[#5C6D7C]">
                A rough range is completely fine — this helps tailor explanations.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(
                [
                  ['below_5k', 'Below ₹5,000'],
                  ['5k_25k', '₹5,000 – ₹25,000'],
                  ['25k_1l', '₹25,000 – ₹1 lakh'],
                  ['1l_5l', '₹1 lakh – ₹5 lakh'],
                  ['above_5l', 'Above ₹5 lakh'],
                  ['custom', 'Enter a custom amount'],
                ] as Array<[InvestmentAmountBand, string]>
              ).map(([id, label]) => (
                <OptionCard
                  key={id}
                  selected={draft.amountBand === id}
                  title={label}
                  onClick={() => setDraft((d) => ({ ...d, amountBand: id }))}
                />
              ))}
            </div>
            {draft.amountBand === 'custom' && (
              <div className="pt-1">
                <label
                  htmlFor="finder-custom-inr"
                  className="block text-[12px] font-medium text-[#4A5D6E]"
                >
                  Custom amount (INR)
                </label>
                <div className="relative mt-1.5 max-w-xs">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[14px] text-[#6B7A88]">
                    ₹
                  </span>
                  <input
                    id="finder-custom-inr"
                    type="number"
                    min={100}
                    step={500}
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    className="tabular-nums w-full rounded-lg border border-[#DCD7CC] bg-[#FAF9F6] py-2 pl-7 pr-3 font-mono text-[14px] text-[#142636] outline-none focus:border-[#0F766E] focus:bg-white"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-[19px] font-semibold text-[#142636]">
                How would you prefer to invest?
              </h2>
              <p className="mt-1 text-[13px] text-[#5C6D7C]">
                Most beginners start with a steady monthly SIP so timing the market feels less stressful.
              </p>
            </div>
            <div className="space-y-2.5">
              {(
                [
                  ['sip', 'Monthly SIP', 'Invest a fixed amount every month and average out market ups and downs.'],
                  ['lumpsum', 'One-time investment (Lumpsum)', 'Invest an available sum at once, suited when your time horizon matches.'],
                  ['both', 'Both / Not sure yet', 'Keep things flexible while learning how each method works.'],
                ] as Array<[InvestmentMethod, string, string]>
              ).map(([id, title, desc]) => (
                <OptionCard
                  key={id}
                  selected={draft.method === id}
                  title={title}
                  description={desc}
                  onClick={() => setDraft((d) => ({ ...d, method: id }))}
                />
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-[19px] font-semibold text-[#142636]">
                What is your main goal?
              </h2>
              <p className="mt-1 text-[13px] text-[#5C6D7C]">
                Pick the goal that feels closest to why you are researching mutual funds.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(
                [
                  ['wealth', 'Building long-term wealth'],
                  ['big_purchase', 'Saving for a big purchase'],
                  ['short_term', 'Short-term financial goal'],
                  ['retirement', 'Retirement planning'],
                  ['regular_income', 'Creating a regular income'],
                  ['learning', 'Exploring mutual funds / learning to invest'],
                ] as Array<[InvestmentGoal, string]>
              ).map(([id, title]) => (
                <OptionCard
                  key={id}
                  selected={draft.goal === id}
                  title={title}
                  onClick={() => setDraft((d) => ({ ...d, goal: id }))}
                />
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-[19px] font-semibold text-[#142636]">
                How long can you stay invested?
              </h2>
              <p className="mt-1 text-[13px] text-[#5C6D7C]">
                Short timelines need calmer funds so a sudden market dip doesn&apos;t hurt when you withdraw.
              </p>
            </div>
            <div className="space-y-2.5">
              {(
                [
                  ['lt_1y', 'Less than 1 year', 'Prioritise stability and easy access over stock-market growth.'],
                  ['1_3y', '1 – 3 years', 'Short horizon — heavy equity funds are usually unsuitable.'],
                  ['3_5y', '3 – 5 years', 'Medium window suited to debt or balanced hybrid blends.'],
                  ['5_7y', '5 – 7 years', 'Enough time to consider core diversified equity or hybrid funds.'],
                  ['gt_7y', 'More than 7 years', 'Long horizon that gives compounding time to work through cycles.'],
                ] as Array<[InvestmentDuration, string, string]>
              ).map(([id, title, desc]) => (
                <OptionCard
                  key={id}
                  selected={draft.duration === id}
                  title={title}
                  description={desc}
                  onClick={() => setDraft((d) => ({ ...d, duration: id }))}
                />
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-[19px] font-semibold text-[#142636]">
                How comfortable are you with ups and downs?
              </h2>
              <p className="mt-1 text-[13px] text-[#5C6D7C]">
                Higher growth potential almost always comes with larger temporary swings.
              </p>
            </div>
            <div className="space-y-2.5">
              {(
                [
                  ['low', 'Low risk', 'I prefer steadier values and small price changes, even if returns are lower.'],
                  ['moderate', 'Moderate risk', 'I am okay with modest dips in exchange for balanced long-term growth.'],
                  ['high', 'High risk', 'I understand equity markets swing sharply and accept temporary drops.'],
                ] as Array<[RiskComfort, string, string]>
              ).map(([id, title, desc]) => (
                <OptionCard
                  key={id}
                  selected={draft.riskComfort === id}
                  title={title}
                  description={desc}
                  onClick={() => setDraft((d) => ({ ...d, riskComfort: id }))}
                />
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-[19px] font-semibold text-[#142636]">
                Imagine your investment temporarily falls 15%. What would you do?
              </h2>
              <p className="mt-1 text-[13px] text-[#5C6D7C]">
                Be honest — there is no right or wrong answer here.
              </p>
            </div>
            <div className="space-y-2.5">
              {(
                [
                  ['withdraw', 'Feel uncomfortable and withdraw', 'I would rather move money somewhere calmer to avoid further falls.'],
                  ['monitor', 'Wait and monitor carefully', 'I would feel nervous at first, but give it time before deciding.'],
                  ['stay', 'Understand it and stay invested', 'I know market dips happen and would stay patient for my goal.'],
                ] as Array<[LossReaction, string, string]>
              ).map(([id, title, desc]) => (
                <OptionCard
                  key={id}
                  selected={draft.lossReaction === id}
                  title={title}
                  description={desc}
                  onClick={() => setDraft((d) => ({ ...d, lossReaction: id }))}
                />
              ))}
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-[19px] font-semibold text-[#142636]">
                Might you need this money soon?
              </h2>
              <p className="mt-1 text-[13px] text-[#5C6D7C]">
                Money needed anytime should never sit in volatile equity funds.
              </p>
            </div>
            <div className="space-y-2.5">
              {(
                [
                  ['anytime', 'Yes, I may need it anytime', 'Keep it in easily accessible, low-fluctuation categories.'],
                  ['1_3y', 'Maybe within 1 – 3 years', 'Avoid steep equity exposure to protect near-term plans.'],
                  ['several_years', 'No, I can leave it for several years', 'Allows broader diversification matched to your comfort level.'],
                ] as Array<[LiquidityNeed, string, string]>
              ).map(([id, title, desc]) => (
                <OptionCard
                  key={id}
                  selected={draft.liquidityNeed === id}
                  title={title}
                  description={desc}
                  onClick={() => setDraft((d) => ({ ...d, liquidityNeed: id }))}
                />
              ))}
            </div>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#0F766E]">
                Optional Question
              </span>
              <h2 className="mt-1 text-[19px] font-semibold text-[#142636]">
                Do you already have emergency savings set aside?
              </h2>
              <p className="mt-1 text-[13px] text-[#5C6D7C]">
                Having 3–6 months of essentials in a safe reserve helps you avoid selling mutual funds during an emergency. You can skip this if you prefer.
              </p>
            </div>
            <div className="space-y-2.5">
              {(
                [
                  ['yes', 'Yes, I have an emergency buffer', 'Great foundation before exploring long-term investing.'],
                  ['building', 'Still building it', 'Keep your risk moderate while your safety net grows.'],
                  ['not_yet', 'Not yet', 'FundLens will include a gentle reminder in your report.'],
                  ['skip', 'Skip this question', 'Generate my report using just the first 7 answers.'],
                ] as Array<[EmergencySavingsStatus, string, string]>
              ).map(([id, title, desc]) => (
                <OptionCard
                  key={id}
                  selected={(draft.emergencySavings || 'skip') === id}
                  title={title}
                  description={desc}
                  onClick={() => setDraft((d) => ({ ...d, emergencySavings: id }))}
                />
              ))}
            </div>
          </div>
        )}

        {/* Navigation buttons */}
        <div className="mt-7 flex items-center justify-between border-t border-[#EFECE4] pt-5">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD7CC] bg-white px-4 py-2 text-[13px] font-medium text-[#334656] transition-colors hover:bg-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-5 py-2 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#0D665F]"
          >
            {step === TOTAL_STEPS - 1 ? 'Generate My Report' : 'Next'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Reassurance note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-4 py-3 text-[12px] text-[#5C6D7C]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1F7A52]" />
        <p>
          Your answers stay inside your browser only. FundLens uses transparent rules (never hidden sales rankings) and never forces long-horizon investors into high-risk funds.
        </p>
      </div>
    </div>
  );
};
