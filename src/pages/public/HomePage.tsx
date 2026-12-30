import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  ShieldCheck,
  Pill,
  ArrowUpRight,
  ArrowDown,
  UserRoundCheck,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BrandMark } from '../../components/common/BrandMark';
import { OpenStatusBadge } from '../../components/common/StatusBadge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Reveal } from '../../components/common/Reveal';
import {
  buildDirectionsUrl,
  formatDate,
  formatTime12h,
  getStoreOpenStatus,
  sanitizeImageSrc,
  sanitizePhoneHref,
  sanitizeWhatsAppHref,
} from '../../lib/storeHelpers';
import { updateSeo } from '../../lib/seo';
import { DAY_LABELS } from '../../lib/constants';

const DEFAULT_HERO_IMAGE = '/images/hero-editorial.jpg';

export function HomePage() {
  const { store, stats, loading } = useStore();
  const { profile, hours, licence, pharmacist, meta } = store;
  const [heroBroken, setHeroBroken] = useState(false);

  const openStatus = getStoreOpenStatus(hours);
  const callHref = sanitizePhoneHref(profile.phone);
  const waHref = sanitizeWhatsAppHref(profile.whatsapp, profile.name);
  const mapsHref = buildDirectionsUrl(profile.mapsUrl, profile.address);
  const customHeroSrc = sanitizeImageSrc(profile.heroImageUrl);
  const heroSrc = !heroBroken && customHeroSrc ? customHeroSrc : DEFAULT_HERO_IMAGE;

  useEffect(() => {
    updateSeo({
      title: `${profile.name} — Retail Medical Store & Medicine Stock`,
      description:
        profile.tagline ||
        `${profile.name}: View drug licence details, appointed pharmacist credentials, opening hours, and weekly updated medicine stock.`,
      image: customHeroSrc || profile.logoUrl,
    });
  }, [profile.name, profile.tagline, profile.logoUrl, customHeroSrc]);

  if (loading) {
    return <LoadingSpinner label="Loading store information..." />;
  }

  const todaySchedule = openStatus.todayHours.closed
    ? 'Closed today'
    : `${formatTime12h(openStatus.todayHours.open)} – ${formatTime12h(openStatus.todayHours.close)}`;

  const servicesList = [
    profile.homeDelivery && {
      code: 'A',
      title: 'Local Home Delivery',
      description:
        profile.deliveryArea ||
        'Available within nearby local area. Call the store to check counter eligibility.',
      tag: 'Phone verified',
    },
    profile.services.bpCheck && {
      code: 'B',
      title: 'Blood Pressure Check',
      description:
        'Walk-in blood pressure monitoring at the pharmacy counter during open hours.',
      tag: 'Walk-in',
    },
    profile.services.sugarCheck && {
      code: 'C',
      title: 'Blood Sugar Screening',
      description:
        'Quick point-of-care glucose check performed at our store counter.',
      tag: 'Counter care',
    },
  ].filter((item): item is { code: string; title: string; description: string; tag: string } =>
    Boolean(item)
  );

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Editorial Studio Hero — phone-first full-bleed & flagship desktop composition */}
      <section className="relative -mx-3.5 -mt-4 overflow-hidden rounded-b-[2rem] border-b border-slate-300/60 bg-[#dde3e5] shadow-[0_20px_50px_-24px_rgba(15,23,42,0.28)] sm:mx-0 sm:mt-0 sm:rounded-3xl sm:border sm:border-slate-200/80">
        {/* Desktop Full-Bleed Background Portrait */}
        <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
          <img
            src={heroSrc}
            alt=""
            onError={() => setHeroBroken(true)}
            className="animate-ken-burns h-full w-full object-cover object-[right_18%]"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(235,239,241,0.88) 0%, rgba(235,239,241,0.72) 40%, rgba(235,239,241,0.18) 60%, rgba(235,239,241,0) 74%)',
            }}
          />
        </div>

        {/* Mobile / Tablet Editorial Top Visual Band */}
        <div className="relative h-56 w-full overflow-hidden sm:h-68 lg:hidden" aria-hidden="true">
          <img
            src={heroSrc}
            alt=""
            onError={() => setHeroBroken(true)}
            className="animate-ken-burns h-full w-full object-cover object-[84%_10%]"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(221,227,229,0.22) 0%, rgba(221,227,229,0.12) 48%, rgba(221,227,229,0.92) 90%, #dde3e5 100%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(221,227,229,0.82) 0%, rgba(221,227,229,0.35) 38%, rgba(221,227,229,0) 64%)',
            }}
          />

          <div className="animate-hero-up absolute top-4 left-4 flex flex-col items-start gap-2">
            <div className="rounded-xl bg-white p-0.5 shadow-sm ring-1 ring-slate-200/80">
              <BrandMark logoUrl={profile.logoUrl} storeName={profile.name} size="sm" />
            </div>
            <OpenStatusBadge isOpen={openStatus.isOpen} label={openStatus.label} />
            <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-slate-700 backdrop-blur-xs">
              <Clock className="text-brand h-3 w-3 shrink-0" aria-hidden="true" />
              {todaySchedule}
            </span>
          </div>
        </div>

        {/* Hero Foreground Content */}
        <div className="relative -mt-6 flex flex-col justify-between px-4 pb-6 sm:mt-0 sm:px-9 sm:pb-9 lg:min-h-[540px] lg:w-[62%] lg:p-12">
          <div className="animate-hero-up hidden flex-wrap items-center gap-3 lg:flex">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-white p-0.5 shadow-xs ring-1 ring-slate-200/80">
                <BrandMark logoUrl={profile.logoUrl} storeName={profile.name} size="sm" />
              </div>
              <OpenStatusBadge isOpen={openStatus.isOpen} label={openStatus.label} />
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Clock className="text-brand h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {DAY_LABELS[openStatus.todayKey]}: {todaySchedule}
            </span>
          </div>

          <div className="mb-6 lg:my-10">
            <p className="animate-hero-up-delay-1 text-brand inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase sm:text-xs">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Licensed Retail Pharmacy
            </p>

            <h1 className="animate-hero-up-delay-1 mt-1.5 text-[1.95rem] font-bold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl lg:mt-2 lg:text-[3.35rem] lg:leading-[1.06]">
              {profile.name}
            </h1>

            {profile.tagline && (
              <p className="animate-hero-up-delay-2 mt-2.5 max-w-md text-[13.5px] leading-relaxed text-slate-700 sm:mt-3.5 sm:text-base">
                {profile.tagline}
              </p>
            )}

            <div className="animate-hero-up-delay-3 mt-5 space-y-2.5 sm:mt-6 sm:flex sm:flex-wrap sm:items-center sm:space-y-0 sm:gap-2.5">
              {callHref ? (
                <a
                  href={callHref}
                  className="btn-brand flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold shadow-sm sm:min-h-11 sm:w-auto"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Call Store
                </a>
              ) : (
                <Link
                  to="/about"
                  className="btn-brand flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold shadow-sm sm:min-h-11 sm:w-auto"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Contact Store
                </Link>
              )}

              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-2.5">
                {waHref ? (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-emerald-100/95 px-4 text-sm font-semibold text-emerald-950 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:bg-emerald-200/90 active:scale-[0.98] sm:px-5"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    WhatsApp
                  </a>
                ) : (
                  <Link
                    to="/stock"
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-emerald-100/95 px-4 text-sm font-semibold text-emerald-950 shadow-xs transition hover:bg-emerald-200/90 active:scale-[0.98] sm:px-5"
                  >
                    <Pill className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Stock
                  </Link>
                )}

                {mapsHref ? (
                  <a
                    href={mapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-slate-300/90 bg-white/90 px-4 text-sm font-semibold text-slate-800 backdrop-blur-xs transition duration-200 hover:-translate-y-0.5 hover:bg-white active:scale-[0.98]"
                  >
                    <MapPin className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
                    Directions
                  </a>
                ) : (
                  <Link
                    to="/compliance"
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-slate-300/90 bg-white/90 px-4 text-sm font-semibold text-slate-800 backdrop-blur-xs transition hover:bg-white active:scale-[0.98]"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
                    Licence
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Minimalist Editorial Stat Counters */}
          <div className="animate-hero-up-delay-3 grid grid-cols-3 gap-2 border-t border-slate-900/10 pt-4 sm:flex sm:flex-wrap sm:items-end sm:gap-x-9 sm:gap-y-4 sm:pt-5">
            <div>
              <p className="text-2xl font-bold tracking-tight text-slate-950 sm:text-4xl sm:font-semibold">
                {stats.total}
              </p>
              <p className="mt-0.5 text-[11px] font-medium leading-tight text-slate-600 sm:text-xs">
                Medicines listed
              </p>
            </div>

            <div className="border-l border-slate-900/10 pl-3 sm:border-l-0 sm:pl-0">
              <p className="text-2xl font-bold tracking-tight text-slate-950 sm:text-4xl sm:font-semibold">
                {stats.inStock}
              </p>
              <p className="mt-0.5 text-[11px] font-medium leading-tight text-slate-600 sm:text-xs">
                In stock now
              </p>
            </div>

            <div className="min-w-0 border-l border-slate-900/10 pl-3 sm:border-l-0 sm:pl-0">
              <p className="truncate text-[11px] font-bold text-slate-900 sm:text-xs">
                {meta.stockLastUpdated ? formatDate(meta.stockLastUpdated) : pharmacist.name || 'Counter Only'}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-600 sm:text-xs">
                {meta.stockLastUpdated
                  ? 'Stock updated'
                  : pharmacist.registrationNumber || 'Licensed store'}
              </p>
            </div>
          </div>
        </div>

        <a
          href="#explore-sections"
          className="animate-float-slow absolute right-6 bottom-5 hidden items-center gap-1.5 rounded-full bg-slate-900/65 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-slate-900/80 lg:inline-flex"
        >
          <span>Explore</span>
          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </section>

      {/* 1. Architectural Hairline Split Index (no boxy icon cards!) */}
      <Reveal>
        <section
          id="explore-sections"
          className="scroll-mt-24 border-y border-slate-900/15"
        >
          <div className="grid divide-y divide-slate-900/15 md:grid-cols-2 md:divide-x md:divide-y-0">
            <Link
              to="/stock"
              className="group flex flex-col justify-between gap-8 py-8 transition duration-200 hover:bg-white/65 active:bg-white/80 sm:px-6 sm:py-10 md:pr-10 md:pl-2"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="font-mono text-xs font-semibold tracking-widest text-slate-400">
                  01 / INVENTORY
                </span>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-900/20 text-slate-900 transition duration-300 group-hover:rotate-45 group-hover:border-transparent group-hover:bg-[var(--color-primary)] group-hover:text-[var(--color-primary-contrast)]">
                  <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  Medicine Stock List
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
                  Search by brand, medicine name, or generic salt before visiting our counter.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs font-medium text-slate-700">
                <span>{stats.total} listed</span>
                <span className="text-slate-300">•</span>
                <span className="text-emerald-800">{stats.inStock} in stock</span>
                {meta.stockLastUpdated > 0 && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span>Updated {formatDate(meta.stockLastUpdated)}</span>
                  </>
                )}
              </div>
            </Link>

            <Link
              to="/compliance"
              className="group flex flex-col justify-between gap-8 py-8 transition duration-200 hover:bg-white/65 active:bg-white/80 sm:px-6 sm:py-10 md:pr-2 md:pl-10"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="font-mono text-xs font-semibold tracking-widest text-slate-400">
                  02 / DISCLOSURE
                </span>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-900/20 text-slate-900 transition duration-300 group-hover:rotate-45 group-hover:border-transparent group-hover:bg-[var(--color-primary)] group-hover:text-[var(--color-primary-contrast)]">
                  <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  Licence &amp; Pharmacist
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
                  Printable Form 20 / Form 21 licence details, validity dates, and registered pharmacist record.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs font-medium text-slate-700">
                <span>{licence.form20 ? `Form 20: ${licence.form20}` : 'Licence record'}</span>
                {pharmacist.registrationNumber && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span>{pharmacist.registrationNumber}</span>
                  </>
                )}
              </div>
            </Link>
          </div>
        </section>
      </Reveal>

      {/* 2. Ruled Editorial Services Ledger (asymmetric split, zero box-grid clutter) */}
      {servicesList.length > 0 && (
        <section className="grid gap-6 lg:grid-cols-12 lg:gap-12">
          <Reveal className="lg:col-span-4">
            <p className="text-brand font-mono text-xs font-bold tracking-widest uppercase">
              At The Counter
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Care &amp; everyday services
            </h2>
            <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-slate-600">
              Practical health checks and local support available during store opening hours.
            </p>
            <Link
              to="/about"
              className="text-brand mt-4 inline-flex items-center gap-1.5 text-sm font-bold hover:underline"
            >
              See full 7-day hours
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Reveal>

          <div className="border-t border-slate-900/15 lg:col-span-8">
            {servicesList.map((service, idx) => (
              <Reveal key={service.code} delay={idx * 70}>
                <div className="group relative flex flex-col gap-3 border-b border-slate-900/15 py-5 transition-colors hover:bg-white/60 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-4 sm:py-6">
                  {/* Animated subtle left accent line on hover */}
                  <span
                    className="absolute top-0 bottom-0 left-0 w-0.5 origin-top scale-y-0 transition-transform duration-300 group-hover:scale-y-100"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                    aria-hidden="true"
                  />

                  <div className="flex items-start gap-4 sm:gap-6">
                    <span className="font-mono text-xs font-bold text-slate-400 pt-1">
                      0{idx + 1}
                    </span>
                    <div>
                      <h3 className="text-lg font-bold tracking-tight text-slate-950">
                        {service.title}
                      </h3>
                      <p className="mt-1 max-w-lg text-sm leading-relaxed text-slate-600">
                        {service.description}
                      </p>
                    </div>
                  </div>

                  <span className="ml-8 w-fit shrink-0 rounded-full border border-slate-900/15 bg-white/80 px-3 py-1 font-mono text-[11px] font-semibold tracking-wide text-slate-700 uppercase sm:ml-0">
                    {service.tag}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* 3. High-Contrast Dark Ink Statutory Dossier Strip */}
      <Reveal>
        <section className="relative overflow-hidden rounded-3xl bg-slate-950 px-6 py-8 text-white shadow-xl sm:px-10 sm:py-10">
          {/* Subtle giant typographic cross watermark */}
          <div
            className="pointer-events-none absolute -right-10 -bottom-16 select-none text-[180px] leading-none font-black text-white/[0.04]"
            aria-hidden="true"
          >
            +
          </div>

          <div className="relative grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="space-y-6 lg:col-span-8">
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-widest text-teal-300 uppercase">
                  UP FSDA Public Record
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
                  Official Licence Dossier
                </h2>
              </div>

              <div className="grid gap-4 border-t border-white/15 pt-5 sm:grid-cols-3">
                <div>
                  <p className="font-mono text-[10px] tracking-widest text-slate-400 uppercase">
                    Form 20 Licence
                  </p>
                  <p className="mt-1 break-words font-mono text-sm font-semibold text-white">
                    {licence.form20 || 'Not set'}
                  </p>
                </div>

                <div>
                  <p className="font-mono text-[10px] tracking-widest text-slate-400 uppercase">
                    Form 21 Licence
                  </p>
                  <p className="mt-1 break-words font-mono text-sm font-semibold text-white">
                    {licence.form21 || 'Not set'}
                  </p>
                </div>

                <div>
                  <p className="font-mono text-[10px] tracking-widest text-slate-400 uppercase">
                    Appointed Pharmacist
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                    <UserRoundCheck className="h-3.5 w-3.5 shrink-0 text-teal-300" aria-hidden="true" />
                    <span>{pharmacist.name || 'Not set'}</span>
                  </p>
                  {pharmacist.registrationNumber && (
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      {pharmacist.registrationNumber}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:items-end lg:text-right">
              <Link
                to="/compliance"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-slate-950 transition duration-200 hover:-translate-y-0.5 hover:bg-teal-50 active:scale-[0.98] sm:w-auto"
              >
                Open Printable Sheet
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {profile.address && (
                <p className="max-w-xs text-xs leading-relaxed text-slate-400">{profile.address}</p>
              )}
            </div>
          </div>
        </section>
      </Reveal>

      {/* 4. Daylight-Legible Visit & Direct Phone Strip (zero card chrome!) */}
      {(profile.phone || profile.address) && (
        <Reveal>
          <section className="grid gap-6 border-t border-slate-900/15 pt-8 sm:grid-cols-2 sm:items-end">
            <div>
              <p className="font-mono text-xs font-semibold tracking-widest text-slate-400 uppercase">
                Counter Enquiry
              </p>
              {callHref ? (
                <a
                  href={callHref}
                  className="text-brand mt-1.5 block text-2xl font-bold tracking-tight hover:underline sm:text-3xl"
                >
                  {profile.phone}
                </a>
              ) : (
                <p className="mt-1.5 text-lg font-bold text-slate-900">{profile.name}</p>
              )}
              <p className="mt-1 text-xs text-slate-600">
                {openStatus.label} • {DAY_LABELS[openStatus.todayKey]}: {todaySchedule}
              </p>
            </div>

            <div className="sm:text-right">
              <p className="font-mono text-xs font-semibold tracking-widest text-slate-400 uppercase">
                Visit Store
              </p>
              {profile.address && (
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700 sm:ml-auto sm:max-w-md">
                  {profile.address}
                </p>
              )}
              {mapsHref && (
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand mt-2 inline-flex items-center gap-1 text-xs font-bold hover:underline"
                >
                  Open Google Maps Directions
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </section>
        </Reveal>
      )}
    </div>
  );
}
