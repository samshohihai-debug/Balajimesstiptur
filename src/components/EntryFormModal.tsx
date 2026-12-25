import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getTodayDateString } from '../lib/ledger';
import {
  EXPENSE_CATEGORIES,
  EntryFormData,
  EntryType,
  FIELD_LIMITS,
  INCOME_CATEGORIES,
  INCOME_MEAL_OPTIONS,
  MEAL_TYPE_OPTIONS,
  MealType,
  MessEntry,
  PAYMENT_METHOD_SUGGESTIONS,
} from '../types/ledger';
import { validateEntryForm } from '../firebase/ledgerService';

interface EntryFormModalProps {
  open: boolean;
  editingEntry: MessEntry | null;
  defaultType: EntryType;
  saving: boolean;
  onClose: () => void;
  onSubmit: (form: EntryFormData) => Promise<void>;
}

function normalizeIncomeMeal(mealType?: MealType | ''): MealType {
  if (mealType === 'breakfast' || mealType === 'lunch' || mealType === 'other') {
    return mealType;
  }
  // Map legacy 'dinner' or missing income mealType to 'other' (Others)
  return 'other';
}

function buildInitialState(
  editingEntry: MessEntry | null,
  defaultType: EntryType,
): EntryFormData {
  if (editingEntry) {
    return {
      type: editingEntry.type,
      amount: String(editingEntry.amount),
      date: editingEntry.date,
      category: editingEntry.category ?? '',
      description: editingEntry.description ?? '',
      mealType:
        editingEntry.type === 'income'
          ? normalizeIncomeMeal(editingEntry.mealType)
          : (editingEntry.mealType ?? ''),
      paymentMethod: editingEntry.paymentMethod ?? '',
      notes: editingEntry.notes ?? '',
    };
  }
  return {
    type: defaultType,
    amount: '',
    date: getTodayDateString(),
    category: '',
    description: '',
    mealType: defaultType === 'income' ? 'breakfast' : '',
    paymentMethod: '',
    notes: '',
  };
}

export function EntryFormModal({
  open,
  editingEntry,
  defaultType,
  saving,
  onClose,
  onSubmit,
}: EntryFormModalProps) {
  const [form, setForm] = useState<EntryFormData>(() =>
    buildInitialState(editingEntry, defaultType),
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(buildInitialState(editingEntry, defaultType));
      setError(null);
    }
  }, [open, editingEntry, defaultType]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  const suggestedCategories =
    form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateEntryForm(form);
    if (!check.valid) {
      setError(check.error ?? 'Please enter a valid amount.');
      return;
    }
    setError(null);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save entry. Please try again.',
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-modal-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto bg-[#102017] border-t sm:border border-[#284434] rounded-t-3xl sm:rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle indicator */}
        <div className="sm:hidden w-10 h-1 rounded-full bg-[#31503E] mx-auto mt-3" />

        <div className="sticky top-0 z-10 bg-[#102017] px-5 sm:px-6 pt-4 pb-3 border-b border-[#1E3528] flex items-center justify-between gap-4">
          <h2
            id="entry-modal-title"
            className="font-display text-xl text-[#F4F1E8]"
          >
            {editingEntry ? 'Edit Entry' : 'New Entry'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close form"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#A3B3A8] hover:text-[#F4F1E8] hover:bg-[#193023] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleFormSubmit(e)} className="p-5 sm:p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-[#3A1E1B]/70 border border-[#6E3630] text-xs text-[#F5ACA3]">
              {error}
            </div>
          )}

          {/* Type Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0B1610] border border-[#1E3528]">
            {(['income', 'expense'] as const).map((t) => {
              const active = form.type === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      type: t,
                      mealType:
                        t === 'income'
                          ? prev.mealType === 'breakfast' || prev.mealType === 'lunch' || prev.mealType === 'other'
                            ? prev.mealType
                            : prev.mealType === 'dinner'
                              ? 'other'
                              : 'breakfast'
                          : prev.mealType,
                    }))
                  }
                  className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? t === 'income'
                        ? 'bg-[#63D499]/20 text-[#63D499] border border-[#63D499]/40'
                        : 'bg-[#F28E82]/20 text-[#F28E82] border border-[#F28E82]/40'
                      : 'text-[#9AB0A1] hover:text-[#F4F1E8] border border-transparent'
                  }`}
                >
                  {t === 'income' ? 'Income' : 'Expense'}
                </button>
              );
            })}
          </div>

          {/* Required Amount & Default-Today Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="entry-amount"
                className="block text-xs font-medium text-[#E5C158] mb-1.5"
              >
                Amount (₹) *
              </label>
              <input
                id="entry-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                max={FIELD_LIMITS.amountMax}
                required
                placeholder="0.00"
                value={form.amount}
                onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#0B1610] border border-[#2B4937] text-[#F4F1E8] font-numeric text-lg font-semibold placeholder:text-[#5E7466] focus:outline-none focus:border-[#E5C158]"
              />
            </div>

            <div>
              <label
                htmlFor="entry-date"
                className="block text-xs font-medium text-[#B5C4B9] mb-1.5"
              >
                Date
              </label>
              <input
                id="entry-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#0B1610] border border-[#2B4937] text-[#F4F1E8] text-sm focus:outline-none focus:border-[#E5C158]"
              />
            </div>
          </div>

          {/* Required Meal Category for Income */}
          {form.type === 'income' && (
            <div>
              <span className="block text-xs font-medium text-[#E5C158] mb-1.5">
                Meal Category *
              </span>
              <div className="grid grid-cols-3 gap-2">
                {INCOME_MEAL_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, mealType: opt.value }))
                    }
                    className={`min-h-[42px] rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      form.mealType === opt.value
                        ? 'bg-[#E5C158] text-[#0B1610] font-semibold'
                        : 'bg-[#0B1610] text-[#B5C4B9] border border-[#243E2F] hover:text-[#F4F1E8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Optional Description */}
          <div>
            <label
              htmlFor="entry-description"
              className="block text-xs font-medium text-[#B5C4B9] mb-1.5"
            >
              Description <span className="text-[#7E9485] font-normal">(optional)</span>
            </label>
            <input
              id="entry-description"
              type="text"
              maxLength={FIELD_LIMITS.descriptionMax}
              placeholder="e.g., Morning tiffin sales or Rice bags"
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B1610] border border-[#243E2F] text-[#F4F1E8] text-sm placeholder:text-[#5E7466] focus:outline-none focus:border-[#E5C158]"
            />
          </div>

          {/* Optional Category with quick suggestions */}
          <div>
            <label
              htmlFor="entry-category"
              className="block text-xs font-medium text-[#B5C4B9] mb-1.5"
            >
              Category <span className="text-[#7E9485] font-normal">(optional)</span>
            </label>
            <input
              id="entry-category"
              type="text"
              maxLength={FIELD_LIMITS.categoryMax}
              placeholder="Choose or type a category"
              value={form.category}
              onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B1610] border border-[#243E2F] text-[#F4F1E8] text-sm placeholder:text-[#5E7466] focus:outline-none focus:border-[#E5C158]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {suggestedCategories.slice(0, 6).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      category: prev.category === cat ? '' : cat,
                    }))
                  }
                  className={`px-2.5 min-h-[30px] rounded-lg text-xs transition-colors cursor-pointer ${
                    form.category === cat
                      ? 'bg-[#E5C158] text-[#0B1610] font-semibold'
                      : 'bg-[#0B1610] border border-[#1F3729] text-[#A3B3A8] hover:text-[#F4F1E8]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Meal Type for Expenses */}
          {form.type === 'expense' && (
            <div>
              <span className="block text-xs font-medium text-[#B5C4B9] mb-1.5">
                Meal Type <span className="text-[#7E9485] font-normal">(optional)</span>
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, mealType: '' }))}
                  className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    form.mealType === ''
                      ? 'bg-[#213B2C] text-[#F4F1E8] border border-[#3E6650]'
                      : 'bg-[#0B1610] text-[#9AB0A1] border border-[#1E3528] hover:text-[#F4F1E8]'
                  }`}
                >
                  None
                </button>
                {MEAL_TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        mealType: prev.mealType === opt.value ? '' : (opt.value as MealType),
                      }))
                    }
                    className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors cursor-pointer truncate px-1 ${
                      form.mealType === opt.value
                        ? 'bg-[#E5C158] text-[#0B1610] font-semibold'
                        : 'bg-[#0B1610] text-[#A3B3A8] border border-[#1E3528] hover:text-[#F4F1E8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Optional Payment Method */}
          <div>
            <label
              htmlFor="entry-payment"
              className="block text-xs font-medium text-[#B5C4B9] mb-1.5"
            >
              Payment Method <span className="text-[#7E9485] font-normal">(optional)</span>
            </label>
            <input
              id="entry-payment"
              type="text"
              maxLength={FIELD_LIMITS.paymentMethodMax}
              placeholder="e.g., Cash, UPI"
              value={form.paymentMethod}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, paymentMethod: e.target.value }))
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B1610] border border-[#243E2F] text-[#F4F1E8] text-sm placeholder:text-[#5E7466] focus:outline-none focus:border-[#E5C158]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {PAYMENT_METHOD_SUGGESTIONS.map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      paymentMethod: prev.paymentMethod === pm ? '' : pm,
                    }))
                  }
                  className={`px-2.5 min-h-[30px] rounded-lg text-xs transition-colors cursor-pointer ${
                    form.paymentMethod === pm
                      ? 'bg-[#E5C158] text-[#0B1610] font-semibold'
                      : 'bg-[#0B1610] border border-[#1F3729] text-[#A3B3A8] hover:text-[#F4F1E8]'
                  }`}
                >
                  {pm}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Notes */}
          <div>
            <label
              htmlFor="entry-notes"
              className="block text-xs font-medium text-[#B5C4B9] mb-1.5"
            >
              Notes <span className="text-[#7E9485] font-normal">(optional)</span>
            </label>
            <textarea
              id="entry-notes"
              rows={2}
              maxLength={FIELD_LIMITS.notesMax}
              placeholder="Add bill number or short remark"
              value={form.notes}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B1610] border border-[#243E2F] text-[#F4F1E8] text-sm placeholder:text-[#5E7466] focus:outline-none focus:border-[#E5C158] resize-none"
            />
          </div>

          {/* Submit Buttons */}
          <div className="flex items-center gap-3 pt-2 pb-safe">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 min-h-[48px] rounded-xl border border-[#2B4937] bg-[#0B1610] text-[#F4F1E8] text-sm font-medium hover:bg-[#172C20] transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 min-h-[48px] rounded-xl bg-[#E5C158] text-[#0B1610] text-sm font-semibold hover:bg-[#EFD37D] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingEntry ? 'Save Changes' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
