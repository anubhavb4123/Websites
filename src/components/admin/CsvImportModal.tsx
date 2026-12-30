import React, { useMemo, useRef, useState } from 'react';
import { X, Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  SAMPLE_CSV_CONTENT,
  parseInventoryInput,
  triggerCsvDownload,
} from '../../lib/csv';
import type { BulkImportMode } from '../../lib/database';
import type { MedicineRecord } from '../../types/pharmacy';

interface CsvImportModalProps {
  open: boolean;
  importing: boolean;
  existingCount: number;
  onImport: (
    records: Omit<MedicineRecord, 'updatedAt'>[],
    mode: BulkImportMode,
    markUpdated: boolean
  ) => Promise<void>;
  onClose: () => void;
}

export function CsvImportModal({
  open,
  importing,
  existingCount,
  onImport,
  onClose,
}: CsvImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rawText, setRawText] = useState('');
  const [mode, setMode] = useState<BulkImportMode>('upsert');
  const [markUpdated, setMarkUpdated] = useState(true);
  const [fileName, setFileName] = useState('');

  const parsed = useMemo(() => parseInventoryInput(rawText), [rawText]);

  if (!open) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setRawText(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSubmit = async () => {
    if (parsed.validRecords.length === 0) return;
    await onImport(parsed.validRecords, mode, markUpdated);
    setRawText('');
    setFileName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="text-brand h-5 w-5" aria-hidden="true" />
            <h2 id="csv-modal-title" className="text-lg font-bold text-slate-900">
              Bulk Import Medicines (CSV / Excel Paste)
            </h2>
          </div>
          <button
            type="button"
            disabled={importing}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close import modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            <div>
              <p className="font-bold text-slate-900">Expected columns:</p>
              <p className="mt-0.5 font-mono">
                name, generic, brand, manufacturer, category, pack, mrp, quantity, expiry
              </p>
            </div>
            <button
              type="button"
              onClick={() => triggerCsvDownload('sample-pharmacy-inventory.csv', SAMPLE_CSV_CONTENT)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Sample CSV
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload CSV / TSV File
            </button>
            {fileName && <span className="text-xs font-medium text-slate-600">Loaded: {fileName}</span>}
          </div>

          <div>
            <label htmlFor="csv-paste-area" className="block text-sm font-semibold text-slate-800">
              Or paste rows directly from Excel / Google Sheets / CSV
            </label>
            <textarea
              id="csv-paste-area"
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Paste CSV or tab-separated Excel rows here...\nname,generic,brand,manufacturer,category,pack,mrp,quantity,expiry`}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          {/* Import Mode */}
          <div className="grid gap-2.5 sm:grid-cols-3">
            {(
              [
                {
                  id: 'upsert',
                  title: 'Update & Append',
                  desc: 'Update matching name + pack, add new ones.',
                },
                {
                  id: 'append',
                  title: 'Append Only',
                  desc: 'Add every row as a new entry.',
                },
                {
                  id: 'replace',
                  title: 'Replace All',
                  desc: `Clear ${existingCount} existing items first.`,
                },
              ] as const
            ).map((opt) => (
              <label
                key={opt.id}
                className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                  mode === opt.id
                    ? opt.id === 'replace'
                      ? 'border-red-400 bg-red-50'
                      : 'border-brand bg-brand-soft'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={mode === opt.id}
                    onChange={() => setMode(opt.id)}
                    className="h-3.5 w-3.5"
                  />
                  {opt.title}
                </div>
                <p className="mt-1 pl-5 text-slate-600">{opt.desc}</p>
              </label>
            ))}
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={markUpdated}
              onChange={(e) => setMarkUpdated(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-700"
            />
            Also set public &quot;Stock last updated on&quot; date to today
          </label>

          {/* Live Preview */}
          {rawText.trim() && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {parsed.validRecords.length} valid row(s)
                </span>
                {parsed.errorCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-red-700">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    {parsed.errorCount} skipped row(s) with errors
                  </span>
                )}
                <span className="text-slate-500">
                  Format detected: {parsed.delimiter === '\t' ? 'Tab-separated (Excel)' : 'Comma-separated (CSV)'}
                </span>
              </div>

              {parsed.rows.length > 0 && (
                <div className="max-h-48 overflow-auto rounded-lg border border-slate-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 border-b border-slate-200 bg-slate-100 text-[11px] font-bold text-slate-600 uppercase">
                      <tr>
                        <th className="px-2.5 py-1.5">Row</th>
                        <th className="px-2.5 py-1.5">Medicine</th>
                        <th className="px-2.5 py-1.5">Pack</th>
                        <th className="px-2.5 py-1.5 text-right">MRP</th>
                        <th className="px-2.5 py-1.5 text-right">Qty</th>
                        <th className="px-2.5 py-1.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsed.rows.slice(0, 50).map((row) => (
                        <tr key={row.rowNumber} className={row.error ? 'bg-red-50' : ''}>
                          <td className="px-2.5 py-1.5 font-mono text-slate-500">{row.rowNumber}</td>
                          {row.record ? (
                            <>
                              <td className="px-2.5 py-1.5 font-semibold text-slate-900">
                                {row.record.name}
                              </td>
                              <td className="px-2.5 py-1.5 text-slate-600">{row.record.packSize || '—'}</td>
                              <td className="px-2.5 py-1.5 text-right">{row.record.mrp}</td>
                              <td className="px-2.5 py-1.5 text-right">{row.record.quantity}</td>
                              <td className="px-2.5 py-1.5 font-semibold text-emerald-700">Ready</td>
                            </>
                          ) : (
                            <td colSpan={5} className="px-2.5 py-1.5 font-medium text-red-700">
                              {row.error}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {parsed.rows.length > 50 && (
                <p className="text-[11px] text-slate-500">
                  Previewing first 50 of {parsed.rows.length} rows. All valid rows will be imported.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={importing}
            onClick={onClose}
            className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={importing || parsed.validRecords.length === 0}
            onClick={handleSubmit}
            className="btn-brand min-h-11 rounded-xl px-5 text-sm font-semibold shadow-xs"
          >
            {importing
              ? 'Importing...'
              : `Import ${parsed.validRecords.length} Medicine${parsed.validRecords.length === 1 ? '' : 's'}`}
          </button>
        </div>
      </div>
    </div>
  );
}
