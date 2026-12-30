import React from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Phone,
  MessageCircle,
  MapPin,
  Pill,
  ShieldCheck,
  Info,
  Home,
  QrCode,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BrandMark } from '../common/BrandMark';
import { COMPLIANCE_DISCLAIMER } from '../../lib/constants';
import {
  buildDirectionsUrl,
  formatDate,
  sanitizePhoneHref,
  sanitizeWhatsAppHref,
} from '../../lib/storeHelpers';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/compliance', label: 'Licence & Pharmacist', end: false },
  { to: '/stock', label: 'Medicine Stock', end: false },
  { to: '/about', label: 'About & Contact', end: false },
];

export function PublicLayout() {
  const { store, error } = useStore();
  const { profile, licence, meta } = store;
  const location = useLocation();

  const callHref = sanitizePhoneHref(profile.phone);
  const waHref = sanitizeWhatsAppHref(profile.whatsapp, profile.name);
  const mapsHref = buildDirectionsUrl(profile.mapsUrl, profile.address);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-slate-50 text-slate-900">
      {/* Clean Architectural Background Canvas (hidden on print) */}
      <div className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#f6f7f6]" aria-hidden="true">
        <img
          src="/images/bg-wellness.jpg"
          alt=""
          className="h-full w-full object-cover opacity-30"
        />
      </div>

      {/* Error Banner */}
      {error && (
        <div className="no-print border-b border-red-200 bg-red-50 px-4 py-2 text-center text-xs font-medium text-red-900">
          Unable to sync live store data: {error}
        </div>
      )}

      {/* Sticky Header with Slim Animated Brand Accent (single compact row on phone!) */}
      <header className="no-print glass-surface sticky top-0 z-40 border-b border-slate-200/80 shadow-[0_4px_20px_-14px_rgba(15,23,42,0.18)]">
        <div className="animate-brand-gradient h-1 w-full" aria-hidden="true" />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2.5 px-3.5 py-2 sm:gap-3 sm:px-6 sm:py-2.5">
          <Link to="/" className="flex min-w-0 items-center gap-2 focus:outline-none sm:gap-2.5">
            <BrandMark logoUrl={profile.logoUrl} storeName={profile.name} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-[14px] font-bold leading-tight text-slate-900 sm:text-base">
                {profile.name}
              </p>
              {licence.form20 && (
                <p className="hidden truncate text-[11px] font-medium text-slate-500 sm:block">
                  DL No.: {licence.form20}
                </p>
              )}
            </div>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-brand-soft text-brand'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {callHref ? (
            <a
              href={callHref}
              className="btn-brand inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold shadow-xs sm:min-h-10 sm:rounded-xl sm:text-sm"
              aria-label={`Call ${profile.name}`}
            >
              <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              <span>Call</span>
            </a>
          ) : (
            <Link
              to="/about"
              className="btn-brand inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold shadow-xs sm:min-h-10 sm:rounded-xl sm:text-sm"
            >
              <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              <span>Contact</span>
            </Link>
          )}
        </div>
      </header>

      {/* Non-Sticky Compact Mobile Tab Strip (frees vertical viewport space while scrolling!) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print border-b border-slate-200/80 bg-white/95 backdrop-blur-sm md:hidden"
      >
        <div className="flex">
          <MobileTopTab to="/" icon={Home} label="Home" end />
          <MobileTopTab to="/compliance" icon={ShieldCheck} label="Licence" />
          <MobileTopTab to="/stock" icon={Pill} label="Stock" />
          <MobileTopTab to="/about" icon={Info} label="Contact" />
        </div>
      </nav>

      {/* Main Content with Smooth Route Entrance */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-4 pb-24 sm:px-6 sm:py-6 md:py-8 md:pb-12">
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>

      {/* Footer with Mandatory Compliance Disclaimer */}
      <footer className="no-print border-t border-slate-200/80 bg-white/90 backdrop-blur-sm pb-20 md:pb-0">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 sm:text-sm">
            <strong className="font-semibold text-slate-900">Important Notice: </strong>
            {COMPLIANCE_DISCLAIMER}
          </div>

          <div className="mt-6 flex flex-col gap-4 border-t border-slate-100 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-semibold text-slate-700">{profile.name}</p>
              {meta.stockLastUpdated > 0 && (
                <p>Medicine stock last updated on: {formatDate(meta.stockLastUpdated)}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 font-medium">
              <Link to="/compliance" className="hover:text-slate-900">
                Licence &amp; Pharmacist
              </Link>
              <Link to="/stock" className="hover:text-slate-900">
                Medicine Stock
              </Link>
              <Link to="/qr" className="inline-flex items-center gap-1 hover:text-slate-900">
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                QR Poster
              </Link>
              <Link to="/admin" className="text-slate-400 hover:text-slate-700">
                Admin Login
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Sticky Bottom Action Dock on Mobile (thumb-optimized!) */}
      <nav
        aria-label="Quick actions"
        className="no-print pb-safe glass-surface fixed right-0 bottom-0 left-0 z-40 grid grid-cols-4 border-t border-slate-200/90 shadow-[0_-6px_24px_-6px_rgba(15,23,42,0.12)] md:hidden"
      >
        <MobileBottomAction
          href={callHref || undefined}
          to={callHref ? undefined : '/about'}
          icon={Phone}
          label="Call"
          variant="primary"
        />
        <MobileBottomAction
          href={waHref || undefined}
          to={waHref ? undefined : '/about'}
          icon={MessageCircle}
          label="WhatsApp"
          variant="whatsapp"
          external={Boolean(waHref)}
        />
        <MobileBottomAction to="/stock" icon={Pill} label="Stock" />
        <MobileBottomAction
          href={mapsHref || undefined}
          to={mapsHref ? undefined : '/about'}
          icon={MapPin}
          label="Directions"
          external={Boolean(mapsHref)}
        />
      </nav>
    </div>
  );
}

function MobileTopTab({
  to,
  icon: Icon,
  label,
  end = false,
}: {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  end?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex min-h-11 flex-1 items-center justify-center gap-1.5 border-b-2 px-1 py-2 text-xs font-semibold transition active:bg-slate-100 ${
          isActive
            ? 'border-brand text-brand bg-brand-soft/60'
            : 'border-transparent text-slate-600'
        }`
      }
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </NavLink>
  );
}

function MobileBottomAction({
  href,
  to,
  icon: Icon,
  label,
  external = false,
  variant = 'default',
}: {
  href?: string;
  to?: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  external?: boolean;
  variant?: 'default' | 'primary' | 'whatsapp';
}) {
  const iconWrap =
    variant === 'primary'
      ? 'bg-brand text-white shadow-xs'
      : variant === 'whatsapp'
        ? 'bg-emerald-100 text-emerald-800'
        : 'bg-slate-100 text-slate-700';
  const labelCls =
    variant === 'primary'
      ? 'text-brand font-bold'
      : variant === 'whatsapp'
        ? 'text-emerald-900 font-semibold'
        : 'text-slate-700 font-semibold';

  const cls =
    'flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] transition active:scale-95';

  const inner = (
    <>
      <span className={`flex h-7 w-11 items-center justify-center rounded-full ${iconWrap}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className={labelCls}>{label}</span>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        className={cls}
      >
        {inner}
      </a>
    );
  }

  return (
    <Link to={to || '/'} className={cls}>
      {inner}
    </Link>
  );
}
