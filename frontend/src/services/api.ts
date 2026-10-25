import axios from 'axios';
import { AuthResponse, RegisterResponse, User } from '../types/auth';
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
};

// ================= TEST DRIVE API =================
export interface CreateTestDrivePayload {
  vehicleId: number;
  customerId?: number;
  scheduledDate: string; // ISO 8601 string
  driverLicenseNo: string;
  assignedSalesId?: number;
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
};
