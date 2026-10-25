import axios from 'axios';
import { AuthResponse, RegisterResponse, User } from '../types/auth';
import type { LeadQueryParams, CreateLeadPayload, UpdatePipelineStatusPayload, AssignLeadPayload, CreateFollowUpPayload } from '../types/crm';
export * from '../types/crm';
import { VehicleListItem, VehicleDetail, VehicleFilterParams, Brand, VehicleModel, VehicleVariant, VehicleStatus } from '../types/vehicle';

export const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('automobil-token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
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
};

// ================= VEHICLE API =================
export const vehicleApi = {
  getVehicles: async (params?: VehicleFilterParams): Promise<{
    success: boolean;
    data: { items: VehicleListItem[]; meta: { total: number; page: number; limit: number; totalPages: number } };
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
  customerId: number;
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
  createBooking: async (payload: CreateBookingPayload) => {
    const res = await api.post('/sales/bookings', payload);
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
  getSalesOrders: async (params?: any) => {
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
  assignedSalesId?: number;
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
  updateTestDriveStatus: async (id: number, payload: UpdateTestDriveStatusPayload) => {
    const res = await api.patch(`/test-drives/${id}/status`, payload);
    return res.data;
  },
  completeTestDrive: async (id: number, payload: CompleteTestDrivePayload) => {
    const res = await api.post(`/test-drives/${id}/complete`, payload);
    return res.data;
  },
};
