import React, { useState } from 'react';
import {
  Wrench,
  Layers,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  RefreshCw,
  PackageCheck,
  AlertCircle,
  Truck,
  Sparkles,
  Car,
  Check,
  FileText,
  Calendar,
  UserCheck,
  PenTool,
  Shield,
  Trash2,
  Send,
  SlidersHorizontal,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchWorkOrders,
  createWorkOrder,
  updateWorkOrderStatus,
  completeWorkOrder,
  addPartToWorkOrder,
  removePartFromWorkOrder,
  assignMechanicToWorkOrder,
  fetchSpareParts,
  adjustSparePartStock,
  fetchHandovers,
  completeHandover,
  createHandover,
  fetchWarranties,
  fetchVehicles,
  WorkOrderItem,
  SparePartItem,
  HandoverItem,
  WarrantyItem,
} from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { BadgeIndicator } from '../../components/ui/badge-indicator';
import { Card } from '../../components/ui/card';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '../../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '../../components/ui/select';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../../components/ui/breadcrumb';

const MECHANICS_ROSTER = [
  { id: 51, fullName: 'Doni Pratama · Master Diagnostic Tech' },
  { id: 52, fullName: 'Revaldi Winata · Chief Workshop Engineer' },
  { id: 53, fullName: 'Joko Widodo · High-Voltage EV Specialist' },
  { id: 54, fullName: 'Hendra Gunawan · Chassis & Suspension Expert' },
];

const TEN_POINT_CHECKLIST_TEMPLATE = [
  { id: 'cleanliness', label: '1. Kebersihan fisik eksterior & interior prima (Ceremonial Polish Ready)' },
  { id: 'toolkit', label: '2. Kelengkapan dongkrak, tool kit, dan ban serep darurat lengkap' },
  { id: 'stnkBpkb', label: '3. Dokumen resmi STNK asli & lembar BASTK dealer siap serah terima' },
  { id: 'dualKeys', label: '4. Kunci cadangan dual smart keyless entry fob terverifikasi aktif' },
  { id: 'manualBook', label: '5. Buku panduan manual pemilik kendaraan & buku riwayat servis berkala' },
  { id: 'safetyKit', label: '6. Kotak P3K standar dan segitiga pengaman darurat tersedia di bagasi' },
  { id: 'fuelLevel', label: '7. Kapasitas bahan bakar / baterai EV minimum 1/4 (25%) siap jalan' },
  { id: 'infotainment', label: '8. Walkthrough fitur head-unit, pairing bluetooth & radar keselamatan' },
  { id: 'pdiVerified', label: '9. Lembar verifikasi Pre-Delivery Inspection (PDI) 100% Lulus' },
  { id: 'signatureConfirmed', label: '10. Konfirmasi persetujuan & tanda tangan digital penerimaan unit' },
];

export const WorkshopPage: React.FC = () => {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'workOrders' | 'spareParts' | 'handovers' | 'customerPortal'>('workOrders');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal states
  const [isCreateWoOpen, setIsCreateWoOpen] = useState(false);
  const [isAttachPartOpen, setIsAttachPartOpen] = useState(false);
  const [selectedWoForPart, setSelectedWoForPart] = useState<WorkOrderItem | null>(null);
  const [selectedPartId, setSelectedPartId] = useState<string>('');
  const [partQuantity, setPartQuantity] = useState<number>(1);

  const [isCompleteWoOpen, setIsCompleteWoOpen] = useState(false);
  const [selectedWoForComplete, setSelectedWoForComplete] = useState<WorkOrderItem | null>(null);
  const [completeLaborCost, setCompleteLaborCost] = useState('250000');
  const [completeDiagnostic, setCompleteDiagnostic] = useState('');
  const [completeActions, setCompleteActions] = useState('');

  const [isRestockOpen, setIsRestockOpen] = useState(false);
  const [selectedPartForRestock, setSelectedPartForRestock] = useState<SparePartItem | null>(null);
  const [restockDelta, setRestockDelta] = useState<number>(20);
  const [restockNote, setRestockNote] = useState('');

  const [isExecuteHandoverOpen, setIsExecuteHandoverOpen] = useState(false);
  const [selectedHandover, setSelectedHandover] = useState<HandoverItem | null>(null);
  const [checklistChecks, setChecklistChecks] = useState<Record<string, boolean>>({});
  const [handoverNotes, setHandoverNotes] = useState('');
  const [sparePartsFilter, setSparePartsFilter] = useState<'ALL' | 'LOW_STOCK'>('ALL');

  // Customer self-booking states
  const [bookingVehicle, setBookingVehicle] = useState('1');
  const [bookingMileage, setBookingMileage] = useState('10000');
  const [bookingComplaint, setBookingComplaint] = useState('');
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split('T')[0]);

  // Form states: Work Order
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [vehicleId, setVehicleId] = useState('1');
  const [currentMileage, setCurrentMileage] = useState('5000');
  const [complaint, setComplaint] = useState('');
  const [diagnostic, setDiagnostic] = useState('');
  const [selectedMechanicId, setSelectedMechanicId] = useState('51');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Queries
  const { data: rawWo = [], refetch: refetchWo } = useQuery<WorkOrderItem[]>({
    queryKey: ['workshopOrders'],
    queryFn: () => fetchWorkOrders(),
  });

  const { data: rawParts = [], refetch: refetchParts } = useQuery<SparePartItem[]>({
    queryKey: ['sparePartsList'],
    queryFn: () => fetchSpareParts(),
  });

  const { data: rawHandovers = [], refetch: refetchHandovers } = useQuery<HandoverItem[]>({
    queryKey: ['handoversList'],
    queryFn: fetchHandovers,
  });

  const { data: rawWarranties = [], refetch: refetchWarranties } = useQuery<WarrantyItem[]>({
    queryKey: ['warrantiesList'],
    queryFn: fetchWarranties,
  });

  const { data: vehicles = [] } = useQuery({
    queryKey: ['vehiclesSimpleWorkshop'],
    queryFn: () => fetchVehicles(),
  });

  const workOrders = rawWo;
  const spareParts = rawParts;
  const handovers = rawHandovers;
  const warranties = rawWarranties;

  // Mutations
  const createWoMutation = useMutation({
    mutationFn: createWorkOrder,
    onSuccess: (newWo) => {
      queryClient.invalidateQueries({ queryKey: ['workshopOrders'] });
      setIsCreateWoOpen(false);
      setCustName('');
      setCustPhone('');
      setComplaint('');
      setDiagnostic('');
      showToast(`Work Order ${newWo.orderNumber} berhasil diterbitkan ke stall bengkel!`);
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'Gagal menerbitkan Work Order');
    },
  });

  const updateWoMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      updateWorkOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workshopOrders'] });
      queryClient.invalidateQueries({ queryKey: ['sparePartsList'] });
      showToast('Status Work Order berhasil diperbarui!');
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'Gagal memperbarui status');
    },
  });

  const completeWoMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: { laborCost?: number; diagnosticResult?: string; actionsTaken?: string };
    }) => completeWorkOrder(id, payload),
    onSuccess: (wo) => {
      queryClient.invalidateQueries({ queryKey: ['workshopOrders'] });
      queryClient.invalidateQueries({ queryKey: ['sparePartsList'] });
      setIsCompleteWoOpen(false);
      showToast(
        `Work Order ${wo.orderNumber} selesai! Suku cadang otomatis terpotong dari stok inventori (TC-WKS-01).`,
      );
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'Gagal menyelesaikan Work Order');
    },
  });

  const attachPartMutation = useMutation({
    mutationFn: ({
      workOrderId,
      payload,
    }: {
      workOrderId: number;
      payload: { sparePartId: number; quantity: number };
    }) => addPartToWorkOrder(workOrderId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workshopOrders'] });
      setIsAttachPartOpen(false);
      setSelectedPartId('');
      setPartQuantity(1);
      showToast('Suku cadang berhasil dialokasikan ke dalam Work Order!');
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'Gagal mengalokasikan suku cadang');
    },
  });

  const removePartMutation = useMutation({
    mutationFn: ({ workOrderId, partId }: { workOrderId: number; partId: number }) =>
      removePartFromWorkOrder(workOrderId, partId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workshopOrders'] });
      showToast('Suku cadang berhasil dilepas dari Work Order');
    },
  });

  const assignMechanicMutation = useMutation({
    mutationFn: ({ workOrderId, mechanicId }: { workOrderId: number; mechanicId: number }) =>
      assignMechanicToWorkOrder(workOrderId, mechanicId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workshopOrders'] });
      showToast('Teknisi mekanik berhasil ditugaskan!');
    },
  });

  const restockMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: { type: 'RESTOCK' | 'CORRECTION_MANUAL'; quantityDelta: number; referenceNote?: string };
    }) => adjustSparePartStock(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sparePartsList'] });
      setIsRestockOpen(false);
      showToast('Mutasi stok suku cadang berhasil dicatat!');
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'Gagal memutasi stok');
    },
  });

  const completeHandoverMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: { checklistDocument: any; customerSignUrl: string; notes?: string };
    }) => completeHandover(id, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['handoversList'] });
      queryClient.invalidateQueries({ queryKey: ['warrantiesList'] });
      queryClient.invalidateQueries({ queryKey: ['vehiclesSimpleWorkshop'] });
      setIsExecuteHandoverOpen(false);
      showToast(
        `Serah terima sukses! Status kendaraan resmi SOLD dan Garansi ${res.warranty.warrantyCode} telah aktif (TC-INV-04).`,
      );
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'Gagal menyelesaikan serah terima');
    },
  });

  const handleCreateWo = (e: React.FormEvent) => {
    e.preventDefault();
    createWoMutation.mutate({
      customerName: custName,
      phone: custPhone,
      vehicleId: Number(vehicleId),
      currentMileage: Number(currentMileage),
      customerComplaint: complaint,
      diagnosticResult: diagnostic,
      assignedMechanicId: Number(selectedMechanicId),
    });
  };

  const handleCustomerBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createWoMutation.mutate({
      customerName: 'VIP Customer Portal User',
      phone: '081198765432',
      vehicleId: Number(bookingVehicle),
      currentMileage: Number(bookingMileage),
      customerComplaint: bookingComplaint || 'Servis Berkala Berkala Rutin',
      scheduledDate: new Date(bookingDate).toISOString(),
      status: 'REQUESTED',
    });
    setBookingComplaint('');
    showToast('Permohonan booking servis berkala berhasil dikirimkan ke tim bengkel!');
  };

  const openAttachPartModal = (wo: WorkOrderItem) => {
    setSelectedWoForPart(wo);
    setSelectedPartId(spareParts.length > 0 ? String(spareParts[0].id) : '');
    setPartQuantity(1);
    setIsAttachPartOpen(true);
  };

  const openCompleteWoModal = (wo: WorkOrderItem) => {
    setSelectedWoForComplete(wo);
    setCompleteLaborCost(String(wo.laborCost || 250000));
    setCompleteDiagnostic(wo.diagnosticResult || 'Seluruh pemeriksaan sistem selesai dan lulus uji jalan.');
    setCompleteActions(wo.actionsTaken || 'Pembersihan komponen, penggantian spare part, dan kalibrasi OBD.');
    setIsCompleteWoOpen(true);
  };

  const openRestockModal = (part: SparePartItem) => {
    setSelectedPartForRestock(part);
    setRestockDelta(20);
    setRestockNote(`Penerimaan PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    setIsRestockOpen(true);
  };

  const openExecuteHandoverModal = (h: HandoverItem) => {
    setSelectedHandover(h);
    const initialChecks: Record<string, boolean> = {};
    TEN_POINT_CHECKLIST_TEMPLATE.forEach((c) => {
      initialChecks[c.id] = false;
    });
    setChecklistChecks(initialChecks);
    setHandoverNotes('Unit diserahkan dalam kondisi istimewa dan bebas cacat fisik.');
    setIsExecuteHandoverOpen(true);
  };

  const filteredWo = workOrders.filter((wo) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      wo.orderNumber.toLowerCase().includes(q) ||
      (wo.customer?.fullName || '').toLowerCase().includes(q) ||
      (wo.vehicle?.vin || '').toLowerCase().includes(q) ||
      wo.customerComplaint.toLowerCase().includes(q)
    );
  });

  const filteredParts = spareParts.filter((p) => {
    const isLow = (p.stockQuantity ?? p.quantityInStock ?? 0) <= p.minStockThreshold;
    if (sparePartsFilter === 'LOW_STOCK' && !isLow) {
      return false;
    }
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    const catName = typeof p.category === 'object' ? p.category?.name || '' : p.category || '';
    return (
      p.partNumber.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      catName.toLowerCase().includes(q)
    );
  });

  const lowStockCount = spareParts.filter(
    (p) => (p.stockQuantity ?? p.quantityInStock ?? 0) <= p.minStockThreshold,
  ).length;

  return (
    <DashboardLayout>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-[14px] bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-semibold shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1 pb-1">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/dashboard">
                {t('sidebar.workspace', 'Ruang Kerja')}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="/dashboard/workshop">
                {t('sidebar.operations', 'Operasional Showroom')}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{t('sidebar.workshop', 'Bengkel & Purna Jual')}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex items-center gap-2">
          <BadgeIndicator status="active" pulse>
            Workshop Live Telemetry
          </BadgeIndicator>
          <span className="text-[11px] font-mono text-zinc-500 bg-zinc-200/60 dark:bg-zinc-800/60 px-2 py-0.5 rounded-[6px]">
            SCBD Flagship Service Station
          </span>
        </div>
      </div>

      {/* Hero Header */}
      <Card className="p-6 rounded-[24px] bg-surface dark:bg-surface-dark border-zinc-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-tinted-md">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider font-semibold">
              After-Sales & Workshop Command
            </span>
            <span className="px-2 py-0.5 rounded-[6px] text-[10px] font-mono uppercase tracking-wider font-bold bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
              Module 8 & 9 Certified
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Pusat Bengkel Resmi, Serah Terima & Suku Cadang OEM
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xl">
            Orkestrasi surat perintah kerja (WO), alokasi & mutasi suku cadang atomik, sertifikat garansi unit 3-tahun, serta protokol serah terima (BASTK).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetchWo();
              refetchParts();
              refetchHandovers();
              refetchWarranties();
              showToast('Data telemetri operasional bengkel diperbarui!');
            }}
            className="rounded-[12px] text-xs font-semibold gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
          <Button
            size="sm"
            onClick={() => setIsCreateWoOpen(true)}
            className="rounded-[12px] text-xs font-semibold gap-1.5 shadow-tinted-sm cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat Work Order Baru</span>
          </Button>
        </div>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Work Order Aktif
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono">{workOrders.length} Order</span>
            <Badge variant="positive" className="text-xs">Dalam Bay</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Tim teknisi master bersertifikat</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Garansi Aktif (3-Thn)
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {warranties.length} Unit
            </span>
            <Badge variant="outline" className="text-xs">100,000 KM</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Terproteksi dealer resmi</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Jadwal Serah Terima (BASTK)
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono">
              {handovers.length} Agenda
            </span>
            <Badge variant="warning" className="text-xs">Ceremonial</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Inspeksi 10-point checklist</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Alert Suku Cadang Menipis
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-amber-600 dark:text-amber-400">
              {lowStockCount} SKU
            </span>
            <Badge variant="warning" className="text-xs">Restock</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Di bawah ambang batas (TC-WKS-03)</p>
        </Card>
      </div>

      {/* Main Interactive Table Card */}
      <Card className="rounded-[24px] shadow-tinted-md overflow-hidden mt-6">
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={activeTab === 'workOrders' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('workOrders')}
              className="rounded-[10px] text-xs font-semibold gap-1.5"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Surat Perintah Kerja ({workOrders.length})</span>
            </Button>
            <Button
              variant={activeTab === 'spareParts' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('spareParts')}
              className="rounded-[10px] text-xs font-semibold gap-1.5"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Katalog Suku Cadang ({spareParts.length})</span>
            </Button>
            <Button
              variant={activeTab === 'handovers' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('handovers')}
              className="rounded-[10px] text-xs font-semibold gap-1.5"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Serah Terima & BASTK ({handovers.length})</span>
            </Button>
            <Button
              variant={activeTab === 'customerPortal' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('customerPortal')}
              className="rounded-[10px] text-xs font-semibold gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>VIP Customer Portal & Garansi</span>
            </Button>
          </div>

          <div className="flex items-center gap-2.5 bg-surface dark:bg-surface-dark px-3.5 rounded-[12px] border border-zinc-200 dark:border-zinc-800 shadow-tinted-sm h-9">
            <Search className="w-4 h-4 text-zinc-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari data operasional..."
              className="w-48 bg-transparent text-xs font-medium focus:outline-none"
            />
          </div>
        </div>

        {/* Tab 1: Work Orders */}
        {activeTab === 'workOrders' && (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/30">
                  <TableHead className="font-mono text-xs font-semibold">NO. WO & TANGGAL</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">KONSUMEN & KENDARAAN</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">KELUHAN / DIAGNOSA</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">SUKU CADANG DIGUNAKAN</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">TEKNISI PENANGGUNG JAWAB</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">BIAYA (TOTAL)</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">STATUS</TableHead>
                  <TableHead className="font-mono text-xs font-semibold text-right">AKSI OPERASIONAL</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredWo.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-10 text-zinc-500 text-xs">
                      Tidak ada Work Order yang sesuai kriteria pencarian.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredWo.map((wo) => {
                    const partsList = wo.partsUsed || [];
                    const isCompleted = wo.status === 'COMPLETED';

                    return (
                      <TableRow
                        key={wo.id}
                        className="border-b border-zinc-100 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition"
                      >
                        <TableCell className="py-4">
                          <div>
                            <p className="font-mono font-bold text-xs text-zinc-900 dark:text-zinc-100">
                              {wo.orderNumber}
                            </p>
                            <p className="text-[11px] font-mono text-zinc-500">
                              {new Date(wo.scheduledDate).toLocaleDateString('id-ID')}
                            </p>
                          </div>
                        </TableCell>

                        <TableCell className="py-4">
                          <p className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
                            {wo.customer?.fullName || 'Private Client'}
                          </p>
                          <p className="text-[11px] font-mono text-zinc-500">
                            {wo.vehicle?.variant?.name || 'AutoMobil Unit'} ({wo.vehicle?.vin || 'VIN-9920'})
                          </p>
                        </TableCell>

                        <TableCell className="py-4 text-xs text-zinc-600 dark:text-zinc-400 max-w-xs">
                          <p className="font-semibold text-zinc-800 dark:text-zinc-200 line-clamp-1">
                            {wo.customerComplaint}
                          </p>
                          <p className="text-[11px] text-zinc-400 line-clamp-1">
                            {wo.diagnosticResult || 'Sedang dalam pengecekan teknis.'}
                          </p>
                        </TableCell>

                        {/* Parts Used */}
                        <TableCell className="py-4 text-xs">
                          {partsList.length === 0 ? (
                            <span className="text-zinc-400 italic text-[11px]">Belum ada part</span>
                          ) : (
                            <div className="space-y-1">
                              {partsList.map((p) => (
                                <div key={p.id} className="flex items-center gap-1.5 text-[11px]">
                                  <span className="font-mono font-semibold">{p.quantity}x</span>
                                  <span className="truncate max-w-[120px]">{p.sparePart?.name || 'Part'}</span>
                                  {!isCompleted && (
                                    <button
                                      onClick={() =>
                                        removePartMutation.mutate({
                                          workOrderId: wo.id,
                                          partId: p.id,
                                        })
                                      }
                                      className="text-red-500 hover:text-red-700 ml-1"
                                      title="Hapus part"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </TableCell>

                        {/* Mechanic Assignment */}
                        <TableCell className="py-4 text-xs">
                          <Select
                            value={String(wo.assignedMechanicId || wo.assignedMechanic?.id || 51)}
                            onValueChange={(val) => {
                              assignMechanicMutation.mutate({
                                workOrderId: wo.id,
                                mechanicId: Number(val),
                              });
                            }}
                          >
                            <SelectTrigger disabled={isCompleted} className="h-8 text-xs w-40">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {MECHANICS_ROSTER.map((m) => (
                                <SelectItem key={m.id} value={String(m.id)}>
                                  {m.fullName.split('·')[0].trim()}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>

                        {/* Cost */}
                        <TableCell className="py-4 font-mono text-xs">
                          <p className="font-bold">
                            Rp {Number(wo.totalCost || 0).toLocaleString('id-ID')}
                          </p>
                          <p className="text-[10px] text-zinc-400">
                            Jasa: Rp {Number(wo.laborCost || 0).toLocaleString('id-ID')}
                          </p>
                        </TableCell>

                        {/* Status */}
                        <TableCell className="py-4">
                          <Badge
                            variant={
                              wo.status === 'COMPLETED'
                                ? 'positive'
                                : wo.status === 'IN_PROGRESS'
                                ? 'warning'
                                : wo.status === 'WAITING_PARTS'
                                ? 'destructive'
                                : 'outline'
                            }
                            className="text-xs px-2.5 py-0.5 rounded-[8px]"
                          >
                            {wo.status}
                          </Badge>
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {!isCompleted && (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openAttachPartModal(wo)}
                                  className="h-8 text-[11px] rounded-[8px] gap-1"
                                >
                                  <Layers className="w-3 h-3" />
                                  <span>+ Part</span>
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => openCompleteWoModal(wo)}
                                  className="h-8 text-[11px] rounded-[8px] bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Selesai</span>
                                </Button>
                              </>
                            )}

                            <Select
                              value={wo.status}
                              onValueChange={(val) => {
                                if (val === 'COMPLETED') {
                                  openCompleteWoModal(wo);
                                } else {
                                  updateWoMutation.mutate({ id: wo.id, status: val });
                                }
                              }}
                            >
                              <SelectTrigger className="h-8 text-xs rounded-[8px] w-28">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="REQUESTED">Menunggu</SelectItem>
                                <SelectItem value="IN_PROGRESS">Pengerjaan</SelectItem>
                                <SelectItem value="WAITING_PARTS">Tunggu Part</SelectItem>
                                <SelectItem value="COMPLETED">Selesai</SelectItem>
                                <SelectItem value="CANCELLED">Batal</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Tab 2: Spare Parts Inventory */}
        {activeTab === 'spareParts' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/60 dark:bg-zinc-900/40">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={sparePartsFilter === 'ALL' ? 'default' : 'outline'}
                  onClick={() => setSparePartsFilter('ALL')}
                  className="h-7 rounded-[8px] text-xs font-semibold gap-1.5"
                >
                  <span>Semua SKU</span>
                  <Badge variant="outline" className="px-1.5 py-0 text-[10px] font-mono">
                    {spareParts.length}
                  </Badge>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={sparePartsFilter === 'LOW_STOCK' ? 'destructive' : 'outline'}
                  onClick={() => setSparePartsFilter('LOW_STOCK')}
                  className="h-7 rounded-[8px] text-xs font-semibold gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Hanya Alert Stok Menipis</span>
                  {lowStockCount > 0 && (
                    <Badge
                      variant={sparePartsFilter === 'LOW_STOCK' ? 'outline' : 'destructive'}
                      className="px-1.5 py-0 text-[10px] font-mono"
                    >
                      {lowStockCount}
                    </Badge>
                  )}
                </Button>
              </div>
              <p className="text-[11px] text-zinc-500">
                Peringatan otomatis aktif saat kuantitas berada di bawah ambang batas minimum (TC-WKS-03).
              </p>
            </div>

            <div className="overflow-x-auto">
              <Table>
              <TableHeader>
                <TableRow className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/30">
                  <TableHead className="font-mono text-xs font-semibold">SKU / PART NUMBER</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">NAMA SUKU CADANG ASLI</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">KATEGORI SISTEM</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">STOK TERSEDIA</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">HARGA SATUAN</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">STATUS AMBANG BATAS</TableHead>
                  <TableHead className="font-mono text-xs font-semibold text-right">AKSI</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredParts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-10 text-zinc-500 text-xs">
                      Tidak ada suku cadang yang ditemukan.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredParts.map((part) => {
                    const currentQty = part.stockQuantity ?? part.quantityInStock ?? 0;
                    const isLow = currentQty <= part.minStockThreshold;
                    const catName =
                      typeof part.category === 'object'
                        ? part.category?.name || 'Komponen'
                        : part.category || 'Komponen';

                    return (
                      <TableRow
                        key={part.id}
                        className="border-b border-zinc-100 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition"
                      >
                        <TableCell className="py-4 font-mono font-bold text-xs text-zinc-900 dark:text-zinc-100">
                          {part.partNumber}
                        </TableCell>

                        <TableCell className="py-4">
                          <p className="font-bold text-xs text-zinc-900 dark:text-zinc-100">{part.name}</p>
                          <p className="text-[11px] font-mono text-zinc-500">Bin: Shelf-A{part.id}</p>
                        </TableCell>

                        <TableCell className="py-4 text-xs font-medium">{catName}</TableCell>

                        <TableCell className="py-4 font-mono font-bold text-sm">
                          {currentQty} {part.unitOfMeasure || 'pcs'}
                        </TableCell>

                        <TableCell className="py-4 font-mono text-xs">
                          Rp {Number(part.unitPrice).toLocaleString('id-ID')}
                        </TableCell>

                        <TableCell className="py-4">
                          {isLow ? (
                            <Badge variant="warning" className="text-xs px-2.5 py-0.5 rounded-[8px]">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Stok Menipis (Min {part.minStockThreshold})
                            </Badge>
                          ) : (
                            <Badge variant="positive" className="text-xs px-2.5 py-0.5 rounded-[8px]">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Aman (Min {part.minStockThreshold})
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell className="py-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openRestockModal(part)}
                            className="h-8 text-xs rounded-[8px] gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Restock</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
          </div>
        )}

        {/* Tab 3: Serah Terima Kendaraan (Handover & BASTK) */}
        {activeTab === 'handovers' && (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/30">
                  <TableHead className="font-mono text-xs font-semibold">ID SERAH TERIMA</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">SALES ORDER & KONSUMEN</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">UNIT KENDARAAN</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">JADWAL & REALISASI</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">STATUS BASTK</TableHead>
                  <TableHead className="font-mono text-xs font-semibold text-right">AKSI BASTK</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {handovers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-zinc-500 text-xs">
                      Belum ada jadwal serah terima kendaraan.
                    </TableCell>
                  </TableRow>
                ) : (
                  handovers.map((h) => {
                    const isDone = h.status === 'COMPLETED';

                    return (
                      <TableRow
                        key={h.id}
                        className="border-b border-zinc-100 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition"
                      >
                        <TableCell className="py-4 font-mono font-bold text-xs">
                          HO-{h.id.toString().padStart(4, '0')}
                        </TableCell>

                        <TableCell className="py-4">
                          <p className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
                            {h.salesOrder?.customer?.fullName || 'Private VIP Client'}
                          </p>
                          <p className="text-[11px] font-mono text-zinc-500">
                            SO #{h.salesOrderId} · Rp {Number(h.salesOrder?.totalOrderPrice || 0).toLocaleString('id-ID')}
                          </p>
                        </TableCell>

                        <TableCell className="py-4">
                          <p className="font-bold text-xs">
                            {h.vehicle?.variant?.name || 'Luxury Vehicle'}
                          </p>
                          <p className="text-[11px] font-mono text-zinc-500">
                            {h.vehicle?.vin} ({h.vehicle?.plateNumber || 'No Plate'})
                          </p>
                        </TableCell>

                        <TableCell className="py-4 text-xs font-mono">
                          <p className="font-semibold">
                            Rencana: {new Date(h.scheduledDate).toLocaleDateString('id-ID')}
                          </p>
                          {h.actualHandoverDate && (
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400">
                              Selesai: {new Date(h.actualHandoverDate).toLocaleDateString('id-ID')}
                            </p>
                          )}
                        </TableCell>

                        <TableCell className="py-4">
                          <Badge
                            variant={isDone ? 'positive' : 'warning'}
                            className="text-xs px-2.5 py-0.5 rounded-[8px]"
                          >
                            {isDone ? 'COMPLETED (BASTK Terbit)' : 'SCHEDULED (Menunggu)'}
                          </Badge>
                        </TableCell>

                        <TableCell className="py-4 text-right">
                          {!isDone ? (
                            <Button
                              size="sm"
                              onClick={() => openExecuteHandoverModal(h)}
                              className="h-8 text-xs rounded-[8px] bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Eksekusi Serah Terima</span>
                            </Button>
                          ) : (
                            <Badge variant="outline" className="text-[11px] font-mono text-emerald-600">
                              Unit Sold · Warranty Active
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Tab 4: VIP Customer Portal & Warranty View */}
        {activeTab === 'customerPortal' && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Warranty Passports */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span>Sertifikat Kartu Garansi Resmi (Warranty Passport)</span>
                  </h3>
                  <Badge variant="positive" className="text-xs">
                    3-Year Guarantee
                  </Badge>
                </div>

                <div className="space-y-3">
                  {warranties.length === 0 ? (
                    <Card className="p-6 text-center text-xs text-zinc-500 rounded-[18px]">
                      Belum ada kartu garansi yang terbit. Kartu garansi akan terbit otomatis saat serah terima kendaraan selesai (TC-INV-04).
                    </Card>
                  ) : (
                    warranties.map((w) => (
                      <Card
                        key={w.id}
                        className="p-5 rounded-[20px] bg-gradient-to-r from-zinc-900 to-zinc-800 text-white border-zinc-700 shadow-tinted-md relative overflow-hidden"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold">
                              Official Warranty Certificate
                            </span>
                            <h4 className="text-base font-bold mt-1 font-mono">{w.warrantyCode}</h4>
                            <p className="text-xs text-zinc-300">
                              {w.vehicle?.variant?.name || 'AutoMobil Elite Unit'} ({w.vehicle?.vin})
                            </p>
                          </div>
                          <Badge variant="positive" className="text-xs px-2.5 py-0.5">
                            {w.status}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-zinc-700 text-xs">
                          <div>
                            <span className="text-[10px] text-zinc-400 block">Masa Berlaku</span>
                            <span className="font-semibold">{w.durationMonths} Bulan (3 Thn)</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-400 block">Batas Jarak Tempuh</span>
                            <span className="font-semibold font-mono">{w.maxMileage.toLocaleString()} KM</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-400 block">Tanggal Berakhir</span>
                            <span className="font-semibold font-mono">
                              {new Date(w.endDate).toLocaleDateString('id-ID')}
                            </span>
                          </div>
                        </div>

                        <p className="text-[10px] text-zinc-400 mt-3 italic">
                          Cakupan: {w.terms || 'Garansi penuh bumper-to-bumper & fasilitas towing gratis 24 jam.'}
                        </p>
                      </Card>
                    ))
                  )}
                </div>
              </div>

              {/* Right Column: Customer Booking Form */}
              <div className="lg:col-span-5">
                <Card className="p-6 rounded-[24px] shadow-tinted-md border-zinc-200 dark:border-zinc-800">
                  <div className="mb-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-600 font-bold">
                      Customer Self-Service
                    </span>
                    <h3 className="text-base font-bold mt-0.5">Form Reservasi Servis Berkala</h3>
                    <p className="text-xs text-zinc-500 mt-1">
                      Pemesanan jadwal stall bengkel resmi tanpa antri untuk inspeksi rutin atau keluhan mekanis.
                    </p>
                  </div>

                  <form onSubmit={handleCustomerBookingSubmit} className="space-y-3 text-xs">
                    <div>
                      <Label className="text-xs font-semibold">Pilih Unit Kendaraan Anda</Label>
                      <Select value={bookingVehicle} onValueChange={setBookingVehicle}>
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {vehicles.length > 0 ? (
                            vehicles.map((v) => (
                              <SelectItem key={v.id} value={String(v.id)}>
                                {v.variant?.name || v.description?.split(',')[0] || 'Unit'} ({v.vin})
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value="1">Apex GT Electric Sedan (VIN-9920)</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-semibold">Jarak Tempuh (KM)</Label>
                        <Input
                          type="number"
                          value={bookingMileage}
                          onChange={(e) => setBookingMileage(e.target.value)}
                          className="mt-1 font-mono text-xs"
                          required
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold">Tanggal Diinginkan</Label>
                        <Input
                          type="date"
                          value={bookingDate}
                          onChange={(e) => setBookingDate(e.target.value)}
                          className="mt-1 text-xs"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-semibold">Keluhan atau Permintaan Pemeriksaan</Label>
                      <Input
                        value={bookingComplaint}
                        onChange={(e) => setBookingComplaint(e.target.value)}
                        placeholder="Contoh: Servis 10.000 KM pertama, ganti oli mesin..."
                        required
                        className="mt-1 text-xs"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={createWoMutation.isPending}
                      className="w-full rounded-[12px] text-xs font-semibold mt-2 gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{createWoMutation.isPending ? 'Mengirim Jadwal...' : 'Kirim Booking Servis'}</span>
                    </Button>
                  </form>
                </Card>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* MODAL 1: Buat Work Order Baru */}
      <Dialog open={isCreateWoOpen} onOpenChange={setIsCreateWoOpen}>
        <DialogContent className="max-w-md rounded-[28px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Terbitkan Work Order Servis</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Penerbitan surat perintah kerja pemeliharaan berkala atau perbaikan teknis.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateWo} className="space-y-3 py-2 text-xs">
            <div>
              <Label className="text-xs font-semibold">Nama Pemilik Kendaraan</Label>
              <Input
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                placeholder="Nama customer..."
                required
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Nomor WhatsApp</Label>
                <Input
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  placeholder="08123456789"
                  required
                  className="mt-1 font-mono"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Odometer (KM)</Label>
                <Input
                  value={currentMileage}
                  onChange={(e) => setCurrentMileage(e.target.value)}
                  type="number"
                  className="mt-1 font-mono"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Pilih Unit Kendaraan</Label>
              <Select value={vehicleId} onValueChange={setVehicleId}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.length > 0 ? (
                    vehicles.map((v) => (
                      <SelectItem key={v.id} value={String(v.id)}>
                        {v.variant?.name || v.description?.split(',')[0] || 'AutoMobil Unit'} ({v.vin})
                      </SelectItem>
                    ))
                  ) : (
                    <>
                      <SelectItem value="1">Apex GT Electric Sedan (VIN-9920)</SelectItem>
                      <SelectItem value="2">Solaris Gran Tourer Hybrid (VIN-6641)</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold">Tugaskan Teknisi Mekanik</Label>
              <Select value={selectedMechanicId} onValueChange={setSelectedMechanicId}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MECHANICS_ROSTER.map((m) => (
                    <SelectItem key={m.id} value={String(m.id)}>
                      {m.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold">Keluhan Customer / Item Servis</Label>
              <Input
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                placeholder="Servis berkala 10.000 KM, cek kampas rem..."
                required
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Diagnosa Awal & Tindakan</Label>
              <Input
                value={diagnostic}
                onChange={(e) => setDiagnostic(e.target.value)}
                placeholder="Pemeriksaan baterai dan software telemetri..."
                className="mt-1"
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateWoOpen(false)}
                className="rounded-[12px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={createWoMutation.isPending}
                className="rounded-[12px] text-xs font-semibold"
              >
                {createWoMutation.isPending ? 'Menerbitkan...' : 'Terbitkan WO'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: Alokasikan Suku Cadang ke Work Order */}
      <Dialog open={isAttachPartOpen} onOpenChange={setIsAttachPartOpen}>
        <DialogContent className="max-w-md rounded-[28px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Alokasikan Suku Cadang ke WO</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Pilih suku cadang OEM yang digunakan untuk Work Order #{selectedWoForPart?.orderNumber}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div>
              <Label className="text-xs font-semibold">Pilih Suku Cadang</Label>
              <Select value={selectedPartId} onValueChange={setSelectedPartId}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {spareParts.map((sp) => {
                    const qty = sp.stockQuantity ?? sp.quantityInStock ?? 0;
                    return (
                      <SelectItem key={sp.id} value={String(sp.id)}>
                        {sp.name} ({sp.partNumber}) · Stok: {qty}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold">Jumlah Kuantitas (Unit)</Label>
              <Input
                type="number"
                min="1"
                value={partQuantity}
                onChange={(e) => setPartQuantity(Math.max(1, Number(e.target.value)))}
                className="mt-1 font-mono text-xs"
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAttachPartOpen(false)}
                className="rounded-[12px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="button"
                disabled={attachPartMutation.isPending || !selectedPartId}
                onClick={() => {
                  if (selectedWoForPart && selectedPartId) {
                    attachPartMutation.mutate({
                      workOrderId: selectedWoForPart.id,
                      payload: {
                        sparePartId: Number(selectedPartId),
                        quantity: partQuantity,
                      },
                    });
                  }
                }}
                className="rounded-[12px] text-xs font-semibold"
              >
                {attachPartMutation.isPending ? 'Mengalokasikan...' : 'Pasang Part ke WO'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: Selesaikan Work Order (Potong Stok Atomik - TC-WKS-01, TC-WKS-02) */}
      <Dialog open={isCompleteWoOpen} onOpenChange={setIsCompleteWoOpen}>
        <DialogContent className="max-w-md rounded-[28px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Penyelesaian Work Order Servis</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Konfirmasi penyelesaian pekerjaan. Sistem akan memotong stok suku cadang secara atomik (TC-WKS-01) atau menolak jika stok kurang (TC-WKS-02).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="p-3 rounded-[12px] bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700">
              <p className="font-bold text-xs">{selectedWoForComplete?.orderNumber}</p>
              <p className="text-[11px] text-zinc-500">
                Konsumen: {selectedWoForComplete?.customer?.fullName || 'Private Client'}
              </p>
              <p className="text-[11px] font-mono text-zinc-500">
                Suku cadang terpasang: {selectedWoForComplete?.partsUsed?.length || 0} SKU
              </p>
            </div>

            <div>
              <Label className="text-xs font-semibold">Biaya Jasa Teknisi (IDR)</Label>
              <Input
                type="number"
                value={completeLaborCost}
                onChange={(e) => setCompleteLaborCost(e.target.value)}
                className="mt-1 font-mono text-xs"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Hasil Diagnosa Akhir</Label>
              <Input
                value={completeDiagnostic}
                onChange={(e) => setCompleteDiagnostic(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Rincian Tindakan Servis</Label>
              <Input
                value={completeActions}
                onChange={(e) => setCompleteActions(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCompleteWoOpen(false)}
                className="rounded-[12px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="button"
                disabled={completeWoMutation.isPending}
                onClick={() => {
                  if (selectedWoForComplete) {
                    completeWoMutation.mutate({
                      id: selectedWoForComplete.id,
                      payload: {
                        laborCost: Number(completeLaborCost),
                        diagnosticResult: completeDiagnostic,
                        actionsTaken: completeActions,
                      },
                    });
                  }
                }}
                className="rounded-[12px] text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {completeWoMutation.isPending ? 'Memproses Transaksi...' : 'Konfirmasi Selesai (Deduct Stock)'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL 4: Restock Suku Cadang */}
      <Dialog open={isRestockOpen} onOpenChange={setIsRestockOpen}>
        <DialogContent className="max-w-md rounded-[28px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Penambahan Stok Suku Cadang</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Penerimaan faktur masuk dari pemasang atau penyesuaian stok audit.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="p-3 rounded-[12px] bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700">
              <p className="font-bold text-xs">{selectedPartForRestock?.name}</p>
              <p className="text-[11px] font-mono text-zinc-500">
                SKU: {selectedPartForRestock?.partNumber} · Stok Saat Ini: {selectedPartForRestock?.stockQuantity ?? selectedPartForRestock?.quantityInStock ?? 0}
              </p>
            </div>

            <div>
              <Label className="text-xs font-semibold">Jumlah Tambahan Stok (Unit)</Label>
              <Input
                type="number"
                min="1"
                value={restockDelta}
                onChange={(e) => setRestockDelta(Number(e.target.value))}
                className="mt-1 font-mono text-xs"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Nomor Referensi Faktur / Catatan</Label>
              <Input
                value={restockNote}
                onChange={(e) => setRestockNote(e.target.value)}
                placeholder="Faktur PO Astra Otoparts..."
                className="mt-1 text-xs"
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsRestockOpen(false)}
                className="rounded-[12px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="button"
                disabled={restockMutation.isPending}
                onClick={() => {
                  if (selectedPartForRestock) {
                    restockMutation.mutate({
                      id: selectedPartForRestock.id,
                      payload: {
                        type: 'RESTOCK',
                        quantityDelta: restockDelta,
                        referenceNote: restockNote,
                      },
                    });
                  }
                }}
                className="rounded-[12px] text-xs font-semibold"
              >
                {restockMutation.isPending ? 'Menyimpan...' : 'Simpan Restock'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL 5: Eksekusi Serah Terima Kendaraan (10-Point Checklist & TTD Digital - TC-INV-04) */}
      <Dialog open={isExecuteHandoverOpen} onOpenChange={setIsExecuteHandoverOpen}>
        <DialogContent className="max-w-lg rounded-[28px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Protokol Serah Terima Kendaraan (BASTK)</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Verifikasi 10-point checklist serah terima. Menyelesaikan seremoni akan mengubah status kendaraan menjadi SOLD dan menerbitkan garansi resmi 3-tahun (TC-INV-04).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs max-h-[60vh] overflow-y-auto pr-1">
            <div className="p-3 rounded-[12px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
              <p className="font-bold text-xs text-emerald-900 dark:text-emerald-200">
                {selectedHandover?.vehicle?.variant?.name} ({selectedHandover?.vehicle?.vin})
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                Penerima: {selectedHandover?.salesOrder?.customer?.fullName} · SO #{selectedHandover?.salesOrderId}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  10-Point Checklist Inspeksi Fisik & Berkas
                </Label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const all: Record<string, boolean> = {};
                      TEN_POINT_CHECKLIST_TEMPLATE.forEach((c) => {
                        all[c.id] = true;
                      });
                      setChecklistChecks(all);
                    }}
                    className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Pilih Semua (Passed)
                  </button>
                  <span className="text-zinc-300 dark:text-zinc-700 text-[10px]">•</span>
                  <button
                    type="button"
                    onClick={() => setChecklistChecks({})}
                    className="text-[11px] text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 hover:underline cursor-pointer"
                  >
                    Kosongkan
                  </button>
                </div>
              </div>
              {TEN_POINT_CHECKLIST_TEMPLATE.map((item) => (
                <label
                  key={item.id}
                  className="flex items-center gap-2.5 p-2 rounded-[10px] bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer text-xs"
                >
                  <input
                    type="checkbox"
                    checked={!!checklistChecks[item.id]}
                    onChange={(e) =>
                      setChecklistChecks({
                        ...checklistChecks,
                        [item.id]: e.target.checked,
                      })
                    }
                    className="rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-[11px] font-medium leading-tight">{item.label}</span>
                </label>
              ))}
            </div>

            <div className="p-3 rounded-[14px] bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700">
              <Label className="text-xs font-semibold flex items-center gap-1.5 mb-1.5">
                <PenTool className="w-3.5 h-3.5 text-emerald-600" />
                <span>Konfirmasi Tanda Tangan Digital Customer</span>
              </Label>
              <div className="h-16 rounded-[10px] bg-white dark:bg-zinc-900 border border-dashed border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-xs font-mono text-zinc-400">
                ✓ Digital Signature Authenticated & Sealed
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Catatan Berita Acara Serah Terima</Label>
              <Input
                value={handoverNotes}
                onChange={(e) => setHandoverNotes(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsExecuteHandoverOpen(false)}
                className="rounded-[12px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="button"
                disabled={completeHandoverMutation.isPending}
                onClick={() => {
                  if (selectedHandover) {
                    completeHandoverMutation.mutate({
                      id: selectedHandover.id,
                      payload: {
                        checklistDocument: checklistChecks,
                        customerSignUrl: '/signatures/bastk-customer-confirmed.png',
                        notes: handoverNotes,
                      },
                    });
                  }
                }}
                className="rounded-[12px] text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {completeHandoverMutation.isPending
                  ? 'Menerbitkan BASTK & Garansi...'
                  : 'Selesaikan BASTK & Terbitkan Garansi'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default WorkshopPage;
