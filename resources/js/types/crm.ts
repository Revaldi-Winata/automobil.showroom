/**
 * Definisi tipe data komprehensif untuk modul Customer Relationship Management (CRM)
 * dan Sales Kanban Pipeline pada AutoMobil IMS.
 */

export type LeadStatus =
  | 'LEAD'
  | 'INQUIRY'
  | 'CONTACTED'
  | 'INTERESTED'
  | 'NEGOTIATION'
  | 'BOOKING'
  | 'SOLD'
  | 'LOST';

export type LeadSource =
  | 'WALK_IN'
  | 'WEBSITE_CATALOG'
  | 'AI_ASSISTANT'
  | 'PHONE_INQUIRY'
  | 'WHATSAPP_INQUIRY'
  | 'EXHIBITION_EVENT'
  | 'CORPORATE_OUTBOUND'
  | 'SOCIAL_MEDIA'
  | 'REFERRAL';

export type FollowUpMethod =
  | 'WHATSAPP_CHAT'
  | 'PHONE_CALL'
  | 'SHOWROOM_VISIT'
  | 'TEST_DRIVE_SESSION'
  | 'EMAIL_OFFER';

export type LeadLostReason =
  | 'PRICE_TOO_HIGH'
  | 'BOUGHT_OTHER_DEALER'
  | 'LEASING_REJECTED'
  | 'UNRESPONSIVE_COLD'
  | 'POSTPONED_PURCHASE'
  | 'DESIRED_UNIT_SOLD_OUT'
  | 'OTHER';

export type CustomerClassification =
  | 'INDIVIDUAL_REGULAR'
  | 'INDIVIDUAL_VIP'
  | 'CORPORATE';

export interface CustomerVehicleSummary {
  id: number;
  year: number;
  color?: string;
  sellingPrice?: number | null;
  variant?: {
    id?: number;
    name: string;
    model?: {
      id?: number;
      name: string;
      brand?: {
        id?: number;
        name: string;
      } | null;
    } | null;
  } | null;
}

export interface CustomerLeadItem {
  id: number;
  leadCode?: string | null;
  status: LeadStatus;
  source: LeadSource;
  notes?: string | null;
  createdAt: string;
  interestedVehicle?: CustomerVehicleSummary | null;
}

export interface CustomerTestDriveItem {
  id: number;
  scheduledDate: string;
  status: string;
  vehicle?: CustomerVehicleSummary | null;
}

export interface CustomerBookingItem {
  id: number;
  bookingNumber: string;
  status: string;
  createdAt: string;
  vehicle?: CustomerVehicleSummary | null;
}

export interface CustomerSalesOrderItem {
  id: number;
  spkNumber: string;
  status: string;
  finalPrice: number;
  createdAt: string;
  vehicle?: CustomerVehicleSummary | null;
}

export interface CustomerWorkOrderItem {
  id: number;
  workOrderNumber: string;
  status: string;
  serviceType: string;
  createdAt: string;
  vehicle?: CustomerVehicleSummary | null;
}

export interface CustomerSummaryMeta {
  totalCustomers: number;
  vipCount: number;
  corporateCount: number;
  withWishlistCount: number;
}

export interface CrmCustomer {
  id: number;
  userId?: number | null;
  fullName: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  occupation?: string | null;
  classification?: CustomerClassification;
  isMasked?: boolean;
  createdAt?: string;
  updatedAt?: string;
  _count?: {
    leads: number;
    bookings: number;
    salesOrders: number;
    workOrders: number;
    wishlists: number;
  };
  leads?: CustomerLeadItem[];
  wishlists?: CrmWishlist[];
  testDrives?: CustomerTestDriveItem[];
  bookings?: CustomerBookingItem[];
  salesOrders?: CustomerSalesOrderItem[];
  workOrders?: CustomerWorkOrderItem[];
}

export interface CrmSalesUser {
  id: number;
  fullName: string;
  email: string;
  phone?: string | null;
  role: string;
}

export interface CrmInquiry {
  id: number;
  leadId: number;
  subject?: string | null;
  inquiryNotes: string;
  source?: LeadSource;
  isAnswered: boolean;
  answeredAt?: string | null;
  answeredBy?: { id: number; fullName: string } | null;
  createdAt: string;
  lead?: Lead;
}

export interface CrmFollowUp {
  id: number;
  leadId: number;
  salesStaffId?: number | null;
  salesStaff?: { id: number; fullName: string; email: string } | null;
  method?: FollowUpMethod;
  followUpMethod?: FollowUpMethod;
  scheduledDate: string;
  actualDate?: string | null;
  notes: string;
  outcomeStatus?: string | null;
  outcome?: string | null;
  isCompleted?: boolean;
  createdAt: string;
  lead?: Lead;
}

export interface CrmQuotationVehicle {
  id: number;
  vin: string;
  year: number;
  color: string;
  sellingPrice: number | string;
  model?: {
    name: string;
    brand?: {
      name: string;
    };
  };
  variant?: {
    name: string;
  };
}

export interface CrmQuotation {
  id: number;
  quotationNumber: string;
  leadId: number;
  vehicleId: number;
  vehiclePrice: number | string;
  discountAmount: number | string;
  estimatedTradeIn?: number | string | null;
  finalPrice: number | string;
  status: 'DRAFT' | 'ISSUED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  validUntil: string;
  notes?: string | null;
  createdAt: string;
  vehicle?: CrmQuotationVehicle;
}

export interface CrmWishlist {
  id: number;
  customerId: number;
  customer?: CrmCustomer;
  desiredBrandId?: number | null;
  desiredBrand?: { id: number; name: string } | null;
  desiredModelId?: number | null;
  desiredModel?: { id: number; name: string } | null;
  brand?: { id: number; name: string } | null;
  model?: { id: number; name: string } | null;
  desiredYearMin?: number | null;
  desiredYearMax?: number | null;
  desiredColor?: string | null;
  desiredTransmission?: string | null;
  maxBudget?: number | string | null;
  isMatched: boolean;
  matchedVehicleId?: number | null;
  matchedVehicle?: CustomerVehicleSummary | null;
  notes?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface Lead {
  id: number;
  leadCode?: string | null;
  customerId: number;
  customer: CrmCustomer;
  assignedSalesId?: number | null;
  assignedSales?: CrmSalesUser | null;
  interestedVehicleId?: number | null;
  interestedVehicle?: {
    id: number;
    vin: string;
    plateNumber?: string | null;
    color: string;
    manufactureYear: number;
    price: number | string;
    status: string;
    conditionType?: string;
    platePolicy?: string | null;
    taxAnnualExpiryDate?: string | null;
    variant?: {
      name: string;
      model?: {
        name: string;
        brand?: {
          name: string;
        };
      };
    };
    photos?: Array<{ id: number; photoUrl: string; isPrimary: boolean }>;
  } | null;
  source: LeadSource;
  status: LeadStatus;
  isMasked?: boolean;
  is_masked?: boolean;
  priorityScore?: number;
  budgetRange?: number | string | null;
  notes?: string | null;
  lostReason?: LeadLostReason | null;
  lostReasonDetails?: string | null;
  lostAt?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    inquiries: number;
    followUps: number;
    quotations: number;
  };
  inquiries?: CrmInquiry[];
  followUps?: CrmFollowUp[];
  quotations?: CrmQuotation[];
}

export interface PipelineSummary {
  total: number;
  byStatus: Record<LeadStatus, number>;
  byStatusValues?: Record<LeadStatus, number>;
}

export interface LeadQueryParams {
  status?: LeadStatus;
  assignedSalesId?: number;
  source?: LeadSource;
  channelCategory?: 'ALL' | 'ONLINE' | 'OFFLINE';
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateLeadPayload {
  customerId: number;
  assignedSalesId?: number;
  interestedVehicleId?: number;
  source?: LeadSource;
  status?: LeadStatus;
  priorityScore?: number;
  budgetRange?: number;
  notes?: string;
}

export interface QuickWalkInPayload {
  fullName: string;
  phone: string;
  email?: string;
  occupation?: string;
  interestedVehicleId?: number;
  budgetRange?: number;
  priorityScore?: number;
  source?: LeadSource;
  notes?: string;
}

export interface UpdatePipelineStatusPayload {
  status: LeadStatus;
  isMasked?: boolean;
  is_masked?: boolean;
  notes?: string;
  lostReason?: LeadLostReason;
  lostReasonDetails?: string;
}

export interface AssignLeadPayload {
  assignedSalesId: number;
}

export interface CreateFollowUpPayload {
  scheduledDate: string;
  actualDate?: string;
  method: FollowUpMethod;
  notes: string;
  outcomeStatus?: string;
  isCompleted?: boolean;
}

export interface UpdateFollowUpPayload {
  method?: FollowUpMethod;
  scheduledDate?: string;
  notes?: string;
}

export interface ActivitiesSummary {
  totalCount: number;
  todayCount: number;
  overdueCount: number;
  completedCount: number;
}

export interface ActivitiesMeta {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
  summary: ActivitiesSummary;
}

export interface CreateWishlistPayload {
  customerId: number;
  desiredBrandId?: number;
  desiredModelId?: number;
  brandId?: number;
  modelId?: number;
  desiredYearMin?: number;
  desiredYearMax?: number;
  desiredColor?: string;
  desiredTransmission?: string;
  maxBudget?: number;
  notes?: string;
}

export interface CreateCustomerPayload {
  fullName: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  occupation?: string | null;
  classification?: CustomerClassification;
}

export type CrmAnalyticsPeriod = 'all' | 'today' | 'week' | 'month';

export interface CrmAnalyticsMetrics {
  totalLeads: number;
  activeLeads: number;
  soldCount: number;
  lostCount: number;
  conversionRate: number;
  pipelineValue: number;
  totalFollowUps: number;
  completedFollowUps: number;
  completionRate: number;
}

export interface CrmFunnelStageItem {
  stage: LeadStatus;
  label: string;
  count: number;
  percentage: number;
}

export interface CrmChannelBreakdownItem {
  channelKey: LeadSource | string;
  name: string;
  count: number;
  percentage: number;
  conversionRate: number;
}

export interface CrmActivityTrendItem {
  date: string;
  label: string;
  planned: number;
  completed: number;
}

export interface CrmAnalyticsLeadItem {
  id: number;
  leadCode: string | null;
  customerName: string;
  stage: LeadStatus;
  stageLabel: string;
  source: LeadSource | string;
  vehicleName: string;
  daysInactive: number;
  completedInteractions: number;
  assignedSalesName: string;
}

export type CrmSummaryCardType = 'POSITIVE' | 'WARNING' | 'INFO';

export interface CrmSummaryCard {
  type: CrmSummaryCardType;
  title: string;
  description: string;
  actionText: string;
}

export interface CrmAnalyticsInsights {
  priorityOpportunitiesCount: number;
  atRiskCount: number;
  priorityOpportunities: CrmAnalyticsLeadItem[];
  atRiskLeads: CrmAnalyticsLeadItem[];
  summaryCards: CrmSummaryCard[];
}

export interface CrmAnalyticsResponseData {
  period: CrmAnalyticsPeriod;
  metrics: CrmAnalyticsMetrics;
  funnelData: CrmFunnelStageItem[];
  channelData: CrmChannelBreakdownItem[];
  activityTrends: CrmActivityTrendItem[];
  insights: CrmAnalyticsInsights;
}

export interface CrmSalesRepOption {
  id: number;
  fullName: string;
}
