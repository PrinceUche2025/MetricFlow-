import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Database,
  Download,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { DateRange, Transaction } from '../../types/analytics';
import { getDashboardSnapshot } from '../../services/analyticsService';
import {
  hasStoredLiveLedger,
  resetToDemoLedger,
  setLedgerMode,
  subscribeLedger,
} from '../../services/ledgerStore';
import {
  buildDeterministicLedgerBrief,
  generateGroundedLedgerBrief,
  type LedgerBriefResult,
} from '../../services/ledgerBriefService';
import { formatCurrencyFromCents, formatUtcDate } from '../../utils/format';
import { exportSnapshotCsv } from '../../utils/reportExport';
import { KpiCard } from '../../components/KpiCard';
import { LiveDataModal } from '../../components/LiveDataModal';
import { StatusBadge } from '../../components/StatusBadge';
import { TransactionDrawer } from '../transactions/TransactionDrawer';
import { LedgerBriefCard } from './LedgerBriefCard';
import {
  RevenueTrendChart,
  type RevenueSeriesPoint,
} from './RevenueTrendChart';
import { SalesPerformanceChart } from './SalesPerformanceChart';
import { CategoryBreakdownCard } from './CategoryBreakdownCard';

const RANGES: DateRange[] = ['7D', '30D', 'YTD', 'ALL'];

export function OverviewPage() {
  const [dateRange, setDateRange] = useState<DateRange>('ALL');
  const [revision, setRevision] = useState(0);
  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [aiBrief, setAiBrief] = useState<LedgerBriefResult | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);

  useEffect(() => {
    return subscribeLedger(() => {
      setRevision((prev) => prev + 1);
    });
  }, []);

  const snapshot = useMemo(
    () => getDashboardSnapshot({ dateRange, page: 1, pageSize: 5 }),
    [dateRange, revision],
  );

  const hasLiveLedger = useMemo(() => {
    void revision;
    return hasStoredLiveLedger();
  }, [revision]);

  const deterministicBrief = useMemo(
    () => buildDeterministicLedgerBrief(snapshot),
    [snapshot],
  );

  useEffect(() => {
    setAiBrief(null);
  }, [dateRange, revision, snapshot.dataSource]);

  const handleSynthesizeBrief = useCallback(async () => {
    setBriefLoading(true);
    try {
      const next = await generateGroundedLedgerBrief(snapshot);
      setAiBrief(next);
    } finally {
      setBriefLoading(false);
    }
  }, [snapshot]);

  const activeBrief =
    aiBrief &&
    aiBrief.dataSource === snapshot.dataSource &&
    aiBrief.dateRange === dateRange
      ? aiBrief
      : deterministicBrief;

  const revenueSeries = snapshot.revenueSeries as RevenueSeriesPoint[];
  const recentTransactions = snapshot.recentTransactions as Transaction[];

  const handleResetDemo = () => {
    resetToDemoLedger();
    setRevision((prev) => prev + 1);
  };

  const handleSwitchToLive = () => {
    const res = setLedgerMode('live');
    if (res.ok) {
      setRevision((prev) => prev + 1);
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      <header className="flex flex-col gap-4 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
              Overview
            </h1>
            <span
              className={`rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
                snapshot.dataSource === 'live'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              {snapshot.dataSource === 'live' ? 'Live Data' : 'Demo Data'} ·{' '}
              {snapshot.totalLedgerTransactions} rows
            </span>
            <span className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-xs text-slate-400 whitespace-nowrap">
              {snapshot.comparisonLabel}
            </span>
          </div>
          <p className="text-sm text-slate-400">
            Your business performance at a glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Date range"
            className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1"
          >
            {RANGES.map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setDateRange(range)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  dateRange === range
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {range}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setLiveModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import / Add Data
          </button>

          {snapshot.dataSource === 'live' ? (
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Demo Data
            </button>
          ) : (
            hasLiveLedger && (
              <button
                type="button"
                onClick={handleSwitchToLive}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/20"
              >
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                Live Data
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => exportSnapshotCsv(snapshot)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-700 hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Net Revenue"
          value={formatCurrencyFromCents(snapshot.kpis.revenueCents)}
          subtitle="Completed ledger volume"
          delta={snapshot.deltas.revenueCents}
          comparisonLabel={snapshot.comparisonLabel}
        />
        <KpiCard
          label="Average Order Value"
          value={formatCurrencyFromCents(snapshot.kpis.averageOrderCents)}
          subtitle="Rounded revenue per completed sale"
          delta={snapshot.deltas.averageOrderCents}
          comparisonLabel={snapshot.comparisonLabel}
        />
        <KpiCard
          label="Completed Sales"
          value={String(snapshot.kpis.salesCount)}
          subtitle="Settled invoices in window"
          delta={snapshot.deltas.salesCount}
          comparisonLabel={snapshot.comparisonLabel}
        />
        <KpiCard
          label="Unique Accounts"
          value={String(snapshot.kpis.uniqueCustomers)}
          subtitle="Distinct paying customers"
          delta={snapshot.deltas.uniqueCustomers}
          comparisonLabel={snapshot.comparisonLabel}
        />
      </section>

      <LedgerBriefCard
        brief={activeBrief}
        loading={briefLoading}
        onRefreshAi={handleSynthesizeBrief}
      />

      <section className="grid gap-4 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <RevenueTrendChart
            data={revenueSeries}
            comparisonLabel={snapshot.comparisonLabel}
          />
        </div>
        <div className="min-w-0 xl:col-span-4">
          <SalesPerformanceChart items={snapshot.statusBreakdown} />
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-4">
          <CategoryBreakdownCard items={snapshot.categoryBreakdown} />
        </div>

        <div className="min-w-0 xl:col-span-8 rounded-xl border border-slate-800/90 bg-slate-900/60 p-5">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-medium text-slate-100">
                Recent Transactions
              </h2>
              <p className="text-xs text-slate-400">
                Click any row to inspect ledger details
              </p>
            </div>
            <Link
              to="/transactions"
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-emerald-300 hover:text-emerald-200"
            >
              View all
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4 whitespace-nowrap">ID</th>
                  <th className="py-2 pr-4 whitespace-nowrap">Customer</th>
                  <th className="py-2 pr-4 whitespace-nowrap">Category</th>
                  <th className="py-2 pr-4 whitespace-nowrap">Status</th>
                  <th className="py-2 pr-4 whitespace-nowrap">Date (UTC)</th>
                  <th className="py-2 text-right whitespace-nowrap">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {recentTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => setSelectedTransaction(tx)}
                    className="cursor-pointer transition hover:bg-slate-800/40"
                  >
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {tx.id}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-200 whitespace-nowrap">
                      {tx.customerName}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-300 whitespace-nowrap">
                      {tx.category}
                    </td>
                    <td className="py-2.5 pr-4 whitespace-nowrap">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="py-2.5 pr-4 text-slate-400 whitespace-nowrap">
                      {formatUtcDate(tx.occurredAt)}
                    </td>
                    <td className="py-2.5 text-right tabular-nums text-slate-100 whitespace-nowrap">
                      {formatCurrencyFromCents(tx.amountCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <LiveDataModal
        open={liveModalOpen}
        onClose={() => setLiveModalOpen(false)}
        onDataChanged={() => setRevision((prev) => prev + 1)}
      />

      <TransactionDrawer
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
    </div>
  );
}