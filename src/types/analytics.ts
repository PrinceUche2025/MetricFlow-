export type DateRange = '7D' | '30D' | 'YTD' | 'ALL';

export type TransactionStatus = 'completed' | 'pending' | 'refunded';

export type TransactionCategory =
  | 'Enterprise'
  | 'Growth'
  | 'Starter'
  | 'Services'
  | (string & {});

export interface Transaction {
  paymentMethod?: string;
  isReturningCustomer?: boolean;
  id: string;
  customerId?: string;
  customerName: string;
  customerEmail?: string;
  category: TransactionCategory;
  amountCents: number;
  status: TransactionStatus;
  occurredAt: string;
}

export interface DashboardQuery {
  dateRange?: DateRange;
  category?: TransactionCategory | 'ALL';
  status?: TransactionStatus | 'ALL';
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface KpiSummary {
  revenueCents: number;
  salesCount: number;
  averageOrderCents: number;
  uniqueCustomers: number;
  refundedCents: number;
}

export interface RevenuePoint {
  date: string;
  revenueCents: number;
}

export interface CategoryBreakdownItem {
  category: TransactionCategory;
  revenueCents: number;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface DashboardSnapshot {
  kpis: KpiSummary;
  revenueSeries: RevenuePoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  pagination: PaginatedResult<Transaction>;
}
