import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeCategoryBreakdown,
  computeDailySeries,
  formatCompactCurrency,
  formatCurrency,
} from '../lib/ledger';
import { MessEntry } from '../types/ledger';

interface OverviewChartsProps {
  entries: MessEntry[];
}

export function OverviewCharts({ entries }: OverviewChartsProps) {
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(7);
  const [breakdownType, setBreakdownType] = useState<'income' | 'expense'>('expense');

  const dailyData = useMemo(
    () => computeDailySeries(entries, rangeDays),
    [entries, rangeDays],
  );

  const hasChartActivity = useMemo(
    () => dailyData.some((pt) => pt.income > 0 || pt.expense > 0),
    [dailyData],
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(entries, breakdownType).slice(0, 6),
    [entries, breakdownType],
  );

  return (
    <section id="trends" className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-5 scroll-mt-20">
      {/* Daily Income vs Expense Chart */}
      <div className="lg:col-span-2 bg-[#102017] border border-[#1E3528] rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-lg md:text-xl text-[#F4F1E8]">
              Daily Cash Flow
            </h2>
            <p className="text-xs text-[#9AB0A1] mt-0.5">
              Income and expenses over the last {rangeDays} days
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B1610] border border-[#1E3528]">
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRangeDays(days)}
                className={`px-3 min-h-[32px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  rangeDays === days
                    ? 'bg-[#E5C158] text-[#0B1610]'
                    : 'text-[#A3B3A8] hover:text-[#F4F1E8]'
                }`}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-5 text-xs text-[#A3B3A8] mb-3">
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#63D499]" />
            Income
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#E5C158]" />
            Expenses
          </span>
        </div>

        {hasChartActivity ? (
          <div className="h-[230px] sm:h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dailyData}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                barGap={3}
              >
                <CartesianGrid
                  stroke="#1E3528"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#9AB0A1', fontSize: 11 }}
                  axisLine={{ stroke: '#1E3528' }}
                  tickLine={false}
                  interval={rangeDays === 30 ? 4 : rangeDays === 14 ? 1 : 0}
                />
                <YAxis
                  tickFormatter={(v) => formatCompactCurrency(Number(v))}
                  tick={{ fill: '#9AB0A1', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(229, 193, 88, 0.06)' }}
                  contentStyle={{
                    backgroundColor: '#0B1610',
                    borderColor: '#2B4937',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#F4F1E8',
                  }}
                  formatter={(value, name) => [
                    formatCurrency(Number(value ?? 0)),
                    name === 'income' ? 'Income' : 'Expenses',
                  ]}
                  labelStyle={{ color: '#E5C158', fontWeight: 600, marginBottom: '4px' }}
                />
                <Bar
                  dataKey="income"
                  fill="#63D499"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                />
                <Bar
                  dataKey="expense"
                  fill="#E5C158"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-[210px] sm:h-[240px] flex flex-col items-center justify-center text-center px-4 rounded-xl bg-[#0B1610]/55 border border-dashed border-[#243E2F]">
            <p className="text-sm font-medium text-[#D8E1DA]">
              No activity in the last {rangeDays} days
            </p>
            <p className="text-xs text-[#8FA496] mt-1 max-w-xs">
              Daily income and expense bars appear automatically as records are added.
            </p>
          </div>
        )}
      </div>

      {/* Category Breakdown Card */}
      <div className="bg-[#102017] border border-[#1E3528] rounded-2xl p-4 sm:p-6 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-lg md:text-xl text-[#F4F1E8]">
              By Category
            </h2>
            <p className="text-xs text-[#9AB0A1] mt-0.5">All-time distribution</p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B1610] border border-[#1E3528]">
            <button
              type="button"
              onClick={() => setBreakdownType('expense')}
              className={`px-2.5 min-h-[30px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                breakdownType === 'expense'
                  ? 'bg-[#1D3528] text-[#E5C158]'
                  : 'text-[#A3B3A8] hover:text-[#F4F1E8]'
              }`}
            >
              Expenses
            </button>
            <button
              type="button"
              onClick={() => setBreakdownType('income')}
              className={`px-2.5 min-h-[30px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                breakdownType === 'income'
                  ? 'bg-[#1D3528] text-[#63D499]'
                  : 'text-[#A3B3A8] hover:text-[#F4F1E8]'
              }`}
            >
              Income
            </button>
          </div>
        </div>

        {categoryBreakdown.length > 0 ? (
          <div className="space-y-4 flex-1">
            {categoryBreakdown.map((item) => (
              <div key={item.category}>
                <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
                  <span className="text-[#E6E3D8] font-medium truncate">
                    {item.category}
                  </span>
                  <span className="font-numeric text-[#D8E1DA] shrink-0">
                    {formatCurrency(item.total)}{' '}
                    <span className="text-[#8FA496]">({item.percentage}%)</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#0B1610] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      breakdownType === 'income' ? 'bg-[#63D499]' : 'bg-[#E5C158]'
                    }`}
                    style={{ width: `${Math.max(4, item.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 min-h-[180px] flex flex-col items-center justify-center text-center px-4 rounded-xl bg-[#0B1610]/55 border border-dashed border-[#243E2F]">
            <p className="text-sm font-medium text-[#D8E1DA]">
              No {breakdownType} categories yet
            </p>
            <p className="text-xs text-[#8FA496] mt-1">
              Optional categories help break down mess costs and sales.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
