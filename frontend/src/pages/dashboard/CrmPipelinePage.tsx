import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi, userApi } from '../../services/api';
import { Lead, LeadStatus, LeadSource, PipelineSummary } from '../../types/crm';
import { CrmMetricsHeader } from '../../components/crm/CrmMetricsHeader';
import { KanbanColumn } from '../../components/crm/KanbanColumn';
import { AddLeadDialog } from '../../components/crm/AddLeadDialog';
import { LeadActivityDrawer } from '../../components/crm/LeadActivityDrawer';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  Search,
  Plus,
  RefreshCw,
  X,
  TrendingUp,
} from 'lucide-react';

const PIPELINE_STAGES: LeadStatus[] = [
  'LEAD',
  'INQUIRY',
  'CONTACTED',
  'INTERESTED',
  'NEGOTIATION',
  'BOOKING',
  'SOLD',
  'LOST',
];

export const CrmPipelinePage: React.FC = () => {
  const { t } = useLanguage();
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Filters state
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedSalesRep, setSelectedSalesRep] = useState<string>('ALL');
  const [selectedSource, setSelectedSource] = useState<string>('ALL');

  // UI Dialog & Drawer states
  const [isAddLeadOpen, setIsAddLeadOpen] = useState<boolean>(false);
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);
  const [draggingLeadId, setDraggingLeadId] = useState<number | null>(null);

  const canViewAll = role === 'ADMIN' || role === 'SALES_MANAGER' || role === 'MANAGEMENT';

  // 1. Fetch Sales Reps (Users) for filter and assignment (Admin & Sales Manager)
  const { data: usersData } = useQuery({
    queryKey: ['sales-reps-list'],
    queryFn: () => userApi.getUsers({ limit: 100 }),
    enabled: canViewAll,
  });

  const salesReps = useMemo(() => {
    const rawItems: any[] = usersData?.data?.items || [];
    return rawItems
      .filter((u) => ['SALES', 'SALES_MANAGER', 'ADMIN'].includes(u.role))
      .map((u) => ({ id: u.id, fullName: u.fullName, role: u.role }));
  }, [usersData]);

  // 2. Fetch Pipeline Summary Metrics
  const { data: summaryData, isLoading: isLoadingSummary } = useQuery<{
    success: boolean;
    data: PipelineSummary;
  }>({
    queryKey: ['crm-summary'],
    queryFn: () => crmApi.getPipelineSummary(),
  });

  // 3. Fetch Leads list with query params
  const {
    data: leadsData,
    isFetching: isFetchingLeads,
    refetch: refetchLeads,
  } = useQuery({
    queryKey: ['crm-leads', selectedSalesRep, selectedSource, searchTerm],
    queryFn: () =>
      crmApi.getLeads({
        limit: 100,
        search: searchTerm.trim() || undefined,
        assignedSalesId:
          selectedSalesRep !== 'ALL' && selectedSalesRep !== ''
            ? Number(selectedSalesRep)
            : undefined,
        source:
          selectedSource !== 'ALL' && selectedSource !== ''
            ? (selectedSource as LeadSource)
            : undefined,
      }),
  });

  const allLeads: Lead[] = leadsData?.data?.items || [];

  // Group leads into 8 stages
  const groupedLeads = useMemo(() => {
    const map: Record<LeadStatus, Lead[]> = {
      LEAD: [],
      INQUIRY: [],
      CONTACTED: [],
      INTERESTED: [],
      NEGOTIATION: [],
      BOOKING: [],
      SOLD: [],
      LOST: [],
    };

    allLeads.forEach((lead) => {
      if (map[lead.status]) {
        map[lead.status].push(lead);
      } else {
        map.LEAD.push(lead);
      }
    });

    return map;
  }, [allLeads]);

  // Mutation to update lead stage
  const moveStageMutation = useMutation({
    mutationFn: async ({ leadId, newStatus }: { leadId: number; newStatus: LeadStatus }) => {
      return crmApi.updatePipelineStatus(leadId, { status: newStatus });
    },
    onMutate: async ({ leadId, newStatus }) => {
      // Optimistic update
      await queryClient.cancelQueries({ queryKey: ['crm-leads'] });
      const previousData = queryClient.getQueryData(['crm-leads', selectedSalesRep, selectedSource, searchTerm]);

      queryClient.setQueryData(
        ['crm-leads', selectedSalesRep, selectedSource, searchTerm],
        (old: any) => {
          if (!old?.data?.items) return old;
          return {
            ...old,
            data: {
              ...old.data,
              items: old.data.items.map((item: Lead) =>
                item.id === leadId ? { ...item, status: newStatus } : item
              ),
            },
          };
        }
      );

      return { previousData };
    },
    onError: (err: any, _vars, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(
          ['crm-leads', selectedSalesRep, selectedSource, searchTerm],
          context.previousData
        );
      }
      const msg = err?.response?.data?.message || err.message || 'Gagal mengubah status pipeline';
      toast.error(msg);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      queryClient.invalidateQueries({ queryKey: ['crm-summary'] });
    },
    onSuccess: (_res, variables) => {
      toast.success(
        `Prospek dipindahkan ke tahap ${t(`crm.stage.${variables.newStatus}`)}`
      );
    },
  });

  const handleMoveStage = (leadId: number, targetStatus: LeadStatus) => {
    const currentLead = allLeads.find((l) => l.id === leadId);
    if (currentLead && currentLead.status === targetStatus) return;
    moveStageMutation.mutate({ leadId, newStatus: targetStatus });
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedSalesRep('ALL');
    setSelectedSource('ALL');
  };

  const hasActiveFilters =
    searchTerm !== '' || selectedSalesRep !== 'ALL' || selectedSource !== 'ALL';

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Title & Top CTA Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-[14px] bg-primary/10 flex items-center justify-center text-primary shadow-sm">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                {t('crm.pageTitle')}
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t('crm.pageSubtitle')}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetchLeads()}
            disabled={isFetchingLeads}
            className="h-9 px-3 rounded-[12px] text-xs font-semibold gap-1.5"
            title="Refresh Data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetchingLeads ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{t('common.refresh')}</span>
          </Button>

          <Button
            size="sm"
            onClick={() => setIsAddLeadOpen(true)}
            className="h-9 px-3.5 rounded-[12px] text-xs font-semibold gap-1.5 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>{t('crm.addLead')}</span>
          </Button>
        </div>
      </div>

      {/* KPI Metrics Summary Bar */}
      <CrmMetricsHeader summary={summaryData?.data} isLoading={isLoadingSummary} />

      {/* Filters & Search Toolbar */}
      <div className="p-4 rounded-[20px] bg-card/80 backdrop-blur border border-border/60 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('crm.searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-9 text-xs rounded-[12px] bg-background/80"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Dropdown Filters */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Sales Rep Filter (Admin/Manager) */}
            {canViewAll && (
              <div className="min-w-[170px]">
                <Select value={selectedSalesRep} onValueChange={setSelectedSalesRep}>
                  <SelectTrigger className="h-9 text-xs rounded-[12px]">
                    <SelectValue placeholder={t('crm.filterSales')} />
                  </SelectTrigger>
                  <SelectContent className="rounded-[12px]">
                    <SelectItem value="ALL">{t('crm.allSales')}</SelectItem>
                    {salesReps.map((rep) => (
                      <SelectItem key={rep.id} value={String(rep.id)}>
                        {rep.fullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Source Channel Filter */}
            <div className="min-w-[170px]">
              <Select value={selectedSource} onValueChange={setSelectedSource}>
                <SelectTrigger className="h-9 text-xs rounded-[12px]">
                  <SelectValue placeholder={t('crm.filterSource')} />
                </SelectTrigger>
                <SelectContent className="rounded-[12px]">
                  <SelectItem value="ALL">{t('crm.allSources')}</SelectItem>
                  <SelectItem value="WALK_IN">{t('crm.source.WALK_IN')}</SelectItem>
                  <SelectItem value="WEBSITE_CATALOG">{t('crm.source.WEBSITE_CATALOG')}</SelectItem>
                  <SelectItem value="AI_ASSISTANT">{t('crm.source.AI_ASSISTANT')}</SelectItem>
                  <SelectItem value="PHONE_INQUIRY">{t('crm.source.PHONE_INQUIRY')}</SelectItem>
                  <SelectItem value="SOCIAL_MEDIA">{t('crm.source.SOCIAL_MEDIA')}</SelectItem>
                  <SelectItem value="REFERRAL">{t('crm.source.REFERRAL')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-9 px-2.5 rounded-[10px] text-xs text-muted-foreground hover:text-foreground"
              >
                {t('common.reset')}
              </Button>
            )}
          </div>
        </div>

        {/* Active role / scope notice banner */}
        <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/30 font-mono">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>
              {role === 'SALES'
                ? t('crm.roleBanner.sales')
                : t('crm.roleBanner.manager')}
            </span>
          </div>
          <span className="hidden sm:inline">
            {t('crm.showingTotalLeads', { count: allLeads.length })}
          </span>
        </div>
      </div>

      {/* 8-Stage Horizontal Kanban Board */}
      <div className="overflow-x-auto pb-6 pt-1">
        <div className="flex gap-4 items-start min-w-max">
          {PIPELINE_STAGES.map((stage) => (
            <KanbanColumn
              key={stage}
              stage={stage}
              leads={groupedLeads[stage]}
              onSelectLead={(l) => setSelectedLeadId(l.id)}
              onMoveStage={handleMoveStage}
              draggingLeadId={draggingLeadId}
              setDraggingLeadId={setDraggingLeadId}
            />
          ))}
        </div>
      </div>

      {/* Slide-over Activity Detail Drawer */}
      <LeadActivityDrawer
        leadId={selectedLeadId}
        onClose={() => setSelectedLeadId(null)}
        salesReps={salesReps}
        onMoveStage={handleMoveStage}
      />

      {/* Add New Walk-in Lead Dialog */}
      <AddLeadDialog
        open={isAddLeadOpen}
        onOpenChange={setIsAddLeadOpen}
        salesReps={salesReps}
      />
    </div>
  );
};
