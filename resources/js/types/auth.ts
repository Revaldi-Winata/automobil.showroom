export type UserRole =
  | 'CUSTOMER'
  | 'SALES'
  | 'SALES_MANAGER'
  | 'INVENTORY_STAFF'
  | 'SPARE_PART_STAFF'
  | 'FINANCE_STAFF'
  | 'WORKSHOP_STAFF'
  | 'ADMIN'
  | 'MANAGEMENT';

export interface CustomerProfile {
  id: number;
  userId?: number;
  identityNumber?: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  classification: string;
}

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl?: string;
  customerProfile?: CustomerProfile;
  createdAt?: string;
}

export interface AuthResponse {
  success: boolean;
  statusCode: number;
  message?: string;
  data: {
    accessToken: string;
    user: User;
  };
}

export interface RegisterResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    userId: number;
    email: string;
    fullName: string;
    role: UserRole;
    customerId: number;
  };
}
