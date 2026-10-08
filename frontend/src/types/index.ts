export type UserRole =
  | 'CUSTOMER'
  | 'SALES'
  | 'SALES_MANAGER'
  | 'INVENTORY_STAFF'
  | 'FINANCE_STAFF'
  | 'WORKSHOP_STAFF'
  | 'ADMIN'
  | 'MANAGEMENT';

export interface User {
  id: number;
  email: string;
  fullName: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl?: string;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export type VehicleStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'INACTIVE';
export type TransmissionType = 'MANUAL' | 'AUTOMATIC' | 'CVT' | 'DUAL_CLUTCH';
export type FuelType = 'PETROL' | 'DIESEL' | 'HYBRID' | 'ELECTRIC';

export interface Brand {
  id: number;
  name: string;
  country?: string;
  logoUrl?: string;
}

export interface VehicleModelData {
  id: number;
  brandId: number;
  brand?: Brand;
  name: string;
  category: string;
}

export interface VehicleVariantData {
  id: number;
  modelId: number;
  model?: VehicleModelData;
  name: string;
  year: number;
  engineCapacity?: number;
  transmission: TransmissionType;
  fuelType: FuelType;
  seatCapacity: number;
  basePrice: string | number;
}

export interface VehiclePhoto {
  id: number;
  photoUrl: string;
  isPrimary: boolean;
  caption?: string;
}

export interface Vehicle {
  id: number;
  variantId: number;
  variant: VehicleVariantData;
  vin: string;
  engineNumber: string;
  plateNumber?: string;
  color: string;
  odometer: number;
  manufactureYear: number;
  price: string | number;
  status: VehicleStatus;
  description?: string;
  isTradeInStock: boolean;
  photos: VehiclePhoto[];
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: number;
  userId?: number;
  identityNumber?: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  classification: string;
  createdAt: string;
}

export type LeadStatus =
  | 'LEAD'
  | 'INQUIRY'
  | 'CONTACTED'
  | 'INTERESTED'
  | 'NEGOTIATION'
  | 'BOOKING'
  | 'SOLD'
  | 'LOST';

export interface Lead {
  id: number;
  customerId: number;
  customer: Customer;
  assignedSalesId?: number;
  assignedSales?: User;
  source: string;
  status: LeadStatus;
  budgetRange?: string | number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SparePart {
  id: number;
  partNumber: string;
  name: string;
  categoryId: number;
  category?: { id: number; name: string };
  stockQuantity: number;
  minStockThreshold: number;
  unitPrice: string | number;
  unitOfMeasure: string;
}

export interface WorkOrder {
  id: number;
  orderNumber: string;
  customerId: number;
  customer: Customer;
  vehicleId: number;
  vehicle: Vehicle;
  assignedMechanicId?: number;
  assignedMechanic?: User;
  currentMileage: number;
  customerComplaint: string;
  diagnosticResult?: string;
  actionsTaken?: string;
  laborCost: string | number;
  partsCost: string | number;
  totalCost: string | number;
  status: string;
  scheduledDate: string;
  completedAt?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  statusCode: number;
  message?: string;
  data: T;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  };
}
