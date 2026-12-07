import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Bell,
  Car,
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  Filter,
  FolderOpen,
  Info,
  Loader2,
  MoreHorizontal,
  PanelRightOpen,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '../../components/ui/alert';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Calendar } from '../../components/ui/calendar';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/card';
import { Checkbox } from '../../components/ui/checkbox';
import { DatePicker } from '../../components/ui/date-picker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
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
} from '../../components/ui/pagination';
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { Separator } from '../../components/ui/separator';
import { Switch } from '../../components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Textarea } from '../../components/ui/textarea';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../../components/ui/tooltip';

interface VehicleRow {
  code: string;
  model: string;
  status: 'available' | 'booked' | 'sold';
  price: string;
  note: string;
}

const SAMPLE_VEHICLES: VehicleRow[] = [
  {
    code: 'UNT-2026-001',
    model: 'Toyota Innova Zenix Q HV Modellista TSS',
    status: 'available',
    price: 'Rp 625.000.000',
    note: 'Unit ready di showroom utama blok A',
  },
  {
    code: 'UNT-2026-002',
    model: 'Honda CR-V 2.0 RS e:HEV Hybrid',
    status: 'booked',
    price: 'Rp 814.000.000',
    note: 'SPK diproses leasing BCA Finance',
  },
  {
    code: 'UNT-2026-003',
    model: 'Hyundai Ioniq 5 Signature Long Range',
    status: 'available',
    price: 'Rp 895.000.000',
    note: 'Baterai 100% terinspeksi bengkel resmi',
  },
  {
    code: 'UNT-2026-004',
    model: 'Mitsubishi Pajero Sport Dakar Ultimate 4x2',
    status: 'sold',
    price: 'Rp 745.000.000',
    note: 'Serah terima terjadwal akhir pekan ini',
  },
  {
    code: 'UNT-2026-005',
    model: 'Mazda CX-5 Kuro Edition AWD',
    status: 'available',
    price: 'Rp 689.000.000',
    note: 'Garansi resmi berlaku hingga 2029',
  },
  {
    code: 'UNT-2026-006',
    model: 'Suzuki Jimny 5-Door AT Two Tone',
    status: 'booked',
    price: 'Rp 478.000.000',
    note: 'Menunggu pelunasan DP tahap kedua',
  },
];

const FLUSH_ORANGE_SWATCHES = [
  { shade: '50', hex: '#FFFAEC', className: 'bg-flush-orange-50 text-flush-orange-900 border border-flush-orange-200' },
  { shade: '100', hex: '#FFF4D3', className: 'bg-flush-orange-100 text-flush-orange-900' },
  { shade: '200', hex: '#FFE4A5', className: 'bg-flush-orange-200 text-flush-orange-950' },
  { shade: '300', hex: '#FFD06D', className: 'bg-flush-orange-300 text-flush-orange-950' },
  { shade: '400', hex: '#FFB032', className: 'bg-flush-orange-400 text-flush-orange-950' },
  { shade: '500', hex: '#FF960A', className: 'bg-flush-orange-500 text-white' },
  { shade: '600', hex: '#FF8000', className: 'bg-flush-orange-600 text-white' },
  { shade: '700', hex: '#CC5C02', className: 'bg-flush-orange-700 text-white' },
  { shade: '800', hex: '#A1470B', className: 'bg-flush-orange-800 text-white' },
  { shade: '900', hex: '#823D0C', className: 'bg-flush-orange-900 text-white' },
  { shade: '950', hex: '#461D04', className: 'bg-flush-orange-950 text-white' },
];

const STONE_SWATCHES = [
  { shade: '50', hex: '#FAFAF9', className: 'bg-stone-50 text-stone-900 border border-stone-200' },
  { shade: '100', hex: '#F5F5F4', className: 'bg-stone-100 text-stone-900 border border-stone-200' },
  { shade: '200', hex: '#E7E5E4', className: 'bg-stone-200 text-stone-900' },
  { shade: '900', hex: '#1C1917', className: 'bg-stone-900 text-white' },
];

const KANBAN_COLUMNS = [
  {
    title: 'Prospek Baru',
    count: 2,
    badgeVariant: 'info' as const,
    cards: [
      {
        name: 'Budi Santoso',
        vehicle: 'Toyota Innova Zenix Q HV Modellista',
        budget: 'Rp 625.000.000',
        assignee: 'BS',
      },
      {
        name: 'Siti Rahmawati',
        vehicle: 'Hyundai Ioniq 5 Signature Long Range',
        budget: 'Rp 895.000.000',
        assignee: 'SR',
      },
    ],
  },
  {
    title: 'Test Drive',
    count: 1,
    badgeVariant: 'warning' as const,
    cards: [
      {
        name: 'Andi Wijaya',
        vehicle: 'Honda CR-V 2.0 RS e:HEV Hybrid',
        budget: 'Rp 814.000.000',
        assignee: 'AW',
      },
    ],
  },
  {
    title: 'SPK Disetujui',
    count: 1,
    badgeVariant: 'success' as const,
    cards: [
      {
        name: 'Dewi Lestari',
        vehicle: 'Mitsubishi Pajero Sport Dakar Ultimate',
        budget: 'Rp 745.000.000',
        assignee: 'DL',
      },
    ],
  },
];

const PAGE_SIZE = 2;

export const UiFixedPage: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [calendarDate, setCalendarDate] = useState<Date | undefined>(new Date());
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [switchChecked, setSwitchChecked] = useState(true);
  const [checkboxChecked, setCheckboxChecked] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [toastVisible, setToastVisible] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dataViewState, setDataViewState] = useState<'populated' | 'loading' | 'empty'>('populated');

  const isFiltered = searchQuery.trim() !== '' || statusFilter !== 'all';

  const filteredVehicles = useMemo(() => {
    return SAMPLE_VEHICLES.filter((item) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        item.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.code.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedVehicles = filteredVehicles.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-8 pb-12">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-200 pb-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              UI/UX Fixed — Source of Truth (SoT)
            </h1>
            <p className="text-sm text-muted-foreground">
              Visualisasi menyeluruh 21 komponen{' '}
              <code className="font-mono text-xs bg-stone-100 px-1.5 py-0.5 rounded">
                components/ui/*
              </code>{' '}
              &amp; 10 kategori pola UI operasional dengan palet Flush Orange.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={() => setDrawerOpen(true)}>
              <PanelRightOpen className="h-4 w-4 mr-2" strokeWidth={1.75} />
              Buka Drawer
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" strokeWidth={1.75} />
              Export
            </Button>
            <Button>
              <Plus className="h-4 w-4 mr-2" strokeWidth={1.75} />
              Tambah Data
            </Button>
          </div>
        </div>

        {/* 1. Tipografi & Hierarchy */}
        <Card>
          <CardHeader>
            <CardTitle>1. Tipografi &amp; Hierarchy</CardTitle>
            <CardDescription>
              Skala heading, teks body, muted, monospace, dan angka tabular-nums.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  Heading 1 — Manajemen Showroom
                </h1>
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  Heading 2 — Inventaris Kendaraan
                </h2>
                <h3 className="text-lg font-semibold tracking-tight text-foreground">
                  Heading 3 — Ringkasan Penjualan
                </h3>
                <h4 className="text-base font-semibold tracking-tight text-foreground">
                  Heading 4 — Detail Unit &amp; SPK
                </h4>
              </div>
              <div className="space-y-2.5">
                <p className="text-sm text-foreground">
                  Body Text (text-sm): Informasi operasional harian showroom ditampilkan dengan
                  kontras tinggi pada latar terang.
                </p>
                <p className="text-xs text-muted-foreground">
                  Muted Text (text-xs text-muted-foreground): Terakhir diperbarui 2 menit lalu oleh
                  Admin Showroom.
                </p>
                <p className="font-mono text-xs text-foreground">
                  Monospace (font-mono): VIN-MHFXX29G801234567 · SPK-2026-089
                </p>
                <p className="text-sm font-semibold tabular-nums text-foreground">
                  Tabular Nums (tabular-nums): Rp 1.485.000.000 · 128 Unit
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Color Palette */}
        <Card>
          <CardHeader>
            <CardTitle>2. Color Palette</CardTitle>
            <CardDescription>
              Palet primer Flush Orange (50–950) dan netral hangat Stone (50, 100, 200, 900).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Flush Orange (50–950)</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-2">
                {FLUSH_ORANGE_SWATCHES.map((item) => (
                  <div
                    key={item.shade}
                    className={`rounded-lg p-2.5 flex flex-col justify-between h-16 ${item.className}`}
                  >
                    <span className="text-[11px] font-semibold tabular-nums">{item.shade}</span>
                    <span className="text-[10px] font-mono opacity-90">{item.hex}</span>
                  </div>
                ))}
              </div>
            </div>
            <Separator />
            <div className="space-y-2">
              <Label>Stone Neutral (50, 100, 200, 900)</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {STONE_SWATCHES.map((item) => (
                  <div
                    key={item.shade}
                    className={`rounded-lg p-3 flex items-center justify-between ${item.className}`}
                  >
                    <span className="text-xs font-semibold tabular-nums">Stone {item.shade}</span>
                    <span className="text-[11px] font-mono opacity-80">{item.hex}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 3. Buttons & Actions */}
        <Card>
          <CardHeader>
            <CardTitle>3. Buttons &amp; Actions</CardTitle>
            <CardDescription>
              Seluruh varian dan ukuran komponen <code>Button</code> tanpa override ukuran/radius.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Varian Tombol</Label>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="default">Default / Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="link">Link Button</Button>
                <Button disabled>Disabled</Button>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <Label>Ukuran Tombol</Label>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm">Button sm</Button>
                <Button size="default">Button default</Button>
                <Button size="lg">Button lg</Button>
                <Button size="icon" variant="outline" aria-label="Icon Button">
                  <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 4. KPI / Metrics Cards */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              4. KPI / Metrics Cards
            </h2>
            <span className="text-xs text-muted-foreground">
              4 kartu statistik operasional dengan <code>tabular-nums</code>
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Total Unit
                </CardTitle>
                <Car className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums text-foreground">142</div>
                <div className="mt-2 flex items-center gap-2">
                  <Badge variant="success">+12%</Badge>
                  <span className="text-xs text-muted-foreground">dari bulan lalu</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Prospek Aktif
                </CardTitle>
                <Users className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums text-foreground">38</div>
                <div className="mt-2 flex items-center gap-2">
                  <Badge variant="info">+5 baru</Badge>
                  <span className="text-xs text-muted-foreground">hari ini</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  SPK Bulan Ini
                </CardTitle>
                <FileCheck2 className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums text-foreground">24</div>
                <div className="mt-2 flex items-center gap-2">
                  <Badge variant="warning">80% target</Badge>
                  <span className="text-xs text-muted-foreground">dari 30 SPK</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Pendapatan
                </CardTitle>
                <Wallet className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tabular-nums text-foreground">
                  Rp 14,8 M
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Badge variant="success">
                    <TrendingUp className="h-3 w-3 mr-1" strokeWidth={1.75} />
                    +18,4%
                  </Badge>
                  <span className="text-xs text-muted-foreground">YoY</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* 5. Form Controls & Filter Toolbar */}
        <Card>
          <CardHeader>
            <CardTitle>5. Form Controls &amp; Filter Toolbar</CardTitle>
            <CardDescription>
              Toolbar pencarian + filter status + reset, serta kontrol input, select, date picker,
              kalender, checkbox, switch, dan textarea.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Filter Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 rounded-lg bg-stone-50 border border-stone-200">
              <div className="relative flex-1">
                <Search
                  className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.75}
                />
                <Input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari kode unit atau model kendaraan..."
                  className="pl-9"
                />
              </div>
              <div className="w-full sm:w-48">
                <Select
                  value={statusFilter}
                  onValueChange={(value) => {
                    setStatusFilter(value);
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger>
                    <div className="flex items-center gap-2 truncate">
                      <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                      <SelectValue placeholder="Filter status" />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Status</SelectItem>
                    <SelectItem value="available">Tersedia</SelectItem>
                    <SelectItem value="booked">Booked</SelectItem>
                    <SelectItem value="sold">Terjual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {isFiltered && (
                <Button variant="outline" onClick={handleResetFilters}>
                  <RotateCcw className="h-4 w-4 mr-2" strokeWidth={1.75} />
                  Reset Filter
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label htmlFor="sot-input">Input Teks Normal</Label>
                <Input id="sot-input" placeholder="Ketik nama customer..." />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sot-select">Select Dropdown</Label>
                <Select defaultValue="available">
                  <SelectTrigger id="sot-select">
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Tersedia</SelectItem>
                    <SelectItem value="booked">Booked</SelectItem>
                    <SelectItem value="sold">Terjual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Date Picker</Label>
                <DatePicker
                  value={selectedDate}
                  onChange={setSelectedDate}
                  placeholder="Pilih tanggal"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div className="lg:col-span-2 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="sot-textarea">Textarea</Label>
                  <Textarea id="sot-textarea" placeholder="Catatan tambahan kendaraan..." />
                </div>
                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="sot-check"
                      checked={checkboxChecked}
                      onCheckedChange={(v) => setCheckboxChecked(Boolean(v))}
                    />
                    <Label htmlFor="sot-check">Setujui syarat &amp; ketentuan</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="sot-switch"
                      checked={switchChecked}
                      onCheckedChange={setSwitchChecked}
                    />
                    <Label htmlFor="sot-switch">Aktifkan notifikasi otomatis</Label>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Calendar Inline</Label>
                <div className="border border-stone-200 rounded-lg inline-block">
                  <Calendar selected={calendarDate} onSelect={setCalendarDate} />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 6. Feedback, Status & Toast */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>6. Feedback, Badges, Avatar &amp; Popover</CardTitle>
              <CardDescription>
                Seluruh varian status <code>Badge</code>, <code>Avatar</code>, <code>Tooltip</code>,
                dan <code>Popover</code>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="default">Primary</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="outline">Outline</Badge>
                <Badge variant="destructive">Destructive</Badge>
                <Badge variant="success">Lunas</Badge>
                <Badge variant="warning">Pending</Badge>
                <Badge variant="danger">Batal</Badge>
                <Badge variant="info">Proses</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                      AD
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-semibold text-foreground">System Administrator</p>
                    <p className="text-xs text-muted-foreground">admin@automobil.id</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm">
                        Popover
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-64 text-xs text-muted-foreground">
                      Informasi tambahan ringkas tanpa mengganggu alur kerja.
                    </PopoverContent>
                  </Popover>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="secondary" size="sm">
                        Tooltip
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Tooltip standar sistem</TooltipContent>
                  </Tooltip>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Alerts &amp; Simulasi Toast Inline</CardTitle>
              <CardDescription>
                Umpan balik sistem menggunakan <code>Alert</code> dan notifikasi toast inline.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <Info className="h-4 w-4" strokeWidth={1.75} />
                <AlertTitle>Informasi Sistem</AlertTitle>
                <AlertDescription>
                  Seluruh komponen menggunakan token semantik Light-Mode Only.
                </AlertDescription>
              </Alert>
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" strokeWidth={1.75} />
                <AlertTitle>Perhatian</AlertTitle>
                <AlertDescription>
                  Pastikan data nomor rangka sudah diverifikasi sebelum cetak SPK.
                </AlertDescription>
              </Alert>

              {toastVisible ? (
                <div
                  role="status"
                  className="flex items-center justify-between gap-3 rounded-lg border border-flush-orange-200 bg-flush-orange-50/70 px-3.5 py-2.5 text-xs text-flush-orange-900"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-flush-orange-600 shrink-0" strokeWidth={1.75} />
                    <span>
                      <strong className="font-semibold">Toast:</strong> Data unit berhasil disimpan
                      ke antrean showroom.
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setToastVisible(false)}
                    aria-label="Tutup toast"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} />
                  </Button>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={() => setToastVisible(true)}>
                  <Bell className="h-4 w-4 mr-2" strokeWidth={1.75} />
                  Tampilkan Simulasi Toast
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* 7. Data Visualization & Kanban */}
        <Card>
          <CardHeader>
            <CardTitle>7. Data Visualization &amp; Kanban Pipeline</CardTitle>
            <CardDescription>
              Progress bar target penjualan bulanan (<code>tabular-nums</code>) dan pola kartu
              Kanban Pipeline prospek.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Progress Bar Target Penjualan */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-stone-200 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">Target Penjualan Unit Q4</span>
                  <span className="font-semibold tabular-nums text-flush-orange-700">
                    24 / 30 Unit (80%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-stone-100 overflow-hidden">
                  <div className="h-full w-4/5 rounded-full bg-flush-orange-600" />
                </div>
              </div>
              <div className="rounded-lg border border-stone-200 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">Realisasi Omzet Bulanan</span>
                  <span className="font-semibold tabular-nums text-emerald-700">
                    Rp 14,8M / Rp 16M (92%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-stone-100 overflow-hidden">
                  <div className="h-full w-[92%] rounded-full bg-emerald-600" />
                </div>
              </div>
            </div>

            <Separator />

            {/* Kanban Pipeline */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {KANBAN_COLUMNS.map((col) => (
                <div
                  key={col.title}
                  className="rounded-lg bg-stone-50 border border-stone-200 p-3 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">{col.title}</span>
                    <Badge variant={col.badgeVariant}>{col.count}</Badge>
                  </div>
                  <div className="space-y-2.5">
                    {col.cards.map((card) => (
                      <div
                        key={card.name}
                        className="rounded-lg bg-white border border-stone-200 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-foreground truncate">
                            {card.name}
                          </span>
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="text-[10px] bg-flush-orange-100 text-flush-orange-800 font-semibold">
                              {card.assignee}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                        <p className="text-xs text-muted-foreground truncate" title={card.vehicle}>
                          {card.vehicle}
                        </p>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-xs font-semibold tabular-nums text-foreground">
                            {card.budget}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 8. Data Table & Pagination + 10. Empty & Loading State */}
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle>8. Data Table, Pagination &amp; 10. DataView States</CardTitle>
              <CardDescription>
                Tabel comfortable density (<code>h-12</code>, <code>tabular-nums</code>),{' '}
                <code>DropdownMenu</code> aksi baris, <code>Pagination</code> sejajar di footer, dan
                simulasi state Loading / Empty.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={dataViewState === 'populated' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDataViewState('populated')}
              >
                Populated
              </Button>
              <Button
                variant={dataViewState === 'loading' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDataViewState('loading')}
              >
                Loading
              </Button>
              <Button
                variant={dataViewState === 'empty' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDataViewState('empty')}
              >
                Empty
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {dataViewState === 'loading' ? (
              <div className="py-10 space-y-4">
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
                  <span>Memuat data inventaris kendaraan...</span>
                </div>
                <div className="space-y-2.5">
                  <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
                  <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
                </div>
              </div>
            ) : dataViewState === 'empty' || paginatedVehicles.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
                  <FolderOpen className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">Belum ada unit ditemukan</p>
                  <p className="text-xs text-muted-foreground">
                    Ubah filter pencarian atau tambahkan unit kendaraan baru ke katalog.
                  </p>
                </div>
                <div className="pt-1 flex items-center justify-center gap-2">
                  {isFiltered && (
                    <Button variant="outline" size="sm" onClick={handleResetFilters}>
                      Reset Filter
                    </Button>
                  )}
                  <Button size="sm" onClick={() => setDataViewState('populated')}>
                    <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                    Tampilkan Data Contoh
                  </Button>
                </div>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="h-12">
                    <TableHead>Kode Unit</TableHead>
                    <TableHead>Model Kendaraan</TableHead>
                    <TableHead>Catatan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Harga OTR</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedVehicles.map((row) => (
                    <TableRow key={row.code} className="h-12">
                      <TableCell className="font-mono text-xs tabular-nums whitespace-nowrap">
                        {row.code}
                      </TableCell>
                      <TableCell className="font-medium max-w-[220px]">
                        <div className="flex items-center gap-2">
                          <Car
                            className="h-4 w-4 text-muted-foreground shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="truncate" title={row.model}>
                            {row.model}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[200px]">
                        <span className="block truncate" title={row.note}>
                          {row.note}
                        </span>
                      </TableCell>
                      <TableCell>
                        {row.status === 'available' && <Badge variant="success">Tersedia</Badge>}
                        {row.status === 'booked' && <Badge variant="warning">Booked</Badge>}
                        {row.status === 'sold' && <Badge variant="secondary">Terjual</Badge>}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums whitespace-nowrap">
                        {row.price}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="Menu aksi">
                              <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem className="flex items-center justify-between gap-4">
                              <span>Lihat Detail</span>
                              <Eye className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </DropdownMenuItem>
                            <DropdownMenuItem className="flex items-center justify-between gap-4">
                              <span>Edit Unit</span>
                              <Pencil className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="flex items-center justify-between gap-4 text-destructive">
                              <span>Hapus</span>
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground tabular-nums">
              Menampilkan {dataViewState === 'populated' ? paginatedVehicles.length : 0} dari{' '}
              {filteredVehicles.length} unit (Halaman {safePage}/{totalPages})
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
        </Card>

        {/* 9. Navigation & Overlays */}
        <Card>
          <CardHeader>
            <CardTitle>9. Navigation &amp; Overlays</CardTitle>
            <CardDescription>
              <code>Tabs</code>, <code>Separator</code>, <code>Dialog</code>, dan{' '}
              <strong>Drawer / Slide-over</strong> interaktif.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Tabs defaultValue="ringkasan">
              <TabsList>
                <TabsTrigger value="ringkasan">Ringkasan</TabsTrigger>
                <TabsTrigger value="spesifikasi">Spesifikasi</TabsTrigger>
                <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
              </TabsList>
              <TabsContent value="ringkasan" className="pt-4 text-sm text-muted-foreground">
                Konten ringkasan unit kendaraan dengan jarak yang nyaman.
              </TabsContent>
              <TabsContent value="spesifikasi" className="pt-4 text-sm text-muted-foreground">
                Detail spesifikasi mesin, transmisi, dan fitur keselamatan.
              </TabsContent>
              <TabsContent value="riwayat" className="pt-4 text-sm text-muted-foreground">
                Catatan inspeksi dan servis berkala.
              </TabsContent>
            </Tabs>

            <Separator />

            <div className="flex flex-wrap items-center gap-3">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline">Buka Dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Konfirmasi Tindakan</DialogTitle>
                    <DialogDescription>
                      Dialog ini menggunakan <code>rounded-xl</code> dan border{' '}
                      <code>stone-200</code>.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="outline">Batal</Button>
                    <Button>Simpan Perubahan</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Button variant="outline" onClick={() => setDrawerOpen(true)}>
                <PanelRightOpen className="h-4 w-4 mr-2" strokeWidth={1.75} />
                Buka Drawer Slide-over
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Slide-over Drawer (only rendered when open) */}
      {drawerOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 flex justify-end">
            <div
              className="fixed inset-0 bg-stone-900/40 backdrop-blur-[1px]"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Detail Drawer"
              className="relative z-10 w-full max-w-md bg-white h-full border-l border-stone-200 shadow-xl flex flex-col justify-between"
            >
              <div className="flex items-center justify-between p-4 border-b border-stone-200">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Detail Unit Slide-over</h3>
                  <p className="text-xs text-muted-foreground">Panel inspeksi cepat showroom</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup drawer"
                  className="h-11 w-11 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-stone-100 transition-colors"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </div>

              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <div className="rounded-lg bg-stone-50 border border-stone-200 p-4 space-y-1">
                  <span className="font-mono text-xs text-muted-foreground">UNT-2026-001</span>
                  <p className="text-sm font-semibold text-foreground">
                    Toyota Innova Zenix Q HV Modellista TSS
                  </p>
                  <p className="text-sm font-semibold tabular-nums text-flush-orange-700">
                    Rp 625.000.000
                  </p>
                </div>
                <div className="space-y-2 text-xs text-muted-foreground">
                  <p>Status inspeksi 150 titik selesai dengan hasil Grade A.</p>
                  <p>Dokumen BPKB, STNK, dan faktur pembelian tersedia lengkap.</p>
                </div>
              </div>

              <div className="p-4 border-t border-stone-200 flex items-center justify-end gap-3">
                <Button variant="outline" onClick={() => setDrawerOpen(false)}>
                  Tutup
                </Button>
                <Button onClick={() => setDrawerOpen(false)}>Konfirmasi</Button>
              </div>
            </aside>
          </div>,
          document.body
        )}
    </TooltipProvider>
  );
};
