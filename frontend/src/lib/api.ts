import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem('automobil_auth_token') ||
    localStorage.getItem('token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Don't auto-redirect on check /me failure
      if (!error.config?.url?.includes('/auth/me')) {
        localStorage.removeItem('automobil_auth_token');
        localStorage.removeItem('token');
        localStorage.removeItem('automobil_auth_user');
        localStorage.removeItem('user');
      }
    }
    return Promise.reject(error);
  }
);

// Standard Response Envelope
export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  data: T;
  message?: string;
}

// 1. Dashboard Summary Data Contract (GET /api/reports/dashboard)
export interface MonthlyRevenueSummary {
  amount: number;
  totalRevenue: number;
  targetRevenue: number;
  pacingPercentage: number;
  currency: string;
  formatted: string;
  amountEur?: number;
  targetEur?: number;
  formattedEur?: string;
}

export interface SpkBookingsSummary {
  total: number;
  confirmed: number;
  pending: number;
  thisWeek: number;
}

export interface PendingLeasesSummary {
  total: number;
  submitted: number;
  underReview: number;
}

export interface ServiceBacklogSummary {
  total: number;
  inProgress: number;
  waitingParts: number;
  totalStalls: number;
  stallUtilizationPercent: number;
}

export interface ShowroomReadySummary {
  availableUnits: number;
  totalBays: number;
  ratio: number;
  percentage: number;
  formatted: string;
}

export interface TestDriveQueueSummary {
  activeConfirmed: number;
  capacity: number;
  ratio: number;
  percentage: number;
  formatted: string;
}

export interface DashboardSummaryData {
  monthlyRevenue: MonthlyRevenueSummary;
  spkBookings: SpkBookingsSummary;
  pendingLeases: PendingLeasesSummary;
  serviceBacklog: ServiceBacklogSummary;
  showroomReady: ShowroomReadySummary;
  testDriveQueue: TestDriveQueueSummary;
  vehicles?: {
    total: number;
    available: number;
    reserved: number;
    sold: number;
  };
  sales?: {
    monthlyRevenue: number;
    activeLeads: number;
    testDrivesThisMonth: number;
    spkBookingsThisWeek: number;
  };
  workshop?: {
    activeWorkOrders: number;
    completedThisMonth: number;
    serviceBacklog: number;
  };
  inventoryAlerts?: {
    lowStockPartsCount: number;
  };
}

// 2. Executive KPI & Recharts Chart Data (GET /api/reports/kpi)
export interface RevenueTrendItem {
  month: string;
  monthKey?: string;
  revenue: number;
  omzet?: number;
  target: number;
  orderCount?: number;
  formattedRevenue?: string;
  formattedTarget?: string;
}

export interface BranchFleetItem {
  branch: string;
  name?: string;
  branchCode?: string;
  totalFleet: number;
  activeFleet: number;
  available: number;
  testDrive: number;
  maintenance: number;
  utilizationRate: number;
  capacity: number;
}

export interface KpiReportData {
  kpi?: {
    totalVehicles: number;
    availableVehicles: number;
    totalOrders: number;
    totalLeads: number;
    activeWorkOrders: number;
  };
  revenueTrend: RevenueTrendItem[];
  branchFleet: BranchFleetItem[];
  fleetUtilization?: BranchFleetItem[];
  recentActivity?: Array<{
    title: string;
    time: string;
    type: string;
  }>;
}

// 3. Vehicle Inventory Types (GET /api/vehicles, POST /api/vehicles, PATCH /api/vehicles/:id/status)
export interface BackendVehicle {
  id: number;
  variantId: number;
  vin: string;
  engineNumber: string;
  plateNumber?: string;
  color: string;
  odometer: number;
  manufactureYear: number;
  price: string | number;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'INACTIVE';
  description?: string;
  isTradeInStock?: boolean;
  branch?: string;
  createdAt?: string;
  updatedAt?: string;
  variant?: {
    id: number;
    modelId: number;
    name: string;
    year: number;
    engineCapacity?: number;
    transmission: string;
    fuelType: string;
    seatCapacity?: number;
    basePrice: string | number;
    model?: {
      id: number;
      brandId: number;
      name: string;
      category: string;
      brand?: {
        id: number;
        name: string;
        country?: string;
        logoUrl?: string;
      };
    };
  };
  photos?: Array<{
    id: number;
    photoUrl: string;
    isPrimary: boolean;
    caption?: string;
  }>;
}

export interface CreateVehiclePayload {
  vin: string;
  modelName?: string;
  brandName?: string;
  variantId?: number;
  price?: number | string;
  branch?: string;
  color?: string;
  powertrain?: string;
  batteryRange?: string;
  transmission?: string;
  odometer?: number;
  manufactureYear?: number;
  status?: string;
  description?: string;
}

// High-Fidelity Offline / Dev Fallbacks
export const FALLBACK_DASHBOARD_SUMMARY: DashboardSummaryData = {
  monthlyRevenue: {
    amount: 8450000000,
    totalRevenue: 8450000000,
    targetRevenue: 10000000000,
    pacingPercentage: 84.5,
    currency: 'IDR',
    formatted: 'Rp 8.450.000.000',
    amountEur: 497058.82,
    targetEur: 588235.29,
    formattedEur: '€4.82M',
  },
  spkBookings: {
    total: 342,
    confirmed: 280,
    pending: 62,
    thisWeek: 342,
  },
  pendingLeases: {
    total: 48,
    submitted: 30,
    underReview: 18,
  },
  serviceBacklog: {
    total: 12,
    inProgress: 8,
    waitingParts: 4,
    totalStalls: 14,
    stallUtilizationPercent: 85.7,
  },
  showroomReady: {
    availableUnits: 78,
    totalBays: 100,
    ratio: 0.78,
    percentage: 78.0,
    formatted: '78/100 bays (78%)',
  },
  testDriveQueue: {
    activeConfirmed: 25,
    capacity: 40,
    ratio: 0.625,
    percentage: 63.0,
    formatted: '25/40 fleet (63%)',
  },
  vehicles: {
    total: 25,
    available: 16,
    reserved: 5,
    sold: 4,
  },
  sales: {
    monthlyRevenue: 8450000000,
    activeLeads: 38,
    testDrivesThisMonth: 24,
    spkBookingsThisWeek: 342,
  },
  workshop: {
    activeWorkOrders: 12,
    completedThisMonth: 48,
    serviceBacklog: 12,
  },
  inventoryAlerts: {
    lowStockPartsCount: 3,
  },
};

export const FALLBACK_CHART_DATA: KpiReportData = {
  revenueTrend: [
    { month: 'May', revenue: 2.8, target: 2.5, orderCount: 190 },
    { month: 'Jun', revenue: 3.2, target: 2.8, orderCount: 230 },
    { month: 'Jul', revenue: 3.6, target: 3.0, orderCount: 270 },
    { month: 'Aug', revenue: 4.1, target: 3.4, orderCount: 310 },
    { month: 'Sep', revenue: 4.5, target: 3.8, orderCount: 325 },
    { month: 'Oct', revenue: 4.82, target: 4.0, orderCount: 342 },
  ],
  branchFleet: [
    { branch: 'BSD', totalFleet: 90, activeFleet: 78, available: 48, testDrive: 30, maintenance: 12, utilizationRate: 86.6, capacity: 100 },
    { branch: 'SCBD', totalFleet: 70, activeFleet: 64, available: 42, testDrive: 22, maintenance: 6, utilizationRate: 91.4, capacity: 80 },
    { branch: 'PIK 2', totalFleet: 60, activeFleet: 52, available: 34, testDrive: 18, maintenance: 8, utilizationRate: 86.6, capacity: 70 },
    { branch: 'Surabaya', totalFleet: 55, activeFleet: 44, available: 26, testDrive: 18, maintenance: 11, utilizationRate: 80.0, capacity: 60 },
    { branch: 'Bandung', totalFleet: 45, activeFleet: 36, available: 20, testDrive: 16, maintenance: 9, utilizationRate: 80.0, capacity: 50 },
  ],
};

// ==========================================
// API CLIENT SERVICE METHODS
// ==========================================

export const fetchDashboardSummary = async (): Promise<DashboardSummaryData> => {
  try {
    const response = await api.get('/reports/dashboard');
    return response.data?.data ?? response.data ?? FALLBACK_DASHBOARD_SUMMARY;
  } catch (error) {
    console.warn('fetchDashboardSummary: using fallback data due to network error', error);
    return FALLBACK_DASHBOARD_SUMMARY;
  }
};

export const fetchChartData = async (): Promise<KpiReportData> => {
  try {
    const response = await api.get('/reports/kpi');
    const data = response.data?.data ?? response.data;
    if (data && data.revenueTrend && data.revenueTrend.length > 0) {
      return data;
    }
    return FALLBACK_CHART_DATA;
  } catch (error) {
    console.warn('fetchChartData: using fallback data due to network error', error);
    return FALLBACK_CHART_DATA;
  }
};

export const fetchVehicles = async (params?: {
  brandId?: number;
  modelId?: number;
  status?: string;
  search?: string;
}): Promise<BackendVehicle[]> => {
  try {
    const response = await api.get('/vehicles', { params });
    const list = response.data?.data ?? response.data;
    if (Array.isArray(list)) {
      return list;
    }
    return [];
  } catch (error) {
    console.warn('fetchVehicles: error fetching live inventory', error);
    return [];
  }
};

export const createVehicle = async (
  payload: CreateVehiclePayload
): Promise<BackendVehicle> => {
  const response = await api.post('/vehicles', payload);
  return response.data?.data ?? response.data;
};

export const updateVehicleStatus = async (
  id: number | string,
  status: string,
  notes?: string
): Promise<BackendVehicle> => {
  const response = await api.patch(`/vehicles/${id}/status`, { status, notes });
  return response.data?.data ?? response.data;
};


// ==========================================
// CRM LEADS CONTRACTS & METHODS
// ==========================================

export interface LeadItem {
  id: number;
  customerId: number;
  customer?: {
    id: number;
    fullName: string;
    phone: string;
    email?: string;
  };
  assignedSales?: {
    id: number;
    fullName: string;
    email: string;
  };
  source: string;
  status: 'LEAD' | 'INQUIRY' | 'CONTACTED' | 'INTERESTED' | 'NEGOTIATION' | 'BOOKING' | 'SOLD' | 'LOST';
  budgetRange?: number | string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchLeads = async (): Promise<LeadItem[]> => {
  try {
    const response = await api.get('/crm/leads');
    const list = response.data?.data ?? response.data;
    if (Array.isArray(list)) return list;
    return [];
  } catch (error) {
    console.warn('fetchLeads: error fetching leads, returning empty or mock', error);
    return [];
  }
};

export const createLead = async (payload: {
  customerName: string;
  phone: string;
  email?: string;
  budgetRange?: number;
  notes?: string;
  assignedSalesId?: number;
}): Promise<LeadItem> => {
  const response = await api.post('/crm/leads', payload);
  return response.data?.data ?? response.data;
};

export const updateLeadStatus = async (
  id: number,
  status: string
): Promise<LeadItem> => {
  const response = await api.patch(`/crm/leads/${id}/status`, { status });
  return response.data?.data ?? response.data;
};

// ==========================================
// TEST DRIVE CONTRACTS & METHODS
// ==========================================

export interface TestDriveItem {
  id: number;
  customerId: number;
  customer?: {
    id: number;
    fullName: string;
    phone: string;
    email?: string;
  };
  vehicleId: number;
  vehicle?: {
    id: number;
    vin: string;
    plateNumber?: string;
    variant?: {
      name: string;
      model?: {
        name: string;
        category?: string;
      };
    };
  };
  assignedSales?: {
    id: number;
    fullName: string;
    phone?: string;
  };
  scheduledDate: string;
  status: 'REQUESTED' | 'CONFIRMED' | 'RESCHEDULED' | 'COMPLETED' | 'CANCELLED';
  driverLicenseNo?: string;
  customerFeedback?: string;
  salesNotes?: string;
  completedAt?: string;
  createdAt: string;
}

export const fetchTestDrives = async (): Promise<TestDriveItem[]> => {
  try {
    const response = await api.get('/test-drives');
    const list = response.data?.data ?? response.data;
    if (Array.isArray(list)) return list;
    return [];
  } catch (error) {
    console.warn('fetchTestDrives: error fetching test drives', error);
    return [];
  }
};

export const createTestDrive = async (payload: {
  vehicleId: number;
  scheduledDate: string;
  customerName?: string;
  phone?: string;
  email?: string;
  driverLicenseNo?: string;
  salesNotes?: string;
}): Promise<TestDriveItem> => {
  const response = await api.post('/test-drives', payload);
  return response.data?.data ?? response.data;
};

export const updateTestDriveStatus = async (
  id: number,
  status: string
): Promise<TestDriveItem> => {
  const response = await api.patch(`/test-drives/${id}/status`, { status });
  return response.data?.data ?? response.data;
};

// ==========================================
// WORKSHOP & WORK ORDER CONTRACTS & METHODS
// ==========================================

export interface WorkOrderItem {
  id: number;
  orderNumber: string;
  customerId: number;
  customer?: {
    id: number;
    fullName: string;
    phone: string;
    email?: string;
  };
  vehicleId: number;
  vehicle?: {
    id: number;
    vin: string;
    plateNumber?: string;
    variant?: {
      name: string;
      model?: {
        name: string;
      };
    };
  };
  assignedMechanic?: {
    id: number;
    fullName: string;
  };
  currentMileage: number;
  customerComplaint: string;
  diagnosticResult?: string;
  laborCost?: number | string;
  partsCost?: number | string;
  totalCost?: number | string;
  status: 'REQUESTED' | 'IN_PROGRESS' | 'WAITING_PARTS' | 'COMPLETED' | 'CANCELLED';
  scheduledDate: string;
  completedAt?: string;
  createdAt: string;
}

export const fetchWorkOrders = async (): Promise<WorkOrderItem[]> => {
  try {
    const response = await api.get('/workshop/work-orders');
    const list = response.data?.data ?? response.data;
    if (Array.isArray(list)) return list;
    return [];
  } catch (error) {
    console.warn('fetchWorkOrders: error fetching work orders', error);
    return [];
  }
};

export const createWorkOrder = async (payload: {
  customerName?: string;
  phone?: string;
  vehicleId?: number;
  currentMileage?: number;
  customerComplaint: string;
  diagnosticResult?: string;
  assignedMechanicId?: number;
  scheduledDate?: string;
}): Promise<WorkOrderItem> => {
  const response = await api.post('/workshop/work-orders', payload);
  return response.data?.data ?? response.data;
};

export const updateWorkOrderStatus = async (
  id: number,
  status: string
): Promise<WorkOrderItem> => {
  const response = await api.patch(`/workshop/work-orders/${id}/status`, { status });
  return response.data?.data ?? response.data;
};

// ==========================================
// SPARE PARTS CONTRACTS & METHODS
// ==========================================

export interface SparePartItem {
  id: number;
  partNumber: string;
  name: string;
  category: string;
  quantityInStock: number;
  minStockThreshold: number;
  unitPrice: number | string;
  locationBin?: string;
  supplierName?: string;
}

export const fetchSpareParts = async (): Promise<SparePartItem[]> => {
  try {
    const response = await api.get('/spare-parts');
    const list = response.data?.data ?? response.data;
    if (Array.isArray(list)) return list;
    return [];
  } catch (error) {
    console.warn('fetchSpareParts: error fetching spare parts', error);
    return [];
  }
};

// ==========================================
// FINANCE SIMULATION
// ==========================================

export interface CreditSimulationResult {
  vehiclePrice: number;
  dpPercentage: number;
  downPayment: number;
  loanAmount: number;
  tenorMonths: number;
  annualInterestRate: number;
  monthlyInstallment: number;
  totalPayment: number;
  totalInterest: number;
  formattedMonthlyInstallment: string;
}

export const simulateCredit = async (params: {
  vehiclePrice: number;
  dpPercentage: number;
  tenorMonths: number;
  interestRate?: number;
}): Promise<CreditSimulationResult> => {
  try {
    const response = await api.get('/finance/simulation', { params });
    return response.data?.data ?? response.data;
  } catch (error) {
    // Client-side fallback computation
    const vehiclePrice = params.vehiclePrice;
    const dp = (vehiclePrice * params.dpPercentage) / 100;
    const loan = vehiclePrice - dp;
    const rate = (params.interestRate || 4.5) / 100;
    const totalInterest = loan * rate * (params.tenorMonths / 12);
    const totalLoan = loan + totalInterest;
    const monthly = Math.round(totalLoan / params.tenorMonths);

    return {
      vehiclePrice,
      dpPercentage: params.dpPercentage,
      downPayment: dp,
      loanAmount: loan,
      tenorMonths: params.tenorMonths,
      annualInterestRate: (params.interestRate || 4.5),
      monthlyInstallment: monthly,
      totalPayment: totalLoan + dp,
      totalInterest,
      formattedMonthlyInstallment: `Rp ${monthly.toLocaleString('id-ID')}`,
    };
  }
};


// ==========================================
// SALES BOOKING CONTRACTS & METHODS
// ==========================================

export interface BookingItem {
  id: number;
  bookingNumber: string;
  customerId: number;
  customer?: {
    id: number;
    fullName: string;
    phone: string;
    email?: string;
  };
  vehicleId: number;
  vehicle?: {
    id: number;
    vin: string;
    plateNumber?: string;
    status?: string;
    price?: number | string;
    variant?: {
      name: string;
      model?: {
        name: string;
        brand?: {
          name: string;
        };
      };
    };
  };
  quotationId?: number;
  bookingFee: number | string;
  bookingDate: string;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED' | 'CONVERTED_TO_ORDER';
  notes?: string;
  expiresAt: string;
  createdAt: string;
}

export const fetchBookings = async (): Promise<BookingItem[]> => {
  try {
    const response = await api.get('/sales/bookings');
    const list = response.data?.data ?? response.data;
    if (Array.isArray(list)) return list;
    return [];
  } catch (error) {
    console.warn('fetchBookings: error fetching bookings', error);
    return [];
  }
};

export const createBooking = async (payload: {
  vehicleId: number;
  bookingFee?: number;
  customerId?: number;
  customerName?: string;
  phone?: string;
  email?: string;
  quotationId?: number;
  notes?: string;
  expiresAt?: string;
}): Promise<BookingItem> => {
  const response = await api.post('/sales/bookings', payload);
  return response.data?.data ?? response.data;
};

export const updateBookingStatus = async (
  id: number,
  status: string,
  notes?: string
): Promise<BookingItem> => {
  const response = await api.patch(`/sales/bookings/${id}/status`, { status, notes });
  return response.data?.data ?? response.data;
};
