import { formatCurrency, formatDisplayDate } from '../lib/ledger';
import { MessEntry } from '../types/ledger';

interface ConfirmDeleteModalProps {
  entry: MessEntry | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmDeleteModal({
  entry,
  deleting,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!entry) return null;

  const title =
    entry.description ||
    entry.category ||
    (entry.type === 'income' ? 'Income Entry' : 'Expense Entry');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={() => {
        if (!deleting) onCancel();
      }}
    >
      <div
        className="w-full max-w-sm bg-[#102017] border border-[#3E2A28] rounded-2xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="delete-modal-title"
          className="font-display text-xl text-[#F4F1E8] mb-2"
        >
          Delete this entry?
        </h2>
        <p className="text-sm text-[#A3B3A8] leading-relaxed mb-4">
          This permanently removes the record from the Balaji Mess ledger and updates dashboard totals immediately.
        </p>

        <div className="p-3.5 rounded-xl bg-[#0B1610] border border-[#1E3528] mb-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#F4F1E8] truncate">{title}</p>
            <p className="text-xs text-[#8FA496] mt-0.5">
              {entry.type === 'income' ? 'Income' : 'Expense'} · {formatDisplayDate(entry.date)}
            </p>
          </div>
          <span
            className={`font-numeric text-sm font-semibold shrink-0 ${
              entry.type === 'income' ? 'text-[#63D499]' : 'text-[#F28E82]'
            }`}
          >
            {entry.type === 'income' ? '+' : '−'}
            {formatCurrency(entry.amount)}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="flex-1 min-h-[44px] rounded-xl border border-[#2B4937] bg-[#0B1610] text-[#F4F1E8] text-sm font-medium hover:bg-[#172C20] transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={deleting}
            className="flex-1 min-h-[44px] rounded-xl bg-[#D9695E] text-[#0B1610] text-sm font-semibold hover:bg-[#E77C72] transition-colors cursor-pointer disabled:opacity-60"
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
