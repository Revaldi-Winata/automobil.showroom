export type UserRole =
  | 'CUSTOMER'
  | 'ADMIN'
  | 'SALES'
  | 'SALES_MANAGER'
  | 'INVENTORY_STAFF'
  | 'FINANCE_STAFF'
  | 'WORKSHOP_STAFF'
  | 'MANAGEMENT';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  phone?: string;
  identityNumber?: string;
  avatarUrl?: string;
  customerId?: number;
  department?: string;
  createdAt?: string;
}

export interface AuthResponse {
  success: boolean;
  statusCode?: number;
  message?: string;
  data: {
    accessToken: string;
    user: User;
  };
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  identityNumber?: string;
}

export interface ForgotPasswordData {
  email: string;
}

export interface VerifyOtpData {
  email: string;
  code: string;
}

export interface ResetPasswordData {
  email: string;
  code: string;
  newPassword: string;
}

export interface DemoAccount {
  role: UserRole;
  name: string;
  email: string;
  roleLabel: string;
  department: string;
  description: string;
}
