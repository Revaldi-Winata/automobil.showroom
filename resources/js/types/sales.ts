import { VehicleListItem } from './vehicle';

/**
 * Status siklus hidup sesi uji kendara (Test Drive).
 */
export type TestDriveStatus =
  | 'REQUESTED'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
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
  claimedById?: number | null;
  claimedBy?: SalesUserSummary | null;
  claimedAt?: string | null;
  scheduledDate: string;
  status: TestDriveStatus;
  bookingSource?: 'OFFLINE_WALKIN' | 'CUSTOMER_SELF' | 'SALES_ONLINE' | string;
  driverLicenseNo?: string | null;
  startOdometer?: number | null;
  endOdometer?: number | null;
  preInspectionNotes?: string | null;
  postConditionStatus?: 'AMAN_NORMAL' | 'BARET_RINGAN' | 'INSIDEN_RUSAK' | string | null;
  incidentNotes?: string | null;
  hasConflictAlert?: boolean;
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
  channelSource?: 'OFFLINE_WALKIN' | 'ONLINE_INQUIRY' | 'ONLINE_TEST_DRIVE' | 'ONLINE_BOOKING' | string;
  onlineSalesId?: number | null;
  onlineSales?: SalesUserSummary | null;
  offlineSalesId?: number | null;
  offlineSales?: SalesUserSummary | null;
  commissionRate?: number | string;
  commissionTotal?: number | string;
  commissionOnlinePercent?: number | string;
  commissionOfflinePercent?: number | string;
  commissionOnlineAmount?: number | string;
  commissionOfflineAmount?: number | string;
  commissionStatus?: 'PENDING' | 'ACCRUED' | 'DISBURSED' | 'CANCELLED' | string;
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
  financing?: any | null;
  tradeIn?: any | null;
  payments?: any[] | null;
  handover?: any | null;
  createdAt: string;
  updatedAt: string;
}

export interface SalesOrderListMeta {
  currentPage: number;
  perPage: number;
  total: number;
  lastPage: number;
}

export interface SalesOrderSummary {
  total: number;
  confirmed: number;
  paid: number;
  delivered: number;
}

export interface SalesOrderListResponse {
  success: boolean;
  statusCode: number;
  data: SalesOrderItem[];
  meta: SalesOrderListMeta;
  summary: SalesOrderSummary;
}
