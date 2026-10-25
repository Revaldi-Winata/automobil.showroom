export type VehicleStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'INACTIVE';
export type TransmissionType = 'MANUAL' | 'AUTOMATIC' | 'CVT' | 'DUAL_CLUTCH';
export type FuelType = 'PETROL' | 'DIESEL' | 'HYBRID' | 'ELECTRIC';

export interface Brand {
  id: number;
  name: string;
  country?: string;
  logoUrl?: string;
}

export interface VehicleModel {
  id: number;
  brandId: number;
  brand: Brand;
  name: string;
  category: string;
}

export interface VehicleVariant {
  id: number;
  modelId: number;
  model: VehicleModel;
  name: string;
  year: number;
  engineCapacity?: number;
  transmission: TransmissionType;
  fuelType: FuelType;
  seatCapacity: number;
  basePrice: number;
}

export interface VehiclePhoto {
  id: number;
  vehicleId: number;
  photoUrl: string;
  isPrimary: boolean;
  caption?: string;
}

export interface VehicleStatusHistory {
  id: number;
  vehicleId: number;
  oldStatus: VehicleStatus;
  newStatus: VehicleStatus;
  changedById?: number;
  changedBy?: {
    id: number;
    fullName: string;
    role: string;
  };
  notes?: string;
  createdAt: string;
}

export interface VehicleListItem {
  id: number;
  vin: string;
  engineNumber: string;
  plateNumber?: string;
  color: string;
  odometer: number;
  manufactureYear: number;
  price: number;
  status: VehicleStatus;
  description?: string;
  isTradeInStock: boolean;
  primaryPhoto?: string;
  brand: string;
  brandLogo?: string;
  model: string;
  category: string;
  variant: string;
  transmission: TransmissionType;
  fuelType: FuelType;
  seatCapacity: number;
  engineCapacity?: number;
  createdAt: string;
}

export interface VehicleDetail extends VehicleListItem {
  photos: VehiclePhoto[];
  variantDetail: VehicleVariant;
  statusHistories: VehicleStatusHistory[];
}

export interface VehicleFilterParams {
  brandId?: number;
  modelId?: number;
  category?: string;
  transmission?: TransmissionType;
  fuelType?: FuelType;
  status?: VehicleStatus;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
