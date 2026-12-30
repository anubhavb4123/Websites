export type DayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface DayHours {
  open: string; // "HH:MM" 24-hour format
  close: string; // "HH:MM" 24-hour format
  closed: boolean;
}

export type OpeningHours = Record<DayKey, DayHours>;

export interface StoreServices {
  bpCheck: boolean;
  sugarCheck: boolean;
}

export interface StoreProfile {
  name: string;
  tagline: string;
  aboutText?: string;
  logoUrl: string;
  heroImageUrl: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  mapsUrl: string;
  themeColor: string;
  showPrices: boolean;
  homeDelivery: boolean;
  deliveryArea: string;
  services: StoreServices;
}

export interface StoreLicence {
  pharmacyName: string;
  form20: string;
  form21: string;
  holderName: string;
  premisesAddress: string;
  validFrom: string; // YYYY-MM-DD
  validTo: string; // YYYY-MM-DD
  issuingAuthority: string;
}

export interface StorePharmacist {
  name: string;
  registrationNumber: string;
  qualification: string;
  photoUrl: string;
}

export interface StoreMeta {
  stockLastUpdated: number; // Unix ms timestamp
  lowStockThreshold: number;
}

export interface StoreData {
  profile: StoreProfile;
  hours: OpeningHours;
  licence: StoreLicence;
  pharmacist: StorePharmacist;
  meta: StoreMeta;
}

export type StockStatusOverride = '' | 'in_stock' | 'low_stock' | 'out_of_stock';
export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface MedicineRecord {
  name: string;
  genericName: string;
  brand: string;
  manufacturer: string;
  category: string;
  packSize: string;
  mrp: number;
  quantity: number;
  statusOverride: StockStatusOverride;
  batchNumber: string;
  expiryDate: string; // YYYY-MM-DD or ""
  prescriptionRequired: boolean;
  notes: string;
  updatedAt: number; // Unix ms timestamp
}

export interface MedicineItem extends MedicineRecord {
  id: string;
}

export interface RootDatabaseShape {
  store: StoreData;
  inventory: Record<string, MedicineRecord>;
}
