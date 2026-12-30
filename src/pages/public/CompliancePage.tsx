import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Printer,
  ShieldCheck,
  FileBadge2,
  UserRound,
  CalendarDays,
  Building2,
  MapPin,
  Pill,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BrandMark } from '../../components/common/BrandMark';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Reveal } from '../../components/common/Reveal';
import { COMPLIANCE_DISCLAIMER } from '../../lib/constants';
import {
  formatDate,
  formatDateTime,
  getLicenceValidityState,
  sanitizeImageSrc,
} from '../../lib/storeHelpers';
import { updateSeo } from '../../lib/seo';

export function CompliancePage() {
  const { store, loading } = useStore();
  const { profile, licence, pharmacist, meta } = store;
  const [photoBroken, setPhotoBroken] = useState(false);

  const photoSrc = sanitizeImageSrc(pharmacist.photoUrl);
  const validityState = getLicenceValidityState(licence.validTo);

  useEffect(() => {
    updateSeo({
      title: `Licence & Pharmacist Details — ${profile.name}`,
      description: `Official drug licence details (Form 20 / Form 21) and appointed pharmacist credentials for ${profile.name}.`,
      image: photoSrc || profile.logoUrl,
    });
  }, [profile.name, profile.logoUrl, photoSrc]);

  if (loading) {
    return <LoadingSpinner label="Loading compliance details..." />;
  }

  return (
    <div className="space-y-6">
      {/* Top Action Header with Subtle Backdrop */}
      <div className="no-print relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7">
        <img
          src="/images/bg-wellness.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-brand text-xs font-bold tracking-wider uppercase">
              UP FSDA Public Disclosure
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Licence &amp; Pharmacist Details
            </h1>
            <p className="mt-1 text-sm text-slate-700">
              Statutory public disclosure for retail pharmacy compliance.
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="btn-brand inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print Compliance Sheet
          </button>
        </div>
      </div>

      {/* Printable Official Disclosure Sheet */}
      <Reveal>
      <article className="print-reset overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {/* Sheet Banner */}
        <div className="border-b border-slate-200 bg-brand-soft px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <BrandMark logoUrl={profile.logoUrl} storeName={profile.name} size="lg" />
              <div>
                <p className="text-brand text-xs font-bold tracking-wider uppercase">
                  Retail Pharmacy Compliance Disclosure
                </p>
                <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                  {licence.pharmacyName || profile.name}
                </h2>
              </div>
            </div>

            <ValidityBadge state={validityState} />
          </div>
        </div>

        <div className="space-y-8 p-6 sm:p-8">
          {/* Drug Licence Section */}
          <section className="print-break-inside-avoid">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <FileBadge2 className="text-brand h-5 w-5" aria-hidden="true" />
              <h3 className="text-lg font-bold text-slate-900">1. Drug Licence Details</h3>
            </div>

            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <InfoCell label="Licensed Pharmacy Name" value={licence.pharmacyName || profile.name} />
              <InfoCell label="Licence Holder Name" value={licence.holderName} />
              <InfoCell
                label="Form 20 Licence No. (Non-Biological)"
                value={licence.form20}
                mono
                highlight
              />
              <InfoCell
                label="Form 21 Licence No. (Biological / Schedule C & C1)"
                value={licence.form21}
                mono
                highlight
              />
              <InfoCell
                label="Valid From"
                value={licence.validFrom ? formatDate(licence.validFrom) : ''}
                icon={<CalendarDays className="h-4 w-4 text-slate-400" aria-hidden="true" />}
              />
              <InfoCell
                label="Valid Up To"
                value={licence.validTo ? formatDate(licence.validTo) : ''}
                icon={<CalendarDays className="h-4 w-4 text-slate-400" aria-hidden="true" />}
              />
              <div className="sm:col-span-2">
                <InfoCell
                  label="Licensed Premises Address"
                  value={licence.premisesAddress || profile.address}
                  icon={<MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />}
                />
              </div>
              <div className="sm:col-span-2">
                <InfoCell
                  label="Issuing / Licensing Authority"
                  value={licence.issuingAuthority}
                  icon={<Building2 className="h-4 w-4 text-slate-400" aria-hidden="true" />}
                />
              </div>
            </dl>
          </section>

          {/* Appointed Pharmacist Section */}
          <section className="print-break-inside-avoid">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <ShieldCheck className="text-brand h-5 w-5" aria-hidden="true" />
              <h3 className="text-lg font-bold text-slate-900">2. Appointed Registered Pharmacist</h3>
            </div>

            <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="mx-auto flex h-44 w-36 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-slate-200 bg-slate-100 sm:mx-0">
                {photoSrc && !photoBroken ? (
                  <img
                    src={photoSrc}
                    alt={pharmacist.name ? `Registered Pharmacist ${pharmacist.name}` : 'Appointed pharmacist photo'}
                    onError={() => setPhotoBroken(true)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 px-3 text-center text-slate-400">
                    <UserRound className="h-12 w-12" aria-hidden="true" />
                    <span className="text-[11px] font-medium text-slate-500">Photo not uploaded</span>
                  </div>
                )}
              </div>

              <dl className="grid flex-1 gap-4 sm:grid-cols-2">
                <InfoCell label="Full Name" value={pharmacist.name} highlight />
                <InfoCell label="Registration Number" value={pharmacist.registrationNumber} mono highlight />
                <div className="sm:col-span-2">
                  <InfoCell label="Qualification" value={pharmacist.qualification} />
                </div>
              </dl>
            </div>
          </section>

          {/* Weekly Stock Compliance Reference */}
          <section className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                  3. Medicine Stock Disclosure
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  Stock last updated on:{' '}
                  <span className="text-brand">{formatDateTime(meta.stockLastUpdated)}</span>
                </p>
                {typeof window !== 'undefined' && (
                  <p className="font-mono text-xs text-slate-600">{window.location.origin}/stock</p>
                )}
              </div>

              <Link
                to="/stock"
                className="no-print inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
              >
                <Pill className="h-4 w-4" aria-hidden="true" />
                View Medicine Stock
              </Link>
            </div>
          </section>

          {/* Print-only Disclaimer */}
          <p className="print-only border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-600">
            <strong>Notice:</strong> {COMPLIANCE_DISCLAIMER}
          </p>
        </div>
      </article>
      </Reveal>
    </div>
  );
}

function InfoCell({
  label,
  value,
  mono = false,
  highlight = false,
  icon,
}: {
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border p-3.5 ${
        highlight ? 'border-brand-soft bg-brand-soft/45' : 'border-slate-200 bg-white'
      }`}
    >
      <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase">
        {icon}
        <span>{label}</span>
      </dt>
      <dd
        className={`mt-1 break-words text-sm font-bold text-slate-900 sm:text-base ${
          mono ? 'font-mono tracking-tight' : ''
        }`}
      >
        {value || <span className="font-normal text-slate-400">Not provided yet</span>}
      </dd>
    </div>
  );
}

function ValidityBadge({ state }: { state: 'unknown' | 'valid' | 'expiring_soon' | 'expired' }) {
  if (state === 'valid') {
    return (
      <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        Licence Active
      </span>
    );
  }
  if (state === 'expiring_soon') {
    return (
      <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        Renewal Due Soon
      </span>
    );
  }
  if (state === 'expired') {
    return (
      <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-800">
        <XCircle className="h-4 w-4" aria-hidden="true" />
        Licence Expired
      </span>
    );
  }
  return null;
}
