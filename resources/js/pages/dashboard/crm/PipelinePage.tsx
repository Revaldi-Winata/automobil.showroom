import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi, userApi } from '../../../services/api';
import { Lead, LeadStatus, LeadSource, LeadLostReason } from '../../../types/crm';
import { ShowroomGuestModal } from '../../../components/crm/ShowroomGuestModal';
import { LostReasonModal } from '../../../components/crm/LostReasonModal';
import { KanbanColumn, VisualStageConfig } from '../../../components/crm/KanbanColumn';
import { CreateBookingModal } from '../../../components/sales/CreateBookingModal';
import { CreateQuotationModal } from '../../../components/sales/CreateQuotationModal';
import { TestDriveScheduleModal as CreateTestDriveModal } from '../../../components/test-drives/TestDriveScheduleModal';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../../../components/ui/card';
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
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '../../../components/ui/dropdown-menu';
import {
  Pagination,
  PaginationContent,
  PaginationFirst,
  PaginationItem,
  PaginationJump,
  PaginationLast,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '../../../components/ui/pagination';
import { generateShowroomGuestWaLink } from '../../../utils/whatsapp';
import {
  Search,
  X,
  UserPlus,
  TrendingUp,
  CheckCircle2,
  Calendar,
  Eye,
  EyeOff,
  Filter,
  LayoutGrid,
  List,
  MoreHorizontal,
  BookmarkCheck,
  FileText,
  ClipboardList,
  Ban,
  MessageCircle,
  Inbox,
  Users,
  Loader2,
  AlertTriangle,
} from 'lucide-react';

const VISUAL_STAGES: VisualStageConfig[] = [
  {
    id: 'NEW',
    title: 'Prospek Baru',
    targetStatus: 'LEAD',
    statuses: ['LEAD', 'INQUIRY'],
    dotColor: 'bg-stone-400',
  },
  {
    id: 'FOLLOW_UP',
    title: 'Follow-up & Kunjungan',
    targetStatus: 'CONTACTED',
    statuses: ['CONTACTED', 'INTERESTED'],
    dotColor: 'bg-blue-500',
  },
  {
    id: 'NEGOTIATION',
    title: 'Negosiasi Harga',
    targetStatus: 'NEGOTIATION',
    statuses: ['NEGOTIATION'],
    dotColor: 'bg-amber-500',
  },
  {
    id: 'BOOKING',
    title: 'Tanda Jadi (Booking)',
    targetStatus: 'BOOKING',
    statuses: ['BOOKING'],
    dotColor: 'bg-emerald-500',
  },
  {
    id: 'COMPLETED',
    title: 'Selesai',
    targetStatus: 'SOLD',
    statuses: ['SOLD', 'LOST'],
    dotColor: 'bg-purple-500',
  },
];

export const PipelinePage: React.FC = () => {
  const navigate = useNavigate();
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // View Mode: 'kanban' or 'table'
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');

  // Filters & pagination state
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedSource, setSelectedSource] = useState<string>('ALL');
  const [selectedSalesRep, setSelectedSalesRep] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const PAGE_SIZE = 10;

  // Drag and drop state
  const [draggingLeadId, setDraggingLeadId] = useState<number | null>(null);

  // Dialog & Modal states
  const [isGuestModalOpen, setIsGuestModalOpen] = useState<boolean>(false);
  const [lostModalState, setLostModalState] = useState<{
    isOpen: boolean;
    leadId: number | null;
  }>({ isOpen: false, leadId: null });

  // Sales enablement transaction modals
  const [bookingModalState, setBookingModalState] = useState<{
    isOpen: boolean;
    lead: Lead | null;
  }>({ isOpen: false, lead: null });

  const [quotationModalState, setQuotationModalState] = useState<{
    isOpen: boolean;
    lead: Lead | null;
  }>({ isOpen: false, lead: null });

  const [testDriveModalState, setTestDriveModalState] = useState<{
    isOpen: boolean;
    lead: Lead | null;
  }>({ isOpen: false, lead: null });

  // Unmasked phones cache
  const [unmaskedPhones, setUnmaskedPhones] = useState<Record<number, string>>({});

  const canViewAll = role === 'ADMIN' || role === 'SALES_MANAGER' || role === 'MANAGEMENT';

  // Fetch Sales Reps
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

  // Fetch Leads
  const { data: leadsData, isLoading, isError, refetch } = useQuery({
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

  // Filtered & Paginated Leads
  const filteredLeads = useMemo(() => {
    return allLeads;
  }, [allLeads]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLeads = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLeads.slice(start, start + PAGE_SIZE);
  }, [filteredLeads, safePage]);

  const isFiltered =
    searchTerm.trim() !== '' || selectedSource !== 'ALL' || selectedSalesRep !== 'ALL';

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedSource('ALL');
    setSelectedSalesRep('ALL');
    setCurrentPage(1);
  };

  // KPI Calculations
  const kpiMetrics = useMemo(() => {
    const activeLeads = allLeads.filter((l) => l.status !== 'SOLD' && l.status !== 'LOST');
    const today = new Date().toISOString().slice(0, 10);
    const walkInsToday = allLeads.filter(
      (l) => l.source === 'WALK_IN' && l.createdAt && l.createdAt.startsWith(today)
    );
    const readyToClose = allLeads.filter(
      (l) => l.status === 'NEGOTIATION' || l.status === 'BOOKING'
    );
    const totalPipelineValue = activeLeads.reduce((acc, lead) => {
      const val = lead.interestedVehicle?.price || lead.budgetRange || 0;
      return acc + Number(val);
    }, 0);

    const formattedValue =
      totalPipelineValue >= 1_000_000_000
        ? `Rp ${(totalPipelineValue / 1_000_000_000).toFixed(1)} M`
        : `Rp ${(totalPipelineValue / 1_000_000).toFixed(0)} Jt`;

    return {
      activeCount: activeLeads.length,
      walkInsTodayCount: walkInsToday.length,
      pipelineValue: formattedValue,
      readyToCloseCount: readyToClose.length,
    };
  }, [allLeads]);

  // Mutation stage update with optimistic update & rollback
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
    onMutate: async ({ leadId, newStatus }) => {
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      queryClient.invalidateQueries({ queryKey: ['crm-summary'] });
      toast.success('Tahapan prospek berhasil diperbarui.');
    },
    onError: (err: any, _variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(
          ['crm-leads', selectedSalesRep, selectedSource, searchTerm],
          context.previousData
        );
      }
      toast.error(
        err.response?.data?.message || 'Gagal memperbarui status prospek. Perubahan dibatalkan.'
      );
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

  const handleTogglePhone = async (e: React.MouseEvent, leadId: number) => {
    e.stopPropagation();
    // Jika nomor kontak sedang dibuka, tutup kembali (toggle)
    if (unmaskedPhones[leadId]) {
      setUnmaskedPhones((prev) => {
        const next = { ...prev };
        delete next[leadId];
        return next;
      });
      return;
    }

    // Jika nomor kontak tertutup, buka dari API
    try {
      const res = await crmApi.revealContact(leadId);
      const unmasked = res.data?.unmaskedPhone || res.data?.phone;
      if (unmasked) {
        setUnmaskedPhones((prev) => ({ ...prev, [leadId]: unmasked }));
        toast.success('Nomor kontak konsumen berhasil dibuka.');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal membuka sensor kontak.');
    }
  };

  const handleTableWhatsAppClick = async (e: React.MouseEvent, lead: Lead) => {
    e.stopPropagation();
    let phoneToUse = unmaskedPhones[lead.id] || lead.customer?.phone || '';

    const isMasked =
      !unmaskedPhones[lead.id] &&
      Boolean(
        lead.is_masked ??
          (lead as any).isMasked ??
          lead.customer?.isMasked ??
          phoneToUse.includes('****')
      );

    if (isMasked) {
      try {
        const res = await crmApi.revealContact(lead.id);
        const unmasked = res.data?.unmaskedPhone || res.data?.phone;
        if (unmasked) {
          phoneToUse = unmasked;
          setUnmaskedPhones((prev) => ({ ...prev, [lead.id]: unmasked }));
          toast.success('Nomor kontak konsumen berhasil dibuka.');
        } else {
          toast.error('Gagal membuka kontak.');
          return;
        }
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'Anda tidak memiliki wewenang untuk membuka kontak prospek ini.');
        return;
      }
    }

    if (!phoneToUse || phoneToUse.includes('****')) {
      toast.error('Nomor telepon tidak valid.');
      return;
    }

    const guestName = lead.customer?.fullName || 'Bapak/Ibu';
    const salesName = lead.assignedSales?.fullName || 'Sales AutoDealer';
    const vehicleTitle = lead.interestedVehicle
      ? `${lead.interestedVehicle.variant?.model?.brand?.name || ''} ${lead.interestedVehicle.variant?.model?.name || ''} ${lead.interestedVehicle.manufactureYear || ''}`.trim()
      : undefined;

    const waUrl = generateShowroomGuestWaLink(phoneToUse, guestName, salesName, vehicleTitle);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const getStatusBadge = (status: LeadStatus) => {
    switch (status) {
      case 'LEAD':
        return <Badge variant="secondary">Prospek Baru</Badge>;
      case 'INQUIRY':
        return <Badge variant="secondary">Pertanyaan</Badge>;
      case 'CONTACTED':
        return <Badge variant="info">Dihubungi</Badge>;
      case 'INTERESTED':
        return <Badge variant="info">Tertarik</Badge>;
      case 'NEGOTIATION':
        return <Badge variant="warning">Negosiasi</Badge>;
      case 'BOOKING':
        return <Badge variant="success">Booking</Badge>;
      case 'SOLD':
        return <Badge variant="success">Terjual</Badge>;
      case 'LOST':
        return <Badge variant="destructive">Batal</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Tamu &amp; Prospek
          </h1>
          <p className="text-sm text-muted-foreground">
            Manajemen pipeline prospek terpusat, registrasi tamu kilat &lt; 15 detik, dan jembatan transaksi instan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Toggle */}
          <div className="flex items-center border border-border rounded-lg p-1 bg-stone-100/70 gap-1">
            <Button
              type="button"
              variant={viewMode === 'kanban' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('kanban')}
            >
              <LayoutGrid className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
              <span>Kanban</span>
            </Button>
            <Button
              type="button"
              variant={viewMode === 'table' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('table')}
            >
              <List className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
              <span>Tabel</span>
            </Button>
          </div>

          {/* CTA Catat Tamu Showroom */}
          <Button
            type="button"
            variant="default"
            onClick={() => setIsGuestModalOpen(true)}
            title="Catat Tamu Showroom"
          >
            <UserPlus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            <span>Catat Tamu Showroom</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Prospek Aktif
            </CardTitle>
            <Users className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {kpiMetrics.activeCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Tiket pipeline sedang berjalan
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Tamu Hari Ini
            </CardTitle>
            <UserPlus className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {kpiMetrics.walkInsTodayCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Kunjungan walk-in tanggal berjalan
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Nilai Pipeline
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {kpiMetrics.pipelineValue}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Total estimasi nilai unit prospek aktif
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Siap Closing
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-600">
              {kpiMetrics.readyToCloseCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Tahap Negosiasi &amp; Booking Fee
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Bar Toolbar & Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 rounded-xl border border-border">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
          <Input
            placeholder="Cari prospek atau nomor WhatsApp..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-9 pr-8"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setCurrentPage(1);
              }}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Filter Sumber */}
          <Select
            value={selectedSource}
            onValueChange={(val) => {
              setSelectedSource(val);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-44">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.75} />
                <SelectValue placeholder="Semua Sumber" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Sumber</SelectItem>
              <SelectItem value="WALK_IN">Tamu Walk-in</SelectItem>
              <SelectItem value="WEBSITE_CATALOG">Pesan Online Web</SelectItem>
              <SelectItem value="WHATSAPP_INQUIRY">WhatsApp</SelectItem>
              <SelectItem value="AI_ASSISTANT">Asisten AI</SelectItem>
              <SelectItem value="PHONE_INQUIRY">Telepon</SelectItem>
              <SelectItem value="REFERRAL">Referral</SelectItem>
            </SelectContent>
          </Select>

          {/* Filter Petugas Sales */}
          {canViewAll && (
            <Select
              value={selectedSalesRep}
              onValueChange={(val) => {
                setSelectedSalesRep(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-44">
                <div className="flex items-center gap-1.5 truncate">
                  <Users className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.75} />
                  <SelectValue placeholder="Semua Sales" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Sales</SelectItem>
                {salesReps.map((sr) => (
                  <SelectItem key={sr.id} value={String(sr.id)}>
                    {sr.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {isFiltered && (
            <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
              Reset Filter
            </Button>
          )}
        </div>
      </div>

      {/* VIEW CONTENT */}
      {isLoading ? (
        <Card>
          <CardContent className="py-8 space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
              <span>Memuat data prospek...</span>
            </div>
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
              ))}
            </div>
          </CardContent>
        </Card>
      ) : isError ? (
        <Card>
          <CardContent className="py-10 flex flex-col items-center justify-center text-center space-y-3">
            <AlertTriangle className="h-6 w-6 text-rose-600" strokeWidth={1.75} />
            <p className="text-xs text-rose-600">Gagal memuat data pipeline prospek.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
              Coba Lagi
            </Button>
          </CardContent>
        </Card>
      ) : viewMode === 'kanban' ? (
        /* KANBAN BOARD VIEW */
        <div className="flex gap-4 overflow-x-auto pb-4 pt-1">
          {VISUAL_STAGES.map((stageConfig) => {
            const stageLeads = filteredLeads.filter((l) =>
              stageConfig.statuses.includes(l.status)
            );
            return (
              <KanbanColumn
                key={stageConfig.id}
                stageConfig={stageConfig}
                leads={stageLeads}
                allLeads={allLeads}
                onSelectLead={(lead) => navigate(`/dashboard/crm/pipeline/${lead.id}`)}
                onMoveStage={handleMoveStage}
                onOpenTestDrive={(lead) => setTestDriveModalState({ isOpen: true, lead })}
                onOpenQuotation={(lead) => setQuotationModalState({ isOpen: true, lead })}
                onOpenBooking={(lead) => setBookingModalState({ isOpen: true, lead })}
                onOpenSalesOrder={() => navigate('/dashboard/sales/orders')}
                draggingLeadId={draggingLeadId}
                setDraggingLeadId={setDraggingLeadId}
              />
            );
          })}
        </div>
      ) : (
        /* DATA TABLE VIEW */
        <Card>
          <CardContent className="p-0">
            {filteredLeads.length === 0 ? (
              <div className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-3">
                <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
                  <Inbox className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">Tidak ada prospek ditemukan</p>
                  <p className="text-xs text-muted-foreground">
                    Belum ada prospek yang sesuai dengan filter saat ini.
                  </p>
                </div>
                {isFiltered && (
                  <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
                    Reset Filter
                  </Button>
                )}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="h-12">
                    <TableHead>Kode Lead</TableHead>
                    <TableHead>Tanggal Masuk</TableHead>
                    <TableHead>Nama Tamu</TableHead>
                    <TableHead>Kontak</TableHead>
                    <TableHead>Mobil Diminati</TableHead>
                    <TableHead>Sumber</TableHead>
                    <TableHead>Tahapan</TableHead>
                    <TableHead>Sales Penangan</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedLeads.map((lead) => {
                    const isUnmasked = Boolean(unmaskedPhones[lead.id]);
                    const rawPhone = lead.customer?.phone || '-';
                    const maskedPhone =
                      rawPhone === '-'
                        ? '-'
                        : rawPhone.includes('****')
                        ? rawPhone
                        : rawPhone.length >= 8
                        ? rawPhone.slice(0, 4) + '****' + rawPhone.slice(-4)
                        : rawPhone.length >= 5
                        ? rawPhone.slice(0, 2) + '****' + rawPhone.slice(-2)
                        : '****';
                    const phoneVal = isUnmasked ? unmaskedPhones[lead.id] : maskedPhone;

                    const vehicle = lead.interestedVehicle;
                    const vehicleTitle = vehicle
                      ? `${vehicle.variant?.model?.brand?.name || ''} ${vehicle.variant?.model?.name || ''} ${vehicle.manufactureYear || ''}`.trim()
                      : '-';

                    return (
                      <TableRow
                        key={lead.id}
                        onClick={() => navigate(`/dashboard/crm/pipeline/${lead.id}`)}
                        className="h-12 cursor-pointer"
                      >
                        <TableCell className="font-mono text-xs tabular-nums whitespace-nowrap">
                          {lead.leadCode || `#LD-${lead.id}`}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                          {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString('id-ID') : '-'}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {lead.customer?.fullName || 'Tamu Showroom'}
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-1.5">
                            <span>{phoneVal}</span>
                            {rawPhone !== '-' && (
                              <button
                                type="button"
                                onClick={(e) => handleTogglePhone(e, lead.id)}
                                className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium"
                                title={isUnmasked ? 'Tutup Sensor Privasi Kontak' : 'Buka Sensor Privasi Kontak'}
                              >
                                {isUnmasked ? (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} /> Tutup
                                  </>
                                ) : (
                                  <>
                                    <Eye className="h-3.5 w-3.5" strokeWidth={1.75} /> Buka
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[200px]">
                          {vehicleTitle !== '-' ? (
                            <span className="font-medium text-foreground block truncate" title={vehicleTitle}>
                              {vehicleTitle}
                            </span>
                          ) : lead.budgetRange ? (
                            <span className="text-xs text-muted-foreground tabular-nums">
                              Budget: Rp {(Number(lead.budgetRange) / 1_000_000).toFixed(0)} Jt
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={lead.source === 'WALK_IN' ? 'outline' : 'info'}>
                            {lead.source === 'WALK_IN' ? 'Tamu Walk-in' : 'Online Web'}
                          </Badge>
                        </TableCell>
                        <TableCell>{getStatusBadge(lead.status)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {lead.assignedSales?.fullName || <span className="italic">Belum ada</span>}
                        </TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={(e) => handleTableWhatsAppClick(e, lead)}
                              className="text-emerald-700 hover:text-emerald-800 border-emerald-200 bg-emerald-50/50"
                              title="WhatsApp Tamu"
                            >
                              <MessageCircle className="h-4 w-4 text-emerald-600 mr-1.5" strokeWidth={1.75} />
                              <span>WA</span>
                            </Button>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" aria-label="Menu aksi">
                                  <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                                  Aksi Penjualan
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => setTestDriveModalState({ isOpen: true, lead })}
                                  className="flex items-center justify-between gap-4 cursor-pointer"
                                >
                                  <span>Jadwal Test Drive</span>
                                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setQuotationModalState({ isOpen: true, lead })}
                                  className="flex items-center justify-between gap-4 cursor-pointer"
                                >
                                  <span>Buat Penawaran</span>
                                  <FileText className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setBookingModalState({ isOpen: true, lead })}
                                  className="flex items-center justify-between gap-4 cursor-pointer"
                                >
                                  <span className="font-medium text-emerald-700">Buat Booking Fee</span>
                                  <BookmarkCheck className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => navigate('/dashboard/sales/orders')}
                                  className="flex items-center justify-between gap-4 cursor-pointer"
                                >
                                  <span>Terbitkan SPK</span>
                                  <ClipboardList className="h-3.5 w-3.5 text-blue-600" strokeWidth={1.75} />
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => handleMoveStage(lead.id, 'LOST')}
                                  className="flex items-center justify-between gap-4 text-destructive cursor-pointer"
                                >
                                  <span>Tandai Batal</span>
                                  <Ban className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
          {filteredLeads.length > 0 && (
            <CardFooter className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-border pt-4">
              <span className="text-xs text-muted-foreground tabular-nums">
                Menampilkan {paginatedLeads.length} dari {filteredLeads.length} prospek (Halaman {safePage}/{totalPages})
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <PaginationJump
                  currentPage={safePage}
                  totalPages={totalPages}
                  onJump={setCurrentPage}
                />
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationFirst
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage(1)}
                      />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationPrevious
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      />
                    </PaginationItem>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <PaginationItem key={page}>
                        <PaginationLink
                          isActive={safePage === page}
                          onClick={() => setCurrentPage(page)}
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    ))}
                    <PaginationItem>
                      <PaginationNext
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationLast
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage(totalPages)}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            </CardFooter>
          )}
        </Card>
      )}

      {/* MODAL 1: Catat Tamu Showroom (Single Registration Form Invariant) */}
      <ShowroomGuestModal
        isOpen={isGuestModalOpen}
        onClose={() => setIsGuestModalOpen(false)}
      />

      {/* MODAL 2: Evaluasi Pembatalan Prospek (Closing Lost) */}
      <LostReasonModal
        isOpen={lostModalState.isOpen}
        onClose={() => setLostModalState({ isOpen: false, leadId: null })}
        onConfirm={handleConfirmLost}
        isPending={moveStageMutation.isPending}
      />

      {/* MODAL 3: Transaksi Booking Fee (100% Pre-filled) */}
      <CreateBookingModal
        open={bookingModalState.isOpen}
        onOpenChange={(open) => setBookingModalState({ isOpen: open, lead: open ? bookingModalState.lead : null })}
        preselectedLead={bookingModalState.lead}
      />

      {/* MODAL 4: Penawaran Resmi (Quotation) */}
      {quotationModalState.lead && (
        <CreateQuotationModal
          open={quotationModalState.isOpen}
          onOpenChange={(open) => setQuotationModalState({ isOpen: open, lead: open ? quotationModalState.lead : null })}
          leadId={quotationModalState.lead.id}
          customerName={quotationModalState.lead.customer?.fullName}
        />
      )}

      {/* MODAL 5: Reservasi Test Drive */}
      {testDriveModalState.lead && (
        <CreateTestDriveModal
          open={testDriveModalState.isOpen}
          onOpenChange={(open) => setTestDriveModalState({ isOpen: open, lead: open ? testDriveModalState.lead : null })}
          initialVehicleId={testDriveModalState.lead.interestedVehicleId || testDriveModalState.lead.interestedVehicle?.id}
          initialCustomerId={testDriveModalState.lead.customerId || testDriveModalState.lead.customer?.id}
          initialBookingSource="OFFLINE_WALKIN"
        />
      )}
    </div>
  );
};
