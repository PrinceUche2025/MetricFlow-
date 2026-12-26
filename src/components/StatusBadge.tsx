import type { TransactionStatus } from '../types/analytics';

interface StatusBadgeProps {
  status: TransactionStatus;
  className?: string;
}

const STATUS_STYLES: Record<
  TransactionStatus,
  { label: string; classes: string; dotClasses: string }
> = {
  completed: {
    label: 'Completed',
    classes:
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    dotClasses: 'bg-emerald-400',
  },
  pending: {
    label: 'Pending',
    classes:
      'border-amber-500/30 bg-amber-500/10 text-amber-300',
    dotClasses: 'bg-amber-400',
  },
  refunded: {
    label: 'Refunded',
    classes:
      'border-rose-500/30 bg-rose-500/10 text-rose-300',
    dotClasses: 'bg-rose-400',
  },
};

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const config = STATUS_STYLES[status] ?? {
    label: status,
    classes: 'border-slate-700 bg-slate-800/80 text-slate-200',
    dotClasses: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${config.classes} ${className}`.trim()}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${config.dotClasses}`}
        aria-hidden="true"
      />
      {config.label}
    </span>
  );
}