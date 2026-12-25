import React from 'react';
import { BookOpen, Compass, HelpCircle, MessageCircle, ShieldAlert } from 'lucide-react';
import { FundLensBuddyWidget } from '../components/FundLensBuddyWidget';
import { useFundLens } from '../context/FundLensContext';
import { STARTER_PROMPTS } from '../utils/buddyEngine';

export const BuddyPage: React.FC = () => {
  const { sendBuddyMessage, selectedCompareCodes, report } = useFundLens();

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-[24px] font-bold tracking-tight text-[#142636]">
            <MessageCircle className="h-6 w-6 text-[#0F766E]" />
            FundLens Buddy
          </h1>
          <p className="mt-1 text-[13.5px] text-[#5C6D7C]">
            Friendly, plain-English explanations for beginners — aware of your compared funds and Investment Report.
          </p>
        </div>
        <div className="text-[12px] text-[#5C6D7C]">
          Works offline · No API keys required
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Main chat panel */}
        <div className="lg:col-span-8 h-[600px] overflow-hidden rounded-2xl border border-[#E6E2DA] bg-white shadow-sm shadow-[#142636]/[0.03]">
          <FundLensBuddyWidget />
        </div>

        {/* Helpful side panel */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold text-[#142636]">
              <HelpCircle className="h-4 w-4 text-[#0F766E]" />
              Popular Beginner Questions
            </h2>
            <div className="mt-3 space-y-2">
              {STARTER_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendBuddyMessage(q)}
                  className="block w-full rounded-lg border border-[#EFECE4] bg-[#FAF9F6] px-3 py-2 text-left text-[12.5px] font-medium text-[#334656] transition-colors hover:border-[#0F766E]/40 hover:bg-[#0F766E]/5 hover:text-[#0F766E]"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5 text-[12.5px] text-[#4A5D6E] space-y-2.5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold text-[#142636]">
              <Compass className="h-4 w-4 text-[#1F7A52]" />
              Live Context Loaded
            </h2>
            <p>
              <strong className="text-[#142636]">Compared funds:</strong> {selectedCompareCodes.length} selected
            </p>
            <p>
              <strong className="text-[#142636]">Investment report:</strong>{' '}
              {report ? `${report.profileLabel} (${report.durationLabel})` : 'Not generated yet'}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5CE99] bg-[#FCF7E8] p-4 text-[12px] leading-relaxed text-[#7A5714]">
            <p className="flex items-center gap-1.5 font-semibold">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              Educational Guide Only
            </p>
            <p className="mt-1">
              FundLens Buddy explains financial terms and app metrics using a built-in knowledge base. It is not a SEBI-registered advisor and never invents missing returns or predicts markets.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6E2DA] bg-white p-4 text-[12px] text-[#5C6D7C]">
            <p className="flex items-center gap-1.5 font-semibold text-[#142636]">
              <BookOpen className="h-4 w-4 text-[#0F766E]" />
              Tip
            </p>
            <p className="mt-1">
              You can also open FundLens Buddy from any page using the floating button in the bottom-right corner.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
