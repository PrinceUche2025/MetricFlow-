import { useState, type ChangeEvent, type FormEvent } from 'react';
import { FileSpreadsheet, PlusCircle, Upload, X } from 'lucide-react';
import {
  addManualTransaction,
  getSampleCsvTemplate,
  importTransactionsFromCsv,
} from '../services/ledgerStore';

interface LiveDataModalProps {
  open: boolean;
  onClose: () => void;
  onDataChanged: () => void;
}

function todayUtcIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function LiveDataModal({
  open,
  onClose,
  onDataChanged,
}: LiveDataModalProps) {
  const [tab, setTab] = useState<'manual' | 'csv'>('csv');

  // Manual form state
  const [customerName, setCustomerName] = useState('');
  const [category, setCategory] = useState('Subscriptions');
  const [status, setStatus] = useState('completed');
  const [occurredAt, setOccurredAt] = useState(todayUtcIsoDate);
  const [amountDollars, setAmountDollars] = useState('');

  // CSV state
  const [csvText, setCsvText] = useState(() => getSampleCsvTemplate());
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');

  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    message: string;
    details?: string[];
  } | null>(null);

  if (!open) return null;

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setFeedback(null);
  };

  const handleManualSubmit = (event: FormEvent) => {
    event.preventDefault();
    const result = addManualTransaction({
      customerName,
      category,
      status,
      occurredAt,
      amountDollars,
    });

    if (!result.ok) {
      setFeedback({ type: 'error', message: result.error ?? 'Invalid input.' });
      return;
    }

    setCustomerName('');
    setAmountDollars('');
    setFeedback({
      type: 'success',
      message: `Added ${result.transaction?.id ?? 'transaction'} to Live Data.`,
    });
    onDataChanged();
  };

  const handleCsvImport = (event: FormEvent) => {
    event.preventDefault();
    const result = importTransactionsFromCsv(csvText, importMode);

    if (!result.ok) {
      setFeedback({
        type: 'error',
        message: 'Could not import CSV.',
        details: result.errors,
      });
      return;
    }

    setFeedback({
      type: 'success',
      message: `Imported ${result.importedCount} transaction(s) into Live Data.`,
      details: result.errors,
    });
    onDataChanged();
  };

  const downloadTemplate = () => {
    const blob = new Blob([getSampleCsvTemplate()], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'metricflow-template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Import or add business data"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-50">
              Live Data Mode
            </h2>
            <p className="text-xs text-slate-400">
              Bring your own business transactions. Stored locally in your
              browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex gap-2 rounded-lg border border-slate-800 bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => {
              setTab('csv');
              setFeedback(null);
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition ${
              tab === 'csv'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-900'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('manual');
              setFeedback(null);
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition ${
              tab === 'manual'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-900'
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Add Transaction
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-lg border px-3.5 py-2.5 text-xs ${
              feedback.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
            }`}
          >
            <p className="font-medium">{feedback.message}</p>
            {feedback.details && feedback.details.length > 0 && (
              <ul className="mt-1 list-disc pl-4 text-slate-300">
                {feedback.details.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === 'csv' ? (
          <form onSubmit={handleCsvImport} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Choose CSV File
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={downloadTemplate}
                className="text-xs font-medium text-emerald-300 hover:text-emerald-200"
              >
                Download sample template
              </button>
            </div>

            <textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={7}
              spellCheck={false}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              placeholder="id,customer,category,status,date,amount"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="importMode"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                  />
                  Replace live ledger
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="importMode"
                    checked={importMode === 'append'}
                    onChange={() => setImportMode('append')}
                  />
                  Append to live ledger
                </label>
              </div>

              <button
                type="submit"
                className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                Apply CSV to Dashboard
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-slate-300">
                <span>Customer / Account</span>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Acme Logistics"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </label>

              <label className="space-y-1 text-xs text-slate-300">
                <span>Amount (USD)</span>
                <input
                  type="text"
                  required
                  value={amountDollars}
                  onChange={(e) => setAmountDollars(e.target.value)}
                  placeholder="1450.00"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </label>

              <label className="space-y-1 text-xs text-slate-300">
                <span>Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="Subscriptions">Subscriptions</option>
                  <option value="Usage Billing">Usage Billing</option>
                  <option value="Enterprise">Enterprise</option>
                  <option value="Services">Services</option>
                </select>
              </label>

              <label className="space-y-1 text-xs text-slate-300">
                <span>Status</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="completed">completed</option>
                  <option value="pending">pending</option>
                  <option value="refunded">refunded</option>
                </select>
              </label>

              <label className="space-y-1 text-xs text-slate-300 sm:col-span-2">
                <span>Date (UTC)</span>
                <input
                  type="date"
                  required
                  value={occurredAt}
                  onChange={(e) => setOccurredAt(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-800 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Done
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                Save Transaction
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}