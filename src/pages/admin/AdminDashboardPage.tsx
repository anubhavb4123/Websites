import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  CalendarClock,
  Store,
  FileBadge2,
  UserRoundCheck,
  QrCode,
  Database,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { markStockUpdatedToday, seedDemoDatabase } from '../../lib/database';
import { formatDateTime, getExpiryInfo, isStockUpdateOverdue } from '../../lib/storeHelpers';

export function AdminDashboardPage() {
  const { store, inventory, stats, isStoreEmpty } = useStore();
  const { showToast } = useToast();

  const [markingUpdated, setMarkingUpdated] = useState(false);
  const [seedOpen, setSeedOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedOverwriteStore, setSeedOverwriteStore] = useState(true);

  const overdue = isStockUpdateOverdue(store.meta.stockLastUpdated);

  const expiringCount = useMemo(() => {
    let count = 0;
    for (const item of inventory) {
      const info = getExpiryInfo(item.expiryDate);
      if (info.state === 'expiring_soon' || info.state === 'expired') count++;
    }
    return count;
  }, [inventory]);

  const checklist = [
    {
      label: 'Store name, phone & address set',
      done: Boolean(store.profile.name && store.profile.phone && store.profile.address),
      to: '/admin/store',
    },
    {
      label: 'Drug licence (Form 20 / Form 21) entered',
      done: Boolean(store.licence.form20 || store.licence.form21),
      to: '/admin/licence',
    },
    {
      label: 'Pharmacist name & registration number entered',
      done: Boolean(store.pharmacist.name && store.pharmacist.registrationNumber),
      to: '/admin/pharmacist',
    },
    {
      label: 'Pharmacist photo uploaded or linked',
      done: Boolean(store.pharmacist.photoUrl),
      to: '/admin/pharmacist',
    },
    {
      label: 'Medicine stock updated within last 7 days',
      done: !overdue,
      to: '/admin/inventory',
    },
  ];

  const handleMarkUpdated = async () => {
    setMarkingUpdated(true);
    try {
      await markStockUpdatedToday();
      showToast('Stock last-updated date set to today.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update timestamp.', 'error');
    } finally {
      setMarkingUpdated(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedDemoDatabase(true, seedOverwriteStore);
      showToast('Demo data loaded: sample store details and 30 medicines saved.');
      setSeedOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load demo data.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage store compliance disclosures, medicine stock, and printable QR posters.
          </p>
        </div>

        <button
          type="button"
          onClick={handleMarkUpdated}
          disabled={markingUpdated}
          className="btn-brand inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold shadow-xs"
        >
          <CalendarClock className="h-4 w-4" aria-hidden="true" />
          {markingUpdated ? 'Updating...' : 'Mark Stock Updated Today'}
        </button>
      </div>

      {/* Onboarding Banner if Empty DB */}
      {isStoreEmpty && (
        <section className="flex flex-col gap-4 rounded-2xl border border-teal-200 bg-teal-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-teal-950">Welcome! Your database is currently empty.</h2>
            <p className="mt-1 text-sm text-teal-900/80">
              Load realistic sample data (store profile, licence, pharmacist &amp; 30 medicines) to test the
              website immediately, then replace it with this customer&apos;s actual details.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSeedOpen(true)}
            className="btn-brand inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold"
          >
            <Database className="h-4 w-4" aria-hidden="true" />
            Load Demo Data
          </button>
        </section>
      )}

      {/* Stats Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Medicines"
          value={stats.total}
          icon={Package}
          tone="slate"
        />
        <StatCard
          label="In Stock"
          value={stats.inStock}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Low Stock"
          value={stats.lowStock}
          icon={AlertTriangle}
          tone="amber"
          hint={`Threshold: ≤ ${store.meta.lowStockThreshold}`}
        />
        <StatCard
          label="Out of Stock"
          value={stats.outOfStock}
          icon={XCircle}
          tone="red"
        />
      </section>

      {/* Last Update & Expiry Alerts */}
      <section className="grid gap-4 md:grid-cols-2">
        <div
          className={`rounded-2xl border p-5 ${
            overdue ? 'border-amber-200 bg-amber-50' : 'border-emerald-200 bg-emerald-50'
          }`}
        >
          <div className="flex items-start gap-3">
            <Clock
              className={`mt-0.5 h-5 w-5 shrink-0 ${overdue ? 'text-amber-700' : 'text-emerald-700'}`}
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-bold tracking-wide text-slate-600 uppercase">
                Last Stock Update
              </p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatDateTime(store.meta.stockLastUpdated)}
              </p>
              <p className={`mt-1 text-xs font-medium ${overdue ? 'text-amber-900' : 'text-emerald-900'}`}>
                {overdue
                  ? 'Weekly compliance reminder: Stock update is older than 7 days.'
                  : 'Compliant: Stock has been updated within the last 7 days.'}
              </p>
            </div>
          </div>
        </div>

        <div
          className={`rounded-2xl border p-5 ${
            expiringCount > 0 ? 'border-orange-200 bg-orange-50' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wide text-slate-600 uppercase">
                Expiring Within 90 Days / Expired
              </p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{expiringCount}</p>
              <p className="mt-0.5 text-xs text-slate-600">
                {expiringCount > 0
                  ? 'Review these batches in Inventory Management.'
                  : 'No medicines currently flagged for near expiry.'}
              </p>
            </div>
            <Link
              to="/admin/inventory?filter=expiring"
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Review <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Compliance Readiness Checklist */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <h2 className="text-base font-bold text-slate-900">UP FSDA Onboarding Checklist</h2>
          <p className="mt-1 text-xs text-slate-500">
            Complete every item when onboarding a new pharmacy customer.
          </p>
          <ul className="mt-4 divide-y divide-slate-100">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-2.5 text-sm">
                  {item.done ? (
                    <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-amber-500" aria-hidden="true" />
                  )}
                  <span className={item.done ? 'font-medium text-slate-800' : 'text-slate-600'}>
                    {item.label}
                  </span>
                </div>
                <Link
                  to={item.to}
                  className="text-brand shrink-0 text-xs font-semibold hover:underline"
                >
                  {item.done ? 'Edit' : 'Complete'}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Quick Links & Demo Seed */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <h2 className="text-base font-bold text-slate-900">Quick Actions</h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <QuickLink to="/admin/inventory" icon={Package} label="Manage Inventory" />
            <QuickLink to="/admin/store" icon={Store} label="Store Settings" />
            <QuickLink to="/admin/licence" icon={FileBadge2} label="Drug Licence" />
            <QuickLink to="/admin/pharmacist" icon={UserRoundCheck} label="Pharmacist Details" />
            <QuickLink to="/admin/qr" icon={QrCode} label="Print QR Poster" />
            <button
              type="button"
              onClick={() => setSeedOpen(true)}
              className="flex min-h-12 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-left text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
            >
              <Database className="text-brand h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span>Load Demo Data</span>
            </button>
          </div>
        </section>
      </div>

      {/* Seed Confirmation Dialog */}
      <ConfirmDialog
        open={seedOpen}
        title="Load Sample Pharmacy Data?"
        description="This writes 30 realistic Indian medicines to Realtime Database. Choose below whether to also overwrite Store, Licence, Hours, and Pharmacist details with sample values."
        confirmLabel="Load Demo Data"
        loading={seeding}
        onConfirm={handleSeed}
        onCancel={() => setSeedOpen(false)}
      >
        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800">
          <input
            type="checkbox"
            checked={seedOverwriteStore}
            onChange={(e) => setSeedOverwriteStore(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-teal-700"
          />
          Also overwrite store profile, licence, hours &amp; pharmacist
        </label>
      </ConfirmDialog>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  hint,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  tone: 'slate' | 'emerald' | 'amber' | 'red';
  hint?: string;
}) {
  const toneStyles = {
    slate: 'bg-slate-100 text-slate-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
  }[tone];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">{label}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${toneStyles}`}>
          <Icon className="h-4.5 w-4.5" aria-hidden="true" />
        </div>
      </div>
      <p className="mt-3 text-3xl font-extrabold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function QuickLink({
  to,
  icon: Icon,
  label,
}: {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <Link
      to={to}
      className="flex min-h-12 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
    >
      <Icon className="text-brand h-4.5 w-4.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
