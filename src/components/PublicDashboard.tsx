import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coffee,
  Moon,
  Sun,
  Utensils,
} from 'lucide-react';
import {
  computeMealTotals,
  computePeriodSummaries,
  formatCurrency,
  formatCurrentMonthLabel,
  formatDisplayDate,
  formatMealLabel,
  getTodayDateString,
} from '../lib/ledger';
import { MealType, MessEntry } from '../types/ledger';
import { OverviewCharts } from './OverviewCharts';

interface PublicDashboardProps {
  entries: MessEntry[];
  loading: boolean;
  loadError: string | null;
}

const HERO_TEXTURE_URL = '/src/assets/images/balaji_header_texture_1798118156792.jpg';

function MealIcon({ type }: { type: MealType }) {
  switch (type) {
    case 'breakfast':
      return <Coffee className="w-4 h-4 text-[#E5C158]" />;
    case 'lunch':
      return <Sun className="w-4 h-4 text-[#E5C158]" />;
    case 'dinner':
      return <Moon className="w-4 h-4 text-[#E5C158]" />;
    default:
      return <Utensils className="w-4 h-4 text-[#E5C158]" />;
  }
}

export function PublicDashboard({
  entries,
  loading,
  loadError,
}: PublicDashboardProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activePeriod, setActivePeriod] = useState<'today' | 'month' | 'allTime'>('allTime');

  const summaries = useMemo(() => computePeriodSummaries(entries), [entries]);
  const { items: mealItems, hasAnyMealData } = useMemo(
    () => computeMealTotals(entries),
    [entries],
  );
  const monthLabel = useMemo(() => formatCurrentMonthLabel(), []);

  const heroSummary = summaries[activePeriod];
  const recentEntries = useMemo(() => entries.slice(0, 20), [entries]);

  const periodLabel =
    activePeriod === 'today'
      ? "Today's Net Balance"
      : activePeriod === 'month'
        ? `${monthLabel} Balance`
        : 'All-Time Net Balance';

  if (loadError) {
    return (
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-10 pb-24">
        <div className="bg-[#102017] border border-[#442C29] rounded-2xl p-6 text-center max-w-lg mx-auto">
          <h2 className="font-display text-xl text-[#F28E82] mb-2">
            Could not load ledger
          </h2>
          <p className="text-sm text-[#A3B3A8]">{loadError}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-6 py-5 md:py-7 pb-24 md:pb-12 space-y-6 md:space-y-7">
      {/* Hero Focal Balance Banner with subtle brass texture backdrop */}
      <section
        id="summary"
        className="relative overflow-hidden rounded-2xl md:rounded-3xl border border-[#243E2F] bg-[#102017] scroll-mt-20"
      >
        {!heroImgFailed && (
          <img
            src={HERO_TEXTURE_URL}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-right opacity-45 md:opacity-60 pointer-events-none select-none"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1610] via-[#0B1610]/90 to-[#0B1610]/35 pointer-events-none"
        />

        <div className="relative p-5 sm:p-7 md:p-9">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-medium text-[#E5C158] tracking-wide">
                Public Ledger · View Only
              </p>
              <h1 className="font-display text-2xl sm:text-3xl md:text-4xl text-[#F4F1E8] mt-1 tracking-tight text-balance">
                Balaji Mess Accounts
              </h1>
            </div>

            {/* Interactive Period Switcher */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B1610]/85 border border-[#243E2F] self-start sm:self-auto">
              {(
                [
                  { id: 'today', label: 'Today' },
                  { id: 'month', label: 'Month' },
                  { id: 'allTime', label: 'All Time' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivePeriod(tab.id)}
                  className={`px-3 sm:px-3.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activePeriod === tab.id
                      ? 'bg-[#E5C158] text-[#0B1610] font-semibold'
                      : 'text-[#B5C4B9] hover:text-[#F4F1E8]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 animate-pulse">
              <div className="h-16 bg-[#1A3024] rounded-xl" />
              <div className="h-16 bg-[#1A3024] rounded-xl" />
              <div className="h-16 bg-[#1A3024] rounded-xl" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-8">
              <div>
                <p className="text-xs text-[#A3B3A8] mb-1">{periodLabel}</p>
                <p
                  className={`font-numeric text-3xl sm:text-4xl font-semibold tracking-tight ${
                    heroSummary.balance < 0 ? 'text-[#F28E82]' : 'text-[#E5C158]'
                  }`}
                >
                  {formatCurrency(heroSummary.balance)}
                </p>
                <p className="text-xs text-[#8FA496] mt-1.5">
                  {heroSummary.count} {heroSummary.count === 1 ? 'record' : 'records'}
                </p>
              </div>

              <div className="pt-4 sm:pt-0 border-t sm:border-t-0 sm:border-l border-[#243E2F]/80 sm:pl-6">
                <p className="inline-flex items-center gap-1.5 text-xs text-[#A3B3A8] mb-1">
                  <ArrowDownLeft className="w-3.5 h-3.5 text-[#63D499]" />
                  Total Income
                </p>
                <p className="font-numeric text-2xl sm:text-3xl font-semibold text-[#63D499]">
                  {formatCurrency(heroSummary.income)}
                </p>
              </div>

              <div className="pt-4 sm:pt-0 border-t sm:border-t-0 sm:border-l border-[#243E2F]/80 sm:pl-6">
                <p className="inline-flex items-center gap-1.5 text-xs text-[#A3B3A8] mb-1">
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#F28E82]" />
                  Total Expenses
                </p>
                <p className="font-numeric text-2xl sm:text-3xl font-semibold text-[#F28E82]">
                  {formatCurrency(heroSummary.expense)}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Today / This Month / All-Time Summary Strip */}
      <section aria-label="Period summaries" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(
          [
            { key: 'today', title: 'Today', subtitle: formatDisplayDate(getTodayDateString()), data: summaries.today },
            { key: 'month', title: 'This Month', subtitle: monthLabel, data: summaries.month },
            { key: 'allTime', title: 'All Time', subtitle: 'Complete ledger', data: summaries.allTime },
          ] as const
        ).map((card) => (
          <div
            key={card.key}
            className="bg-[#102017] border border-[#1E3528] rounded-2xl p-4 sm:p-5"
          >
            <div className="flex items-baseline justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-[#F4F1E8]">{card.title}</h2>
              <span className="text-xs text-[#8FA496]">{card.subtitle}</span>
            </div>

            {loading ? (
              <div className="h-14 bg-[#1A3024] rounded-lg animate-pulse" />
            ) : (
              <>
                <div className="flex items-baseline justify-between gap-2 mb-3 pb-3 border-b border-[#1E3528]">
                  <span className="text-xs text-[#9AB0A1]">Balance</span>
                  <span
                    className={`font-numeric text-xl font-semibold ${
                      card.data.balance < 0 ? 'text-[#F28E82]' : 'text-[#E5C158]'
                    }`}
                  >
                    {formatCurrency(card.data.balance)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-[#8FA496]">Income</p>
                    <p className="font-numeric text-sm font-medium text-[#63D499] mt-0.5">
                      {formatCurrency(card.data.income)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#8FA496]">Expenses</p>
                    <p className="font-numeric text-sm font-medium text-[#F28E82] mt-0.5">
                      {formatCurrency(card.data.expense)}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        ))}
      </section>

      {/* Charts */}
      <OverviewCharts entries={entries} />

      {/* Meal Service Breakdown (Breakfast, Lunch, Dinner) */}
      <section
        id="meals"
        className="bg-[#102017] border border-[#1E3528] rounded-2xl p-4 sm:p-6 scroll-mt-20"
      >
        <div className="flex items-baseline justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-lg md:text-xl text-[#F4F1E8]">
              Meal Service Totals
            </h2>
            <p className="text-xs text-[#9AB0A1] mt-0.5">
              Totals grouped by Breakfast, Lunch, Dinner, and Other
            </p>
          </div>
        </div>

        {hasAnyMealData ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {mealItems
              .filter((m) => m.mealType !== 'other' || m.count > 0)
              .map((meal) => (
                <div
                  key={meal.mealType}
                  className="bg-[#0B1610]/70 border border-[#1E3528] rounded-xl p-4"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#F4F1E8]">
                      <MealIcon type={meal.mealType} />
                      {meal.label}
                    </span>
                    <span className="text-xs text-[#8FA496]">
                      {meal.count} {meal.count === 1 ? 'entry' : 'entries'}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#8FA496]">Income</span>
                      <span className="font-numeric text-[#63D499] font-medium">
                        {formatCurrency(meal.income)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#8FA496]">Expenses</span>
                      <span className="font-numeric text-[#F28E82] font-medium">
                        {formatCurrency(meal.expense)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 pt-1.5 border-t border-[#1E3528]">
                      <span className="text-[#A3B3A8]">Net</span>
                      <span
                        className={`font-numeric font-semibold ${
                          meal.net < 0 ? 'text-[#F28E82]' : 'text-[#E5C158]'
                        }`}
                      >
                        {formatCurrency(meal.net)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <div className="py-8 px-4 text-center rounded-xl bg-[#0B1610]/55 border border-dashed border-[#243E2F]">
            <p className="text-sm font-medium text-[#D8E1DA]">
              No meal-tagged entries recorded yet
            </p>
            <p className="text-xs text-[#8FA496] mt-1">
              Breakfast, Lunch, and Dinner totals will appear here when meal types are logged.
            </p>
          </div>
        )}
      </section>

      {/* Recent Transaction History (Read-Only) */}
      <section
        id="history"
        className="bg-[#102017] border border-[#1E3528] rounded-2xl overflow-hidden scroll-mt-20"
      >
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[#1E3528] flex items-baseline justify-between gap-3">
          <div>
            <h2 className="font-display text-lg md:text-xl text-[#F4F1E8]">
              Recent Transactions
            </h2>
            <p className="text-xs text-[#9AB0A1] mt-0.5">
              Latest {recentEntries.length} recorded {recentEntries.length === 1 ? 'entry' : 'entries'}
            </p>
          </div>
          <span className="text-xs text-[#8FA496] whitespace-nowrap">Read only</span>
        </div>

        {loading ? (
          <div className="p-5 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-14 rounded-xl bg-[#1A3024]" />
            ))}
          </div>
        ) : recentEntries.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="font-display text-lg text-[#F4F1E8]">No transactions yet</p>
            <p className="text-xs text-[#9AB0A1] mt-1.5 max-w-sm mx-auto leading-relaxed">
              The Balaji Mess ledger is currently empty. New income and expense records will appear here live as they are saved.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#1A2F23]">
            {recentEntries.map((entry) => {
              const title =
                entry.description ||
                entry.category ||
                (entry.type === 'income' ? 'Income Entry' : 'Expense Entry');
              const metaParts = [
                entry.type === 'income' ? 'Income' : 'Expense',
                entry.category && entry.category !== title ? entry.category : null,
                entry.mealType ? formatMealLabel(entry.mealType) : null,
                entry.paymentMethod ?? null,
                formatDisplayDate(entry.date),
              ].filter(Boolean);

              return (
                <div
                  key={entry.id}
                  className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#14271C] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center ${
                        entry.type === 'income'
                          ? 'bg-[#63D499]/12 text-[#63D499]'
                          : 'bg-[#F28E82]/12 text-[#F28E82]'
                      }`}
                    >
                      {entry.type === 'income' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F4F1E8] truncate">
                        {title}
                      </p>
                      <p className="text-xs text-[#9AB0A1] truncate mt-0.5">
                        {metaParts.join(' · ')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-numeric text-sm sm:text-base font-semibold ${
                        entry.type === 'income' ? 'text-[#63D499]' : 'text-[#F28E82]'
                      }`}
                    >
                      {entry.type === 'income' ? '+' : '−'}
                      {formatCurrency(entry.amount)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <footer className="text-center pt-2 pb-4 text-xs text-[#7E9485]">
        Balaji Mess · Public financial summary
      </footer>
    </main>
  );
}
