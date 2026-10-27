import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

// Layouts
import { PublicLayout } from './layouts/PublicLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { DashboardLayout } from './layouts/DashboardLayout';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { CatalogPage } from './pages/public/CatalogPage';
import { VehicleDetailPage } from './pages/public/VehicleDetailPage';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';

// Dashboard Pages
import { DashboardOverviewPage } from './pages/dashboard/DashboardOverviewPage';
import { InventoryManagementPage } from './pages/dashboard/InventoryManagementPage';
import { UsersManagementPage } from './pages/dashboard/UsersManagementPage';
import { CrmPipelinePage } from './pages/dashboard/CrmPipelinePage';
import { TestDrivesPage } from './pages/dashboard/TestDrivesPage';
import { SalesManagementPage } from './pages/dashboard/SalesManagementPage';
import { FinanceManagementPage } from './pages/dashboard/FinanceManagementPage';
import { WorkshopManagementPage } from './pages/dashboard/WorkshopManagementPage';
import { AfterSalesManagementPage } from './pages/dashboard/AfterSalesManagementPage';
import { ReportsManagementPage } from './pages/dashboard/ReportsManagementPage';
import { SettingsPage } from './pages/dashboard/SettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 1000 * 60 * 2, // 2 minutes cache
    },
  },
});

// Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground font-mono text-xs">
        Memvalidasi otorisasi sesi...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <ToastProvider>
              <BrowserRouter>
                <Routes>
                  {/* 1. Public Facing Routes */}
                  <Route element={<PublicLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/vehicles" element={<CatalogPage />} />
                    <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
                  </Route>

                  {/* 2. Authentication Routes */}
                  <Route element={<AuthLayout />}>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                  </Route>

                  {/* 3. Dealership Backoffice Dashboard (Protected) */}
                  <Route
                    element={
                      <ProtectedRoute>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/dashboard" element={<DashboardOverviewPage />} />
                    <Route path="/dashboard/crm" element={<CrmPipelinePage />} />
                    <Route path="/dashboard/test-drives" element={<TestDrivesPage />} />
                    <Route path="/dashboard/sales" element={<SalesManagementPage />} />
                    <Route path="/dashboard/inventory" element={<InventoryManagementPage />} />
                    <Route path="/dashboard/finance" element={<FinanceManagementPage />} />
                    <Route path="/dashboard/workshop" element={<WorkshopManagementPage />} />
                    <Route path="/dashboard/after-sales" element={<AfterSalesManagementPage />} />
                    <Route path="/dashboard/reports" element={<ReportsManagementPage />} />
                    <Route path="/dashboard/users" element={<UsersManagementPage />} />
                    <Route path="/dashboard/settings" element={<SettingsPage />} />
                  </Route>

                  {/* Fallback Redirect */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
            </ToastProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
