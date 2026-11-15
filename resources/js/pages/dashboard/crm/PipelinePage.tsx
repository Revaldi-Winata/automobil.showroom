import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi, userApi } from '../../../services/api';
import { Lead, LeadStatus, LeadSource, LeadLostReason } from '../../../types/crm';
import { QuickWalkInModal } from '../../../components/crm/QuickWalkInModal';
import { LostReasonModal } from '../../../components/crm/LostReasonModal';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../../components/ui/table';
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
  X,
  UserPlus,
  TrendingUp,
  DollarSign,
  Flame,
  CheckCircle2,
  Calendar,
  ChevronRight,
  Eye,
  Car,
  Phone,
  Globe,
  Bot,
  Share2,
  UserCheck,
  Filter,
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

export const PipelinePage: React.FC = () => {
  const navigate = useNavigate();
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Filters state
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [selectedSource, setSelectedSource] = useState<string>('ALL');
  const [selectedSalesRep, setSelectedSalesRep] = useState<string>('ALL');

  // Dialog & Modal states
  const [isWalkInOpen, setIsWalkInOpen] = useState<boolean>(false);
  const [lostModalState, setLostModalState] = useState<{
    isOpen: boolean;
    leadId: number | null;
  }>({ isOpen: false, leadId: null });

  // Unmasked phone numbers map
  const [unmaskedPhones, setUnmaskedPhones] = useState<Record<number, string>>({});

  const canViewAll = role === 'ADMIN' || role === 'SALES_MANAGER' || role === 'MANAGEMENT';

  // 1. Fetch Sales Reps
  const { data: usersData } = useQuery({
    queryKey: ['sales-reps-list-pipeline'],
    queryFn: () => userApi.getUsers({ limit: 100 }),
    enabled: canViewAll,
  });

  const salesReps = useMemo(() => {
    const rawItems: any[] = usersData?.data?.items || [];
    return rawItems
      .filter((u) => ['SALES', 'SALES_MANAGER', 'ADMIN'].includes(u.role))
      .map((u) => ({ id: u.id, fullName: u.fullName, role: u.role }));
  }, [usersData]);

  // 2. Fetch Leads
  const {
    data: leadsData,
    isLoading,
    refetch: refetchLeads,
  } = useQuery({
    queryKey: ['crm-leads', selectedSalesRep, selectedSource, searchTerm],
    queryFn: () =>
      crmApi.getLeads({
        limit: 150,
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

  // 3. Filter Leads by Stage
  const filteredLeads = useMemo(() => {
    if (stageFilter === 'ALL') return allLeads;
    return allLeads.filter((l) => l.status === stageFilter);
  }, [allLeads, stageFilter]);

  // Mutation stage update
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
      toast.success('Tahapan prospek berhasil diperbarui.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mengubah status prospek.');
    },
  });

  const handleMoveStage = (leadId: number, targetStatus: LeadStatus) => {
    if (targetStatus === 'LOST') {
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

  const handleRevealPhone = async (e: React.MouseEvent, leadId: number) => {
    e.stopPropagation();
    try {
      const res = await crmApi.revealContact(leadId);
      if (res.data?.phone) {
        setUnmaskedPhones((prev) => ({ ...prev, [leadId]: res.data.phone }));
        toast.success('Nomor telepon berhasil dibuka (audit log tercatat).');
      }
    } catch {
      toast.error('Gagal membuka sensor kontak.');
    }
  };

  const getSourceIcon = (src?: string) => {
    switch (src) {
      case 'WALK_IN':
        return <UserPlus className="h-3.5 w-3.5 text-emerald-600" />;
      case 'WEBSITE_CATALOG':
        return <Globe className="h-3.5 w-3.5 text-blue-500" />;
      case 'AI_ASSISTANT':
        return <Bot className="h-3.5 w-3.5 text-purple-500" />;
      case 'WHATSAPP_INQUIRY':
        return <Share2 className="h-3.5 w-3.5 text-emerald-500" />;
      case 'PHONE_INQUIRY':
        return <Phone className="h-3.5 w-3.5 text-amber-500" />;
      default:
        return <UserCheck className="h-3.5 w-3.5 text-indigo-500" />;
    }
  };

  const getPriorityBadge = (score?: number | null) => {
    if (!score || score === 1) {
      return (
        <Badge variant="outline" className="text-[11px] font-mono text-muted-foreground rounded-md select-text">
          Biasa
        </Badge>
      );
    }
    if (score === 2) {
      return (
        <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[11px] font-mono rounded-md select-text">
          Potensial
        </Badge>
      );
    }
    return (
      <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-[11px] font-mono flex items-center gap-0.5 rounded-md select-text">
        <Flame className="h-2.5 w-2.5 fill-rose-500" /> Prioritas
      </Badge>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Prospek & Tamu Showroom
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manajemen pipeline prospek, delegasi penanganan sales, dan registrasi tamu showroom.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Tamu Showroom */}
          <Button
            type="button"
            size="sm"
            onClick={() => setIsWalkInOpen(true)}
            className="h-9 px-3.5 rounded-lg text-xs bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-xs font-semibold"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Tamu Showroom</span>
          </Button>

          {/* Input Prospek */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/dashboard/crm/pipeline/new')}
            className="h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border-border"
          >
            <Plus className="h-3.5 w-3.5 text-primary" />
            <span>Input Prospek</span>
          </Button>
        </div>
      </div>

      {/* Filter Toolbar (Search & Filter) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 rounded-[10px] border border-border/80 shadow-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Cari prospek atau no HP..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 rounded-lg text-xs"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Dropdown Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={stageFilter} onValueChange={setStageFilter}>
            <SelectTrigger className="h-9 w-40 rounded-lg text-xs bg-background">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder="Semua Tahap" />
              </div>
            </SelectTrigger>
            <SelectContent className="rounded-[10px]">
              <SelectItem value="ALL" className="text-xs">Semua Tahap</SelectItem>
              {PIPELINE_STAGES.map((s) => (
                <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedSource} onValueChange={setSelectedSource}>
            <SelectTrigger className="h-9 w-40 rounded-lg text-xs bg-background">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder="Semua Sumber" />
              </div>
            </SelectTrigger>
            <SelectContent className="rounded-[10px]">
              <SelectItem value="ALL" className="text-xs">Semua Sumber</SelectItem>
              <SelectItem value="WALK_IN" className="text-xs">Tamu Showroom</SelectItem>
              <SelectItem value="WEBSITE_CATALOG" className="text-xs">Katalog Web</SelectItem>
              <SelectItem value="WHATSAPP_INQUIRY" className="text-xs">WhatsApp</SelectItem>
              <SelectItem value="AI_ASSISTANT" className="text-xs">Asisten AI</SelectItem>
              <SelectItem value="PHONE_INQUIRY" className="text-xs">Telepon</SelectItem>
              <SelectItem value="REFERRAL" className="text-xs">Rekomendasi</SelectItem>
            </SelectContent>
          </Select>

          {canViewAll && (
            <Select value={selectedSalesRep} onValueChange={setSelectedSalesRep}>
              <SelectTrigger className="h-9 w-40 rounded-lg text-xs bg-background">
                <div className="flex items-center gap-1.5 truncate">
                  <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <SelectValue placeholder="Semua Sales" />
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-[10px]">
                <SelectItem value="ALL" className="text-xs">Semua Sales</SelectItem>
                {salesReps.map((sr) => (
                  <SelectItem key={sr.id} value={String(sr.id)} className="text-xs">
                    {sr.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* PRIMARY VIEW: Tabel Prospek (Industry Standard) */}
      <div className="rounded-[14px] bg-card border border-border/80 overflow-hidden shadow-xs">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="text-[11px] font-bold">Kode & Sumber</TableHead>
                <TableHead className="text-[11px] font-bold">Calon Konsumen</TableHead>
                <TableHead className="text-[11px] font-bold">Unit / Minat Budget</TableHead>
                <TableHead className="text-[11px] font-bold">Tahapan Pipeline</TableHead>
                <TableHead className="text-[11px] font-bold">Prioritas</TableHead>
                <TableHead className="text-[11px] font-bold">Sales Rep</TableHead>
                <TableHead className="text-[11px] font-bold">Tanggal</TableHead>
                <TableHead className="text-[11px] font-bold text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-xs text-muted-foreground font-mono">
                    Memuat data pipeline...
                  </TableCell>
                </TableRow>
              ) : filteredLeads.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 space-y-2 text-xs text-muted-foreground">
                    <TrendingUp className="h-8 w-8 mx-auto text-muted-foreground/30 mb-1" />
                    <p className="font-semibold text-foreground">Tidak ada prospek pada kriteria ini</p>
                    <p>Ubah filter rekapitulasi atau tambahkan prospek baru.</p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredLeads.map((lead) => {
                  const phoneVal = unmaskedPhones[lead.id] || lead.customer?.phone || '-';
                  const isMasked = phoneVal.includes('****');
                  return (
                    <TableRow
                      key={lead.id}
                      onClick={() => navigate(`/dashboard/crm/pipeline/${lead.id}`)}
                      className="cursor-pointer hover:bg-muted/40 transition-colors"
                    >
                      <TableCell>
                        <div className="font-mono text-xs font-bold text-foreground">
                          {lead.leadCode || `#LEAD-${lead.id}`}
                        </div>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          {getSourceIcon(lead.source)} {lead.source}
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="font-semibold text-xs text-foreground">
                          {lead.customer?.fullName || 'Tamu Showroom'}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] font-mono text-muted-foreground mt-0.5">
                          <span>{phoneVal}</span>
                          {isMasked && (
                            <button
                              type="button"
                              onClick={(e) => handleRevealPhone(e, lead.id)}
                              className="text-primary hover:underline"
                              title="Buka Masking (UU PDP)"
                            >
                              <Eye className="h-3 w-3 inline" />
                            </button>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        {lead.interestedVehicle ? (
                          <div>
                            <span className="font-semibold text-xs text-foreground block truncate max-w-[200px]">
                              {lead.interestedVehicle.variant?.model?.brand?.name} {lead.interestedVehicle.variant?.model?.name} {lead.interestedVehicle.variant?.name}
                            </span>
                            <span className="font-mono text-[10px] text-muted-foreground">
                              Rp {(Number(lead.interestedVehicle.price) / 1_000_000).toLocaleString('id-ID')} Jt
                            </span>
                          </div>
                        ) : lead.budgetRange ? (
                          <span className="font-mono text-xs text-emerald-600 font-semibold">
                            Budget Rp {(Number(lead.budgetRange) / 1_000_000).toLocaleString('id-ID')} Jt
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Tanya Umum</span>
                        )}
                      </TableCell>

                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Select
                          value={lead.status}
                          onValueChange={(val) => handleMoveStage(lead.id, val as LeadStatus)}
                        >
                          <SelectTrigger className="h-7 w-32 rounded-[8px] text-[11px] font-bold">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-[12px]">
                            {PIPELINE_STAGES.map((st) => (
                              <SelectItem key={st} value={st} className="text-xs font-semibold">
                                {st}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>

                      <TableCell>
                        {getPriorityBadge(lead.priorityScore)}
                      </TableCell>

                      <TableCell>
                        <span className="text-xs text-foreground font-medium">
                          {lead.assignedSales?.fullName || <span className="text-muted-foreground italic">Belum Ada</span>}
                        </span>
                      </TableCell>

                      <TableCell>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {new Date(lead.createdAt).toLocaleDateString('id-ID')}
                        </span>
                      </TableCell>

                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/dashboard/crm/pipeline/${lead.id}`);
                          }}
                          className="h-7 w-7 p-0 rounded-[8px]"
                        >
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

      {/* Child Modals */}
      <QuickWalkInModal
        isOpen={isWalkInOpen}
        onClose={() => setIsWalkInOpen(false)}
      />

      <LostReasonModal
        isOpen={lostModalState.isOpen}
        onClose={() => setLostModalState({ isOpen: false, leadId: null })}
        onConfirm={handleConfirmLost}
        isPending={moveStageMutation.isPending}
      />
    </div>
  );
};
