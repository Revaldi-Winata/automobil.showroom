import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { NotificationProvider } from './context/NotificationContext';
import { UserRole } from './types/auth';

// Layouts
import { AuthLayout } from './layouts/AuthLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { UnauthorizedView } from './layouts/components/UnauthorizedView';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { CatalogPage } from './pages/public/CatalogPage';
import { VehicleDetailPage } from './pages/public/VehicleDetailPage';
import { WorkshopPage } from './pages/public/WorkshopPage';
import { ComparePage } from './pages/public/ComparePage';
import { TestDrivePage } from './pages/public/TestDrivePage';
import { TradeInPage } from './pages/public/TradeInPage';
import { WarrantyPage } from './pages/public/WarrantyPage';
import { FinancingPage as PublicFinancingPage } from './pages/public/FinancingPage';
import { PrivacyPolicyPage } from './pages/public/PrivacyPolicyPage';
import { TermsPage } from './pages/public/TermsPage';
import { PartnerPage } from './pages/public/PartnerPage';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';

// Dashboard Pages (Lazy-loaded for fast initial bundle)
const lazyNamed = <T extends React.ComponentType<any>>(
  loader: () => Promise<Record<string, any>>,
  name: string
) => lazy(() => loader().then((m) => ({ default: m[name] as T })));

const DashboardOverviewPage = lazyNamed(() => import('./pages/dashboard/DashboardOverviewPage'), 'DashboardOverviewPage');
const StockPage = lazyNamed(() => import('./pages/dashboard/inventory/StockPage'), 'StockPage');
const ProcurementPage = lazyNamed(() => import('./pages/dashboard/inventory/ProcurementPage'), 'ProcurementPage');
const NewProcurementPage = lazyNamed(() => import('./pages/dashboard/inventory/NewProcurementPage'), 'NewProcurementPage');
const InspectionsPage = lazyNamed(() => import('./pages/dashboard/inventory/InspectionsPage'), 'InspectionsPage');
const VehicleInspectionPage = lazyNamed(() => import('./pages/dashboard/inventory/VehicleInspectionPage'), 'VehicleInspectionPage');
const ApprovalsPage = lazyNamed(() => import('./pages/dashboard/inventory/ApprovalsPage'), 'ApprovalsPage');
const MasterDataPage = lazyNamed(() => import('./pages/dashboard/inventory/MasterDataPage'), 'MasterDataPage');
const UsersManagementPage = lazyNamed(() => import('./pages/dashboard/UsersManagementPage'), 'UsersManagementPage');
const UiFixedPage = lazyNamed(() => import('./pages/dashboard/UiFixedPage'), 'UiFixedPage');
const PipelinePage = lazyNamed(() => import('./pages/dashboard/crm/PipelinePage'), 'PipelinePage');
const NewLeadPage = lazyNamed(() => import('./pages/dashboard/crm/NewLeadPage'), 'NewLeadPage');
const LeadDetailPage = lazyNamed(() => import('./pages/dashboard/crm/LeadDetailPage'), 'LeadDetailPage');
const InquiriesPage = lazyNamed(() => import('./pages/dashboard/crm/InquiriesPage'), 'InquiriesPage');
const CustomersPage = lazyNamed(() => import('./pages/dashboard/crm/CustomersPage'), 'CustomersPage');
const NewCustomerPage = lazyNamed(() => import('./pages/dashboard/crm/NewCustomerPage'), 'NewCustomerPage');
const CustomerDetailPage = lazyNamed(() => import('./pages/dashboard/crm/CustomerDetailPage'), 'CustomerDetailPage');
const ActivitiesPage = lazyNamed(() => import('./pages/dashboard/crm/ActivitiesPage'), 'ActivitiesPage');
const CrmAnalyticsPage = lazyNamed(() => import('./pages/dashboard/crm/CrmAnalyticsPage'), 'CrmAnalyticsPage');
const TestDrivesPage = lazyNamed(() => import('./pages/dashboard/TestDrivesPage'), 'TestDrivesPage');
const QuotationsPage = lazyNamed(() => import('./pages/dashboard/sales/QuotationsPage'), 'QuotationsPage');
const BookingsPage = lazyNamed(() => import('./pages/dashboard/sales/BookingsPage'), 'BookingsPage');
const OrdersPage = lazyNamed(() => import('./pages/dashboard/sales/OrdersPage'), 'OrdersPage');
const CashierAnalyticsPage = lazyNamed(() => import('./pages/dashboard/finance/CashierAnalyticsPage'), 'CashierAnalyticsPage');
const PaymentsPage = lazyNamed(() => import('./pages/dashboard/finance/PaymentsPage'), 'PaymentsPage');
const WorkshopCashierPage = lazyNamed(() => import('./pages/dashboard/finance/WorkshopCashierPage'), 'WorkshopCashierPage');
const CashierLogsPage = lazyNamed(() => import('./pages/dashboard/finance/CashierLogsPage'), 'CashierLogsPage');
const FinancingPage = lazyNamed(() => import('./pages/dashboard/finance/FinancingPage'), 'FinancingPage');
const PaymentReceiptPage = lazyNamed(() => import('./pages/dashboard/finance/PaymentReceiptPage'), 'PaymentReceiptPage');
const NewIntakeTicketPage = lazyNamed(() => import('./pages/dashboard/workshop/NewIntakeTicketPage'), 'NewIntakeTicketPage');
const VehicleInspectionEstimationPage = lazyNamed(() => import('./pages/dashboard/workshop/VehicleInspectionEstimationPage'), 'VehicleInspectionEstimationPage');
const WorkshopAnalyticsPage = lazyNamed(() => import('./pages/dashboard/workshop/WorkshopAnalyticsPage'), 'WorkshopAnalyticsPage');
const WorkshopOrdersPage = lazyNamed(() => import('./pages/dashboard/workshop/WorkshopOrdersPage'), 'WorkshopOrdersPage');
const WorkshopLogsPage = lazyNamed(() => import('./pages/dashboard/workshop/WorkshopLogsPage'), 'WorkshopLogsPage');
const MechanicsManagementPage = lazyNamed(() => import('./pages/dashboard/workshop/MechanicsManagementPage'), 'MechanicsManagementPage');
const MechanicDetailPage = lazyNamed(() => import('./pages/dashboard/workshop/MechanicDetailPage'), 'MechanicDetailPage');
const ServiceInvoicePage = lazyNamed(() => import('./pages/dashboard/workshop/ServiceInvoicePage'), 'ServiceInvoicePage');
const SparePartsAnalyticsPage = lazyNamed(() => import('./pages/dashboard/spareparts/SparePartsAnalyticsPage'), 'SparePartsAnalyticsPage');
const SparePartsInventoryPage = lazyNamed(() => import('./pages/dashboard/spareparts/SparePartsInventoryPage'), 'SparePartsInventoryPage');
const StockMovementsPage = lazyNamed(() => import('./pages/dashboard/spareparts/StockMovementsPage'), 'StockMovementsPage');
import { AfterSalesManagementPage } from './pages/dashboard/AfterSalesManagementPage';
import { SettingsPage } from './pages/dashboard/SettingsPage';
import { MessagesPage } from './pages/dashboard/MessagesPage';
import { MessageDetailPage } from './pages/dashboard/MessageDetailPage';
import { WebMessagesPage } from './pages/dashboard/WebMessagesPage';

// Customer Portal Pages
import { CustomerOrdersPage } from './pages/dashboard/customer/CustomerOrdersPage';
import { CustomerServicesPage } from './pages/dashboard/customer/CustomerServicesPage';
import { CustomerChatPage } from './pages/dashboard/customer/CustomerChatPage';
import { CustomerTestDrivesPage } from './pages/dashboard/customer/CustomerTestDrivesPage';
import { CustomerTradeInPage } from './pages/dashboard/customer/CustomerTradeInPage';
import { CustomerPaymentsPage } from './pages/dashboard/customer/CustomerPaymentsPage';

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

const roleAliasMap: Partial<Record<UserRole, UserRole>> = {
  SERVICE_ADVISOR: 'WORKSHOP_STAFF',
  FINANCE_ADMIN: 'FINANCE_STAFF',
  PARTS_ADMIN: 'SPARE_PART_STAFF',
  OWNER: 'ADMIN',
};

// Guard otorisasi rute berdasarkan Access Control Matrix
const RoleRoute: React.FC<{
  allowedRoles?: UserRole[];
  element: React.ReactElement;
}> = ({ allowedRoles, element }) => {
  const { role } = useAuth();
  const normalizedRole = role ? (roleAliasMap[role] ?? role) : undefined;
  if (allowedRoles && normalizedRole && !allowedRoles.includes(normalizedRole)) {
    return <UnauthorizedView />;
  }
  return element;
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <NotificationProvider>
              <ToastProvider>
                <BrowserRouter>
                  <Suspense
                    fallback={
                      <div className="min-h-screen flex items-center justify-center bg-[#FAFAF9] text-xs text-stone-500">
                        Memuat halaman...
                      </div>
                    }
                  >
                    <Routes>
                    {/* 1. Public Showroom Portal */}
                    <Route element={<PublicLayout />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/catalog" element={<CatalogPage />} />
                      <Route path="/catalog/:id" element={<VehicleDetailPage />} />
                      <Route path="/workshop" element={<WorkshopPage />} />
                      <Route path="/compare" element={<ComparePage />} />
                      <Route path="/test-drive" element={<TestDrivePage />} />
                      <Route path="/trade-in" element={<TradeInPage />} />
                      <Route path="/warranty" element={<WarrantyPage />} />
                      <Route path="/financing" element={<PublicFinancingPage />} />
                      <Route path="/privacy" element={<PrivacyPolicyPage />} />
                      <Route path="/terms" element={<TermsPage />} />
                      <Route path="/partner" element={<PartnerPage />} />
                    </Route>

                      {/* 2. Authentication Routes */}
                      <Route element={<AuthLayout />}>
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />
                      </Route>

                      {/* 3. Dashboard Shell (Unified DashboardLayout for Staff & Customer) */}
                      <Route
                        element={
                          <ProtectedRoute>
                            <DashboardLayout />
                          </ProtectedRoute>
                        }
                      >
                        <Route path="/dashboard" element={<DashboardOverviewPage />} />
                        <Route
                          path="/dashboard/web-messages"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER']} element={<WebMessagesPage />} />}
                        />
                        <Route path="/dashboard/messages" element={<MessagesPage />} />
                        <Route path="/dashboard/messages/:id" element={<MessageDetailPage />} />
                        <Route path="/dashboard/settings" element={<Navigate to="/dashboard/profile" replace />} />
                        <Route path="/dashboard/profile" element={<SettingsPage />} />

                        {/* Customer Dedicated Portal Routes */}
                        <Route
                          path="/dashboard/chat"
                          element={<RoleRoute allowedRoles={['CUSTOMER']} element={<CustomerChatPage />} />}
                        />
                        <Route
                          path="/dashboard/my-orders"
                          element={<RoleRoute allowedRoles={['CUSTOMER']} element={<CustomerOrdersPage />} />}
                        />
                        <Route
                          path="/dashboard/my-test-drives"
                          element={<RoleRoute allowedRoles={['CUSTOMER']} element={<CustomerTestDrivesPage />} />}
                        />
                        <Route
                          path="/dashboard/my-trade-in"
                          element={<RoleRoute allowedRoles={['CUSTOMER']} element={<CustomerTradeInPage />} />}
                        />
                        <Route
                          path="/dashboard/my-services"
                          element={<RoleRoute allowedRoles={['CUSTOMER']} element={<CustomerServicesPage />} />}
                        />
                        <Route
                          path="/dashboard/my-payments"
                          element={<RoleRoute allowedRoles={['CUSTOMER']} element={<CustomerPaymentsPage />} />}
                        />
                        <Route path="/dashboard/catalog" element={<Navigate to="/showroom" replace />} />
                        <Route path="/dashboard/my-wishlist" element={<Navigate to="/dashboard" replace />} />
                        <Route path="/dashboard/my-activity" element={<Navigate to="/dashboard/my-test-drives" replace />} />

                        {/* Staff CRM & Sales Routes */}
                        <Route path="/dashboard/crm" element={<Navigate to="/dashboard/crm/pipeline" replace />} />
                        <Route
                          path="/dashboard/crm/pipeline"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT']} element={<PipelinePage />} />}
                        />
                        <Route
                          path="/dashboard/crm/pipeline/new"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT']} element={<NewLeadPage />} />}
                        />
                        <Route
                          path="/dashboard/crm/pipeline/:id"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT']} element={<LeadDetailPage />} />}
                        />
                        <Route
                          path="/dashboard/crm/inquiries"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT']} element={<InquiriesPage />} />}
                        />
                        <Route
                          path="/dashboard/crm/customers"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT']} element={<CustomersPage />} />}
                        />
                        <Route
                          path="/dashboard/crm/customers/new"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT']} element={<NewCustomerPage />} />}
                        />
                        <Route
                          path="/dashboard/crm/customers/:id"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT']} element={<CustomerDetailPage />} />}
                        />
                        <Route
                          path="/dashboard/crm/activities"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT']} element={<ActivitiesPage />} />}
                        />
                        <Route
                          path="/dashboard/crm/analytics"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES_MANAGER', 'MANAGEMENT']} element={<CrmAnalyticsPage />} />}
                        />
                        <Route
                          path="/dashboard/test-drives"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER']} element={<TestDrivesPage />} />}
                        />
                        <Route path="/dashboard/sales" element={<Navigate to="/dashboard/sales/quotations" replace />} />
                        <Route
                          path="/dashboard/sales/quotations"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER']} element={<QuotationsPage />} />}
                        />
                        <Route
                          path="/dashboard/sales/bookings"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF']} element={<BookingsPage />} />}
                        />
                        <Route
                          path="/dashboard/sales/orders"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF']} element={<OrdersPage />} />}
                        />
                        <Route
                          path="/dashboard/after-sales"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SALES', 'SALES_MANAGER', 'INVENTORY_STAFF']} element={<AfterSalesManagementPage />} />}
                        />

                        {/* Inventory & Fleet Routes */}
                        <Route path="/dashboard/inventory" element={<Navigate to="/dashboard/inventory/stock" replace />} />
                        <Route
                          path="/dashboard/inventory/stock"
                          element={<RoleRoute allowedRoles={['ADMIN', 'INVENTORY_STAFF', 'MANAGEMENT']} element={<StockPage />} />}
                        />
                        <Route
                          path="/dashboard/inventory/procurement"
                          element={<RoleRoute allowedRoles={['ADMIN', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT']} element={<ProcurementPage />} />}
                        />
                        <Route
                          path="/dashboard/inventory/procurement/new"
                          element={<RoleRoute allowedRoles={['ADMIN', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT']} element={<NewProcurementPage />} />}
                        />
                        <Route
                          path="/dashboard/inventory/inspections"
                          element={<RoleRoute allowedRoles={['ADMIN', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT']} element={<InspectionsPage />} />}
                        />
                        <Route
                          path="/dashboard/inventory/inspections/:id"
                          element={<RoleRoute allowedRoles={['ADMIN', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT']} element={<VehicleInspectionPage />} />}
                        />
                        <Route
                          path="/dashboard/inventory/approvals"
                          element={<RoleRoute allowedRoles={['ADMIN', 'MANAGEMENT']} element={<ApprovalsPage />} />}
                        />
                        <Route
                          path="/dashboard/inventory/master-data"
                          element={<RoleRoute allowedRoles={['ADMIN', 'INVENTORY_STAFF', 'MANAGEMENT']} element={<MasterDataPage />} />}
                        />

                        {/* Finance & Cashier Routes */}
                        <Route path="/dashboard/finance" element={<Navigate to="/dashboard/finance/analytics" replace />} />
                        <Route
                          path="/dashboard/finance/analytics"
                          element={<RoleRoute allowedRoles={['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT']} element={<CashierAnalyticsPage />} />}
                        />
                        <Route
                          path="/dashboard/finance/payments"
                          element={<RoleRoute allowedRoles={['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT']} element={<PaymentsPage />} />}
                        />
                        <Route
                          path="/dashboard/finance/workshop-cashier"
                          element={<RoleRoute allowedRoles={['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT']} element={<WorkshopCashierPage />} />}
                        />
                        <Route
                          path="/dashboard/finance/logs"
                          element={<RoleRoute allowedRoles={['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT', 'SALES_MANAGER', 'WORKSHOP_STAFF', 'SPARE_PART_STAFF']} element={<CashierLogsPage />} />}
                        />
                        <Route
                          path="/dashboard/finance/financing"
                          element={<RoleRoute allowedRoles={['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT']} element={<FinancingPage />} />}
                        />
                        <Route
                          path="/dashboard/finance/trade-in"
                          element={<RoleRoute allowedRoles={['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT']} element={<Navigate to="/dashboard/finance/payments?tab=trade-in" replace />} />}
                        />

                        {/* Workshop & Service Operations Routes */}
                        <Route path="/dashboard/workshop" element={<Navigate to="/dashboard/workshop/orders" replace />} />
                        <Route path="/dashboard/workshop/queue" element={<Navigate to="/dashboard/workshop/orders" replace />} />
                        <Route path="/dashboard/workshop/intake" element={<Navigate to="/dashboard/workshop/orders" replace />} />
                        <Route
                          path="/dashboard/workshop/intake/new"
                          element={<RoleRoute allowedRoles={['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT']} element={<NewIntakeTicketPage />} />}
                        />
                        <Route
                          path="/dashboard/workshop/orders"
                          element={<RoleRoute allowedRoles={['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT']} element={<WorkshopOrdersPage />} />}
                        />
                        <Route
                          path="/dashboard/workshop/orders/:id/process"
                          element={<RoleRoute allowedRoles={['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT']} element={<VehicleInspectionEstimationPage />} />}
                        />
                        <Route path="/dashboard/workshop/pit" element={<Navigate to="/dashboard/workshop/orders" replace />} />
                        <Route
                          path="/dashboard/workshop/pit/:id/estimation"
                          element={<RoleRoute allowedRoles={['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT']} element={<VehicleInspectionEstimationPage />} />}
                        />
                        <Route
                          path="/dashboard/workshop/logs"
                          element={<RoleRoute allowedRoles={['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT']} element={<WorkshopLogsPage />} />}
                        />
                        <Route path="/dashboard/workshop/cashier" element={<Navigate to="/dashboard/finance/workshop-cashier" replace />} />
                        <Route
                          path="/dashboard/workshop/mechanics"
                          element={<RoleRoute allowedRoles={['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT']} element={<MechanicsManagementPage />} />}
                        />
                        <Route
                          path="/dashboard/workshop/mechanics/:id"
                          element={<RoleRoute allowedRoles={['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT']} element={<MechanicDetailPage />} />}
                        />
                        <Route
                          path="/dashboard/workshop/analytics"
                          element={<RoleRoute allowedRoles={['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT']} element={<WorkshopAnalyticsPage />} />}
                        />

                        {/* Spare Parts Routes */}
                        <Route path="/dashboard/spare-parts" element={<Navigate to="/dashboard/spare-parts/inventory" replace />} />
                        <Route
                          path="/dashboard/spare-parts/analytics"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SPARE_PART_STAFF', 'MANAGEMENT']} element={<SparePartsAnalyticsPage />} />}
                        />
                        <Route
                          path="/dashboard/spare-parts/inventory"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SPARE_PART_STAFF', 'MANAGEMENT']} element={<SparePartsInventoryPage />} />}
                        />
                        <Route
                          path="/dashboard/spare-parts/stock-movements"
                          element={<RoleRoute allowedRoles={['ADMIN', 'SPARE_PART_STAFF', 'MANAGEMENT']} element={<StockMovementsPage />} />}
                        />

                        {/* Administration & System Routes */}
                        <Route
                          path="/dashboard/users"
                          element={<RoleRoute allowedRoles={['ADMIN']} element={<UsersManagementPage />} />}
                        />
                        <Route
                          path="/dashboard/ui-fixed"
                          element={<RoleRoute allowedRoles={['ADMIN']} element={<UiFixedPage />} />}
                        />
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
                  </Suspense>
                  </BrowserRouter>
              </ToastProvider>
            </NotificationProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
