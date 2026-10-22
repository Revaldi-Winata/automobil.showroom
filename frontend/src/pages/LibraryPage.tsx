import React, { useState } from 'react';
import {
  Component,
  Copy,
  Check,
  Code2,
  Layers,
  Sparkles,
  SlidersHorizontal,
  Plus,
  CarFront,
  KeyRound,
  Store,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  Calendar,
  CreditCard,
  Building2,
  Wallet,
  Fuel,
  Gauge,
  ShieldCheck,
  TrendingUp,
  MoreVertical,
  Edit,
  Trash2,
  FileText,
  User,
  Wrench,
  Search,
} from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';

// Shadcn UI Components
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Card, CardTitle } from '../components/ui/card';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../components/ui/dialog';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from '../components/ui/alert-dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs';
import { Skeleton } from '../components/ui/skeleton';
import { Separator } from '../components/ui/separator';
import { Checkbox } from '../components/ui/checkbox';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { Textarea } from '../components/ui/textarea';
import { Slider } from '../components/ui/slider';
import { Progress } from '../components/ui/progress';
import { Alert, AlertTitle, AlertDescription } from '../components/ui/alert';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '../components/ui/dropdown-menu';
import { Avatar } from '../components/ui/avatar';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '../components/ui/sheet';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '../components/ui/accordion';
import { Tooltip } from '../components/ui/tooltip';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../components/ui/breadcrumb';

interface ToastItem {
  id: string;
  message: string;
  type?: 'success' | 'info' | 'warning';
}

export const LibraryPage: React.FC = () => {
  // Toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const showToast = (message: string, type: 'success' | 'info' | 'warning' = 'info') => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  // Copy code handler
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyToClipboard = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    showToast(`Kode ${id} berhasil disalin ke clipboard!`, 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Interactive Form States
  const [selectedBranch, setSelectedBranch] = useState('BSD Flagship Hub');
  const [selectedFuel, setSelectedFuel] = useState('EV Battery (100% Electric)');
  const [isReadySwitch, setIsReadySwitch] = useState(true);
  const [isWarrantySwitch, setIsWarrantySwitch] = useState(true);
  const [quoteNotes, setQuoteNotes] = useState('Diskon OTR Rp 15.000.000 disetujui untuk booking minggu ini.');
  const [dpSlider, setDpSlider] = useState(25);
  const [tenureSlider, setTenureSlider] = useState(36);
  const [paymentMethod, setPaymentMethod] = useState('leasing');
  const [progressValue, setProgressValue] = useState(65);

  // Modals & Drawers States
  const [isDemoDialogOpen, setIsDemoDialogOpen] = useState(false);
  const [isDemoAlertOpen, setIsDemoAlertOpen] = useState(false);
  const [isDemoSheetOpen, setIsDemoSheetOpen] = useState(false);

  // Shimmer state
  const [isShimmering, setIsShimmering] = useState(false);
  const triggerShimmer = () => {
    setIsShimmering(true);
    setTimeout(() => setIsShimmering(false), 900);
  };

  // Financing calculation demo
  const vehiclePrice = 850000000;
  const dpAmount = (vehiclePrice * dpSlider) / 100;
  const loanPrincipal = vehiclePrice - dpAmount;
  const monthlyRate = 0.065 / 12;
  const monthlyInstallment = Math.round(
    (loanPrincipal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -tenureSlider))
  );

  return (
    <DashboardLayout>
      {/* Top Breadcrumb Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1 pb-1">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/dashboard">Ruang Kerja</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="/dashboard">Sistem & Desain</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Library UI/UX Catalog</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-2 py-0.5 rounded-[6px]">
            ● 36 / 36 Standardized UI Components
          </span>
        </div>
      </div>
      {/* ===================================================================== */}
      {/* 1. HERO BANNER: LIBRARY UI/UX CATALOG                                 */}
      {/* ===================================================================== */}
      <section className="space-y-4">
        <Card className="p-6 rounded-[24px] bg-gradient-to-r from-zinc-900 to-zinc-800 dark:from-zinc-900 dark:to-zinc-950 text-white border-zinc-800 shadow-tinted-lg relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-1 rounded-[8px] text-[10px] font-mono uppercase tracking-wider font-bold bg-white/10 text-zinc-300 border border-white/10">
                  Design Contract v3.1.0
                </span>
                <span className="px-2.5 py-1 rounded-[8px] text-[10px] font-mono uppercase tracking-wider font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  24 Live Primitives
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Library UI/UX · Enterprise Component Hub
              </h1>
              <p className="text-xs text-zinc-400 mt-1.5 max-w-2xl leading-relaxed">
                Katalog komponen desain resmi AutoMobil IMS. Dibangun berbasis matematika 8pt Grid,
                skala tipografi 1.250, palet monokrom taktil, dan standar shadcn/ui. Setiap komponen
                berfungsi nyata dan siap di-copy-paste langsung saat mengembangkan antarmuka.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={triggerShimmer}
                className="rounded-[12px] text-xs font-semibold gap-2 shadow-tinted-sm bg-white/10 text-white hover:bg-white/20 border-white/10 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Tes Animasi Shimmer</span>
              </Button>
            </div>
          </div>
        </Card>
      </section>

      {/* ===================================================================== */}
      {/* 2. CATEGORIZED COMPONENT TABS                                         */}
      {/* ===================================================================== */}
      <Tabs defaultValue="all" className="space-y-6">
        <TabsList className="p-1 rounded-[14px] bg-zinc-200 dark:bg-zinc-800 w-full sm:w-auto flex flex-wrap gap-1">
          <TabsTrigger value="all" className="rounded-[10px] text-xs font-semibold px-3 py-1.5">
            Semua Komponen
          </TabsTrigger>
          <TabsTrigger value="tokens" className="rounded-[10px] text-xs font-semibold px-3 py-1.5">
            Tokens & Rules
          </TabsTrigger>
          <TabsTrigger value="forms" className="rounded-[10px] text-xs font-semibold px-3 py-1.5">
            Form Controls & Inputs
          </TabsTrigger>
          <TabsTrigger value="overlays" className="rounded-[10px] text-xs font-semibold px-3 py-1.5">
            Modals, Drawers & Overlays
          </TabsTrigger>
          <TabsTrigger value="display" className="rounded-[10px] text-xs font-semibold px-3 py-1.5">
            Data Display & Navigation
          </TabsTrigger>
          <TabsTrigger value="kpis" className="rounded-[10px] text-xs font-semibold px-3 py-1.5">
            Dealership KPIs
          </TabsTrigger>
        </TabsList>

        {/* =================================================================== */}
        {/* TAB CONTENT: ALL OR FILTERED                                        */}
        {/* =================================================================== */}

        {/* ------------------------------------------------------------------- */}
        {/* SEKSI A: DESIGN TOKENS & PSYCHOLOGY BADGES                          */}
        {/* ------------------------------------------------------------------- */}
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                Seksi 01
              </span>
              <h2 className="text-base sm:text-lg font-bold">Design Tokens & Psychology Badges</h2>
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">Monochrome + 8pt System</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <Card className="p-4 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold">Background</span>
                <span className="text-[11px] font-mono text-zinc-500">#F1F2F4</span>
              </div>
              <div className="h-6 rounded-[10px] bg-canvas dark:bg-canvas-dark border border-zinc-300 dark:border-zinc-700" />
            </Card>

            <Card className="p-4 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold">Card Surface</span>
                <span className="text-[11px] font-mono text-zinc-500">#F8F9FA</span>
              </div>
              <div className="h-6 rounded-[10px] bg-surface dark:bg-surface-dark border border-zinc-300 dark:border-zinc-700" />
            </Card>

            <Card className="p-4 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold">Structural Border</span>
                <span className="text-[11px] font-mono text-zinc-500">#E4E4E7</span>
              </div>
              <div className="h-6 rounded-[10px] bg-zinc-200 dark:bg-zinc-800" />
            </Card>

            <Card className="p-4 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold">Interactive CTA</span>
                <span className="text-[11px] font-mono text-zinc-500">#141517</span>
              </div>
              <div className="h-6 rounded-[10px] bg-[#141517] dark:bg-white" />
            </Card>

            <Card className="p-4 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm col-span-2 sm:col-span-1">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold">Semantic Accent</span>
                <span className="text-[11px] font-mono text-zinc-500">#10B981</span>
              </div>
              <div className="h-6 rounded-[10px] bg-emerald-500" />
            </Card>
          </div>

          {/* Psychology Badges Live Row */}
          <Card className="p-5 rounded-[20px] space-y-3.5 shadow-tinted-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold">Status Psychology Badges (`psych-badge-*`)</h3>
                <p className="text-[11px] text-zinc-500">
                  Lencana terkalibrasi rasio kontras WCAG AAA untuk status unit kendaraan dan transaksi.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  copyToClipboard(
                    'BadgeVariants',
                    `<Badge variant="positive" className="text-[11px] font-mono">Showroom Ready</Badge>\n<Badge variant="warning" className="text-[11px] font-mono">Hold DP (24h)</Badge>\n<Badge variant="destructive" className="text-[11px] font-mono">Unit Reserved</Badge>`
                  )
                }
                className="rounded-[10px] text-[11px] h-8 gap-1.5"
              >
                {copiedId === 'BadgeVariants' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Salin Kode</span>
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="positive" className="text-[11px] font-mono px-3 py-1">
                Showroom Ready · 78 Slots
              </Badge>
              <Badge variant="warning" className="text-[11px] font-mono px-3 py-1">
                Hold DP Grace Period (24h)
              </Badge>
              <Badge variant="destructive" className="text-[11px] font-mono px-3 py-1">
                Unit Reserved · SPK #8821
              </Badge>
              <Badge variant="secondary" className="rounded-[8px] text-[11px] font-mono px-3 py-1">
                PDI In Bay · Inspection Bay 04
              </Badge>
              <Badge variant="outline" className="rounded-[8px] text-[11px] font-mono px-3 py-1">
                Transferred to Bandung Hub
              </Badge>
            </div>
          </Card>
        </div>

        {/* ------------------------------------------------------------------- */}
        {/* SEKSI B: FORM CONTROLS & INPUT PRIMITIVES                           */}
        {/* ------------------------------------------------------------------- */}
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                Seksi 02
              </span>
              <h2 className="text-base sm:text-lg font-bold">Form Controls, Selects & Sliders</h2>
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">Inputs · Select · Switch · Sliders</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Select, Switch & Radio Group Card */}
            <Card className="p-6 rounded-[24px] space-y-5 shadow-tinted-sm">
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold">Select Dropdown & Switch Toggles</h3>
                  <p className="text-[11px] text-zinc-500">Komponen pilihan opsi cabang, bahan bakar, dan switch aktif.</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    copyToClipboard(
                      'SelectSwitch',
                      `<Select value={selectedBranch} onValueChange={setSelectedBranch}>\n  <SelectTrigger><SelectValue /></SelectTrigger>\n  <SelectContent>\n    <SelectItem value="BSD Flagship">BSD Flagship</SelectItem>\n  </SelectContent>\n</Select>\n<Switch checked={isReady} onCheckedChange={setIsReady} />`
                    )
                  }
                  className="rounded-[10px] text-[11px] h-8 gap-1.5"
                >
                  {copiedId === 'SelectSwitch' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Salin Kode</span>
                </Button>
              </div>

              {/* Select: Cabang Showroom */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Cabang Showroom (Select Dropdown):</Label>
                <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                  <SelectTrigger className="rounded-[12px]">
                    <SelectValue placeholder="Pilih cabang dealer" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BSD Flagship Hub">BSD Flagship Hub (Tangerang)</SelectItem>
                    <SelectItem value="SCBD Gallery Center">SCBD Gallery Center (Jakarta)</SelectItem>
                    <SelectItem value="PIK 2 Waterfront Hub">PIK 2 Waterfront Hub</SelectItem>
                    <SelectItem value="Surabaya West Hub">Surabaya West Hub</SelectItem>
                    <SelectItem value="Bandung Dago Gallery">Bandung Dago Gallery</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[10px] font-mono text-zinc-400">Terpilih: {selectedBranch}</p>
              </div>

              {/* Select: Jenis Bahan Bakar */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Kategori Penggerak / Propulsi:</Label>
                <Select value={selectedFuel} onValueChange={setSelectedFuel}>
                  <SelectTrigger className="rounded-[12px]">
                    <SelectValue placeholder="Pilih penggerak" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EV Battery (100% Electric)">EV Battery (100% Electric)</SelectItem>
                    <SelectItem value="Plug-in Hybrid (PHEV)">Plug-in Hybrid (PHEV)</SelectItem>
                    <SelectItem value="Mild Hybrid Turbo (MHEV)">Mild Hybrid Turbo (MHEV)</SelectItem>
                    <SelectItem value="Twin-Turbo Bensin ICE">Twin-Turbo Bensin ICE</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Toggles (Switches) */}
              <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-xs font-semibold block cursor-pointer">Status Siap Showroom (PDI Cleared)</Label>
                    <span className="text-[11px] text-zinc-500">Unit lulus inspeksi dan siap serah terima walk-in.</span>
                  </div>
                  <Switch checked={isReadySwitch} onCheckedChange={setIsReadySwitch} />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-xs font-semibold block cursor-pointer">Aktivasi Garansi Resmi 3 Tahun</Label>
                    <span className="text-[11px] text-zinc-500">Garansi 100.000 KM otomatis terbit saat serah terima.</span>
                  </div>
                  <Switch checked={isWarrantySwitch} onCheckedChange={setIsWarrantySwitch} />
                </div>
              </div>

              {/* Radio Group: Metode Pembayaran */}
              <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <Label className="text-xs font-semibold">Metode Pembayaran Transaksi:</Label>
                <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="grid grid-cols-3 gap-2.5">
                  <div
                    onClick={() => setPaymentMethod('cash')}
                    className={`p-3 rounded-[12px] border cursor-pointer transition flex flex-col items-center justify-center gap-1.5 ${
                      paymentMethod === 'cash'
                        ? 'border-zinc-950 dark:border-white bg-zinc-100 dark:bg-zinc-800 font-bold'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                    }`}
                  >
                    <Wallet className="w-4 h-4 text-zinc-500" />
                    <span className="text-[11px]">Cash Keras</span>
                  </div>

                  <div
                    onClick={() => setPaymentMethod('transfer')}
                    className={`p-3 rounded-[12px] border cursor-pointer transition flex flex-col items-center justify-center gap-1.5 ${
                      paymentMethod === 'transfer'
                        ? 'border-zinc-950 dark:border-white bg-zinc-100 dark:bg-zinc-800 font-bold'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                    }`}
                  >
                    <Building2 className="w-4 h-4 text-zinc-500" />
                    <span className="text-[11px]">Transfer Kasir</span>
                  </div>

                  <div
                    onClick={() => setPaymentMethod('leasing')}
                    className={`p-3 rounded-[12px] border cursor-pointer transition flex flex-col items-center justify-center gap-1.5 ${
                      paymentMethod === 'leasing'
                        ? 'border-zinc-950 dark:border-white bg-zinc-100 dark:bg-zinc-800 font-bold'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-zinc-500" />
                    <span className="text-[11px]">Leasing Mitra</span>
                  </div>
                </RadioGroup>
              </div>
            </Card>

            {/* 2. Interactive Financing Slider & Textarea Card */}
            <Card className="p-6 rounded-[24px] space-y-5 shadow-tinted-sm">
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold">Kalkulator Kredit & Slider Interaktif</h3>
                  <p className="text-[11px] text-zinc-500">Perhitungan simulasi uang muka, tenor cicilan, dan catatan SPK.</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    copyToClipboard(
                      'SliderCalculator',
                      `<Slider value={dpPercent} min={10} max={60} step={5} onValueChange={setDpPercent} />\n<Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />`
                    )
                  }
                  className="rounded-[10px] text-[11px] h-8 gap-1.5"
                >
                  {copiedId === 'SliderCalculator' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Salin Kode</span>
                </Button>
              </div>

              {/* Slider 1: Uang Muka (DP) */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-zinc-700 dark:text-zinc-300">Persentase Uang Muka (DP):</span>
                  <span className="font-mono font-bold px-2 py-0.5 rounded-[8px] bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white">
                    {dpSlider}% (Rp {dpAmount.toLocaleString('id-ID')})
                  </span>
                </div>
                <Slider value={dpSlider} min={15} max={60} step={5} onValueChange={setDpSlider} />
              </div>

              {/* Slider 2: Tenor Cicilan */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-zinc-700 dark:text-zinc-300">Tenor Pembiayaan:</span>
                  <span className="font-mono font-bold px-2 py-0.5 rounded-[8px] bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white">
                    {tenureSlider} Bulan ({tenureSlider / 12} Tahun)
                  </span>
                </div>
                <Slider value={tenureSlider} min={12} max={60} step={12} onValueChange={setTenureSlider} />
              </div>

              {/* Kalkulasi Box */}
              <div className="p-3.5 rounded-[16px] bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-500">Estimasi Cicilan per Bulan:</span>
                  <span className="font-mono font-bold text-emerald-500">
                    Rp {monthlyInstallment.toLocaleString('id-ID')} / bln
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-500">Pokok Hutang Pembiayaan:</span>
                  <span className="font-mono text-zinc-700 dark:text-zinc-300">
                    Rp {loanPrincipal.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {/* Textarea: Catatan Negosiasi */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Catatan Negosiasi / Syarat Khusus (Textarea):</Label>
                <Textarea
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  placeholder="Masukkan catatan negosiasi SPK atau hasil inspeksi..."
                  className="rounded-[12px] h-20"
                />
              </div>
            </Card>
          </div>
        </div>

        {/* ------------------------------------------------------------------- */}
        {/* SEKSI C: MODALS, DRAWERS, OVERLAYS & ALERTS                         */}
        {/* ------------------------------------------------------------------- */}
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                Seksi 03
              </span>
              <h2 className="text-base sm:text-lg font-bold">Modals, Drawers & Action Overlays</h2>
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">Dialog · AlertDialog · Sheet · Tooltip</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Dialog Demo Button */}
            <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-4 shadow-tinted-sm">
              <div>
                <h3 className="text-xs font-bold mb-1">Standard Modal Dialog</h3>
                <p className="text-[11px] text-zinc-500">Modal terpusat `rounded-[24px]` untuk input data baru.</p>
              </div>
              <Button
                size="sm"
                onClick={() => setIsDemoDialogOpen(true)}
                className="w-full rounded-[12px] text-xs font-semibold shadow-tinted-sm cursor-pointer"
              >
                Buka Dialog Unit
              </Button>
            </Card>

            {/* 2. AlertDialog Demo Button */}
            <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-4 shadow-tinted-sm">
              <div>
                <h3 className="text-xs font-bold mb-1">Alert Confirmation Dialog</h3>
                <p className="text-[11px] text-zinc-500">Proteksi aksi destruktif pembatalan order atau penghapusan.</p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setIsDemoAlertOpen(true)}
                className="w-full rounded-[12px] text-xs font-semibold cursor-pointer"
              >
                Uji Batal Booking
              </Button>
            </Card>

            {/* 3. Sheet Drawer Demo Button */}
            <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-4 shadow-tinted-sm">
              <div>
                <h3 className="text-xs font-bold mb-1">Slide-Over Side Drawer</h3>
                <p className="text-[11px] text-zinc-500">Panel samping kanan untuk rincian unit & chat asisten AI.</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsDemoSheetOpen(true)}
                className="w-full rounded-[12px] text-xs font-semibold cursor-pointer"
              >
                Buka Drawer Rincian
              </Button>
            </Card>

            {/* 4. Dropdown Menu & Tooltip Demo */}
            <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-4 shadow-tinted-sm">
              <div>
                <h3 className="text-xs font-bold mb-1">Action Dropdown & Tooltip</h3>
                <p className="text-[11px] text-zinc-500">Aksi baris tabel dan helper teks mengambang saat hover.</p>
              </div>
              <div className="flex items-center gap-3">
                <Tooltip content="Nomor Rangka Kendaraan Global Terverifikasi">
                  <Badge variant="outline" className="rounded-[8px] text-[11px] font-mono cursor-help">
                    VIN Helper?
                  </Badge>
                </Tooltip>

                <DropdownMenu>
                  <DropdownMenuTrigger className="p-2 rounded-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer">
                    <MoreVertical className="w-4 h-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="right">
                    <DropdownMenuItem onClick={() => showToast('Membuka rincian spesifikasi unit', 'info')}>
                      <FileText className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Lihat Rincian OTR</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => showToast('Membuka formulir penawaran', 'info')}>
                      <Edit className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Ubah Penawaran</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      destructive
                      onClick={() => showToast('Unit dihapus dari inventaris showroom', 'warning')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus dari Inventaris</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </Card>
          </div>

          {/* Alert Callouts 4 Varian */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Alert variant="info">
              <AlertTitle>Sinkronisasi Telemetri</AlertTitle>
              <AlertDescription>Stok 5 cabang dealer otomatis sinkron setiap 30 detik.</AlertDescription>
            </Alert>

            <Alert variant="success">
              <AlertTitle>SPK Terkonfirmasi</AlertTitle>
              <AlertDescription>Booking fee Rp 10.000.000 telah diverifikasi kasir.</AlertDescription>
            </Alert>

            <Alert variant="warning">
              <AlertTitle>Batas Grace Period</AlertTitle>
              <AlertDescription>Unit VIN-8814 akan kedaluwarsa dalam 4 jam tanpa verifikasi.</AlertDescription>
            </Alert>

            <Alert variant="destructive">
              <AlertTitle>Stok Kritis Gudang</AlertTitle>
              <AlertDescription>Kampas rem depan tersisa 2 set di bawah ambang batas minimum.</AlertDescription>
            </Alert>
          </div>
        </div>

        {/* ------------------------------------------------------------------- */}
        {/* SEKSI D: DATA DISPLAY, ACCORDION & PROGRESS                         */}
        {/* ------------------------------------------------------------------- */}
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                Seksi 04
              </span>
              <h2 className="text-base sm:text-lg font-bold">Data Display, Accordions & Progress</h2>
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">Progress · Accordion · Avatar</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Accordion Specs */}
            <Card className="p-6 rounded-[24px] space-y-4 shadow-tinted-sm">
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold">Accordion Spesifikasi Kendaraan</h3>
                  <p className="text-[11px] text-zinc-500">Rincian teknis yang dapat diciutkan dan dibuka.</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    copyToClipboard(
                      'AccordionSnippet',
                      `<Accordion type="single">\n  <AccordionItem value="item-1">\n    <AccordionTrigger>Performa & Baterai</AccordionTrigger>\n    <AccordionContent>Motor Ganda 450 HP...</AccordionContent>\n  </AccordionItem>\n</Accordion>`
                    )
                  }
                  className="rounded-[10px] text-[11px] h-8 gap-1.5"
                >
                  {copiedId === 'AccordionSnippet' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Salin Kode</span>
                </Button>
              </div>

              <Accordion type="single" defaultValue="perf">
                <AccordionItem value="perf">
                  <AccordionTrigger>Performa Motor Listrik & Baterai</AccordionTrigger>
                  <AccordionContent>
                    Dual-motor all-wheel drive menghasilkan daya puncak 450 HP (335 kW) dengan torsi instan 640 Nm.
                    Baterai 82 kWh Liquid-Cooled Lithium NMC dengan jangkauan 520 KM WLTP sekali pengisian.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="dimensions">
                  <AccordionTrigger>Dimensi Fisik & Kapasitas Bagasi</AccordionTrigger>
                  <AccordionContent>
                    Panjang 4.885 mm, Lebar 1.890 mm, Tinggi 1.450 mm, Wheelbase 2.950 mm. Kapasitas bagasi belakang
                    540 Liter ditambah frunk depan 65 Liter.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="warranty">
                  <AccordionTrigger>Ketentuan Garansi & Purna Jual Resmi</AccordionTrigger>
                  <AccordionContent>
                    Garansi kendaraan penuh 3 Tahun atau 100.000 KM. Garansi baterai tegangan tinggi 8 Tahun atau
                    160.000 KM dengan retensi kapasitas minimal 70%.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </Card>

            {/* Progress & Avatar Showcase */}
            <Card className="p-6 rounded-[24px] space-y-5 shadow-tinted-sm">
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold">Progress Bars & Avatar Standard</h3>
                  <p className="text-[11px] text-zinc-500">Indikator pencapaian target dan representasi staf dealer.</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    copyToClipboard(
                      'ProgressAvatar',
                      `<Progress value={progress} />\n<Avatar fallback="RW" size="md" />`
                    )
                  }
                  className="rounded-[10px] text-[11px] h-8 gap-1.5"
                >
                  {copiedId === 'ProgressAvatar' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Salin Kode</span>
                </Button>
              </div>

              {/* Progress 1: Target SPK */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold">Target SPK Showroom Kuartal Ini:</span>
                  <span className="font-mono font-bold text-emerald-500">{progressValue}% (342/500 Unit)</span>
                </div>
                <Progress value={progressValue} indicatorClassName="bg-emerald-500" />
              </div>

              {/* Progress 2: PDI Inspection Bay */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold">Kapasitas Slot Stall Servis:</span>
                  <span className="font-mono font-bold text-amber-500">83% (10/12 Bays Aktif)</span>
                </div>
                <Progress value={83} indicatorClassName="bg-amber-500" />
              </div>

              {/* Avatars Row */}
              <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <Label className="text-xs font-semibold">Standard Avatars (Staf, Mekanik, Sales Lead):</Label>
                <div className="flex items-center gap-3">
                  <Avatar fallback="RW" size="lg" className="border-zinc-400" />
                  <div>
                    <p className="text-xs font-bold">Revaldi Winata</p>
                    <p className="text-[11px] font-mono text-zinc-400">Head of Showroom & Architect</p>
                  </div>
                  <Avatar fallback="FZ" size="md" className="ml-auto" />
                  <Avatar fallback="RY" size="sm" />
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* ------------------------------------------------------------------- */}
        {/* SEKSI E: DEALERSHIP KPIS & TELEMETRY COMPOSITES                     */}
        {/* ------------------------------------------------------------------- */}
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                Seksi 05
              </span>
              <h2 className="text-base sm:text-lg font-bold">Data-Dense Dealership KPIs & Telemetry</h2>
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">Revenue · SPK · Leases · Service</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1 */}
            <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                  Monthly Revenue
                </span>
                <span className="text-[10px] font-mono text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-[6px] border border-emerald-500/20">
                  +38% vs target
                </span>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono tracking-tight">€4,820,000</div>
                <div className="text-[11px] text-zinc-500 mt-1">Rp 82.4 Miliar OTR closing</div>
              </div>
              <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 w-[78%]" />
              </div>
            </Card>

            {/* KPI 2 */}
            <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                  SPK Bookings
                </span>
                <span className="text-[10px] font-mono text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-[6px] border border-emerald-500/20">
                  +14% this week
                </span>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono tracking-tight">342 Units</div>
                <div className="text-[11px] text-zinc-500 mt-1">280 Terbit, 62 Review</div>
              </div>
              <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-zinc-900 dark:bg-white w-[65%]" />
              </div>
            </Card>

            {/* KPI 3 */}
            <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                  Pending Leases
                </span>
                <span className="text-[10px] font-mono text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-[6px] border border-amber-500/20">
                  BCA / MTF / ACC
                </span>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono tracking-tight">48 Apps</div>
                <div className="text-[11px] text-zinc-500 mt-1">Verifikasi leasing aktif</div>
              </div>
              <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 w-[50%]" />
              </div>
            </Card>

            {/* KPI 4 */}
            <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                  Service Backlog
                </span>
                <span className="text-[10px] font-mono text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-[6px] border border-rose-500/20">
                  Over capacity
                </span>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono tracking-tight">12 Bays</div>
                <div className="text-[11px] text-zinc-500 mt-1">Antrean servis terjadwal</div>
              </div>
              <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-rose-500 w-[92%]" />
              </div>
            </Card>
          </div>
        </div>
      </Tabs>

      {/* ===================================================================== */}
      {/* DIALOG DEMO                                                           */}
      {/* ===================================================================== */}
      <Dialog open={isDemoDialogOpen} onOpenChange={setIsDemoDialogOpen}>
        <DialogContent onClose={() => setIsDemoDialogOpen(false)}>
          <DialogHeader>
            <DialogTitle>Registrasi Unit Showroom Baru</DialogTitle>
            <DialogDescription>
              Masukkan kode identitas VIN dan detail kendaraan untuk dialokasikan ke cabang.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Nomor Rangka (VIN Mask):</Label>
              <Input defaultValue="VIN-9944" className="font-mono text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Model Kendaraan:</Label>
              <Input defaultValue="Apex GT Electric Sedan" className="text-xs" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="secondary" size="sm" onClick={() => setIsDemoDialogOpen(false)}>
              Batal
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setIsDemoDialogOpen(false);
                showToast('Unit kendaraan berhasil didaftarkan!', 'success');
              }}
            >
              Simpan Unit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===================================================================== */}
      {/* ALERT DIALOG DEMO (DESTRUCTIVE ACTION)                                 */}
      {/* ===================================================================== */}
      <AlertDialog open={isDemoAlertOpen} onOpenChange={setIsDemoAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Batalkan Reservasi Booking Unit?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan melepaskan status soft-lock unit VIN-8814 kembali menjadi AVAILABLE di seluruh cabang showroom.
              Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsDemoAlertOpen(false)}>Kembali</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setIsDemoAlertOpen(false);
                showToast('Booking unit telah dibatalkan. Unit kembali AVAILABLE.', 'warning');
              }}
            >
              Ya, Batalkan Booking
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ===================================================================== */}
      {/* SHEET DRAWER DEMO                                                     */}
      {/* ===================================================================== */}
      <Sheet open={isDemoSheetOpen} onOpenChange={setIsDemoSheetOpen}>
        <SheetContent onClose={() => setIsDemoSheetOpen(false)}>
          <div>
            <SheetHeader>
              <SheetTitle>Apex GT Electric Sedan · Telemetry</SheetTitle>
              <SheetDescription>Rincian teknis unit, riwayat alokasi cabang, dan status PDI.</SheetDescription>
            </SheetHeader>
            <div className="space-y-4 py-5 text-xs">
              <div className="p-3 rounded-[12px] bg-zinc-100 dark:bg-zinc-800 space-y-1">
                <span className="text-[10px] font-mono text-zinc-400 block">KODE IDENTITAS VIN</span>
                <span className="font-mono font-bold text-sm">VIN-9920-EU-X</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between py-1 border-b border-zinc-200 dark:border-zinc-800">
                  <span className="text-zinc-500">Cabang Alokasi:</span>
                  <span className="font-semibold">BSD Flagship Hub</span>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-200 dark:border-zinc-800">
                  <span className="text-zinc-500">Kapasitas Baterai:</span>
                  <span className="font-mono font-semibold">82 kWh (520 KM)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-200 dark:border-zinc-800">
                  <span className="text-zinc-500">Harga OTR Resmi:</span>
                  <span className="font-mono font-bold text-emerald-500">Rp 1.420.000.000</span>
                </div>
              </div>
            </div>
          </div>
          <SheetFooter>
            <Button
              className="w-full"
              size="sm"
              onClick={() => {
                setIsDemoSheetOpen(false);
                showToast('Jadwal temu test drive berhasil diajukan!', 'success');
              }}
            >
              Ajukan Jadwal Test Drive
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* ===================================================================== */}
      {/* TOAST CONTAINER (BOTTOM)                                              */}
      {/* ===================================================================== */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto bg-[#141517] dark:bg-white text-white dark:text-[#141517] px-4 py-3 rounded-[14px] text-xs font-semibold shadow-tinted-lg flex items-center gap-2.5 animate-in slide-in-from-bottom-2 duration-200"
          >
            {toast.type === 'info' ? (
              <Info className="w-4 h-4 text-sky-400 dark:text-sky-600 shrink-0" />
            ) : toast.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-400 dark:text-amber-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
};

export default LibraryPage;
