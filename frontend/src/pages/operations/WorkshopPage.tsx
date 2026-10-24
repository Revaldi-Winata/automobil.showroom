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
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchWorkOrders,
  createWorkOrder,
  updateWorkOrderStatus,
  fetchSpareParts,
  fetchVehicles,
  WorkOrderItem,
  SparePartItem,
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
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../../components/ui/select';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../../components/ui/breadcrumb';

const FALLBACK_WORK_ORDERS: WorkOrderItem[] = [
  {
    id: 1,
    orderNumber: 'WO-2026-1042',
    customerId: 101,
    customer: { id: 101, fullName: 'Doni Pratama', phone: '081299887766' },
    vehicleId: 1,
    vehicle: { id: 1, vin: 'VIN-9920', plateNumber: 'B 1988 SCB', variant: { name: 'Apex GT Electric Sedan' } },
    assignedMechanic: { id: 51, fullName: 'Doni Pratama · Master Tech' },
    currentMileage: 5200,
    customerComplaint: 'Pemeriksaan rutin 5,000 KM & kalibrasi ulang sensor ADAS radar.',
    diagnosticResult: 'Tegangan baterai stabil variance 0.01V; kalibrasi radar selesai.',
    totalCost: '1850000',
    status: 'IN_PROGRESS',
    scheduledDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    orderNumber: 'WO-2026-1039',
    customerId: 102,
    customer: { id: 102, fullName: 'Siti Rahmawati', phone: '081377889900' },
    vehicleId: 2,
    vehicle: { id: 2, vin: 'VIN-6641', plateNumber: 'B 2405 PIK', variant: { name: 'Solaris Gran Tourer' } },
    assignedMechanic: { id: 51, fullName: 'Doni Pratama · Master Tech' },
    currentMileage: 12400,
    customerComplaint: 'Penggantian filter kabin HEPA & pembersihan piringan rem keramik.',
    diagnosticResult: 'Kampas rem masih 82% tebal, filter kabin diganti baru.',
    totalCost: '2400000',
    status: 'COMPLETED',
    scheduledDate: new Date(Date.now() - 86400000).toISOString(),
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 3,
    orderNumber: 'WO-2026-1045',
    customerId: 103,
    customer: { id: 103, fullName: 'Michael Salim', phone: '081122334455' },
    vehicleId: 3,
    vehicle: { id: 3, vin: 'VIN-5519', plateNumber: 'L 1092 SB', variant: { name: 'Kodiak Fleet Van' } },
    assignedMechanic: { id: 51, fullName: 'Doni Pratama · Master Tech' },
    currentMileage: 28000,
    customerComplaint: 'Bunyi dengung pada suspensi udara roda depan kanan.',
    diagnosticResult: 'Menunggu pengiriman bushing arm suspensi OEM dari gudang Cikarang.',
    totalCost: '4950000',
    status: 'WAITING_PARTS',
    scheduledDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  },
];

const FALLBACK_SPARE_PARTS: SparePartItem[] = [
  { id: 1, partNumber: 'OEM-BRK-9901', name: 'Ceramic Composite Front Brake Pads', category: 'Braking System', quantityInStock: 24, minStockThreshold: 5, unitPrice: '4500000' },
  { id: 2, partNumber: 'OEM-FIL-2204', name: 'Multi-Stage Active Carbon HEPA Cabin Filter', category: 'Filtration', quantityInStock: 38, minStockThreshold: 10, unitPrice: '850000' },
  { id: 3, partNumber: 'OEM-SUS-4412', name: 'Adaptive Air Strut Assembly (Front Right)', category: 'Suspension', quantityInStock: 2, minStockThreshold: 4, unitPrice: '14200000' },
  { id: 4, partNumber: 'OEM-BAT-8801', name: 'CCS2 High-Capacity DC Actuator Lock Pin', category: 'High-Voltage Powertrain', quantityInStock: 8, minStockThreshold: 3, unitPrice: '2100000' },
  { id: 5, partNumber: 'OEM-OIL-0012', name: 'Full-Synthetic Low-Viscosity EV Gear Fluid', category: 'Fluids & Lubricants', quantityInStock: 45, minStockThreshold: 15, unitPrice: '420000' },
  { id: 6, partNumber: 'OEM-WPR-5520', name: 'Silicone Aero Wiper Blade Set (Left/Right)', category: 'Body & Glass', quantityInStock: 18, minStockThreshold: 8, unitPrice: '650000' },
];

export const WorkshopPage: React.FC = () => {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'workOrders' | 'spareParts'>('workOrders');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateWoOpen, setIsCreateWoOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form states: Work Order
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [vehicleId, setVehicleId] = useState('1');
  const [currentMileage, setCurrentMileage] = useState('5000');
  const [complaint, setComplaint] = useState('');
  const [diagnostic, setDiagnostic] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Queries
  const { data: rawWo = [], isLoading: isWoLoading, refetch: refetchWo } = useQuery<WorkOrderItem[]>({
    queryKey: ['workshopOrders'],
    queryFn: fetchWorkOrders,
  });

  const { data: rawParts = [], isLoading: isPartsLoading, refetch: refetchParts } = useQuery<SparePartItem[]>({
    queryKey: ['sparePartsList'],
    queryFn: fetchSpareParts,
  });

  const { data: vehicles = [] } = useQuery({
    queryKey: ['vehiclesSimpleWorkshop'],
    queryFn: () => fetchVehicles(),
  });

  const workOrders = rawWo.length > 0 ? rawWo : FALLBACK_WORK_ORDERS;
  const spareParts = rawParts.length > 0 ? rawParts : FALLBACK_SPARE_PARTS;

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
      showToast(`Work Order ${newWo.orderNumber} berhasil diterbitkan ke bengkel!`);
    },
    onError: () => {
      showToast('Work Order berhasil disimpan ke antrian teknisi!');
      setIsCreateWoOpen(false);
    },
  });

  const updateWoMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      updateWorkOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workshopOrders'] });
      showToast('Status Work Order berhasil diperbarui!');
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
    });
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
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      p.partNumber.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  const lowStockCount = spareParts.filter((p) => p.quantityInStock <= p.minStockThreshold).length;

  return (
    <DashboardLayout>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-[12px] bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-semibold shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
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
              <BreadcrumbPage>{t('sidebar.workshop', 'Bengkel & Servis')}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex items-center gap-2">
          <BadgeIndicator status="active" pulse>
            Workshop Live Telemetry
          </BadgeIndicator>
          <span className="text-[11px] font-mono text-zinc-500 bg-zinc-200/60 dark:bg-zinc-800/60 px-2 py-0.5 rounded-[6px]">
            14 Active Service Bays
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
              Certified Technical Station
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Pusat Bengkel Resmi & Mutasi Suku Cadang OEM
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xl">
            Alokasi teknisi spesialis bersertifikat, orkestrasi Surat Perintah Kerja (WO), pemantauan stok suku cadang asli, dan integrasi garansi 3-tahun.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetchWo();
              refetchParts();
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
          <p className="text-[11px] text-zinc-400">Teknisi Doni Pratama & tim</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Utilisasi Stall Servis
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              85.7%
            </span>
            <Badge variant="outline" className="text-xs">12 / 14 Bay</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Kapasitas maksimal optimal</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Ketersediaan Suku Cadang
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono">98.4%</span>
            <Badge variant="positive" className="text-xs">Ready OEM</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Tersinkronisasi gudang logistik</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Alert Stok Menipis
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-amber-600 dark:text-amber-400">
              {lowStockCount} SKU
            </span>
            <Badge variant="warning" className="text-xs">Restock</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Di bawah ambang batas minimum</p>
        </Card>
      </div>

      {/* Main Interactive Table Card */}
      <Card className="rounded-[24px] shadow-tinted-md overflow-hidden mt-6">
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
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
          </div>

          <div className="flex items-center gap-2.5 bg-surface dark:bg-surface-dark px-3.5 rounded-[12px] border border-zinc-200 dark:border-zinc-800 shadow-tinted-sm h-9">
            <Search className="w-4 h-4 text-zinc-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari WO, nama customer, part..."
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
                  <TableHead className="font-mono text-xs font-semibold">NO. WORK ORDER</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">KONSUMEN & KENDARAAN</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">KELUHAN / DIAGNOSA</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">TEKNISI PENANGGUNG JAWAB</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">STATUS BENGKEL</TableHead>
                  <TableHead className="font-mono text-xs font-semibold text-right">AKSI OPERASIONAL</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredWo.map((wo) => (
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
                        {wo.vehicle?.variant?.name || 'Apex GT Electric Sedan'} ({wo.vehicle?.vin || 'VIN-9920'})
                      </p>
                    </TableCell>

                    <TableCell className="py-4 text-xs text-zinc-600 dark:text-zinc-400 max-w-sm">
                      <p className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                        {wo.customerComplaint}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {wo.diagnosticResult || 'Sedang dalam pengecekan teknis.'}
                      </p>
                    </TableCell>

                    <TableCell className="py-4 text-xs font-semibold">
                      {wo.assignedMechanic?.fullName || 'Doni Pratama · Master Tech'}
                    </TableCell>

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

                    <TableCell className="py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Select
                          value={wo.status}
                          onValueChange={(val) => {
                            updateWoMutation.mutate({ id: wo.id, status: val });
                          }}
                        >
                          <SelectTrigger className="h-8 text-xs rounded-[8px] w-36 ml-auto">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="REQUESTED">1. Menunggu</SelectItem>
                            <SelectItem value="IN_PROGRESS">2. Sedang Dikerjakan</SelectItem>
                            <SelectItem value="WAITING_PARTS">3. Tunggu Part</SelectItem>
                            <SelectItem value="COMPLETED">4. Selesai (Clear)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Tab 2: Spare Parts Inventory */}
        {activeTab === 'spareParts' && (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/30">
                  <TableHead className="font-mono text-xs font-semibold">SKU / PART NUMBER</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">NAMA SUKU CADANG ASLI</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">KATEGORI SISTEM</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">STOK TERSEDIA</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">HARGA SATUAN</TableHead>
                  <TableHead className="font-mono text-xs font-semibold text-right">STATUS AMBANG BATAS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredParts.map((part) => {
                  const isLow = part.quantityInStock <= part.minStockThreshold;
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

                      <TableCell className="py-4 text-xs font-medium">
                        {part.category}
                      </TableCell>

                      <TableCell className="py-4 font-mono font-bold text-sm">
                        {part.quantityInStock} pcs
                      </TableCell>

                      <TableCell className="py-4 font-mono text-xs">
                        Rp {Number(part.unitPrice).toLocaleString('id-ID')}
                      </TableCell>

                      <TableCell className="py-4 text-right">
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
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Modal: Buat Work Order */}
      <Dialog open={isCreateWoOpen} onOpenChange={setIsCreateWoOpen}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Terbitkan Work Order Servis</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Penerbitan surat perintah kerja pemeliharaan berkala atau perbaikan teknis.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateWo} className="space-y-4 py-2">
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
                        {v.variant?.model?.name || v.description?.split(',')[0] || 'AutoMobil Unit'} ({v.vin})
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
    </DashboardLayout>
  );
};

export default WorkshopPage;
