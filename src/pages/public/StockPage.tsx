import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Search,
  CalendarClock,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  X,
  Phone,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { RxBadge, StockStatusBadge } from '../../components/common/StatusBadge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import { Reveal } from '../../components/common/Reveal';
import {
  computeStockStatus,
  formatDate,
  formatINR,
  isStockUpdateOverdue,
  sanitizePhoneHref,
} from '../../lib/storeHelpers';
import { updateSeo } from '../../lib/seo';

const PAGE_SIZE_OPTIONS = [25, 50, 100];

export function StockPage() {
  const { store, inventory, stats, loading } = useStore();
  const { profile, meta } = store;

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [category, setCategory] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);

  const overdue = isStockUpdateOverdue(meta.stockLastUpdated);
  const callHref = sanitizePhoneHref(profile.phone);

  useEffect(() => {
    updateSeo({
      title: `Medicine Stock — ${profile.name}`,
      description: `Search medicine availability, generic names, and stock status at ${profile.name}. Information only — counter sales per applicable rules.`,
    });
  }, [profile.name]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of inventory) {
      if (item.category) set.add(item.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [inventory]);

  const enrichedItems = useMemo(() => {
    const threshold = meta.lowStockThreshold;
    return inventory
      .map((item) => ({
        ...item,
        computedStatus: computeStockStatus(item, threshold),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [inventory, meta.lowStockThreshold]);

  const filteredItems = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase();
    return enrichedItems.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (inStockOnly && item.computedStatus === 'out_of_stock') return false;
      if (needle) {
        const hay = `${item.name} ${item.genericName} ${item.brand} ${item.manufacturer}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [enrichedItems, deferredQuery, category, inStockOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [deferredQuery, category, inStockOnly, pageSize]);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, safePage, pageSize]);

  if (loading) {
    return <LoadingSpinner label="Loading medicine stock..." />;
  }

  const hasActiveFilters = query.trim() !== '' || category !== 'all' || inStockOnly;

  return (
    <div className="space-y-5">
      {/* Illustrated Header Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs">
        <img
          src="/images/bg-stock-banner.jpg"
          alt=""
          aria-hidden="true"
          className="animate-ken-burns absolute inset-0 h-full w-full object-cover object-right"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/86 to-white/20"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-3.5 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-8">
          <div>
            <p className="text-brand text-xs font-bold tracking-wider uppercase">
              Weekly Updated Inventory
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Medicine Stock
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-slate-700">
              Information-only inventory list. Please visit the store counter to purchase medicines.
            </p>
          </div>

          {callHref && (
            <a
              href={callHref}
              className="btn-brand inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold shadow-sm"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              Confirm by Phone
            </a>
          )}
        </div>
      </section>

      {/* Prominent Weekly Stock Update Banner */}
      <Reveal>
      <div
        className={`flex flex-col gap-3 rounded-2xl border px-4 py-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between ${
          overdue
            ? 'border-amber-200 bg-amber-50 text-amber-950'
            : 'border-brand-soft bg-brand-soft text-slate-900'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <CalendarClock
            className={`mt-0.5 h-5 w-5 shrink-0 ${overdue ? 'text-amber-700' : 'text-brand'}`}
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-bold">
              Stock last updated on:{' '}
              <span>{meta.stockLastUpdated ? formatDate(meta.stockLastUpdated) : 'Not updated yet'}</span>
            </p>
            <p className="mt-0.5 text-xs opacity-80">
              {overdue
                ? 'Please confirm real-time availability at the counter or by phone.'
                : 'Stock availability is updated weekly. Call the store for urgent requirements.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-center text-xs font-semibold sm:flex sm:flex-wrap sm:gap-2 sm:text-left">
          <span className="rounded-xl bg-white/90 px-2.5 py-1.5 text-slate-800 shadow-xs sm:rounded-full sm:py-1">
            Total: {stats.total}
          </span>
          <span className="rounded-xl bg-emerald-100 px-2.5 py-1.5 text-emerald-900 sm:rounded-full sm:py-1">
            In Stock: {stats.inStock}
          </span>
          <span className="rounded-xl bg-amber-100 px-2.5 py-1.5 text-amber-900 sm:rounded-full sm:py-1">
            Low: {stats.lowStock}
          </span>
          <span className="rounded-xl bg-red-100 px-2.5 py-1.5 text-red-900 sm:rounded-full sm:py-1">
            Out: {stats.outOfStock}
          </span>
        </div>
      </div>
      </Reveal>

      {/* Search & Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <label htmlFor="stock-search" className="sr-only">
              Search by medicine name, generic name, or brand
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="stock-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search medicine name, generic name, or brand..."
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-9 pl-10 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none sm:min-h-11 sm:text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <label htmlFor="stock-category" className="sr-only">
              Filter by category
            </label>
            <div className="relative">
              <SlidersHorizontal
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <select
                id="stock-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-base font-medium text-slate-800 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none sm:text-sm"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 md:col-span-3">
            <label className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-100">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>In-stock only</span>
            </label>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                  setInStockOnly(false);
                }}
                className="min-h-11 shrink-0 rounded-xl px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Results Summary */}
      {filteredItems.length === 0 ? (
        <EmptyState
          title={inventory.length === 0 ? 'No medicines listed yet' : 'No matching medicines found'}
          description={
            inventory.length === 0
              ? 'The store has not published its medicine inventory yet. Please call the pharmacy directly.'
              : 'Try searching by generic salt name, clearing filters, or calling the store to ask about availability.'
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                  setInStockOnly(false);
                }}
                className="btn-brand min-h-10 rounded-xl px-4 text-sm font-semibold"
              >
                Clear All Filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 sm:text-sm">
            <p>
              Showing{' '}
              <strong className="text-slate-900">
                {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredItems.length)}
              </strong>{' '}
              of <strong className="text-slate-900">{filteredItems.length}</strong> medicines
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="page-size" className="text-xs font-medium text-slate-500">
                Per page:
              </label>
              <select
                id="page-size"
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wide text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Medicine &amp; Generic Name</th>
                    <th className="px-4 py-3">Brand / Manufacturer</th>
                    <th className="px-4 py-3">Pack</th>
                    <th className="px-4 py-3">Category</th>
                    {profile.showPrices && <th className="px-4 py-3 text-right">MRP</th>}
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedItems.map((item) => (
                    <tr key={item.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-900">{item.name}</span>
                          {item.prescriptionRequired && <RxBadge />}
                        </div>
                        {item.genericName && (
                          <p className="mt-0.5 text-xs text-slate-600">{item.genericName}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-slate-700">
                        <p className="font-semibold text-slate-800">{item.brand || '—'}</p>
                        {item.manufacturer && <p className="mt-0.5 text-slate-500">{item.manufacturer}</p>}
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-slate-700">
                        {item.packSize || '—'}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                          {item.category}
                        </span>
                      </td>
                      {profile.showPrices && (
                        <td className="px-4 py-3.5 text-right align-top font-semibold whitespace-nowrap text-slate-900">
                          {item.mrp > 0 ? formatINR(item.mrp) : '—'}
                        </td>
                      )}
                      <td className="px-4 py-3.5 align-top">
                        <StockStatusBadge status={item.computedStatus} />
                      </td>
                      <td className="px-4 py-3.5 text-right align-top text-xs whitespace-nowrap text-slate-500">
                        {item.updatedAt ? formatDate(item.updatedAt) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards (360px friendly) */}
          <div className="space-y-3 md:hidden">
            {paginatedItems.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-sm font-bold text-slate-900">{item.name}</h2>
                      {item.prescriptionRequired && <RxBadge />}
                    </div>
                    {item.genericName && (
                      <p className="mt-0.5 text-xs leading-snug text-slate-600">{item.genericName}</p>
                    )}
                  </div>
                  <StockStatusBadge status={item.computedStatus} />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                  <div>
                    <p className="text-slate-400">Brand / Mfg</p>
                    <p className="font-medium text-slate-800">
                      {[item.brand, item.manufacturer].filter(Boolean).join(' • ') || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Pack Size</p>
                    <p className="font-medium text-slate-800">{item.packSize || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Category</p>
                    <p className="font-medium text-slate-800">{item.category}</p>
                  </div>
                  {profile.showPrices ? (
                    <div>
                      <p className="text-slate-400">MRP</p>
                      <p className="font-bold text-slate-900">
                        {item.mrp > 0 ? formatINR(item.mrp) : '—'}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-slate-400">Updated</p>
                      <p className="font-medium text-slate-700">
                        {item.updatedAt ? formatDate(item.updatedAt) : '—'}
                      </p>
                    </div>
                  )}
                </div>

                {profile.showPrices && item.updatedAt > 0 && (
                  <p className="mt-2 text-[11px] text-slate-400">
                    Updated: {formatDate(item.updatedAt)}
                  </p>
                )}
              </article>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Inventory pagination"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>

              <span className="text-sm font-semibold text-slate-700">
                Page {safePage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
