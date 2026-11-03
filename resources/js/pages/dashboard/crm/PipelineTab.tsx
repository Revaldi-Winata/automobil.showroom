import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi, userApi } from '../../../services/api';
import { Lead, LeadStatus, LeadSource, LeadLostReason } from '../../../types/crm';
import { KanbanColumn } from '../../../components/crm/KanbanColumn';
import { AddLeadDialog } from '../../../components/crm/AddLeadDialog';
import { QuickWalkInModal } from '../../../components/crm/QuickWalkInModal';
import { LostReasonModal } from '../../../components/crm/LostReasonModal';
import { LeadActivityDrawer } from '../../../components/crm/LeadActivityDrawer';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  Search,
  Plus,
  RefreshCw,
  X,
  Globe,
  Building2,
  Layers,
  Sparkles,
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

export const PipelineTab: React.FC = () => {
  const { t } = useLanguage();
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Filters state
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedSalesRep, setSelectedSalesRep] = useState<string>('ALL');
  const [channelCategory, setChannelCategory] = useState<'ALL' | 'ONLINE' | 'OFFLINE'>('ALL');
  const [selectedSource, setSelectedSource] = useState<string>('ALL');

  // UI Dialog & Drawer states
  const [isAddLeadOpen, setIsAddLeadOpen] = useState<boolean>(false);
  const [isWalkInOpen, setIsWalkInOpen] = useState<boolean>(false);
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);
  const [draggingLeadId, setDraggingLeadId] = useState<number | null>(null);

  // Lost Reason Modal State
  const [lostModalState, setLostModalState] = useState<{
    isOpen: boolean;
    leadId: number | null;
  }>({ isOpen: false, leadId: null });

  const canViewAll = role === 'ADMIN' || role === 'SALES_MANAGER' || role === 'MANAGEMENT';

  // 1. Fetch Sales Reps for filter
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

  // 2. Fetch Leads list with query params
  const {
    data: leadsData,
    isFetching: isFetchingLeads,
    refetch: refetchLeads,
  } = useQuery({
    queryKey: ['crm-leads', selectedSalesRep, channelCategory, selectedSource, searchTerm],
    queryFn: () =>
      crmApi.getLeads({
        limit: 100,
        search: searchTerm.trim() || undefined,
        assignedSalesId:
          selectedSalesRep !== 'ALL' && selectedSalesRep !== ''
            ? Number(selectedSalesRep)
            : undefined,
        channelCategory: channelCategory !== 'ALL' ? channelCategory : undefined,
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
    mutationFn: async ({
      leadId,
      newStatus,
      lostReason,
      lostReasonDetails,
    }: {
      leadId: number;
      newStatus: LeadStatus;
      lostReason?: LeadLostReason;
      lostReasonDetails?: string;
    }) => {
      return crmApi.updatePipelineStatus(leadId, {
        status: newStatus,
        lostReason,
        lostReasonDetails,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      queryClient.invalidateQueries({ queryKey: ['crm-summary'] });
      toast.success(t('crm.stageMovedSuccess') || 'Status prospek berhasil diperbarui.');
    },
    onError: (err: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.error(err.response?.data?.message || 'Gagal memutasi tahapan prospek.');
    },
  });

  // Mutation for round-robin assignment
  const roundRobinMutation = useMutation({
    mutationFn: async (leadId: number) => {
      return crmApi.roundRobinAssign(leadId);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success(res.message || 'Prospek berhasil didelegasikan via Round-Robin!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal melakukan delegasi Round-Robin.');
    },
  });

  const handleMoveStage = (leadId: number, targetStatus: LeadStatus) => {
    if (targetStatus === 'LOST') {
      // Require Lost Reason Modal
      setLostModalState({ isOpen: true, leadId });
      return;
    }
    moveStageMutation.mutate({ leadId, newStatus: targetStatus });
  };

  const handleConfirmLost = (reason: LeadLostReason, details?: string) => {
    if (lostModalState.leadId) {
      moveStageMutation.mutate({
        leadId: lostModalState.leadId,
        newStatus: 'LOST',
        lostReason: reason,
        lostReasonDetails: details,
      });
      setLostModalState({ isOpen: false, leadId: null });
    }
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedSalesRep('ALL');
    setChannelCategory('ALL');
    setSelectedSource('ALL');
  };

  return (
    <div className="space-y-4">
      {/* Macro Channel Filter Pills & Action Buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card/70 p-3 rounded-[18px] border border-border/60 shadow-sm">
        {/* Macro Channel Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <Button
            type="button"
            size="sm"
            variant={channelCategory === 'ALL' ? 'default' : 'outline'}
            onClick={() => setChannelCategory('ALL')}
            className="rounded-[10px] text-xs h-8 flex items-center gap-1.5"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Semua Saluran ({allLeads.length})</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant={channelCategory === 'ONLINE' ? 'default' : 'outline'}
            onClick={() => setChannelCategory('ONLINE')}
            className={`rounded-[10px] text-xs h-8 flex items-center gap-1.5 ${
              channelCategory === 'ONLINE'
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'text-blue-600 border-blue-500/30 hover:bg-blue-500/10'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>🌐 Online (Web / WA / AI)</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant={channelCategory === 'OFFLINE' ? 'default' : 'outline'}
            onClick={() => setChannelCategory('OFFLINE')}
            className={`rounded-[10px] text-xs h-8 flex items-center gap-1.5 ${
              channelCategory === 'OFFLINE'
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>🏢 Offline (Tamu Showroom)</span>
          </Button>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex items-center gap-2">
          {/* + Tamu Showroom Quick Walk-in Button */}
          <Button
            type="button"
            size="sm"
            onClick={() => setIsWalkInOpen(true)}
            className="h-8 rounded-[12px] text-xs bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            <span>+ Tamu Showroom</span>
          </Button>

          {/* Standard Add Lead Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsAddLeadOpen(true)}
            className="h-8 rounded-[12px] text-xs flex items-center gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>Input Prospek</span>
          </Button>
        </div>
      </div>

      {/* Secondary Search & Sales Rep Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2 max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Cari kode tiket, nama konsumen, nomor HP, atau unit..."
              value={searchTerm}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
              className="pl-9 h-9 rounded-[12px] text-xs border-border/70"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right Filter Dropdowns */}
        <div className="flex items-center gap-2">
          {canViewAll && (
            <Select value={selectedSalesRep} onValueChange={setSelectedSalesRep}>
              <SelectTrigger className="h-9 w-44 rounded-[12px] text-xs">
                <SelectValue placeholder="Pilih Sales Rep..." />
              </SelectTrigger>
              <SelectContent className="rounded-[14px]">
                <SelectItem value="ALL" className="text-xs">
                  Semua Tim Sales
                </SelectItem>
                {salesReps.map((sr) => (
                  <SelectItem key={sr.id} value={String(sr.id)} className="text-xs">
                    {sr.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetchLeads()}
            disabled={isFetchingLeads}
            className="h-9 w-9 p-0 rounded-[12px] text-muted-foreground hover:text-foreground"
            title="Refresh Papan"
          >
            <RefreshCw className={`h-4 w-4 ${isFetchingLeads ? 'animate-spin' : ''}`} />
          </Button>

          {(searchTerm || selectedSalesRep !== 'ALL' || channelCategory !== 'ALL') && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              className="h-9 rounded-[12px] text-xs text-muted-foreground"
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* 8-Stage Kanban Board */}
      <div className="overflow-x-auto pb-4 pt-1">
        <div className="flex gap-3.5 min-w-max items-start">
          {PIPELINE_STAGES.map((stage) => (
            <KanbanColumn
              key={stage}
              stage={stage}
              leads={groupedLeads[stage] || []}
              onSelectLead={(lead: Lead) => setSelectedLeadId(lead.id)}
              onMoveStage={handleMoveStage}
              onRoundRobinAssign={(leadId: number) => roundRobinMutation.mutate(leadId)}
              draggingLeadId={draggingLeadId}
              setDraggingLeadId={setDraggingLeadId}
            />
          ))}
        </div>
      </div>

      {/* Dialogs & Drawers */}
      <QuickWalkInModal
        isOpen={isWalkInOpen}
        onClose={() => setIsWalkInOpen(false)}
      />

      <AddLeadDialog
        open={isAddLeadOpen}
        onOpenChange={setIsAddLeadOpen}
        salesReps={salesReps}
      />

      <LostReasonModal
        isOpen={lostModalState.isOpen}
        onClose={() => setLostModalState({ isOpen: false, leadId: null })}
        onConfirm={handleConfirmLost}
        isPending={moveStageMutation.isPending}
      />

      {selectedLeadId && (
        <LeadActivityDrawer
          leadId={selectedLeadId}
          onClose={() => setSelectedLeadId(null)}
          salesReps={salesReps}
          onMoveStage={handleMoveStage}
        />
      )}
    </div>
  );
};
