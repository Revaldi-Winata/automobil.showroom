import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types/auth';
import { authApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: any) => Promise<void>;
  logout: () => void;
  demoLogin: (role: UserRole) => Promise<void>;
  updateUser: (updatedUser: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Demo seed accounts mapping for 1-click test login
export const DEMO_USERS: Record<UserRole, { email: string; name: string }> = {
  ADMIN: { email: 'admin@automobil.com', name: 'System Administrator' },
  MANAGEMENT: { email: 'management@automobil.com', name: 'Bambang Soedirgo (Direksi)' },
  SALES_MANAGER: { email: 'sales.manager@automobil.com', name: 'Hendrawan Wijaya (Sales Mgr)' },
  SALES: { email: 'sales@automobil.com', name: 'Rian Pratama (Sales)' },
  INVENTORY_STAFF: { email: 'inventory@automobil.com', name: 'Bagus Prasetyo (Inventory Mobil)' },
  SPARE_PART_STAFF: { email: 'sparepart@automobil.com', name: 'Dedi Kurniawan (Gudang Sparepart)' },
  FINANCE_STAFF: { email: 'finance@automobil.com', name: 'Siti Nurhaliza (Finance & Kasir)' },
  WORKSHOP_STAFF: { email: 'workshop@automobil.com', name: 'Agus Santoso (SA / Bengkel)' },
  CUSTOMER: { email: 'customer@automobil.com', name: 'Ahmad Zulkarnain (Customer)' },
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('automobil-user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('automobil-token');
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const verifyAuth = async () => {
      const storedToken = localStorage.getItem('automobil-token');
      if (storedToken) {
        try {
          const res = await authApi.getProfile();
          setUser(res.data);
          localStorage.setItem('automobil-user', JSON.stringify(res.data));
        } catch (err) {
          console.warn('Sesi autentikasi telah berakhir.');
          logout();
        }
      }
      setIsLoading(false);
    };

    verifyAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    const { accessToken, user: loggedUser } = res.data;
    setToken(accessToken);
    setUser(loggedUser);
    localStorage.setItem('automobil-token', accessToken);
    localStorage.setItem('automobil-user', JSON.stringify(loggedUser));
  };

  const register = async (payload: any) => {
    await authApi.register(payload);
    // After registration, automatically authenticate with the password
    await login(payload.email, payload.password);
  };

  const demoLogin = async (role: UserRole) => {
    const demo = DEMO_USERS[role];
    if (demo) {
      await login(demo.email, 'password123');
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('automobil-token');
    localStorage.removeItem('automobil-user');
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('automobil-user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user?.role || null,
        isAuthenticated: !!token && !!user,
        isLoading,
        login,
        register,
        logout,
        demoLogin,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
