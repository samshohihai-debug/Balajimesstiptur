export type EntryType = 'income' | 'expense';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'other';

export interface MessEntry {
  id: string;
  type: EntryType;
  amount: number;
  date: string; // YYYY-MM-DD
  category?: string;
  description?: string;
  mealType?: MealType;
  paymentMethod?: string;
  notes?: string;
  createdBy?: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface EntryFormData {
  type: EntryType;
  amount: string;
  date: string;
  category: string;
  description: string;
  mealType: MealType | '';
  paymentMethod: string;
  notes: string;
}

export interface LedgerSummary {
  income: number;
  expense: number;
  balance: number;
  count: number;
}

export interface PeriodSummaries {
  today: LedgerSummary;
  month: LedgerSummary;
  allTime: LedgerSummary;
}

export interface MealSummary {
  mealType: MealType;
  label: string;
  income: number;
  expense: number;
  net: number;
  count: number;
}

export interface DailyChartPoint {
  date: string;
  label: string;
  income: number;
  expense: number;
  balance: number;
}

export interface CategoryBreakdownItem {
  category: string;
  total: number;
  count: number;
  percentage: number;
}

export interface LedgerFilters {
  search: string;
  type: 'all' | EntryType;
  category: string;
  dateMode: 'all' | 'today' | 'month' | 'custom';
  dateFrom: string;
  dateTo: string;
}

export const FIELD_LIMITS = {
  amountMax: 100000000,
  categoryMax: 60,
  descriptionMax: 140,
  paymentMethodMax: 40,
  notesMax: 500,
} as const;

export const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export const MEAL_TYPE_OPTIONS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'other', label: 'Churumuri' },
];

export type IncomeMealCategory = 'breakfast' | 'lunch' | 'other';

export const INCOME_MEAL_OPTIONS: { value: IncomeMealCategory; label: string }[] = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'other', label: 'Churumuri' },
];

export const PAYMENT_METHOD_SUGGESTIONS = [
  'Cash',
  'UPI',
  'Card',
  'Bank Transfer',
];

export const INCOME_CATEGORIES = [
  'Daily Meals',
  'Monthly Tiffin',
  'Walk-in Counter',
  'Catering',
  'Beverages',
  'Other Income',
];

export const EXPENSE_CATEGORIES = [
  'Groceries',
  'Vegetables & Dairy',
  'Gas & Fuel',
  'Staff Wages',
  'Rent & Utilities',
  'Packaging',
  'Maintenance',
  'Other Expense',
];
