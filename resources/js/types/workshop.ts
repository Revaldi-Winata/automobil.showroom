export type WorkOrderStatus =
  | 'TICKET_REGISTERED'
  | 'INSPECTION_DIAGNOSING'
  | 'ESTIMATION_APPROVED'
  | 'WAITING_PAYMENT_APPROVAL'
  | 'PAID_READY_TO_EXECUTE'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REQUESTED'
  | 'CLOSED';

export type WorkOrderServiceType = 'AFTERSALES_SHOWROOM' | 'GENERAL_SERVICE_EXTERNAL' | 'INTERNAL_RECONDITION';

export type SparePartStockMutationType = 'RESTOCK' | 'CONSUMPTION_WORK_ORDER' | 'CORRECTION_MANUAL' | 'OTC_SALE';

export type MechanicStatus = 'AVAILABLE' | 'ON_DUTY' | 'OFF' | 'INACTIVE';

export interface MechanicEvaluationItem {
  id: number;
  mechanic_id: number;
  recorded_by_id: number;
  work_order_id?: number | null;
  type: 'KPI_JOB_COMPLETION' | 'MANUAL_BONUS' | 'DISCIPLINARY_INFRACTION' | 'MISCONDUCT_FRAUD';
  points_delta: number;
  title: string;
  description: string;
  incident_date: string;
  created_at: string;
  recorded_by?: {
    id: number;
    fullName?: string;
    full_name?: string;
    role?: string;
  };
  work_order?: {
    id: number;
    order_number?: string;
  };
}

export interface MechanicItem {
  id: number;
  name: string;
  code: string;
  phone?: string;
  specialization: string;
  status: MechanicStatus;
  notes?: string;
  kpi_points?: number;
  kpiPoints?: number;
  completed_jobs_count?: number;
  completedJobsCount?: number;
  performance_rating?: number;
  performanceRating?: number;
  evaluations?: MechanicEvaluationItem[];
  activeWorkOrdersCount?: number;
  completedCount?: number;
  active_count?: number;
  completed_count?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateMechanicPayload {
  name: string;
  code?: string;
  phone?: string;
  specialization: string;
  status?: MechanicStatus;
  notes?: string;
}

export interface UpdateMechanicPayload {
  name?: string;
  code?: string;
  phone?: string;
  specialization?: string;
  status?: MechanicStatus;
  notes?: string;
}

export interface SparePartCategoryItem {
  id: number;
  name: string;
  description?: string;
  partsCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SparePartItem {
  id: number;
  partNumber: string;
  part_number?: string;
  name: string;
  categoryId: number;
  category_id?: number;
  category?: SparePartCategoryItem;
  stockQuantity: number;
  stock_quantity?: number;
  minStockThreshold: number;
  min_stock_threshold?: number;
  unitPrice: number;
  unit_price?: number;
  unitOfMeasure: string;
  unit_of_measure?: string;
  stockStatus?: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  stock_status?: string;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
}

export interface SparePartStockHistoryItem {
  id: number;
  sparePartId: number;
  spare_part_id?: number;
  sparePart?: SparePartItem;
  spare_part?: SparePartItem;
  type: SparePartStockMutationType;
  quantityDelta: number;
  quantity_delta?: number;
  balanceAfter: number;
  balance_after?: number;
  referenceNote?: string;
  reference_note?: string;
  createdAt: string;
  created_at?: string;
}

export interface WorkOrderPartItem {
  id: number;
  workOrderId?: number;
  work_order_id?: number;
  sparePartId?: number;
  spare_part_id?: number;
  sparePart?: SparePartItem;
  spare_part?: SparePartItem;
  quantity: number;
  unitPrice?: number;
  unit_price?: number;
  subtotal: number;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
}

export interface WorkOrderItem {
  id: number;
  orderNumber?: string;
  order_number?: string;
  serviceType?: WorkOrderServiceType;
  service_type?: WorkOrderServiceType;
  customerId?: number;
  customer_id?: number;
  customerName?: string;
  customer_name?: string;
  customerPhone?: string;
  customer_phone?: string;
  customer?: {
    id: number;
    fullName?: string;
    full_name?: string;
    phone?: string;
    email?: string;
    address?: string;
    user?: {
      id: number;
      fullName?: string;
      email?: string;
    };
  };
  vehicleId?: number;
  vehicle_id?: number;
  vehicle?: {
    id: number;
    vin: string;
    plateNumber?: string;
    plate_number?: string;
    color: string;
    odometer: number;
    manufactureYear?: number;
    manufacture_year?: number;
    price: number;
    status: string;
    purchaseCost?: number;
    purchase_cost?: number;
    variant?: {
      id: number;
      name: string;
      model?: {
        id: number;
        name: string;
        brand?: {
          id: number;
          name: string;
          logoUrl?: string;
        };
      };
    };
  };
  externalVehicleName?: string;
  external_vehicle_name?: string;
  externalLicensePlate?: string;
  external_license_plate?: string;
  displayVehicleName?: string;
  display_vehicle_name?: string;
  displayLicensePlate?: string;
  display_license_plate?: string;
  mechanicId?: number;
  mechanic_id?: number;
  mechanic?: MechanicItem;
  mechanics?: MechanicItem[];
  assignedMechanicId?: number;
  assigned_mechanic_id?: number;
  assignedMechanic?: {
    id: number;
    fullName?: string;
    email?: string;
    phone?: string;
    role?: string;
  };
  currentMileage?: number;
  current_mileage?: number;
  customerComplaint?: string;
  customer_complaint?: string;
  diagnosticResult?: string;
  diagnostic_result?: string;
  actionsTaken?: string;
  actions_taken?: string;
  laborCost?: number;
  labor_cost?: number;
  partsCost?: number;
  parts_cost?: number;
  totalCost?: number;
  total_cost?: number;
  queueNumber?: string;
  queue_number?: string;
  intakeTicketNumber?: string;
  intake_ticket_number?: string;
  parkingBayLocation?: string;
  parking_bay_location?: string;
  invoiceNumber?: string;
  invoice_number?: string;
  paymentMethod?: string;
  payment_method?: string;
  paymentStatus?: string;
  payment_status?: string;
  paidAt?: string;
  paid_at?: string;
  isAftersalesWarranty?: boolean;
  is_aftersales_warranty?: boolean;
  warrantyDiscountAmount?: number;
  warranty_discount_amount?: number;
  standardChecklistData?: any;
  standard_checklist_data?: any;
  mechanicHandwrittenNotes?: string;
  mechanic_handwritten_notes?: string;
  status: WorkOrderStatus;
  scheduledDate?: string;
  scheduled_date?: string;
  completedAt?: string;
  completed_at?: string;
  partsUsed?: WorkOrderPartItem[];
  parts_used?: WorkOrderPartItem[];
  payments?: any[];
  evaluations?: MechanicEvaluationItem[];
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
}

export interface CreateIntakeTicketPayload {
  serviceType?: WorkOrderServiceType;
  customerId?: number;
  customerName?: string;
  customerPhone?: string;
  vehicleId?: number;
  externalVehicleName?: string;
  externalLicensePlate?: string;
  currentMileage?: number;
  customerComplaint: string;
  parkingBayLocation?: string;
  isAftersalesWarranty?: boolean;
}

export interface MoveToPitPayload {
  mechanicId?: number;
  currentMileage?: number;
  pitLocation?: string;
}

export interface SubmitEstimationPayload {
  laborCost: number;
  diagnosticResult?: string;
  mechanicHandwrittenNotes?: string;
  standardChecklistData?: any;
  isAftersalesWarranty?: boolean;
  warrantyDiscountAmount?: number;
  parts?: Array<{
    spare_part_id: number;
    quantity: number;
  }>;
}

export interface ProcessPaymentPayload {
  paymentMethod: 'QRIS' | 'CASH' | 'BANK_TRANSFER' | 'AFTER_SALES_WARRANTY';
  amount?: number;
  referenceProof?: string;
}

export interface InvoicePrintData {
  dealership: {
    name: string;
    division: string;
    address: string;
    phone: string;
    officialWebsite: string;
  };
  printStage?: 'ESTIMATION' | 'UNPAID_INVOICE' | 'PAID';
  documentTitle?: string;
  isPaid?: boolean;
  paymentStatus?: string;
  workOrderStatus?: string;
  serviceType?: WorkOrderServiceType;
  invoiceNumber: string;
  intakeTicketNumber?: string;
  queueNumber?: string;
  orderNumber: string;
  transactionDate: string;
  paymentMethod: string;
  isAftersalesWarranty: boolean;
  customer: {
    fullName: string;
    phone: string;
    address: string;
  };
  vehicle: {
    name: string;
    plateNumber: string;
    mileage: number;
    vin: string;
  };
  mechanic: {
    name: string;
    code: string;
  };
  complaint?: string;
  diagnosticResult?: string;
  mechanicNotes?: string;
  actionsTaken?: string;
  services: Array<{
    name: string;
    category: string;
    cost: number;
  }>;
  parts: Array<{
    partNumber: string;
    name: string;
    quantity: number;
    unitOfMeasure: string;
    unitPrice: number;
    subtotal: number;
  }>;
  financial: {
    laborCost: number;
    partsCost: number;
    grossTotal: number;
    warrantyDiscount: number;
    grandTotal: number;
    cashReceived?: number | null;
    changeAmount?: number | null;
  };
  verifiedBy: {
    fullName: string;
    role?: string;
    staffId?: string;
  } | null;
  watermark: string;
}

export interface ServiceReservationItem {
  id: number;
  reservation_code: string;
  user_id: number;
  customer_id?: number | null;
  vehicle_id?: number | null;
  service_type: 'GENERAL_SERVICE_EXTERNAL' | 'AFTERSALES_SHOWROOM';
  customer_name: string;
  customer_phone: string;
  vehicle_name: string;
  license_plate: string;
  preferred_date: string;
  preferred_time: string;
  complaint: string;
  is_aftersales_warranty: boolean;
  status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CANCELLED';
  work_order_id?: number | null;
  work_order?: WorkOrderItem | null;
  created_at?: string;
}

export interface CustomerShowroomVehicleItem {
  id: number;
  salesOrderId: number;
  orderNumber: string;
  name: string;
  plateNumber: string;
  vin: string;
  hasActiveWarranty: boolean;
  warrantyCode?: string | null;
  warrantyEndDate?: string | null;
}

export interface CreateServiceReservationPayload {
  serviceType?: 'GENERAL_SERVICE_EXTERNAL' | 'AFTERSALES_SHOWROOM';
  vehicleId?: number;
  vehicleName?: string;
  licensePlate?: string;
  customerPhone?: string;
  preferredDate: string;
  preferredTime: string;
  complaint: string;
}

export interface CreateWorkOrderPayload {
  serviceType?: WorkOrderServiceType;
  customerId?: number;
  customerName?: string;
  customerPhone?: string;
  vehicleId?: number;
  externalVehicleName?: string;
  externalLicensePlate?: string;
  mechanicId?: number;
  assignedMechanicId?: number;
  currentMileage?: number;
  customerComplaint: string;
  laborCost?: number;
  scheduledDate?: string;
}

export interface AddWorkOrderPartPayload {
  sparePartId: number;
  quantity: number;
}

export interface CompleteWorkOrderPayload {
  laborCost?: number;
  diagnosticResult: string;
  actionsTaken: string;
  finalMileage?: number;
}

export interface CreateSparePartPayload {
  partNumber: string;
  name: string;
  categoryId: number;
  initialStock?: number;
  minStockThreshold?: number;
  unitPrice: number;
  unitOfMeasure?: string;
}

export interface UpdateSparePartPayload {
  partNumber: string;
  name: string;
  categoryId: number;
  minStockThreshold?: number;
  unitPrice: number;
  unitOfMeasure?: string;
}

export interface AdjustStockPayload {
  type: SparePartStockMutationType;
  quantityDelta: number;
  referenceNote?: string;
}

export interface DirectSaleItemPayload {
  sparePartId: number;
  quantity: number;
}

export interface DirectSalePayload {
  buyerName?: string;
  buyerPhone?: string;
  paymentMethod?: 'CASH' | 'QRIS' | 'BANK_TRANSFER' | 'DEBIT_CARD' | 'CREDIT_CARD';
  paidAmount?: number;
  referenceProof?: string;
  items: DirectSaleItemPayload[];
  notes?: string;
}

export interface DirectSaleResult {
  id?: number;
  paymentId?: number;
  paymentNumber?: string;
  receiptNumber: string;
  cashierName?: string;
  buyerName: string;
  buyerPhone?: string | null;
  paymentMethod?: string;
  paymentStatus?: string;
  transactionDate: string;
  totalAmount: number;
  paidAmount?: number;
  changeAmount?: number;
  itemsCount?: number;
  items: Array<{
    partId: number;
    partNumber: string;
    name: string;
    unitOfMeasure?: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }>;
  notes?: string | null;
}

export interface WorkOrderFilterParams {
  status?: string;
  serviceType?: string;
  mechanicId?: number;
  vehicleId?: number;
  customerId?: number;
  search?: string;
}

export interface SparePartFilterParams {
  categoryId?: number;
  filter?: string;
  search?: string;
}

export interface WorkshopSummaryData {
  requestedCount: number;
  inProgressCount: number;
  completedCount: number;
  cancelledCount?: number;
  totalActive: number;
  totalMechanics?: number;
  availableMechanics?: number;
  onDutyMechanics?: number;
  totalLaborRevenue?: number;
  totalPartsRevenue?: number;
  totalRevenue?: number;
  activeWorkOrders?: number;
  completedWorkOrders?: number;
  totalPartsCount?: number;
  lowStockCount?: number;
}

export interface WorkshopAnalyticsData {
  statusBreakdown: Record<string, number>;
  serviceTypeBreakdown: Record<string, number>;
  mechanicsPerformance: Array<{
    id: number;
    name: string;
    specialization: string;
    status: MechanicStatus;
    completed_count: number;
    active_count: number;
  }>;
  monthlyRevenue: Array<{
    period: string;
    total_orders: number;
    total_labor: number;
    total_parts: number;
    total_revenue: number;
  }>;
}

export interface SparePartsAnalyticsData {
  totalValuation: number;
  totalSkus: number;
  totalUnits: number;
  lowStockCount: number;
  categoryValuations: Array<{
    id: number;
    name: string;
    partsCount: number;
    totalUnits: number;
    totalValuation: number;
  }>;
  fastMovingParts: Array<{
    spare_part_id: number;
    total_consumed: number;
    spare_part?: SparePartItem;
  }>;
}
