import type { DashboardSnapshot } from '../services/analyticsService';
import { formatCurrencyFromCents, formatUtcDate } from './format';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportSnapshotCsv(snapshot: DashboardSnapshot): void {
  const lines: string[] = [];

  lines.push('MetricFlow Overview Report');
  lines.push(`Range,${escapeCsvCell(snapshot.dateRange)}`);
  lines.push(`Comparison,${escapeCsvCell(snapshot.comparisonLabel)}`);
  lines.push('');

  lines.push('KPI,Value');
  lines.push(`Net Revenue,${escapeCsvCell(formatCurrencyFromCents(snapshot.kpis.revenueCents))}`);
  lines.push(
    `Average Order Value,${escapeCsvCell(formatCurrencyFromCents(snapshot.kpis.averageOrderCents))}`,
  );
  lines.push(`Completed Sales,${escapeCsvCell(snapshot.kpis.salesCount)}`);
  lines.push(`Unique Accounts,${escapeCsvCell(snapshot.kpis.uniqueCustomers)}`);
  lines.push('');

  lines.push('Category,Revenue,Share (%)');
  for (const item of snapshot.categoryBreakdown) {
    lines.push(
      [
        escapeCsvCell(item.category),
        escapeCsvCell(formatCurrencyFromCents(item.revenueCents)),
        escapeCsvCell(item.sharePercent),
      ].join(','),
    );
  }
  lines.push('');

  lines.push('ID,Customer,Category,Status,Date (UTC),Amount');
  for (const tx of snapshot.recentTransactions) {
    lines.push(
      [
        escapeCsvCell(tx.id),
        escapeCsvCell(tx.customerName),
        escapeCsvCell(tx.category),
        escapeCsvCell(tx.status),
        escapeCsvCell(formatUtcDate(tx.occurredAt)),
        escapeCsvCell(formatCurrencyFromCents(tx.amountCents)),
      ].join(','),
    );
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `metricflow-overview-${snapshot.dateRange.toLowerCase()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}