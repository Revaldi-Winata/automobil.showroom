import React, { useState, useMemo } from 'react';
import { format } from 'date-fns';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  workshopApi,
  sparePartsApi,
  mechanicApi,
  crmApi,
  vehicleApi,
} from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import {
  WorkOrderItem,
  WorkOrderServiceType,
  ServiceReservationItem,
  MechanicItem,
  SparePartItem,
} from '../../../types/workshop';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { DatePicker } from '../../../components/ui/date-picker';
import { Card, CardContent } from '../../../components/ui/card';
import { Label } from '../../../components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import { Textarea } from '../../../components/ui/textarea';
import {
  ClipboardCheck,
  Search,
  Play,
  CheckCircle2,
  Wrench,
  Clock,
  Send,
  Ticket,
  CalendarClock,
  Plus,
  XCircle,
  Printer,
  UserCheck,
  RefreshCw,
  MoreVertical,
  Check,
  FileText,
  ShieldCheck,
} from 'lucide-react';

type TabKey = 'RESERVATIONS' | 'QUEUE' | 'PIT_ESTIMATION' | 'IN_PROGRESS' | 'COMPLETED';

export const WorkshopOrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<TabKey>('PIT_ESTIMATION');
  const [search, setSearch] = useState('');
  const [reservationDateFilter, setReservationDateFilter] = useState<string>('');

  // Modals
  const [isIntakeOpen, setIsIntakeOpen] = useState(false);
  const [isReassignOpen, setIsReassignOpen] = useState(false);
  const [isAddPartOpen, setIsAddPartOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);

  const [selectedWO, setSelectedWO] = useState<WorkOrderItem | null>(null);

  // Intake form states
  const [serviceType, setServiceType] = useState<WorkOrderServiceType>('GENERAL_SERVICE_EXTERNAL');
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInVehicle, setWalkInVehicle] = useState('');
  const [walkInPlate, setWalkInPlate] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [intakeMileage, setIntakeMileage] = useState<number>(15000);
  const [intakeComplaint, setIntakeComplaint] = useState('');
  const [intakeMechanicIds, setIntakeMechanicIds] = useState<number[]>([]);
  const [isAftersalesWarranty, setIsAftersalesWarranty] = useState(false);

  // Reassign Multi-Mechanic
  const [targetMechanicIds, setTargetMechanicIds] = useState<number[]>([]);

  // Add Part Susulan
  const [addPartId, setAddPartId] = useState<string>('');
  const [addPartQty, setAddPartQty] = useState<number>(1);

  // Complete Service
  const [actionsTaken, setActionsTaken] = useState(
    'Pengerjaan servis berkala selesai diuji coba dan siap diserahterimakan.'
  );

  // Queries
  const { data: ordersRes, isLoading: isOrdersLoading } = useQuery({
    queryKey: ['workshop-active-orders', search],
    queryFn: () => workshopApi.getWorkOrders({ search: search || undefined }),
  });

  const { data: reservationsRes, isLoading: isReservationsLoading } = useQuery({
    queryKey: ['workshop-reservations', search],
    queryFn: () => workshopApi.getReservations({ status: 'PENDING', search: search || undefined }),
  });

  const { data: mechanicsRes } = useQuery({
    queryKey: ['workshop-mechanics-list'],
    queryFn: () => mechanicApi.getMechanics(),
  });

  const { data: partsRes } = useQuery({
    queryKey: ['workshop-spare-parts-catalog'],
    queryFn: () => sparePartsApi.getSpareParts(),
    enabled: isAddPartOpen,
  });

  const { data: customersRes } = useQuery({
    queryKey: ['workshop-customers-select'],
    queryFn: () => crmApi.getCustomers({ limit: 100 }),
    enabled: isIntakeOpen && serviceType === 'AFTERSALES_SHOWROOM',
  });

  const { data: vehiclesRes } = useQuery({
    queryKey: ['workshop-vehicles-select'],
    queryFn: () => vehicleApi.getVehicles({ limit: 100 }),
    enabled: isIntakeOpen && serviceType !== 'GENERAL_SERVICE_EXTERNAL',
  });

  const allOrders: WorkOrderItem[] = Array.isArray(ordersRes?.data) ? ordersRes.data : [];
  const rawReservations: ServiceReservationItem[] = Array.isArray(reservationsRes?.data)
    ? reservationsRes.data
    : [];
  const reservations = useMemo(() => {
    if (!reservationDateFilter) return rawReservations;
    return rawReservations.filter((r) => {
      try {
        return format(new Date(r.preferred_date), 'yyyy-MM-dd') === reservationDateFilter;
      } catch {
        return false;
      }
    });
  }, [rawReservations, reservationDateFilter]);
  const mechanics: MechanicItem[] = Array.isArray(mechanicsRes?.data) ? mechanicsRes.data : [];
  const spareParts: SparePartItem[] = Array.isArray(partsRes?.data) ? partsRes.data : [];

  const rawCust = customersRes?.data;
  const customersList: any[] = Array.isArray(rawCust?.items)
    ? rawCust.items
    : Array.isArray(rawCust)
      ? rawCust
      : [];
  const rawVeh = vehiclesRes?.data;
  const vehiclesList: any[] = Array.isArray(rawVeh?.items)
    ? rawVeh.items
    : Array.isArray(rawVeh)
      ? rawVeh
      : [];

  const activeMechanics = useMemo(() => {
    const rank = (s: string) => (s === 'AVAILABLE' ? 0 : s === 'ON_DUTY' ? 1 : 2);
    return [...mechanics]
      .filter((m) => m.status !== 'INACTIVE' && m.status !== 'OFF')
      .sort((a, b) => rank(a.status) - rank(b.status));
  }, [mechanics]);

  // Tab buckets
  const queueOrders = useMemo(
    () =>
      allOrders.filter((wo) =>
        ['TICKET_REGISTERED', 'REQUESTED'].includes(wo.status)
      ),
    [allOrders]
  );

  const pitEstimationOrders = useMemo(
    () =>
      allOrders.filter((wo) =>
        [
          'INSPECTION_DIAGNOSING',
          'ESTIMATION_APPROVED',
          'WAITING_PAYMENT_APPROVAL',
          'PAID_READY_TO_EXECUTE',
        ].includes(wo.status)
      ),
    [allOrders]
  );

  const inProgressOrders = useMemo(
    () => allOrders.filter((wo) => wo.status === 'IN_PROGRESS'),
    [allOrders]
  );

  const completedOrders = useMemo(
    () =>
      allOrders.filter((wo) =>
        ['COMPLETED', 'CLOSED', 'CANCELLED'].includes(wo.status)
      ),
    [allOrders]
  );

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
    queryClient.invalidateQueries({ queryKey: ['workshop-reservations'] });
    queryClient.invalidateQueries({ queryKey: ['workshop-mechanics-list'] });
    queryClient.invalidateQueries({ queryKey: ['workshop-service-logs'] });
    queryClient.invalidateQueries({ queryKey: ['workshop-summary-analytics'] });
    queryClient.invalidateQueries({ queryKey: ['workshop-analytics-deep'] });
    queryClient.invalidateQueries({ queryKey: ['mechanics-list'] });
    queryClient.invalidateQueries({ queryKey: ['payments-list'] });
    queryClient.invalidateQueries({ queryKey: ['spare-parts-inventory-list'] });
  };

  // Mutations
  const intakeMutation = useMutation({
    mutationFn: (payload: any) => workshopApi.createIntakeTicket(payload),
    onSuccess: (res: any) => {
      invalidateAll();
      setIsIntakeOpen(false);
      resetIntakeForm();
      const order = res?.data;
      toast.success(
        res?.message || `Antrean ${order?.queue_number || ''} berhasil dibuat.`,
        'Tiket Antrean Dibuat'
      );
      setActiveTab(order?.status === 'INSPECTION_DIAGNOSING' ? 'PIT_ESTIMATION' : 'QUEUE');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menerbitkan antrean.', 'Gagal');
    },
  });

  const checkInReservationMutation = useMutation({
    mutationFn: (id: number) => workshopApi.checkInReservation(id),
    onSuccess: (res: any) => {
      invalidateAll();
      toast.success(res?.message || 'Reservasi berhasil check-in.', 'Check-In Berhasil');
      setActiveTab('QUEUE');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal check-in reservasi.', 'Gagal');
    },
  });

  const cancelReservationMutation = useMutation({
    mutationFn: (id: number) => workshopApi.cancelReservationByStaff(id),
    onSuccess: () => {
      invalidateAll();
      toast.success('Reservasi dibatalkan.', 'Dibatalkan');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal membatalkan reservasi.', 'Gagal');
    },
  });

  const reassignMutation = useMutation({
    mutationFn: ({ id, mechanicIds }: { id: number; mechanicIds: number[] }) =>
      workshopApi.assignMechanic(id, { mechanicIds }),
    onSuccess: (res: any) => {
      invalidateAll();
      setIsReassignOpen(false);
      setSelectedWO(null);
      toast.success(res?.message || 'Mekanik berhasil ditugaskan.', 'Mekanik Diperbarui');
      if (activeTab === 'QUEUE') {
        setActiveTab('PIT_ESTIMATION');
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menugaskan mekanik.', 'Gagal');
    },
  });

  const startWorkMutation = useMutation({
    mutationFn: (id: number) => workshopApi.startWorkOrder(id),
    onSuccess: () => {
      invalidateAll();
      toast.success('Pengerjaan servis dimulai.', 'Sedang Dikerjakan');
      setActiveTab('IN_PROGRESS');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memulai pengerjaan.', 'Gagal');
    },
  });

  const addPartMutation = useMutation({
    mutationFn: ({ id, sparePartId, quantity }: { id: number; sparePartId: number; quantity: number }) =>
      workshopApi.addPartToWorkOrder(id, { sparePartId, quantity }),
    onSuccess: () => {
      invalidateAll();
      setIsAddPartOpen(false);
      setAddPartId('');
      setAddPartQty(1);
      toast.success('Sparepart ditambahkan & stok diperbarui.', 'Part Ditambahkan');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menambahkan sparepart.', 'Gagal');
    },
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) =>
      workshopApi.completeWorkOrder(id, payload),
    onSuccess: (res: any) => {
      invalidateAll();
      setIsCompleteOpen(false);
      setSelectedWO(null);
      toast.success(
        res?.message || 'Servis selesai! Tagihan diteruskan ke Kasir Bengkel.',
        'Servis Selesai'
      );
      setActiveTab('COMPLETED');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyelesaikan SPK.', 'Gagal');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => workshopApi.cancelWorkOrder(id),
    onSuccess: () => {
      invalidateAll();
      setIsCancelOpen(false);
      setSelectedWO(null);
      toast.success('SPK dibatalkan dan stok/mekanik telah dipulihkan.', 'SPK Dibatalkan');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal membatalkan SPK.', 'Gagal');
    },
  });

  const resetIntakeForm = () => {
    setServiceType('GENERAL_SERVICE_EXTERNAL');
    setWalkInName('');
    setWalkInPhone('');
    setWalkInVehicle('');
    setWalkInPlate('');
    setSelectedCustomerId('');
    setSelectedVehicleId('');
    setIntakeMileage(15000);
    setIntakeComplaint('');
    setIntakeMechanicIds([]);
    setIsAftersalesWarranty(false);
  };

  const toggleMechanicSelection = (
    mechId: number,
    setter: React.Dispatch<React.SetStateAction<number[]>>
  ) => {
    setter((prev) => (prev.includes(mechId) ? prev.filter((id) => id !== mechId) : [...prev, mechId]));
  };

  const openReassignModal = (wo: WorkOrderItem) => {
    setSelectedWO(wo);
    const currentIds =
      Array.isArray(wo.mechanics) && wo.mechanics.length > 0
        ? wo.mechanics.map((m) => m.id)
        : wo.mechanic_id
          ? [wo.mechanic_id]
          : [];
    setTargetMechanicIds(currentIds);
    setIsReassignOpen(true);
  };

  const handleIntakeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intakeComplaint.trim()) {
      toast.error('Isi keluhan atau kebutuhan servis kendaraan.', 'Form Belum Lengkap');
      return;
    }

    const payload: any = {
      serviceType,
      currentMileage: Number(intakeMileage) || 0,
      customerComplaint: intakeComplaint.trim(),
      isAftersalesWarranty: serviceType === 'AFTERSALES_SHOWROOM' ? isAftersalesWarranty : false,
    };

    if (intakeMechanicIds.length > 0) {
      payload.mechanicIds = intakeMechanicIds;
    }

    if (serviceType === 'GENERAL_SERVICE_EXTERNAL') {
      if (!walkInName.trim() || !walkInVehicle.trim() || !walkInPlate.trim()) {
        toast.error('Lengkapi Nama Pelanggan, Nama Mobil, dan Nomor Polisi.', 'Form Belum Lengkap');
        return;
      }
      payload.customerName = walkInName.trim();
      payload.customerPhone = walkInPhone.trim() || undefined;
      payload.externalVehicleName = walkInVehicle.trim();
      payload.externalLicensePlate = walkInPlate.toUpperCase().trim();
    } else if (serviceType === 'AFTERSALES_SHOWROOM') {
      if (!selectedCustomerId) {
        toast.error('Pilih pelanggan showroom terlebih dahulu.', 'Form Belum Lengkap');
        return;
      }
      payload.customerId = Number(selectedCustomerId);
      if (selectedVehicleId) payload.vehicleId = Number(selectedVehicleId);
    } else {
      if (!selectedVehicleId) {
        toast.error('Pilih unit stok showroom yang akan direkondisi.', 'Form Belum Lengkap');
        return;
      }
      payload.vehicleId = Number(selectedVehicleId);
    }

    intakeMutation.mutate(payload);
  };

  const formatCurrency = (val: number | string) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  const getMechanicsDisplay = (wo: WorkOrderItem) => {
    if (Array.isArray(wo.mechanics) && wo.mechanics.length > 0) {
      return wo.mechanics.map((m) => m.name).join(', ');
    }
    return wo.mechanic?.name || null;
  };

  const getStatusBadge = (wo: WorkOrderItem) => {
    switch (wo.status) {
      case 'TICKET_REGISTERED':
      case 'REQUESTED':
        return (
          <Badge variant="outline" className="border-neutral-300 text-neutral-700 bg-neutral-100 text-[11px] font-semibold">
            <Clock className="w-3 h-3 mr-1" />
            Antrean
          </Badge>
        );
      case 'INSPECTION_DIAGNOSING':
        return (
          <Badge variant="outline" className="border-indigo-500 text-indigo-700 bg-indigo-50 text-[11px] font-semibold">
            <Wrench className="w-3 h-3 mr-1" />
            Dicek Mekanik
          </Badge>
        );
      case 'ESTIMATION_APPROVED':
      case 'WAITING_PAYMENT_APPROVAL':
      case 'PAID_READY_TO_EXECUTE':
        return (
          <Badge variant="outline" className="border-amber-500 text-amber-800 bg-amber-50 text-[11px] font-semibold">
            Estimasi / Nego
          </Badge>
        );
      case 'IN_PROGRESS':
        return (
          <Badge variant="outline" className="border-blue-500 text-blue-700 bg-blue-50 text-[11px] font-semibold">
            <Play className="w-3 h-3 mr-1 fill-blue-700" />
            Dikerjakan
          </Badge>
        );
      case 'COMPLETED':
      case 'CLOSED': {
        const payStatus = wo.payment_status || 'PENDING_VERIFICATION';
        if (payStatus === 'PAID' || wo.status === 'CLOSED') {
          return (
            <Badge variant="outline" className="border-emerald-200 text-emerald-700 bg-emerald-50 text-[11px] font-bold select-text gap-1">
              <CheckCircle2 className="w-3 h-3 mr-0.5" />
              LUNAS • SIAP SERAH KUNCI
            </Badge>
          );
        }
        if (payStatus === 'WAIVED_INTERNAL') {
          return (
            <Badge variant="outline" className="border-blue-200 text-blue-700 bg-blue-50 text-[11px] font-bold select-text">
              Internal HPP
            </Badge>
          );
        }
        if (payStatus === 'WAIVED_WARRANTY') {
          return (
            <Badge variant="outline" className="border-emerald-200 text-emerald-700 bg-emerald-50 text-[11px] font-bold select-text">
              Garansi 100%
            </Badge>
          );
        }
        return (
          <Badge variant="outline" className="border-amber-200 text-amber-700 bg-amber-50 text-[11px] font-bold select-text gap-1">
            <Clock className="w-3 h-3 mr-0.5" />
            MENUNGGU KASIR BENGKEL
          </Badge>
        );
      }
      case 'CANCELLED':
        return (
          <Badge variant="outline" className="border-rose-300 text-rose-700 bg-rose-50 text-[11px] font-semibold">
            Dibatalkan
          </Badge>
        );
      default:
        return <Badge variant="outline" className="text-[11px]">{wo.status}</Badge>;
    }
  };

  const currentOrders = useMemo(() => {
    if (activeTab === 'QUEUE') return queueOrders;
    if (activeTab === 'PIT_ESTIMATION') return pitEstimationOrders;
    if (activeTab === 'IN_PROGRESS') return inProgressOrders;
    if (activeTab === 'COMPLETED') return completedOrders;
    return [];
  }, [activeTab, queueOrders, pitEstimationOrders, inProgressOrders, completedOrders]);

  return (
    <div className="workshop-modular-ui space-y-5 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="ws-title font-bold tracking-tight text-foreground">
            Operasional & SPK Servis
          </h1>
          <p className="ws-subtitle text-muted-foreground mt-0.5">
            Kelola antrean servis, pilih mekanik, buat estimasi, hingga teruskan tagihan ke Kasir Bengkel.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => setIsIntakeOpen(true)}
          className="rounded-[10px] text-xs font-semibold h-9 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
        >
          <Ticket className="h-4 w-4 mr-1.5" />
          + Ambil Antrean Servis
        </Button>
      </div>

      {/* Search & Stage Tabs */}
      <Card className="rounded-[14px] border-border/80 shadow-xs">
        <CardContent className="p-3 space-y-3">
          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari No. Antrean, No. Polisi, Kode Reservasi, atau Nama Pelanggan..."
                className="pl-9 h-9 rounded-[8px] text-xs"
              />
            </div>
            {activeTab === 'RESERVATIONS' && (
              <div className="flex items-center gap-1.5 w-full sm:w-56">
                <DatePicker
                  value={reservationDateFilter}
                  onChange={(d) => setReservationDateFilter(format(d, 'yyyy-MM-dd'))}
                  placeholder="Filter jadwal..."
                  className="h-9"
                />
                {reservationDateFilter && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setReservationDateFilter('')}
                    className="h-9 px-2 text-xs shrink-0"
                  >
                    Reset
                  </Button>
                )}
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={invalidateAll}
              className="h-9 rounded-[8px] text-xs shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Segarkan
            </Button>
          </div>

          <div className="overflow-x-auto">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabKey)}>
              <TabsList className="h-9 p-1 bg-muted/60 rounded-[10px] w-full sm:w-auto justify-start">
                <TabsTrigger value="RESERVATIONS" className="text-xs rounded-[7px] gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5" />
                  Reservasi ({reservations.length})
                </TabsTrigger>
                <TabsTrigger value="QUEUE" className="text-xs rounded-[7px] gap-1.5">
                  1. Antrean Tunggu ({queueOrders.length})
                </TabsTrigger>
                <TabsTrigger value="PIT_ESTIMATION" className="text-xs rounded-[7px] gap-1.5">
                  2. Cek Pit & Nego ({pitEstimationOrders.length})
                </TabsTrigger>
                <TabsTrigger value="IN_PROGRESS" className="text-xs rounded-[7px] gap-1.5">
                  3. Dikerjakan ({inProgressOrders.length})
                </TabsTrigger>
                <TabsTrigger value="COMPLETED" className="text-xs rounded-[7px] gap-1.5">
                  4. Selesai & Tagihan ({completedOrders.length})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardContent>
      </Card>

      {/* Content Table */}
      <Card className="border-border/80 rounded-[14px] overflow-hidden shadow-xs">
        {activeTab === 'RESERVATIONS' ? (
          isReservationsLoading ? (
            <div className="p-12 text-center text-xs text-muted-foreground">Memuat reservasi online...</div>
          ) : reservations.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <CalendarClock className="w-10 h-10 text-muted-foreground/40 mx-auto" />
              <div className="text-sm font-semibold text-foreground">Belum Ada Reservasi Menunggu</div>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Reservasi servis dari pelanggan berakun akan muncul di sini untuk check-in saat tiba.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-40">Kode & Jadwal</TableHead>
                  <TableHead>Kendaraan & Pelanggan</TableHead>
                  <TableHead className="w-32 text-center">Kategori</TableHead>
                  <TableHead className="text-right w-16">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reservations.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="font-mono font-bold text-xs text-primary">{r.reservation_code}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {new Date(r.preferred_date).toLocaleDateString('id-ID')} • {r.preferred_time}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-sm text-foreground flex items-center gap-2">
                        {r.vehicle_name}
                        <span className="font-mono px-1.5 py-0.5 rounded bg-neutral-200 text-neutral-800 text-[10px]">
                          {r.license_plate}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {r.customer_name} • {r.customer_phone}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      {r.is_aftersales_warranty ? (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px]">
                          Garansi
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[11px]">Umum</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-[8px]">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44 text-xs">
                          <DropdownMenuItem
                            disabled={checkInReservationMutation.isPending}
                            onClick={() => checkInReservationMutation.mutate(r.id)}
                            className="cursor-pointer text-xs text-emerald-700 font-medium"
                          >
                            <UserCheck className="w-3.5 h-3.5 mr-2" />
                            Check-In Antrean
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            disabled={cancelReservationMutation.isPending}
                            onClick={() => cancelReservationMutation.mutate(r.id)}
                            className="cursor-pointer text-xs text-rose-600 focus:text-rose-600"
                          >
                            <XCircle className="w-3.5 h-3.5 mr-2" />
                            Batalkan Reservasi
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        ) : isOrdersLoading ? (
          <div className="p-12 text-center text-xs text-muted-foreground">Memuat data operasional bengkel...</div>
        ) : currentOrders.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ClipboardCheck className="w-10 h-10 text-muted-foreground/40 mx-auto" />
            <div className="text-sm font-semibold text-foreground">Tidak Ada Kendaraan di Tahap Ini</div>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Gunakan tombol <strong>+ Ambil Antrean Servis</strong> jika ada kendaraan masuk.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-24">Antrean</TableHead>
                <TableHead>Kendaraan & Pelanggan</TableHead>
                <TableHead className="w-52">Mekanik</TableHead>
                <TableHead className="w-36 text-center">Status</TableHead>
                <TableHead className="w-32 text-right">Estimasi</TableHead>
                <TableHead className="text-right w-16">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentOrders.map((wo) => {
                const customerName = wo.customer?.fullName || wo.customer?.full_name || wo.customer_name || 'Pelanggan Umum';
                const vehicleName = wo.display_vehicle_name || wo.external_vehicle_name || 'Mobil Pelanggan';
                const licensePlate = wo.display_license_plate || wo.external_license_plate || '-';
                const mechanicNames = getMechanicsDisplay(wo);
                const queue = wo.queue_number || `A-${wo.id}`;

                return (
                  <TableRow
                    key={wo.id}
                    onClick={() => navigate(`/dashboard/workshop/orders/${wo.id}/process`)}
                    className="cursor-pointer hover:bg-muted/40 transition-colors"
                  >
                    <TableCell>
                      <span className="font-mono font-bold text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-[6px] inline-block">
                        {queue}
                      </span>
                    </TableCell>

                    <TableCell>
                      <div className="font-semibold text-foreground text-sm flex items-center gap-2">
                        <span className="truncate">{vehicleName}</span>
                        <span className="font-mono font-semibold px-1.5 py-0.5 rounded bg-neutral-200 text-neutral-800 text-[10px] shrink-0">
                          {licensePlate}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5 truncate">
                        {customerName}
                      </div>
                    </TableCell>

                    <TableCell>
                      {mechanicNames ? (
                        <div className="text-xs font-medium text-foreground line-clamp-1">
                          {mechanicNames}
                        </div>
                      ) : (
                        <span className="text-xs text-amber-600 font-medium">Belum dipilih</span>
                      )}
                    </TableCell>

                    <TableCell className="text-center">
                      {getStatusBadge(wo)}
                    </TableCell>

                    <TableCell className="text-right font-mono font-bold text-xs text-foreground">
                      {formatCurrency(wo.total_cost || 0)}
                    </TableCell>

                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 rounded-[8px] text-muted-foreground hover:text-foreground"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52 text-xs">
                          <DropdownMenuItem
                            onClick={() => navigate(`/dashboard/workshop/orders/${wo.id}/process`)}
                            className="cursor-pointer text-xs font-medium"
                          >
                            <FileText className="w-3.5 h-3.5 mr-2 text-primary" />
                            Buka Detail & Proses SPK
                          </DropdownMenuItem>

                          {activeTab === 'QUEUE' && (
                            <>
                              <DropdownMenuItem
                                onClick={() => openReassignModal(wo)}
                                className="cursor-pointer text-xs"
                              >
                                <Wrench className="w-3.5 h-3.5 mr-2 text-indigo-600" />
                                Pilih Mekanik & Masuk Pit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedWO(wo);
                                  setIsCancelOpen(true);
                                }}
                                className="cursor-pointer text-xs text-rose-600 focus:text-rose-600"
                              >
                                <XCircle className="w-3.5 h-3.5 mr-2" />
                                Batalkan SPK
                              </DropdownMenuItem>
                            </>
                          )}

                          {activeTab === 'PIT_ESTIMATION' && (
                            <>
                              <DropdownMenuItem
                                onClick={() => openReassignModal(wo)}
                                className="cursor-pointer text-xs"
                              >
                                <Wrench className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                                Pilih / Ganti Mekanik
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild className="cursor-pointer text-xs">
                                <Link to={`/dashboard/workshop/invoices/${wo.id}`} target="_blank">
                                  <Printer className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                                  Print Lembar Estimasi
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                disabled={startWorkMutation.isPending}
                                onClick={() => startWorkMutation.mutate(wo.id)}
                                className="cursor-pointer text-xs text-emerald-700 font-semibold"
                              >
                                <Play className="w-3.5 h-3.5 mr-2" />
                                Confirm & Mulai Pengerjaan
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedWO(wo);
                                  setIsCancelOpen(true);
                                }}
                                className="cursor-pointer text-xs text-rose-600 focus:text-rose-600"
                              >
                                <XCircle className="w-3.5 h-3.5 mr-2" />
                                Batalkan SPK
                              </DropdownMenuItem>
                            </>
                          )}

                          {activeTab === 'IN_PROGRESS' && (
                            <>
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedWO(wo);
                                  setAddPartId('');
                                  setAddPartQty(1);
                                  setIsAddPartOpen(true);
                                }}
                                className="cursor-pointer text-xs"
                              >
                                <Plus className="w-3.5 h-3.5 mr-2 text-primary" />
                                Tambah Part Susulan
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => openReassignModal(wo)}
                                className="cursor-pointer text-xs"
                              >
                                <Wrench className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                                Ganti / Tambah Mekanik
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedWO(wo);
                                  setIsCompleteOpen(true);
                                }}
                                className="cursor-pointer text-xs text-emerald-700 font-semibold"
                              >
                                <Send className="w-3.5 h-3.5 mr-2" />
                                Selesai Servis & Ke Kasir
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedWO(wo);
                                  setIsCancelOpen(true);
                                }}
                                className="cursor-pointer text-xs text-rose-600 focus:text-rose-600"
                              >
                                <XCircle className="w-3.5 h-3.5 mr-2" />
                                Batalkan SPK
                              </DropdownMenuItem>
                            </>
                          )}

                          {activeTab === 'COMPLETED' && (
                            <>
                              <DropdownMenuItem asChild className="cursor-pointer text-xs">
                                <Link to={`/dashboard/workshop/invoices/${wo.id}`} target="_blank">
                                  <Printer className="w-3.5 h-3.5 mr-2 text-primary" />
                                  Buka Faktur Invoice
                                </Link>
                              </DropdownMenuItem>
                              {wo.payment_status !== 'PAID' && wo.status !== 'CLOSED' && (
                                <DropdownMenuItem asChild className="cursor-pointer text-xs">
                                  <Link to="/dashboard/finance/workshop-cashier">
                                    <ShieldCheck className="w-3.5 h-3.5 mr-2 text-emerald-600" />
                                    Buka Kasir Bengkel
                                  </Link>
                                </DropdownMenuItem>
                              )}
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* MODAL 1: Ambil Antrean Servis Baru */}
      <Dialog open={isIntakeOpen} onOpenChange={setIsIntakeOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto rounded-[14px] p-5 font-sans">
          <DialogHeader className="pb-2 border-b border-border/70">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Ticket className="w-4 h-4 text-primary" />
              Ambil Nomor Antrean Servis
            </DialogTitle>
            <DialogDescription className="text-xs">
              Pelanggan datang langsung tidak memerlukan akun. Pilih mekanik langsung atau kosongkan untuk masuk Antrean Tunggu.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleIntakeSubmit} className="space-y-3 text-xs pt-1">
            <div>
              <Label className="text-xs font-semibold block mb-1">Jenis Layanan *</Label>
              <Select
                value={serviceType}
                onValueChange={(v) => setServiceType(v as WorkOrderServiceType)}
              >
                <SelectTrigger className="h-9 text-xs rounded-[8px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GENERAL_SERVICE_EXTERNAL" className="text-xs">
                    Servis Umum (Walk-In Tanpa Akun)
                  </SelectItem>
                  <SelectItem value="AFTERSALES_SHOWROOM" className="text-xs">
                    Pelanggan Showroom / Klaim Garansi 1 Thn
                  </SelectItem>
                  <SelectItem value="INTERNAL_RECONDITION" className="text-xs">
                    Rekondisi Internal Stok Showroom (HPP)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {serviceType === 'GENERAL_SERVICE_EXTERNAL' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label className="text-xs font-semibold block mb-1">Nama Pelanggan *</Label>
                  <Input
                    value={walkInName}
                    onChange={(e) => setWalkInName(e.target.value)}
                    placeholder="cth: Bapak Budi"
                    className="h-8 text-xs rounded-[8px]"
                    required
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold block mb-1">No. HP / WhatsApp</Label>
                  <Input
                    value={walkInPhone}
                    onChange={(e) => setWalkInPhone(e.target.value)}
                    placeholder="0812..."
                    className="h-8 text-xs rounded-[8px]"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold block mb-1">Merek & Tipe Mobil *</Label>
                  <Input
                    value={walkInVehicle}
                    onChange={(e) => setWalkInVehicle(e.target.value)}
                    placeholder="cth: Honda Brio 2022"
                    className="h-8 text-xs rounded-[8px]"
                    required
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold block mb-1">Nomor Polisi *</Label>
                  <Input
                    value={walkInPlate}
                    onChange={(e) => setWalkInPlate(e.target.value.toUpperCase())}
                    placeholder="B 1234 XYZ"
                    className="h-8 text-xs font-mono font-bold uppercase rounded-[8px]"
                    required
                  />
                </div>
              </div>
            )}

            {serviceType === 'AFTERSALES_SHOWROOM' && (
              <div className="space-y-2.5">
                <div>
                  <Label className="text-xs font-semibold block mb-1">Pilih Pelanggan Showroom *</Label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full h-9 rounded-[8px] border border-border bg-background px-2.5 text-xs"
                    required
                  >
                    <option value="">-- Pilih Pelanggan --</option>
                    {customersList.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName || c.full_name} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label className="text-xs font-semibold block mb-1">Pilih Unit Mobil (Opsional)</Label>
                  <select
                    value={selectedVehicleId}
                    onChange={(e) => setSelectedVehicleId(e.target.value)}
                    className="w-full h-9 rounded-[8px] border border-border bg-background px-2.5 text-xs"
                  >
                    <option value="">-- Pilih Unit Showroom --</option>
                    {vehiclesList.map((v: any) => (
                      <option key={v.id} value={v.id}>
                        {v.variant?.model?.brand?.name} {v.variant?.model?.name} ({v.plateNumber || v.plate_number || v.vin})
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex items-center gap-2 cursor-pointer p-2 rounded-[8px] bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold">
                  <input
                    type="checkbox"
                    checked={isAftersalesWarranty}
                    onChange={(e) => setIsAftersalesWarranty(e.target.checked)}
                    className="rounded"
                  />
                  <span>Gunakan Garansi 1 Tahun Showroom (Subsidi Jasa)</span>
                </label>
              </div>
            )}

            {serviceType === 'INTERNAL_RECONDITION' && (
              <div>
                <Label className="text-xs font-semibold block mb-1">Pilih Unit Stok Showroom *</Label>
                <select
                  value={selectedVehicleId}
                  onChange={(e) => setSelectedVehicleId(e.target.value)}
                  className="w-full h-9 rounded-[8px] border border-border bg-background px-2.5 text-xs"
                  required
                >
                  <option value="">-- Pilih Mobil Stok Showroom --</option>
                  {vehiclesList.map((v: any) => (
                    <option key={v.id} value={v.id}>
                      {v.variant?.model?.brand?.name} {v.variant?.model?.name} ({v.vin}) — {v.status}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <Label className="text-xs font-semibold block mb-1">Odometer (KM)</Label>
              <Input
                type="number"
                value={intakeMileage}
                onChange={(e) => setIntakeMileage(Number(e.target.value))}
                className="h-8 text-xs font-mono rounded-[8px]"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold block mb-1">
                Pilih Mekanik (Opsional — Bisa lebih dari 1)
              </Label>
              <div className="border border-border rounded-[8px] max-h-32 overflow-y-auto divide-y divide-border/50 bg-muted/10">
                {activeMechanics.map((m) => {
                  const checked = intakeMechanicIds.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMechanicSelection(m.id, setIntakeMechanicIds)}
                      className={`w-full px-3 py-2 flex items-center justify-between text-left text-xs transition-colors ${
                        checked ? 'bg-primary/10 font-semibold text-foreground' : 'hover:bg-muted/30'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center ${
                            checked ? 'bg-primary text-primary-foreground' : 'border border-neutral-400 bg-background'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        {m.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {m.status === 'AVAILABLE' ? 'Tersedia' : 'Bertugas'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold block mb-1">Keluhan / Permintaan Servis *</Label>
              <Textarea
                rows={2}
                value={intakeComplaint}
                onChange={(e) => setIntakeComplaint(e.target.value)}
                placeholder="cth: Servis berkala, ganti oli, cek rem bergetar."
                className="text-xs rounded-[8px] resize-none"
                required
              />
            </div>

            <DialogFooter className="pt-2 border-t border-border/70 gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsIntakeOpen(false)}>
                Batal
              </Button>
              <Button type="submit" size="sm" disabled={intakeMutation.isPending} className="font-semibold">
                {intakeMutation.isPending ? 'Memproses...' : 'Terbitkan Nomor Antrean'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: Pilih / Ganti Mekanik (Multi-select) */}
      <Dialog open={isReassignOpen} onOpenChange={setIsReassignOpen}>
        <DialogContent className="max-w-md rounded-[14px] p-5 font-sans">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Pilih Mekanik SPK</DialogTitle>
            <DialogDescription className="text-xs">
              Pilih 1 atau lebih teknisi mekanik untuk SPK #{selectedWO?.order_number}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <div className="border border-border rounded-[10px] max-h-60 overflow-y-auto divide-y divide-border/50">
              {activeMechanics.map((m) => {
                const checked = targetMechanicIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleMechanicSelection(m.id, setTargetMechanicIds)}
                    className={`w-full px-3 py-2.5 flex items-center justify-between text-left text-xs transition-colors ${
                      checked ? 'bg-primary/5 font-semibold' : 'hover:bg-muted/30'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center ${
                          checked ? 'bg-primary text-primary-foreground' : 'border border-neutral-400 bg-background'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <div>
                        <div className="text-foreground">{m.name}</div>
                        <div className="text-[10px] text-muted-foreground">{m.specialization}</div>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${
                        m.status === 'AVAILABLE'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-blue-200 bg-blue-50 text-blue-700'
                      }`}
                    >
                      {m.status === 'AVAILABLE' ? 'Tersedia' : 'Bertugas'}
                    </Badge>
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {targetMechanicIds.length} mekanik dipilih
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsReassignOpen(false)}>
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={targetMechanicIds.length === 0 || reassignMutation.isPending}
              onClick={() => {
                if (selectedWO && targetMechanicIds.length > 0) {
                  reassignMutation.mutate({
                    id: selectedWO.id,
                    mechanicIds: targetMechanicIds,
                  });
                }
              }}
            >
              {reassignMutation.isPending ? 'Menyimpan...' : 'Simpan Mekanik'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: Tambah Part Susulan */}
      <Dialog open={isAddPartOpen} onOpenChange={setIsAddPartOpen}>
        <DialogContent className="max-w-md rounded-[14px] p-5 font-sans">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Tambah Sparepart Susulan</DialogTitle>
            <DialogDescription className="text-xs">
              SPK #{selectedWO?.order_number}. Penambahan part langsung memotong stok gudang.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1 text-xs">
            <div>
              <Label className="text-xs font-semibold block mb-1">Pilih Sparepart *</Label>
              <select
                value={addPartId}
                onChange={(e) => setAddPartId(e.target.value)}
                className="w-full h-9 rounded-[8px] border border-border bg-background px-2.5 text-xs"
              >
                <option value="">-- Pilih Item Sparepart --</option>
                {spareParts.map((p) => {
                  const stock = Number(p.stock_quantity ?? p.stockQuantity ?? 0);
                  const price = Number(p.unit_price ?? p.unitPrice ?? 0);
                  return (
                    <option key={p.id} value={String(p.id)} disabled={stock <= 0}>
                      {p.name} — {formatCurrency(price)} (Stok: {stock})
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <Label className="text-xs font-semibold block mb-1">Jumlah *</Label>
              <Input
                type="number"
                min={1}
                value={addPartQty}
                onChange={(e) => setAddPartQty(Math.max(1, Number(e.target.value)))}
                className="h-9 text-xs font-mono rounded-[8px]"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAddPartOpen(false)}>
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!addPartId || addPartMutation.isPending}
              onClick={() => {
                if (selectedWO && addPartId) {
                  addPartMutation.mutate({
                    id: selectedWO.id,
                    sparePartId: Number(addPartId),
                    quantity: addPartQty,
                  });
                }
              }}
            >
              {addPartMutation.isPending ? 'Menambahkan...' : 'Tambahkan ke SPK'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 4: Selesaikan Servis */}
      <Dialog open={isCompleteOpen} onOpenChange={setIsCompleteOpen}>
        <DialogContent className="max-w-md rounded-[14px] p-5 font-sans">
          <DialogHeader className="pb-2 border-b border-border/70 text-left">
            <DialogTitle className="text-base font-bold flex items-center gap-1.5 text-emerald-700">
              <Send className="w-4 h-4" />
              Selesai Servis & Teruskan ke Kasir
            </DialogTitle>
            <DialogDescription className="text-xs">
              Mekanik kembali Tersedia (+15 KPI per teknisi) dan tagihan diteruskan ke Kasir Bengkel.
            </DialogDescription>
          </DialogHeader>

          {selectedWO && (
            <div className="space-y-2.5 py-1 text-xs">
              <div className="p-3 bg-emerald-50 rounded-[10px] border border-emerald-200 text-emerald-950 space-y-1">
                <div className="font-bold">
                  {selectedWO.display_vehicle_name || selectedWO.external_vehicle_name} ({selectedWO.display_license_plate || selectedWO.external_license_plate})
                </div>
                <div className="text-[11px]">
                  Pelanggan: <strong>{selectedWO.customer?.fullName || selectedWO.customer?.full_name || selectedWO.customer_name || 'Pelanggan Umum'}</strong>
                </div>
                <div className="text-xs font-mono font-bold pt-1 border-t border-emerald-300">
                  Total Tagihan: {formatCurrency(selectedWO.total_cost || 0)}
                </div>
              </div>

              <div>
                <Label className="text-xs font-semibold block mb-1">Ringkasan Pekerjaan Selesai *</Label>
                <Textarea
                  rows={2}
                  value={actionsTaken}
                  onChange={(e) => setActionsTaken(e.target.value)}
                  className="text-xs rounded-[8px] resize-none"
                />
              </div>
            </div>
          )}

          <DialogFooter className="pt-2 border-t border-border/70 gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsCompleteOpen(false)}>
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={completeMutation.isPending}
              onClick={() => {
                if (selectedWO) {
                  completeMutation.mutate({
                    id: selectedWO.id,
                    payload: { actionsTaken },
                  });
                }
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            >
              {completeMutation.isPending ? 'Memproses...' : 'Konfirmasi Selesai'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 5: Konfirmasi Pembatalan SPK */}
      <Dialog open={isCancelOpen} onOpenChange={setIsCancelOpen}>
        <DialogContent className="max-w-sm rounded-[14px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-rose-700">Batalkan SPK #{selectedWO?.order_number}?</DialogTitle>
            <DialogDescription className="text-xs">
              Pembatalan akan mengembalikan seluruh alokasi stok sparepart ke gudang dan membebaskan mekanik yang bertugas.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsCancelOpen(false)}>
              Kembali
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={cancelMutation.isPending}
              onClick={() => selectedWO && cancelMutation.mutate(selectedWO.id)}
            >
              {cancelMutation.isPending ? 'Membatalkan...' : 'Ya, Batalkan SPK'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkshopOrdersPage;
