import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrencyFromCents, formatUtcDate } from '../../utils/format';

export interface RevenueSeriesPoint {
  date: string;
  revenueCents: number;
}

interface RevenueTrendChartProps {
  data: RevenueSeriesPoint[];
  comparisonLabel: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
}

function RevenueTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const cents = Number(payload[0]?.value ?? 0);

  return (
    <div className="rounded-lg border border-slate-700/90 bg-slate-950/95 px-3 py-2 text-xs shadow-lg">
      <p className="font-mono text-slate-400">
        {label ? formatUtcDate(label) : 'UTC'}
      </p>
      <p className="mt-1 text-sm font-semibold tabular-nums text-emerald-300">
        {formatCurrencyFromCents(cents)}
      </p>
    </div>
  );
}

export function RevenueTrendChart({
  data,
  comparisonLabel,
}: RevenueTrendChartProps) {
  return (
    <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-slate-100">Revenue Trend</h2>
          <p className="text-xs text-slate-400">
            Completed revenue bucketed by UTC date
          </p>
        </div>
        <span className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-300">
          {comparisonLabel}
        </span>
      </div>

      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-800 text-sm text-slate-500">
          No completed revenue in this range.
        </div>
      ) : (
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
            >
              <defs>
                <linearGradient id="metricflowEmeraldFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="#1e293b"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tickFormatter={(value: string) => formatUtcDate(value)}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: '#1e293b' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(value: number) =>
                  formatCurrencyFromCents(value).replace(/\.00$/, '')
                }
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={72}
              />
              <Tooltip
                content={<RevenueTooltip />}
                cursor={{ stroke: '#34d399', strokeWidth: 1, strokeDasharray: '4 4' }}
              />
              <Area
                type="monotone"
                dataKey="revenueCents"
                stroke="#34d399"
                strokeWidth={2}
                fill="url(#metricflowEmeraldFill)"
                activeDot={{ r: 4, fill: '#34d399', stroke: '#022c22', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}