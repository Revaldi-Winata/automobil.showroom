import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { NotificationProvider } from './context/NotificationContext';
import { CompareProvider } from './context/CompareContext';

// Layouts
import { PublicLayout } from './layouts/PublicLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { DashboardLayout } from './layouts/DashboardLayout';

// Public Pages
import { ShowroomHomePage } from './pages/public/ShowroomHomePage';
import { CatalogPage } from './pages/public/CatalogPage';
import { VehicleDetailPage } from './pages/public/VehicleDetailPage';
import { VehicleComparePage } from './pages/public/VehicleComparePage';
import { FinancingCalculatorPage } from './pages/public/FinancingCalculatorPage';
import { ShowroomLocatorPage } from './pages/public/ShowroomLocatorPage';
import { ContactInquiryPage } from './pages/public/ContactInquiryPage';
import { TermsPage } from './pages/public/TermsPage';
import { PrivacyPolicyPage } from './pages/public/PrivacyPolicyPage';
import { TestDriveBookingPage } from './pages/public/TestDriveBookingPage';
import { TradeInValuationPage } from './pages/public/TradeInValuationPage';
import { OrderTrackingPage } from './pages/public/OrderTrackingPage';
import { ServiceReservationPage } from './pages/public/ServiceReservationPage';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';

// Dashboard Pages
import { DashboardOverviewPage } from './pages/dashboard/DashboardOverviewPage';
import { StockPage } from './pages/dashboard/inventory/StockPage';
import { ProcurementPage } from './pages/dashboard/inventory/ProcurementPage';
import { NewProcurementPage } from './pages/dashboard/inventory/NewProcurementPage';
import { InspectionsPage } from './pages/dashboard/inventory/InspectionsPage';
import { VehicleInspectionPage } from './pages/dashboard/inventory/VehicleInspectionPage';
import { ApprovalsPage } from './pages/dashboard/inventory/ApprovalsPage';
import { MasterDataPage } from './pages/dashboard/inventory/MasterDataPage';
import { UsersManagementPage } from './pages/dashboard/UsersManagementPage';
import { UiFixedPage } from './pages/dashboard/UiFixedPage';
import { PipelinePage } from './pages/dashboard/crm/PipelinePage';
import { NewLeadPage } from './pages/dashboard/crm/NewLeadPage';
import { LeadDetailPage } from './pages/dashboard/crm/LeadDetailPage';
import { InquiriesPage } from './pages/dashboard/crm/InquiriesPage';
import { CustomersPage } from './pages/dashboard/crm/CustomersPage';
import { NewCustomerPage } from './pages/dashboard/crm/NewCustomerPage';
import { CustomerDetailPage } from './pages/dashboard/crm/CustomerDetailPage';
import { ActivitiesPage } from './pages/dashboard/crm/ActivitiesPage';
import { CrmAnalyticsPage } from './pages/dashboard/crm/CrmAnalyticsPage';
import { TestDrivesPage } from './pages/dashboard/TestDrivesPage';
import { QuotationsPage } from './pages/dashboard/sales/QuotationsPage';
import { BookingsPage } from './pages/dashboard/sales/BookingsPage';
import { OrdersPage } from './pages/dashboard/sales/OrdersPage';
import { CashierAnalyticsPage } from './pages/dashboard/finance/CashierAnalyticsPage';
import { PaymentsPage } from './pages/dashboard/finance/PaymentsPage';
import { WorkshopCashierPage } from './pages/dashboard/finance/WorkshopCashierPage';
import { SparepartCashierPage } from './pages/dashboard/finance/SparepartCashierPage';
import { CashierLogsPage } from './pages/dashboard/finance/CashierLogsPage';
import { FinancingPage } from './pages/dashboard/finance/FinancingPage';
import { TradeInPage } from './pages/dashboard/finance/TradeInPage';
import { PaymentReceiptPage } from './pages/dashboard/finance/PaymentReceiptPage';
import { NewIntakeTicketPage } from './pages/dashboard/workshop/NewIntakeTicketPage';
import { VehicleInspectionEstimationPage } from './pages/dashboard/workshop/VehicleInspectionEstimationPage';
import { WorkshopAnalyticsPage } from './pages/dashboard/workshop/WorkshopAnalyticsPage';
import { WorkshopOrdersPage } from './pages/dashboard/workshop/WorkshopOrdersPage';
import { WorkshopLogsPage } from './pages/dashboard/workshop/WorkshopLogsPage';
import { MechanicsManagementPage } from './pages/dashboard/workshop/MechanicsManagementPage';
import { MechanicDetailPage } from './pages/dashboard/workshop/MechanicDetailPage';
import { ServiceInvoicePage } from './pages/dashboard/workshop/ServiceInvoicePage';
import { SparePartsAnalyticsPage } from './pages/dashboard/spareparts/SparePartsAnalyticsPage';
import { SparePartsInventoryPage } from './pages/dashboard/spareparts/SparePartsInventoryPage';
import { StockMovementsPage } from './pages/dashboard/spareparts/StockMovementsPage';
import { AfterSalesManagementPage } from './pages/dashboard/AfterSalesManagementPage';
import { ReportsManagementPage } from './pages/dashboard/ReportsManagementPage';
import { SettingsPage } from './pages/dashboard/SettingsPage';
import { MessagesPage } from './pages/dashboard/MessagesPage';
import { MessageDetailPage } from './pages/dashboard/MessageDetailPage';

// Customer Portal Pages
import { CustomerCatalogPage } from './pages/dashboard/customer/CustomerCatalogPage';
import { CustomerOrdersPage } from './pages/dashboard/customer/CustomerOrdersPage';
import { CustomerServicesPage } from './pages/dashboard/customer/CustomerServicesPage';
import { CustomerActivityPage } from './pages/dashboard/customer/CustomerActivityPage';
import { CustomerWishlistPage } from './pages/dashboard/customer/CustomerWishlistPage';
import { CustomerChatPage } from './pages/dashboard/customer/CustomerChatPage';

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
            <NotificationProvider>
              <ToastProvider>
                <CompareProvider>
                  <BrowserRouter>
                    <Routes>
                      {/* 1. Public Facing Routes */}
                      <Route element={<PublicLayout />}>
                        <Route path="/" element={<ShowroomHomePage />} />
                        <Route path="/showroom" element={<CatalogPage />} />
                        <Route path="/katalog" element={<Navigate to="/showroom" replace />} />
                        <Route path="/vehicles" element={<Navigate to="/showroom" replace />} />
                        <Route path="/showroom/:id" element={<VehicleDetailPage />} />
                        <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
                        <Route path="/compare" element={<VehicleComparePage />} />
                        <Route path="/komparasi" element={<VehicleComparePage />} />
                        <Route path="/simulasi-kredit" element={<FinancingCalculatorPage />} />
                        <Route path="/lokasi" element={<ShowroomLocatorPage />} />
                        <Route path="/kontak" element={<ContactInquiryPage />} />
                        <Route path="/terms" element={<TermsPage />} />
                        <Route path="/syarat-ketentuan" element={<TermsPage />} />
                        <Route path="/privacy" element={<PrivacyPolicyPage />} />
                        <Route path="/kebijakan-privasi" element={<PrivacyPolicyPage />} />
                        <Route path="/test-drive" element={<TestDriveBookingPage />} />
                        <Route path="/tukar-tambah" element={<TradeInValuationPage />} />
                        <Route path="/lacak-pesanan" element={<OrderTrackingPage />} />
                        <Route path="/reservasi-servis" element={<ServiceReservationPage />} />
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
                      <Route path="/dashboard/messages" element={<MessagesPage />} />
                      <Route path="/dashboard/messages/:id" element={<MessageDetailPage />} />
                      <Route path="/dashboard/crm" element={<Navigate to="/dashboard/crm/pipeline" replace />} />
                      <Route path="/dashboard/crm/pipeline" element={<PipelinePage />} />
                      <Route path="/dashboard/crm/pipeline/new" element={<NewLeadPage />} />
                      <Route path="/dashboard/crm/pipeline/:id" element={<LeadDetailPage />} />
                      <Route path="/dashboard/crm/inquiries" element={<InquiriesPage />} />
                      <Route path="/dashboard/crm/customers" element={<CustomersPage />} />
                      <Route path="/dashboard/crm/customers/new" element={<NewCustomerPage />} />
                      <Route path="/dashboard/crm/customers/:id" element={<CustomerDetailPage />} />
                      <Route path="/dashboard/crm/activities" element={<ActivitiesPage />} />
                      <Route path="/dashboard/crm/analytics" element={<CrmAnalyticsPage />} />
                      <Route path="/dashboard/test-drives" element={<TestDrivesPage />} />
                      <Route path="/dashboard/sales" element={<Navigate to="/dashboard/sales/quotations" replace />} />
                      <Route path="/dashboard/sales/quotations" element={<QuotationsPage />} />
                      <Route path="/dashboard/sales/bookings" element={<BookingsPage />} />
                      <Route path="/dashboard/sales/orders" element={<OrdersPage />} />
                      <Route path="/dashboard/inventory" element={<Navigate to="/dashboard/inventory/stock" replace />} />
                      <Route path="/dashboard/inventory/stock" element={<StockPage />} />
                      <Route path="/dashboard/inventory/procurement" element={<ProcurementPage />} />
                      <Route path="/dashboard/inventory/procurement/new" element={<NewProcurementPage />} />
                      <Route path="/dashboard/inventory/inspections" element={<InspectionsPage />} />
                      <Route path="/dashboard/inventory/inspections/:id" element={<VehicleInspectionPage />} />
                      <Route path="/dashboard/inventory/approvals" element={<ApprovalsPage />} />
                      <Route path="/dashboard/inventory/master-data" element={<MasterDataPage />} />
                      <Route path="/dashboard/finance" element={<Navigate to="/dashboard/finance/analytics" replace />} />
                      <Route path="/dashboard/finance/analytics" element={<CashierAnalyticsPage />} />
                      <Route path="/dashboard/finance/payments" element={<PaymentsPage />} />
                      <Route path="/dashboard/finance/workshop-cashier" element={<WorkshopCashierPage />} />
                      <Route path="/dashboard/finance/sparepart-cashier" element={<SparepartCashierPage />} />
                      <Route path="/dashboard/finance/logs" element={<CashierLogsPage />} />
                      <Route path="/dashboard/finance/financing" element={<FinancingPage />} />
                      <Route path="/dashboard/finance/trade-in" element={<TradeInPage />} />
                      {/* Workshop & Service Operations */}
                      <Route path="/dashboard/workshop" element={<Navigate to="/dashboard/workshop/orders" replace />} />
                      <Route path="/dashboard/workshop/queue" element={<Navigate to="/dashboard/workshop/orders" replace />} />
                      <Route path="/dashboard/workshop/intake" element={<Navigate to="/dashboard/workshop/orders" replace />} />
                      <Route path="/dashboard/workshop/intake/new" element={<NewIntakeTicketPage />} />
                      <Route path="/dashboard/workshop/orders" element={<WorkshopOrdersPage />} />
                      <Route path="/dashboard/workshop/orders/:id/process" element={<VehicleInspectionEstimationPage />} />
                      <Route path="/dashboard/workshop/pit" element={<Navigate to="/dashboard/workshop/orders" replace />} />
                      <Route path="/dashboard/workshop/pit/:id/estimation" element={<VehicleInspectionEstimationPage />} />
                      <Route path="/dashboard/workshop/logs" element={<WorkshopLogsPage />} />
                      <Route path="/dashboard/workshop/cashier" element={<Navigate to="/dashboard/finance/workshop-cashier" replace />} />
                      <Route path="/dashboard/workshop/mechanics" element={<MechanicsManagementPage />} />
                      <Route path="/dashboard/workshop/mechanics/:id" element={<MechanicDetailPage />} />
                      <Route path="/dashboard/workshop/analytics" element={<WorkshopAnalyticsPage />} />
                      <Route path="/dashboard/spare-parts" element={<Navigate to="/dashboard/spare-parts/inventory" replace />} />
                      <Route path="/dashboard/spare-parts/analytics" element={<SparePartsAnalyticsPage />} />
                      <Route path="/dashboard/spare-parts/inventory" element={<SparePartsInventoryPage />} />
                      <Route path="/dashboard/spare-parts/stock-movements" element={<StockMovementsPage />} />
                      <Route path="/dashboard/spare-parts/dispensary" element={<Navigate to="/dashboard/finance/sparepart-cashier" replace />} />
                      <Route path="/dashboard/after-sales" element={<AfterSalesManagementPage />} />
                      <Route path="/dashboard/reports" element={<ReportsManagementPage />} />
                      <Route path="/dashboard/users" element={<UsersManagementPage />} />
                      <Route path="/dashboard/ui-fixed" element={<UiFixedPage />} />
                      <Route path="/dashboard/settings" element={<SettingsPage />} />
                      <Route path="/dashboard/profile" element={<SettingsPage />} />

                      {/* Customer Dedicated Portal Routes */}
                      <Route path="/dashboard/chat" element={<CustomerChatPage />} />
                      <Route path="/dashboard/catalog" element={<CustomerCatalogPage />} />
                      <Route path="/dashboard/my-orders" element={<CustomerOrdersPage />} />
                      <Route path="/dashboard/my-services" element={<CustomerServicesPage />} />
                      <Route path="/dashboard/my-activity" element={<CustomerActivityPage />} />
                      <Route path="/dashboard/my-wishlist" element={<CustomerWishlistPage />} />
                    </Route>

                    {/* Standalone Print Route (No Dashboard Sidebar/Topbar) */}
                    <Route
                      path="/dashboard/workshop/invoices/:id"
                      element={
                        <ProtectedRoute>
                          <ServiceInvoicePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/dashboard/finance/payments/:id/receipt"
                      element={
                        <ProtectedRoute>
                          <PaymentReceiptPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Fallback Redirect */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </BrowserRouter>
              </CompareProvider>
            </ToastProvider>
            </NotificationProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
