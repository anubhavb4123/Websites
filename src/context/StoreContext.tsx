import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { isFirebaseConfigured, isLocalDevSandbox, initError } from '../lib/firebase';
import { normalizeInventoryMap, subscribeInventory, subscribeStore } from '../lib/database';
import { EMPTY_STORE_DATA } from '../lib/constants';
import { buildSeedDatabase } from '../lib/seedData';
import { applyThemeColor } from '../lib/theme';
import { computeStockStatus } from '../lib/storeHelpers';
import type { MedicineItem, StoreData } from '../types/pharmacy';

interface InventoryStats {
  total: number;
  inStock: number;
  lowStock: number;
  outOfStock: number;
}

interface StoreContextValue {
  store: StoreData;
  inventory: MedicineItem[];
  stats: InventoryStats;
  loading: boolean;
  error: string | null;
  isDemoPreview: boolean;
  isStoreEmpty: boolean;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<StoreData>(EMPTY_STORE_DATA);
  const [inventory, setInventory] = useState<MedicineItem[]>([]);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [error, setError] = useState<string | null>(initError);
  const [isStoreEmpty, setIsStoreEmpty] = useState<boolean>(false);

  const isDemoPreview = !isFirebaseConfigured;

  useEffect(() => {
    if (!isFirebaseConfigured && !isLocalDevSandbox) {
      const seed = buildSeedDatabase();
      setStore(seed.store);
      setInventory(normalizeInventoryMap(seed.inventory));
      setLoading(false);
      return;
    }

    let storeLoaded = false;
    let invLoaded = false;
    const finish = () => {
      if (storeLoaded && invLoaded) setLoading(false);
    };

    const unsubStore = subscribeStore(
      (data, empty) => {
        setStore(data);
        setIsStoreEmpty(empty);
        setError(null);
        storeLoaded = true;
        finish();
      },
      (err) => {
        setError(err.message || 'Failed to load store details.');
        storeLoaded = true;
        finish();
      }
    );

    const unsubInventory = subscribeInventory(
      (items) => {
        setInventory(items);
        invLoaded = true;
        finish();
      },
      (err) => {
        setError(err.message || 'Failed to load medicine inventory.');
        invLoaded = true;
        finish();
      }
    );

    return () => {
      unsubStore();
      unsubInventory();
    };
  }, []);

  useEffect(() => {
    applyThemeColor(store.profile.themeColor);
  }, [store.profile.themeColor]);

  const stats = useMemo<InventoryStats>(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    const threshold = store.meta.lowStockThreshold;
    for (const item of inventory) {
      const s = computeStockStatus(item, threshold);
      if (s === 'in_stock') inStock++;
      else if (s === 'low_stock') lowStock++;
      else outOfStock++;
    }
    return {
      total: inventory.length,
      inStock,
      lowStock,
      outOfStock,
    };
  }, [inventory, store.meta.lowStockThreshold]);

  const value = useMemo<StoreContextValue>(
    () => ({
      store,
      inventory,
      stats,
      loading,
      error,
      isDemoPreview,
      isStoreEmpty,
    }),
    [store, inventory, stats, loading, error, isDemoPreview, isStoreEmpty]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
