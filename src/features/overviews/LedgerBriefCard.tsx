import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Info,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type {
  AnomalySeverity,
  LedgerBriefResult,
} from '../../services/ledgerBriefService';

interface LedgerBriefCardProps {
  brief: LedgerBriefResult;
  loading: boolean;
  onRefreshAi: () => void;
}

function severityStyles(severity: AnomalySeverity) {
  if (severity === 'alert') {
    return {
      wrap: 'border-rose-500/35 bg-rose-500/10 text-rose-200',
      icon: ShieldAlert,
      iconClass: 'text-rose-300',
    };
  }
  if (severity === 'warn') {
    return {
      wrap: 'border-amber-500/35 bg-amber-500/10 text-amber-200',
      icon: AlertTriangle,
      iconClass: 'text-amber-300',
    };
  }
  return {
    wrap: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
    icon: Info,
    iconClass: 'text-emerald-300',
  };
}

function engineBadge(engine: LedgerBriefResult['engine']) {
  if (engine === 'ai-grounded') {
    return {
      label: 'AI Synthesis',
      cls: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    };
  }
  if (engine === 'local-preview') {
    return {
      label: 'Preview Rewrite (No Key)',
      cls: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    };
  }
  return {
    label: 'Deterministic',
    cls: 'border-slate-700 bg-slate-900 text-slate-300',
  };
}

export function LedgerBriefCard({
  brief,
  loading,
  onRefreshAi,
}: LedgerBriefCardProps) {
  const [copied, setCopied] = useState(false);
  const badge = engineBadge(brief.engine);

  const handleCopy = async () => {
    const text = [
      `MetricFlow Brief (${brief.dataSource.toUpperCase()} · ${brief.dateRange})`,
      brief.headline,
      ...brief.bullets.map((b) => `• ${b}`),
      ...brief.anomalies.map(
        (a) => `[${a.severity.toUpperCase()}] ${a.title}: ${a.detail}`,
      ),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <section
      key={`${brief.engine}-${brief.generatedAtUtc}`}
      className="min-w-0 overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-slate-900/90 via-slate-950 to-emerald-950/25 p-5 transition-all duration-300 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Ledger Narrative & Anomaly Brief
            </span>
            <span className="rounded-full border border-slate-800 bg-slate-900 px-2.5 py-0.5 text-[11px] text-slate-400">
              Grounded on {brief.dataSource === 'live' ? 'Live' : 'Demo'} ledger ·{' '}
              {brief.dateRange}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${badge.cls}`}
            >
              {badge.label}
            </span>
          </div>
          <h2 className="text-base font-semibold text-slate-50 sm:text-lg">
            {brief.headline}
          </h2>
          {brief.statusMessage && (
            <p className="text-xs text-amber-300/90">{brief.statusMessage}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onRefreshAi}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/20 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {loading ? 'Synthesizing…' : 'Synthesize Brief'}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-700 hover:bg-slate-800"
          >
            {copied ? (
              <>
                <Check
                  className="h-3.5 w-3.5 text-emerald-400"
                  aria-hidden="true"
                />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ul className="space-y-2 text-sm text-slate-300 lg:col-span-7">
          {brief.bullets.map((bullet, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-slate-800/70 bg-slate-950/60 px-3.5 py-2.5"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>

        <div className="space-y-2 lg:col-span-5">
          {brief.anomalies.map((anomaly) => {
            const styles = severityStyles(anomaly.severity);
            const Icon = styles.icon;
            return (
              <div
                key={anomaly.id}
                className={`rounded-xl border px-3.5 py-2.5 text-xs ${styles.wrap}`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${styles.iconClass}`}
                    aria-hidden="true"
                  />
                  <span>{anomaly.title}</span>
                </div>
                <p className="mt-1 opacity-90">{anomaly.detail}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}