import type { StockStatus } from '../../types/pharmacy';
import { stockStatusLabel } from '../../lib/storeHelpers';

export function StockStatusBadge({ status }: { status: StockStatus }) {
  const styles =
    status === 'in_stock'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : status === 'low_stock'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-red-50 text-red-800 border-red-200';
  const dot =
    status === 'in_stock'
      ? 'bg-emerald-500'
      : status === 'low_stock'
        ? 'bg-amber-500'
        : 'bg-red-500';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${styles}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {stockStatusLabel(status)}
    </span>
  );
}

export function OpenStatusBadge({ isOpen, label }: { isOpen: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap shadow-xs ${
        isOpen
          ? 'border-emerald-200 bg-emerald-50/95 text-emerald-800'
          : 'border-slate-200 bg-white/95 text-slate-700'
      }`}
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        {isOpen && (
          <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
        )}
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${isOpen ? 'bg-emerald-500' : 'bg-slate-400'}`}
        />
      </span>
      {label}
    </span>
  );
}

export function RxBadge() {
  return (
    <span
      className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-rose-800"
      title="Valid prescription required at store counter"
    >
      Rx
    </span>
  );
}
