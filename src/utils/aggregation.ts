import type {
  CategoryBreakdownItem,
  DashboardQuery,
  DashboardSnapshot,
  KpiSummary,
  PaginatedResult,
  RevenuePoint,
  Transaction,
} from '../types/analytics';

export function filterTransactions(
  transactions: readonly Transaction[],
  query: DashboardQuery = {},
  referenceDateIso = '2026-12-21',
): Transaction[] {
  const refTime = Date.parse(`${referenceDateIso}T23:59:59.999Z`);
  const refYear = new Date(refTime).getUTCFullYear();

  return transactions.filter((tx) => {
    if (query.category && query.category !== 'ALL' && tx.category !== query.category) {
      return false;
    }
    if (query.status && query.status !== 'ALL' && tx.status !== query.status) {
      return false;
    }
    if (query.search?.trim()) {
      const needle = query.search.trim().toLowerCase();
      const haystack = `${tx.id} ${tx.customerName} ${tx.category}`.toLowerCase();
      if (!haystack.includes(needle)) {
        return false;
      }
    }

    const txTime = Date.parse(tx.occurredAt);
    if (Number.isNaN(txTime)) {
      return false;
    }

    if (query.dateRange === 'YTD') {
      const txYear = new Date(txTime).getUTCFullYear();
      if (txYear !== refYear || txTime > refTime) {
        return false;
      }
    } else if (query.dateRange === '30D') {
      const cutoff = refTime - 30 * 24 * 60 * 60 * 1000;
      if (txTime < cutoff || txTime > refTime) {
        return false;
      }
    } else if (query.dateRange === '7D') {
      const cutoff = refTime - 7 * 24 * 60 * 60 * 1000;
      if (txTime < cutoff || txTime > refTime) {
        return false;
      }
    }

    return true;
  });
}

export function computeKpis(transactions: readonly Transaction[]): KpiSummary {
  const completed = transactions.filter((tx) => tx.status === 'completed');
  const refunded = transactions.filter((tx) => tx.status === 'refunded');

  const revenueCents = completed.reduce((sum, tx) => sum + tx.amountCents, 0);
  const refundedCents = refunded.reduce((sum, tx) => sum + tx.amountCents, 0);
  const salesCount = completed.length;
  const averageOrderCents = salesCount > 0 ? Math.round(revenueCents / salesCount) : 0;
  const uniqueCustomers = new Set(transactions.map((tx) => tx.customerName)).size;

  return {
    revenueCents,
    salesCount,
    averageOrderCents,
    uniqueCustomers,
    refundedCents,
  };
}

export function buildRevenueSeries(transactions: readonly Transaction[]): RevenuePoint[] {
  const buckets = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.status !== 'completed') {
      continue;
    }
    const bucketKey = tx.occurredAt.slice(0, 10);
    buckets.set(bucketKey, (buckets.get(bucketKey) ?? 0) + tx.amountCents);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, revenueCents]) => ({ date, revenueCents }));
}

export function buildCategoryBreakdown(
  transactions: readonly Transaction[],
): CategoryBreakdownItem[] {
  const totals = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.status !== 'completed') {
      continue;
    }
    totals.set(tx.category, (totals.get(tx.category) ?? 0) + tx.amountCents);
  }

  return [...totals.entries()]
    .sort(([, a], [, b]) => b - a)
    .map(([category, revenueCents]) => ({
      category,
      revenueCents,
    }));
}

export function paginateTransactions(
  transactions: readonly Transaction[],
  page = 1,
  pageSize = 10,
): PaginatedResult<Transaction> {
  const safePageSize = Math.max(1, pageSize);
  const totalItems = transactions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const clampedPage = Math.min(Math.max(1, page), totalPages);
  const start = (clampedPage - 1) * safePageSize;

  return {
    items: transactions.slice(start, start + safePageSize),
    page: clampedPage,
    pageSize: safePageSize,
    totalItems,
    totalPages,
  };
}

export function buildDashboardSnapshot(
  transactions: readonly Transaction[],
  query: DashboardQuery = {},
  referenceDateIso = '2026-12-21',
): DashboardSnapshot {
  const filtered = filterTransactions(transactions, query, referenceDateIso);
  const kpis = computeKpis(filtered);
  const revenueSeries = buildRevenueSeries(filtered);
  const categoryBreakdown = buildCategoryBreakdown(filtered);
  const pagination = paginateTransactions(
    filtered,
    query.page ?? 1,
    query.pageSize ?? 10,
  );

  return {
    kpis,
    revenueSeries,
    categoryBreakdown,
    pagination,
  };
}
