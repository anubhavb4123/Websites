import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Upload,
  Download,
  CalendarClock,
  Search,
  Minus,
  Pencil,
  Trash2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { RxBadge, StockStatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { MedicineFormModal } from '../../components/admin/MedicineFormModal';
import { CsvImportModal } from '../../components/admin/CsvImportModal';
import {
  addMedicine,
  bulkImportMedicines,
  deleteMedicine,
  markStockUpdatedToday,
  saveLowStockThreshold,
  updateMedicine,
  updateMedicineQuantity,
  type BulkImportMode,
} from '../../lib/database';
import {
  computeStockStatus,
  formatDate,
  formatINR,
  getExpiryInfo,
  todayISODate,
} from '../../lib/storeHelpers';
import { inventoryToCsv, triggerCsvDownload } from '../../lib/csv';
import type { MedicineItem, MedicineRecord } from '../../types/pharmacy';

type StatusFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock' | 'expiring' | 'rx';
type SortOption = 'name_asc' | 'name_desc' | 'qty_asc' | 'qty_desc' | 'mrp_asc' | 'expiry_asc' | 'updated_desc';

const PAGE_SIZE = 25;

export function AdminInventoryPage() {
  const { store, inventory } = useStore();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [category, setCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    searchParams.get('filter') === 'expiring' ? 'expiring' : 'all'
  );
  const [sortBy, setSortBy] = useState<SortOption>('name_asc');
  const [page, setPage] = useState(1);

  const [thresholdInput, setThresholdInput] = useState<string>(String(store.meta.lowStockThreshold));
  const [savingThreshold, setSavingThreshold] = useState(false);
  const [markingUpdated, setMarkingUpdated] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MedicineItem | null>(null);
  const [savingMed, setSavingMed] = useState(false);

  const [importOpen, setImportOpen] = useState(false);
  const [importing, setImporting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<MedicineItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [busyQtyId, setBusyQtyId] = useState<string | null>(null);

  useEffect(() => {
    setThresholdInput(String(store.meta.lowStockThreshold));
  }, [store.meta.lowStockThreshold]);

  useEffect(() => {
    setPage(1);
  }, [deferredQuery, category, statusFilter, sortBy]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of inventory) {
      if (item.category) set.add(item.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [inventory]);

  const enrichedItems = useMemo(() => {
    const threshold = store.meta.lowStockThreshold;
    return inventory.map((item) => ({
      ...item,
      computedStatus: computeStockStatus(item, threshold),
      expiryInfo: getExpiryInfo(item.expiryDate),
    }));
  }, [inventory, store.meta.lowStockThreshold]);

  const filteredSorted = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase();
    const list = enrichedItems.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (statusFilter === 'in_stock' && item.computedStatus !== 'in_stock') return false;
      if (statusFilter === 'low_stock' && item.computedStatus !== 'low_stock') return false;
      if (statusFilter === 'out_of_stock' && item.computedStatus !== 'out_of_stock') return false;
      if (
        statusFilter === 'expiring' &&
        item.expiryInfo.state !== 'expiring_soon' &&
        item.expiryInfo.state !== 'expired'
      ) {
        return false;
      }
      if (statusFilter === 'rx' && !item.prescriptionRequired) return false;

      if (needle) {
        const hay = `${item.name} ${item.genericName} ${item.brand} ${item.manufacturer} ${item.batchNumber}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'name_desc':
          return b.name.localeCompare(a.name);
        case 'qty_asc':
          return a.quantity - b.quantity;
        case 'qty_desc':
          return b.quantity - a.quantity;
        case 'mrp_asc':
          return a.mrp - b.mrp;
        case 'expiry_asc': {
          const ae = a.expiryDate || '9999-99-99';
          const be = b.expiryDate || '9999-99-99';
          return ae.localeCompare(be);
        }
        case 'updated_desc':
          return (b.updatedAt || 0) - (a.updatedAt || 0);
      }
    });

    return list;
  }, [enrichedItems, deferredQuery, category, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredSorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredSorted.slice(start, start + PAGE_SIZE);
  }, [filteredSorted, safePage]);

  const handleSaveMedicine = async (
    record: Omit<MedicineRecord, 'updatedAt'>,
    editingId?: string
  ) => {
    setSavingMed(true);
    try {
      if (editingId) {
        await updateMedicine(editingId, record);
        showToast(`Updated "${record.name}".`);
      } else {
        await addMedicine(record);
        showToast(`Added "${record.name}".`);
      }
      setFormOpen(false);
      setEditingItem(null);
    } finally {
      setSavingMed(false);
    }
  };

  const handleQuantityStep = async (item: MedicineItem, delta: number) => {
    const nextQty = Math.max(0, item.quantity + delta);
    if (nextQty === item.quantity) return;
    setBusyQtyId(item.id);
    try {
      await updateMedicineQuantity(item.id, nextQty);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update quantity.', 'error');
    } finally {
      setBusyQtyId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMedicine(deleteTarget.id);
      showToast(`Deleted "${deleteTarget.name}".`, 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete medicine.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveThreshold = async () => {
    const parsed = Math.max(0, Math.round(Number(thresholdInput) || 0));
    setSavingThreshold(true);
    try {
      await saveLowStockThreshold(parsed);
      showToast(`Low-stock threshold updated to ≤ ${parsed}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save threshold.', 'error');
    } finally {
      setSavingThreshold(false);
    }
  };

  const handleMarkToday = async () => {
    setMarkingUpdated(true);
    try {
      await markStockUpdatedToday();
      showToast('Public "Stock last updated" date updated to today.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to mark updated.', 'error');
    } finally {
      setMarkingUpdated(false);
    }
  };

  const handleBulkImport = async (
    records: Omit<MedicineRecord, 'updatedAt'>[],
    mode: BulkImportMode,
    markUpdated: boolean
  ) => {
    setImporting(true);
    try {
      const result = await bulkImportMedicines(records, mode, inventory, markUpdated);
      showToast(
        `Import complete: ${result.added} added, ${result.updated} updated.`
      );
      setImportOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bulk import failed.', 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleExportCsv = () => {
    if (inventory.length === 0) {
      showToast('No medicines to export.', 'info');
      return;
    }
    const sorted = [...inventory].sort((a, b) => a.name.localeCompare(b.name));
    triggerCsvDownload(`pharmacy-inventory-${todayISODate()}.csv`, inventoryToCsv(sorted));
    showToast(`Exported ${sorted.length} medicines to CSV.`);
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Inventory Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Last public update:{' '}
            <strong className="text-slate-900">
              {store.meta.stockLastUpdated ? formatDate(store.meta.stockLastUpdated) : 'Not set yet'}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleMarkToday}
            disabled={markingUpdated}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 text-xs font-semibold text-teal-900 transition hover:bg-teal-100 sm:text-sm"
          >
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
            {markingUpdated ? 'Updating...' : 'Mark Updated Today'}
          </button>

          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 sm:text-sm"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Import CSV
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 sm:text-sm"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setFormOpen(true);
            }}
            className="btn-brand inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold shadow-xs sm:text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Medicine
          </button>
        </div>
      </div>

      {/* Filters & Threshold Bar */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <label htmlFor="admin-inv-search" className="sr-only">
              Search medicines
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="admin-inv-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, generic, brand, batch..."
              className="min-h-10 w-full rounded-xl border border-slate-300 py-2 pr-8 pl-9 text-sm focus:border-teal-600 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <label htmlFor="admin-inv-category" className="sr-only">
              Category
            </label>
            <select
              id="admin-inv-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="admin-inv-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="admin-inv-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="all">All Status</option>
              <option value="in_stock">In Stock</option>
              <option value="low_stock">Low Stock</option>
              <option value="out_of_stock">Out of Stock</option>
              <option value="expiring">Expiring (≤ 90d)</option>
              <option value="rx">Rx Only</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="admin-inv-sort" className="sr-only">
              Sort by
            </label>
            <select
              id="admin-inv-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="name_asc">Name A–Z</option>
              <option value="name_desc">Name Z–A</option>
              <option value="qty_asc">Qty Low–High</option>
              <option value="qty_desc">Qty High–Low</option>
              <option value="mrp_asc">MRP Low–High</option>
              <option value="expiry_asc">Expiry Soonest</option>
              <option value="updated_desc">Recently Updated</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
          <p className="text-slate-600">
            Showing <strong className="text-slate-900">{filteredSorted.length}</strong> of{' '}
            <strong className="text-slate-900">{inventory.length}</strong> medicines
          </p>

          <div className="flex items-center gap-2">
            <label htmlFor="low-stock-threshold" className="font-semibold text-slate-700">
              Low-stock alert threshold (≤):
            </label>
            <input
              id="low-stock-threshold"
              type="number"
              min={0}
              max={10000}
              value={thresholdInput}
              onChange={(e) => setThresholdInput(e.target.value)}
              className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center font-semibold text-slate-900"
            />
            <button
              type="button"
              disabled={savingThreshold}
              onClick={handleSaveThreshold}
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 font-semibold text-slate-800 hover:bg-slate-100"
            >
              {savingThreshold ? '...' : 'Save'}
            </button>
          </div>
        </div>
      </section>

      {/* List / Table */}
      {filteredSorted.length === 0 ? (
        <EmptyState
          title={inventory.length === 0 ? 'Your inventory is empty' : 'No medicines match your filters'}
          description={
            inventory.length === 0
              ? 'Add medicines individually or bulk import from CSV / Excel paste.'
              : 'Try clearing the search query or changing filters.'
          }
          action={
            inventory.length === 0 ? (
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setFormOpen(true);
                  }}
                  className="btn-brand min-h-10 rounded-xl px-4 text-sm font-semibold"
                >
                  Add First Medicine
                </button>
                <button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className="min-h-10 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Import CSV
                </button>
              </div>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs xl:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wide text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Medicine</th>
                    <th className="px-4 py-3">Category / Pack</th>
                    <th className="px-4 py-3 text-right">MRP</th>
                    <th className="px-4 py-3 text-center">Quantity</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Expiry / Batch</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageItems.map((item) => {
                    const isLow = item.computedStatus === 'low_stock';
                    const isOut = item.computedStatus === 'out_of_stock';
                    const expState = item.expiryInfo.state;
                    const rowTint =
                      expState === 'expired'
                        ? 'bg-red-50/45'
                        : isLow || expState === 'expiring_soon'
                          ? 'bg-amber-50/40'
                          : '';

                    return (
                      <tr key={item.id} className={`${rowTint} transition hover:bg-slate-50/80`}>
                        <td className="px-4 py-3 align-top">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-slate-900">{item.name}</span>
                            {item.prescriptionRequired && <RxBadge />}
                          </div>
                          {item.genericName && (
                            <p className="mt-0.5 text-xs text-slate-600">{item.genericName}</p>
                          )}
                          {(item.brand || item.manufacturer) && (
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {[item.brand, item.manufacturer].filter(Boolean).join(' • ')}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3 align-top text-xs">
                          <span className="inline-block rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                            {item.category}
                          </span>
                          {item.packSize && <p className="mt-1 text-slate-600">{item.packSize}</p>}
                        </td>

                        <td className="px-4 py-3 text-right align-top font-semibold whitespace-nowrap text-slate-900">
                          {formatINR(item.mrp)}
                        </td>

                        <td className="px-4 py-3 align-top">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyQtyId === item.id || item.quantity <= 0}
                              onClick={() => handleQuantityStep(item, -1)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                              aria-label={`Decrease quantity for ${item.name}`}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span
                              className={`min-w-[2.5rem] text-center text-sm font-bold ${
                                isOut ? 'text-red-700' : isLow ? 'text-amber-700' : 'text-slate-900'
                              }`}
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={busyQtyId === item.id}
                              onClick={() => handleQuantityStep(item, 1)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                              aria-label={`Increase quantity for ${item.name}`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>

                        <td className="px-4 py-3 align-top">
                          <StockStatusBadge status={item.computedStatus} />
                          {item.statusOverride && (
                            <p className="mt-1 text-[10px] font-semibold text-slate-500 uppercase">
                              Manual override
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3 align-top text-xs">
                          {item.expiryDate ? (
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${
                                expState === 'expired'
                                  ? 'text-red-700'
                                  : expState === 'expiring_soon'
                                    ? 'text-orange-700'
                                    : 'text-slate-700'
                              }`}
                            >
                              {(expState === 'expired' || expState === 'expiring_soon') && (
                                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {formatDate(item.expiryDate)}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                          {expState === 'expired' && (
                            <p className="text-[10px] font-bold text-red-700 uppercase">Expired</p>
                          )}
                          {expState === 'expiring_soon' && (
                            <p className="text-[10px] font-bold text-orange-700">
                              {item.expiryInfo.daysRemaining}d left
                            </p>
                          )}
                          {item.batchNumber && (
                            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                              {item.batchNumber}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right align-top">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItem(item);
                                setFormOpen(true);
                              }}
                              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                              aria-label={`Edit ${item.name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile / Tablet Cards */}
          <div className="space-y-3 xl:hidden">
            {pageItems.map((item) => {
              const expState = item.expiryInfo.state;
              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border bg-white p-4 shadow-xs ${
                    expState === 'expired'
                      ? 'border-red-300 bg-red-50/30'
                      : expState === 'expiring_soon' || item.computedStatus === 'low_stock'
                        ? 'border-amber-300 bg-amber-50/25'
                        : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-sm font-bold text-slate-900">{item.name}</h2>
                        {item.prescriptionRequired && <RxBadge />}
                      </div>
                      {item.genericName && (
                        <p className="mt-0.5 text-xs text-slate-600">{item.genericName}</p>
                      )}
                    </div>
                    <StockStatusBadge status={item.computedStatus} />
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span>{item.category}</span>
                    {item.packSize && <span>• {item.packSize}</span>}
                    <span className="font-bold text-slate-900">• {formatINR(item.mrp)}</span>
                  </div>

                  {item.expiryDate && (
                    <p
                      className={`mt-2 flex items-center gap-1 text-xs font-semibold ${
                        expState === 'expired'
                          ? 'text-red-700'
                          : expState === 'expiring_soon'
                            ? 'text-orange-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {(expState === 'expired' || expState === 'expiring_soon') && (
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Expiry: {formatDate(item.expiryDate)}
                      {expState === 'expired'
                        ? ' (EXPIRED)'
                        : expState === 'expiring_soon'
                          ? ` (${item.expiryInfo.daysRemaining}d left)`
                          : ''}
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyQtyId === item.id || item.quantity <= 0}
                        onClick={() => handleQuantityStep(item, -1)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 disabled:opacity-40"
                        aria-label={`Decrease quantity for ${item.name}`}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[2.5rem] text-center text-sm font-bold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={busyQtyId === item.id}
                        onClick={() => handleQuantityStep(item, 1)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 disabled:opacity-40"
                        aria-label={`Increase quantity for ${item.name}`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingItem(item);
                          setFormOpen(true);
                        }}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex min-h-9 items-center rounded-lg border border-red-200 bg-red-50 px-2.5 text-red-700"
                        aria-label={`Delete ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Admin inventory pagination"
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              <span className="text-xs font-semibold text-slate-700">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </>
      )}

      {/* Modals */}
      <MedicineFormModal
        open={formOpen}
        editingItem={editingItem}
        saving={savingMed}
        onSave={handleSaveMedicine}
        onClose={() => {
          setFormOpen(false);
          setEditingItem(null);
        }}
      />

      <CsvImportModal
        open={importOpen}
        importing={importing}
        existingCount={inventory.length}
        onImport={handleBulkImport}
        onClose={() => setImportOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Medicine?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.name}" permanently from the medicine inventory? This updates the public stock list immediately.`
            : ''
        }
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
