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
  | 'SOCIAL_MEDIA'
  | 'REFERRAL';

export interface CrmCustomer {
  id: number;
  fullName: string;
  phone: string;
  email?: string | null;
  identityNumber?: string | null;
  address?: string | null;
  city?: string | null;
  classification?: string;
  createdAt?: string;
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
  inquiryNotes: string;
  isAnswered: boolean;
  createdAt: string;
}

export interface CrmFollowUp {
  id: number;
  leadId: number;
  scheduledDate: string;
  actualDate?: string | null;
  notes: string;
  outcomeStatus?: string | null;
  createdAt: string;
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

export interface Lead {
  id: number;
  customerId: number;
  customer: CrmCustomer;
  assignedSalesId?: number | null;
  assignedSales?: CrmSalesUser | null;
  source: LeadSource;
  status: LeadStatus;
  budgetRange?: number | string | null;
  notes?: string | null;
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
}

export interface LeadQueryParams {
  status?: LeadStatus;
  assignedSalesId?: number;
  source?: LeadSource;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateLeadPayload {
  customerId: number;
  assignedSalesId?: number;
  source?: LeadSource;
  status?: LeadStatus;
  budgetRange?: number;
  notes?: string;
}

export interface UpdatePipelineStatusPayload {
  status: LeadStatus;
  notes?: string;
}

export interface AssignLeadPayload {
  assignedSalesId: number;
}

export interface CreateFollowUpPayload {
  scheduledDate: string;
  actualDate?: string;
  notes: string;
  outcomeStatus?: string;
}

export interface CreateWalkInLeadPayload {
  fullName: string;
  phone: string;
  email?: string;
  inquiryNotes: string;
  source?: LeadSource;
  budgetRange?: number;
  assignedSalesId?: number;
  notes?: string;
  status?: LeadStatus;
}
