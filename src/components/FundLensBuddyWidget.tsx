import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, RotateCcw, Send, Sparkles } from 'lucide-react';
import { useFundLens } from '../context/FundLensContext';
import { STARTER_PROMPTS } from '../utils/buddyEngine';

interface FundLensBuddyWidgetProps {
  compact?: boolean;
}

export const FundLensBuddyWidget: React.FC<FundLensBuddyWidgetProps> = ({ compact = false }) => {
  const { buddyMessages, sendBuddyMessage, resetBuddyChat, selectedCompareCodes, report } =
    useFundLens();
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [buddyMessages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendBuddyMessage(input);
    setInput('');
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#FAF9F6]">
      {/* Header strip inside widget */}
      <div className="flex items-center justify-between border-b border-[#E6E2DA] bg-white px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F766E]/10 text-[#0F766E]">
            <MessageCircle className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-semibold text-[#142636]">FundLens Buddy</p>
            <p className="truncate text-[11px] text-[#5C6D7C]">
              Educational guide · {selectedCompareCodes.length} compared
              {report ? ` · ${report.profileLabel} report` : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={resetBuddyChat}
          title="Start a fresh chat"
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E6E2DA] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#4A5D6E] transition-colors hover:bg-[#F7F6F2] hover:text-[#142636]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Messages area */}
      <div
        className={`flex-1 space-y-4 overflow-y-auto px-4 py-4 ${
          compact ? 'max-h-[420px]' : 'min-h-[360px]'
        }`}
      >
        {buddyMessages.map((msg) => (
          <div
            key={msg.id}
            className={`animate-fl-enter flex flex-col ${
              msg.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[88%] whitespace-pre-line rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#142636] text-white'
                  : 'border border-[#E6E2DA] bg-white text-[#243849] shadow-sm shadow-[#142636]/[0.03]'
              }`}
            >
              {msg.text}
            </div>
            {msg.role === 'assistant' && msg.followUps && msg.followUps.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {msg.followUps.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendBuddyMessage(q)}
                    className="rounded-lg border border-[#DCE5E3] bg-white px-2.5 py-1 text-left text-[11.5px] font-medium text-[#0F766E] transition-colors hover:border-[#0F766E]/40 hover:bg-[#0F766E]/5"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Quick starters when conversation is fresh */}
      {buddyMessages.length <= 1 && (
        <div className="border-t border-[#ECE8E0] bg-white/70 px-4 py-2.5">
          <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-[#5C6D7C]">
            <Sparkles className="h-3 w-3 text-[#0F766E]" />
            Try asking:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {STARTER_PROMPTS.slice(0, compact ? 4 : 6).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendBuddyMessage(p)}
                className="rounded-md border border-[#E6E2DA] bg-white px-2.5 py-1 text-[11.5px] text-[#334656] transition-colors hover:border-[#0F766E]/40 hover:text-[#0F766E]"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input form */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[#E6E2DA] bg-white px-3 py-3"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask in simple words (e.g., What is CAGR?)"
            className="flex-1 rounded-lg border border-[#DCD7CC] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#142636] placeholder-[#7B8A98] outline-none transition-colors focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Send message"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F766E] text-white transition-colors hover:bg-[#0D665F] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1.5 px-0.5 text-[10.5px] text-[#6B7A88]">
          Offline educational assistant · Never gives SEBI investment advice or invents returns.
        </p>
      </form>
    </div>
  );
};
