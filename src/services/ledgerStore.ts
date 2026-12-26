import type {
  Transaction,
  TransactionCategory,
  TransactionStatus,
} from '../types/analytics';
import * as mockModule from './mock/transactions.mock';

export type LedgerMode = 'demo' | 'live';

const STORAGE_KEY_MODE = 'metricflow.ledger.mode.v1';
const STORAGE_KEY_LIVE_TX = 'metricflow.ledger.liveTransactions.v1';

const VALID_STATUSES: TransactionStatus[] = [
  'completed',
  'pending',
  'refunded',
];

const VALID_CATEGORIES: TransactionCategory[] = [
  'Subscriptions',
  'Usage Billing',
  'Enterprise',
  'Services',
];

const listeners = new Set<() => void>();

function readMockTransactions(): Transaction[] {
  const mod = mockModule as unknown as Record<string, unknown>;
  const candidate =
    mod.transactions ??
    mod.MOCK_TRANSACTIONS ??
    mod.mockTransactions ??
    mod.default;
  return Array.isArray(candidate) ? (candidate as Transaction[]) : [];
}

function emitChange(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeLedger(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLedgerMode(): LedgerMode {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_MODE);
    return raw === 'live' ? 'live' : 'demo';
  } catch {
    return 'demo';
  }
}

export function getLiveTransactions(): Transaction[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_LIVE_TX);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as Transaction[]) : [];
  } catch {
    return [];
  }
}

export function hasStoredLiveLedger(): boolean {
  return getLiveTransactions().length > 0;
}

function saveLiveTransactions(transactions: Transaction[]): void {
  window.localStorage.setItem(STORAGE_KEY_LIVE_TX, JSON.stringify(transactions));
  window.localStorage.setItem(STORAGE_KEY_MODE, 'live');
  emitChange();
}

export function setLedgerMode(mode: LedgerMode): {
  ok: boolean;
  error?: string;
} {
  if (mode === 'live' && !hasStoredLiveLedger()) {
    return {
      ok: false,
      error: 'No saved Live Data found. Import CSV rows or add a transaction first.',
    };
  }
  try {
    window.localStorage.setItem(STORAGE_KEY_MODE, mode);
  } catch {
    // Ignore storage quota/privacy mode errors
  }
  emitChange();
  return { ok: true };
}

export function getActiveTransactions(): {
  mode: LedgerMode;
  transactions: Transaction[];
  hasLiveLedger: boolean;
} {
  const mode = getLedgerMode();
  const hasLive = hasStoredLiveLedger();
  if (mode === 'live') {
    const live = getLiveTransactions();
    return { mode: 'live', transactions: live, hasLiveLedger: hasLive };
  }
  return {
    mode: 'demo',
    transactions: readMockTransactions(),
    hasLiveLedger: hasLive,
  };
}

export function resetToDemoLedger(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_MODE, 'demo');
  } catch {
    // Ignore storage quota/privacy mode errors
  }
  emitChange();
}

export function clearLiveLedger(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY_LIVE_TX);
    window.localStorage.setItem(STORAGE_KEY_MODE, 'demo');
  } catch {
    // Ignore storage errors
  }
  emitChange();
}

export interface NewTransactionInput {
  id?: string;
  customerName: string;
  category: string;
  status: string;
  occurredAt: string;
  amountDollars: string | number;
}

function normalizeStatus(raw: string): TransactionStatus {
  const lowered = raw.trim().toLowerCase();
  if (lowered === 'paid' || lowered === 'settled' || lowered === 'completed') {
    return 'completed';
  }
  if (lowered === 'refund' || lowered === 'refunded' || lowered === 'void') {
    return 'refunded';
  }
  if (VALID_STATUSES.includes(lowered as TransactionStatus)) {
    return lowered as TransactionStatus;
  }
  return 'completed';
}

function normalizeCategory(raw: string): TransactionCategory {
  const cleaned = raw.trim();
  const match = VALID_CATEGORIES.find(
    (c) => c.toLowerCase() === cleaned.toLowerCase(),
  );
  if (match) return match;
  if (/sub|plan|saas|mrr/i.test(cleaned)) return 'Subscriptions';
  if (/usage|api|meter/i.test(cleaned)) return 'Usage Billing';
  if (/ent|contract|seat/i.test(cleaned)) return 'Enterprise';
  return 'Services';
}

function parseAmountToCents(raw: string | number): number | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return null;
    return Math.round(raw * 100);
  }
  const cleaned = raw.replace(/[$,\s]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100);
}

function normalizeIsoDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Support YYYY-MM-DD directly as UTC midnight
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const iso = `${trimmed}T00:00:00.000Z`;
    return Number.isNaN(Date.parse(iso)) ? null : iso;
  }
  const ts = Date.parse(trimmed);
  if (Number.isNaN(ts)) return null;
  return new Date(ts).toISOString();
}

export function addManualTransaction(input: NewTransactionInput): {
  ok: boolean;
  error?: string;
  transaction?: Transaction;
} {
  const customerName = input.customerName.trim();
  if (!customerName) {
    return { ok: false, error: 'Customer name is required.' };
  }

  const amountCents = parseAmountToCents(input.amountDollars);
  if (amountCents === null) {
    return { ok: false, error: 'Enter a valid non-negative amount.' };
  }

  const occurredAt = normalizeIsoDate(input.occurredAt);
  if (!occurredAt) {
    return { ok: false, error: 'Enter a valid date (e.g. 2026-12-20).' };
  }

  const existing = getLiveTransactions();
  const nextId =
    input.id?.trim() ||
    `TX-${Math.floor(1000 + Math.random() * 9000)}-${existing.length + 1}`;

  const tx: Transaction = {
    id: nextId,
    customerName,
    category: normalizeCategory(input.category),
    status: normalizeStatus(input.status),
    occurredAt,
    amountCents,
  };

  saveLiveTransactions([tx, ...existing]);
  return { ok: true, transaction: tx };
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
      if (ch === '\r') i += 1;
      currentRow.push(currentCell);
      if (currentRow.some((cell) => cell.trim().length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    if (currentRow.some((cell) => cell.trim().length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

export interface CsvImportResult {
  ok: boolean;
  importedCount: number;
  skippedCount: number;
  errors: string[];
}

export function importTransactionsFromCsv(
  csvText: string,
  mode: 'replace' | 'append' = 'replace',
): CsvImportResult {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) {
    return {
      ok: false,
      importedCount: 0,
      skippedCount: 0,
      errors: ['CSV appears to be empty.'],
    };
  }

  const firstRowLower = rows[0].map((c) => c.trim().toLowerCase());
  const hasHeader =
    firstRowLower.includes('amount') ||
    firstRowLower.includes('customer') ||
    firstRowLower.includes('date');

  const headers = hasHeader
    ? firstRowLower
    : ['id', 'customer', 'category', 'status', 'date', 'amount'];

  const dataRows = hasHeader ? rows.slice(1) : rows;

  const colIndex = (names: string[], fallback: number): number => {
    for (const name of names) {
      const idx = headers.indexOf(name);
      if (idx !== -1) return idx;
    }
    return fallback;
  };

  const idIdx = colIndex(['id', 'transaction_id', 'invoice'], 0);
  const customerIdx = colIndex(
    ['customer', 'customer_name', 'account', 'client'],
    1,
  );
  const categoryIdx = colIndex(['category', 'segment', 'type'], 2);
  const statusIdx = colIndex(['status', 'state'], 3);
  const dateIdx = colIndex(
    ['date', 'occurred_at', 'occurredat', 'created_at'],
    4,
  );
  const amountIdx = colIndex(
    ['amount', 'amount_dollars', 'total', 'revenue'],
    5,
  );

  const imported: Transaction[] = [];
  const errors: string[] = [];

  dataRows.forEach((row, idx) => {
    const rowNum = hasHeader ? idx + 2 : idx + 1;
    const customerName = (row[customerIdx] ?? '').trim();
    const amountCents = parseAmountToCents(row[amountIdx] ?? '');
    const occurredAt = normalizeIsoDate(row[dateIdx] ?? '');

    if (!customerName) {
      errors.push(`Row ${rowNum}: missing customer name.`);
      return;
    }
    if (amountCents === null) {
      errors.push(`Row ${rowNum}: invalid amount "${row[amountIdx] ?? ''}".`);
      return;
    }
    if (!occurredAt) {
      errors.push(`Row ${rowNum}: invalid date "${row[dateIdx] ?? ''}".`);
      return;
    }

    const rawId = (row[idIdx] ?? '').trim();
    imported.push({
      id: rawId || `TX-CSV-${rowNum}`,
      customerName,
      category: normalizeCategory(row[categoryIdx] ?? 'Services'),
      status: normalizeStatus(row[statusIdx] ?? 'completed'),
      occurredAt,
      amountCents,
    });
  });

  if (imported.length === 0) {
    return {
      ok: false,
      importedCount: 0,
      skippedCount: errors.length,
      errors:
        errors.length > 0
          ? errors.slice(0, 5)
          : ['No valid transaction rows found.'],
    };
  }

  const nextTransactions =
    mode === 'append' ? [...imported, ...getLiveTransactions()] : imported;

  saveLiveTransactions(nextTransactions);

  return {
    ok: true,
    importedCount: imported.length,
    skippedCount: errors.length,
    errors: errors.slice(0, 5),
  };
}

export function getSampleCsvTemplate(): string {
  return [
    'id,customer,category,status,date,amount',
    'TX-2001,Northstar Labs,Subscriptions,completed,2026-12-10,2400.00',
    'TX-2002,Kestrel Freight,Enterprise,completed,2026-12-15,6800.00',
    'TX-2003,Harbor Studio,Usage Billing,pending,2026-12-21,950.00',
    'TX-2004,Cedar Health,Services,refunded,2026-12-23,450.00',
  ].join('\n');
}