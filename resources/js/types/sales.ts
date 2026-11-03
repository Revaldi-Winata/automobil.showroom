import { VehicleListItem } from './vehicle';

/**
 * Status siklus hidup sesi uji kendara (Test Drive).
 */
export type TestDriveStatus =
  | 'REQUESTED'
  | 'CONFIRMED'
  | 'RESCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED';

/**
 * Status siklus hidup penawaran harga resmi (Quotation).
 */
export type QuotationStatus =
  | 'DRAFT'
  | 'ISSUED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'EXPIRED';

/**
 * Status transaksi penguncian unit kendaraan (Booking).
 */
export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'CONVERTED_TO_ORDER';

/**
 * Status dokumen resmi Surat Pesanan Kendaraan (Sales Order / SPK).
 */
export type SalesOrderStatus =
  | 'DRAFT'
  | 'CONFIRMED'
  | 'PROCESSING_FINANCE'
  | 'PAID'
  | 'DELIVERED'
  | 'CANCELLED';

/**
 * Entitas customer ringkas untuk relasi test drive dan transaksi penjualan.
 */
export interface SalesCustomerSummary {
  id: number;
  fullName: string;
  phone: string;
  email?: string | null;
  identityNumber?: string | null;
  address?: string | null;
  city?: string | null;
}

/**
 * Entitas staf sales pendamping.
 */
export interface SalesUserSummary {
  id: number;
  fullName: string;
  email: string;
  phone?: string | null;
  role?: string;
}

/**
 * Item sesi Test Drive yang dikembalikan oleh backend API.
 */
export interface TestDriveItem {
  id: number;
  customerId: number;
  customer: SalesCustomerSummary;
  vehicleId: number;
  vehicle: VehicleListItem;
  assignedSalesId?: number | null;
  assignedSales?: SalesUserSummary | null;
  scheduledDate: string;
  status: TestDriveStatus;
  driverLicenseNo?: string | null;
  customerFeedback?: string | null;
  salesNotes?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Item surat penawaran (Quotation) dari backend API.
 */
export interface QuotationItem {
  id: number;
  quotationNumber: string;
  leadId: number;
  lead?: {
    id: number;
    customerId: number;
    customer: SalesCustomerSummary;
    assignedSales?: SalesUserSummary | null;
  };
  vehicleId: number;
  vehicle?: VehicleListItem;
  vehiclePrice: number | string;
  discountAmount: number | string;
  estimatedTradeIn: number | string;
  netQuotation: number | string;
  status: QuotationStatus;
  validUntil: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Item reservasi Booking dari backend API.
 */
export interface BookingItem {
  id: number;
  bookingNumber: string;
  customerId: number;
  customer: SalesCustomerSummary;
  vehicleId: number;
  vehicle: VehicleListItem;
  quotationId?: number | null;
  quotation?: QuotationItem | null;
  bookingFee: number | string;
  bookingDate: string;
  status: BookingStatus;
  notes?: string | null;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  salesOrder?: SalesOrderItem | null;
}

/**
 * Item Surat Pesanan Kendaraan (Sales Order / SPK) dari backend API.
 */
export interface SalesOrderItem {
  id: number;
  orderNumber: string;
  customerId: number;
  customer: SalesCustomerSummary;
  vehicleId: number;
  vehicle: VehicleListItem;
  salesId?: number | null;
  sales?: SalesUserSummary | null;
  bookingId?: number | null;
  booking?: BookingItem | null;
  vehiclePrice: number | string;
  discountApplied: number | string;
  tradeInAllowance: number | string;
  bookingFeeCredit: number | string;
  additionalCosts: number | string;
  totalOrderPrice: number | string;
  totalPaidAmount: number | string;
  outstandingBalance?: number | string;
  status: SalesOrderStatus;
  orderDate?: string;
  orderNotes?: string | null;
  createdAt: string;
  updatedAt: string;
}
