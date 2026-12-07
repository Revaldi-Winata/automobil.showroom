import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { crmApi, testDriveApi, paymentsApi } from '../../services/api';
import { useNotifications } from '../../context/NotificationContext';
import { BadgeType } from './nav-config';

interface NavBadgeItemProps {
  type: BadgeType;
  collapsed?: boolean;
  active?: boolean;
}

export const NavBadgeItem: React.FC<NavBadgeItemProps> = ({ type, collapsed = false, active = false }) => {
  const { unreadCount: notificationUnreadCount } = useNotifications();

  // 1. Inquiries Query (CRM Staff)
  const inquiriesQuery = useQuery({
    queryKey: ['unanswered-inquiries-count'],
    queryFn: () => crmApi.getInquiries(false),
    enabled: type === 'inquiries',
    staleTime: 60_000,
  });

  // 2. Pipeline Summary Query
  const pipelineQuery = useQuery({
    queryKey: ['pipeline-active-badge'],
    queryFn: () => crmApi.getPipelineSummary(),
    enabled: type === 'pipeline',
    staleTime: 60_000,
  });

  // 3. Test Drives Requested Query
  const testDrivesQuery = useQuery({
    queryKey: ['test-drives-requested-count'],
    queryFn: () => testDriveApi.getTestDrives({ status: 'REQUESTED' }),
    enabled: type === 'test-drives',
    staleTime: 60_000,
  });

  // 4. Financial Summary Query
  const financeQuery = useQuery({
    queryKey: ['financial-summary-badge'],
    queryFn: () => paymentsApi.getFinancialSummary(),
    enabled: type === 'finance',
    staleTime: 60_000,
  });

  const count = useMemo(() => {
    switch (type) {
      case 'messages':
        return notificationUnreadCount;
      case 'inquiries':
        return Array.isArray(inquiriesQuery.data?.data) ? inquiriesQuery.data.data.length : 0;
      case 'pipeline': {
        const byStatus = pipelineQuery.data?.data?.byStatus;
        if (!byStatus) return 0;
        return (
          (byStatus.LEAD || 0) +
          (byStatus.INQUIRY || 0) +
          (byStatus.CONTACTED || 0) +
          (byStatus.INTERESTED || 0) +
          (byStatus.NEGOTIATION || 0) +
          (byStatus.BOOKING || 0)
        );
      }
      case 'test-drives': {
        const raw = testDrivesQuery.data?.data;
        if (Array.isArray(raw)) return raw.length;
        if (Array.isArray(raw?.items)) return raw.items.length;
        return 0;
      }
      case 'finance': {
        const summary = financeQuery.data?.data;
        return Number(summary?.pendingVerificationsCount ?? summary?.pendingVerificationCount ?? 0);
      }
      default:
        return 0;
    }
  }, [
    type,
    notificationUnreadCount,
    inquiriesQuery.data,
    pipelineQuery.data,
    testDrivesQuery.data,
    financeQuery.data,
  ]);

  if (count <= 0) {
    return null;
  }

  const countText = count > 99 ? '99+' : String(count);

  if (collapsed) {
    return (
      <span
        className="absolute top-1 right-1 h-2 w-2 rounded-full bg-flush-orange-600 ring-2 ring-white"
        aria-label={`${count} item baru`}
      />
    );
  }

  return (
    <span
      className={`ml-auto mr-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold tabular-nums shrink-0 transition-colors ${
        active
          ? 'bg-flush-orange-600 text-white'
          : 'bg-flush-orange-50 text-flush-orange-700 border border-flush-orange-200'
      }`}
    >
      {countText}
    </span>
  );
};
