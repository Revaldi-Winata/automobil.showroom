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

export interface CrmCustomer {
  id: number;
  fullName: string;
  phone: string;
  email?: string | null;
  identityNumber?: string | null;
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
    testDrives: number;
    wishlists: number;
  };
  leads?: Lead[];
  wishlists?: CrmWishlist[];
  testDrives?: any[];
  bookings?: any[];
  salesOrders?: any[];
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
  scheduledDate: string;
  actualDate?: string | null;
  notes: string;
  outcomeStatus?: string | null;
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
  desiredYearMin?: number | null;
  desiredYearMax?: number | null;
  desiredColor?: string | null;
  desiredTransmission?: string | null;
  maxBudget?: number | string | null;
  isMatched: boolean;
  matchedVehicleId?: number | null;
  matchedVehicle?: any | null;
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
  method?: FollowUpMethod;
  notes: string;
  outcomeStatus?: string;
  isCompleted?: boolean;
}

export interface CreateWishlistPayload {
  customerId: number;
  desiredBrandId?: number;
  desiredModelId?: number;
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
  email?: string;
  identityNumber?: string;
  address?: string;
  city?: string;
  occupation?: string;
  classification?: CustomerClassification;
}
