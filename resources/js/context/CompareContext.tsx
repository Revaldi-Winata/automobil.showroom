import React, { createContext, useContext, useState, useEffect } from 'react';

export interface CompareVehicleItem {
  id: number;
  slug?: string;
  title: string;
  brand: string;
  model: string;
  variant?: string;
  category?: string;
  manufactureYear: number;
  price: number;
  transmission?: string;
  fuelType?: string;
  engineCapacity?: number;
  seatCapacity?: number;
  primaryPhoto?: string;
  odometer?: number;
  specifications?: Record<string, Array<{ label: string; value: string }>>;
}

export interface CompareContextType {
  compareVehicles: CompareVehicleItem[];
  addToCompare: (vehicle: CompareVehicleItem) => boolean;
  removeFromCompare: (id: number) => void;
  clearCompare: () => void;
  isInCompare: (id: number) => boolean;
  canAdd: boolean;
  maxLimit: number;
}

const STORAGE_KEY = 'automobil-compare-vehicles';
const MAX_LIMIT = 4;

const CompareContext = createContext<CompareContextType | undefined>(undefined);

export const CompareProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [compareVehicles, setCompareVehicles] = useState<CompareVehicleItem[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.slice(0, MAX_LIMIT);
        }
      }
    } catch {
      // ignore parse errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compareVehicles));
    } catch {
      // ignore storage quota issues
    }
  }, [compareVehicles]);

  const isInCompare = (id: number) => {
    return compareVehicles.some((v) => v.id === id);
  };

  const addToCompare = (vehicle: CompareVehicleItem): boolean => {
    if (isInCompare(vehicle.id)) {
      return true;
    }
    if (compareVehicles.length >= MAX_LIMIT) {
      return false;
    }
    setCompareVehicles((prev) => [...prev, vehicle]);
    return true;
  };

  const removeFromCompare = (id: number) => {
    setCompareVehicles((prev) => prev.filter((v) => v.id !== id));
  };

  const clearCompare = () => {
    setCompareVehicles([]);
  };

  const canAdd = compareVehicles.length < MAX_LIMIT;

  return (
    <CompareContext.Provider
      value={{
        compareVehicles,
        addToCompare,
        removeFromCompare,
        clearCompare,
        isInCompare,
        canAdd,
        maxLimit: MAX_LIMIT,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
};

export const useCompare = (): CompareContextType => {
  const context = useContext(CompareContext);
  if (!context) {
    throw new Error('useCompare must be used within a CompareProvider');
  }
  return context;
};
