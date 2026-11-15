export type VehicleStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'INACTIVE';
export type VehicleOwnershipType = 'DEALER_OWNED' | 'TRADE_IN' | 'CONSIGNMENT';
export type AdminMenuStatus = 'DRAFT' | 'COMPLETE';
export type InspectionMenuStatus = 'PENDING' | 'COMPLETED';
export type ApprovalMenuStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type TransmissionType = 'MANUAL' | 'AUTOMATIC' | 'CVT' | 'DUAL_CLUTCH';
export type FuelType = 'PETROL' | 'DIESEL' | 'HYBRID' | 'ELECTRIC';
export type VehicleConditionType = 'BRAND_NEW' | 'USED_CERTIFIED';
export type ProcurementType = 'BRAND_NEW_FACTORY' | 'USED_DIRECT_BUY' | 'USED_TRADE_IN' | 'CONSIGNMENT';
export type ProcurementPaymentStatus = 'UNPAID' | 'DP_PAID' | 'PAID' | 'SETTLED_VIA_TRADE_IN' | 'CONSIGNMENT_PAY_ON_SOLD';
export type ProcurementStage =
  | 'PRE_ADMIN_DRAFT'
  | 'PRE_ADMIN_VERIFIED'
  | 'SCHEDULED_TOWING'
  | 'ARRIVED_IN_BAY'
  | 'IN_INSPECTION'
  | 'INSPECTION_COMPLETE'
  | 'POST_ADMIN_REVIEW'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED';
export type BpkbLegalStatus = 'IN_HAND' | 'LEASING_COLLATERAL' | 'IN_PROCESS';
export type StnkStatus = 'ACTIVE' | 'EXPIRED' | 'BLOCKED';
export type AdminCheckStage = 'STAGE_1_PRE_ARRIVAL' | 'STAGE_2_POST_ARRIVE';
export type AdminCheckResult = 'PASSED' | 'CONDITIONAL_HOLD' | 'FAILED_REJECTED';
export type InspectionCategory =
  | 'CHASSIS_VIN_STAMP'
  | 'BODY_EXTERIOR'
  | 'INTERIOR_CABIN'
  | 'ENGINE_BAY'
  | 'SUSPENSION_BRAKE'
  | 'ELECTRICAL_KEYS';
export type CheckResult = 'PASS' | 'ATTENTION_DEFECT' | 'FAIL_CRITICAL';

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
  year?: number;
  engineCapacity?: number;
  transmission: TransmissionType;
  fuelType: FuelType;
  seatCapacity: number;
  basePrice?: number;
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
  conditionType?: VehicleConditionType;
  bpkbStatus?: BpkbLegalStatus;
  stnkStatus?: StnkStatus;
  taxAnnualExpiryDate?: string;
  taxFiveYearExpiryYear?: number;
  platePolicy?: string;
  yardSlotLocation?: string;
  purchaseCost?: number;
  description?: string;
  isTradeInStock: boolean;
  ownershipType?: VehicleOwnershipType;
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
  conditionType?: VehicleConditionType;
  platePolicy?: string;
  bpkbStatus?: BpkbLegalStatus;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface VehicleProcurementItem {
  id: number;
  ticketNumber: string;
  doReferenceNumber?: string;
  procurementType: ProcurementType;
  conditionType: VehicleConditionType;
  paymentStatus?: ProcurementPaymentStatus;
  dpAmount?: number;
  vendorBankAccount?: string;
  stage: ProcurementStage;
  adminStatus?: AdminMenuStatus;
  inspectionStatus?: InspectionMenuStatus;
  approvalStatus?: ApprovalMenuStatus;
  hasDiscrepancy?: boolean;
  arrivalDiscrepancyNotes?: string;
  consignmentContract?: {
    id: number;
    consignorName: string;
    consignorPhone: string;
    agreedOwnerPayout: number;
    commissionType: 'PERCENTAGE' | 'FIXED';
    commissionValue: number;
    status: string;
  };
  vendorName: string;
  vendorContactPhone?: string;
  scheduledArrivalDate?: string;
  actualArrivalDate?: string;
  vin: string;
  engineNumber: string;
  manufactureYear: number;
  color: string;
  plateNumber?: string;
  expectedOdometer: number;
  actualOdometer?: number;
  purchaseCost: number;
  estimatedRepairCost: number;
  targetSellingPrice: number;
  bpkbStatus?: BpkbLegalStatus;
  stnkStatus?: StnkStatus;
  taxExpiryDate?: string;
  plateExpiryYear?: number;
  brandName: string;
  modelName: string;
  variantName: string;
  transmission: TransmissionType;
  fuelType: FuelType;
  officeStaff?: { id: number; fullName: string; email: string; role: string };
  managerApprover?: { id: number; fullName: string; email: string; role: string };
  createdVehicleId?: number;
  latestInspectionGrade?: string;
  thumbnailPhoto?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditRecord {
  id: number;
  checkStage: AdminCheckStage;
  result: AdminCheckResult;
  notes: string;
  documentUrls?: string;
  verifiedById: number;
  verifiedBy: { id: number; fullName: string; email: string; role: string };
  checkedAt: string;
}

export interface InspectionChecklistItem {
  id: number;
  category: InspectionCategory;
  title: string;
  result: CheckResult;
  defectNotes?: string;
  defectPhotoUrl?: string;
}

export interface InspectionOrderRecord {
  id: number;
  inspectorId: number;
  inspector?: { id: number; fullName: string; email: string; role: string };
  startedAt?: string;
  completedAt?: string;
  overallGrade?: string;
  isAccidentFree: boolean;
  isFloodFree: boolean;
  generalNotes?: string;
  items: InspectionChecklistItem[];
}

export interface InboundPhotoRecord {
  id: number;
  photoUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  photoAngle?: string;
  isPrimary: boolean;
  uploadedById: number;
  uploadedBy?: { id: number; fullName: string; email: string };
  createdAt: string;
}

export interface VehicleProcurementDetail extends VehicleProcurementItem {
  hasFakturOriginal: boolean;
  hasFormA: boolean;
  hasSpareKey: boolean;
  hasServiceBook: boolean;
  towingExpeditionName?: string;
  towingPlateNumber?: string;
  towingDriverName?: string;
  towingDriverPhone?: string;
  adminChecks: AdminAuditRecord[];
  inspectionOrder?: InspectionOrderRecord;
  photos: InboundPhotoRecord[];
  createdVehicle?: { id: number; vin: string; plateNumber: string; status: VehicleStatus; price: number };
}
