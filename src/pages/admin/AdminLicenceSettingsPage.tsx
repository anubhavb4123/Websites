import React, { useEffect, useState } from 'react';
import { Save, ExternalLink, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { saveLicenceDetails } from '../../lib/database';
import { getLicenceValidityState } from '../../lib/storeHelpers';
import type { StoreLicence } from '../../types/pharmacy';

export function AdminLicenceSettingsPage() {
  const { store } = useStore();
  const { showToast } = useToast();

  const [licence, setLicence] = useState<StoreLicence>(store.licence);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLicence(store.licence);
  }, [store.licence]);

  const validityState = getLicenceValidityState(licence.validTo);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveLicenceDetails(licence);
      showToast('Drug licence details saved and published live.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save licence details.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Licence Settings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Displayed on the public Licence &amp; Pharmacist compliance page and printable counter poster.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/compliance"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            Preview
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="btn-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-xs"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Saving...' : 'Save Licence'}
          </button>
        </div>
      </div>

      {/* Live Validity Status */}
      {validityState !== 'unknown' && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold ${
            validityState === 'valid'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : validityState === 'expiring_soon'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {validityState === 'valid' && <CheckCircle2 className="h-4.5 w-4.5" />}
          {validityState === 'expiring_soon' && <AlertTriangle className="h-4.5 w-4.5" />}
          {validityState === 'expired' && <XCircle className="h-4.5 w-4.5" />}
          <span>
            {validityState === 'valid'
              ? 'Licence status: Active'
              : validityState === 'expiring_soon'
                ? 'Licence status: Renewal due within 90 days'
                : 'Licence status: Expired — please update validity date after renewal'}
          </span>
        </div>
      )}

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="lic-pharmacy-name" className="block text-sm font-semibold text-slate-800">
              Licensed Pharmacy Name (as on licence certificate)
            </label>
            <input
              id="lic-pharmacy-name"
              type="text"
              value={licence.pharmacyName}
              onChange={(e) => setLicence({ ...licence, pharmacyName: e.target.value })}
              placeholder="e.g. Arogya Seva Medical Store (Prop. ...)"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="lic-form20" className="block text-sm font-semibold text-slate-800">
              Form 20 Licence Number
            </label>
            <input
              id="lic-form20"
              type="text"
              value={licence.form20}
              onChange={(e) => setLicence({ ...licence, form20: e.target.value })}
              placeholder="e.g. UP-LKO-20-12345"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="lic-form21" className="block text-sm font-semibold text-slate-800">
              Form 21 Licence Number
            </label>
            <input
              id="lic-form21"
              type="text"
              value={licence.form21}
              onChange={(e) => setLicence({ ...licence, form21: e.target.value })}
              placeholder="e.g. UP-LKO-21-12346"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="lic-holder" className="block text-sm font-semibold text-slate-800">
              Licence Holder / Proprietor Name
            </label>
            <input
              id="lic-holder"
              type="text"
              value={licence.holderName}
              onChange={(e) => setLicence({ ...licence, holderName: e.target.value })}
              placeholder="Full name as printed on licence"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="lic-authority" className="block text-sm font-semibold text-slate-800">
              Issuing Authority
            </label>
            <input
              id="lic-authority"
              type="text"
              value={licence.issuingAuthority}
              onChange={(e) => setLicence({ ...licence, issuingAuthority: e.target.value })}
              placeholder="e.g. Assistant Commissioner (Drugs), FSDA UP"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="lic-valid-from" className="block text-sm font-semibold text-slate-800">
              Validity From Date
            </label>
            <input
              id="lic-valid-from"
              type="date"
              value={licence.validFrom}
              onChange={(e) => setLicence({ ...licence, validFrom: e.target.value })}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="lic-valid-to" className="block text-sm font-semibold text-slate-800">
              Validity To Date
            </label>
            <input
              id="lic-valid-to"
              type="date"
              value={licence.validTo}
              onChange={(e) => setLicence({ ...licence, validTo: e.target.value })}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="lic-address" className="block text-sm font-semibold text-slate-800">
              Licensed Premises Address
            </label>
            <textarea
              id="lic-address"
              rows={2}
              value={licence.premisesAddress}
              onChange={(e) => setLicence({ ...licence, premisesAddress: e.target.value })}
              placeholder="Exact premises address stated on Form 20 / Form 21 licence"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>
        </div>
      </section>
    </form>
  );
}
