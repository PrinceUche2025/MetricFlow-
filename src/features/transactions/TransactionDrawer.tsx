import { useEffect } from 'react';
import { Calendar, Hash, Tag, User, X } from 'lucide-react';
import type { Transaction } from '../../types/analytics';
import { formatCurrencyFromCents, formatUtcDate } from '../../utils/format';
import { StatusBadge } from '../../components/StatusBadge';

interface TransactionDrawerProps {
  transaction: Transaction | null;
  onClose: () => void;
}

export function TransactionDrawer({
  transaction,
  onClose,
}: TransactionDrawerProps) {
  useEffect(() => {
    if (!transaction) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [transaction, onClose]);

  if (!transaction) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Transaction details for ${transaction.id}`}
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-slate-800 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-800 px-6 py-5">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Ledger Entry
            </p>
            <h2 className="font-mono text-lg font-semibold text-slate-50">
              {transaction.id}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction drawer"
            className="rounded-lg border border-slate-800 p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Amount
              </span>
              <StatusBadge status={transaction.status} />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-50">
              {formatCurrencyFromCents(transaction.amountCents)}
            </p>
            <p className="mt-1 font-mono text-xs text-slate-500">
              {transaction.amountCents} cents (integer-cent ledger)
            </p>
          </div>

          <dl className="divide-y divide-slate-800/70 rounded-xl border border-slate-800/90 bg-slate-950/40 px-4">
            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <dt className="inline-flex items-center gap-2 text-slate-400">
                <User className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Customer
              </dt>
              <dd className="text-right font-medium text-slate-100">
                {transaction.customerName}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <dt className="inline-flex items-center gap-2 text-slate-400">
                <Tag className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Category
              </dt>
              <dd className="text-right text-slate-200">
                {transaction.category}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <dt className="inline-flex items-center gap-2 text-slate-400">
                <Calendar
                  className="h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
                Date (UTC)
              </dt>
              <dd className="text-right text-slate-200">
                {formatUtcDate(transaction.occurredAt)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <dt className="inline-flex items-center gap-2 text-slate-400">
                <Hash className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Raw Timestamp
              </dt>
              <dd className="text-right font-mono text-xs text-slate-400">
                {transaction.occurredAt}
              </dd>
            </div>
          </dl>
        </div>

        <div className="border-t border-slate-800 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 text-xs font-medium text-slate-100 transition hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}