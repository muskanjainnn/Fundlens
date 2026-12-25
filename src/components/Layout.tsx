import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  Compass,
  FileText,
  Home,
  LineChart,
  Menu,
  MessageCircle,
  Scale,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useFundLens } from '../context/FundLensContext';
import { MANDATORY_DISCLAIMER } from '../data/finderCatalog';
import { AppPage } from '../types/fund';
import { FundLensBuddyWidget } from './FundLensBuddyWidget';
import { SchemeDetailDrawer } from './SchemeDetailDrawer';

interface NavItem {
  id: AppPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'explorer', label: 'Explore Funds', icon: Search },
  { id: 'compare', label: 'Compare Funds', icon: Scale },
  { id: 'finder', label: 'Find My Fund', icon: Compass },
  { id: 'report', label: 'My Investment Report', icon: FileText },
  { id: 'analytics', label: 'Analytics', icon: LineChart },
  { id: 'sip', label: 'SIP Calculator', icon: Calculator },
  { id: 'buddy', label: 'FundLens Buddy', icon: MessageCircle },
  { id: 'learn', label: 'Learn / Methodology', icon: BookOpen },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activePage,
    setActivePage,
    selectedCompareCodes,
    compareAnalyses,
    removeFromCompare,
    toast,
    dismissToast,
    badges,
    journeyPercent,
    report,
    buddyOpen,
    toggleBuddy,
    closeBuddy,
  } = useFundLens();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const activeNav = NAV_ITEMS.find((i) => i.id === activePage) || NAV_ITEMS[0];

  const handleNavClick = (id: AppPage) => {
    setActivePage(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#142636] flex">
      {/* Desktop Sidebar */}
      <aside className="print:hidden hidden lg:flex lg:w-[258px] lg:shrink-0 lg:flex-col border-r border-[#E6E2DA] bg-[#FFFFFF] sticky top-0 h-screen">
        {/* Brand mark */}
        <div className="flex items-center gap-3 border-b border-[#EFECE4] px-5 py-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-sm shadow-[#0F766E]/25">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6" stroke="currentColor" strokeWidth="2.1" />
              <path d="M15.2 15.2L20 20" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
              <path d="M7.5 11.8L9.6 9.6L11.4 11.2L13.6 8.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="min-w-0">
            <span className="block text-[16px] font-bold tracking-tight text-[#142636]">
              FundLens
            </span>
            <span className="block text-[11px] font-medium text-[#6B7A88]">
              Indian Mutual Fund Guide
            </span>
          </div>
        </div>

        {/* 9 Navigation items */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            const showReportDot = id === 'report' && Boolean(report);
            const showCompareCount = id === 'compare' && selectedCompareCodes.length > 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavClick(id)}
                className={`group flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-[#0F766E]/10 text-[#0F766E]'
                    : 'text-[#445666] hover:bg-[#F5F3EE] hover:text-[#142636]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-[#0F766E]' : 'text-[#6B7A88] group-hover:text-[#142636]'
                    }`}
                  />
                  <span className="truncate whitespace-nowrap">{label}</span>
                </span>
                {showCompareCount && (
                  <span className="tabular-nums shrink-0 rounded bg-[#EFECE4] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#142636]">
                    {selectedCompareCodes.length}
                  </span>
                )}
                {showReportDot && (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1F7A52]" title="Report ready" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Beginner journey progress card */}
        <div className="mx-3 mb-3 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3">
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#142636]">
              <Award className="h-3.5 w-3.5 text-[#0F766E]" />
              Learning Progress
            </span>
            <span className="tabular-nums font-mono text-[11px] font-semibold text-[#0F766E]">
              {journeyPercent}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E6E2DA]">
            <div
              className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
              style={{ width: `${journeyPercent}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-[#5C6D7C]">
            {unlockedCount} of {badges.length} badges unlocked
          </p>
        </div>

        {/* Comparison Basket */}
        <div className="border-t border-[#EFECE4] px-3 py-3">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold text-[#5C6D7C]">
              Comparison Basket ({selectedCompareCodes.length}/4)
            </span>
            {selectedCompareCodes.length >= 2 && (
              <button
                type="button"
                onClick={() => handleNavClick('compare')}
                className="text-[11px] font-semibold text-[#0F766E] hover:underline"
              >
                Open
              </button>
            )}
          </div>
          {selectedCompareCodes.length === 0 ? (
            <p className="px-1 text-[11px] text-[#7B8A98]">Pick 2–4 funds to compare side by side.</p>
          ) : (
            <div className="space-y-1">
              {selectedCompareCodes.map((code) => {
                const name = compareAnalyses[code]?.schemeName || `Scheme ${code}`;
                return (
                  <div
                    key={code}
                    title={name}
                    className="flex items-center justify-between gap-1.5 rounded-md border border-[#ECE8DF] bg-[#FAF9F6] px-2 py-1"
                  >
                    <span className="truncate text-[11px] text-[#2B3E4E]">{name}</span>
                    <button
                      type="button"
                      onClick={() => removeFromCompare(code)}
                      aria-label={`Remove ${name} from compare`}
                      className="shrink-0 rounded p-0.5 text-[#7B8A98] hover:bg-[#EFECE4] hover:text-[#B83227]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Mobile slide-over menu */}
      {mobileMenuOpen && (
        <div className="print:hidden fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#142636]/30 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="animate-fl-enter relative flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#EFECE4] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F766E] text-white">
                  <Compass className="h-4 w-4" />
                </div>
                <span className="text-[15px] font-bold text-[#142636]">FundLens</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#5C6D7C] hover:bg-[#F7F6F2]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = activePage === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleNavClick(id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium transition-colors ${
                      active
                        ? 'bg-[#0F766E]/10 text-[#0F766E]'
                        : 'text-[#445666] hover:bg-[#F5F3EE] hover:text-[#142636]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="whitespace-nowrap">{label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-[#EFECE4] p-4 text-[11.5px] text-[#5C6D7C]">
              Progress: <strong className="text-[#0F766E]">{journeyPercent}%</strong> · {unlockedCount}/
              {badges.length} badges
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="print:hidden sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#E6E2DA] bg-[#F7F6F2]/95 px-4 py-3 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E6E2DA] bg-white text-[#142636] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[14.5px] font-semibold text-[#142636]">
                {activeNav.label}
              </p>
              <p className="hidden truncate text-[11.5px] text-[#6B7A88] sm:block">
                Educational mutual fund research powered by live AMFI / MFAPI data
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {activePage !== 'finder' && (
              <button
                type="button"
                onClick={() => handleNavClick('finder')}
                className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#0F766E] px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#0D665F]"
              >
                <Compass className="h-3.5 w-3.5" />
                Find My Fund
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNavClick('compare')}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#DCD7CC] bg-white px-3 py-2 text-[12.5px] font-medium text-[#142636] transition-colors hover:bg-[#FAF9F6]"
            >
              <Scale className="h-3.5 w-3.5 text-[#0F766E]" />
              Compare
              <span className="tabular-nums font-mono text-[11px] font-semibold text-[#0F766E]">
                ({selectedCompareCodes.length})
              </span>
            </button>
          </div>
        </header>

        {/* Active page content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div key={activePage} className="animate-fl-enter">
            {children}
          </div>
        </main>

        {/* Mandatory calm footer disclaimer */}
        <footer className="print:hidden mt-auto border-t border-[#E6E2DA] bg-[#F2F0EA]/70 px-4 py-5 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl space-y-2 text-[11.5px] leading-relaxed text-[#5C6D7C]">
            <p>{MANDATORY_DISCLAIMER}</p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#6B7A88]">
              <span>Data source: Public AMFI NAV feed via api.mfapi.in · Free &amp; no API key required</span>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => handleNavClick('learn')}
                  className="hover:text-[#0F766E] hover:underline"
                >
                  Learn &amp; Methodology
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('buddy')}
                  className="hover:text-[#0F766E] hover:underline"
                >
                  FundLens Buddy
                </button>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Scheme Detail Drawer */}
      <SchemeDetailDrawer />

      {/* Floating FundLens Buddy button + slide-up drawer (hidden on dedicated buddy page & print) */}
      {activePage !== 'buddy' && (
        <div className="print:hidden fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
          {buddyOpen && (
            <div className="animate-fl-pop flex h-[540px] max-h-[calc(100vh-120px)] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#DCD7CC] bg-white shadow-2xl shadow-[#142636]/15">
              <div className="flex items-center justify-between bg-[#142636] px-4 py-2 text-[11.5px] font-medium text-white/90">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#5EEAD4]" />
                  Ask anything about mutual funds
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleNavClick('buddy')}
                    className="rounded px-1.5 py-0.5 text-[11px] text-white/80 hover:bg-white/10 hover:text-white"
                  >
                    Full page
                  </button>
                  <button
                    type="button"
                    onClick={closeBuddy}
                    aria-label="Close FundLens Buddy"
                    className="rounded p-0.5 text-white/80 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="min-h-0 flex-1">
                <FundLensBuddyWidget compact />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={toggleBuddy}
            aria-label={buddyOpen ? 'Close FundLens Buddy' : 'Open FundLens Buddy'}
            className="inline-flex items-center gap-2 rounded-full bg-[#142636] px-4 py-3 text-[13px] font-semibold text-white shadow-lg shadow-[#142636]/25 transition-all hover:bg-[#0F766E]"
          >
            {buddyOpen ? <X className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
            <span>{buddyOpen ? 'Close Buddy' : 'FundLens Buddy'}</span>
          </button>
        </div>
      )}

      {/* Subtle toast / celebratory badge unlock banner */}
      {toast && (
        <div className="print:hidden fixed bottom-5 left-1/2 z-50 -translate-x-1/2 px-4">
          <div
            className={`animate-fl-pop flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-[13px] font-medium shadow-lg ${
              toast.tone === 'celebrate'
                ? 'border-[#1F7A52]/30 bg-[#E6F4EC] text-[#145338]'
                : toast.tone === 'warning'
                ? 'border-[#E5CE99] bg-[#FCF7E8] text-[#7A5714]'
                : toast.tone === 'error'
                ? 'border-[#C63D2F]/30 bg-[#FDECE9] text-[#9E2B20]'
                : 'border-[#DCD7CC] bg-white text-[#142636]'
            }`}
          >
            {toast.tone === 'celebrate' && <Award className="h-4 w-4 shrink-0 text-[#1F7A52]" />}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="ml-1 rounded p-0.5 opacity-60 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
