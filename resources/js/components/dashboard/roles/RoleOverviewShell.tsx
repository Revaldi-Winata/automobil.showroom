import React from 'react';
import { LucideIcon } from 'lucide-react';
import { DashboardOverviewData } from '../../../services/api';
import { DashboardKpiGrid } from '../DashboardKpiGrid';
import { DashboardActionList } from '../DashboardActionList';
import { DashboardQuickLinks, QuickLinkItem } from '../DashboardQuickLinks';

interface RoleOverviewShellProps {
  data: DashboardOverviewData;
  kpiIcons: Record<string, LucideIcon>;
  fallbackIcon: LucideIcon;
  primaryTitle: string;
  secondaryTitle?: string;
  quickLinks: QuickLinkItem[];
}

export const RoleOverviewShell: React.FC<RoleOverviewShellProps> = ({
  data,
  kpiIcons,
  fallbackIcon,
  primaryTitle,
  secondaryTitle,
  quickLinks,
}) => {
  return (
    <div className="space-y-6">
      <DashboardKpiGrid
        kpis={data.kpis}
        icons={kpiIcons}
        fallbackIcon={fallbackIcon}
      />
      <div
        className={
          secondaryTitle
            ? 'grid grid-cols-1 lg:grid-cols-2 gap-4'
            : 'grid grid-cols-1 gap-4'
        }
      >
        <DashboardActionList
          title={primaryTitle}
          items={data.lists.primary}
        />
        {secondaryTitle && (
          <DashboardActionList
            title={secondaryTitle}
            items={data.lists.secondary}
          />
        )}
      </div>
      <DashboardQuickLinks links={quickLinks} />
    </div>
  );
};
