import type { CategoryShareItem } from '../../services/analyticsService';
import { formatCurrencyFromCents } from '../../utils/format';

interface CategoryBreakdownCardProps {
  items: CategoryShareItem[];
}

export function CategoryBreakdownCard({ items }: CategoryBreakdownCardProps) {
  return (
    <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-5 flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-medium text-slate-100">Revenue by Category</h2>
        <p className="text-xs text-slate-400">
          Share of filtered revenue across active segments
        </p>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No category data in this range.</p>
      ) : (
        <ul className="space-y-3.5">
          {items.map((item) => (
            <li key={item.category} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-medium text-slate-200">{item.category}</span>
                <div className="flex items-center gap-2.5 tabular-nums">
                  <span className="text-xs text-slate-400">
                    {item.sharePercent}%
                  </span>
                  <span className="text-amber-300">
                    {formatCurrencyFromCents(item.revenueCents)}
                  </span>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-400/90 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, item.sharePercent))}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}