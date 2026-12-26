import { describe, expect, it } from 'vitest';
import { MOCK_TRANSACTIONS } from '../services/mock/transactions.mock';
import {
  buildCategoryBreakdown,
  buildDashboardSnapshot,
  buildRevenueSeries,
  computeKpis,
  paginateTransactions,
} from './aggregation';

describe('MetricFlow aggregation consistency', () => {
  it('keeps KPI revenue, series revenue, and category revenue equal for YTD', () => {
    const snapshot = buildDashboardSnapshot(
      MOCK_TRANSACTIONS,
      { dateRange: 'YTD' },
      '2026-12-21',
    );

    const seriesSum = snapshot.revenueSeries.reduce(
      (sum, point) => sum + point.revenueCents,
      0,
    );
    const categorySum = snapshot.categoryBreakdown.reduce(
      (sum, point) => sum + point.revenueCents,
      0,
    );

    expect(snapshot.kpis.revenueCents).toBe(seriesSum);
    expect(snapshot.kpis.revenueCents).toBe(categorySum);
  });

  it('computes averageOrderCents as rounded completed revenue divided by salesCount', () => {
    const kpis = computeKpis(MOCK_TRANSACTIONS);
    expect(kpis.salesCount).toBeGreaterThan(0);
    expect(kpis.averageOrderCents).toBe(
      Math.round(kpis.revenueCents / kpis.salesCount),
    );
  });

  it('clamps pagination page numbers safely', () => {
    const series = buildRevenueSeries(MOCK_TRANSACTIONS);
    const categories = buildCategoryBreakdown(MOCK_TRANSACTIONS);
    expect(series.length).toBeGreaterThan(0);
    expect(categories.length).toBeGreaterThan(0);

    const pageResult = paginateTransactions(MOCK_TRANSACTIONS, 99, 5);
    expect(pageResult.page).toBe(pageResult.totalPages);
    expect(pageResult.items.length).toBeGreaterThan(0);
  });
});