import React from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';

/**
 * @deprecated Modul 05 Finance has been decomposed into dedicated top-level pages:
 * - PaymentsPage (/dashboard/finance/payments)
 * - FinancingPage (/dashboard/finance/financing)
 * - TradeInPage (/dashboard/finance/trade-in)
 */
export const FinanceManagementPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab');

  if (tab === 'financing') {
    return <Navigate to="/dashboard/finance/financing" replace />;
  }
  if (tab === 'tradeIn') {
    return <Navigate to="/dashboard/finance/trade-in" replace />;
  }
  return <Navigate to="/dashboard/finance/payments" replace />;
};

export default FinanceManagementPage;
