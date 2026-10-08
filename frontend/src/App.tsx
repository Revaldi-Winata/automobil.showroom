import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CustomerLayout } from '@/components/layout/CustomerLayout';
import { BackofficeLayout } from '@/components/layout/BackofficeLayout';

// Public Pages
import { LandingPage } from '@/features/vehicle/pages/LandingPage';
import { CatalogPage } from '@/features/vehicle/pages/CatalogPage';
import { CreditSimulatorPage } from '@/features/finance/pages/CreditSimulatorPage';
import { TestDrivePage } from '@/features/test-drive/pages/TestDrivePage';
import { LoginPage } from '@/features/auth/pages/LoginPage';

// Backoffice Pages
import { DashboardOverviewPage } from '@/features/reporting/pages/DashboardOverviewPage';
import { InventoryManagementPage } from '@/features/vehicle/pages/InventoryManagementPage';
import { CrmPipelinePage } from '@/features/crm/pages/CrmPipelinePage';
import { SalesOrderPage } from '@/features/sales/pages/SalesOrderPage';
import { FinancePage } from '@/features/finance/pages/FinancePage';
import { WorkshopPage } from '@/features/workshop/pages/WorkshopPage';
import { SparePartsPage } from '@/features/spare-parts/pages/SparePartsPage';
import { ReportingPage } from '@/features/reporting/pages/ReportingPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Customer Portal Routes */}
        <Route element={<CustomerLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/credit-simulator" element={<CreditSimulatorPage />} />
          <Route path="/test-drive" element={<TestDrivePage />} />
          <Route path="/login" element={<LoginPage />} />
        </Route>

        {/* Protected Backoffice Staff Portal Routes */}
        <Route path="/backoffice" element={<BackofficeLayout />}>
          <Route index element={<DashboardOverviewPage />} />
          <Route path="inventory" element={<InventoryManagementPage />} />
          <Route path="crm" element={<CrmPipelinePage />} />
          <Route path="sales" element={<SalesOrderPage />} />
          <Route path="finance" element={<FinancePage />} />
          <Route path="workshop" element={<WorkshopPage />} />
          <Route path="spare-parts" element={<SparePartsPage />} />
          <Route path="reporting" element={<ReportingPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
