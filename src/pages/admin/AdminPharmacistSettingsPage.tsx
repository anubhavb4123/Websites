import React, { useEffect, useState } from 'react';
import { Save, ExternalLink, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { ImageField } from '../../components/common/ImageField';
import { savePharmacistDetails } from '../../lib/database';
import { sanitizeImageSrc } from '../../lib/storeHelpers';
import type { StorePharmacist } from '../../types/pharmacy';

export function AdminPharmacistSettingsPage() {
  const { store } = useStore();
  const { showToast } = useToast();

  const [pharmacist, setPharmacist] = useState<StorePharmacist>(store.pharmacist);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPharmacist(store.pharmacist);
  }, [store.pharmacist]);

  const photoSrc = sanitizeImageSrc(pharmacist.photoUrl);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await savePharmacistDetails(pharmacist);
      showToast('Pharmacist details saved and published live.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save pharmacist details.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Pharmacist Settings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            UP FSDA compliance requires displaying the appointed registered pharmacist&apos;s name, registration
            number, qualification, and photograph.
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
            {saving ? 'Saving...' : 'Save Pharmacist'}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-7">
          <div>
            <label htmlFor="ph-name" className="block text-sm font-semibold text-slate-800">
              Pharmacist Full Name
            </label>
            <input
              id="ph-name"
              type="text"
              value={pharmacist.name}
              onChange={(e) => setPharmacist({ ...pharmacist, name: e.target.value })}
              placeholder="e.g. Your Pharmacist Full Name"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ph-reg" className="block text-sm font-semibold text-slate-800">
              Pharmacy Council Registration Number
            </label>
            <input
              id="ph-reg"
              type="text"
              value={pharmacist.registrationNumber}
              onChange={(e) => setPharmacist({ ...pharmacist, registrationNumber: e.target.value })}
              placeholder="e.g. UPPC-XXXXX"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 font-mono text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ph-qual" className="block text-sm font-semibold text-slate-800">
              Qualification
            </label>
            <input
              id="ph-qual"
              type="text"
              value={pharmacist.qualification}
              onChange={(e) => setPharmacist({ ...pharmacist, qualification: e.target.value })}
              placeholder="e.g. B.Pharm / D.Pharm (UP State Pharmacy Council)"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <ImageField
            id="ph-photo"
            label="Pharmacist Photo URL"
            value={pharmacist.photoUrl}
            onChange={(photoUrl) => setPharmacist({ ...pharmacist, photoUrl })}
            maxDimension={400}
            previewAspect="portrait"
            helperText="Paste a public HTTPS photo URL, or upload a small passport-size photo (auto-compressed)."
          />
        </section>

        {/* Live Public Card Preview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-5">
          <h2 className="text-sm font-bold tracking-wide text-slate-500 uppercase">
            Live Public Card Preview
          </h2>

          <div className="mt-4 flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
            <div className="flex h-40 w-32 items-center justify-center overflow-hidden rounded-2xl border-2 border-white bg-slate-200 shadow-sm">
              {photoSrc ? (
                <img
                  src={photoSrc}
                  alt={pharmacist.name || 'Pharmacist preview'}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <UserRound className="h-12 w-12 text-slate-400" aria-hidden="true" />
              )}
            </div>

            <p className="mt-4 text-lg font-extrabold text-slate-900">
              {pharmacist.name || 'Pharmacist Name'}
            </p>
            <p className="text-brand mt-1 font-mono text-sm font-bold">
              {pharmacist.registrationNumber || 'Reg. No. not set'}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {pharmacist.qualification || 'Qualification not set'}
            </p>
          </div>
        </section>
      </div>
    </form>
  );
}
