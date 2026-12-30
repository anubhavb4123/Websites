import React, { useEffect, useState } from 'react';
import { Save, Copy } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { ImageField } from '../../components/common/ImageField';
import { saveOpeningHours, saveStoreProfile } from '../../lib/database';
import { DAY_KEYS, DAY_LABELS, THEME_PRESETS } from '../../lib/constants';
import { applyThemeColor } from '../../lib/theme';
import { normalizeHexColor } from '../../lib/storeHelpers';
import type { OpeningHours, StoreProfile } from '../../types/pharmacy';

export function AdminStoreSettingsPage() {
  const { store } = useStore();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<StoreProfile>(store.profile);
  const [hours, setHours] = useState<OpeningHours>(store.hours);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setProfile(store.profile);
    setHours(store.hours);
  }, [store.profile, store.hours]);

  const handleCopyMondayToAll = () => {
    const mon = hours.monday;
    const next: OpeningHours = { ...hours };
    for (const dayKey of DAY_KEYS) {
      next[dayKey] = { ...mon };
    }
    setHours(next);
    showToast('Copied Monday timings to all 7 days.', 'info');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile.name.trim()) {
      showToast('Store name is required.', 'error');
      return;
    }

    setSaving(true);
    try {
      const normalizedProfile: StoreProfile = {
        ...profile,
        themeColor: normalizeHexColor(profile.themeColor),
      };
      await Promise.all([saveStoreProfile(normalizedProfile), saveOpeningHours(hours)]);
      applyThemeColor(normalizedProfile.themeColor);
      showToast('Store settings and opening hours saved live.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save store settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Store Settings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Changes update the public website in real time. No redeployment needed.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-brand inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-xs"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {/* Identity */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-base font-bold text-slate-900">Store Profile</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="store-name" className="block text-sm font-semibold text-slate-800">
              Store Name <span className="text-red-600">*</span>
            </label>
            <input
              id="store-name"
              type="text"
              required
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              placeholder="e.g. Sharma Medical Store"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="store-tagline" className="block text-sm font-semibold text-slate-800">
              Tagline
            </label>
            <input
              id="store-tagline"
              type="text"
              value={profile.tagline}
              onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
              placeholder="Genuine medicines & trusted care since 2015"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="store-about" className="block text-sm font-semibold text-slate-800">
            About Text (shown on About / Contact page)
          </label>
          <textarea
            id="store-about"
            rows={3}
            value={profile.aboutText || ''}
            onChange={(e) => setProfile({ ...profile, aboutText: e.target.value })}
            placeholder="Share a brief introduction about your pharmacy, years in service, and commitment to genuine medicines."
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
          />
        </div>

        <div className="grid gap-6 pt-2 lg:grid-cols-2">
          <ImageField
            id="store-logo"
            label="Logo Image URL"
            value={profile.logoUrl}
            onChange={(logoUrl) => setProfile({ ...profile, logoUrl })}
            maxDimension={256}
            previewAspect="square"
            helperText="Paste an HTTPS image URL, or upload a small logo (auto-compressed)."
          />

          <ImageField
            id="store-hero"
            label="Hero / Storefront Image URL"
            value={profile.heroImageUrl}
            onChange={(heroImageUrl) => setProfile({ ...profile, heroImageUrl })}
            maxDimension={640}
            previewAspect="wide"
            helperText="Optional storefront photo for Home page. Paste URL or upload a compact image."
          />
        </div>
      </section>

      {/* Contact Details */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-base font-bold text-slate-900">Contact &amp; Location</h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="store-phone" className="block text-sm font-semibold text-slate-800">
              Phone Number
            </label>
            <input
              id="store-phone"
              type="tel"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="store-whatsapp" className="block text-sm font-semibold text-slate-800">
              WhatsApp Number
            </label>
            <input
              id="store-whatsapp"
              type="tel"
              value={profile.whatsapp}
              onChange={(e) => setProfile({ ...profile, whatsapp: e.target.value })}
              placeholder="919876543210"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="store-email" className="block text-sm font-semibold text-slate-800">
              Email Address
            </label>
            <input
              id="store-email"
              type="email"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              placeholder="contact@yourstore.com"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="store-address" className="block text-sm font-semibold text-slate-800">
            Full Store Address
          </label>
          <textarea
            id="store-address"
            rows={2}
            value={profile.address}
            onChange={(e) => setProfile({ ...profile, address: e.target.value })}
            placeholder="Shop No., Market/Road, Area, City, Uttar Pradesh - PIN"
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="store-maps" className="block text-sm font-semibold text-slate-800">
            Google Maps Directions Link
          </label>
          <input
            id="store-maps"
            type="url"
            value={profile.mapsUrl}
            onChange={(e) => setProfile({ ...profile, mapsUrl: e.target.value })}
            placeholder="https://maps.google.com/..."
            className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-500">
            Leave blank to automatically link directions to the store address above.
          </p>
        </div>
      </section>

      {/* Theme & Display Toggles */}
      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-base font-bold text-slate-900">Theme Color &amp; Services</h2>

        <div className="space-y-2.5">
          <label htmlFor="theme-color-hex" className="block text-sm font-semibold text-slate-800">
            Primary Theme Color
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="color"
              aria-label="Pick primary theme color"
              value={normalizeHexColor(profile.themeColor)}
              onChange={(e) => {
                setProfile({ ...profile, themeColor: e.target.value });
                applyThemeColor(e.target.value);
              }}
              className="h-11 w-14 cursor-pointer rounded-xl border border-slate-300 bg-white p-1"
            />
            <input
              id="theme-color-hex"
              type="text"
              value={profile.themeColor}
              onChange={(e) => {
                setProfile({ ...profile, themeColor: e.target.value });
                if (/^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) {
                  applyThemeColor(e.target.value);
                }
              }}
              placeholder="#0f766e"
              className="min-h-11 w-32 rounded-xl border border-slate-300 px-3 font-mono text-sm focus:border-teal-600 focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => {
                    setProfile({ ...profile, themeColor: preset.hex });
                    applyThemeColor(preset.hex);
                  }}
                  title={preset.name}
                  className={`flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition ${
                    profile.themeColor.toLowerCase() === preset.hex
                      ? 'border-slate-900 bg-slate-100'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full border border-black/10"
                    style={{ backgroundColor: preset.hex }}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">{preset.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <ToggleCard
            id="toggle-show-prices"
            label="Show Medicine Prices (MRP)"
            description="Hide MRP column on the public Medicine Stock page if preferred."
            checked={profile.showPrices}
            onChange={(checked) => setProfile({ ...profile, showPrices: checked })}
          />
          <ToggleCard
            id="toggle-home-delivery"
            label="Home Delivery Available"
            description="Display local delivery service card on the Home page."
            checked={profile.homeDelivery}
            onChange={(checked) => setProfile({ ...profile, homeDelivery: checked })}
          />
          <ToggleCard
            id="toggle-bp-check"
            label="BP Check Service"
            description="Show walk-in Blood Pressure monitoring service."
            checked={profile.services.bpCheck}
            onChange={(checked) =>
              setProfile({ ...profile, services: { ...profile.services, bpCheck: checked } })
            }
          />
          <ToggleCard
            id="toggle-sugar-check"
            label="Blood Sugar Check Service"
            description="Show walk-in Blood Sugar screening service."
            checked={profile.services.sugarCheck}
            onChange={(checked) =>
              setProfile({ ...profile, services: { ...profile.services, sugarCheck: checked } })
            }
          />
        </div>

        {profile.homeDelivery && (
          <div>
            <label htmlFor="delivery-area" className="block text-sm font-semibold text-slate-800">
              Home Delivery Area Details
            </label>
            <input
              id="delivery-area"
              type="text"
              value={profile.deliveryArea}
              onChange={(e) => setProfile({ ...profile, deliveryArea: e.target.value })}
              placeholder="e.g. Gomti Nagar & nearby 3 km radius"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>
        )}
      </section>

      {/* Opening Hours */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Opening Hours (7 Days, IST)</h2>
            <p className="text-xs text-slate-500">Used to show live Open / Closed status on the website.</p>
          </div>
          <button
            type="button"
            onClick={handleCopyMondayToAll}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Monday to All
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {DAY_KEYS.map((dayKey) => {
            const day = hours[dayKey];
            return (
              <div
                key={dayKey}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="w-28 text-sm font-semibold text-slate-800">{DAY_LABELS[dayKey]}</span>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={day.closed}
                      onChange={(e) =>
                        setHours({
                          ...hours,
                          [dayKey]: { ...day, closed: e.target.checked },
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-teal-700"
                    />
                    Closed
                  </label>

                  {!day.closed && (
                    <div className="flex items-center gap-2">
                      <label className="sr-only" htmlFor={`open-${dayKey}`}>
                        {DAY_LABELS[dayKey]} open time
                      </label>
                      <input
                        id={`open-${dayKey}`}
                        type="time"
                        value={day.open}
                        onChange={(e) =>
                          setHours({
                            ...hours,
                            [dayKey]: { ...day, open: e.target.value },
                          })
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900"
                      />
                      <span className="text-xs text-slate-500">to</span>
                      <label className="sr-only" htmlFor={`close-${dayKey}`}>
                        {DAY_LABELS[dayKey]} close time
                      </label>
                      <input
                        id={`close-${dayKey}`}
                        type="time"
                        value={day.close}
                        onChange={(e) =>
                          setHours({
                            ...hours,
                            [dayKey]: { ...day, close: e.target.value },
                          })
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="btn-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold shadow-xs"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save All Store Settings'}
        </button>
      </div>
    </form>
  );
}

function ToggleCard({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
        checked ? 'border-brand-soft bg-brand-soft/45' : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
      }`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4.5 w-4.5 shrink-0 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
      />
      <div>
        <span className="block text-sm font-semibold text-slate-900">{label}</span>
        <span className="mt-0.5 block text-xs text-slate-600">{description}</span>
      </div>
    </label>
  );
}
