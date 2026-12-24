import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Copy,
  Download,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  computePeriodSummaries,
  computeTotals,
  filterEntries,
  formatCurrency,
  formatCurrentMonthLabel,
  formatDisplayDate,
  formatMealLabel,
  getTodayDateString,
  getUniqueCategories,
} from '../lib/ledger';
import { EntryType, LedgerFilters, MessEntry } from '../types/ledger';
import { OverviewCharts } from './OverviewCharts';

interface AdminDashboardProps {
  entries: MessEntry[];
  loading: boolean;
  onAddEntry: (defaultType: EntryType) => void;
  onEditEntry: (entry: MessEntry) => void;
  onDeleteEntry: (entry: MessEntry) => void;
  onExportCsv: (entriesToExport: MessEntry[]) => void;
  onCopyPublicLink: () => void;
  onSignOut: () => Promise<void>;
}

const DEFAULT_FILTERS: LedgerFilters = {
  search: '',
  type: 'all',
  category: 'all',
  dateMode: 'all',
  dateFrom: '',
  dateTo: '',
};

export function AdminDashboard({
  entries,
  loading,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
  onExportCsv,
  onCopyPublicLink,
  onSignOut,
}: AdminDashboardProps) {
  const [filters, setFilters] = useState<LedgerFilters>(DEFAULT_FILTERS);

  const periodSummaries = useMemo(() => computePeriodSummaries(entries), [entries]);
  const categories = useMemo(() => getUniqueCategories(entries), [entries]);
  const filteredEntries = useMemo(
    () => filterEntries(entries, filters),
    [entries, filters],
  );
  const filteredTotals = useMemo(
    () => computeTotals(filteredEntries),
    [filteredEntries],
  );
  const monthLabel = useMemo(() => formatCurrentMonthLabel(), []);

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    filters.dateMode !== 'all';

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-6 py-5 md:py-7 pb-24 md:pb-12 space-y-6">
      {/* Top Admin Header & Quick Actions */}
      <section className="bg-[#102017] border border-[#243E2F] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#E5C158] tracking-wide">
              Admin Console · Live Sync
            </p>
            <h1 className="font-display text-2xl sm:text-3xl text-[#F4F1E8] mt-1">
              Manage Mess Ledger
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onAddEntry('income')}
              className="min-h-[42px] px-4 rounded-xl bg-[#E5C158] text-[#0B1610] text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[#EFD37D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Income
            </button>
            <button
              type="button"
              onClick={() => onAddEntry('expense')}
              className="min-h-[42px] px-4 rounded-xl bg-[#1A3024] border border-[#325440] text-[#F4F1E8] text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[#223D2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#F28E82]" />
              Add Expense
            </button>
            <button
              type="button"
              onClick={() => onExportCsv(filteredEntries)}
              disabled={filteredEntries.length === 0}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#0B1610] border border-[#264232] text-[#E5C158] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[#15291E] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={onCopyPublicLink}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#0B1610] border border-[#264232] text-[#C8D4CC] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 hover:text-[#F4F1E8] hover:bg-[#15291E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Public Link
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#0B1610] border border-[#264232] text-[#A3B3A8] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 hover:text-[#F28E82] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </section>

      {/* Period Summary Cards */}
      <section aria-label="Admin period totals" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(
          [
            {
              key: 'today',
              title: 'Today',
              subtitle: formatDisplayDate(getTodayDateString()),
              data: periodSummaries.today,
            },
            {
              key: 'month',
              title: 'This Month',
              subtitle: monthLabel,
              data: periodSummaries.month,
            },
            {
              key: 'allTime',
              title: 'All Time',
              subtitle: `${periodSummaries.allTime.count} total records`,
              data: periodSummaries.allTime,
            },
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
            <div className="flex items-baseline justify-between gap-2 pb-3 mb-3 border-b border-[#1E3528]">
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
          </div>
        ))}
      </section>

      {/* Search, Filter & Full Ledger Table */}
      <section
        id="admin-ledger"
        className="bg-[#102017] border border-[#1E3528] rounded-2xl overflow-hidden scroll-mt-20"
      >
        <div className="p-4 sm:p-5 border-b border-[#1E3528] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-lg md:text-xl text-[#F4F1E8]">
                All Saved Records
              </h2>
              <p className="text-xs text-[#9AB0A1] mt-0.5 font-numeric">
                {filteredTotals.count} shown · Income {formatCurrency(filteredTotals.income)} · Expenses{' '}
                {formatCurrency(filteredTotals.expense)} · Net {formatCurrency(filteredTotals.balance)}
              </p>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="self-start sm:self-auto inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#E5C158] bg-[#0B1610] border border-[#2A4736] hover:bg-[#172C20] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Filters
              </button>
            )}
          </div>

          {/* Search & Filter Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#7E9485] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                placeholder="Search description, notes..."
                value={filters.search}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, search: e.target.value }))
                }
                aria-label="Search records"
                className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[#0B1610] border border-[#243E2F] text-sm text-[#F4F1E8] placeholder:text-[#667D6E] focus:outline-none focus:border-[#E5C158]"
              />
            </div>

            {/* Type */}
            <select
              value={filters.type}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  type: e.target.value as LedgerFilters['type'],
                }))
              }
              aria-label="Filter by type"
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B1610] border border-[#243E2F] text-sm text-[#F4F1E8] focus:outline-none focus:border-[#E5C158]"
            >
              <option value="all">All Types</option>
              <option value="income">Income Only</option>
              <option value="expense">Expenses Only</option>
            </select>

            {/* Category */}
            <select
              value={filters.category}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, category: e.target.value }))
              }
              aria-label="Filter by category"
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B1610] border border-[#243E2F] text-sm text-[#F4F1E8] focus:outline-none focus:border-[#E5C158]"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Date Filter Mode */}
            <select
              value={filters.dateMode}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  dateMode: e.target.value as LedgerFilters['dateMode'],
                }))
              }
              aria-label="Filter by date"
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B1610] border border-[#243E2F] text-sm text-[#F4F1E8] focus:outline-none focus:border-[#E5C158]"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="month">This Month</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          {filters.dateMode === 'custom' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label
                  htmlFor="filter-date-from"
                  className="block text-xs text-[#9AB0A1] mb-1"
                >
                  From Date
                </label>
                <input
                  id="filter-date-from"
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B1610] border border-[#243E2F] text-sm text-[#F4F1E8] focus:outline-none focus:border-[#E5C158]"
                />
              </div>
              <div>
                <label
                  htmlFor="filter-date-to"
                  className="block text-xs text-[#9AB0A1] mb-1"
                >
                  To Date
                </label>
                <input
                  id="filter-date-to"
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, dateTo: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B1610] border border-[#243E2F] text-sm text-[#F4F1E8] focus:outline-none focus:border-[#E5C158]"
                />
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="p-5 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-14 rounded-xl bg-[#1A3024]" />
            ))}
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="font-display text-lg text-[#F4F1E8]">
              {entries.length === 0 ? 'No records saved yet' : 'No matching records'}
            </p>
            <p className="text-xs text-[#9AB0A1] mt-1.5 mb-5 max-w-sm mx-auto">
              {entries.length === 0
                ? 'Start recording daily income or expenses. Only the amount is required — date defaults to today.'
                : 'Try adjusting your search query, date range, or category filter.'}
            </p>
            {entries.length === 0 ? (
              <button
                type="button"
                onClick={() => onAddEntry('income')}
                className="min-h-[44px] px-5 rounded-xl bg-[#E5C158] text-[#0B1610] text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[#EFD37D] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add First Entry
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="min-h-[42px] px-4 rounded-xl border border-[#2B4937] bg-[#0B1610] text-[#E5C158] text-xs font-medium hover:bg-[#172C20] transition-colors cursor-pointer"
              >
                Show All Records
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1E3528] text-xs font-medium text-[#9AB0A1] bg-[#0B1610]/50">
                    <th className="py-3 px-5 whitespace-nowrap">Date</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-4 whitespace-nowrap">Category</th>
                    <th className="py-3 px-4 whitespace-nowrap">Meal / Payment</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Amount</th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A2F23] text-sm">
                  {filteredEntries.map((entry) => {
                    const primary =
                      entry.description ||
                      entry.category ||
                      (entry.type === 'income' ? 'Income Entry' : 'Expense Entry');
                    const subMeta = [
                      entry.mealType ? formatMealLabel(entry.mealType) : null,
                      entry.paymentMethod ?? null,
                    ]
                      .filter(Boolean)
                      .join(' · ');

                    return (
                      <tr
                        key={entry.id}
                        className="hover:bg-[#14271C] transition-colors"
                      >
                        <td className="py-3.5 px-5 whitespace-nowrap text-xs text-[#C8D4CC] font-numeric">
                          {entry.date}
                        </td>
                        <td className="py-3.5 px-4 max-w-[260px]">
                          <p className="text-[#F4F1E8] font-medium truncate">{primary}</p>
                          {entry.notes && (
                            <p className="text-xs text-[#8FA496] truncate mt-0.5">
                              {entry.notes}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs text-[#B5C4B9]">
                          {entry.category ?? '—'}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs text-[#9AB0A1]">
                          {subMeta || '—'}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right whitespace-nowrap font-numeric font-semibold ${
                            entry.type === 'income' ? 'text-[#63D499]' : 'text-[#F28E82]'
                          }`}
                        >
                          {entry.type === 'income' ? '+' : '−'}
                          {formatCurrency(entry.amount)}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditEntry(entry)}
                              aria-label={`Edit ${primary}`}
                              className="min-w-[36px] min-h-[36px] rounded-lg inline-flex items-center justify-center text-[#A3B3A8] hover:text-[#E5C158] hover:bg-[#1D3528] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteEntry(entry)}
                              aria-label={`Delete ${primary}`}
                              className="min-w-[36px] min-h-[36px] rounded-lg inline-flex items-center justify-center text-[#A3B3A8] hover:text-[#F28E82] hover:bg-[#3A1E1B]/60 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-[#1A2F23]">
              {filteredEntries.map((entry) => {
                const primary =
                  entry.description ||
                  entry.category ||
                  (entry.type === 'income' ? 'Income Entry' : 'Expense Entry');
                const metaParts = [
                  formatDisplayDate(entry.date),
                  entry.category && entry.category !== primary ? entry.category : null,
                  entry.mealType ? formatMealLabel(entry.mealType) : null,
                  entry.paymentMethod ?? null,
                ].filter(Boolean);

                return (
                  <div key={entry.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={`mt-0.5 w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${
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
                          <p className="text-sm font-medium text-[#F4F1E8] leading-snug break-words">
                            {primary}
                          </p>
                          <p className="text-xs text-[#9AB0A1] mt-0.5">
                            {metaParts.join(' · ')}
                          </p>
                          {entry.notes && (
                            <p className="text-xs text-[#7E9485] mt-1 break-words">
                              {entry.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <p
                        className={`font-numeric text-sm font-semibold shrink-0 ${
                          entry.type === 'income' ? 'text-[#63D499]' : 'text-[#F28E82]'
                        }`}
                      >
                        {entry.type === 'income' ? '+' : '−'}
                        {formatCurrency(entry.amount)}
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onEditEntry(entry)}
                        className="min-h-[38px] px-3 rounded-lg border border-[#243E2F] bg-[#0B1610] text-xs font-medium text-[#E5C158] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry)}
                        className="min-h-[38px] px-3 rounded-lg border border-[#3E2A28] bg-[#0B1610] text-xs font-medium text-[#F28E82] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Admin Visual Insights */}
      <OverviewCharts entries={entries} />
    </main>
  );
}
