import type {
  DateRange,
  Transaction,
  TransactionCategory,
  TransactionStatus,
} from '../types/analytics';
import {
  buildCategoryBreakdown,
  buildRevenueSeries,
  computeKpis,
  filterTransactions,
  paginateTransactions,
} from '../utils/aggregation';
import { getActiveTransactions, type LedgerMode } from './ledgerStore';

export type TrendDirection = 'up' | 'down' | 'flat' | 'new';

export interface MetricDelta {
  value: number | null;
  direction: TrendDirection;
}

export interface KpiDeltas {
  revenueCents: MetricDelta;
  averageOrderCents: MetricDelta;
  salesCount: MetricDelta;
  uniqueCustomers: MetricDelta;
}

export interface StatusSummaryItem {
  status: TransactionStatus;
  count: number;
  revenueCents: number;
  sharePercent: number;
}

export interface CategoryShareItem {
  category: TransactionCategory | string;
  revenueCents: number;
  sharePercent: number;
}

export interface DashboardSnapshotQuery {
  dateRange: DateRange;
  search?: string;
  status?: TransactionStatus | 'ALL';
  category?: TransactionCategory | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface DashboardSnapshot {
  dataSource: LedgerMode;
  totalLedgerTransactions: number;
  dateRange: DateRange;
  comparisonLabel: string;
  kpis: ReturnType<typeof computeKpis>;
  previousKpis: ReturnType<typeof computeKpis> | null;
  deltas: KpiDeltas;
  revenueSeries: ReturnType<typeof buildRevenueSeries>;
  statusBreakdown: StatusSummaryItem[];
  categoryBreakdown: CategoryShareItem[];
  recentTransactions: Transaction[];
  pagination: ReturnType<typeof paginateTransactions>;
}

const DAY_MS = 86_400_000;

function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function getComparisonWindows(
  dateRange: DateRange,
  referenceDate: Date = new Date(),
): {
  currentStart: Date | null;
  previousStart: Date | null;
  previousEnd: Date | null;
  label: string;
} {
  const end = startOfUtcDay(referenceDate);

  if (dateRange === '7D') {
    const currentStart = new Date(end.getTime() - 6 * DAY_MS);
    const previousEnd = new Date(currentStart.getTime() - 1);
    const previousStart = new Date(
      startOfUtcDay(previousEnd).getTime() - 6 * DAY_MS,
    );
    return { currentStart, previousStart, previousEnd, label: 'vs. prior 7D' };
  }

  if (dateRange === '30D') {
    const currentStart = new Date(end.getTime() - 29 * DAY_MS);
    const previousEnd = new Date(currentStart.getTime() - 1);
    const previousStart = new Date(
      startOfUtcDay(previousEnd).getTime() - 29 * DAY_MS,
    );
    return {
      currentStart,
      previousStart,
      previousEnd,
      label: 'vs. prior 30D',
    };
  }

  if (dateRange === 'YTD') {
    const currentStart = new Date(Date.UTC(end.getUTCFullYear(), 0, 1));
    const spanDays =
      Math.max(1, Math.round((end.getTime() - currentStart.getTime()) / DAY_MS)) +
      1;
    const previousEnd = new Date(currentStart.getTime() - 1);
    const previousStart = new Date(
      startOfUtcDay(previousEnd).getTime() - (spanDays - 1) * DAY_MS,
    );
    return {
      currentStart,
      previousStart,
      previousEnd,
      label: 'vs. prior YTD window',
    };
  }

  return {
    currentStart: null,
    previousStart: null,
    previousEnd: null,
    label: 'All-time baseline',
  };
}

function readUniqueCustomerCount(
  kpis: ReturnType<typeof computeKpis> | null,
): number | null {
  if (!kpis) return null;
  const record = kpis as unknown as Record<string, unknown>;
  if (typeof record.uniqueCustomers === 'number') return record.uniqueCustomers;
  if (typeof record.uniqueAccounts === 'number') return record.uniqueAccounts;
  return 0;
}

function computeDelta(current: number, previous: number | null): MetricDelta {
  if (previous === null) {
    return { value: null, direction: 'flat' };
  }
  if (previous === 0) {
    return current === 0
      ? { value: 0, direction: 'flat' }
      : { value: null, direction: 'new' };
  }
  const rawPct = ((current - previous) / Math.abs(previous)) * 100;
  const rounded = Math.round(rawPct * 10) / 10;
  if (rounded > 0) return { value: rounded, direction: 'up' };
  if (rounded < 0) return { value: rounded, direction: 'down' };
  return { value: 0, direction: 'flat' };
}

function filterByUtcWindow(
  items: Transaction[],
  start: Date,
  endInclusive: Date,
): Transaction[] {
  const startMs = start.getTime();
  const endMs = endInclusive.getTime();
  return items.filter((tx) => {
    const ts = Date.parse(tx.occurredAt);
    return !Number.isNaN(ts) && ts >= startMs && ts <= endMs;
  });
}

function buildStatusBreakdown(items: Transaction[]): StatusSummaryItem[] {
  const statuses: TransactionStatus[] = ['completed', 'pending', 'refunded'];
  const totalCount = items.length;

  return statuses.map((status) => {
    const matching = items.filter((tx) => tx.status === status);
    const revenueCents = matching.reduce((sum, tx) => sum + tx.amountCents, 0);
    const sharePercent =
      totalCount === 0
        ? 0
        : Math.round((matching.length / totalCount) * 1000) / 10;
    return {
      status,
      count: matching.length,
      revenueCents,
      sharePercent,
    };
  });
}

export function getDashboardSnapshot(
  query: DashboardSnapshotQuery,
): DashboardSnapshot {
  const {
    dateRange,
    search = '',
    status = 'ALL',
    category = 'ALL',
    page = 1,
    pageSize = 5,
  } = query;

  const { mode: dataSource, transactions: allTransactions } =
    getActiveTransactions();

  const filtered = filterTransactions(allTransactions, {
    dateRange,
    search,
    status,
    category,
  });

  const kpis = computeKpis(filtered);
  const revenueSeries = buildRevenueSeries(filtered);
  const rawCategories = buildCategoryBreakdown(filtered) as Array<{
    category: string;
    revenueCents: number;
  }>;

  const categoryTotalCents = rawCategories.reduce(
    (sum, item) => sum + item.revenueCents,
    0,
  );

  const categoryBreakdown: CategoryShareItem[] = rawCategories.map((item) => ({
    category: item.category,
    revenueCents: item.revenueCents,
    sharePercent:
      categoryTotalCents === 0
        ? 0
        : Math.round((item.revenueCents / categoryTotalCents) * 1000) / 10,
  }));

  const windows = getComparisonWindows(dateRange);
  let previousKpis: ReturnType<typeof computeKpis> | null = null;

  if (windows.previousStart && windows.previousEnd) {
    const priorBase = filterByUtcWindow(
      allTransactions,
      windows.previousStart,
      windows.previousEnd,
    );
    const priorFiltered = filterTransactions(priorBase, {
      dateRange: 'ALL',
      search,
      status,
      category,
    });
    previousKpis = computeKpis(priorFiltered);
  }

  const deltas: KpiDeltas = {
    revenueCents: computeDelta(
      kpis.revenueCents,
      previousKpis ? previousKpis.revenueCents : null,
    ),
    averageOrderCents: computeDelta(
      kpis.averageOrderCents,
      previousKpis ? previousKpis.averageOrderCents : null,
    ),
    salesCount: computeDelta(
      kpis.salesCount,
      previousKpis ? previousKpis.salesCount : null,
    ),
    uniqueCustomers: computeDelta(
      readUniqueCustomerCount(kpis) ?? 0,
      readUniqueCustomerCount(previousKpis),
    ),
  };

  const recentTransactions = [...filtered]
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
    .slice(0, 5);

  const pagination = paginateTransactions(filtered, page, pageSize);

  return {
    dataSource,
    totalLedgerTransactions: allTransactions.length,
    dateRange,
    comparisonLabel: windows.label,
    kpis,
    previousKpis,
    deltas,
    revenueSeries,
    statusBreakdown: buildStatusBreakdown(filtered),
    categoryBreakdown,
    recentTransactions,
    pagination,
  };
}