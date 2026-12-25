import { useMemo, useState } from 'react';
import { Coffee, Sun, Utensils } from 'lucide-react';
import {
  IncomeBreakdownPeriod,
  computeMealWiseIncome,
  formatCurrency,
  formatCurrentMonthLabel,
  formatDisplayDate,
  getTodayDateString,
} from '../lib/ledger';
import { MessEntry } from '../types/ledger';

interface MealWiseIncomeBreakdownProps {
  entries: MessEntry[];
  loading: boolean;
}

const CATEGORY_STYLES = {
  breakfast: {
    barClass: 'bg-[#E5C158]',
    textClass: 'text-[#E5C158]',
    iconBgClass: 'bg-[#E5C158]/12 text-[#E5C158]',
    Icon: Coffee,
  },
  lunch: {
    barClass: 'bg-[#63D499]',
    textClass: 'text-[#63D499]',
    iconBgClass: 'bg-[#63D499]/12 text-[#63D499]',
    Icon: Sun,
  },
  other: {
    barClass: 'bg-[#8FA999]',
    textClass: 'text-[#C8D8CE]',
    iconBgClass: 'bg-[#8FA999]/14 text-[#B7C9BD]',
    Icon: Utensils,
  },
} as const;

export function MealWiseIncomeBreakdown({
  entries,
  loading,
}: MealWiseIncomeBreakdownProps) {
  const [period, setPeriod] = useState<IncomeBreakdownPeriod>('today');

  const breakdown = useMemo(
    () => computeMealWiseIncome(entries, period),
    [entries, period],
  );

  const periodSubtitle = useMemo(() => {
    if (period === 'today') return formatDisplayDate(getTodayDateString());
    if (period === 'month') return formatCurrentMonthLabel();
    return 'All recorded dates';
  }, [period]);

  const reconciledSum = useMemo(
    () =>
      breakdown.categories.reduce((acc, item) => acc + item.amount, 0),
    [breakdown.categories],
  );

  return (
    <section
      id="meal-income-breakdown"
      className="bg-[#102017] border border-[#1E3528] rounded-2xl p-4 sm:p-6 scroll-mt-20"
    >
      {/* Header + Today / Month / All Time Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 pb-5 border-b border-[#1E3528]">
        <div>
          <h2 className="font-display text-lg md:text-xl text-[#F4F1E8]">
            Meal-wise Income Breakdown
          </h2>
          <p className="text-xs text-[#9AB0A1] mt-0.5">
            Breakfast, Lunch, and Churumuri · {periodSubtitle}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Meal-wise income filter"
          className="flex items-center gap-1 p-1 rounded-xl bg-[#0B1610] border border-[#243E2F] self-start sm:self-auto"
        >
          {(
            [
              { id: 'today', label: 'Today' },
              { id: 'month', label: 'Month' },
              { id: 'allTime', label: 'All Time' },
            ] as const
          ).map((tab) => {
            const active = period === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPeriod(tab.id)}
                className={`px-3 sm:px-3.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#E5C158] text-[#0B1610] font-semibold'
                    : 'text-[#B5C4B9] hover:text-[#F4F1E8]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="pt-5 space-y-4 animate-pulse">
          <div className="h-14 rounded-xl bg-[#1A3024]" />
          <div className="h-3 rounded-full bg-[#1A3024]" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="h-28 rounded-xl bg-[#1A3024]" />
            <div className="h-28 rounded-xl bg-[#1A3024]" />
            <div className="h-28 rounded-xl bg-[#1A3024]" />
          </div>
        </div>
      ) : (
        <div className="pt-5 space-y-5">
          {/* Top Total Income Summary */}
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-xs text-[#9AB0A1]">Total Income</p>
              <p className="font-numeric text-2xl sm:text-3xl font-semibold text-[#63D499] mt-0.5">
                {formatCurrency(breakdown.totalIncome)}
              </p>
            </div>
            <p className="text-xs text-[#8FA496] font-numeric">
              {breakdown.totalCount}{' '}
              {breakdown.totalCount === 1 ? 'income record' : 'income records'}
            </p>
          </div>

          {/* Stacked Proportion Bar */}
          <div>
            <div
              className="h-3 w-full rounded-full bg-[#0B1610] border border-[#1E3528] overflow-hidden flex"
              aria-hidden="true"
            >
              {breakdown.totalIncome > 0 &&
                breakdown.categories.map((cat) =>
                  cat.amount > 0 ? (
                    <div
                      key={cat.key}
                      className={`h-full transition-all duration-300 ${CATEGORY_STYLES[cat.key].barClass}`}
                      style={{ width: `${Math.max(2, cat.percentage)}%` }}
                    />
                  ) : null,
                )}
            </div>
          </div>

          {/* Three Separate Category Breakdown Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {breakdown.categories.map((cat) => {
              const style = CATEGORY_STYLES[cat.key];
              const Icon = style.Icon;

              return (
                <div
                  key={cat.key}
                  className="bg-[#0B1610]/75 border border-[#1E3528] rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#F4F1E8]">
                      <span
                        className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${style.iconBgClass}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      {cat.label}
                    </span>
                  </div>

                  <div>
                    <p className={`font-numeric text-xl font-semibold ${style.textClass}`}>
                      {formatCurrency(cat.amount)}
                    </p>
                    <p className="text-xs text-[#8FA496] mt-0.5">
                      {cat.count} {cat.count === 1 ? 'entry' : 'entries'}
                    </p>
                  </div>

                  <div className="h-1.5 rounded-full bg-[#15281D] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${style.barClass}`}
                      style={{ width: cat.amount > 0 ? `${Math.max(4, cat.percentage)}%` : '0%' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quiet Reconciliation Footer */}
          <div className="pt-3 border-t border-[#1E3528] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8FA496]">
            <span>
              Breakfast + Lunch + Churumuri
            </span>
            <span className="font-numeric text-[#D8E1DA]">
              {formatCurrency(reconciledSum)} = Total Income
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
