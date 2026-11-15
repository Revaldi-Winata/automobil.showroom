import React from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { crmApi } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { PipelineTab } from './crm/PipelineTab';
import { InquiriesTab } from './crm/InquiriesTab';
import { CustomersTab } from './crm/CustomersTab';
import { ActivitiesTab } from './crm/ActivitiesTab';
import {
  TrendingUp,
  MessageSquare,
  Users,
  Calendar,
  Flame,
  DollarSign,
  UserPlus,
} from 'lucide-react';

export const CrmPipelinePage: React.FC = () => {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Synchronize active tab between location.pathname (e.g. /dashboard/crm/inquiries) and searchParams.get('tab')
  const getActiveTab = (): string => {
    const path = location.pathname.toLowerCase();
    if (path.includes('/dashboard/crm/inquiries')) return 'inquiries';
    if (path.includes('/dashboard/crm/customers')) return 'customers';
    if (path.includes('/dashboard/crm/activities')) return 'activities';
    if (path.includes('/dashboard/crm/pipeline')) return 'pipeline';

    const paramTab = searchParams.get('tab');
    if (paramTab && ['pipeline', 'inquiries', 'customers', 'activities'].includes(paramTab)) {
      return paramTab;
    }
    return 'pipeline';
  };

  const activeTab = getActiveTab();

  const handleTabChange = (val: string) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', val);
    navigate(`/dashboard/crm/${val}?${nextParams.toString()}`);
  };

  // Fetch Pipeline Summary Metrics
  const { data: summaryData } = useQuery({
    queryKey: ['crm-summary'],
    queryFn: () => crmApi.getPipelineSummary(),
  });

  const summary = summaryData?.data;
  const byStatus = summary?.byStatus || {};
  const byStatusValues = summary?.byStatusValues || {};

  // Metrics
  const activePipelineCount =
    (byStatus.LEAD || 0) +
    (byStatus.INQUIRY || 0) +
    (byStatus.CONTACTED || 0) +
    (byStatus.INTERESTED || 0) +
    (byStatus.NEGOTIATION || 0) +
    (byStatus.BOOKING || 0);

  const totalPipelineValue = Object.values(byStatusValues).reduce(
    (acc: number, val: any) => acc + (Number(val) || 0),
    0
  );

  const formatCurrency = (val: number) => {
    if (!val || val === 0) return 'Rp 0';
    if (val >= 1_000_000_000) {
      return `Rp ${(val / 1_000_000_000).toFixed(1)} M`;
    }
    return `Rp ${(val / 1_000_000).toFixed(0)} Jt`;
  };

  return (
    <div className="space-y-6">
      {/* 4 Telemetry Metric KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {/* Card 1: Total Prospek Aktif */}
        <div className="rounded-[20px] bg-card p-4 border border-border/80 shadow-sm flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-[14px] bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
              Prospek Aktif
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-black font-mono text-foreground tracking-tight">
                {activePipelineCount}
              </span>
              <span className="text-[10px] text-muted-foreground font-mono">Tiket Funnel</span>
            </div>
          </div>
        </div>

        {/* Card 2: Nilai Potensi Penjualan */}
        <div className="rounded-[20px] bg-card p-4 border border-border/80 shadow-sm flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-[14px] bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <DollarSign className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
              Potensi Penjualan
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-black font-mono text-foreground tracking-tight">
                {formatCurrency(totalPipelineValue)}
              </span>
              <span className="text-[10px] text-muted-foreground font-mono">Nilai OTR</span>
            </div>
          </div>
        </div>

        {/* Card 3: Tamu Showroom Walk-in */}
        <div className="rounded-[20px] bg-card p-4 border border-border/80 shadow-sm flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-[14px] bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
            <UserPlus className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
              Tamu Negosiasi
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-black font-mono text-foreground tracking-tight">
                {(byStatus.INTERESTED || 0) + (byStatus.NEGOTIATION || 0)}
              </span>
              <span className="text-[10px] text-muted-foreground font-mono">Warm &amp; Deal</span>
            </div>
          </div>
        </div>

        {/* Card 4: Booking & Closing Sah */}
        <div className="rounded-[20px] bg-card p-4 border border-border/80 shadow-sm flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-[14px] bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0">
            <Flame className="h-5 w-5 fill-purple-500" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
              Tanda Jadi (Booking)
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-black font-mono text-foreground tracking-tight">
                {byStatus.BOOKING || 0}
              </span>
              <span className="text-[10px] text-muted-foreground font-mono">Unit Terkunci</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Submenu Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <div className="flex items-center justify-between border-b border-border/70 pb-1">
          <TabsList className="h-10 bg-muted/60 p-1 rounded-[14px]">
            <TabsTrigger
              value="pipeline"
              className="rounded-[10px] text-xs font-semibold px-4 flex items-center gap-1.5 data-[state=active]:bg-card data-[state=active]:shadow-sm"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>{t('crm.tab.pipeline')}</span>
            </TabsTrigger>

            <TabsTrigger
              value="inquiries"
              className="rounded-[10px] text-xs font-semibold px-4 flex items-center gap-1.5 data-[state=active]:bg-card data-[state=active]:shadow-sm"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>{t('crm.tab.inquiries')}</span>
            </TabsTrigger>

            <TabsTrigger
              value="customers"
              className="rounded-[10px] text-xs font-semibold px-4 flex items-center gap-1.5 data-[state=active]:bg-card data-[state=active]:shadow-sm"
            >
              <Users className="h-3.5 w-3.5" />
              <span>{t('crm.tab.customers')}</span>
            </TabsTrigger>

            <TabsTrigger
              value="activities"
              className="rounded-[10px] text-xs font-semibold px-4 flex items-center gap-1.5 data-[state=active]:bg-card data-[state=active]:shadow-sm"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>{t('crm.tab.activities')}</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Tab 1: Pipeline Kanban */}
        {activeTab === 'pipeline' && <PipelineTab />}

        {/* Tab 2: Pesan Masuk (Inquiries) */}
        {activeTab === 'inquiries' && <InquiriesTab />}

        {/* Tab 3: Data Pelanggan 360° */}
        {activeTab === 'customers' && <CustomersTab />}

        {/* Tab 4: Jadwal Kontak (Activities) */}
        {activeTab === 'activities' && <ActivitiesTab />}
      </Tabs>
    </div>
  );
};
