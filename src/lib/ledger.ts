import {
  CategoryBreakdownItem,
  DATE_REGEX,
  DailyChartPoint,
  EntryType,
  LedgerFilters,
  LedgerSummary,
  MEAL_TYPE_OPTIONS,
  MealSummary,
  MealType,
  MessEntry,
  PeriodSummaries,
} from '../types/ledger';

/** Round monetary sums to 2 decimal places to avoid floating-point drift. */
export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Return a safe non-negative finite monetary value. */
export function safeAmount(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return roundMoney(num);
}

/** Strict check for YYYY-MM-DD calendar date strings. */
export function isValidDateString(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y &&
    dt.getMonth() === m - 1 &&
    dt.getDate() === d
  );
}

/** Local YYYY-MM-DD for today (avoids UTC offset rollover issues). */
export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local YYYY-MM prefix for a date string or today. */
export function getMonthPrefix(dateStr?: string): string {
  const ref = dateStr && isValidDateString(dateStr) ? dateStr : getTodayDateString();
  return ref.slice(0, 7);
}

/** Shift a YYYY-MM-DD date string by deltaDays using local calendar math. */
export function shiftDateString(dateStr: string, deltaDays: number): string {
  const base = isValidDateString(dateStr) ? dateStr : getTodayDateString();
  const [y, m, d] = base.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/** Compute income, expense, balance, and entry count for a list of entries. */
export function computeTotals(entries: MessEntry[]): LedgerSummary {
  let income = 0;
  let expense = 0;
  let count = 0;

  for (const entry of entries) {
    const amt = safeAmount(entry.amount);
    if (amt <= 0) continue;
    if (entry.type === 'income') {
      income += amt;
      count += 1;
    } else if (entry.type === 'expense') {
      expense += amt;
      count += 1;
    }
  }

  const roundedIncome = roundMoney(income);
  const roundedExpense = roundMoney(expense);
  return {
    income: roundedIncome,
    expense: roundedExpense,
    balance: roundMoney(roundedIncome - roundedExpense),
    count,
  };
}

/** Compute Today's, Current Month's, and All-Time summaries using exact date boundaries. */
export function computePeriodSummaries(
  entries: MessEntry[],
  referenceDate: string = getTodayDateString(),
): PeriodSummaries {
  const todayStr = isValidDateString(referenceDate) ? referenceDate : getTodayDateString();
  const monthPrefix = todayStr.slice(0, 7);

  const todayEntries: MessEntry[] = [];
  const monthEntries: MessEntry[] = [];

  for (const entry of entries) {
    if (!entry.date || !isValidDateString(entry.date)) continue;
    if (entry.date === todayStr) {
      todayEntries.push(entry);
    }
    if (entry.date.startsWith(monthPrefix)) {
      monthEntries.push(entry);
    }
  }

  return {
    today: computeTotals(todayEntries),
    month: computeTotals(monthEntries),
    allTime: computeTotals(entries),
  };
}

/** Compute Breakfast, Lunch, Dinner, and Other totals. */
export function computeMealTotals(entries: MessEntry[]): {
  items: MealSummary[];
  hasAnyMealData: boolean;
} {
  const map = new Map<MealType, { income: number; expense: number; count: number }>();
  for (const opt of MEAL_TYPE_OPTIONS) {
    map.set(opt.value, { income: 0, expense: 0, count: 0 });
  }

  let hasAnyMealData = false;

  for (const entry of entries) {
    if (!entry.mealType) continue;
    const bucket = map.get(entry.mealType);
    if (!bucket) continue;
    const amt = safeAmount(entry.amount);
    if (amt <= 0) continue;
    hasAnyMealData = true;
    bucket.count += 1;
    if (entry.type === 'income') {
      bucket.income += amt;
    } else if (entry.type === 'expense') {
      bucket.expense += amt;
    }
  }

  const items: MealSummary[] = MEAL_TYPE_OPTIONS.map((opt) => {
    const b = map.get(opt.value) ?? { income: 0, expense: 0, count: 0 };
    const inc = roundMoney(b.income);
    const exp = roundMoney(b.expense);
    return {
      mealType: opt.value,
      label: opt.label,
      income: inc,
      expense: exp,
      net: roundMoney(inc - exp),
      count: b.count,
    };
  });

  return { items, hasAnyMealData };
}

export type IncomeBreakdownPeriod = 'today' | 'month' | 'allTime';

export interface MealIncomeCategoryTotal {
  key: 'breakfast' | 'lunch' | 'other';
  label: 'Breakfast' | 'Lunch' | 'Churumuri';
  amount: number;
  count: number;
  percentage: number;
}

export interface MealWiseIncomeResult {
  period: IncomeBreakdownPeriod;
  totalIncome: number;
  totalCount: number;
  categories: MealIncomeCategoryTotal[];
}

/**
 * Compute Meal-wise Income Breakdown for Today, Month, or All Time.
 * Maps 'breakfast' -> Breakfast, 'lunch' -> Lunch, and everything else
 * ('other', 'dinner', or untagged legacy entries) -> Others so that
 * Breakfast + Lunch + Others always equals Total Income exactly.
 */
export function computeMealWiseIncome(
  entries: MessEntry[],
  period: IncomeBreakdownPeriod,
  referenceDate: string = getTodayDateString(),
): MealWiseIncomeResult {
  const todayStr = isValidDateString(referenceDate) ? referenceDate : getTodayDateString();
  const monthPrefix = todayStr.slice(0, 7);

  let breakfastAmt = 0;
  let breakfastCount = 0;
  let lunchAmt = 0;
  let lunchCount = 0;
  let othersAmt = 0;
  let othersCount = 0;

  for (const entry of entries) {
    if (entry.type !== 'income') continue;
    const amt = safeAmount(entry.amount);
    if (amt <= 0) continue;

    if (period === 'today') {
      if (!entry.date || entry.date !== todayStr) continue;
    } else if (period === 'month') {
      if (!entry.date || !entry.date.startsWith(monthPrefix)) continue;
    }

    if (entry.mealType === 'breakfast') {
      breakfastAmt += amt;
      breakfastCount += 1;
    } else if (entry.mealType === 'lunch') {
      lunchAmt += amt;
      lunchCount += 1;
    } else {
      othersAmt += amt;
      othersCount += 1;
    }
  }

  const rBreakfast = roundMoney(breakfastAmt);
  const rLunch = roundMoney(lunchAmt);
  const rOthers = roundMoney(othersAmt);
  const totalIncome = roundMoney(rBreakfast + rLunch + rOthers);
  const totalCount = breakfastCount + lunchCount + othersCount;

  const pct = (amount: number): number => {
    if (totalIncome <= 0 || amount <= 0) return 0;
    return Number(((amount / totalIncome) * 100).toFixed(1));
  };

  return {
    period,
    totalIncome,
    totalCount,
    categories: [
      {
        key: 'breakfast',
        label: 'Breakfast',
        amount: rBreakfast,
        count: breakfastCount,
        percentage: pct(rBreakfast),
      },
      {
        key: 'lunch',
        label: 'Lunch',
        amount: rLunch,
        count: lunchCount,
        percentage: pct(rLunch),
      },
      {
        key: 'other',
        label: 'Churumuri',
        amount: rOthers,
        count: othersCount,
        percentage: pct(rOthers),
      },
    ],
  };
}

/** Build last N days income vs. expense series for responsive charts. */
export function computeDailySeries(
  entries: MessEntry[],
  days = 7,
  referenceDate: string = getTodayDateString(),
): DailyChartPoint[] {
  const safeRef = isValidDateString(referenceDate) ? referenceDate : getTodayDateString();
  const pointsMap = new Map<string, DailyChartPoint>();
  const orderedDates: string[] = [];

  for (let i = days - 1; i >= 0; i -= 1) {
    const dStr = shiftDateString(safeRef, -i);
    orderedDates.push(dStr);
    pointsMap.set(dStr, {
      date: dStr,
      label: formatShortDate(dStr),
      income: 0,
      expense: 0,
      balance: 0,
    });
  }

  for (const entry of entries) {
    const pt = pointsMap.get(entry.date);
    if (!pt) continue;
    const amt = safeAmount(entry.amount);
    if (entry.type === 'income') {
      pt.income = roundMoney(pt.income + amt);
    } else if (entry.type === 'expense') {
      pt.expense = roundMoney(pt.expense + amt);
    }
    pt.balance = roundMoney(pt.income - pt.expense);
  }

  return orderedDates.map((d) => pointsMap.get(d)!);
}

/** Group entries by category for top spending or income breakdown. */
export function computeCategoryBreakdown(
  entries: MessEntry[],
  type: EntryType,
): CategoryBreakdownItem[] {
  const totals = new Map<string, { total: number; count: number }>();
  let grandTotal = 0;

  for (const entry of entries) {
    if (entry.type !== type) continue;
    const amt = safeAmount(entry.amount);
    if (amt <= 0) continue;
    const key = entry.category?.trim() || 'Uncategorized';
    const current = totals.get(key) ?? { total: 0, count: 0 };
    current.total = roundMoney(current.total + amt);
    current.count += 1;
    totals.set(key, current);
    grandTotal += amt;
  }

  if (grandTotal <= 0) return [];

  return Array.from(totals.entries())
    .map(([category, val]) => ({
      category,
      total: val.total,
      count: val.count,
      percentage: Math.round((val.total / grandTotal) * 100),
    }))
    .sort((a, b) => b.total - a.total);
}

/** Filter ledger entries cleanly by search text, type, category, and date range. */
export function filterEntries(entries: MessEntry[], filters: LedgerFilters): MessEntry[] {
  const query = filters.search.trim().toLowerCase();
  const todayStr = getTodayDateString();
  const monthPrefix = todayStr.slice(0, 7);

  return entries.filter((entry) => {
    if (filters.type !== 'all' && entry.type !== filters.type) {
      return false;
    }

    if (filters.category !== 'all') {
      const entryCat = entry.category?.trim() || 'Uncategorized';
      if (entryCat !== filters.category) return false;
    }

    if (filters.dateMode === 'today' && entry.date !== todayStr) {
      return false;
    } else if (filters.dateMode === 'month' && !entry.date.startsWith(monthPrefix)) {
      return false;
    } else if (filters.dateMode === 'custom') {
      if (filters.dateFrom && isValidDateString(filters.dateFrom) && entry.date < filters.dateFrom) {
        return false;
      }
      if (filters.dateTo && isValidDateString(filters.dateTo) && entry.date > filters.dateTo) {
        return false;
      }
    }

    if (query) {
      const haystack = [
        entry.description ?? '',
        entry.category ?? '',
        entry.mealType ?? '',
        entry.paymentMethod ?? '',
        entry.notes ?? '',
        entry.date,
        String(entry.amount),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

/** Extract sorted unique categories from entries. */
export function getUniqueCategories(entries: MessEntry[]): string[] {
  const set = new Set<string>();
  for (const entry of entries) {
    set.add(entry.category?.trim() || 'Uncategorized');
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/** Format monetary values in Indian Rupees (en-IN). */
export function formatCurrency(amount: number, showSign = false): string {
  const safe = Number.isFinite(amount) ? roundMoney(amount) : 0;
  const hasDecimals = Math.abs(safe % 1) > 0.001;
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));

  if (safe < 0) return `−${formatted}`;
  if (showSign && safe > 0) return `+${formatted}`;
  return formatted;
}

/** Compact INR currency format for chart Y-axis ticks. */
export function formatCompactCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '−' : '';
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(abs % 100000 === 0 ? 0 : 1)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(abs % 1000 === 0 ? 0 : 1)}k`;
  return `${sign}₹${Math.round(abs)}`;
}

/** Human-friendly display date (e.g., "Today", "Yesterday", "24 Dec 2026"). */
export function formatDisplayDate(dateStr: string): string {
  if (!isValidDateString(dateStr)) return dateStr || '—';
  const today = getTodayDateString();
  if (dateStr === today) return 'Today';
  if (dateStr === shiftDateString(today, -1)) return 'Yesterday';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Short date for chart axis labels (e.g., "24 Dec"). */
export function formatShortDate(dateStr: string): string {
  if (!isValidDateString(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

/** Current month label (e.g., "December 2026"). */
export function formatCurrentMonthLabel(referenceDate: string = getTodayDateString()): string {
  const [y, m] = referenceDate.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

/** Capitalize meal type label for display. */
export function formatMealLabel(mealType?: MealType): string {
  if (!mealType) return '';
  const match = MEAL_TYPE_OPTIONS.find((m) => m.value === mealType);
  return match ? match.label : mealType;
}

/** Escape a single CSV cell and neutralize spreadsheet formula injection. */
function escapeCsvCell(raw: string | number | null | undefined): string {
  if (raw === null || raw === undefined) return '';
  let str = String(raw);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Serialize ledger entries to UTF-8 CSV with BOM for clean spreadsheet import. */
export function entriesToCsv(entries: MessEntry[]): string {
  const headers = [
    'Date',
    'Type',
    'Amount (INR)',
    'Category',
    'Description',
    'Meal Type',
    'Payment Method',
    'Notes',
  ];

  const rows = entries.map((e) => [
    escapeCsvCell(e.date),
    escapeCsvCell(e.type === 'income' ? 'Income' : 'Expense'),
    escapeCsvCell(roundMoney(safeAmount(e.amount))),
    escapeCsvCell(e.category ?? ''),
    escapeCsvCell(e.description ?? ''),
    escapeCsvCell(e.mealType ? formatMealLabel(e.mealType) : ''),
    escapeCsvCell(e.paymentMethod ?? ''),
    escapeCsvCell(e.notes ?? ''),
  ]);

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

/** Trigger browser download of a CSV file. */
export function downloadCsvFile(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
