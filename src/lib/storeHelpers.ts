import { DAY_KEYS, DAY_LABELS, EXPIRY_WARNING_DAYS, WEEKLY_COMPLIANCE_DAYS } from './constants';
import type {
  DayHours,
  DayKey,
  MedicineRecord,
  OpeningHours,
  StockStatus,
} from '../types/pharmacy';

export function computeStockStatus(
  item: Pick<MedicineRecord, 'quantity' | 'statusOverride'>,
  lowStockThreshold: number
): StockStatus {
  if (
    item.statusOverride === 'in_stock' ||
    item.statusOverride === 'low_stock' ||
    item.statusOverride === 'out_of_stock'
  ) {
    return item.statusOverride;
  }
  const qty = Number(item.quantity) || 0;
  if (qty <= 0) return 'out_of_stock';
  if (qty <= Math.max(0, lowStockThreshold)) return 'low_stock';
  return 'in_stock';
}

export function stockStatusLabel(status: StockStatus): string {
  switch (status) {
    case 'in_stock':
      return 'In Stock';
    case 'low_stock':
      return 'Low Stock';
    case 'out_of_stock':
      return 'Out of Stock';
  }
}

export function formatINR(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(input: number | string | undefined | null): string {
  if (!input) return 'Not set';
  const date = typeof input === 'number' ? new Date(input) : parseDateString(input);
  if (!date || Number.isNaN(date.getTime())) return 'Not set';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(timestamp: number | undefined | null): string {
  if (!timestamp) return 'Not updated yet';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'Not updated yet';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

export function parseDateString(dateStr: string): Date | null {
  if (!dateStr) return null;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return new Date(Number(y), Number(m) - 1, Number(d));
  }
  const monthMatch = /^(\d{4})-(\d{2})$/.exec(dateStr.trim());
  if (monthMatch) {
    const [, y, m] = monthMatch;
    // Last day of the expiry month
    return new Date(Number(y), Number(m), 0);
  }
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export type ExpiryState = 'none' | 'expired' | 'expiring_soon' | 'ok';

export function getExpiryInfo(expiryDate: string): {
  state: ExpiryState;
  daysRemaining: number | null;
} {
  if (!expiryDate) return { state: 'none', daysRemaining: null };
  const exp = parseDateString(expiryDate);
  if (!exp) return { state: 'none', daysRemaining: null };
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const expEnd = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate()).getTime();
  const diffDays = Math.ceil((expEnd - startOfToday) / 86_400_000);
  if (diffDays < 0) return { state: 'expired', daysRemaining: diffDays };
  if (diffDays <= EXPIRY_WARNING_DAYS) return { state: 'expiring_soon', daysRemaining: diffDays };
  return { state: 'ok', daysRemaining: diffDays };
}

export function getLicenceValidityState(validTo: string): 'unknown' | 'valid' | 'expiring_soon' | 'expired' {
  if (!validTo) return 'unknown';
  const info = getExpiryInfo(validTo);
  if (info.state === 'none') return 'unknown';
  if (info.state === 'expired') return 'expired';
  if (info.state === 'expiring_soon') return 'expiring_soon';
  return 'valid';
}

export function isStockUpdateOverdue(stockLastUpdated: number): boolean {
  if (!stockLastUpdated) return true;
  const diffDays = (Date.now() - stockLastUpdated) / 86_400_000;
  return diffDays > WEEKLY_COMPLIANCE_DAYS;
}

export function formatTime12h(hhmm: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm || '');
  if (!match) return hhmm || '--:--';
  let hour = Number(match[1]);
  const minute = match[2];
  const suffix = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12 || 12;
  return `${hour}:${minute} ${suffix}`;
}

function toMinutes(hhmm: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm || '');
  if (!match) return -1;
  return Number(match[1]) * 60 + Number(match[2]);
}

function getISTNowParts(now: Date = new Date()): { dayKey: DayKey; prevDayKey: DayKey; minutes: number } {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(now);
  const weekday = (parts.find((p) => p.type === 'weekday')?.value || 'monday').toLowerCase() as DayKey;
  let hour = Number(parts.find((p) => p.type === 'hour')?.value || '0');
  if (hour === 24) hour = 0;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || '0');
  const idx = DAY_KEYS.indexOf(weekday);
  const safeIdx = idx >= 0 ? idx : 0;
  const prevIdx = (safeIdx + 6) % 7;
  return {
    dayKey: DAY_KEYS[safeIdx],
    prevDayKey: DAY_KEYS[prevIdx],
    minutes: hour * 60 + minute,
  };
}

export interface OpenStatus {
  isOpen: boolean;
  todayKey: DayKey;
  todayHours: DayHours;
  label: string;
  detail: string;
}

export function getStoreOpenStatus(hours: OpeningHours, now: Date = new Date()): OpenStatus {
  const { dayKey, prevDayKey, minutes } = getISTNowParts(now);
  const today = hours[dayKey] || { open: '09:00', close: '21:00', closed: false };
  const prev = hours[prevDayKey];

  // Check if yesterday's overnight shift is still open
  if (prev && !prev.closed) {
    const pOpen = toMinutes(prev.open);
    const pClose = toMinutes(prev.close);
    if (pOpen >= 0 && pClose >= 0 && pClose < pOpen && minutes < pClose) {
      return {
        isOpen: true,
        todayKey: dayKey,
        todayHours: today,
        label: 'Open Now',
        detail: `Closes at ${formatTime12h(prev.close)}`,
      };
    }
  }

  if (!today.closed) {
    const openMin = toMinutes(today.open);
    const closeMin = toMinutes(today.close);
    if (openMin >= 0 && closeMin >= 0) {
      if (openMin === closeMin) {
        return {
          isOpen: true,
          todayKey: dayKey,
          todayHours: today,
          label: 'Open 24 Hours',
          detail: 'Open all day',
        };
      }
      if (closeMin > openMin) {
        if (minutes >= openMin && minutes < closeMin) {
          return {
            isOpen: true,
            todayKey: dayKey,
            todayHours: today,
            label: 'Open Now',
            detail: `Closes at ${formatTime12h(today.close)}`,
          };
        }
        if (minutes < openMin) {
          return {
            isOpen: false,
            todayKey: dayKey,
            todayHours: today,
            label: 'Closed Now',
            detail: `Opens today at ${formatTime12h(today.open)}`,
          };
        }
      } else {
        // Overnight shift starting today
        if (minutes >= openMin) {
          return {
            isOpen: true,
            todayKey: dayKey,
            todayHours: today,
            label: 'Open Now',
            detail: `Closes at ${formatTime12h(today.close)}`,
          };
        }
        return {
          isOpen: false,
          todayKey: dayKey,
          todayHours: today,
          label: 'Closed Now',
          detail: `Opens today at ${formatTime12h(today.open)}`,
        };
      }
    }
  }

  // Find next open day
  const startIdx = DAY_KEYS.indexOf(dayKey);
  for (let offset = 1; offset <= 7; offset++) {
    const nextKey = DAY_KEYS[(startIdx + offset) % 7];
    const nextDay = hours[nextKey];
    if (nextDay && !nextDay.closed) {
      const when = offset === 1 ? 'tomorrow' : DAY_LABELS[nextKey];
      return {
        isOpen: false,
        todayKey: dayKey,
        todayHours: today,
        label: 'Closed Now',
        detail: `Opens ${when} at ${formatTime12h(nextDay.open)}`,
      };
    }
  }

  return {
    isOpen: false,
    todayKey: dayKey,
    todayHours: today,
    label: 'Closed',
    detail: 'Hours not set',
  };
}

export function sanitizePhoneHref(phone: string): string {
  const cleaned = (phone || '').replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

export function sanitizeWhatsAppHref(whatsapp: string, storeName?: string): string {
  let digits = (whatsapp || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) digits = `91${digits}`;
  const text = storeName
    ? encodeURIComponent(`Hello ${storeName}, I would like to enquire about medicine availability.`)
    : encodeURIComponent('Hello, I would like to enquire about medicine availability.');
  return `https://wa.me/${digits}?text=${text}`;
}

export function sanitizeSafeUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '';
}

export function sanitizeImageSrc(src: string): string {
  const trimmed = (src || '').trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/webp;base64,')
  ) {
    return trimmed;
  }
  return '';
}

export function buildDirectionsUrl(mapsUrl: string, address: string): string {
  const safe = sanitizeSafeUrl(mapsUrl);
  if (safe) return safe;
  if (address.trim()) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}`;
  }
  return '';
}

export function buildMapEmbedUrl(address: string): string {
  const q = address.trim();
  if (!q) return '';
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}

export function todayISODate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function normalizeHexColor(hex: string, fallback = '#0f766e'): string {
  const trimmed = (hex || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  return fallback;
}
