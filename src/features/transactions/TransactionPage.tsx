import { useEffect, useMemo, useState } from 'react';
import {
  Database,
  Download,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import type {
  DateRange,
  Transaction,
  TransactionCategory,
  TransactionStatus,
} from '../../types/analytics';
import {
  filterTransactions,
  paginateTransactions,
} from '../../utils/aggregation';
import {
  getActiveTransactions,
  resetToDemoLedger,
  setLedgerMode,
  subscribeLedger,
} from '../../services/ledgerStore';
import { formatCurrencyFromCents, formatUtcDate } from '../../utils/format';
import { StatusBadge } from '../../components/StatusBadge';
import { LiveDataModal } from '../../components/LiveDataModal';
import { TransactionDrawer } from './TransactionDrawer';

const DATE_RANGES: DateRange[] = ['ALL', '7D', '30D', 'YTD'];
const STATUS_OPTIONS: Array<TransactionStatus | 'ALL'> = [
  'ALL',
  'completed',
  'pending',
  'refunded',
];
const CATEGORY_OPTIONS: Array<TransactionCategory | 'ALL'> = [
  'ALL',
  'Subscriptions',
  'Usage Billing',
  'Enterprise',
  'Services',
];

function exportTransactionsCsv(rows: Transaction[], sourceMode: string): void {
  const header = 'id,customer,category,status,occurredAt,amountCents,amountUsd';
  const lines = rows.map((tx) => {
    const safeCustomer = `"${tx.customerName.replace(/"/g, '""')}"`;
    const amountUsd = (tx.amountCents / 100).toFixed(2);
    return [
      tx.id,
      safeCustomer,
      tx.category,
      tx.status,
      tx.occurredAt,
      tx.amountCents,
      amountUsd,
    ].join(',');
  });
  const csv = [header, ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `metricflow-${sourceMode}-transactions.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function TransactionsPage() {
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState('');
  const [dateRange, setDateRange] = useState<DateRange>('ALL');
  const [status, setStatus] = useState<TransactionStatus | 'ALL'>('ALL');
  const [category, setCategory] = useState<TransactionCategory | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);

  useEffect(() => {
    return subscribeLedger(() => {
      setRevision((prev) => prev + 1);
      setPage(1);
    });
  }, []);

  const {
    mode: dataSource,
    transactions: allTransactions,
    hasLiveLedger,
  } = useMemo(() => {
    void revision;
    return getActiveTransactions();
  }, [revision]);

  const filtered = useMemo(
    () =>
      filterTransactions(allTransactions, {
        dateRange,
        search,
        status,
        category,
      }),
    [allTransactions, dateRange, search, status, category],
  );

  const sorted = useMemo(
    () => [...filtered].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)),
    [filtered],
  );

  const pagination = useMemo(
    () => paginateTransactions(sorted, page, pageSize),
    [sorted, page, pageSize],
  );

  const paged = pagination as unknown as Record<string, unknown>;
  const pageItems = (
    paged.items ??
    paged.rows ??
    sorted.slice((page - 1) * pageSize, page * pageSize)
  ) as Transaction[];

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const totalVolumeCents = useMemo(
    () =>
      filtered
        .filter((tx) => tx.status === 'completed')
        .reduce((sum, tx) => sum + tx.amountCents, 0),
    [filtered],
  );

  const handleResetFilters = () => {
    setSearch('');
    setDateRange('ALL');
    setStatus('ALL');
    setCategory('ALL');
    setPage(1);
  };

  const handleResetDemo = () => {
    resetToDemoLedger();
    setPage(1);
    setRevision((prev) => prev + 1);
  };

  const handleSwitchToLive = () => {
    const res = setLedgerMode('live');
    if (res.ok) {
      setPage(1);
      setRevision((prev) => prev + 1);
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      <header className="flex flex-col gap-4 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
              Transactions
            </h1>
            <span
              className={`rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
                dataSource === 'live'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              {dataSource === 'live' ? 'Live Data' : 'Demo Data'} ·{' '}
              {filtered.length} matching
            </span>
          </div>
          <p className="text-sm text-slate-400">
            Completed volume in view:{' '}
            <span className="font-medium tabular-nums text-slate-200">
              {formatCurrencyFromCents(totalVolumeCents)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLiveModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import / Add Data
          </button>

          {dataSource === 'live' ? (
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
            onClick={() => exportTransactionsCsv(filtered, dataSource)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-700 hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </header>

      <section className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate-800/90 bg-slate-900/60 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by ID or customer..."
            className="w-full min-w-0 rounded-lg border border-slate-800 bg-slate-950 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Date range"
            className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1"
          >
            {DATE_RANGES.map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => {
                  setDateRange(range);
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  dateRange === range
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-900'
                }`}
              >
                {range}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as TransactionStatus | 'ALL');
              setPage(1);
            }}
            className="max-w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'ALL' ? 'All statuses' : opt}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as TransactionCategory | 'ALL');
              setPage(1);
            }}
            className="max-w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'ALL' ? 'All categories' : opt}
              </option>
            ))}
          </select>

          {(search ||
            dateRange !== 'ALL' ||
            status !== 'ALL' ||
            category !== 'ALL') && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-lg border border-slate-800 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              Clear
            </button>
          )}
        </div>
      </section>

      <section className="min-w-0 overflow-hidden rounded-xl border border-slate-800/90 bg-slate-900/60">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">ID</th>
                <th className="px-4 py-3 whitespace-nowrap">Customer</th>
                <th className="px-4 py-3 whitespace-nowrap">Category</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 whitespace-nowrap">Date (UTC)</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {pageItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-sm text-slate-400"
                  >
                    {dataSource === 'live' && allTransactions.length === 0
                      ? 'Your live ledger is empty. Click "Import / Add Data" to load CSV rows.'
                      : 'No transactions match the active filters.'}
                  </td>
                </tr>
              ) : (
                pageItems.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => setSelectedTransaction(tx)}
                    className="cursor-pointer transition hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {tx.id}
                    </td>
                    <td className="px-4 py-3 text-slate-100 whitespace-nowrap">
                      {tx.customerName}
                    </td>
                    <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                      {tx.category}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                      {formatUtcDate(tx.occurredAt)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-100 whitespace-nowrap">
                      {formatCurrencyFromCents(tx.amountCents)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 px-4 py-3 text-xs text-slate-400">
          <span>
            Page {safePage} of {totalPages} · {sorted.length} total records
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      <LiveDataModal
        open={liveModalOpen}
        onClose={() => setLiveModalOpen(false)}
        onDataChanged={() => {
          setPage(1);
          setRevision((prev) => prev + 1);
        }}
      />

      <TransactionDrawer
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
    </div>
  );
}