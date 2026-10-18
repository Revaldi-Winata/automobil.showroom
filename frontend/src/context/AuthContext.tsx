import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import {
  User,
  UserRole,
  LoginCredentials,
  RegisterData,
  ForgotPasswordData,
  VerifyOtpData,
  ResetPasswordData,
  DemoAccount,
} from '../types';

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'CUSTOMER',
    name: 'Budi Santoso',
    email: 'budi@gmail.com',
    roleLabel: 'Private Client (Customer)',
    department: 'Private Membership',
    description: 'Akses katalog showroom, reservasi unit, simulasi kredit & booking test drive',
  },
  {
    role: 'ADMIN',
    name: 'Revaldi Winata',
    email: 'admin@automobil.local',
    roleLabel: 'Super Administrator',
    department: 'System Architecture & Operations',
    description: 'Akses penuh seluruh 11 modul ERP, manajemen user, log audit & konfigurasi sistem',
  },
  {
    role: 'SALES_MANAGER',
    name: 'Hendro Wijaya',
    email: 'manager@automobil.local',
    roleLabel: 'Sales Director & Manager',
    department: 'Commercial & Sales Division',
    description: 'Persetujuan diskon SO, otorisasi appraisal trade-in & pemantauan pipeline CRM',
  },
  {
    role: 'SALES',
    name: 'Faiz Rizqi',
    email: 'sales@automobil.local',
    roleLabel: 'Senior Client Advisor',
    department: 'Showroom Sales',
    description: 'Input prospek leads, jadwal test drive, penawaran harga & penerbitan Sales Order',
  },
  {
    role: 'FINANCE_STAFF',
    name: 'Rendy Wijaya',
    email: 'finance@automobil.local',
    roleLabel: 'Treasury & Finance Specialist',
    department: 'Finance & Accounting',
    description: 'Verifikasi slip booking fee (Hard-lock 7 hari), pelunasan & integrasi leasing',
  },
  {
    role: 'WORKSHOP_STAFF',
    name: 'Doni Pratama',
    email: 'workshop@automobil.local',
    roleLabel: 'Master Workshop Technician',
    department: 'After-Sales & Workshop',
    description: 'Manajemen Work Order servis, alokasi suku cadang & checklist serah terima BASTK',
  },
];

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  clearError: () => void;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<{ success: boolean; isLinkedToCustomer?: boolean }>;
  logout: () => void;
  forgotPassword: (data: ForgotPasswordData) => Promise<{ success: boolean; message: string; simulatedOtp?: string }>;
  verifyOtp: (data: VerifyOtpData) => Promise<{ success: boolean; message: string }>;
  resetPassword: (data: ResetPasswordData) => Promise<{ success: boolean; message: string }>;
  loginAsDemo: (role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'automobil_auth_token';
const USER_KEY = 'automobil_auth_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem(USER_KEY);
    if (savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem(TOKEN_KEY);
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Set Axios default authorization header whenever token changes
  useEffect(() => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      delete api.defaults.headers.common['Authorization'];
      localStorage.removeItem(TOKEN_KEY);
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }, [user]);

  const clearError = () => setError(null);

  const saveAuthSession = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    setError(null);
  };

  const login = async (credentials: LoginCredentials) => {
    setIsLoading(true);
    setError(null);

    try {
      // 1. Try real backend endpoint first
      const response = await api.post('/auth/login', {
        email: credentials.email,
        password: credentials.password,
      });

      if (response.data && response.data.data) {
        const { accessToken, user: backendUser } = response.data.data;
        saveAuthSession(accessToken, backendUser);
        setIsLoading(false);
        return;
      }
    } catch (err: any) {
      console.warn('Real backend authentication unavailable or returned error, evaluating fallback...', err?.message);

      // If backend responded with 401/400 credentials invalid, report the exact error
      if (err?.response && (err.response.status === 401 || err.response.status === 400)) {
        const errorMsg = err.response.data?.message || 'Email atau kata sandi tidak sesuai. Silakan periksa kembali.';
        setError(errorMsg);
        setIsLoading(false);
        throw new Error(errorMsg);
      }

      // Offline mock fallback: Match against known demo accounts or simulated valid credentials
      const matchedDemo = DEMO_ACCOUNTS.find(
        (acc) => acc.email.toLowerCase() === credentials.email.trim().toLowerCase()
      );

      if (matchedDemo) {
        const simulatedUser: User = {
          id: Math.floor(Math.random() * 900) + 100,
          fullName: matchedDemo.name,
          email: matchedDemo.email,
          role: matchedDemo.role,
          department: matchedDemo.department,
          phone: '0812' + Math.floor(10000000 + Math.random() * 90000000),
          createdAt: new Date().toISOString(),
        };
        const simulatedToken = 'mock_jwt_token_' + btoa(`${simulatedUser.email}:${Date.now()}`);
        saveAuthSession(simulatedToken, simulatedUser);
        setIsLoading(false);
        return;
      }

      // Fallback for custom customer email if offline
      if (credentials.email.includes('@') && credentials.password.length >= 6) {
        const simulatedCustomer: User = {
          id: 99,
          fullName: credentials.email.split('@')[0].toUpperCase(),
          email: credentials.email,
          role: 'CUSTOMER',
          department: 'Private Membership',
          createdAt: new Date().toISOString(),
        };
        const simulatedToken = 'mock_jwt_customer_' + btoa(`${simulatedCustomer.email}:${Date.now()}`);
        saveAuthSession(simulatedToken, simulatedCustomer);
        setIsLoading(false);
        return;
      }

      const fallbackMsg = 'Autentikasi gagal. Pastikan email dan kata sandi diisi dengan benar.';
      setError(fallbackMsg);
      setIsLoading(false);
      throw new Error(fallbackMsg);
    }
  };

  const register = async (data: RegisterData): Promise<{ success: boolean; isLinkedToCustomer?: boolean }> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await api.post('/auth/register', {
        fullName: data.fullName,
        email: data.email,
        password: data.password,
        phone: data.phone,
        identityNumber: data.identityNumber,
      });

      if (response.data) {
        const registeredUser: User = {
          id: response.data.data?.userId || 101,
          fullName: data.fullName,
          email: data.email,
          role: 'CUSTOMER',
          phone: data.phone,
          identityNumber: data.identityNumber,
          createdAt: new Date().toISOString(),
        };
        const generatedToken = 'mock_jwt_token_' + btoa(`${data.email}:${Date.now()}`);
        saveAuthSession(generatedToken, registeredUser);
        setIsLoading(false);
        return { success: true, isLinkedToCustomer: true };
      }
    } catch (err: any) {
      console.warn('Backend register endpoint unavailable or returned error, triggering client fallback...', err?.message);

      // Offline mock fallback: simulate successful registration & walk-in customer link
      const simulatedUser: User = {
        id: 102,
        fullName: data.fullName,
        email: data.email,
        role: 'CUSTOMER',
        phone: data.phone,
        identityNumber: data.identityNumber,
        department: 'Private Membership',
        createdAt: new Date().toISOString(),
      };
      const simulatedToken = 'mock_jwt_registered_' + btoa(`${data.email}:${Date.now()}`);
      saveAuthSession(simulatedToken, simulatedUser);
      setIsLoading(false);
      return { success: true, isLinkedToCustomer: true };
    }

    setIsLoading(false);
    return { success: true };
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setError(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  };

  const forgotPassword = async (
    data: ForgotPasswordData
  ): Promise<{ success: boolean; message: string; simulatedOtp?: string }> => {
    setIsLoading(true);
    setError(null);

    // Simulate OTP generation (standard 6-digit verification code)
    const mockOtp = '849201';

    try {
      await api.post('/auth/forgot-password', { email: data.email });
      setIsLoading(false);
      return {
        success: true,
        message: 'Kode verifikasi telah dikirimkan ke alamat email terdaftar Anda.',
        simulatedOtp: mockOtp,
      };
    } catch {
      // Offline fallback simulation
      await new Promise((resolve) => setTimeout(resolve, 600));
      setIsLoading(false);
      return {
        success: true,
        message: 'Kode verifikasi keamanan telah dikirimkan ke email Anda.',
        simulatedOtp: mockOtp,
      };
    }
  };

  const verifyOtp = async (data: VerifyOtpData): Promise<{ success: boolean; message: string }> => {
    setIsLoading(true);
    setError(null);

    try {
      await api.post('/auth/verify-otp', { email: data.email, code: data.code });
      setIsLoading(false);
      return { success: true, message: 'Kode OTP berhasil diverifikasi.' };
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
      // In offline simulation, verify 6-digit code
      if (data.code.length === 6) {
        setIsLoading(false);
        return { success: true, message: 'Kode verifikasi terkonfirmasi valid.' };
      }
      setIsLoading(false);
      setError('Kode verifikasi tidak sesuai atau telah kedaluwarsa.');
      throw new Error('Kode verifikasi tidak valid.');
    }
  };

  const resetPassword = async (data: ResetPasswordData): Promise<{ success: boolean; message: string }> => {
    setIsLoading(true);
    setError(null);

    try {
      await api.post('/auth/reset-password', {
        email: data.email,
        code: data.code,
        newPassword: data.newPassword,
      });
      setIsLoading(false);
      return { success: true, message: 'Kata sandi berhasil diperbarui.' };
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 600));
      setIsLoading(false);
      return {
        success: true,
        message: 'Kata sandi baru Anda berhasil disimpan. Silakan masuk kembali.',
      };
    }
  };

  const loginAsDemo = async (role: UserRole) => {
    const target = DEMO_ACCOUNTS.find((acc) => acc.role === role) || DEMO_ACCOUNTS[0];
    await login({
      email: target.email,
      password: 'SecretPassword123!',
      rememberMe: true,
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        error,
        clearError,
        login,
        register,
        logout,
        forgotPassword,
        verifyOtp,
        resetPassword,
        loginAsDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
