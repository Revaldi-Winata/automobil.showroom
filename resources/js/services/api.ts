import axios from 'axios';
import { AuthResponse, RegisterResponse, User } from '../types/auth';
import type {
  LeadQueryParams,
  CreateLeadPayload,
  UpdatePipelineStatusPayload,
  AssignLeadPayload,
  CreateFollowUpPayload,
  QuickWalkInPayload,
  CreateWishlistPayload,
  CreateCustomerPayload,
} from '../types/crm';
export * from '../types/crm';
export * from '../types/workshop';
export * from '../types/chat';
import { VehicleListItem, VehicleDetail, VehicleFilterParams, Brand, VehicleModel, VehicleVariant, VehicleStatus } from '../types/vehicle';

export const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('automobil-token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData && config.headers) {
    delete config.headers['Content-Type'];
  }
  return config;
});

// Response interceptor to handle 401 unauthenticated
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token is invalid or expired
      if (window.location.pathname.startsWith('/dashboard')) {
        localStorage.removeItem('automobil-token');
        localStorage.removeItem('automobil-user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ================= AUTH API =================
export const authApi = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const res = await api.post('/auth/login', { email, password });
    return res.data;
  },
  register: async (payload: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    identityNumber?: string;
    address?: string;
    city?: string;
  }): Promise<RegisterResponse> => {
    const res = await api.post('/auth/register', payload);
    return res.data;
  },
  getProfile: async (): Promise<{ success: boolean; data: User }> => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  updateProfile: async (payload: {
    fullName: string;
    phone?: string;
    avatarUrl?: string;
    address?: string;
    city?: string;
    identityNumber?: string;
  }): Promise<{ success: boolean; data: User; message: string }> => {
    const res = await api.patch('/auth/profile', payload);
    return res.data;
  },
  updatePassword: async (payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ success: boolean; message: string }> => {
    const res = await api.patch('/auth/password', payload);
    return res.data;
  },
};

// ================= PUBLIC SHOWROOM API =================
export const publicShowroomApi = {
  getCatalog: async (params?: Record<string, any>) => {
    const res = await api.get('/public/vehicles', { params });
    return res.data;
  },
  getVehicleDetail: async (slugOrId: string | number) => {
    const res = await api.get(`/public/vehicles/${slugOrId}`);
    return res.data;
  },
  getFilterMetadata: async () => {
    const res = await api.get('/public/filters');
    return res.data;
  },
  getFeaturedVehicles: async (limit = 6) => {
    const res = await api.get('/public/featured-vehicles', { params: { limit } });
    return res.data;
  },
  submitInquiry: async (payload: {
    fullName: string;
    phone: string;
    email?: string;
    vehicleId?: number;
    message: string;
    preferredContact?: 'WHATSAPP' | 'PHONE' | 'EMAIL';
    _hp_verification?: string;
    _form_rendered_at?: number;
  }) => {
    const res = await api.post('/public/inquiries', payload);
    return res.data;
  },
  getFinancingProviders: async () => {
    const res = await api.get('/public/financing-providers', { params: { activeOnly: 1 } });
    return res.data;
  },
};

export const publicApi = publicShowroomApi;

// ================= VEHICLE API =================
export const vehicleApi = {
  getVehicles: async (params?: VehicleFilterParams): Promise<{
    success: boolean;
    data: {
      items: VehicleListItem[];
      meta: { total: number; page: number; limit: number; totalPages: number };
      summary: { total: number; available: number; reserved: number; sold: number };
    };
  }> => {
    const res = await api.get('/vehicles', { params });
    return res.data;
  },
  getVehicleById: async (id: number): Promise<{ success: boolean; data: VehicleDetail }> => {
    const res = await api.get(`/vehicles/${id}`);
    return res.data;
  },
  createVehicle: async (payload: {
    variantId: number;
    vin: string;
    engineNumber: string;
    plateNumber?: string;
    color: string;
    odometer?: number;
    manufactureYear: number;
    price: number;
    description?: string;
    photos?: string[];
  }) => {
    const res = await api.post('/vehicles', payload);
    return res.data;
  },
  updateStatus: async (id: number, status: VehicleStatus, notes?: string) => {
    const res = await api.patch(`/vehicles/${id}/status`, { status, notes });
    return res.data;
  },
  addPhoto: async (id: number, payload: { photoUrl: string; caption?: string; isPrimary?: boolean }) => {
    const res = await api.post(`/vehicles/${id}/photos`, payload);
    return res.data;
  },
  setPrimaryPhoto: async (id: number, photoId: number) => {
    const res = await api.patch(`/vehicles/${id}/photos/${photoId}/primary`);
    return res.data;
  },
  deletePhoto: async (id: number, photoId: number) => {
    const res = await api.delete(`/vehicles/${id}/photos/${photoId}`);
    return res.data;
  },
  getBrands: async (): Promise<{ success: boolean; data: Brand[] }> => {
    const res = await api.get('/brands');
    return res.data;
  },
  getModels: async (brandId?: number): Promise<{ success: boolean; data: VehicleModel[] }> => {
    const res = await api.get('/models', { params: { brandId } });
    return res.data;
  },
  getVariants: async (modelId?: number): Promise<{ success: boolean; data: VehicleVariant[] }> => {
    const res = await api.get('/variants', { params: { modelId } });
    return res.data;
  },
  createBrand: async (payload: { name: string; country?: string; logoUrl?: string }) => {
    const res = await api.post('/brands', payload);
    return res.data;
  },
  updateBrand: async (id: number, payload: { name: string; country?: string; logoUrl?: string }) => {
    const res = await api.put(`/brands/${id}`, payload);
    return res.data;
  },
  deleteBrand: async (id: number) => {
    const res = await api.delete(`/brands/${id}`);
    return res.data;
  },
  createModel: async (payload: { brandId: number; name: string; category: string; bodyType?: string }) => {
    const res = await api.post('/models', payload);
    return res.data;
  },
  updateModel: async (id: number, payload: { brandId: number; name: string; category: string }) => {
    const res = await api.put(`/models/${id}`, payload);
    return res.data;
  },
  deleteModel: async (id: number) => {
    const res = await api.delete(`/models/${id}`);
    return res.data;
  },
  createVariant: async (payload: {
    modelId: number;
    name: string;
    year: number;
    engineCapacity?: number;
    transmission: string;
    fuelType: string;
    seatCapacity?: number;
    basePrice: number;
  }) => {
    const res = await api.post('/variants', payload);
    return res.data;
  },
  updateVariant: async (
    id: number,
    payload: {
      modelId: number;
      name: string;
      year: number;
      engineCapacity?: number;
      transmission: string;
      fuelType: string;
      seatCapacity?: number;
      basePrice: number;
    }
  ) => {
    const res = await api.put(`/variants/${id}`, payload);
    return res.data;
  },
  deleteVariant: async (id: number) => {
    const res = await api.delete(`/variants/${id}`);
    return res.data;
  },
};

// ================= VEHICLE PROCUREMENT & STAGING API (MODUL 01) =================
export const procurementApi = {
  getProcurements: async (params?: {
    stage?: string;
    adminStatus?: string;
    inspectionStatus?: string;
    approvalStatus?: string;
    grade?: string;
    hasDiscrepancy?: boolean;
    procurementType?: string;
    conditionType?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await api.get('/vehicles/procurements', { params });
    return res.data;
  },
  getProcurementById: async (id: number) => {
    const res = await api.get(`/vehicles/procurements/${id}`);
    return res.data;
  },
  createProcurement: async (payload: any) => {
    const res = await api.post('/vehicles/procurements', payload);
    return res.data;
  },
  submitAdminAudit: async (
    id: number,
    payload: {
      checkStage: string;
      result: string;
      notes: string;
      documentUrls?: string;
    },
  ) => {
    const res = await api.post(`/vehicles/procurements/${id}/admin-audit`, payload);
    return res.data;
  },
  submitInspection: async (
    id: number,
    payload: {
      overallGrade?: string;
      isAccidentFree: boolean;
      isFloodFree: boolean;
      actualOdometer?: number;
      generalNotes?: string;
      hasDiscrepancy?: boolean;
      arrivalDiscrepancyNotes?: string;
      items: Array<{
        category: string;
        title: string;
        result: string;
        defectNotes?: string;
        defectPhotoUrl?: string;
      }>;
    },
  ) => {
    const res = await api.post(`/vehicles/procurements/${id}/inspection`, payload);
    return res.data;
  },
  addPhoto: async (
    id: number,
    payload: {
      photoUrl: string;
      fileName: string;
      fileSize: number;
      mimeType: string;
      photoAngle?: string;
      isPrimary?: boolean;
    },
  ) => {
    const res = await api.post(`/vehicles/procurements/${id}/photos`, payload);
    return res.data;
  },
  approveProcurement: async (
    id: number,
    payload: {
      sellingPrice?: number;
      yardSlotLocation?: string;
      status?: string;
      approvalNotes?: string;
    },
  ) => {
    const res = await api.patch(`/vehicles/procurements/${id}/approve`, payload);
    return res.data;
  },
  rejectProcurement: async (
    id: number,
    payload: {
      rejectionReason: string;
    },
  ) => {
    const res = await api.patch(`/vehicles/procurements/${id}/reject`, payload);
    return res.data;
  },
  getInspectionTemplate: async () => {
    const res = await api.get('/vehicles/procurements/inspection-template');
    return res.data;
  },
};

// ================= USERS API =================
export const userApi = {
  getUsers: async (params?: { search?: string; role?: string; page?: number; limit?: number }) => {
    const res = await api.get('/users', { params });
    return res.data;
  },
  createUser: async (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    role: string;
    isActive?: boolean;
  }) => {
    const res = await api.post('/users', payload);
    return res.data;
  },
  updateUser: async (id: number, payload: {
    fullName?: string;
    phone?: string;
    role?: string;
    isActive?: boolean;
    password?: string;
  }) => {
    const res = await api.patch(`/users/${id}`, payload);
    return res.data;
  },
};

// ================= CRM API =================
export interface CreateInquiryPayload {
  fullName: string;
  phone: string;
  email?: string;
  inquiryNotes: string;
  vehicleId?: number;
  source?: string;
  budgetRange?: number;
  customerId?: number;
  notes?: string;
}

export const crmApi = {
  createInquiry: async (payload: CreateInquiryPayload) => {
    const res = await api.post('/crm/inquiries', payload);
    return res.data;
  },
  getPipelineSummary: async () => {
    const res = await api.get('/crm/pipeline-summary');
    return res.data;
  },
  getLeads: async (params?: LeadQueryParams) => {
    const res = await api.get('/crm/leads', { params });
    return res.data;
  },
  getLeadById: async (id: number) => {
    const res = await api.get(`/crm/leads/${id}`);
    return res.data;
  },
  createLead: async (payload: CreateLeadPayload) => {
    const res = await api.post('/crm/leads', payload);
    return res.data;
  },
  updatePipelineStatus: async (id: number, payload: UpdatePipelineStatusPayload) => {
    const res = await api.patch(`/crm/leads/${id}/pipeline-status`, payload);
    return res.data;
  },
  assignLead: async (id: number, payload: AssignLeadPayload) => {
    const res = await api.patch(`/crm/leads/${id}/assign`, payload);
    return res.data;
  },
  createFollowUp: async (id: number, payload: CreateFollowUpPayload) => {
    const res = await api.post(`/crm/leads/${id}/follow-ups`, payload);
    return res.data;
  },
  createQuickWalkIn: async (payload: QuickWalkInPayload) => {
    const res = await api.post('/crm/leads/walk-in', payload);
    return res.data;
  },
  revealContact: async (id: number) => {
    const res = await api.post(`/crm/leads/${id}/reveal-contact`);
    return res.data;
  },
  roundRobinAssign: async (id: number) => {
    const res = await api.post(`/crm/leads/${id}/round-robin`);
    return res.data;
  },
  getInquiries: async (isAnswered?: boolean) => {
    const res = await api.get('/crm/inquiries', {
      params: isAnswered !== undefined ? { isAnswered } : undefined,
    });
    return res.data;
  },
  answerInquiry: async (id: number) => {
    const res = await api.patch(`/crm/inquiries/${id}/answer`);
    return res.data;
  },
  getActivities: async (params?: {
    status?: 'PENDING' | 'COMPLETED' | 'ALL';
    method?: string;
    search?: string;
    scheduledDate?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await api.get('/crm/activities', { params });
    return res.data;
  },
  updateFollowUp: async (id: number, payload: { method?: string; scheduledDate?: string; notes?: string }) => {
    const res = await api.patch(`/crm/follow-ups/${id}`, payload);
    return res.data;
  },
  completeFollowUp: async (id: number, outcomeNotes: string) => {
    const res = await api.patch(`/crm/follow-ups/${id}/complete`, { outcomeNotes });
    return res.data;
  },
  getCustomers: async (params?: { search?: string; classification?: string; page?: number; limit?: number }) => {
    const res = await api.get('/crm/customers', { params });
    return res.data;
  },
  getCustomerById: async (id: number) => {
    const res = await api.get(`/crm/customers/${id}`);
    return res.data;
  },
  createCustomer: async (payload: CreateCustomerPayload) => {
    const res = await api.post('/crm/customers', payload);
    return res.data;
  },
  updateCustomer: async (id: number, payload: Partial<CreateCustomerPayload>) => {
    const res = await api.patch(`/crm/customers/${id}`, payload);
    return res.data;
  },
  createWishlist: async (customerId: number, payload: CreateWishlistPayload) => {
    const res = await api.post(`/crm/customers/${customerId}/wishlist`, payload);
    return res.data;
  },
  getWishlistMatches: async (wishlistId?: number) => {
    const res = await api.get('/crm/wishlists/matches', {
      params: wishlistId ? { wishlistId } : undefined,
    });
    return res.data;
  },
  getAnalytics: async (period?: 'all' | 'today' | 'week' | 'month', salesId?: number) => {
    const res = await api.get('/crm/analytics', {
      params: { period: period || 'all', salesId },
    });
    return res.data;
  },
};

// ================= SALES API (QUOTATIONS, BOOKINGS & SALES ORDERS) =================
export interface CreateQuotationPayload {
  leadId: number;
  vehicleId: number;
  vehiclePrice?: number;
  discountAmount?: number;
  estimatedTradeIn?: number;
  validUntil?: string;
  notes?: string;
}

export interface CreateBookingPayload {
  vehicleId: number;
  customerId?: number;
  quotationId?: number;
  bookingFee: number;
  expiresAt?: string;
  notes?: string;
}

export interface CreateSalesOrderPayload {
  bookingId: number;
  additionalCosts?: number;
  salesId?: number;
  orderNotes?: string;
}

export const salesApi = {
  createQuotation: async (payload: CreateQuotationPayload) => {
    const res = await api.post('/sales/quotations', payload);
    return res.data;
  },
  getQuotations: async (params?: any) => {
    const res = await api.get('/sales/quotations', { params });
    return res.data;
  },
  getQuotationById: async (id: number) => {
    const res = await api.get(`/sales/quotations/${id}`);
    return res.data;
  },
  approveQuotation: async (id: number, approvalNotes?: string) => {
    const res = await api.patch(`/sales/quotations/${id}/approve`, { approvalNotes });
    return res.data;
  },
  rejectQuotation: async (id: number, rejectionNotes?: string) => {
    const res = await api.patch(`/sales/quotations/${id}/reject`, { rejectionNotes });
    return res.data;
  },
  createBooking: async (payload: CreateBookingPayload) => {
    const res = await api.post('/sales/bookings', payload);
    return res.data;
  },
  cancelBooking: async (id: number, reason?: string) => {
    const res = await api.patch(`/sales/bookings/${id}/cancel`, { reason });
    return res.data;
  },
  releaseExpiredBookings: async () => {
    const res = await api.post('/sales/bookings/release-expired');
    return res.data;
  },
  getBookings: async (params?: any) => {
    const res = await api.get('/sales/bookings', { params });
    return res.data;
  },
  getBookingById: async (id: number) => {
    const res = await api.get(`/sales/bookings/${id}`);
    return res.data;
  },
  createSalesOrder: async (payload: CreateSalesOrderPayload) => {
    const res = await api.post('/sales/orders', payload);
    return res.data;
  },
  updateSalesOrderStatus: async (id: number, payload: { status: string; notes?: string }) => {
    const res = await api.patch(`/sales/orders/${id}/status`, payload);
    return res.data;
  },
  getSalesOrders: async (params?: {
    status?: string;
    cashierStatus?: string;
    channel?: string;
    search?: string;
    page?: number;
    per_page?: number;
    limit?: number;
  }) => {
    const res = await api.get('/sales/orders', { params });
    return res.data;
  },
  getSalesOrderById: async (id: number) => {
    const res = await api.get(`/sales/orders/${id}`);
    return res.data;
  },
};

// ================= TEST DRIVE API =================
export interface CreateTestDrivePayload {
  vehicleId: number;
  customerId?: number;
  scheduledDate: string; // ISO 8601 string
  driverLicenseNo: string;
  bookingSource?: 'OFFLINE_WALKIN' | 'CUSTOMER_SELF' | 'SALES_ONLINE';
  assignedSalesId?: number;
  salesNotes?: string;
}

export interface UpdateTestDriveStatusPayload {
  status: 'CONFIRMED' | 'RESCHEDULED' | 'CANCELLED';
  rescheduledDate?: string;
  salesNotes?: string;
}

export interface CompleteTestDrivePayload {
  customerFeedback: string;
  salesNotes?: string;
  proceedToQuotation?: boolean;
}

export interface StartTestDrivePayload {
  startOdometer: number;
  preInspectionNotes?: string;
  assignedSalesId?: number;
}

export interface CompleteTestDriveSessionPayload {
  endOdometer: number;
  postConditionStatus: 'AMAN_NORMAL' | 'BARET_RINGAN' | 'INSIDEN_RUSAK';
  incidentNotes?: string;
  customerFeedback?: string;
  salesNotes?: string;
}

export const testDriveApi = {
  createTestDrive: async (payload: CreateTestDrivePayload) => {
    const res = await api.post('/test-drives', payload);
    return res.data;
  },
  getTestDrives: async (params?: any) => {
    const res = await api.get('/test-drives', { params });
    return res.data;
  },
  getTestDriveById: async (id: number) => {
    const res = await api.get(`/test-drives/${id}`);
    return res.data;
  },
  claimTestDrive: async (id: number) => {
    const res = await api.patch(`/test-drives/${id}/claim`);
    return res.data;
  },
  startTestDriveSession: async (id: number, payload: StartTestDrivePayload) => {
    const res = await api.post(`/test-drives/${id}/start-session`, payload);
    return res.data;
  },
  completeTestDriveSession: async (id: number, payload: CompleteTestDriveSessionPayload) => {
    const res = await api.post(`/test-drives/${id}/complete-session`, payload);
    return res.data;
  },
  updateTestDriveStatus: async (id: number, payload: UpdateTestDriveStatusPayload) => {
    const res = await api.patch(`/test-drives/${id}/status`, payload);
    return res.data;
  },
  completeTestDrive: async (id: number, payload: CompleteTestDrivePayload) => {
    const res = await api.post(`/test-drives/${id}/complete`, payload);
    return res.data;
  },
};

// ================= FINANCING API =================
export interface CalculateSimulationPayload {
  vehiclePrice: number;
  downPaymentPercentage: number;
  tenorMonths: number;
  annualInterestRate: number;
}

export interface CreateFinancingPayload {
  salesOrderId: number;
  leasingProviderId: number;
  leasingProviderName?: string;
  downPayment: number;
  financedAmount: number;
  tenorMonths: number;
  annualInterestRate: number;
  estimatedMonthlyCost?: number;
  approvalNotes?: string;
}

export interface LeasingProvider {
  id: number;
  name: string;
  code: string | null;
  defaultInterestRate: number;
  isActive: boolean;
  applicationsCount: number;
}

export interface LeasingProviderPayload {
  name: string;
  code?: string | null;
  defaultInterestRate: number;
  isActive?: boolean;
}

export const financingApi = {
  calculateSimulation: async (payload: CalculateSimulationPayload) => {
    const res = await api.post('/financing/calculate-simulation', payload);
    return res.data;
  },
  createApplication: async (payload: CreateFinancingPayload) => {
    const res = await api.post('/financing/applications', payload);
    return res.data;
  },
  getApplications: async (params?: {
    status?: string;
    salesOrderId?: number;
    search?: string;
    page?: number;
    perPage?: number;
    limit?: number;
  }) => {
    const res = await api.get('/financing/applications', { params });
    return res.data;
  },
  getApplicationById: async (id: number) => {
    const res = await api.get(`/financing/applications/${id}`);
    return res.data;
  },
  updateStatus: async (
    id: number,
    payload: { status: string; approvalNotes?: string; autoRecordDisbursement?: boolean }
  ) => {
    const res = await api.patch(`/financing/applications/${id}/status`, payload);
    return res.data;
  },
  getProviders: async (params?: { activeOnly?: boolean }) => {
    const res = await api.get('/financing/providers', { params });
    return res.data;
  },
  createProvider: async (payload: LeasingProviderPayload) => {
    const res = await api.post('/financing/providers', payload);
    return res.data;
  },
  updateProvider: async (id: number, payload: LeasingProviderPayload & { isActive: boolean }) => {
    const res = await api.put(`/financing/providers/${id}`, payload);
    return res.data;
  },
  deleteProvider: async (id: number) => {
    const res = await api.delete(`/financing/providers/${id}`);
    return res.data;
  },
};

// ================= TRADE-IN API =================
export interface CreateTradeInPayload {
  salesOrderId: number;
  vehicleBrand: string;
  vehicleModel: string;
  manufactureYear: number;
  odometerReading: number;
  licensePlate: string;
  overallCondition: string;
  inspectionReport?: string;
  appraisedValue: number;
}

export const tradeInApi = {
  requestTradeIn: async (payload: Partial<CreateTradeInPayload> & {
    salesOrderId: number;
    vehicleBrand: string;
    vehicleModel: string;
    manufactureYear: number;
    odometerReading: number;
    licensePlate: string;
  }) => {
    const res = await api.post('/trade-in/request', payload);
    return res.data;
  },
  recordAppraisal: async (payload: CreateTradeInPayload) => {
    const res = await api.post('/trade-in/appraise', payload);
    return res.data;
  },
  getAppraisals: async (params?: any) => {
    const res = await api.get('/trade-in', { params });
    return res.data;
  },
  getAppraisalById: async (id: number) => {
    const res = await api.get(`/trade-in/${id}`);
    return res.data;
  },
  approveAppraisal: async (id: number, payload: { approved: boolean; notes?: string }) => {
    const res = await api.patch(`/trade-in/${id}/approve`, payload);
    return res.data;
  },
};

// ================= PAYMENTS API =================
export interface CreatePaymentPayload {
  salesOrderId?: number;
  workOrderId?: number;
  sparePartSaleId?: number;
  transactionCategory?: 'SALES' | 'WORKSHOP' | 'SPARE_PARTS';
  amount: number;
  paymentType: 'BOOKING_FEE' | 'DOWN_PAYMENT' | 'SETTLEMENT' | 'SERVICE_FEE' | 'SPARE_PART_SALE';
  paymentMethod: 'BANK_TRANSFER' | 'CASH' | 'QRIS' | 'DEBIT_CARD' | 'CREDIT_CARD' | 'LEASING_DISBURSEMENT';
  referenceProof?: string;
  proofImage?: File | null;
}

const buildFormData = (obj: Record<string, any>): FormData => {
  const fd = new FormData();
  Object.entries(obj).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      fd.append(key, val instanceof File ? val : String(val));
    }
  });
  return fd;
};

export const paymentsApi = {
  recordPayment: async (payload: CreatePaymentPayload) => {
    if (payload.proofImage || payload.transactionCategory === 'SALES') {
      const fd = buildFormData(payload);
      const res = await api.post('/payments', fd);
      return res.data;
    }
    const res = await api.post('/payments', payload);
    return res.data;
  },
  getPayments: async (params?: any) => {
    const res = await api.get('/payments', { params });
    return res.data;
  },
  exportPaymentsCsv: async (params?: Record<string, any>) => {
    const res = await api.get('/payments/export', {
      params,
      responseType: 'blob',
    });
    return res.data;
  },
  getPaymentById: async (id: number) => {
    const res = await api.get(`/payments/${id}`);
    return res.data;
  },
  getPaymentReceipt: async (id: number) => {
    const res = await api.get(`/payments/${id}/receipt`);
    return res.data;
  },
  getFinancialSummary: async () => {
    const res = await api.get('/payments/summary');
    return res.data;
  },
  getCashierDailySummary: async () => {
    const res = await api.get('/payments/daily-analytics');
    return res.data;
  },
  verifyPayment: async (
    id: number,
    payload: {
      status: 'VERIFIED' | 'REJECTED';
      notes?: string;
      paymentMethod?: string;
      cashReceived?: number;
      referenceProof?: string;
      proofImage?: File | null;
    }
  ) => {
    if (payload.proofImage) {
      const fd = buildFormData({ ...payload, _method: 'PATCH' });
      const res = await api.post(`/payments/${id}/verify`, fd);
      return res.data;
    }
    const { proofImage: _ignored, ...jsonPayload } = payload;
    const res = await api.patch(`/payments/${id}/verify`, jsonPayload);
    return res.data;
  },
  refundPayment: async (
    id: number,
    payload: {
      refundAmount: number;
      reason: string;
      referenceProof?: string;
      proofImage?: File | null;
    }
  ) => {
    if (payload.proofImage || payload.referenceProof) {
      const fd = buildFormData(payload);
      const res = await api.post(`/payments/${id}/refund`, fd);
      return res.data;
    }
    const res = await api.post(`/payments/${id}/refund`, {
      refundAmount: payload.refundAmount,
      reason: payload.reason,
    });
    return res.data;
  },
  getCommissions: async (params?: any) => {
    const res = await api.get('/payments/commissions', { params });
    return res.data;
  },
  disburseCommission: async (salesOrderId: number, payload?: { notes?: string }) => {
    const res = await api.post(`/payments/commissions/${salesOrderId}/disburse`, payload || {});
    return res.data;
  },
};

// ================= AFTER-SALES & WARRANTY API =================
export interface ScheduleHandoverPayload {
  salesOrderId: number;
  scheduledDate: string;
  notes?: string;
}

export interface RescheduleHandoverPayload {
  scheduledDate: string;
  notes?: string;
}

export interface CompleteHandoverPayload {
  actualHandoverDate?: string;
  checklist: Record<string, boolean>;
  customerSignUrl?: string;
  notes?: string;
}

export const afterSalesApi = {
  getSummary: async () => {
    const res = await api.get('/after-sales/summary');
    return res.data;
  },
  getEligibleOrders: async () => {
    const res = await api.get('/after-sales/eligible-orders');
    return res.data;
  },
  getHandovers: async (params?: { status?: string }) => {
    const res = await api.get('/after-sales/handovers', { params });
    return res.data;
  },
  getHandoverById: async (id: number) => {
    const res = await api.get(`/after-sales/handovers/${id}`);
    return res.data;
  },
  scheduleHandover: async (payload: ScheduleHandoverPayload) => {
    const res = await api.post('/after-sales/handovers', payload);
    return res.data;
  },
  rescheduleHandover: async (id: number, payload: RescheduleHandoverPayload) => {
    const res = await api.patch(`/after-sales/handovers/${id}/reschedule`, payload);
    return res.data;
  },
  completeHandover: async (id: number, payload: CompleteHandoverPayload) => {
    const res = await api.patch(`/after-sales/handovers/${id}/complete`, payload);
    return res.data;
  },
  getWarranties: async (vehicleId?: number) => {
    const res = await api.get('/after-sales/warranties', {
      params: vehicleId ? { vehicleId } : undefined,
    });
    return res.data;
  },
  getWarrantyById: async (id: number) => {
    const res = await api.get(`/after-sales/warranties/${id}`);
    return res.data;
  },
  getReminders: async (params?: { isSent?: boolean; customerId?: number }) => {
    const res = await api.get('/after-sales/reminders', { params });
    return res.data;
  },
  getVehicles: async () => {
    const res = await api.get('/after-sales/vehicles');
    return res.data;
  },
  createReminder: async (payload: {
    customerId: number;
    reminderDate: string;
    serviceMileage: number;
    reminderNotes: string;
  }) => {
    const res = await api.post('/after-sales/reminders', payload);
    return res.data;
  },
  markReminderSent: async (id: number) => {
    const res = await api.patch(`/after-sales/reminders/${id}/send`);
    return res.data;
  },
};

// ================= WORKSHOP & WORK ORDERS API =================
export interface CreateWorkOrderPayload {
  customerId: number;
  vehicleId: number;
  assignedMechanicId?: number;
  currentMileage: number;
  customerComplaint: string;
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

export const workshopApi = {
  getSummary: async () => {
    const res = await api.get('/workshop/summary');
    return res.data;
  },
  getAnalytics: async () => {
    const res = await api.get('/workshop/analytics');
    return res.data;
  },
  getMechanics: async () => {
    const res = await api.get('/workshop/mechanics');
    return res.data;
  },
  getWorkOrders: async (params?: any) => {
    const res = await api.get('/workshop/work-orders', { params });
    return res.data;
  },
  getServiceLogs: async (params?: any) => {
    const res = await api.get('/workshop/logs', { params });
    return res.data;
  },
  getWorkOrderById: async (id: number) => {
    const res = await api.get(`/workshop/work-orders/${id}`);
    return res.data;
  },
  createWorkOrder: async (payload: CreateWorkOrderPayload) => {
    const res = await api.post('/workshop/work-orders', payload);
    return res.data;
  },
  createIntakeTicket: async (payload: any) => {
    const res = await api.post('/workshop/intake-ticket', payload);
    return res.data;
  },
  bringToPit: async (id: number, payload?: any) => {
    const res = await api.post(`/workshop/work-orders/${id}/move-to-pit`, payload || {});
    return res.data;
  },
  assignMechanic: async (id: number, payload: { mechanicId?: number; mechanicIds?: number[] }) => {
    const res = await api.patch(`/workshop/work-orders/${id}/assign-mechanic`, payload);
    return res.data;
  },
  submitEstimation: async (id: number, payload: any) => {
    const res = await api.post(`/workshop/work-orders/${id}/submit-estimation`, payload);
    return res.data;
  },
  getInvoice: async (id: number) => {
    const res = await api.get(`/workshop/work-orders/${id}/invoice`);
    return res.data;
  },
  addPartToWorkOrder: async (id: number, payload: AddWorkOrderPartPayload) => {
    const res = await api.post(`/workshop/work-orders/${id}/parts`, payload);
    return res.data;
  },
  startWorkOrder: async (id: number) => {
    const res = await api.patch(`/workshop/work-orders/${id}/start`);
    return res.data;
  },
  completeWorkOrder: async (id: number, payload: CompleteWorkOrderPayload) => {
    const res = await api.patch(`/workshop/work-orders/${id}/complete`, payload);
    return res.data;
  },
  cancelWorkOrder: async (id: number) => {
    const res = await api.patch(`/workshop/work-orders/${id}/cancel`);
    return res.data;
  },
  // Reservations (SA & Customer)
  getReservations: async (params?: { status?: string; search?: string }) => {
    const res = await api.get('/workshop/reservations', { params });
    return res.data;
  },
  checkInReservation: async (id: number) => {
    const res = await api.post(`/workshop/reservations/${id}/check-in`);
    return res.data;
  },
  cancelReservationByStaff: async (id: number) => {
    const res = await api.patch(`/workshop/reservations/${id}/cancel`);
    return res.data;
  },
  getMyShowroomVehicles: async () => {
    const res = await api.get('/service-reservations/my-vehicles');
    return res.data;
  },
  getMyReservations: async () => {
    const res = await api.get('/service-reservations/my');
    return res.data;
  },
  createReservation: async (payload: any) => {
    const res = await api.post('/service-reservations', payload);
    return res.data;
  },
  cancelMyReservation: async (id: number) => {
    const res = await api.patch(`/service-reservations/${id}/cancel`);
    return res.data;
  },
};

// ================= MECHANICS API =================
export const mechanicApi = {
  getMechanics: async (params?: { status?: string; search?: string }) => {
    const res = await api.get('/mechanics', { params });
    return res.data;
  },
  getMechanicById: async (id: number) => {
    const res = await api.get(`/mechanics/${id}`);
    return res.data;
  },
  createMechanic: async (payload: any) => {
    const res = await api.post('/mechanics', payload);
    return res.data;
  },
  updateMechanic: async (id: number, payload: any) => {
    const res = await api.patch(`/mechanics/${id}`, payload);
    return res.data;
  },
  deleteMechanic: async (id: number) => {
    const res = await api.delete(`/mechanics/${id}`);
    return res.data;
  },
  getEvaluations: async (id: number) => {
    const res = await api.get(`/mechanics/${id}/evaluations`);
    return res.data;
  },
  addEvaluation: async (id: number, payload: any) => {
    const res = await api.post(`/mechanics/${id}/evaluations`, payload);
    return res.data;
  },
  recordAttendance: async (id: number, payload: any) => {
    const res = await api.post(`/mechanics/${id}/attendance`, payload);
    return res.data;
  },
};

// ================= SPARE PARTS API =================
export interface CreateSparePartPayload {
  partNumber: string;
  name: string;
  categoryId: number;
  initialStock?: number;
  minStockThreshold?: number;
  unitPrice: number;
  unitOfMeasure?: string;
}

export interface AdjustStockPayload {
  type: 'RESTOCK' | 'CONSUMPTION_WORK_ORDER' | 'CORRECTION_MANUAL' | 'OTC_SALE';
  quantityDelta: number;
  referenceNote?: string;
}

export const sparePartsApi = {
  getAnalytics: async () => {
    const res = await api.get('/spare-parts/analytics');
    return res.data;
  },
  getSpareParts: async (params?: any) => {
    const res = await api.get('/spare-parts', { params });
    return res.data;
  },
  getSparePartById: async (id: number) => {
    const res = await api.get(`/spare-parts/${id}`);
    return res.data;
  },
  getCategories: async () => {
    const res = await api.get('/spare-parts/categories');
    return res.data;
  },
  createCategory: async (payload: { name: string; description?: string }) => {
    const res = await api.post('/spare-parts/categories', payload);
    return res.data;
  },
  deleteCategory: async (id: number) => {
    const res = await api.delete(`/spare-parts/categories/${id}`);
    return res.data;
  },
  createSparePart: async (payload: CreateSparePartPayload) => {
    const res = await api.post('/spare-parts', payload);
    return res.data;
  },
  updateSparePart: async (id: number, payload: any) => {
    const res = await api.patch(`/spare-parts/${id}`, payload);
    return res.data;
  },
  deleteSparePart: async (id: number) => {
    const res = await api.delete(`/spare-parts/${id}`);
    return res.data;
  },
  adjustStock: async (id: number, payload: AdjustStockPayload) => {
    const res = await api.post(`/spare-parts/${id}/adjust-stock`, payload);
    return res.data;
  },
  directSale: async (payload: any) => {
    const res = await api.post('/spare-parts/direct-sale', payload);
    return res.data;
  },
  getTransactions: async () => {
    const res = await api.get('/spare-parts/transactions');
    return res.data;
  },
  getLowStockAlerts: async () => {
    const res = await api.get('/spare-parts/alerts/low-stock');
    return res.data;
  },
  getHistories: async (params?: any) => {
    const res = await api.get('/spare-parts/histories', {
      params: typeof params === 'number' ? { sparePartId: params } : params,
    });
    return res.data;
  },
};

// ================= REPORTS & ANALYTICS API =================
export type KpiFormat = 'number' | 'currency' | 'unit';
export type DashboardBadgeVariant = 'default' | 'secondary' | 'warning' | 'destructive' | 'success';

export interface DashboardKpiItem {
  key: string;
  label: string;
  value: number;
  format: KpiFormat;
  subtext: string;
}

export interface DashboardListItem {
  id: number | string;
  title: string;
  subtitle: string;
  badge: string;
  badgeVariant: DashboardBadgeVariant;
  meta: string;
  href: string;
}

export interface DashboardOverviewData {
  role: string;
  generatedAt: string;
  kpis: DashboardKpiItem[];
  lists: {
    primary: DashboardListItem[];
    secondary: DashboardListItem[];
  };
}

export const reportsApi = {
  getDashboard: async (): Promise<{
    success: boolean;
    statusCode: number;
    data: DashboardOverviewData;
  }> => {
    const res = await api.get('/reports/dashboard');
    return res.data;
  },
};

// ================= WEB CHAT INQUIRY BRIDGE API =================
export const webChatApi = {
  // Public
  initGuestChat: async (payload: {
    sessionToken?: string | null;
    name: string;
    phone: string;
    vehicleId?: number | null;
    initialMessage: string;
    _hp_verification?: string;
  }) => {
    const res = await api.post('/public/web-chat/init', payload);
    return res.data;
  },
  sendGuestMessage: async (payload: { sessionToken: string; roomId: number; message: string }) => {
    const res = await api.post('/public/web-chat/messages', payload);
    return res.data;
  },
  pollGuestMessages: async (sessionToken: string, roomId: number, lastMessageId?: number) => {
    const res = await api.get('/public/web-chat/messages', {
      params: { sessionToken, roomId, lastMessageId },
    });
    return res.data;
  },
  // Admin
  getRooms: async (params?: { status?: string; search?: string; page?: number; perPage?: number }) => {
    const res = await api.get('/admin/web-chat/rooms', { params });
    return res.data;
  },
  getRoomMessages: async (id: number) => {
    const res = await api.get(`/admin/web-chat/rooms/${id}/messages`);
    return res.data;
  },
  sendAdminMessage: async (id: number, message: string) => {
    const res = await api.post(`/admin/web-chat/rooms/${id}/messages`, { message });
    return res.data;
  },
  closeRoom: async (id: number) => {
    const res = await api.patch(`/admin/web-chat/rooms/${id}/close`);
    return res.data;
  },
  convertLead: async (id: number, payload?: { priorityScore?: number; budgetRange?: number; notes?: string }) => {
    const res = await api.post(`/admin/web-chat/rooms/${id}/convert-lead`, payload || {});
    return res.data;
  },
  downloadExportCsv: async (startDate?: string, endDate?: string) => {
    const res = await api.get('/admin/web-chat/export', {
      params: { startDate, endDate },
      responseType: 'blob',
    });
    return res.data;
  },
};

// ================= CUSTOMER PORTAL API =================
export const customerPortalApi = {
  getOverview: async () => {
    const res = await api.get('/customer/overview');
    return res.data;
  },
  getChatRoom: async () => {
    const res = await api.get('/customer/web-chat/room');
    return res.data;
  },
  getChatMessages: async (roomId: number, afterId?: number) => {
    const res = await api.get('/customer/web-chat/messages', {
      params: { roomId, ...(afterId ? { afterId } : {}) },
    });
    return res.data;
  },
  sendChatMessage: async (payload: { message: string; vehicleId?: number | null; roomId?: number | null }) => {
    const res = await api.post('/customer/web-chat/messages', payload);
    return res.data;
  },
  getProfile: async () => {
    const res = await api.get('/customer/profile');
    return res.data;
  },
  updateProfile: async (payload: {
    fullName: string;
    phone: string;
    address?: string | null;
    city?: string | null;
    identityNumber?: string | null;
  }) => {
    const res = await api.put('/customer/profile', payload);
    return res.data;
  },
};
