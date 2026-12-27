import type { DateRange, Transaction } from '../types/analytics';
import { formatCurrencyFromCents } from '../utils/format';

export type AnomalySeverity = 'info' | 'warn' | 'alert';
export type BriefEngine = 'deterministic' | 'ai-grounded' | 'local-preview';
export type BriefStatus = 'idle' | 'live-ai' | 'missing-key' | 'api-error';

export interface LedgerAnomaly {
  id: string;
  severity: AnomalySeverity;
  title: string;
  detail: string;
}

export interface LedgerBriefResult {
  engine: BriefEngine;
  status: BriefStatus;
  statusMessage?: string;
  dataSource: 'demo' | 'live';
  dateRange: DateRange;
  headline: string;
  bullets: string[];
  anomalies: LedgerAnomaly[];
  generatedAtUtc: string;
}

interface BriefSnapshotInput {
  dataSource: 'demo' | 'live';
  dateRange: DateRange;
  comparisonLabel: string;
  totalLedgerTransactions: number;
  kpis: {
    revenueCents: number;
    averageOrderCents: number;
    salesCount: number;
    uniqueCustomers: number;
  };
  deltas: object;
  categoryBreakdown: Array<{ category: string; revenueCents: number }>;
  recentTransactions: Transaction[];
}

function extractDeltaPct(delta: unknown): number | null {
  if (delta == null) return null;
  if (typeof delta === 'number') {
    return Number.isFinite(delta) ? delta : null;
  }
  if (typeof delta === 'object') {
    const rec = delta as Record<string, unknown>;
    const candidate =
      rec.percentChange ??
      rec.deltaPercent ??
      rec.pct ??
      rec.delta ??
      rec.value;
    if (typeof candidate === 'number' && Number.isFinite(candidate)) {
      return candidate;
    }
  }
  return null;
}

function formatPctDelta(delta: unknown): string | null {
  const pct = extractDeltaPct(delta);
  if (pct === null) return null;
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

export function buildDeterministicLedgerBrief(
  snapshot: BriefSnapshotInput,
): LedgerBriefResult {
  const { kpis, deltas, categoryBreakdown, recentTransactions, dataSource } =
    snapshot;
  const deltaMap = deltas as Record<string, unknown>;

  const anomalies: LedgerAnomaly[] = [];
  const bullets: string[] = [];

  const revDeltaPct = extractDeltaPct(deltaMap.revenueCents);
  const revDeltaText = formatPctDelta(deltaMap.revenueCents);
  bullets.push(
    `Completed volume is ${formatCurrencyFromCents(kpis.revenueCents)} across ${kpis.salesCount} settled sales (${formatCurrencyFromCents(kpis.averageOrderCents)} avg)${revDeltaText ? `, ${revDeltaText} vs${snapshot.comparisonLabel}` : ''}.`,
  );

  const sortedCategories = [...categoryBreakdown].sort(
    (a, b) => b.revenueCents - a.revenueCents,
  );
  const topCategory = sortedCategories[0];
  if (topCategory && kpis.revenueCents > 0) {
    const sharePct = Math.round(
      (topCategory.revenueCents / kpis.revenueCents) * 100,
    );
    bullets.push(
      `${topCategory.category} leads revenue share at ${sharePct}% (${formatCurrencyFromCents(topCategory.revenueCents)}).`,
    );
    if (sharePct >= 65) {
      anomalies.push({
        id: 'category-concentration',
        severity: 'warn',
        title: 'Category concentration',
        detail: `${topCategory.category} accounts for ${sharePct}% of completed volume in this window.`,
      });
    }
  }

  const customerTotals = new Map<string, number>();
  let refundedCount = 0;
  let pendingCount = 0;
  const completedAmounts: number[] = [];

  for (const tx of recentTransactions) {
    if (tx.status === 'refunded') refundedCount += 1;
    if (tx.status === 'pending') pendingCount += 1;
    if (tx.status === 'completed') {
      completedAmounts.push(tx.amountCents);
      customerTotals.set(
        tx.customerName,
        (customerTotals.get(tx.customerName) ?? 0) + tx.amountCents,
      );
    }
  }

  const totalSampled = recentTransactions.length;
  if (totalSampled > 0) {
    const refundRate = refundedCount / totalSampled;
    if (refundRate >= 0.25) {
      anomalies.push({
        id: 'refund-rate',
        severity: 'alert',
        title: 'Elevated refund ratio',
        detail: `${refundedCount} of ${totalSampled} recent entries are refunded (${Math.round(refundRate * 100)}%).`,
      });
    }
    if (pendingCount >= 2) {
      anomalies.push({
        id: 'pending-settlements',
        severity: 'info',
        title: 'Pending settlements',
        detail: `${pendingCount} recent ledger entries are still awaiting completion.`,
      });
    }
  }

  let topCustomer = '';
  let topCustomerCents = 0;
  customerTotals.forEach((cents, name) => {
    if (cents > topCustomerCents) {
      topCustomer = name;
      topCustomerCents = cents;
    }
  });
  if (topCustomer && kpis.revenueCents > 0) {
    const acctShare = Math.round((topCustomerCents / kpis.revenueCents) * 100);
    if (acctShare >= 50) {
      anomalies.push({
        id: 'account-skew',
        severity: 'warn',
        title: 'Account skew',
        detail: `${topCustomer} represents ${acctShare}% of visible completed revenue.`,
      });
    }
  }

  if (kpis.averageOrderCents > 0 && completedAmounts.length > 0) {
    const maxTx = Math.max(...completedAmounts);
    if (maxTx >= kpis.averageOrderCents * 2.2) {
      anomalies.push({
        id: 'ticket-outlier',
        severity: 'info',
        title: 'High-ticket outlier',
        detail: `Peak settled invoice (${formatCurrencyFromCents(maxTx)}) is over 2.2× average order value.`,
      });
    }
  }

  if (revDeltaPct !== null && revDeltaPct <= -20) {
    anomalies.push({
      id: 'revenue-contraction',
      severity: 'alert',
      title: 'Period contraction',
      detail: `Net revenue is down ${Math.abs(revDeltaPct).toFixed(1)}% compared to ${snapshot.comparisonLabel}.`,
    });
  }

  if (anomalies.length === 0) {
    anomalies.push({
      id: 'balanced-ledger',
      severity: 'info',
      title: 'Balanced telemetry',
      detail:
        'No refund spikes, extreme concentration, or contraction thresholds breached.',
    });
  }

  bullets.push(
    `${kpis.uniqueCustomers} distinct accounts active across ${snapshot.totalLedgerTransactions} total ${dataSource === 'live' ? 'live' : 'demo'} ledger rows.`,
  );

  const headline =
    anomalies[0]?.severity === 'alert'
      ? 'Attention required: ledger signals show elevated friction or contraction.'
      : anomalies[0]?.severity === 'warn'
        ? 'Healthy flow with concentration risk worth monitoring.'
        : 'Steady ledger cadence with no material anomalies detected.';

  return {
    engine: 'deterministic',
    status: 'idle',
    dataSource,
    dateRange: snapshot.dateRange,
    headline,
    bullets,
    anomalies,
    generatedAtUtc: new Date().toISOString(),
  };
}

export function buildLocalPreviewRewrite(
  snapshot: BriefSnapshotInput,
): LedgerBriefResult {
  const base = buildDeterministicLedgerBrief(snapshot);
  const topAnomaly = base.anomalies[0];

  const headline =
    topAnomaly?.severity === 'warn'
      ? `Revenue momentum is solid, though ${topAnomaly.title.toLowerCase()} warrants a closer look.`
      : topAnomaly?.severity === 'alert'
        ? `Ledger telemetry flags ${topAnomaly.title.toLowerCase()}—review exceptions before closing.`
        : `Ledger velocity is composed and balanced across the ${snapshot.dateRange} window.`;

  const rewrittenBullets = base.bullets.map((line, i) => {
    if (i === 0) return `Executive pulse: ${line}`;
    if (i === 1) return `Mix signal: ${line}`;
    return `Coverage: ${line}`;
  });

  return {
    ...base,
    engine: 'local-preview',
    status: 'missing-key',
    statusMessage:
      'Add GEMINI_API_KEY in Vercel Environment Variables (or run vercel dev) for live AI synthesis.',
    headline,
    bullets: rewrittenBullets,
    generatedAtUtc: new Date().toISOString(),
  };
}

export async function generateGroundedLedgerBrief(
  snapshot: BriefSnapshotInput,
): Promise<LedgerBriefResult> {
  const base = buildDeterministicLedgerBrief(snapshot);

  const prompt = [
    'You are a concise financial analyst for MetricFlow.',
    'Synthesize the provided facts into an executive conclusion, not a paraphrase of the deterministic bullets.',
    'Explain the most important implication and a practical next check, connecting each to supplied metrics or anomalies.',
    'Use ONLY the supplied facts. Do not invent numbers, currency totals, causes, or trends. If the facts do not support an implication, say what should be checked instead.',
    'The ledger is read-only: do not claim that any source data was changed.',
    'Return strict JSON: {"headline": string, "bullets": string[]}. Max 3 bullets.',
    JSON.stringify({
      mode: snapshot.dataSource,
      dateRange: snapshot.dateRange,
      comparisonLabel: snapshot.comparisonLabel,
      kpis: snapshot.kpis,
      deterministicBullets: base.bullets,
      anomalies: base.anomalies,
    }),
  ].join('\n');

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10_000);

    const response = await fetch('/api/brief', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
      signal: controller.signal,
    }).finally(() => window.clearTimeout(timer));

    if (!response.ok) {
      return {
        ...base,
        status: 'api-error',
        statusMessage: `/api/brief returned HTTP ${response.status}; showing deterministic core.`,
      };
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return {
        ...base,
        status: 'api-error',
        statusMessage: 'Empty response from /api/brief; showing deterministic core.',
      };
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned) as {
      headline?: unknown;
      bullets?: unknown;
    };

    if (
      typeof parsed.headline === 'string' &&
      Array.isArray(parsed.bullets) &&
      parsed.bullets.every((b) => typeof b === 'string')
    ) {
      return {
        ...base,
        engine: 'ai-grounded',
        status: 'live-ai',
        statusMessage: 'AI synthesis generated from this snapshot; ledger values are unchanged.',
        headline: parsed.headline,
        bullets: parsed.bullets.slice(0, 4),
        generatedAtUtc: new Date().toISOString(),
      };
    }

    return {
      ...base,
      status: 'api-error',
      statusMessage: 'Could not parse brief output; showing deterministic core.',
    };
  } catch {
    return {
      ...base,
      status: 'api-error',
      statusMessage:
        'Could not reach /api/brief (expected in plain Vite dev); showing deterministic core.',
    };
  }
}