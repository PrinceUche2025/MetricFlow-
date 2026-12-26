import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { StatusSummaryItem } from '../../services/analyticsService';
import { formatCurrencyFromCents } from '../../utils/format';

interface SalesPerformanceChartProps {
  items: StatusSummaryItem[];
}

const STATUS_COLORS: Record<string, string> = {
  completed: '#10b981',
  pending: '#f59e0b',
  refunded: '#f43f5e',
};

interface StatusTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: StatusSummaryItem }>;
}

function StatusTooltip({ active, payload }: StatusTooltipProps) {
  const item = payload?.[0]?.payload;
  if (!active || !item) {
    return null;
  }

  return (
    <div className="rounded-lg border border-slate-700/90 bg-slate-950/95 px-3 py-2 text-xs shadow-lg space-y-1">
      <p className="font-medium capitalize text-slate-100">{item.status}</p>
      <p className="tabular-nums text-slate-300">
        {item.count} transactions ({item.sharePercent}%)
      </p>
      <p className="tabular-nums text-emerald-300">
        {formatCurrencyFromCents(item.revenueCents)}
      </p>
    </div>
  );
}

export function SalesPerformanceChart({ items }: SalesPerformanceChartProps) {
  const totalCount = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-slate-100">Sales Performance</h2>
          <p className="text-xs text-slate-400">
            Completed vs. pending vs. refunded volume
          </p>
        </div>
        <span className="text-xs tabular-nums text-slate-400">
          {totalCount} total
        </span>
      </div>

      {totalCount === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-800 text-sm text-slate-500">
          No transactions in this range.
        </div>
      ) : (
        <>
          <div className="h-44 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={items}
                margin={{ top: 6, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="#1e293b"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="status"
                  tickFormatter={(s: string) => s[0].toUpperCase() + s.slice(1)}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={{ stroke: '#1e293b' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<StatusTooltip />}
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {items.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_COLORS[entry.status] ?? '#64748b'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-slate-800/80 pt-3 text-xs">
            {items.map((entry) => (
              <div key={entry.status} className="space-y-0.5">
                <p className="capitalize text-slate-400">{entry.status}</p>
                <p className="font-semibold tabular-nums text-slate-100">
                  {entry.count}
                </p>
                <p className="tabular-nums text-slate-500">
                  {formatCurrencyFromCents(entry.revenueCents)}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}