import { useEffect } from 'react';
import { Phone, MessageCircle, Mail, ArrowUpRight, Clock } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { OpenStatusBadge } from '../../components/common/StatusBadge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Reveal } from '../../components/common/Reveal';
import { DAY_KEYS, DAY_LABELS } from '../../lib/constants';
import {
  buildDirectionsUrl,
  buildMapEmbedUrl,
  formatTime12h,
  getStoreOpenStatus,
  sanitizePhoneHref,
  sanitizeWhatsAppHref,
} from '../../lib/storeHelpers';
import { updateSeo } from '../../lib/seo';

export function AboutPage() {
  const { store, loading } = useStore();
  const { profile, hours, licence } = store;

  const openStatus = getStoreOpenStatus(hours);
  const callHref = sanitizePhoneHref(profile.phone);
  const waHref = sanitizeWhatsAppHref(profile.whatsapp, profile.name);
  const mapsHref = buildDirectionsUrl(profile.mapsUrl, profile.address);
  const mapEmbedUrl = buildMapEmbedUrl(profile.address);

  useEffect(() => {
    updateSeo({
      title: `About & Contact — ${profile.name}`,
      description: `Store address, phone, WhatsApp, email, directions, and 7-day opening hours for ${profile.name}.`,
    });
  }, [profile.name]);

  if (loading) {
    return <LoadingSpinner label="Loading contact details..." />;
  }

  const fallbackAbout = `${profile.name} is a licensed retail medical store${
    profile.address ? ` located at ${profile.address}` : ''
  }. We provide genuine medicines and healthcare essentials at our store counter${
    licence.holderName ? ` under the proprietorship of ${licence.holderName}` : ''
  }. Please visit us with a valid prescription for prescription-only medicines.`;

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Open Editorial Header */}
      <header className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-[#e6ecee] px-6 py-8 sm:px-10 sm:py-12">
        <img
          src="/images/bg-wellness.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="relative max-w-2xl">
          <p className="text-brand font-mono text-xs font-bold tracking-widest uppercase">
            Visit Or Reach Us
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            About &amp; Contact
          </h1>
          <p className="mt-4 border-l-2 border-[var(--color-primary)] pl-4 text-sm leading-relaxed whitespace-pre-line text-slate-800 sm:text-base">
            {profile.aboutText?.trim() || fallbackAbout}
          </p>
        </div>
      </header>

      {/* Architectural Hairline Split: Direct Contact Ledger + 7-Day Timetable */}
      <Reveal>
        <div className="grid gap-10 border-t border-slate-900/15 pt-8 lg:grid-cols-12 lg:gap-12">
          {/* Contact Ledger */}
          <section className="lg:col-span-6">
            <h2 className="font-mono text-xs font-bold tracking-widest text-slate-400 uppercase">
              Direct Contact
            </h2>

            <dl className="mt-4 divide-y divide-slate-900/12 border-y border-slate-900/12">
              {profile.phone && (
                <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between">
                  <dt className="text-xs font-semibold text-slate-500 uppercase">Phone</dt>
                  <dd>
                    <a
                      href={callHref}
                      className="text-brand text-xl font-bold tracking-tight hover:underline"
                    >
                      {profile.phone}
                    </a>
                  </dd>
                </div>
              )}

              {profile.whatsapp && (
                <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between">
                  <dt className="text-xs font-semibold text-slate-500 uppercase">WhatsApp</dt>
                  <dd>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-lg font-bold text-emerald-800 hover:underline"
                    >
                      {profile.whatsapp}
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </dd>
                </div>
              )}

              {profile.email && (
                <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between">
                  <dt className="text-xs font-semibold text-slate-500 uppercase">Email</dt>
                  <dd className="min-w-0">
                    <a
                      href={`mailto:${profile.email}`}
                      className="inline-flex items-center gap-1.5 break-all text-sm font-semibold text-slate-900 hover:underline"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                      {profile.email}
                    </a>
                  </dd>
                </div>
              )}

              {profile.address && (
                <div className="py-4">
                  <dt className="text-xs font-semibold text-slate-500 uppercase">Store Address</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-slate-800">{profile.address}</dd>
                </div>
              )}
            </dl>

            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap">
              {callHref && (
                <a
                  href={callHref}
                  className="btn-brand inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold sm:min-h-11 sm:w-auto"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Call Store
                </a>
              )}
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-emerald-100 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-200 sm:w-auto"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp
                </a>
              )}
              {mapsHref && (
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-slate-900/20 bg-white px-5 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 sm:w-auto"
                >
                  Directions
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </section>

          {/* 7-Day Opening Hours Timetable */}
          <section className="lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 font-mono text-xs font-bold tracking-widest text-slate-400 uppercase">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Weekly Schedule (IST)
              </h2>
              <OpenStatusBadge isOpen={openStatus.isOpen} label={openStatus.label} />
            </div>

            <ul className="mt-4 divide-y divide-slate-900/12 border-y border-slate-900/12">
              {DAY_KEYS.map((dayKey) => {
                const day = hours[dayKey];
                const isToday = dayKey === openStatus.todayKey;
                return (
                  <li
                    key={dayKey}
                    className={`flex items-center justify-between gap-3 py-3 text-xs sm:text-sm ${
                      isToday ? 'font-bold text-slate-950' : 'text-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {isToday && (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: 'var(--color-primary)' }}
                          aria-hidden="true"
                        />
                      )}
                      <span>{DAY_LABELS[dayKey]}</span>
                      {isToday && (
                        <span className="text-brand font-mono text-[10px] font-bold uppercase">
                          Today
                        </span>
                      )}
                    </span>
                    <span
                      className={`font-mono whitespace-nowrap ${
                        day.closed ? 'font-semibold text-red-700' : ''
                      }`}
                    >
                      {day.closed
                        ? 'Closed'
                        : `${formatTime12h(day.open)} – ${formatTime12h(day.close)}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </Reveal>

      {/* Lazy-Loaded Map Frame */}
      {mapEmbedUrl && (
        <Reveal>
          <section className="overflow-hidden rounded-3xl border border-slate-900/15 bg-white">
            <div className="flex items-center justify-between border-b border-slate-900/10 px-5 py-3.5">
              <h2 className="font-mono text-xs font-bold tracking-widest text-slate-500 uppercase">
                Location Map
              </h2>
              {mapsHref && (
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand inline-flex items-center gap-1 text-xs font-bold hover:underline"
                >
                  Open in Google Maps
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
            <iframe
              title={`Map showing ${profile.name}`}
              src={mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-60 w-full border-0 sm:h-80"
            />
          </section>
        </Reveal>
      )}
    </div>
  );
}
