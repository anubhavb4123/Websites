import type { DayKey, OpeningHours, StoreData } from '../types/pharmacy';

export const COMPLIANCE_DISCLAIMER =
  'This website is for information only. Medicines are sold at the store counter as per applicable rules. Prescription medicines require a valid prescription.';

export const DAY_KEYS: DayKey[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

export const DAY_LABELS: Record<DayKey, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

export const MEDICINE_CATEGORIES: string[] = [
  'Fever & Pain Relief',
  'Antibiotics',
  'Cold, Cough & Allergy',
  'Acidity & Digestion',
  'Diabetes Care',
  'Cardiac & BP',
  'Vitamins & Supplements',
  'Dermatology & Skin Care',
  'Eye & Ear Care',
  'Respiratory & Asthma',
  'Pediatric Care',
  'Women & Maternal Care',
  'First Aid & Antiseptics',
  'Medical Devices',
  'Ayurvedic & Herbal',
  'Personal & Hygiene Care',
  'Other',
];

export const THEME_PRESETS: { name: string; hex: string }[] = [
  { name: 'Medical Teal', hex: '#0f766e' },
  { name: 'Pharmacy Emerald', hex: '#047857' },
  { name: 'Clinical Blue', hex: '#1d4ed8' },
  { name: 'Trust Indigo', hex: '#4338ca' },
  { name: 'Care Cyan', hex: '#0e7490' },
  { name: 'Wellness Rose', hex: '#be123c' },
];

export const DEFAULT_HOURS: OpeningHours = {
  monday: { open: '08:00', close: '22:00', closed: false },
  tuesday: { open: '08:00', close: '22:00', closed: false },
  wednesday: { open: '08:00', close: '22:00', closed: false },
  thursday: { open: '08:00', close: '22:00', closed: false },
  friday: { open: '08:00', close: '22:00', closed: false },
  saturday: { open: '08:00', close: '22:00', closed: false },
  sunday: { open: '09:00', close: '21:00', closed: false },
};

export const EMPTY_STORE_DATA: StoreData = {
  profile: {
    name: 'Medical Store',
    tagline: 'Trusted retail pharmacy serving the local community',
    aboutText: '',
    logoUrl: '',
    heroImageUrl: '',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    mapsUrl: '',
    themeColor: '#0f766e',
    showPrices: true,
    homeDelivery: false,
    deliveryArea: '',
    services: {
      bpCheck: false,
      sugarCheck: false,
    },
  },
  hours: DEFAULT_HOURS,
  licence: {
    pharmacyName: '',
    form20: '',
    form21: '',
    holderName: '',
    premisesAddress: '',
    validFrom: '',
    validTo: '',
    issuingAuthority: '',
  },
  pharmacist: {
    name: '',
    registrationNumber: '',
    qualification: '',
    photoUrl: '',
  },
  meta: {
    stockLastUpdated: 0,
    lowStockThreshold: 5,
  },
};

export const EXPIRY_WARNING_DAYS = 90;
export const WEEKLY_COMPLIANCE_DAYS = 7;
export const MAX_IMAGE_DATA_URL_BYTES = 180_000; // ~180 KB safe limit for RTDB
