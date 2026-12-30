import {
  onValue,
  push,
  ref,
  remove,
  set,
  update,
  type Database,
  type Unsubscribe,
} from 'firebase/database';
import { db, isLocalDevSandbox } from './firebase';
import { DEFAULT_HOURS, EMPTY_STORE_DATA } from './constants';
import { buildSeedDatabase } from './seedData';
import type {
  MedicineItem,
  MedicineRecord,
  OpeningHours,
  StockStatusOverride,
  StoreData,
  StoreLicence,
  StoreMeta,
  StorePharmacist,
  StoreProfile,
} from '../types/pharmacy';

function requireDb(): Database {
  if (!db) {
    throw new Error('Unable to connect to the database right now. Please try again later.');
  }
  return db;
}

// Local-only in-memory store used strictly when running `vite dev` without Firebase credentials.
// Completely dead-code eliminated in production builds because isLocalDevSandbox is constant false.
let devStoreState: StoreData | null = null;
let devInventoryState: Record<string, MedicineRecord> | null = null;
const devStoreListeners = new Set<(store: StoreData, isEmpty: boolean) => void>();
const devInventoryListeners = new Set<(items: MedicineItem[]) => void>();
let devSeq = 100;

function ensureDevState(): { store: StoreData; inventory: Record<string, MedicineRecord> } {
  if (!devStoreState || !devInventoryState) {
    const seed = buildSeedDatabase();
    devStoreState = seed.store;
    devInventoryState = seed.inventory;
  }
  return { store: devStoreState, inventory: devInventoryState };
}

function notifyDevStore(): void {
  const { store } = ensureDevState();
  const snapshot = normalizeStoreData(store);
  devStoreListeners.forEach((cb) => cb(snapshot, false));
}

function notifyDevInventory(): void {
  const { inventory } = ensureDevState();
  const list = normalizeInventoryMap(inventory);
  devInventoryListeners.forEach((cb) => cb(list));
}

export function normalizeStoreData(raw: Partial<StoreData> | null | undefined): StoreData {
  const rawProfile = (raw?.profile || {}) as Partial<StoreProfile>;
  const rawServices = (rawProfile.services || {}) as Partial<StoreProfile['services']>;
  const rawHours = (raw?.hours || {}) as Partial<OpeningHours>;
  const rawLicence = (raw?.licence || {}) as Partial<StoreLicence>;
  const rawPharmacist = (raw?.pharmacist || {}) as Partial<StorePharmacist>;
  const rawMeta = (raw?.meta || {}) as Partial<StoreMeta>;

  const mergedHours: OpeningHours = { ...DEFAULT_HOURS };
  for (const key of Object.keys(DEFAULT_HOURS) as (keyof OpeningHours)[]) {
    if (rawHours[key]) {
      mergedHours[key] = {
        open: typeof rawHours[key]?.open === 'string' ? rawHours[key].open : DEFAULT_HOURS[key].open,
        close: typeof rawHours[key]?.close === 'string' ? rawHours[key].close : DEFAULT_HOURS[key].close,
        closed: Boolean(rawHours[key]?.closed),
      };
    }
  }

  return {
    profile: {
      name: typeof rawProfile.name === 'string' && rawProfile.name ? rawProfile.name : EMPTY_STORE_DATA.profile.name,
      tagline: typeof rawProfile.tagline === 'string' ? rawProfile.tagline : '',
      aboutText: typeof rawProfile.aboutText === 'string' ? rawProfile.aboutText : '',
      logoUrl: typeof rawProfile.logoUrl === 'string' ? rawProfile.logoUrl : '',
      heroImageUrl: typeof rawProfile.heroImageUrl === 'string' ? rawProfile.heroImageUrl : '',
      phone: typeof rawProfile.phone === 'string' ? rawProfile.phone : '',
      whatsapp: typeof rawProfile.whatsapp === 'string' ? rawProfile.whatsapp : '',
      email: typeof rawProfile.email === 'string' ? rawProfile.email : '',
      address: typeof rawProfile.address === 'string' ? rawProfile.address : '',
      mapsUrl: typeof rawProfile.mapsUrl === 'string' ? rawProfile.mapsUrl : '',
      themeColor: typeof rawProfile.themeColor === 'string' ? rawProfile.themeColor : '#0f766e',
      showPrices: typeof rawProfile.showPrices === 'boolean' ? rawProfile.showPrices : true,
      homeDelivery: Boolean(rawProfile.homeDelivery),
      deliveryArea: typeof rawProfile.deliveryArea === 'string' ? rawProfile.deliveryArea : '',
      services: {
        bpCheck: Boolean(rawServices.bpCheck),
        sugarCheck: Boolean(rawServices.sugarCheck),
      },
    },
    hours: mergedHours,
    licence: {
      pharmacyName: typeof rawLicence.pharmacyName === 'string' ? rawLicence.pharmacyName : '',
      form20: typeof rawLicence.form20 === 'string' ? rawLicence.form20 : '',
      form21: typeof rawLicence.form21 === 'string' ? rawLicence.form21 : '',
      holderName: typeof rawLicence.holderName === 'string' ? rawLicence.holderName : '',
      premisesAddress: typeof rawLicence.premisesAddress === 'string' ? rawLicence.premisesAddress : '',
      validFrom: typeof rawLicence.validFrom === 'string' ? rawLicence.validFrom : '',
      validTo: typeof rawLicence.validTo === 'string' ? rawLicence.validTo : '',
      issuingAuthority: typeof rawLicence.issuingAuthority === 'string' ? rawLicence.issuingAuthority : '',
    },
    pharmacist: {
      name: typeof rawPharmacist.name === 'string' ? rawPharmacist.name : '',
      registrationNumber:
        typeof rawPharmacist.registrationNumber === 'string' ? rawPharmacist.registrationNumber : '',
      qualification: typeof rawPharmacist.qualification === 'string' ? rawPharmacist.qualification : '',
      photoUrl: typeof rawPharmacist.photoUrl === 'string' ? rawPharmacist.photoUrl : '',
    },
    meta: {
      stockLastUpdated: typeof rawMeta.stockLastUpdated === 'number' ? rawMeta.stockLastUpdated : 0,
      lowStockThreshold:
        typeof rawMeta.lowStockThreshold === 'number' && rawMeta.lowStockThreshold >= 0
          ? rawMeta.lowStockThreshold
          : 5,
    },
  };
}

function normalizeStatusOverride(val: unknown): StockStatusOverride {
  if (val === 'in_stock' || val === 'low_stock' || val === 'out_of_stock') return val;
  return '';
}

export function normalizeInventoryMap(raw: Record<string, Partial<MedicineRecord>> | null | undefined): MedicineItem[] {
  if (!raw || typeof raw !== 'object') return [];
  const items: MedicineItem[] = [];
  for (const [id, entry] of Object.entries(raw)) {
    if (!entry || typeof entry !== 'object') continue;
    const name = typeof entry.name === 'string' ? entry.name.trim() : '';
    if (!name) continue;
    items.push({
      id,
      name,
      genericName: typeof entry.genericName === 'string' ? entry.genericName : '',
      brand: typeof entry.brand === 'string' ? entry.brand : '',
      manufacturer: typeof entry.manufacturer === 'string' ? entry.manufacturer : '',
      category: typeof entry.category === 'string' && entry.category ? entry.category : 'Other',
      packSize: typeof entry.packSize === 'string' ? entry.packSize : '',
      mrp: Number.isFinite(Number(entry.mrp)) ? Math.max(0, Number(entry.mrp)) : 0,
      quantity: Number.isFinite(Number(entry.quantity)) ? Math.max(0, Math.round(Number(entry.quantity))) : 0,
      statusOverride: normalizeStatusOverride(entry.statusOverride),
      batchNumber: typeof entry.batchNumber === 'string' ? entry.batchNumber : '',
      expiryDate: typeof entry.expiryDate === 'string' ? entry.expiryDate : '',
      prescriptionRequired: Boolean(entry.prescriptionRequired),
      notes: typeof entry.notes === 'string' ? entry.notes : '',
      updatedAt: typeof entry.updatedAt === 'number' ? entry.updatedAt : 0,
    });
  }
  return items;
}

export function subscribeStore(
  onData: (store: StoreData, isEmpty: boolean) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (isLocalDevSandbox) {
    const { store } = ensureDevState();
    devStoreListeners.add(onData);
    onData(normalizeStoreData(store), false);
    return () => {
      devStoreListeners.delete(onData);
    };
  }
  const database = requireDb();
  return onValue(
    ref(database, 'store'),
    (snapshot) => {
      const exists = snapshot.exists();
      onData(normalizeStoreData(snapshot.val() as Partial<StoreData> | null), !exists);
    },
    (error) => onError(error)
  );
}

export function subscribeInventory(
  onData: (items: MedicineItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (isLocalDevSandbox) {
    const { inventory } = ensureDevState();
    devInventoryListeners.add(onData);
    onData(normalizeInventoryMap(inventory));
    return () => {
      devInventoryListeners.delete(onData);
    };
  }
  const database = requireDb();
  return onValue(
    ref(database, 'inventory'),
    (snapshot) => {
      onData(normalizeInventoryMap(snapshot.val() as Record<string, Partial<MedicineRecord>> | null));
    },
    (error) => onError(error)
  );
}

export async function saveStoreProfile(profile: StoreProfile): Promise<void> {
  const payload: StoreProfile = {
    name: profile.name.trim() || 'Medical Store',
    tagline: profile.tagline.trim(),
    aboutText: (profile.aboutText || '').trim(),
    logoUrl: profile.logoUrl.trim(),
    heroImageUrl: profile.heroImageUrl.trim(),
    phone: profile.phone.trim(),
    whatsapp: profile.whatsapp.trim(),
    email: profile.email.trim(),
    address: profile.address.trim(),
    mapsUrl: profile.mapsUrl.trim(),
    themeColor: profile.themeColor.trim() || '#0f766e',
    showPrices: Boolean(profile.showPrices),
    homeDelivery: Boolean(profile.homeDelivery),
    deliveryArea: profile.deliveryArea.trim(),
    services: {
      bpCheck: Boolean(profile.services.bpCheck),
      sugarCheck: Boolean(profile.services.sugarCheck),
    },
  };
  if (isLocalDevSandbox) {
    ensureDevState().store.profile = payload;
    notifyDevStore();
    return;
  }
  const database = requireDb();
  await set(ref(database, 'store/profile'), payload);
}

export async function saveOpeningHours(hours: OpeningHours): Promise<void> {
  if (isLocalDevSandbox) {
    ensureDevState().store.hours = structuredClone(hours);
    notifyDevStore();
    return;
  }
  const database = requireDb();
  await set(ref(database, 'store/hours'), hours);
}

export async function saveLicenceDetails(licence: StoreLicence): Promise<void> {
  const payload: StoreLicence = {
    pharmacyName: licence.pharmacyName.trim(),
    form20: licence.form20.trim(),
    form21: licence.form21.trim(),
    holderName: licence.holderName.trim(),
    premisesAddress: licence.premisesAddress.trim(),
    validFrom: licence.validFrom.trim(),
    validTo: licence.validTo.trim(),
    issuingAuthority: licence.issuingAuthority.trim(),
  };
  if (isLocalDevSandbox) {
    ensureDevState().store.licence = payload;
    notifyDevStore();
    return;
  }
  const database = requireDb();
  await set(ref(database, 'store/licence'), payload);
}

export async function savePharmacistDetails(pharmacist: StorePharmacist): Promise<void> {
  const payload: StorePharmacist = {
    name: pharmacist.name.trim(),
    registrationNumber: pharmacist.registrationNumber.trim(),
    qualification: pharmacist.qualification.trim(),
    photoUrl: pharmacist.photoUrl.trim(),
  };
  if (isLocalDevSandbox) {
    ensureDevState().store.pharmacist = payload;
    notifyDevStore();
    return;
  }
  const database = requireDb();
  await set(ref(database, 'store/pharmacist'), payload);
}

export async function markStockUpdatedToday(): Promise<number> {
  const now = Date.now();
  if (isLocalDevSandbox) {
    ensureDevState().store.meta.stockLastUpdated = now;
    notifyDevStore();
    return now;
  }
  const database = requireDb();
  await update(ref(database, 'store/meta'), { stockLastUpdated: now });
  return now;
}

export async function saveLowStockThreshold(threshold: number): Promise<void> {
  const safe = Math.max(0, Math.min(10000, Math.round(threshold) || 0));
  if (isLocalDevSandbox) {
    ensureDevState().store.meta.lowStockThreshold = safe;
    notifyDevStore();
    return;
  }
  const database = requireDb();
  await update(ref(database, 'store/meta'), { lowStockThreshold: safe });
}

function sanitizeMedicineRecord(record: Omit<MedicineRecord, 'updatedAt'>): MedicineRecord {
  return {
    name: record.name.trim(),
    genericName: record.genericName.trim(),
    brand: record.brand.trim(),
    manufacturer: record.manufacturer.trim(),
    category: record.category.trim() || 'Other',
    packSize: record.packSize.trim(),
    mrp: Math.max(0, Number.isFinite(Number(record.mrp)) ? Number(record.mrp) : 0),
    quantity: Math.max(0, Math.round(Number.isFinite(Number(record.quantity)) ? Number(record.quantity) : 0)),
    statusOverride: normalizeStatusOverride(record.statusOverride),
    batchNumber: record.batchNumber.trim(),
    expiryDate: record.expiryDate.trim(),
    prescriptionRequired: Boolean(record.prescriptionRequired),
    notes: record.notes.trim(),
    updatedAt: Date.now(),
  };
}

export async function addMedicine(record: Omit<MedicineRecord, 'updatedAt'>): Promise<string> {
  const clean = sanitizeMedicineRecord(record);
  if (isLocalDevSandbox) {
    const key = `dev_${++devSeq}`;
    ensureDevState().inventory[key] = clean;
    notifyDevInventory();
    return key;
  }
  const database = requireDb();
  const listRef = ref(database, 'inventory');
  const newRef = push(listRef);
  if (!newRef.key) throw new Error('Could not generate medicine ID.');
  await set(newRef, clean);
  return newRef.key;
}

export async function updateMedicine(id: string, record: Omit<MedicineRecord, 'updatedAt'>): Promise<void> {
  const clean = sanitizeMedicineRecord(record);
  if (isLocalDevSandbox) {
    ensureDevState().inventory[id] = clean;
    notifyDevInventory();
    return;
  }
  const database = requireDb();
  await set(ref(database, `inventory/${id}`), clean);
}

export async function updateMedicineQuantity(id: string, quantity: number): Promise<void> {
  const safeQty = Math.max(0, Math.round(quantity));
  if (isLocalDevSandbox) {
    const state = ensureDevState();
    if (state.inventory[id]) {
      state.inventory[id] = { ...state.inventory[id], quantity: safeQty, updatedAt: Date.now() };
      notifyDevInventory();
    }
    return;
  }
  const database = requireDb();
  await update(ref(database, `inventory/${id}`), {
    quantity: safeQty,
    updatedAt: Date.now(),
  });
}

export async function deleteMedicine(id: string): Promise<void> {
  if (isLocalDevSandbox) {
    delete ensureDevState().inventory[id];
    notifyDevInventory();
    return;
  }
  const database = requireDb();
  await remove(ref(database, `inventory/${id}`));
}

export type BulkImportMode = 'append' | 'upsert' | 'replace';

export async function bulkImportMedicines(
  records: Omit<MedicineRecord, 'updatedAt'>[],
  mode: BulkImportMode,
  existingItems: MedicineItem[],
  markUpdated: boolean
): Promise<{ added: number; updated: number }> {
  const now = Date.now();
  const existingByKey = new Map<string, MedicineItem>();

  for (const item of existingItems) {
    const key = `${item.name.toLowerCase()}::${item.packSize.toLowerCase()}`;
    existingByKey.set(key, item);
  }

  let added = 0;
  let updated = 0;

  if (isLocalDevSandbox) {
    const state = ensureDevState();
    if (mode === 'replace') {
      const next: Record<string, MedicineRecord> = {};
      for (const rec of records) {
        next[`dev_${++devSeq}`] = { ...sanitizeMedicineRecord(rec), updatedAt: now };
        added++;
      }
      state.inventory = next;
    } else {
      for (const rec of records) {
        const clean = { ...sanitizeMedicineRecord(rec), updatedAt: now };
        const lookupKey = `${clean.name.toLowerCase()}::${clean.packSize.toLowerCase()}`;
        const match = mode === 'upsert' ? existingByKey.get(lookupKey) : undefined;
        if (match) {
          state.inventory[match.id] = clean;
          updated++;
        } else {
          state.inventory[`dev_${++devSeq}`] = clean;
          added++;
        }
      }
    }
    notifyDevInventory();
    if (markUpdated) {
      state.store.meta.stockLastUpdated = now;
      notifyDevStore();
    }
    return { added, updated };
  }

  const database = requireDb();
  if (mode === 'replace') {
    const newMap: Record<string, MedicineRecord> = {};
    for (const rec of records) {
      const key = push(ref(database, 'inventory')).key;
      if (!key) continue;
      newMap[key] = { ...sanitizeMedicineRecord(rec), updatedAt: now };
      added++;
    }
    await set(ref(database, 'inventory'), newMap);
  } else {
    const updates: Record<string, MedicineRecord> = {};
    for (const rec of records) {
      const clean = { ...sanitizeMedicineRecord(rec), updatedAt: now };
      const lookupKey = `${clean.name.toLowerCase()}::${clean.packSize.toLowerCase()}`;
      const match = mode === 'upsert' ? existingByKey.get(lookupKey) : undefined;
      if (match) {
        updates[match.id] = clean;
        updated++;
      } else {
        const key = push(ref(database, 'inventory')).key;
        if (!key) continue;
        updates[key] = clean;
        added++;
      }
    }

    // Write in chunks of 400 to stay well within RTDB request payload limits
    const entries = Object.entries(updates);
    const chunkSize = 400;
    for (let i = 0; i < entries.length; i += chunkSize) {
      const chunkObj: Record<string, MedicineRecord> = {};
      for (const [k, v] of entries.slice(i, i + chunkSize)) {
        chunkObj[k] = v;
      }
      await update(ref(database, 'inventory'), chunkObj);
    }
  }

  if (markUpdated) {
    await update(ref(database, 'store/meta'), { stockLastUpdated: now });
  }

  return { added, updated };
}

export async function seedDemoDatabase(includeInventory: boolean, overwriteStore: boolean): Promise<void> {
  const seed = buildSeedDatabase();
  if (isLocalDevSandbox) {
    const state = ensureDevState();
    if (overwriteStore) {
      state.store = seed.store;
    }
    if (includeInventory) {
      state.inventory = seed.inventory;
      state.store.meta = { ...seed.store.meta };
    }
    notifyDevStore();
    notifyDevInventory();
    return;
  }
  const database = requireDb();
  if (overwriteStore) {
    await set(ref(database, 'store'), seed.store);
  }
  if (includeInventory) {
    await set(ref(database, 'inventory'), seed.inventory);
    await update(ref(database, 'store/meta'), {
      stockLastUpdated: seed.store.meta.stockLastUpdated,
      lowStockThreshold: seed.store.meta.lowStockThreshold,
    });
  }
}
