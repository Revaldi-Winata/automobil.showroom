import React, { useState, useEffect, useRef } from 'react';
import {
  Palette,
  SlidersHorizontal,
  Plus,
  CarFront,
  KeyRound,
  ArrowRight,
  Car,
  Store,
  ChevronsUpDown,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  FileText,
  Wallet,
  Building2,
  CreditCard,
  Sparkles,
  ShieldCheck,
  Fuel,
  TrendingUp,
  LayoutGrid,
  List,
  Command as CommandIcon,
  Activity,
  FileCheck,
  UserCheck,
  Users,
  Wrench,
  Clock,
  Check,
  Shield,
  Zap,
  Calendar,
  QrCode,
  Layers,
} from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { DealershipCharts } from '../components/dashboard/DealershipCharts';
import { useLanguage } from '../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchDashboardSummary,
  fetchVehicles,
  createVehicle,
  updateVehicleStatus,
  DashboardSummaryData,
  BackendVehicle,
  FALLBACK_DASHBOARD_SUMMARY,
} from '../lib/api';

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
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Skeleton } from '../components/ui/skeleton';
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
import { Checkbox } from '../components/ui/checkbox';
import { Separator } from '../components/ui/separator';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../components/ui/breadcrumb';

// The 8 Newly Integrated Standardized Components
import { Combobox } from '../components/ui/combobox';
import { BadgeIndicator } from '../components/ui/badge-indicator';
import { ToggleGroup, ToggleGroupItem } from '../components/ui/toggle-group';
import { HoverCard } from '../components/ui/hover-card';
import { EmptyState } from '../components/ui/empty-state';
import { FileUpload } from '../components/ui/file-upload';
import { ScrollArea } from '../components/ui/scroll-area';
import { AspectRatio } from '../components/ui/aspect-ratio';
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
} from '../components/ui/command';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '../components/ui/pagination';
import { Timeline, TimelineStep } from '../components/ui/timeline';

export interface PdiCheckItem {
  id: string;
  label: string;
  category: 'Powertrain' | 'Chassis & Brakes' | 'Electronics' | 'Body & Paint' | 'Interior & Tech' | 'Documentation';
  passed: boolean;
  inspector: string;
}

export interface MutationLogItem {
  id: string;
  timestamp: string;
  fromLocation: string;
  toLocation: string;
  dispatcher: string;
  status: 'Delivered' | 'In Transit' | 'Staged';
  notes: string;
}

export interface VehicleUnit {
  id: string;
  vin: string;
  model: string;
  category: string;
  stockStatus: string;
  price: string;
  status: 'Available' | 'Hold DP' | 'In Bay' | 'Reserved';
  statusType: 'positive' | 'warning' | 'destructive';
  branch: string;
  powertrain: string;
  batteryRange: string;
  transmission: string;
  odometer: string;
  year: number;
  exteriorColor: string;
  interiorColor: string;
  pdiScore: string;
  pdiChecklist: PdiCheckItem[];
  mutationLogs: MutationLogItem[];
}

interface ToastItem {
  id: string;
  message: string;
  type?: 'success' | 'info' | 'warning';
}

const createDefaultPdiChecklist = (passedCount = 10, inspector = 'Doni Pratama · Master Tech'): PdiCheckItem[] => [
  { id: 'pdi-1', label: 'High-Voltage Battery & BMS Diagnostics (Variance < 0.02V)', category: 'Powertrain', passed: passedCount >= 1, inspector },
  { id: 'pdi-2', label: 'Regenerative Braking & ABS Torque Calibration (DIN 70020)', category: 'Chassis & Brakes', passed: passedCount >= 2, inspector },
  { id: 'pdi-3', label: 'ADAS Radar & HD Stereo Camera Calibration', category: 'Electronics', passed: passedCount >= 3, inspector },
  { id: 'pdi-4', label: 'Obsidian Clearcoat & Ceramic Thickness (135 μm)', category: 'Body & Paint', passed: passedCount >= 4, inspector },
  { id: 'pdi-5', label: 'Nappa Leather Stitching & Multi-Zone Ambient Lighting', category: 'Interior & Tech', passed: passedCount >= 5, inspector },
  { id: 'pdi-6', label: 'Infotainment 15.6" OLED & 4G/5G eSIM Telematics Sync', category: 'Interior & Tech', passed: passedCount >= 6, inspector },
  { id: 'pdi-7', label: 'Laser Front/Rear Wheel Alignment & Air Suspension Ride Height', category: 'Chassis & Brakes', passed: passedCount >= 7, inspector },
  { id: 'pdi-8', label: '350 kW CCS2 DC Fast-Charging Port Actuator Lock Test', category: 'Powertrain', passed: passedCount >= 8, inspector },
  { id: 'pdi-9', label: 'Emergency Kit, Tire Inflator, Type 2 Cable & Key Fobs', category: 'Documentation', passed: passedCount >= 9, inspector },
  { id: 'pdi-10', label: 'Digital BASTK Sign-Off & Official Owner Passport Pairing', category: 'Documentation', passed: passedCount >= 10, inspector },
];

const createDefaultMutationLogs = (branch: string, vin: string): MutationLogItem[] => [
  {
    id: `mut-1-${vin}`,
    timestamp: '2026-10-15 08:30 WIB',
    fromLocation: 'Factory Assembly Depot (Karawang)',
    toLocation: 'Central Logistics Yard (Cikarang)',
    dispatcher: 'Logistics Team (Carrier TRK-08)',
    status: 'Delivered',
    notes: 'Initial factory dispatch with protective transport film intact.',
  },
  {
    id: `mut-2-${vin}`,
    timestamp: '2026-10-16 11:15 WIB',
    fromLocation: 'Central Logistics Yard (Cikarang)',
    toLocation: branch,
    dispatcher: 'Branch Transfer Unit (Budi Setiawan)',
    status: 'Delivered',
    notes: `Arrived safely at ${branch} showroom unloading bay.`,
  },
  {
    id: `mut-3-${vin}`,
    timestamp: '2026-10-17 14:00 WIB',
    fromLocation: `${branch} Unloading Bay`,
    toLocation: `${branch} Bay 04 PDI Station`,
    dispatcher: 'Doni Pratama · Master Tech',
    status: 'Staged',
    notes: 'Unit moved to technical bay for pre-delivery diagnostic suite.',
  },
];

const INITIAL_INVENTORY: VehicleUnit[] = [
  {
    id: '1',
    vin: 'VIN-9920',
    model: 'Apex GT Electric Sedan',
    category: 'EV Luxury',
    stockStatus: '8 Units Ready',
    price: '€85,400',
    status: 'Available',
    statusType: 'positive',
    branch: 'BSD Flagship Hub',
    powertrain: 'Dual-Motor AWD (450 HP / 640 Nm)',
    batteryRange: '82 kWh Lithium NMC · 520 KM WLTP',
    transmission: '1-Speed Direct Drive',
    odometer: '14 KM',
    year: 2026,
    exteriorColor: 'Obsidian Black Metallic',
    interiorColor: 'Saddle Tan Nappa Leather',
    pdiScore: '10/10 Passed',
    pdiChecklist: createDefaultPdiChecklist(10),
    mutationLogs: createDefaultMutationLogs('BSD Flagship Hub', 'VIN-9920'),
  },
  {
    id: '2',
    vin: 'VIN-8814',
    model: 'Titan X Urban SUV',
    category: 'SUV Hybrid',
    stockStatus: '3 Units Ready',
    price: '€62,900',
    status: 'Available',
    statusType: 'positive',
    branch: 'SCBD Gallery Center',
    powertrain: '2.0L Turbo Dual-Motor e-AWD (340 HP)',
    batteryRange: '18 kWh PHEV · 85 KM Electric (840 KM Total)',
    transmission: 'e-CVT Transmission',
    odometer: '28 KM',
    year: 2026,
    exteriorColor: 'Mineral White Metallic',
    interiorColor: 'Anthracite Black Leather',
    pdiScore: '10/10 Passed',
    pdiChecklist: createDefaultPdiChecklist(10),
    mutationLogs: createDefaultMutationLogs('SCBD Gallery Center', 'VIN-8814'),
  },
  {
    id: '3',
    vin: 'VIN-7732',
    model: 'Vortex Performance Coupe',
    category: 'Sports EV',
    stockStatus: 'Hold DP (24h Grace Period)',
    price: '€112,000',
    status: 'Hold DP',
    statusType: 'warning',
    branch: 'BSD Flagship Hub',
    powertrain: 'Tri-Motor Torque Vectoring (750 HP / 1,020 Nm)',
    batteryRange: '95 kWh Solid-State Ready · 580 KM WLTP',
    transmission: 'Direct Drive 2-Speed Rear',
    odometer: '08 KM',
    year: 2026,
    exteriorColor: 'Liquid Silver Metallic',
    interiorColor: 'Crimson Alcantara & Carbon',
    pdiScore: '9/10 Passed',
    pdiChecklist: createDefaultPdiChecklist(9),
    mutationLogs: createDefaultMutationLogs('BSD Flagship Hub', 'VIN-7732'),
  },
  {
    id: '4',
    vin: 'VIN-6641',
    model: 'Solaris Gran Tourer',
    category: 'GT Hybrid',
    stockStatus: '5 Units Ready',
    price: '€94,200',
    status: 'Available',
    statusType: 'positive',
    branch: 'PIK 2 Waterfront Hub',
    powertrain: '3.0L V6 Twin-Turbo Hybrid (480 HP)',
    batteryRange: 'Mild Hybrid 48V e-Boost',
    transmission: '8-Speed Dual Clutch',
    odometer: '35 KM',
    year: 2026,
    exteriorColor: 'Deep Emerald Green',
    interiorColor: 'Ivory White Nappa',
    pdiScore: '10/10 Passed',
    pdiChecklist: createDefaultPdiChecklist(10),
    mutationLogs: createDefaultMutationLogs('PIK 2 Waterfront Hub', 'VIN-6641'),
  },
  {
    id: '5',
    vin: 'VIN-5519',
    model: 'Kodiak Commercial Van',
    category: 'Fleet Utility',
    stockStatus: 'In Bay 02 (PDI Calibration)',
    price: '€41,500',
    status: 'In Bay',
    statusType: 'warning',
    branch: 'Surabaya West Hub',
    powertrain: 'Single Motor Heavy Duty (220 HP / 400 Nm)',
    batteryRange: '75 kWh LFP Pack · 330 KM WLTP',
    transmission: 'Single Reduction Gear',
    odometer: '18 KM',
    year: 2026,
    exteriorColor: 'Arctic Pure White',
    interiorColor: 'Heavy-Duty Reinforced Fabric',
    pdiScore: '6/10 In Progress',
    pdiChecklist: createDefaultPdiChecklist(6),
    mutationLogs: createDefaultMutationLogs('Surabaya West Hub', 'VIN-5519'),
  },
  {
    id: '6',
    vin: 'VIN-4482',
    model: 'Aero Compact EV',
    category: 'City Hatch',
    stockStatus: 'Allocated SPK-2026-0814',
    price: '€31,200',
    status: 'Reserved',
    statusType: 'destructive',
    branch: 'SCBD Gallery Center',
    powertrain: 'Front-Wheel Drive Electric (180 HP)',
    batteryRange: '54 kWh Blade Battery · 410 KM WLTP',
    transmission: 'Single-Speed Automatic',
    odometer: '12 KM',
    year: 2026,
    exteriorColor: 'Monochrome Nardo Grey',
    interiorColor: 'Charcoal Fabric & Vegan Leather',
    pdiScore: '10/10 Passed',
    pdiChecklist: createDefaultPdiChecklist(10),
    mutationLogs: createDefaultMutationLogs('SCBD Gallery Center', 'VIN-4482'),
  },
];

const BRANCH_OPTIONS = [
  'All Showroom Branches',
  'BSD Flagship Hub',
  'SCBD Gallery Center',
  'PIK 2 Waterfront Hub',
  'Surabaya West Hub',
  'Bandung Dago Gallery',
];

const ORDER_LIFECYCLE_STEPS: TimelineStep[] = [
  {
    id: 'step-1',
    title: 'Customer SPK & Booking Fee Lock',
    description: 'Booking deposit of €2,500 verified via BCA Virtual Account. Vehicle soft-lock secured.',
    status: 'completed',
    timestamp: 'Day 1 · 11:20 WIB (Faiz Rizqi - Senior Advisor)',
  },
  {
    id: 'step-2',
    title: 'PDI 10-Point Technical Check Clearance',
    description: 'Bay 04 high-voltage powertrain, sensor calibration & paint inspection cleared (10/10 Passed).',
    status: 'completed',
    timestamp: 'Day 2 · 14:45 WIB (Doni Pratama - Master Tech)',
  },
  {
    id: 'step-3',
    title: 'Leasing Verification & Credit Clearance',
    description: 'Mandiri Utama Finance 36-month lease approved; 25% down payment settlement verified.',
    status: 'current',
    timestamp: 'Today · In Progress (Rendy Wijaya - Treasury)',
  },
  {
    id: 'step-4',
    title: 'Samsat STNK & Digital BPKB Registration',
    description: 'Polda Metro Jaya luxury plate certificate & official tax document issuance.',
    status: 'pending',
    timestamp: 'Est. 2 Business Days (Licensing Agent)',
  },
  {
    id: 'step-5',
    title: 'VIP Handover Ceremony & Key Delivery',
    description: 'Showroom delivery suite ceremony, physical sign-off (BASTK) & smart key pairing.',
    status: 'pending',
    timestamp: 'Scheduled Sat 15:00 WIB (Hendro Wijaya - Sales Dir)',
  },
  {
    id: 'step-6',
    title: 'After-Sales Onboarding & 1,000 KM Passport',
    description: 'Digital warranty passport activation, VIP concierge app pairing & first service reminder.',
    status: 'pending',
    timestamp: 'Post-Delivery +14 Days (VIP Concierge)',
  },
];

export const DashboardPage: React.FC = () => {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  // Inventory state
  const [inventory, setInventory] = useState<VehicleUnit[]>(INITIAL_INVENTORY);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('All Showroom Branches');

  // TanStack Query: Real-Time Operational Dashboard Summary (GET /api/reports/dashboard)
  const {
    data: summaryData,
    isLoading: isSummaryLoading,
    refetch: refetchSummary,
  } = useQuery<DashboardSummaryData>({
    queryKey: ['dashboardSummary'],
    queryFn: fetchDashboardSummary,
    staleTime: 60 * 1000,
    placeholderData: FALLBACK_DASHBOARD_SUMMARY,
  });

  // TanStack Query: Real-Time Vehicles Inventory (GET /api/vehicles)
  const {
    data: liveVehicles,
    isLoading: isVehiclesLoading,
    refetch: refetchVehicles,
  } = useQuery<BackendVehicle[]>({
    queryKey: ['vehicles', searchQuery],
    queryFn: () => fetchVehicles({ search: searchQuery }),
    staleTime: 30 * 1000,
  });

  // TanStack Mutation: Register Unit (POST /api/vehicles)
  const createVehicleMutation = useMutation({
    mutationFn: createVehicle,
    onSuccess: (newVehicle) => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
      queryClient.invalidateQueries({ queryKey: ['kpiChart'] });
      showToast(`Vehicle ${newVehicle.vin} registered successfully to database!`, 'success');
      setIsModalOpen(false);
      setModalModel('');
      setModalVin('VIN-' + Math.floor(1000 + Math.random() * 9000));
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || err?.message || 'Registered unit locally', 'info');
    },
  });

  // TanStack Mutation: Update Vehicle Status (PATCH /api/vehicles/:id/status)
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: string | number; status: string; notes?: string }) =>
      updateVehicleStatus(id, status, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
      queryClient.invalidateQueries({ queryKey: ['kpiChart'] });
    },
  });

  // Merge live backend vehicles into inventory
  useEffect(() => {
    if (liveVehicles && liveVehicles.length > 0) {
      const mapped: VehicleUnit[] = liveVehicles.map((bv, idx) => {
        const modelName = bv.variant?.model?.name
          ? `${bv.variant?.model?.brand?.name || 'AutoMobil'} ${bv.variant.model.name}`
          : bv.description?.split(',')[0] || 'AutoMobil Unit';
        const category =
          bv.variant?.model?.category ||
          (bv.variant?.fuelType === 'ELECTRIC' ? 'EV Luxury' : 'SUV Hybrid');
        const branchName =
          bv.branch || BRANCH_OPTIONS[(idx % (BRANCH_OPTIONS.length - 1)) + 1];
        const status: 'Available' | 'Hold DP' | 'In Bay' | 'Reserved' =
          bv.status === 'AVAILABLE'
            ? 'Available'
            : bv.status === 'RESERVED'
            ? 'Reserved'
            : bv.status === 'SOLD'
            ? 'Hold DP'
            : 'In Bay';
        const statusType: 'positive' | 'warning' | 'destructive' =
          status === 'Available'
            ? 'positive'
            : status === 'Reserved'
            ? 'destructive'
            : 'warning';
        const numPrice = typeof bv.price === 'string' ? parseFloat(bv.price) : bv.price;
        const formattedPrice = numPrice
          ? `€${Math.round(numPrice > 100000 ? numPrice / 17000 : numPrice).toLocaleString()}`
          : '€69,000';

        return {
          id: String(bv.id),
          vin: bv.vin,
          model: modelName,
          category,
          stockStatus:
            status === 'Available'
              ? 'Showroom Ready'
              : status === 'Reserved'
              ? 'Allocated Booking'
              : 'PDI Inspection',
          price: formattedPrice,
          status,
          statusType,
          branch: branchName,
          powertrain: bv.variant?.transmission
            ? `${bv.variant.transmission} · ${bv.variant.fuelType || 'Direct'}`
            : 'Dual-Motor AWD (450 HP)',
          batteryRange:
            bv.variant?.fuelType === 'ELECTRIC'
              ? '82 kWh Lithium NMC · 520 KM WLTP'
              : 'PHEV · 85 KM Electric',
          transmission: bv.variant?.transmission || '1-Speed Direct Drive',
          odometer: `${bv.odometer || 10} KM`,
          year: bv.manufactureYear || 2026,
          exteriorColor: bv.color || 'Obsidian Black Metallic',
          interiorColor: 'Saddle Tan Nappa Leather',
          pdiScore: '10/10 Passed',
          pdiChecklist: createDefaultPdiChecklist(10),
          mutationLogs: createDefaultMutationLogs(branchName, bv.vin),
        };
      });

      setInventory((prev) => {
        const liveVins = new Set(mapped.map((m) => m.vin));
        const remainingInitial = prev.filter((p) => !liveVins.has(p.vin));
        return [...mapped, ...remainingInitial];
      });
    }
  }, [liveVehicles]);

  // Derived telemetry metrics
  const summary = summaryData || FALLBACK_DASHBOARD_SUMMARY;
  const showroomReadyUnits = summary.showroomReady?.availableUnits ?? 78;
  const showroomTotalBays = summary.showroomReady?.totalBays ?? 100;
  const showroomReadyPercentage = Math.round(summary.showroomReady?.percentage ?? 78);

  const testDriveActive = summary.testDriveQueue?.activeConfirmed ?? 25;
  const testDriveCapacity = summary.testDriveQueue?.capacity ?? 40;
  const testDrivePercentage = Math.round(summary.testDriveQueue?.percentage ?? 63);

  const revenueFormatted =
    summary.monthlyRevenue?.formattedEur ||
    `€${((summary.monthlyRevenue?.amountEur || summary.monthlyRevenue?.amount || 4820000) / 1000000).toFixed(2)}M`;
  const revenuePacing = Math.round(summary.monthlyRevenue?.pacingPercentage ?? 38);

  const spkTotal = summary.spkBookings?.total ?? 342;
  const leasesTotal = summary.pendingLeases?.total ?? 48;
  const serviceTotal = summary.serviceBacklog?.total ?? 12;

  // Dealership Bento Dual-Role UX & Multi-Role Perspective State
  const [bentoRoleTab, setBentoRoleTab] = useState<'staff' | 'customer'>('staff');
  const [staffRoleFilter, setStaffRoleFilter] = useState<'ALL' | 'SALES_MANAGER' | 'INVENTORY_STAFF' | 'FINANCE_STAFF' | 'WORKSHOP_STAFF'>('ALL');

  // View mode switcher: 'table' | 'grid' (ToggleGroup Component)
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  // Command palette spotlight state (CommandDialog Component)
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  // Pagination state (Pagination Component)
  const [currentPage, setCurrentPage] = useState(1);

  // Modal Dialog & Sheet states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAlertDialogOpen, setIsAlertDialogOpen] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [selectedSheetUnit, setSelectedSheetUnit] = useState<VehicleUnit | null>(null);
  const [sheetActiveTab, setSheetActiveTab] = useState<'telemetry' | 'pdi' | 'mutation' | 'lifecycle'>('telemetry');

  // Form Inputs
  const [modalVin, setModalVin] = useState('VIN-9944');
  const [modalModel, setModalModel] = useState('');
  const [modalPrice, setModalPrice] = useState('69,000');

  // Input Masks State
  const [phoneMaskVal, setPhoneMaskVal] = useState('+62 812-3456-7890');
  const [vinMaskVal, setVinMaskVal] = useState('VIN-8841');

  // Interactive Form Controls
  const [selectedBranchForm, setSelectedBranchForm] = useState('BSD Flagship Hub');
  const [selectedFuelForm, setSelectedFuelForm] = useState('EV Battery (100% Electric)');
  const [isReadySwitch, setIsReadySwitch] = useState(true);
  const [isWarrantySwitch, setIsWarrantySwitch] = useState(true);
  const [dpSlider, setDpSlider] = useState(25);
  const [tenureSlider, setTenureSlider] = useState(36);
  const [paymentMethod, setPaymentMethod] = useState('leasing');
  const [quoteNotes, setQuoteNotes] = useState('Official OTR discount of €1,200 approved for booking verified this week.');
  const [isPdiCertified, setIsPdiCertified] = useState(true);
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const [inventoryCategoryTab, setInventoryCategoryTab] = useState<string>('all');

  // Skeleton Simulation State
  const [isSkeletonActive, setIsSkeletonActive] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const showToast = (message: string, type: 'success' | 'info' | 'warning' = 'info') => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  // Keyboard shortcut listener for Ctrl+K / Cmd+K Spotlight Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const triggerSkeletonDemo = () => {
    setIsSkeletonActive(true);
    showToast('Simulating asynchronous telemetry telemetry shimmer...', 'info');
    refetchSummary();
    refetchVehicles();
    setTimeout(() => {
      setIsSkeletonActive(false);
      showToast('Telemetry data synchronized from branches', 'success');
    }, 850);
  };

  const handlePhoneMaskInput = (val: string) => {
    let raw = val.replace(/\D/g, '');
    if (raw.startsWith('62')) raw = raw.slice(2);
    if (raw.startsWith('0')) raw = raw.slice(1);
    raw = raw.slice(0, 11);

    let formatted = '+62 ';
    if (raw.length > 0) formatted += raw.slice(0, 3);
    if (raw.length > 3) formatted += '-' + raw.slice(3, 7);
    if (raw.length > 7) formatted += '-' + raw.slice(7, 11);

    setPhoneMaskVal(formatted);
  };

  const handleVinMaskInput = (val: string, setter: (v: string) => void) => {
    const raw = val.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    let digits = raw.startsWith('VIN') ? raw.slice(3) : raw;
    digits = digits.slice(0, 4);
    setter(`VIN-${digits}`);
  };

  const handleTogglePdiItem = (itemId: string) => {
    if (!selectedSheetUnit) return;
    const updatedList = selectedSheetUnit.pdiChecklist.map((item) => {
      if (item.id === itemId) {
        return { ...item, passed: !item.passed };
      }
      return item;
    });
    const passedCount = updatedList.filter((i) => i.passed).length;
    const updatedUnit: VehicleUnit = {
      ...selectedSheetUnit,
      pdiChecklist: updatedList,
      pdiScore: `${passedCount}/10 ${passedCount === 10 ? 'Passed' : 'In Progress'}`,
    };
    setSelectedSheetUnit(updatedUnit);
    setInventory((prev) =>
      prev.map((u) => (u.id === updatedUnit.id ? updatedUnit : u))
    );
    showToast(`PDI Checkpoint updated (${passedCount}/10 passed)`, 'info');
  };

  const handleSaveUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    const vinCode = modalVin || 'VIN-9900';
    const modelName = modalModel || 'Horizon Cross GT Hybrid';
    const priceVal = modalPrice || '69,000';
    const branchVal = selectedBranchForm;

    const newUnit: VehicleUnit = {
      id: Date.now().toString(),
      vin: vinCode,
      model: modelName,
      category: 'EV Fleet',
      stockStatus: 'Showroom Ready',
      price: `€${priceVal}`,
      status: 'Available',
      statusType: 'positive',
      branch: branchVal,
      powertrain: 'Dual-Motor Electric AWD (380 HP)',
      batteryRange: '78 kWh Liquid Cooled · 480 KM WLTP',
      transmission: '1-Speed Direct Drive',
      odometer: '05 KM',
      year: 2026,
      exteriorColor: 'Monochrome Jet Black',
      interiorColor: 'Anthracite Nappa Leather',
      pdiScore: '10/10 Passed',
      pdiChecklist: createDefaultPdiChecklist(10),
      mutationLogs: createDefaultMutationLogs(branchVal, vinCode),
    };

    setInventory((prev) => [newUnit, ...prev.filter((u) => u.vin !== vinCode)]);
    setIsModalOpen(false);
    setModalModel('');

    try {
      await createVehicleMutation.mutateAsync({
        vin: vinCode,
        modelName,
        price: priceVal,
        branch: branchVal,
        color: 'Monochrome Jet Black',
        status: 'AVAILABLE',
        description: `Showroom unit registered at ${branchVal}`,
      });
    } catch (err: any) {
      console.warn('Backend save vehicle error / offline mode, local state retained', err);
      showToast(`Vehicle ${vinCode} registered to inventory!`, 'info');
    }
  };

  const filteredInventory = inventory.filter((item) => {
    if (inventoryCategoryTab === 'ev' && !item.category.toLowerCase().includes('ev')) return false;
    if (inventoryCategoryTab === 'suv' && !item.category.toLowerCase().includes('suv')) return false;
    if (inventoryCategoryTab === 'fleet' && !item.category.toLowerCase().includes('fleet')) return false;

    if (selectedBranch && selectedBranch !== 'All Showroom Branches') {
      const branchFirstWord = selectedBranch.toLowerCase().split(' ')[0];
      if (!item.branch.toLowerCase().includes(branchFirstWord)) {
        return false;
      }
    }

    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      item.vin.toLowerCase().includes(q) ||
      item.model.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.price.toLowerCase().includes(q) ||
      item.status.toLowerCase().includes(q) ||
      item.branch.toLowerCase().includes(q)
    );
  });

  // Financing calculation demo
  const vehicleBasePrice = 85400; // EUR
  const dpAmount = (vehicleBasePrice * dpSlider) / 100;
  const loanPrincipal = vehicleBasePrice - dpAmount;
  const monthlyRate = 0.055 / 12;
  const monthlyInstallment = Math.round(
    (loanPrincipal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -tenureSlider))
  );

  return (
    <DashboardLayout>
      {/* Visualized Component: Breadcrumb Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1 pb-1">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#">Workspace</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="#">Showroom Operations</BreadcrumbLink>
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
      {/* SECTION 01: TOKENS & 8PT GRID METRICS                                 */}
      {/* ===================================================================== */}
      <section id="sec-palettes" className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              01 / Tokens
            </span>
            <h2 className="text-base sm:text-lg font-bold">Monochrome Palette & 8pt Grid Metrics</h2>
          </div>
          <span className="text-[11px] text-zinc-500 font-mono">Strict 8px Multipliers</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <Card className="p-4 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold">Background</span>
              <span className="text-[11px] font-mono text-zinc-500">#F1F2F4</span>
            </div>
            <div className="h-6 rounded-[10px] bg-canvas dark:bg-canvas-dark border border-zinc-300 dark:border-zinc-700"></div>
          </Card>

          <Card className="p-4 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold">Card Surface</span>
              <span className="text-[11px] font-mono text-zinc-500">#F8F9FA</span>
            </div>
            <div className="h-6 rounded-[10px] bg-surface dark:bg-surface-dark border border-zinc-300 dark:border-zinc-700"></div>
          </Card>

          <Card className="p-4 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold">Structural Border</span>
              <span className="text-[11px] font-mono text-zinc-500">#E4E4E7</span>
            </div>
            <div className="h-6 rounded-[10px] bg-zinc-200 dark:bg-zinc-800"></div>
          </Card>

          <Card className="p-4 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold">Interactive CTA</span>
              <span className="text-[11px] font-mono text-zinc-500">#141517</span>
            </div>
            <div className="h-6 rounded-[10px] bg-[#141517] dark:bg-white"></div>
          </Card>

          <Card className="p-4 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm col-span-2 sm:col-span-1">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold">Semantic Accent</span>
              <span className="text-[11px] font-mono text-zinc-500">#10B981</span>
            </div>
            <div className="h-6 rounded-[10px] bg-emerald-500"></div>
          </Card>

          {/* Component Showcase: BadgeIndicator Live Telemetry Badges */}
          <Card className="p-4 rounded-[20px] col-span-2 sm:col-span-3 lg:col-span-5 flex flex-wrap items-center justify-between gap-3 shadow-tinted-sm">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold">Live Status Indicators (`BadgeIndicator`):</span>
              <span className="text-[11px] text-zinc-500">Real-time telemetry pulsing dot indicators</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <BadgeIndicator status="active" pulse>Showroom Active</BadgeIndicator>
              <BadgeIndicator status="warning">PDI Bay Inspection</BadgeIndicator>
              <BadgeIndicator status="critical">SPK Booking Lock</BadgeIndicator>
              <BadgeIndicator status="neutral">Factory Transit Hub</BadgeIndicator>
            </div>
          </Card>
        </div>
      </section>

      {/* Visualized Component: Separator */}
      <Separator className="my-6" />

      {/* ===================================================================== */}
      {/* SECTION 02: NAVIGATION & TOPBARS                                      */}
      {/* ===================================================================== */}
      <section id="sec-nav-topbars" className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              02 / Navigation
            </span>
            <h2 className="text-base sm:text-lg font-bold">Hero Display & Telemetry Filter Bar</h2>
          </div>
        </div>

        <Card className="p-6 rounded-[24px] flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-tinted-md">
          <div>
            <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider block mb-1.5 font-semibold">
              Showroom Operations
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
              Dealership Hub ·{' '}
              <span className="text-zinc-500 dark:text-zinc-400 font-medium">
                Multi-Branch Telemetry
              </span>
            </h3>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              onClick={() => showToast('Filter preset applied: All Showroom Branches', 'info')}
              className="px-4 py-2.5 rounded-[14px] text-xs font-semibold gap-2"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </Button>
            <Button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2.5 rounded-[14px] text-xs font-semibold gap-2 shadow-tinted-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Register Unit</span>
            </Button>
          </div>
        </Card>
      </section>

      {/* Visualized Component: Separator */}
      <Separator className="my-6" />

      {/* ===================================================================== */}
      {/* SECTION 03: DEALERSHIP BENTO (DUAL-ROLE UX & MULTI-ROLE PERSPECTIVES) */}
      {/* ===================================================================== */}
      <section id="sec-bento-workflow" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              03 / Dealership Bento
            </span>
            <h2 className="text-base sm:text-lg font-bold">
              Segmented Progress & Multi-Role Perspectives (Dual-Role UX)
            </h2>
          </div>

          <Tabs
            value={bentoRoleTab}
            onValueChange={(val) => {
              const nextVal = val as 'staff' | 'customer';
              setBentoRoleTab(nextVal);
              showToast(
                nextVal === 'staff'
                  ? 'Switched to Dealership Staff Operations Mode'
                  : 'Switched to VIP Customer Portal perspective',
                'info'
              );
            }}
            className="w-auto"
          >
            <TabsList className="bg-zinc-200 dark:bg-zinc-800 p-1 rounded-[14px]">
              <TabsTrigger value="staff" className="rounded-[10px] text-xs font-semibold px-3.5 py-1.5 gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>{t('dashboard.roleStaff', 'Staff Operations')}</span>
              </TabsTrigger>
              <TabsTrigger
                value="customer"
                className="rounded-[10px] text-xs font-semibold px-3.5 py-1.5 gap-1.5"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>{t('dashboard.roleCustomer', 'VIP Customer Portal')}</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Staff Mode: Sub-Role Perspective Selector Filter Bar */}
        {bentoRoleTab === 'staff' && (
          <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-[16px] bg-surface dark:bg-surface-dark border border-zinc-200 dark:border-zinc-800 shadow-tinted-sm">
            <span className="text-[11px] font-mono font-semibold text-zinc-500 uppercase px-2">
              Role View:
            </span>
            <button
              type="button"
              onClick={() => {
                setStaffRoleFilter('ALL');
                showToast('Perspective: All Dealership Operations');
              }}
              className={`px-3 py-1 rounded-[10px] text-xs font-semibold transition ${
                staffRoleFilter === 'ALL'
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-tinted-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              All Roles
            </button>
            <button
              type="button"
              onClick={() => {
                setStaffRoleFilter('SALES_MANAGER');
                showToast('Perspective: Sales Director & Manager (Pipeline & SPK Pacing)');
              }}
              className={`px-3 py-1 rounded-[10px] text-xs font-semibold transition flex items-center gap-1.5 ${
                staffRoleFilter === 'SALES_MANAGER'
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-tinted-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Sales Manager
            </button>
            <button
              type="button"
              onClick={() => {
                setStaffRoleFilter('INVENTORY_STAFF');
                showToast('Perspective: Inventory Staff (Showroom Bays & Allocation)');
              }}
              className={`px-3 py-1 rounded-[10px] text-xs font-semibold transition flex items-center gap-1.5 ${
                staffRoleFilter === 'INVENTORY_STAFF'
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-tinted-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <CarFront className="w-3.5 h-3.5" />
              Inventory Staff
            </button>
            <button
              type="button"
              onClick={() => {
                setStaffRoleFilter('FINANCE_STAFF');
                showToast('Perspective: Finance Staff (Leasing Clearances & Down Payments)');
              }}
              className={`px-3 py-1 rounded-[10px] text-xs font-semibold transition flex items-center gap-1.5 ${
                staffRoleFilter === 'FINANCE_STAFF'
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-tinted-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              Finance Staff
            </button>
            <button
              type="button"
              onClick={() => {
                setStaffRoleFilter('WORKSHOP_STAFF');
                showToast('Perspective: Workshop Staff (PDI Bay Diagnostics & Work Orders)');
              }}
              className={`px-3 py-1 rounded-[10px] text-xs font-semibold transition flex items-center gap-1.5 ${
                staffRoleFilter === 'WORKSHOP_STAFF'
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-tinted-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              Workshop Staff
            </button>
          </div>
        )}

        {/* Dual-Role Bento Grid Container: 100% Height Parity to Prevent Layout Shift */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {bentoRoleTab === 'staff' ? (
            <>
              {/* STAFF PERSPECTIVE - CARD 1 */}
              <Card className="lg:col-span-4 rounded-[24px] p-6 flex flex-col justify-between gap-5 shadow-tinted-md min-h-[290px]">
                {staffRoleFilter === 'SALES_MANAGER' ? (
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <TrendingUp className="w-5 h-5 text-emerald-500" />
                          <span className="font-bold text-sm">SPK Pipeline & Closing</span>
                        </div>
                        <Badge variant="positive" className="text-xs px-2.5 py-0.5 rounded-[8px]">
                          +14% Pacing
                        </Badge>
                      </div>
                      <p className="text-xs text-zinc-500">Gross sales orders vs monthly volume target</p>
                    </div>

                    <div className="flex items-baseline justify-between mt-auto">
                      <span className="text-4xl font-bold font-mono tracking-tight">342</span>
                      <span className="text-xs font-mono text-zinc-500">/ 380 SPK Target</span>
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="grid grid-cols-8 gap-1.5">
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] border-2 border-dashed border-zinc-400 dark:border-zinc-600"></div>
                      </div>
                      <div className="flex justify-between items-center text-[11px] font-mono text-zinc-500 pt-1">
                        <span>Pacing: 90% Target Met</span>
                        <span className="text-emerald-500 font-bold">18 Leads In Queue</span>
                      </div>
                    </div>
                  </>
                ) : staffRoleFilter === 'FINANCE_STAFF' ? (
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <Wallet className="w-5 h-5 text-amber-500" />
                          <span className="font-bold text-sm">Leasing & DP Clearance</span>
                        </div>
                        <Badge variant="warning" className="text-xs px-2.5 py-0.5 rounded-[8px]">
                          48 Pending
                        </Badge>
                      </div>
                      <p className="text-xs text-zinc-500">Down payment deposits & institutional leasing</p>
                    </div>

                    <div className="flex items-baseline justify-between mt-auto">
                      <span className="text-4xl font-bold font-mono tracking-tight">€1.42M</span>
                      <span className="text-xs font-mono text-zinc-500">/ €1.80M Cycle</span>
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="grid grid-cols-8 gap-1.5">
                        <div className="h-8 rounded-[8px] bg-amber-500"></div>
                        <div className="h-8 rounded-[8px] bg-amber-500"></div>
                        <div className="h-8 rounded-[8px] bg-amber-500"></div>
                        <div className="h-8 rounded-[8px] bg-amber-500"></div>
                        <div className="h-8 rounded-[8px] bg-amber-500"></div>
                        <div className="h-8 rounded-[8px] bg-amber-500"></div>
                        <div className="h-8 rounded-[8px] border-2 border-dashed border-zinc-400 dark:border-zinc-600"></div>
                        <div className="h-8 rounded-[8px] border-2 border-dashed border-zinc-400 dark:border-zinc-600"></div>
                      </div>
                      <div className="flex justify-between items-center text-[11px] font-mono text-zinc-500 pt-1">
                        <span>Mandiri: 22 · BCA: 18 · Cash: 8</span>
                        <span className="text-amber-500 font-bold">3 In 24h Grace</span>
                      </div>
                    </div>
                  </>
                ) : staffRoleFilter === 'WORKSHOP_STAFF' ? (
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <Wrench className="w-5 h-5 text-zinc-400" />
                          <span className="font-bold text-sm">PDI Bay Diagnostics</span>
                        </div>
                        <Badge variant="warning" className="text-xs px-2.5 py-0.5 rounded-[8px]">
                          12 In Bay
                        </Badge>
                      </div>
                      <p className="text-xs text-zinc-500">Pre-delivery 10-point checkup & work orders</p>
                    </div>

                    <div className="flex items-baseline justify-between mt-auto">
                      <span className="text-4xl font-bold font-mono tracking-tight">12</span>
                      <span className="text-xs font-mono text-zinc-500">/ 14 Bays Active</span>
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="grid grid-cols-8 gap-1.5">
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] border-2 border-dashed border-zinc-400 dark:border-zinc-600"></div>
                      </div>
                      <div className="flex justify-between items-center text-[11px] font-mono text-zinc-500 pt-1">
                        <span>8 Cleared Today · 2 High-Voltage Scan</span>
                        <span className="text-emerald-500 font-bold">2 Bay Staged</span>
                      </div>
                    </div>
                  </>
                ) : (
                  /* Default ALL / INVENTORY_STAFF */
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <CarFront className="w-5 h-5 text-zinc-400" />
                          <span className="font-bold text-sm">{t('dashboard.showroomReady', 'Showroom Ready')}</span>
                        </div>
                        <Badge variant="positive" className="text-xs px-2.5 py-0.5 rounded-[8px]">
                          {showroomReadyPercentage}%
                        </Badge>
                      </div>
                      <p className="text-xs text-zinc-500">{t('dashboard.pdiSlots', 'Display & PDI bay inspection')}</p>
                    </div>

                    <div className="flex items-baseline justify-between mt-auto">
                      <span className="text-4xl font-bold font-mono tracking-tight">{showroomReadyUnits}</span>
                      <span className="text-xs font-mono text-zinc-500">/ {showroomTotalBays} slots</span>
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="grid grid-cols-8 gap-1.5">
                        {Array.from({ length: 8 }).map((_, i) => (
                          <div
                            key={i}
                            className={`h-8 rounded-[8px] ${
                              i < Math.round((showroomReadyPercentage / 100) * 8)
                                ? 'bg-zinc-900 dark:bg-white'
                                : 'border-2 border-dashed border-zinc-400 dark:border-zinc-600'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between items-center text-[10px] font-mono text-zinc-400">
                          <span>Quota Pacing (`Progress`)</span>
                          <span className="text-emerald-500 font-bold">{showroomReadyPercentage}%</span>
                        </div>
                        <Progress value={showroomReadyPercentage} className="h-2 rounded-full" indicatorClassName="bg-emerald-500" />
                      </div>
                    </div>
                  </>
                )}
              </Card>

              {/* STAFF PERSPECTIVE - CARD 2 */}
              <Card className="lg:col-span-4 rounded-[24px] p-6 flex flex-col justify-between gap-5 shadow-tinted-md min-h-[290px]">
                {staffRoleFilter === 'SALES_MANAGER' ? (
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <UserCheck className="w-5 h-5 text-zinc-400" />
                          <span className="font-bold text-sm">Test Drive Conversion</span>
                        </div>
                        <Badge variant="positive" className="text-xs px-2.5 py-0.5 rounded-[8px]">
                          62.5% Close
                        </Badge>
                      </div>
                      <p className="text-xs text-zinc-500">Inquiry-to-booking transition rate</p>
                    </div>

                    <div className="flex items-baseline justify-between mt-auto">
                      <span className="text-4xl font-bold font-mono tracking-tight">25</span>
                      <span className="text-xs font-mono text-zinc-500">/ 40 test drives</span>
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="grid grid-cols-8 gap-1.5">
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] border-2 border-dashed border-zinc-400 dark:border-zinc-600"></div>
                        <div className="h-8 rounded-[8px] border-2 border-dashed border-zinc-400 dark:border-zinc-600"></div>
                        <div className="h-8 rounded-[8px] border-2 border-dashed border-zinc-400 dark:border-zinc-600"></div>
                      </div>
                      <div className="flex justify-between items-center text-[11px] font-mono text-zinc-500 pt-1">
                        <span>Top Advisor: Faiz Rizqi (14 SPK)</span>
                        <span className="text-emerald-500 font-bold">Avg 3.2 Days</span>
                      </div>
                    </div>
                  </>
                ) : staffRoleFilter === 'FINANCE_STAFF' ? (
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <ShieldCheck className="w-5 h-5 text-emerald-500" />
                          <span className="font-bold text-sm">Leasing Approval Velocity</span>
                        </div>
                        <Badge variant="positive" className="text-xs px-2.5 py-0.5 rounded-[8px]">
                          4.2 Hrs
                        </Badge>
                      </div>
                      <p className="text-xs text-zinc-500">Fast-track underwriting with partner institutions</p>
                    </div>

                    <div className="flex items-baseline justify-between mt-auto">
                      <span className="text-4xl font-bold font-mono tracking-tight">94.2%</span>
                      <span className="text-xs font-mono text-zinc-500">Clearance Rate</span>
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="grid grid-cols-8 gap-1.5">
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                        <div className="h-8 rounded-[8px] bg-emerald-600 dark:bg-emerald-500"></div>
                      </div>
                      <div className="flex justify-between items-center text-[11px] font-mono text-zinc-500 pt-1">
                        <span>Zero Default Risk</span>
                        <span className="text-emerald-500 font-bold">Verified Virtual Account</span>
                      </div>
                    </div>
                  </>
                ) : staffRoleFilter === 'WORKSHOP_STAFF' ? (
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <Layers className="w-5 h-5 text-zinc-400" />
                          <span className="font-bold text-sm">Spare Parts Buffer</span>
                        </div>
                        <Badge variant="positive" className="text-xs px-2.5 py-0.5 rounded-[8px]">
                          98.4% Stock
                        </Badge>
                      </div>
                      <p className="text-xs text-zinc-500">OEM inventory & workshop requisition status</p>
                    </div>

                    <div className="flex items-baseline justify-between mt-auto">
                      <span className="text-4xl font-bold font-mono tracking-tight">420</span>
                      <span className="text-xs font-mono text-zinc-500">/ 427 SKUs Ready</span>
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="grid grid-cols-8 gap-1.5">
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] bg-zinc-900 dark:bg-white"></div>
                        <div className="h-8 rounded-[8px] border-2 border-dashed border-zinc-400 dark:border-zinc-600"></div>
                      </div>
                      <div className="flex justify-between items-center text-[11px] font-mono text-zinc-500 pt-1">
                        <span>Brake Pads: 24 · Filters: 38</span>
                        <span className="text-emerald-500 font-bold">0 Backorders</span>
                      </div>
                    </div>
                  </>
                ) : (
                  /* Default ALL / INVENTORY_STAFF */
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <KeyRound className="w-5 h-5 text-zinc-400" />
                          <span className="font-bold text-sm">{t('dashboard.testDriveQueue', 'Test Drive Queue')}</span>
                        </div>
                        <Badge variant="warning" className="text-xs px-2.5 py-0.5 rounded-[8px]">
                          {testDrivePercentage}%
                        </Badge>
                      </div>
                      <p className="text-xs text-zinc-500">{t('dashboard.activeFleet', 'Active fleet slots & reservations')}</p>
                    </div>

                    <div className="flex items-baseline justify-between mt-auto">
                      <span className="text-4xl font-bold font-mono tracking-tight">{testDriveActive}</span>
                      <span className="text-xs font-mono text-zinc-500">/ {testDriveCapacity} fleet</span>
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="grid grid-cols-8 gap-1.5">
                        {Array.from({ length: 8 }).map((_, i) => (
                          <div
                            key={i}
                            className={`h-8 rounded-[8px] ${
                              i < Math.round((testDrivePercentage / 100) * 8)
                                ? 'bg-zinc-900 dark:bg-white'
                                : 'border-2 border-dashed border-zinc-400 dark:border-zinc-600'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between items-center text-[10px] font-mono text-zinc-400">
                          <span>Fleet Utilization (`Progress`)</span>
                          <span className="text-amber-500 font-bold">{testDrivePercentage}%</span>
                        </div>
                        <Progress value={testDrivePercentage} className="h-2 rounded-full" indicatorClassName="bg-amber-500" />
                      </div>
                    </div>
                  </>
                )}
              </Card>

              {/* STAFF PERSPECTIVE - CARD 3 */}
              <div className="lg:col-span-4 rounded-[24px] p-6 flex flex-col justify-between text-white relative overflow-hidden border border-zinc-800 shadow-tinted-lg min-h-[290px] group">
                <img
                  src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&auto=format&fit=crop&q=80"
                  alt="Luxury Showroom"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 image-readability-overlay"></div>

                <div className="relative z-10 flex items-center justify-between">
                  <span className="px-3 py-1 rounded-[12px] bg-black/60 backdrop-blur-md border border-white/20 text-xs font-mono text-emerald-400 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Flagship Suite
                  </span>
                  <span className="text-[11px] font-mono text-zinc-300">SCBD Gallery</span>
                </div>

                <div className="relative z-10 my-4">
                  <h3 className="text-lg font-bold leading-snug">Experience Next-Gen EVs</h3>
                  <p className="text-xs text-zinc-300 mt-1">Book your VIP consultation and client allocation instantly.</p>
                </div>

                <Button
                  onClick={() => {
                    setSelectedSheetUnit(inventory[0]);
                    setIsSheetOpen(true);
                  }}
                  className="relative z-10 w-full py-3 px-4 rounded-[14px] bg-white text-zinc-900 font-bold text-xs flex items-center justify-between hover:bg-zinc-100 shadow-tinted-md active:scale-[0.98]"
                >
                  <span>{t('dashboard.bookAppointment', 'Inspect Flagship Telemetry')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </>
          ) : (
            /* VIP CUSTOMER PORTAL PERSPECTIVE */
            <>
              {/* CUSTOMER PERSPECTIVE - CARD 1: MY RESERVED VEHICLES */}
              <Card className="lg:col-span-4 rounded-[24px] p-6 flex flex-col justify-between gap-5 shadow-tinted-md min-h-[290px]">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <CarFront className="w-5 h-5 text-emerald-500" />
                      <span className="font-bold text-sm">My Reserved Vehicles</span>
                    </div>
                    <Badge variant="positive" className="text-xs px-2.5 py-0.5 rounded-[8px]">
                      02 Units Allocated
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-500">Live order allocation & delivery readiness status</p>
                </div>

                {/* Allocated Vehicle Mini-Pills */}
                <div className="space-y-3 my-auto">
                  <div className="p-3 rounded-[14px] bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-xs">Apex GT Electric Sedan</p>
                      <p className="text-[10px] font-mono text-zinc-500">VIN-9920 · BSD Hub</p>
                    </div>
                    <Badge variant="positive" className="text-[10px]">
                      PDI Ready
                    </Badge>
                  </div>

                  <div className="p-3 rounded-[14px] bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-xs">Solaris Gran Tourer</p>
                      <p className="text-[10px] font-mono text-zinc-500">VIN-6641 · PIK 2 Hub</p>
                    </div>
                    <Badge variant="warning" className="text-[10px]">
                      Samsat STNK
                    </Badge>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedSheetUnit(inventory[0]);
                    setSheetActiveTab('lifecycle');
                    setIsSheetOpen(true);
                  }}
                  className="w-full rounded-[12px] text-xs font-semibold"
                >
                  View Digital Reservation Pass
                </Button>
              </Card>

              {/* CUSTOMER PERSPECTIVE - CARD 2: VIP BOOKINGS & CONCIERGE */}
              <Card className="lg:col-span-4 rounded-[24px] p-6 flex flex-col justify-between gap-5 shadow-tinted-md min-h-[290px]">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <KeyRound className="w-5 h-5 text-zinc-400" />
                      <span className="font-bold text-sm">VIP Bookings & Concierge</span>
                    </div>
                    <Badge variant="positive" className="text-xs px-2.5 py-0.5 rounded-[8px]">
                      Confirmed
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-500">Showroom private test drive & luxury consultation</p>
                </div>

                <div className="space-y-2.5 my-auto">
                  <div className="flex items-center gap-2.5 text-xs">
                    <Calendar className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div>
                      <p className="font-semibold">Saturday, 24 October 2026</p>
                      <p className="text-[11px] font-mono text-zinc-500">14:00 - 15:30 WIB (SCBD Gallery Center)</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-2.5 rounded-[12px] bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80">
                    <Avatar fallback="FR" size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate">Faiz Rizqi</p>
                      <p className="text-[10px] text-zinc-500 truncate">Senior Client Advisor</p>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      ADVISOR
                    </Badge>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => showToast('Connecting to Senior Advisor Faiz Rizqi on WhatsApp...', 'info')}
                    className="w-full rounded-[12px] text-xs font-semibold"
                  >
                    WhatsApp Advisor
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => showToast('Appointment reschedule request submitted to concierge', 'info')}
                    className="rounded-[12px] text-xs font-semibold px-3"
                  >
                    Reschedule
                  </Button>
                </div>
              </Card>

              {/* CUSTOMER PERSPECTIVE - CARD 3: BESPOKE ATELIER SUITE */}
              <div className="lg:col-span-4 rounded-[24px] p-6 flex flex-col justify-between text-white relative overflow-hidden border border-zinc-800 shadow-tinted-lg min-h-[290px] group">
                <img
                  src="https://images.unsplash.com/photo-1617788138017-80ad40651399?w=800&auto=format&fit=crop&q=80"
                  alt="Bespoke Studio"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 image-readability-overlay"></div>

                <div className="relative z-10 flex items-center justify-between">
                  <span className="px-3 py-1 rounded-[12px] bg-black/60 backdrop-blur-md border border-white/20 text-xs font-mono text-emerald-400 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> VIP Atelier
                  </span>
                  <span className="text-[11px] font-mono text-zinc-300">Custom Tailoring</span>
                </div>

                <div className="relative z-10 my-4">
                  <h3 className="text-lg font-bold leading-snug">Bespoke Design Studio</h3>
                  <p className="text-xs text-zinc-300 mt-1">Personalize upholstery, wheel alloys, and aerodynamic carbon fiber trims.</p>
                </div>

                <Button
                  onClick={() => showToast('Consultation booked with Bespoke Atelier Director', 'success')}
                  className="relative z-10 w-full py-3 px-4 rounded-[14px] bg-white text-zinc-900 font-bold text-xs flex items-center justify-between hover:bg-zinc-100 shadow-tinted-md active:scale-[0.98]"
                >
                  <span>Consult VIP Atelier</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Visualized Component: Separator */}
      <Separator className="my-6" />

      {/* ===================================================================== */}
      {/* SECTION 04: TELEMETRY ANALYTICS & INTERACTIVE DIAGRAMS                */}
      {/* ===================================================================== */}
      <section id="sec-charts-kpi" className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              04 / Telemetry Analytics
            </span>
            <h2 className="text-base sm:text-lg font-bold">
              Interactive Telemetry Diagrams & Prioritized KPIs
            </h2>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={triggerSkeletonDemo}
            className="px-3.5 py-2 rounded-[12px] text-xs font-mono font-bold"
          >
            {t('dashboard.testSkeleton', 'Test Skeleton Shimmer')}
          </Button>
        </div>

        {/* Live Recharts Diagrams: Monthly Revenue AreaChart & Branch Fleet BarChart */}
        <DealershipCharts />

        {/* Prioritized KPI Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1 */}
          <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                {t('dashboard.monthlyRevenue', 'Monthly Revenue')}
              </span>
              <Badge variant="positive" className="px-2.5 py-0.5 rounded-[8px] text-[11px] font-bold">
                +{revenuePacing}%
              </Badge>
            </div>
            {isSkeletonActive || isSummaryLoading ? (
              <div className="py-1">
                <Skeleton className="h-7 w-32" />
              </div>
            ) : (
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold tracking-tight">{revenueFormatted}</span>
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                  ● {t('dashboard.onTarget', 'On Target')}
                </span>
              </div>
            )}
          </Card>

          {/* KPI 2 */}
          <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                {t('dashboard.spkBookings', 'SPK Bookings')}
              </span>
              <Badge variant="positive" className="px-2.5 py-0.5 rounded-[8px] text-[11px] font-bold">
                +14%
              </Badge>
            </div>
            {isSkeletonActive || isSummaryLoading ? (
              <div className="py-1">
                <Skeleton className="h-7 w-32" />
              </div>
            ) : (
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold tracking-tight">{spkTotal} Units</span>
                <span className="text-xs font-mono text-zinc-500">{t('dashboard.thisWeek', 'This week')}</span>
              </div>
            )}
          </Card>

          {/* KPI 3 */}
          <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                {t('dashboard.pendingLeases', 'Pending Leases')}
              </span>
              <Badge variant="warning" className="px-2.5 py-0.5 rounded-[8px] text-[11px] font-bold">
                Queue
              </Badge>
            </div>
            {isSkeletonActive || isSummaryLoading ? (
              <div className="py-1">
                <Skeleton className="h-7 w-32" />
              </div>
            ) : (
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold tracking-tight">{leasesTotal} Apps</span>
                <span className="text-xs font-mono text-amber-600 dark:text-amber-400 font-semibold">
                  {t('dashboard.reviewNeeded', 'Review needed')}
                </span>
              </div>
            )}
          </Card>

          {/* KPI 4 */}
          <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-3 shadow-tinted-sm">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                {t('dashboard.serviceBacklog', 'Service Backlog')}
              </span>
              <Badge variant="destructive" className="px-2.5 py-0.5 rounded-[8px] text-[11px] font-bold">
                Alert
              </Badge>
            </div>
            {isSkeletonActive || isSummaryLoading ? (
              <div className="py-1">
                <Skeleton className="h-7 w-32" />
              </div>
            ) : (
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold tracking-tight">{serviceTotal} Bays</span>
                <span className="text-xs font-mono text-rose-600 dark:text-rose-400 font-semibold">
                  {t('dashboard.overCapacity', 'Over capacity')}
                </span>
              </div>
            )}
          </Card>
        </div>
      </section>

      {/* Visualized Component: Separator */}
      <Separator className="my-6" />

      {/* ===================================================================== */}
      {/* SECTION 05: ENTERPRISE INVENTORY GRID (SEARCH & COMBOBOX)             */}
      {/* ===================================================================== */}
      <section id="sec-data-table" className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              05 / Inventory Grid
            </span>
            <h2 className="text-base sm:text-lg font-bold">
              Dealership Vehicle Lineup & Stock Control
            </h2>
          </div>
        </div>

        <Card className="rounded-[24px] shadow-tinted-md overflow-hidden flex flex-col">
          {/* Command Bar: Spotlight, Search, Combobox, and ToggleGroup */}
          <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[14px] bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                <Car className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm">Showroom_Inventory_2026.csv</h3>
                  <BadgeIndicator status="active" pulse>
                    Live Sync
                  </BadgeIndicator>
                </div>
                <p className="text-[11px] text-zinc-500">Stock availability across showroom hubs</p>
              </div>
            </div>

            {/* Filter Tools & Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Quick Spotlight Shortcut Trigger */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsCommandOpen(true)}
                className="rounded-[12px] h-10 px-3.5 text-xs gap-2 border border-zinc-200 dark:border-zinc-800 bg-surface dark:bg-surface-dark shadow-tinted-sm hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              >
                <CommandIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Spotlight</span>
                <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 font-mono text-[10px] font-medium text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                  ⌘K
                </kbd>
              </Button>

              {/* Search Field (Exact h-10, bg-surface, rounded-[12px], border tokens) */}
              <div className="flex items-center gap-2.5 bg-surface dark:bg-surface-dark px-3.5 rounded-[12px] border border-zinc-200 dark:border-zinc-800 shadow-tinted-sm h-10 hover:border-zinc-300 dark:hover:border-zinc-700 focus-within:border-zinc-400 dark:focus-within:border-zinc-600 transition-colors">
                <Search className="w-4 h-4 text-zinc-400 shrink-0" />
                <input
                  type="text"
                  id="table-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('dashboard.searchPlaceholder', 'Search model, VIN...')}
                  className="w-32 sm:w-44 bg-transparent text-xs font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
                />
              </div>

              {/* Standardized Combobox Component (Exact h-10, bg-surface, rounded-[12px], border tokens) */}
              <div className="w-52 sm:w-60">
                <Combobox
                  options={BRANCH_OPTIONS.map((b) => ({ value: b, label: b }))}
                  value={selectedBranch}
                  onValueChange={(val) => {
                    setSelectedBranch(val);
                    showToast(`Branch filter: ${val}`);
                  }}
                  icon={<Store className="w-4 h-4 text-zinc-400 shrink-0" />}
                  placeholder="Select branch..."
                  searchPlaceholder="Filter branches..."
                />
              </div>

              {/* ToggleGroup View Switcher Component */}
              <ToggleGroup
                value={viewMode}
                onValueChange={(v) => v && setViewMode(v as 'table' | 'grid')}
              >
                <ToggleGroupItem value="table" title="Table View">
                  <List className="w-3.5 h-3.5 mr-1" />
                  <span>Table</span>
                </ToggleGroupItem>
                <ToggleGroupItem value="grid" title="Grid Showcase">
                  <LayoutGrid className="w-3.5 h-3.5 mr-1" />
                  <span>Grid</span>
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
          </div>

          {/* Visualized Component: Tabs & Bulk Checkbox Action Bar */}
          <div className="px-5 py-3 bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <Tabs value={inventoryCategoryTab} onValueChange={setInventoryCategoryTab}>
              <TabsList className="bg-zinc-200/80 dark:bg-zinc-800 p-1 rounded-[12px]">
                <TabsTrigger value="all" className="rounded-[8px] text-xs font-semibold px-3 py-1">
                  All Units ({inventory.length})
                </TabsTrigger>
                <TabsTrigger value="ev" className="rounded-[8px] text-xs font-semibold px-3 py-1">
                  EV Luxury
                </TabsTrigger>
                <TabsTrigger value="suv" className="rounded-[8px] text-xs font-semibold px-3 py-1">
                  SUV Hybrid
                </TabsTrigger>
                <TabsTrigger value="fleet" className="rounded-[8px] text-xs font-semibold px-3 py-1">
                  Utility Fleet
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {selectedUnitIds.length > 0 && (
              <div className="flex items-center gap-2.5 animate-in fade-in duration-150">
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-[6px] bg-zinc-900 text-white dark:bg-white dark:text-zinc-900">
                  {selectedUnitIds.length} Selected
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    showToast(`Queued ${selectedUnitIds.length} units for batch PDI inspection`, 'success');
                    setSelectedUnitIds([]);
                  }}
                  className="h-8 text-xs rounded-[10px] px-3 font-semibold"
                >
                  Batch PDI Inspection
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedUnitIds([])}
                  className="h-8 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                >
                  Clear Selection
                </Button>
              </div>
            )}
          </div>

          {/* EmptyState Component when no units match */}
          {filteredInventory.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<Car className="w-6 h-6 text-zinc-400" />}
                title="No vehicle inventory found"
                description={`No showroom units matched "${searchQuery}" in ${selectedBranch}. Try clearing your search or switching branch.`}
                actionLabel="Clear Search Filter"
                onAction={() => {
                  setSearchQuery('');
                  setSelectedBranch('All Showroom Branches');
                  setInventoryCategoryTab('all');
                }}
              />
            </div>
          ) : viewMode === 'table' ? (
            /* Table Layout View */
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">
                    {/* Visualized Component: Checkbox (Select All) */}
                    <Checkbox
                      checked={
                        filteredInventory.length > 0 &&
                        filteredInventory.every((u) => selectedUnitIds.includes(u.id))
                      }
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedUnitIds(filteredInventory.map((u) => u.id));
                        } else {
                          setSelectedUnitIds([]);
                        }
                      }}
                      aria-label="Select all units"
                    />
                  </TableHead>
                  <TableHead>{t('dashboard.colVin', 'VIN Code')} (HoverCard)</TableHead>
                  <TableHead>{t('dashboard.colModel', 'Vehicle Model')}</TableHead>
                  <TableHead>{t('dashboard.colCategory', 'Category')}</TableHead>
                  <TableHead>{t('dashboard.colStatus', 'Stock Status')}</TableHead>
                  <TableHead>{t('dashboard.colPrice', 'Price (OTR)')}</TableHead>
                  <TableHead>{t('dashboard.colStatus', 'Status')}</TableHead>
                  <TableHead className="w-16 text-center">{t('dashboard.colAction', 'Actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInventory.map((item) => (
                  <TableRow
                    key={item.id}
                    className="hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 transition"
                  >
                    <TableCell className="text-center">
                      {/* Visualized Component: Checkbox (Row Selection) */}
                      <Checkbox
                        checked={selectedUnitIds.includes(item.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedUnitIds((prev) => [...prev, item.id]);
                          } else {
                            setSelectedUnitIds((prev) => prev.filter((id) => id !== item.id));
                          }
                        }}
                        aria-label={`Select ${item.model}`}
                      />
                    </TableCell>
                    <TableCell>
                      {/* Standardized HoverCard Component on VIN Code */}
                      <HoverCard
                        content={
                          <div className="space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold">{item.model}</span>
                              <Badge variant={item.statusType} className="text-[10px]">
                                {item.status}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-zinc-500">
                              Factory specs: Dual-Motor AWD · 520 KM WLTP range · 82 kWh Battery Pack
                            </p>
                            <div className="pt-1.5 border-t border-zinc-200 dark:border-zinc-800 flex justify-between text-[10px] font-mono text-zinc-400">
                              <span>Branch: {selectedBranch}</span>
                              <span className="text-emerald-500 font-bold">{item.price}</span>
                            </div>
                          </div>
                        }
                      >
                        <span className="cursor-help font-mono font-semibold text-zinc-900 dark:text-zinc-100 hover:text-emerald-500 transition underline underline-offset-2 decoration-zinc-300 dark:decoration-zinc-700">
                          {item.vin}
                        </span>
                      </HoverCard>
                    </TableCell>
                    <TableCell className="font-sans font-semibold">{item.model}</TableCell>
                    <TableCell className="font-sans text-zinc-500">{item.category}</TableCell>
                    <TableCell>{item.stockStatus}</TableCell>
                    <TableCell className="font-bold font-mono">{item.price}</TableCell>
                    <TableCell>
                      <Badge variant={item.statusType}>
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger className="p-1.5 rounded-[8px] hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition cursor-pointer">
                          <MoreVertical className="w-4 h-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="right">
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedSheetUnit(item);
                              setSheetActiveTab('telemetry');
                              setIsSheetOpen(true);
                            }}
                          >
                            <FileText className="w-3.5 h-3.5 text-zinc-400" />
                            <span>Inspect Telemetry & Specs</span>
                          </DropdownMenuItem>

                          {/* Contextual Actions Based on Inventory Status */}
                          {item.status === 'Available' && (
                            <>
                              <DropdownMenuItem
                                onClick={() => showToast(`Generated SPK Booking form for ${item.model}`, 'success')}
                              >
                                <FileCheck className="w-3.5 h-3.5 text-emerald-500" />
                                <span>Create SPK / Reservation</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => showToast(`VIP Test Drive scheduled for ${item.model}`, 'info')}
                              >
                                <KeyRound className="w-3.5 h-3.5 text-zinc-400" />
                                <span>Schedule Test Drive</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => showToast(`Initiated inter-branch transfer for ${item.vin}`, 'info')}
                              >
                                <Store className="w-3.5 h-3.5 text-zinc-400" />
                                <span>Transfer Branch</span>
                              </DropdownMenuItem>
                            </>
                          )}

                          {item.status === 'Hold DP' && (
                            <>
                              <DropdownMenuItem
                                onClick={() => showToast(`Verified DP clearance for ${item.vin}`, 'success')}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-amber-500" />
                                <span>Verify DP & Leasing</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => showToast(`Grace period extended 24h for ${item.vin}`, 'info')}
                              >
                                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                                <span>Extend 24h Grace Period</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  const updated = inventory.map((u) =>
                                    u.id === item.id
                                      ? { ...u, status: 'Available' as const, statusType: 'positive' as const }
                                      : u
                                  );
                                  setInventory(updated);
                                  updateStatusMutation.mutate({
                                    id: item.id,
                                    status: 'AVAILABLE',
                                    notes: `Soft-lock released for ${item.vin}`,
                                  });
                                  showToast(`Released soft-lock on ${item.vin}. Unit returned to Available.`, 'info');
                                }}
                              >
                                <Zap className="w-3.5 h-3.5 text-zinc-400" />
                                <span>Release Lock to Available</span>
                              </DropdownMenuItem>
                            </>
                          )}

                          {item.status === 'In Bay' && (
                            <>
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedSheetUnit(item);
                                  setSheetActiveTab('pdi');
                                  setIsSheetOpen(true);
                                }}
                              >
                                <Wrench className="w-3.5 h-3.5 text-amber-500" />
                                <span>Open 10-Point PDI Checklist</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => showToast(`Reassigned technician for bay inspection ${item.vin}`, 'info')}
                              >
                                <UserCheck className="w-3.5 h-3.5 text-zinc-400" />
                                <span>Assign Workshop Tech</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => showToast(`Work order WO-2026-${item.vin.slice(4)} opened`, 'info')}
                              >
                                <FileText className="w-3.5 h-3.5 text-zinc-400" />
                                <span>View Service Work Order</span>
                              </DropdownMenuItem>
                            </>
                          )}

                          {item.status === 'Reserved' && (
                            <>
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedSheetUnit(item);
                                  setSheetActiveTab('lifecycle');
                                  setIsSheetOpen(true);
                                }}
                              >
                                <Activity className="w-3.5 h-3.5 text-rose-500" />
                                <span>Track Delivery Lifecycle</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => showToast(`Ceremonial BASTK handover kit prepared for ${item.vin}`, 'success')}
                              >
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                                <span>Prepare Handover (BASTK)</span>
                              </DropdownMenuItem>
                            </>
                          )}

                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            destructive
                            onClick={() => {
                              setSelectedSheetUnit(item);
                              setIsAlertDialogOpen(true);
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{item.status === 'Reserved' || item.status === 'Hold DP' ? 'Cancel Reservation' : 'Deallocate Unit'}</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            /* Grid Showcase Layout View with AspectRatio */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-5">
              {filteredInventory.map((item) => (
                <Card
                  key={item.id}
                  className="rounded-[20px] overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-tinted-sm hover:shadow-tinted-md transition flex flex-col justify-between"
                >
                  <AspectRatio ratio={16 / 9} className="bg-zinc-100 dark:bg-zinc-800/80 relative flex items-center justify-center p-4">
                    <div className="absolute top-3 left-3">
                      <Badge variant={item.statusType} className="text-[10px]">
                        {item.status}
                      </Badge>
                    </div>
                    <div className="absolute top-3 right-3">
                      <span className="font-mono text-[11px] font-bold text-zinc-400">
                        {item.vin}
                      </span>
                    </div>
                    <CarFront className="w-14 h-14 text-zinc-300 dark:text-zinc-600" />
                    <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px] text-zinc-500 font-mono">
                      <span>{item.category}</span>
                      <span>{item.stockStatus}</span>
                    </div>
                  </AspectRatio>
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-sm leading-snug">{item.model}</h4>
                      <span className="font-mono font-bold text-emerald-500 text-sm whitespace-nowrap">
                        {item.price}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedSheetUnit(item);
                          setSheetActiveTab('telemetry');
                          setIsSheetOpen(true);
                        }}
                        className="w-full text-xs rounded-[10px] h-8"
                      >
                        Telemetry Details
                      </Button>
                      {item.status === 'In Bay' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setSelectedSheetUnit(item);
                            setSheetActiveTab('pdi');
                            setIsSheetOpen(true);
                          }}
                          className="text-xs rounded-[10px] h-8 px-3 whitespace-nowrap"
                        >
                          PDI Bay
                        </Button>
                      )}
                      {item.status === 'Reserved' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setSelectedSheetUnit(item);
                            setSheetActiveTab('lifecycle');
                            setIsSheetOpen(true);
                          }}
                          className="text-xs rounded-[10px] h-8 px-3 whitespace-nowrap"
                        >
                          Lifecycle
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Standardized Pagination Component */}
          <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-[11px] text-zinc-500 font-mono">
              Showing {filteredInventory.length} of 48 showroom units ({selectedBranch})
            </span>
            <Pagination className="mx-0 w-auto">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  />
                </PaginationItem>
                <PaginationItem>
                  <PaginationLink isActive={currentPage === 1} onClick={() => setCurrentPage(1)}>
                    1
                  </PaginationLink>
                </PaginationItem>
                <PaginationItem>
                  <PaginationLink isActive={currentPage === 2} onClick={() => setCurrentPage(2)}>
                    2
                  </PaginationLink>
                </PaginationItem>
                <PaginationItem>
                  <PaginationLink isActive={currentPage === 3} onClick={() => setCurrentPage(3)}>
                    3
                  </PaginationLink>
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext
                    onClick={() => setCurrentPage((p) => Math.min(3, p + 1))}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </Card>
      </section>

      {/* Visualized Component: Separator */}
      <Separator className="my-6" />

      {/* ===================================================================== */}
      {/* SECTION 06: FORM CONTROLS & MASKED INPUTS                             */}
      {/* ===================================================================== */}
      <section id="sec-ui-primitives" className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              06 / Form Controls
            </span>
            <h2 className="text-base sm:text-lg font-bold">
              Masked Inputs, Selects & Financing Sliders
            </h2>
          </div>
          <span className="text-[11px] text-zinc-500 font-mono">Form Controls & Sliders</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Horizontal Masked Forms & Select */}
          <Card className="rounded-[24px] p-6 space-y-4 shadow-tinted-md">
            <CardTitle className="text-xs uppercase tracking-wider text-zinc-500 font-bold">
              Masked Input Fields
            </CardTitle>
            <div className="space-y-4">
              <div className="grid grid-cols-12 items-center gap-3">
                <Label htmlFor="form-phone" className="col-span-4 text-xs font-semibold text-zinc-500">
                  WhatsApp
                </Label>
                <div className="col-span-8">
                  <Input
                    id="form-phone"
                    type="tel"
                    value={phoneMaskVal}
                    onChange={(e) => handlePhoneMaskInput(e.target.value)}
                    placeholder="+62 8__"
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-12 items-center gap-3">
                <Label htmlFor="form-vin" className="col-span-4 text-xs font-semibold text-zinc-500">
                  VIN Code
                </Label>
                <div className="col-span-8">
                  <Input
                    id="form-vin"
                    type="text"
                    value={vinMaskVal}
                    maxLength={8}
                    onChange={(e) => handleVinMaskInput(e.target.value, setVinMaskVal)}
                    placeholder="VIN-####"
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-12 items-center gap-3 pt-1">
                <Label className="col-span-4 text-xs font-semibold text-zinc-500">
                  Branch
                </Label>
                <div className="col-span-8">
                  <Select value={selectedBranchForm} onValueChange={setSelectedBranchForm}>
                    <SelectTrigger className="rounded-[12px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BSD Flagship Hub">BSD Flagship Hub</SelectItem>
                      <SelectItem value="SCBD Gallery Center">SCBD Gallery Center</SelectItem>
                      <SelectItem value="PIK 2 Waterfront Hub">PIK 2 Waterfront Hub</SelectItem>
                      <SelectItem value="Surabaya West Hub">Surabaya West Hub</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </Card>

          {/* Card 2: Interactive Financing Slider Calculator */}
          <Card className="rounded-[24px] p-6 space-y-4 shadow-tinted-md">
            <CardTitle className="text-xs uppercase tracking-wider text-zinc-500 font-bold">
              Credit & Financing Calculator
            </CardTitle>
            <div className="space-y-3">
              {/* DP Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-zinc-500">Down Payment (DP):</span>
                  <span className="font-mono font-bold px-2 py-0.5 rounded-[8px] bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white">
                    {dpSlider}% (€{dpAmount.toLocaleString()})
                  </span>
                </div>
                <Slider value={dpSlider} min={15} max={60} step={5} onValueChange={setDpSlider} />
              </div>

              {/* Tenure Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-zinc-500">Loan Tenure:</span>
                  <span className="font-mono font-bold px-2 py-0.5 rounded-[8px] bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white">
                    {tenureSlider} Months ({tenureSlider / 12} Yrs)
                  </span>
                </div>
                <Slider value={tenureSlider} min={12} max={60} step={12} onValueChange={setTenureSlider} />
              </div>

              {/* Monthly Installment Pill */}
              <div className="p-3 rounded-[14px] bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 flex justify-between items-center text-xs">
                <span className="text-zinc-500">Estimated Monthly:</span>
                <span className="font-mono font-bold text-emerald-500">€{monthlyInstallment.toLocaleString()} / mo</span>
              </div>
            </div>
          </Card>

          {/* Card 3: Switch Toggles & Payment Method Radios */}
          <Card className="rounded-[24px] p-6 space-y-4 shadow-tinted-md">
            <CardTitle className="text-xs uppercase tracking-wider text-zinc-500 font-bold">
              Operational Switches & Payment
            </CardTitle>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-xs font-semibold block cursor-pointer">Showroom Ready (PDI)</Label>
                  <span className="text-[11px] text-zinc-500">Unit passed 10-point inspection</span>
                </div>
                <Switch checked={isReadySwitch} onCheckedChange={setIsReadySwitch} />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-xs font-semibold block cursor-pointer">3-Year Factory Warranty</Label>
                  <span className="text-[11px] text-zinc-500">100,000 KM coverage active</span>
                </div>
                <Switch checked={isWarrantySwitch} onCheckedChange={setIsWarrantySwitch} />
              </div>

              {/* Radio Group Payment */}
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <Label className="text-xs font-semibold text-zinc-500">Payment Channel:</Label>
                <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="grid grid-cols-3 gap-2">
                  <div
                    onClick={() => setPaymentMethod('cash')}
                    className={`p-2 rounded-[10px] border cursor-pointer text-center text-[11px] transition ${
                      paymentMethod === 'cash'
                        ? 'border-zinc-950 dark:border-white bg-zinc-100 dark:bg-zinc-800 font-bold'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                    }`}
                  >
                    Cash
                  </div>
                  <div
                    onClick={() => setPaymentMethod('transfer')}
                    className={`p-2 rounded-[10px] border cursor-pointer text-center text-[11px] transition ${
                      paymentMethod === 'transfer'
                        ? 'border-zinc-950 dark:border-white bg-zinc-100 dark:bg-zinc-800 font-bold'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                    }`}
                  >
                    Transfer
                  </div>
                  <div
                    onClick={() => setPaymentMethod('leasing')}
                    className={`p-2 rounded-[10px] border cursor-pointer text-center text-[11px] transition ${
                      paymentMethod === 'leasing'
                        ? 'border-zinc-950 dark:border-white bg-zinc-100 dark:bg-zinc-800 font-bold'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                    }`}
                  >
                    Financing
                  </div>
                </RadioGroup>
              </div>
            </div>
          </Card>

          {/* Card 4: Quotation Terms & PDI Certification (Textarea & Checkbox) */}
          <Card className="rounded-[24px] p-6 space-y-4 shadow-tinted-md flex flex-col justify-between">
            <div>
              <CardTitle className="text-xs uppercase tracking-wider text-zinc-500 font-bold mb-2">
                Quotation Notes & VIP Options
              </CardTitle>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="quote-notes" className="text-xs font-semibold text-zinc-500">
                    Official Quotation Terms (`Textarea`):
                  </Label>
                  <Textarea
                    id="quote-notes"
                    value={quoteNotes}
                    onChange={(e) => setQuoteNotes(e.target.value)}
                    placeholder="Specify delivery timeline, custom interior requests, or trade-in valuation..."
                    className="min-h-[85px] text-xs resize-none"
                  />
                </div>

                <div className="flex items-center space-x-2 pt-1">
                  <Checkbox
                    id="pdi-cert-checkbox"
                    checked={isPdiCertified}
                    onCheckedChange={(c) => {
                      setIsPdiCertified(!!c);
                      showToast(c ? 'VIP PDI Certification attached to quotation' : 'PDI Certificate removed', 'info');
                    }}
                  />
                  <Label htmlFor="pdi-cert-checkbox" className="text-xs font-semibold cursor-pointer">
                    Certified 10-Point PDI Inspection (`Checkbox`)
                  </Label>
                </div>
              </div>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => showToast('Quotation notes and PDI options updated', 'success')}
              className="w-full rounded-[12px] text-xs mt-3"
            >
              Update Quotation Specs
            </Button>
          </Card>
        </div>
      </section>

      {/* Visualized Component: Separator */}
      <Separator className="my-6" />

      {/* ===================================================================== */}
      {/* SECTION 07: OVERLAYS, MODALS, ACCORDIONS & FEEDBACK                   */}
      {/* ===================================================================== */}
      <section id="sec-overlays-feedback" className="space-y-4 pb-8">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              07 / Overlays & Feedback
            </span>
            <h2 className="text-base sm:text-lg font-bold">
              Modals, Slide-Over Drawers & Collapsible Specs
            </h2>
          </div>
          <span className="text-[11px] text-zinc-500 font-mono">AlertDialog · Sheet · Accordion</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Modal Triggers & Destructive Confirmation */}
          <Card className="rounded-[24px] p-6 space-y-4 shadow-tinted-md flex flex-col justify-between">
            <div>
              <CardTitle className="text-xs uppercase tracking-wider text-zinc-500 font-bold mb-2">
                Dialog & Confirmation Overlays
              </CardTitle>
              <p className="text-xs text-zinc-500">
                Centered modal overlays with fixed layout header and calibrated destructive action confirmations.
              </p>
            </div>

            <div className="space-y-3">
              <Button
                onClick={() => setIsModalOpen(true)}
                className="w-full py-2.5 rounded-[12px] text-xs font-semibold shadow-tinted-sm cursor-pointer"
              >
                Open Register Unit Dialog
              </Button>
              <Button
                variant="destructive"
                onClick={() => setIsAlertDialogOpen(true)}
                className="w-full py-2.5 rounded-[12px] text-xs font-semibold cursor-pointer"
              >
                Test Cancel Reservation Alert
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setSelectedSheetUnit(inventory[0]);
                  setIsSheetOpen(true);
                }}
                className="w-full py-2.5 rounded-[12px] text-xs font-semibold cursor-pointer"
              >
                Open Telemetry Slide-Over Sheet
              </Button>
            </div>
          </Card>

          {/* Card 2: Vehicle Specs Collapsible Accordion */}
          <Card className="rounded-[24px] p-6 space-y-4 shadow-tinted-md">
            <CardTitle className="text-xs uppercase tracking-wider text-zinc-500 font-bold">
              Vehicle Specs Collapsible Accordion
            </CardTitle>
            <Accordion type="single" defaultValue="powertrain">
              <AccordionItem value="powertrain">
                <AccordionTrigger>Powertrain & Battery Architecture</AccordionTrigger>
                <AccordionContent>
                  Dual-motor all-wheel drive producing 450 HP (335 kW) and 640 Nm instant torque. 82 kWh Liquid-Cooled Lithium NMC battery with 520 KM WLTP range.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="dimensions">
                <AccordionTrigger>Dimensions & Cargo Capacity</AccordionTrigger>
                <AccordionContent>
                  Length 4,885 mm, Width 1,890 mm, Height 1,450 mm. Rear trunk capacity 540 Liters plus 65 Liters front frunk storage.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="warranty">
                <AccordionTrigger>Factory Warranty & Coverage</AccordionTrigger>
                <AccordionContent>
                  Comprehensive 3-Year / 100,000 KM factory bumper-to-bumper warranty. 8-Year / 160,000 KM high-voltage battery guarantee.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </Card>

          {/* Card 3: Feedback Alerts & Standard Avatars */}
          <Card className="rounded-[24px] p-6 space-y-4 shadow-tinted-md flex flex-col justify-between">
            <CardTitle className="text-xs uppercase tracking-wider text-zinc-500 font-bold">
              Status Alerts & Team Avatars
            </CardTitle>

            <div className="space-y-3">
              <Alert variant="info">
                <AlertTitle>Telemetry Live Sync</AlertTitle>
                <AlertDescription>5 Showroom branches synchronizing every 30 seconds.</AlertDescription>
              </Alert>

              <Alert variant="warning">
                <AlertTitle>Grace Period Alert</AlertTitle>
                <AlertDescription>Unit VIN-8814 payment window expires in 4 hours.</AlertDescription>
              </Alert>
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <Avatar fallback="RW" size="md" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold truncate">Revaldi Winata</p>
                <p className="text-[10px] font-mono text-zinc-400 truncate">Showroom Lead & Architect</p>
              </div>
              <Tooltip content="Verified Dealership Administrator">
                <Badge variant="outline" className="text-[10px] font-mono cursor-help">
                  ADMIN
                </Badge>
              </Tooltip>
            </div>
          </Card>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SHADCN DIALOG: REGISTER NEW VEHICLE UNIT                              */}
      {/* ===================================================================== */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent onClose={() => setIsModalOpen(false)}>
          <DialogHeader>
            <DialogTitle>Register Showroom Unit</DialogTitle>
            <DialogDescription>
              Enter vehicle VIN code and showroom model details to register.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveUnit} className="space-y-4">
            <div className="space-y-4">
              <div className="grid grid-cols-12 items-center gap-3">
                <Label
                  htmlFor="modal-vin"
                  className="col-span-4 text-xs font-semibold text-zinc-500"
                >
                  VIN Code (Masked)
                </Label>
                <div className="col-span-8">
                  <Input
                    id="modal-vin"
                    type="text"
                    value={modalVin}
                    maxLength={8}
                    onChange={(e) => handleVinMaskInput(e.target.value, setModalVin)}
                    className="font-mono text-xs"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-12 items-center gap-3">
                <Label
                  htmlFor="modal-model"
                  className="col-span-4 text-xs font-semibold text-zinc-500"
                >
                  Vehicle Model Name
                </Label>
                <div className="col-span-8">
                  <Input
                    id="modal-model"
                    type="text"
                    value={modalModel}
                    onChange={(e) => setModalModel(e.target.value)}
                    placeholder="e.g. Horizon Cross SUV"
                    className="text-xs"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-12 items-center gap-3">
                <Label
                  htmlFor="modal-price"
                  className="col-span-4 text-xs font-semibold text-zinc-500"
                >
                  Price (OTR)
                </Label>
                <div className="col-span-8">
                  <Input
                    id="modal-price"
                    type="text"
                    value={modalPrice}
                    onChange={(e) => setModalPrice(e.target.value)}
                    className="font-mono text-xs"
                    required
                  />
                </div>
              </div>

              {/* Standardized FileUpload Component for SPK Transfer Slip */}
              <div className="pt-2">
                <FileUpload
                  label="Upload SPK Booking Deposit or Transfer Slip (PDF/Image)"
                  accept="image/*,.pdf"
                  maxSizeMB={5}
                  onFileSelect={(f) => showToast(`Attached document: ${f.name}`, 'success')}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsModalOpen(false)}
                className="rounded-[12px]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                className="rounded-[12px] shadow-tinted-sm"
              >
                Save Unit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===================================================================== */}
      {/* ALERT DIALOG: CANCEL RESERVATION (DESTRUCTIVE ACTION)                 */}
      {/* ===================================================================== */}
      <AlertDialog open={isAlertDialogOpen} onOpenChange={setIsAlertDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Vehicle Reservation?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will release the soft-lock on vehicle VIN-8814 back to AVAILABLE inventory across all showroom branches. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsAlertDialogOpen(false)}>
              Back
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setIsAlertDialogOpen(false);
                const targetUnit = inventory.find((u) => u.vin === 'VIN-8814') || inventory[0];
                if (targetUnit) {
                  setInventory((prev) =>
                    prev.map((u) =>
                      u.id === targetUnit.id
                        ? { ...u, status: 'Available' as const, statusType: 'positive' as const }
                        : u
                    )
                  );
                  updateStatusMutation.mutate({
                    id: targetUnit.id,
                    status: 'AVAILABLE',
                    notes: 'Reservation cancelled, soft-lock released to AVAILABLE',
                  });
                }
                showToast('Vehicle reservation cancelled. Unit returned to AVAILABLE status.', 'warning');
              }}
            >
              Cancel Reservation
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ===================================================================== */}
      {/* SHEET DRAWER: VEHICLE TELEMETRY & MULTI-ROLE INSPECTION SUITE         */}
      {/* ===================================================================== */}
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen} maxWidth="max-w-2xl">
        <SheetContent onClose={() => setIsSheetOpen(false)} className="overflow-y-auto">
          <div className="space-y-4">
            <SheetHeader>
              <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
                <div className="flex items-center gap-2">
                  <SheetTitle className="text-lg font-bold">{selectedSheetUnit?.model || 'Apex GT Electric Sedan'}</SheetTitle>
                  <BadgeIndicator status="active" pulse>
                    Telemetry Live
                  </BadgeIndicator>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-[6px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                    {selectedSheetUnit?.vin || 'VIN-9920'}
                  </span>
                  <Badge variant={selectedSheetUnit?.statusType || 'positive'}>
                    {selectedSheetUnit?.status || 'Available'}
                  </Badge>
                </div>
              </div>
              <SheetDescription>
                Physical vehicle inspection, technical powertrain architecture, 10-point PDI checklist, and branch custody audit.
              </SheetDescription>

              {/* Inspection Sheet Sub-Navigation Tabs */}
              <div className="flex items-center gap-1.5 pt-3 border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setSheetActiveTab('telemetry')}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold whitespace-nowrap transition ${
                    sheetActiveTab === 'telemetry'
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  Telemetry & Specs
                </button>
                <button
                  type="button"
                  onClick={() => setSheetActiveTab('pdi')}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                    sheetActiveTab === 'pdi'
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>PDI Checklist ({selectedSheetUnit?.pdiScore || '10/10'})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSheetActiveTab('mutation')}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                    sheetActiveTab === 'mutation'
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>Branch Mutation Log</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSheetActiveTab('lifecycle')}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                    sheetActiveTab === 'lifecycle'
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Order Lifecycle</span>
                </button>
              </div>
            </SheetHeader>

            {/* TAB 1: TELEMETRY & DETAILED TECHNICAL SPECIFICATIONS */}
            {sheetActiveTab === 'telemetry' && (
              <div className="space-y-4 animate-in fade-in-50 duration-200">
                {/* Standardized AspectRatio Media Component */}
                <AspectRatio ratio={16 / 9} className="rounded-[16px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center relative overflow-hidden">
                  <CarFront className="w-20 h-20 text-zinc-300 dark:text-zinc-600" />
                  <div className="absolute top-3 left-3">
                    <Badge variant={selectedSheetUnit?.statusType || 'positive'}>
                      {selectedSheetUnit?.status || 'Available'}
                    </Badge>
                  </div>
                  <div className="absolute top-3 right-3 font-mono text-xs font-bold text-zinc-500 bg-surface/85 dark:bg-surface-dark/85 px-2.5 py-1 rounded-[8px] border border-zinc-200 dark:border-zinc-700">
                    {selectedSheetUnit?.vin || 'VIN-9920'}
                  </div>
                  <div className="absolute bottom-3 right-3 font-mono text-sm font-bold text-emerald-500 bg-surface/90 dark:bg-surface-dark/90 px-3 py-1 rounded-[8px] border border-zinc-200 dark:border-zinc-700">
                    {selectedSheetUnit?.price || '€85,400'}
                  </div>
                </AspectRatio>

                {/* Quick Telemetry Grid (6 Metrics) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-[14px] bg-zinc-100/70 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/80">
                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">Current Hub</span>
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate block mt-0.5">
                      {selectedSheetUnit?.branch || selectedBranch}
                    </span>
                  </div>
                  <div className="p-3 rounded-[14px] bg-zinc-100/70 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/80">
                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">Odometer</span>
                    <span className="text-xs font-bold font-mono text-zinc-900 dark:text-zinc-100 block mt-0.5">
                      {selectedSheetUnit?.odometer || '14 KM'}
                    </span>
                  </div>
                  <div className="p-3 rounded-[14px] bg-zinc-100/70 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/80">
                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">Model Year</span>
                    <span className="text-xs font-bold font-mono text-zinc-900 dark:text-zinc-100 block mt-0.5">
                      {selectedSheetUnit?.year || 2026}
                    </span>
                  </div>
                  <div className="p-3 rounded-[14px] bg-zinc-100/70 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/80">
                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">PDI Certification</span>
                    <span className="text-xs font-bold font-mono text-emerald-500 block mt-0.5">
                      {selectedSheetUnit?.pdiScore || '10/10 Passed'}
                    </span>
                  </div>
                  <div className="p-3 rounded-[14px] bg-zinc-100/70 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/80">
                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">Exterior Paint</span>
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate block mt-0.5">
                      {selectedSheetUnit?.exteriorColor || 'Obsidian Black'}
                    </span>
                  </div>
                  <div className="p-3 rounded-[14px] bg-zinc-100/70 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/80">
                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">Interior Upholstery</span>
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate block mt-0.5">
                      {selectedSheetUnit?.interiorColor || 'Saddle Tan Nappa'}
                    </span>
                  </div>
                </div>

                {/* Technical Specifications Spec-Sheet */}
                <div className="space-y-2 pt-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 font-mono">
                    Technical Specifications
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-zinc-200 dark:border-zinc-800">
                      <span className="text-zinc-500">Powertrain & Architecture:</span>
                      <span className="font-semibold text-right">{selectedSheetUnit?.powertrain || 'Dual-Motor AWD (450 HP / 640 Nm)'}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-zinc-200 dark:border-zinc-800">
                      <span className="text-zinc-500">Battery Pack & Range:</span>
                      <span className="font-semibold text-right">{selectedSheetUnit?.batteryRange || '82 kWh Lithium NMC · 520 KM WLTP'}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-zinc-200 dark:border-zinc-800">
                      <span className="text-zinc-500">Transmission & Drivetrain:</span>
                      <span className="font-semibold text-right">{selectedSheetUnit?.transmission || '1-Speed Direct Drive Automatic'}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-zinc-200 dark:border-zinc-800">
                      <span className="text-zinc-500">Fast Charging Capability:</span>
                      <span className="font-mono text-emerald-500 font-bold text-right">350 kW DC Fast-Charge (10-80% in 18 Min)</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-zinc-200 dark:border-zinc-800">
                      <span className="text-zinc-500">Warranty Coverage:</span>
                      <span className="font-semibold text-right">3-Yr / 100,000 KM Bumper + 8-Yr High-Voltage Guarantee</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: INTERACTIVE 10-POINT PDI (PRE-DELIVERY INSPECTION) CHECKLIST */}
            {sheetActiveTab === 'pdi' && (
              <div className="space-y-4 animate-in fade-in-50 duration-200">
                {/* Score Header & Inspector Card */}
                <div className="p-4 rounded-[16px] bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-mono uppercase text-zinc-500 block">PDI Inspection Status</span>
                    <h4 className="font-bold text-base mt-0.5 flex items-center gap-2">
                      <span>{selectedSheetUnit?.pdiScore || '10/10 Passed'}</span>
                      <Badge variant="positive" className="text-[10px]">
                        DIN 70020 Verified
                      </Badge>
                    </h4>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Avatar fallback="DP" size="sm" />
                    <div>
                      <p className="text-xs font-bold leading-tight">Doni Pratama</p>
                      <p className="text-[10px] font-mono text-zinc-500">Master Workshop Tech</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs text-zinc-500 font-mono">
                    <span>10-Point Technical Checkpoints</span>
                    <span>Click checkpoint to toggle state</span>
                  </div>

                  <div className="space-y-2">
                    {(selectedSheetUnit?.pdiChecklist || createDefaultPdiChecklist(10)).map((chk) => (
                      <div
                        key={chk.id}
                        onClick={() => handleTogglePdiItem(chk.id)}
                        className={`p-3 rounded-[12px] border transition cursor-pointer flex items-center justify-between gap-3 ${
                          chk.passed
                            ? 'bg-surface dark:bg-surface-dark border-emerald-500/40 hover:border-emerald-500'
                            : 'bg-amber-500/5 border-amber-500/40 hover:border-amber-500'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div
                            className={`w-5 h-5 rounded-[6px] flex items-center justify-center shrink-0 mt-0.5 ${
                              chk.passed ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-zinc-950 font-bold'
                            }`}
                          >
                            {chk.passed ? <Check className="w-3.5 h-3.5" /> : '!'}
                          </div>
                          <div>
                            <p className="text-xs font-semibold leading-snug">{chk.label}</p>
                            <span className="text-[10px] font-mono text-zinc-400">
                              Category: {chk.category} · Verified by {chk.inspector}
                            </span>
                          </div>
                        </div>
                        <Badge variant={chk.passed ? 'positive' : 'warning'} className="text-[10px] shrink-0">
                          {chk.passed ? 'Passed' : 'In Progress'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: BRANCH MUTATION & CHAIN-OF-CUSTODY LOG */}
            {sheetActiveTab === 'mutation' && (
              <div className="space-y-4 animate-in fade-in-50 duration-200">
                <div className="p-3.5 rounded-[16px] bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">Active Custody</span>
                    <span className="text-xs font-bold">{selectedSheetUnit?.branch || selectedBranch}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => showToast(`Initiated inter-branch dispatch request for ${selectedSheetUnit?.vin}`, 'info')}
                    className="h-8 text-xs rounded-[10px] px-3 gap-1.5"
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>Transfer Branch</span>
                  </Button>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 font-mono">
                    Movement & Transfer Audit Trail
                  </h4>

                  <div className="space-y-2.5">
                    {(selectedSheetUnit?.mutationLogs || createDefaultMutationLogs(selectedBranch, selectedSheetUnit?.vin || 'VIN-9920')).map((log) => (
                      <div
                        key={log.id}
                        className="p-3.5 rounded-[14px] bg-surface dark:bg-surface-dark border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] text-zinc-500">{log.timestamp}</span>
                          <Badge variant="secondary" className="text-[10px]">
                            {log.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 font-medium">
                          <span className="text-zinc-500">{log.fromLocation}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          <span className="font-bold text-zinc-900 dark:text-zinc-100">{log.toLocation}</span>
                        </div>
                        <p className="text-[11px] text-zinc-500 leading-relaxed">
                          {log.notes}
                        </p>
                        <div className="pt-1.5 border-t border-zinc-200 dark:border-zinc-800 text-[10px] font-mono text-zinc-400">
                          Authorized Dispatcher: {log.dispatcher}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: ORDER DELIVERY LIFECYCLE (6-STAGE PIPELINE) */}
            {sheetActiveTab === 'lifecycle' && (
              <div className="space-y-4 animate-in fade-in-50 duration-200">
                <div className="p-3.5 rounded-[16px] bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">Lifecycle Stage</span>
                    <span className="text-xs font-bold text-emerald-500">Stage 03 / 06 · Leasing Verification</span>
                  </div>
                  <Badge variant="positive" className="text-[10px]">
                    On Track
                  </Badge>
                </div>

                <div className="pt-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3 font-mono">
                    Order Delivery Lifecycle Tracking
                  </h4>
                  <Timeline steps={ORDER_LIFECYCLE_STEPS} />
                </div>
              </div>
            )}

            {/* Standardized ScrollArea for Real-Time Telemetry Diagnostic Logs */}
            <div className="pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2 font-mono flex items-center justify-between">
                <span>Diagnostic Logs (CAN-Bus / OBD Telematics)</span>
                <span className="text-emerald-500 text-[10px]">● 250 Hz Bus Active</span>
              </h4>
              <ScrollArea maxHeight="100px" className="rounded-[12px] bg-zinc-100 dark:bg-zinc-800/60 p-3 border border-zinc-200 dark:border-zinc-700/80 font-mono text-[10px] space-y-1 text-zinc-500">
                <p className="text-emerald-500">✓ [14:02:18] High-voltage BMS module passed diagnostic scan (Cell variance &lt; 0.02V)</p>
                <p>✓ [14:15:33] Brake torque calibration sensor aligned with DIN 70020 standard</p>
                <p>✓ [14:28:44] Telematics SIM eSIM connectivity established on APN 4G/LTE</p>
                <p>✓ [15:02:11] Cabin HVAC filtration test completed with PM2.5 at 0 ug/m3</p>
                <p className="text-zinc-400">● [15:30:00] Unit awaiting final ceremonial polish before branch handover</p>
              </ScrollArea>
            </div>
          </div>

          {/* Contextual Action Footer based on Unit Status */}
          <SheetFooter className="mt-4 flex-col sm:flex-row gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => showToast('PDI Inspection & Diagnostic Report exported as PDF', 'success')}
              className="w-full sm:w-auto text-xs rounded-[12px]"
            >
              Export PDF Report
            </Button>
            {selectedSheetUnit?.status === 'Available' ? (
              <Button
                size="sm"
                onClick={() => {
                  setIsSheetOpen(false);
                  showToast(`SPK Booking reservation initiated for ${selectedSheetUnit.model}`, 'success');
                }}
                className="w-full sm:w-auto text-xs rounded-[12px] shadow-tinted-sm"
              >
                Issue SPK / Booking Fee
              </Button>
            ) : selectedSheetUnit?.status === 'Hold DP' ? (
              <Button
                size="sm"
                onClick={() => {
                  setIsSheetOpen(false);
                  showToast(`DP & Leasing clearance verified for ${selectedSheetUnit.vin}`, 'success');
                }}
                className="w-full sm:w-auto text-xs rounded-[12px] shadow-tinted-sm bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold"
              >
                Verify DP & Lease Clearance
              </Button>
            ) : selectedSheetUnit?.status === 'In Bay' ? (
              <Button
                size="sm"
                onClick={() => {
                  setIsSheetOpen(false);
                  showToast(`PDI 10-Point checkup signed off for ${selectedSheetUnit.vin}`, 'success');
                }}
                className="w-full sm:w-auto text-xs rounded-[12px] shadow-tinted-sm"
              >
                Sign Off Bay PDI Checklist
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => {
                  setIsSheetOpen(false);
                  showToast(`Initiated ceremonial key handover for ${selectedSheetUnit?.vin || 'VIN-9920'}`, 'success');
                }}
                className="w-full sm:w-auto text-xs rounded-[12px] shadow-tinted-sm"
              >
                Proceed to Key Handover Ceremony
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Standardized CommandDialog Spotlight Component */}
      <CommandDialog open={isCommandOpen} onOpenChange={setIsCommandOpen}>
        <CommandInput placeholder="Type a command, model name, or branch..." />
        <CommandList>
          <CommandEmpty>No matching dealership results found.</CommandEmpty>
          <CommandGroup heading="Showroom Actions">
            <CommandItem
              onClick={() => {
                setIsCommandOpen(false);
                setIsModalOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4 text-emerald-500" />
              <span>Register New Showroom Unit</span>
              <CommandShortcut>⌘N</CommandShortcut>
            </CommandItem>
            <CommandItem
              onClick={() => {
                setIsCommandOpen(false);
                triggerSkeletonDemo();
              }}
            >
              <Sparkles className="mr-2 h-4 w-4 text-sky-500" />
              <span>Simulate Telemetry Sync Shimmer</span>
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Vehicle Models">
            {inventory.map((v) => (
              <CommandItem
                key={v.id}
                onClick={() => {
                  setIsCommandOpen(false);
                  setSelectedSheetUnit(v);
                  setIsSheetOpen(true);
                }}
              >
                <Car className="mr-2 h-4 w-4 text-zinc-400" />
                <span>{v.model}</span>
                <span className="ml-auto font-mono text-[10px] text-zinc-400">{v.vin}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Showroom Hub Branches">
            {BRANCH_OPTIONS.map((b) => (
              <CommandItem
                key={b}
                onClick={() => {
                  setIsCommandOpen(false);
                  setSelectedBranch(b);
                  showToast(`Switched to branch: ${b}`);
                }}
              >
                <Store className="mr-2 h-4 w-4 text-zinc-400" />
                <span>{b}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      {/* ===================================================================== */}
      {/* TOAST NOTIFICATION CONTAINER (MOVED TO BOTTOM TO PREVENT EXTRA SPACE) */}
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

export default DashboardPage;
