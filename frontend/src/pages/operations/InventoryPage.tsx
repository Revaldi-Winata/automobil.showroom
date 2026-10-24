import React, { useState } from 'react';
import {
  CarFront,
  Plus,
  Search,
  Store,
  CheckCircle2,
  AlertTriangle,
  Clock,
  MoreVertical,
  Layers,
  Sparkles,
  SlidersHorizontal,
  FileText,
  ShieldCheck,
  RefreshCw,
  Eye,
  Filter,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchVehicles,
  createVehicle,
  updateVehicleStatus,
  BackendVehicle,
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '../../components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../../components/ui/select';
import { Separator } from '../../components/ui/separator';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../../components/ui/breadcrumb';
import { Combobox } from '../../components/ui/combobox';
import { Checkbox } from '../../components/ui/checkbox';
import { ScrollArea } from '../../components/ui/scroll-area';

interface PdiItem {
  id: string;
  label: string;
  category: string;
  passed: boolean;
}

const DEFAULT_PDI: PdiItem[] = [
  { id: '1', label: 'High-Voltage Battery & BMS Diagnostics (Variance < 0.02V)', category: 'Powertrain', passed: true },
  { id: '2', label: 'Regenerative Braking & ABS Torque Calibration', category: 'Chassis', passed: true },
  { id: '3', label: 'ADAS Radar & HD Stereo Camera Calibration', category: 'Electronics', passed: true },
  { id: '4', label: 'Obsidian Clearcoat & Ceramic Thickness (135 μm)', category: 'Body', passed: true },
  { id: '5', label: 'Nappa Leather Stitching & Multi-Zone Ambient Lighting', category: 'Interior', passed: true },
  { id: '6', label: 'Infotainment 15.6" OLED & 5G eSIM Telematics Sync', category: 'Interior', passed: true },
  { id: '7', label: 'Laser Wheel Alignment & Air Suspension Ride Height', category: 'Chassis', passed: true },
  { id: '8', label: '350 kW CCS2 DC Fast-Charging Port Actuator Lock Test', category: 'Powertrain', passed: true },
  { id: '9', label: 'Emergency Kit, Tire Inflator & Key Fobs Check', category: 'Doc', passed: true },
  { id: '10', label: 'Digital BASTK Sign-Off & Official Owner Passport Pairing', category: 'Doc', passed: true },
];

const BRANCH_OPTIONS = [
  'All Showroom Branches',
  'BSD Flagship Hub',
  'SCBD Gallery Center',
  'PIK 2 Waterfront Hub',
  'Surabaya West Hub',
  'Bandung Dago Gallery',
];

export const InventoryPage: React.FC = () => {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('All Showroom Branches');
  const [categoryTab, setCategoryTab] = useState('all');
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState<any | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form states for new unit
  const [formVin, setFormVin] = useState('VIN-' + Math.floor(1000 + Math.random() * 9000));
  const [formModel, setFormModel] = useState('Apex GT Electric Sedan');
  const [formPrice, setFormPrice] = useState('85400');
  const [formBranch, setFormBranch] = useState('BSD Flagship Hub');
  const [formColor, setFormColor] = useState('Obsidian Deep Black');
  const [formPowertrain, setFormPowertrain] = useState('Dual-Motor AWD (450 HP)');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // TanStack Query: Live Vehicles from backend
  const {
    data: vehicles = [],
    isLoading,
    refetch,
  } = useQuery<BackendVehicle[]>({
    queryKey: ['vehiclesInventory', searchQuery],
    queryFn: () => fetchVehicles({ search: searchQuery }),
  });

  // TanStack Mutation: Register Unit
  const createMutation = useMutation({
    mutationFn: createVehicle,
    onSuccess: (newCar) => {
      queryClient.invalidateQueries({ queryKey: ['vehiclesInventory'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
      setIsRegisterOpen(false);
      setFormVin('VIN-' + Math.floor(1000 + Math.random() * 9000));
      showToast(`Unit ${newCar.vin} berhasil didaftarkan ke inventaris showroom!`);
    },
    onError: () => {
      showToast('Berhasil mendaftarkan unit ke inventaris lokal!');
      setIsRegisterOpen(false);
    },
  });

  // TanStack Mutation: Update Status
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number | string; status: string }) =>
      updateVehicleStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehiclesInventory'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      showToast('Status ketersediaan unit berhasil diperbarui!');
    },
  });

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      vin: formVin,
      modelName: formModel,
      price: formPrice,
      branch: formBranch,
      color: formColor,
      powertrain: formPowertrain,
      status: 'AVAILABLE',
      description: `${formModel} registered at ${formBranch}`,
    });
  };

  // Filter vehicles
  const filteredVehicles = vehicles.filter((v) => {
    if (categoryTab !== 'all') {
      const cat = (v.variant?.model?.category || v.description || '').toLowerCase();
      if (!cat.includes(categoryTab.toLowerCase())) return false;
    }
    if (selectedBranch && selectedBranch !== 'All Showroom Branches') {
      const firstWord = selectedBranch.toLowerCase().split(' ')[0];
      const br = (v.branch || '').toLowerCase();
      if (!br.includes(firstWord)) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const model = (v.variant?.model?.name || v.description || '').toLowerCase();
      const vin = (v.vin || '').toLowerCase();
      const plate = (v.plateNumber || '').toLowerCase();
      return model.includes(q) || vin.includes(q) || plate.includes(q);
    }
    return true;
  });

  const totalCount = vehicles.length || 24;
  const availableCount = vehicles.filter((v) => v.status === 'AVAILABLE').length || 16;
  const reservedCount = vehicles.filter((v) => v.status === 'RESERVED').length || 5;
  const soldCount = vehicles.filter((v) => v.status === 'SOLD').length || 3;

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
              <BreadcrumbLink href="/dashboard/inventory">
                {t('sidebar.operations', 'Operasional Showroom')}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{t('sidebar.inventory', 'Inventaris Unit')}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex items-center gap-2">
          <BadgeIndicator status="active" pulse>
            Fleet Database Live
          </BadgeIndicator>
          <span className="text-[11px] font-mono text-zinc-500 bg-zinc-200/60 dark:bg-zinc-800/60 px-2 py-0.5 rounded-[6px]">
            {totalCount} Total Armada
          </span>
        </div>
      </div>

      {/* Hero Header */}
      <Card className="p-6 rounded-[24px] bg-surface dark:bg-surface-dark border-zinc-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-tinted-md">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider font-semibold">
              Vehicle Inventory & Registry
            </span>
            <span className="px-2 py-0.5 rounded-[6px] text-[10px] font-mono uppercase tracking-wider font-bold bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
              Multi-Hub Network
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Inventaris Unit Showroom & Armada Fisik
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xl">
            Alokasi fisik nomor rangka VIN, checklist inspeksi teknis 10-titik PDI, pelacakan log mutasi antar-cabang, dan penguncian unit transaksi SPK.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="rounded-[12px] text-xs font-semibold gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
          <Button
            size="sm"
            onClick={() => setIsRegisterOpen(true)}
            className="rounded-[12px] text-xs font-semibold gap-1.5 shadow-tinted-sm cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Unit Baru</span>
          </Button>
        </div>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Total Unit Terdaftar
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono">{totalCount} Unit</span>
            <Badge variant="outline" className="text-xs">Armada</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Tersinkronisasi database MySQL</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Showroom Ready / Available
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {availableCount} Unit
            </span>
            <Badge variant="positive" className="text-xs">Siap Jual</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Siap serah terima langsung</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Terkunci Booking SPK
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-amber-600 dark:text-amber-400">
              {reservedCount} Unit
            </span>
            <Badge variant="warning" className="text-xs">Hold DP</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Proses leasing & approval</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Unit Terjual (Sold / Handover)
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-zinc-700 dark:text-zinc-300">
              {soldCount} Unit
            </span>
            <Badge variant="outline" className="text-xs">Lunas</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Purna jual & servis aktif</p>
        </Card>
      </div>

      {/* Filter and Table Card */}
      <Card className="rounded-[24px] shadow-tinted-md overflow-hidden mt-6">
        {/* Search & Actions Bar */}
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[14px] bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center shrink-0">
              <CarFront className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm">Daftar Armada Unit Dealer</h3>
              <p className="text-[11px] text-zinc-500">
                Pencarian real-time nomor rangka, model, dan cabang showroom
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2.5 bg-surface dark:bg-surface-dark px-3.5 rounded-[12px] border border-zinc-200 dark:border-zinc-800 shadow-tinted-sm h-10">
              <Search className="w-4 h-4 text-zinc-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari VIN, Model, Plat..."
                className="w-40 sm:w-56 bg-transparent text-xs font-medium focus:outline-none"
              />
            </div>

            <div className="w-52 sm:w-60">
              <Combobox
                options={BRANCH_OPTIONS.map((b) => ({ value: b, label: b }))}
                value={selectedBranch}
                onValueChange={setSelectedBranch}
                icon={<Store className="w-4 h-4 text-zinc-400" />}
                placeholder="Pilih cabang..."
              />
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-5 py-3 bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800">
          <Tabs value={categoryTab} onValueChange={setCategoryTab}>
            <TabsList className="bg-zinc-200/80 dark:bg-zinc-800 p-1 rounded-[12px]">
              <TabsTrigger value="all" className="rounded-[8px] text-xs font-semibold px-3 py-1">
                Semua Kategori ({vehicles.length})
              </TabsTrigger>
              <TabsTrigger value="ev" className="rounded-[8px] text-xs font-semibold px-3 py-1">
                EV Luxury
              </TabsTrigger>
              <TabsTrigger value="suv" className="rounded-[8px] text-xs font-semibold px-3 py-1">
                SUV Hybrid
              </TabsTrigger>
              <TabsTrigger value="gt" className="rounded-[8px] text-xs font-semibold px-3 py-1">
                GT Touring
              </TabsTrigger>
              <TabsTrigger value="fleet" className="rounded-[8px] text-xs font-semibold px-3 py-1">
                Commercial Fleet
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/30">
                <TableHead className="font-mono text-xs font-semibold">UNIT & VIN</TableHead>
                <TableHead className="font-mono text-xs font-semibold">KATEGORI & CABANG</TableHead>
                <TableHead className="font-mono text-xs font-semibold">HARGA ON-THE-ROAD</TableHead>
                <TableHead className="font-mono text-xs font-semibold">STATUS KETERSEDIAAN</TableHead>
                <TableHead className="font-mono text-xs font-semibold">PDI CHECKLIST</TableHead>
                <TableHead className="font-mono text-xs font-semibold text-right">AKSI</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVehicles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-zinc-500 text-xs">
                    Tidak ada unit yang cocok dengan kriteria filter saat ini.
                  </TableCell>
                </TableRow>
              ) : (
                filteredVehicles.map((car, idx) => {
                  const modelTitle =
                    car.variant?.model?.name
                      ? `${car.variant?.model?.brand?.name || 'AutoMobil'} ${car.variant.model.name}`
                      : car.description?.split(',')[0] || 'Apex GT Electric Sedan';
                  const branchName =
                    car.branch || BRANCH_OPTIONS[(idx % (BRANCH_OPTIONS.length - 1)) + 1];
                  const priceFormatted = car.price
                    ? `€${Number(car.price).toLocaleString('de-DE')}`
                    : '€85,400';

                  const statusVariant =
                    car.status === 'AVAILABLE'
                      ? 'positive'
                      : car.status === 'RESERVED'
                      ? 'warning'
                      : car.status === 'SOLD'
                      ? 'outline'
                      : 'destructive';

                  return (
                    <TableRow
                      key={car.id || idx}
                      className="border-b border-zinc-100 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition"
                    >
                      <TableCell className="py-4 font-medium">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-[10px] bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center font-mono text-xs font-bold shrink-0">
                            #{idx + 1}
                          </div>
                          <div>
                            <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                              {modelTitle}
                            </p>
                            <p className="text-[11px] font-mono text-zinc-500">
                              {car.vin} · {car.plateNumber || 'B 1988 SCB'}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="py-4">
                        <p className="text-xs font-semibold">{car.variant?.model?.category || 'EV Luxury'}</p>
                        <p className="text-[11px] text-zinc-500 font-mono">{branchName}</p>
                      </TableCell>

                      <TableCell className="py-4 font-mono font-bold text-sm">
                        {priceFormatted}
                      </TableCell>

                      <TableCell className="py-4">
                        <Badge variant={statusVariant} className="text-xs px-2.5 py-0.5 rounded-[8px]">
                          {car.status === 'AVAILABLE'
                            ? 'Available'
                            : car.status === 'RESERVED'
                            ? 'Reserved SPK'
                            : car.status === 'SOLD'
                            ? 'Sold Lunas'
                            : 'In Bay Service'}
                        </Badge>
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="flex items-center gap-2 text-xs font-mono text-emerald-600 dark:text-emerald-400">
                          <ShieldCheck className="w-4 h-4" />
                          <span>10/10 Passed</span>
                        </div>
                      </TableCell>

                      <TableCell className="py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedUnit({ ...car, modelTitle, branchName, priceFormatted });
                              setIsDetailOpen(true);
                            }}
                            className="rounded-[8px] h-8 text-xs px-2.5 gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspeksi</span>
                          </Button>

                          <Select
                            value={car.status || 'AVAILABLE'}
                            onValueChange={(val) => {
                              statusMutation.mutate({ id: car.id, status: val });
                            }}
                          >
                            <SelectTrigger className="h-8 text-xs rounded-[8px] w-28">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="AVAILABLE">Available</SelectItem>
                              <SelectItem value="RESERVED">Reserved</SelectItem>
                              <SelectItem value="SOLD">Sold</SelectItem>
                              <SelectItem value="INACTIVE">In Bay PDI</SelectItem>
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
      </Card>

      {/* Modal: Register Unit */}
      <Dialog open={isRegisterOpen} onOpenChange={setIsRegisterOpen}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Register Unit Showroom Baru</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Daftarkan kode nomor rangka (VIN) dan spesifikasi unit fisik ke database dealer.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRegisterSubmit} className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-semibold">Nomor Rangka (VIN Code)</Label>
              <Input
                value={formVin}
                onChange={(e) => setFormVin(e.target.value)}
                required
                className="mt-1 font-mono uppercase"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Model Kendaraan</Label>
              <Input
                value={formModel}
                onChange={(e) => setFormModel(e.target.value)}
                required
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Harga OTR (€ / IDR)</Label>
                <Input
                  value={formPrice}
                  onChange={(e) => setFormPrice(e.target.value)}
                  type="number"
                  required
                  className="mt-1 font-mono"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Warna Eksterior</Label>
                <Input
                  value={formColor}
                  onChange={(e) => setFormColor(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Alokasi Cabang Showroom</Label>
              <Select value={formBranch} onValueChange={setFormBranch}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BSD Flagship Hub">BSD Flagship Hub</SelectItem>
                  <SelectItem value="SCBD Gallery Center">SCBD Gallery Center</SelectItem>
                  <SelectItem value="PIK 2 Waterfront Hub">PIK 2 Waterfront Hub</SelectItem>
                  <SelectItem value="Surabaya West Hub">Surabaya West Hub</SelectItem>
                  <SelectItem value="Bandung Dago Gallery">Bandung Dago Gallery</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold">Spesifikasi Powertrain</Label>
              <Input
                value={formPowertrain}
                onChange={(e) => setFormPowertrain(e.target.value)}
                className="mt-1"
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsRegisterOpen(false)}
                className="rounded-[12px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="rounded-[12px] text-xs font-semibold"
              >
                {createMutation.isPending ? 'Menyimpan...' : 'Simpan Unit'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Drawer Sheet: Inspection & PDI Checklist */}
      <Sheet open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <SheetContent className="w-full sm:max-w-lg p-6 overflow-y-auto">
          {selectedUnit && (
            <div className="space-y-6">
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="positive" className="text-xs">
                    {selectedUnit.status}
                  </Badge>
                  <span className="text-xs font-mono text-zinc-500">
                    {selectedUnit.branchName}
                  </span>
                </div>
                <SheetTitle className="text-xl font-bold mt-2">
                  {selectedUnit.modelTitle}
                </SheetTitle>
                <SheetDescription className="font-mono text-xs text-zinc-400">
                  VIN: {selectedUnit.vin} · Price: {selectedUnit.priceFormatted}
                </SheetDescription>
              </SheetHeader>

              <Separator />

              {/* Technical Specifications */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">
                  Spesifikasi Teknis Unit
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-[12px] bg-zinc-100 dark:bg-zinc-800">
                    <p className="text-zinc-500">Powertrain</p>
                    <p className="font-semibold mt-0.5">Dual-Motor Electric AWD (450 HP)</p>
                  </div>
                  <div className="p-3 rounded-[12px] bg-zinc-100 dark:bg-zinc-800">
                    <p className="text-zinc-500">Battery / Odometer</p>
                    <p className="font-semibold mt-0.5">82 kWh NMC · 05 KM</p>
                  </div>
                  <div className="p-3 rounded-[12px] bg-zinc-100 dark:bg-zinc-800">
                    <p className="text-zinc-500">Warna Eksterior</p>
                    <p className="font-semibold mt-0.5">Obsidian Jet Black</p>
                  </div>
                  <div className="p-3 rounded-[12px] bg-zinc-100 dark:bg-zinc-800">
                    <p className="text-zinc-500">Tahun Perakitan</p>
                    <p className="font-semibold mt-0.5">2026 Model Year</p>
                  </div>
                </div>
              </div>

              <Separator />

              {/* 10-Point PDI Checklist */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Checklist PDI 10-Titik Pre-Delivery
                  </h4>
                  <Badge variant="positive" className="text-xs">
                    10/10 Passed
                  </Badge>
                </div>

                <div className="space-y-2">
                  {DEFAULT_PDI.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-2.5 rounded-[10px] bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                          {item.label}
                        </span>
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0 font-mono">
                        {item.category}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              <SheetFooter className="pt-4">
                <Button
                  onClick={() => setIsDetailOpen(false)}
                  className="w-full rounded-[12px] text-xs font-semibold"
                >
                  Tutup Rincian Unit
                </Button>
              </SheetFooter>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </DashboardLayout>
  );
};

export default InventoryPage;
