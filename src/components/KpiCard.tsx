import { Minus, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import type { MetricDelta } from '../services/analyticsService';

interface KpiCardProps {
  label: string;
  value: string;
  subtitle: string;
  delta?: MetricDelta;
  comparisonLabel?: string;
}

function renderDeltaBadge(
  delta: MetricDelta | undefined,
  comparisonLabel?: string,
) {
  if (!delta) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-xs font-medium text-slate-400">
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        {comparisonLabel ?? 'Baseline'}
      </span>
    );
  }

  if (delta.direction === 'new' || delta.value === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-300">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        New
      </span>
    );
  }

  if (delta.direction === 'up') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs font-medium tabular-nums text-emerald-300">
        <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
        +{delta.value}%
      </span>
    );
  }

  if (delta.direction === 'down') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-xs font-medium tabular-nums text-rose-300">
        <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
        {delta.value}%
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-xs font-medium tabular-nums text-slate-400">
      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      0.0%
    </span>
  );
}

export function KpiCard({
  label,
  value,
  subtitle,
  delta,
  comparisonLabel,
}: KpiCardProps) {
  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800/90 bg-slate-900/60 p-5">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-xs font-medium uppercase tracking-wider text-slate-400">
          {label}
        </h2>
        {renderDeltaBadge(delta, comparisonLabel)}
      </div>

      <div>
        <p className="text-2xl font-semibold tracking-tight tabular-nums text-slate-50">
          {value}
        </p>
        <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
      </div>
    </article>
  );
}