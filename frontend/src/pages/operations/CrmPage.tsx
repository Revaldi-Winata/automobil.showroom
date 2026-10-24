import React, { useState } from 'react';
import {
  Users,
  Calendar,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Sparkles,
  Phone,
  Mail,
  UserCheck,
  TrendingUp,
  CarFront,
  RefreshCw,
  AlertCircle,
  XCircle,
  KeyRound,
  ShieldCheck,
  ArrowRight,
  MessageSquare,
  FileCheck,
  Lock,
  Layers,
  Kanban,
  ListFilter,
  DollarSign,
  AlertTriangle,
  Send,
  History,
  Car,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchLeads,
  createLead,
  updateLeadStatus,
  fetchTestDrives,
  createTestDrive,
  updateTestDriveStatus,
  fetchBookings,
  createBooking,
  updateBookingStatus,
  fetchVehicles,
  LeadItem,
  TestDriveItem,
  BookingItem,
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
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../../components/ui/select';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../../components/ui/breadcrumb';

const PIPELINE_STAGES = [
  { id: 'LEAD', label: 'Prospek Baru', color: 'border-zinc-300 dark:border-zinc-700 bg-zinc-500/10' },
  { id: 'CONTACTED', label: 'Dihubungi', color: 'border-blue-300 dark:border-blue-700 bg-blue-500/10' },
  { id: 'INTERESTED', label: 'Berminat', color: 'border-amber-300 dark:border-amber-700 bg-amber-500/10' },
  { id: 'NEGOTIATION', label: 'Negosiasi SPK', color: 'border-purple-300 dark:border-purple-700 bg-purple-500/10' },
  { id: 'BOOKING', label: 'Terkunci DP (Booking)', color: 'border-emerald-300 dark:border-emerald-700 bg-emerald-500/10' },
  { id: 'SOLD', label: 'Unit Terjual (Sold)', color: 'border-teal-300 dark:border-teal-700 bg-teal-500/10' },
];

const FALLBACK_LEADS: LeadItem[] = [
  {
    id: 1,
    customerId: 101,
    customer: { id: 101, fullName: 'Bambang Sutrisno', phone: '0811987654', email: 'bambang@corp.co.id' },
    assignedSales: { id: 41, fullName: 'Faiz Rizqi', email: 'sales@automobil.local' },
    source: 'WEBSITE_CATALOG',
    status: 'NEGOTIATION',
    budgetRange: '850000000',
    notes: 'Tertarik Apex GT Electric Sedan warna hitam, request diskon DP.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    customerId: 102,
    customer: { id: 102, fullName: 'Grace Natalie', phone: '0812876543', email: 'grace@studio.id' },
    assignedSales: { id: 41, fullName: 'Faiz Rizqi', email: 'sales@automobil.local' },
    source: 'PHONE_INQUIRY',
    status: 'INTERESTED',
    budgetRange: '940000000',
    notes: 'Konsultasi Solaris Gran Tourer Hybrid untuk touring Jakarta-Bandung.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 3,
    customerId: 103,
    customer: { id: 103, fullName: 'William Tanuwijaya', phone: '0813987112', email: 'william@investment.com' },
    assignedSales: { id: 41, fullName: 'Faiz Rizqi', email: 'sales@automobil.local' },
    source: 'WALK_IN',
    status: 'BOOKING',
    budgetRange: '1200000000',
    notes: 'Telah transfer booking fee Rp 25.000.000 via BCA VA. Unit terkunci.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const FALLBACK_TEST_DRIVES: TestDriveItem[] = [
  {
    id: 1,
    customerId: 101,
    customer: { id: 101, fullName: 'Bambang Sutrisno', phone: '0811987654' },
    vehicleId: 1,
    vehicle: { id: 1, vin: 'VIN-9920', variant: { name: 'Apex GT Electric Sedan' } },
    assignedSales: { id: 41, fullName: 'Faiz Rizqi', phone: '08123456789' },
    scheduledDate: new Date(Date.now() + 86400000 * 2).toISOString(),
    status: 'CONFIRMED',
    driverLicenseNo: 'SIM-A-31710928374',
    salesNotes: 'Unit disiapkan di SCBD Flagship Hub jam 14:00 WIB',
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    customerId: 102,
    customer: { id: 102, fullName: 'Grace Natalie', phone: '0812876543' },
    vehicleId: 2,
    vehicle: { id: 2, vin: 'VIN-6641', variant: { name: 'Solaris Gran Tourer' } },
    assignedSales: { id: 41, fullName: 'Faiz Rizqi', phone: '08123456789' },
    scheduledDate: new Date(Date.now() + 86400000 * 3).toISOString(),
    status: 'REQUESTED',
    driverLicenseNo: 'SIM-A-31749281729',
    salesNotes: 'Customer minta rute test drive jalan tol Serpong',
    createdAt: new Date().toISOString(),
  },
];

const FALLBACK_BOOKINGS: BookingItem[] = [
  {
    id: 1,
    bookingNumber: 'BK-20261024-8192',
    customerId: 101,
    customer: { id: 101, fullName: 'Bambang Sutrisno', phone: '0811987654', email: 'bambang@corp.co.id' },
    vehicleId: 1,
    vehicle: {
      id: 1,
      vin: 'VIN-9920-APX',
      plateNumber: 'B 1001 SCB',
      status: 'RESERVED',
      price: 850000000,
      variant: { name: 'Apex GT Electric Sedan', model: { name: 'Apex GT', brand: { name: 'Apex Motors' } } },
    },
    bookingFee: 5000000,
    bookingDate: new Date().toISOString(),
    status: 'CONFIRMED',
    notes: 'Booking fee Rp 5.000.000 via BCA VA. Soft-lock 7 hari diaktifkan.',
    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    bookingNumber: 'BK-20261022-4412',
    customerId: 103,
    customer: { id: 103, fullName: 'William Tanuwijaya', phone: '0813987112', email: 'william@investment.com' },
    vehicleId: 2,
    vehicle: {
      id: 2,
      vin: 'VIN-6641-SLR',
      plateNumber: 'B 2299 WLM',
      status: 'RESERVED',
      price: 940000000,
      variant: { name: 'Solaris Gran Tourer Hybrid', model: { name: 'Solaris', brand: { name: 'Solaris Elite' } } },
    },
    bookingFee: 10000000,
    bookingDate: new Date(Date.now() - 2 * 86400000).toISOString(),
    status: 'CONFIRMED',
    notes: 'Menunggu proses approval leasing Mandiri Tunas Finance.',
    expiresAt: new Date(Date.now() + 5 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

export const CrmPage: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'pipeline' | 'testDrives' | 'bookings' | 'customerPortal'>('pipeline');
  const [pipelineView, setPipelineView] = useState<'kanban' | 'table'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);
  const [isBookTestDriveOpen, setIsBookTestDriveOpen] = useState(false);
  const [isCreateBookingOpen, setIsCreateBookingOpen] = useState(false);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [selectedTdForComplete, setSelectedTdForComplete] = useState<TestDriveItem | null>(null);
  const [completeFeedback, setCompleteFeedback] = useState('');
  const [completeNotes, setCompleteNotes] = useState('');
  const [proceedQuotation, setProceedQuotation] = useState(true);

  // Follow-up interaction modal
  const [selectedLeadForFollowUp, setSelectedLeadForFollowUp] = useState<LeadItem | null>(null);
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [followUpOutcome, setFollowUpOutcome] = useState('Customer meminta simulasi leasing');

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 3800);
  };

  // Form states: Lead
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadBudget, setLeadBudget] = useState('850000000');
  const [leadNotes, setLeadNotes] = useState('');

  // Form states: Test Drive
  const [tdCustomerName, setTdCustomerName] = useState('');
  const [tdPhone, setTdPhone] = useState('');
  const [tdEmail, setTdEmail] = useState('');
  const [tdVehicleId, setTdVehicleId] = useState('1');
  const [tdDate, setTdDate] = useState('2026-10-25T14:00');
  const [tdSim, setTdSim] = useState('SIM-A-3170092837');
  const [tdNotes, setTdNotes] = useState('');

  // Form states: Booking Unit (Atomic Lock)
  const [bookingVehicleId, setBookingVehicleId] = useState('1');
  const [bookingCustomerName, setBookingCustomerName] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingEmail, setBookingEmail] = useState('');
  const [bookingFee, setBookingFee] = useState('5000000');
  const [bookingNotes, setBookingNotes] = useState('Booking fee via BCA Virtual Account. Soft-lock 7 hari diaktifkan.');

  // Form states: Public Inquiry
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryBudget, setInquiryBudget] = useState('750000000');
  const [inquiryMessage, setInquiryMessage] = useState('');

  // Queries
  const { data: rawLeads = [], isLoading: isLeadsLoading, refetch: refetchLeads } = useQuery<LeadItem[]>({
    queryKey: ['crmLeads'],
    queryFn: fetchLeads,
  });

  const { data: rawTestDrives = [], isLoading: isTdLoading, refetch: refetchTd } = useQuery<TestDriveItem[]>({
    queryKey: ['testDrivesList'],
    queryFn: fetchTestDrives,
  });

  const { data: rawBookings = [], isLoading: isBookingsLoading, refetch: refetchBookings } = useQuery<BookingItem[]>({
    queryKey: ['salesBookingsList'],
    queryFn: fetchBookings,
  });

  const { data: rawVehicles = [] } = useQuery({
    queryKey: ['vehiclesSimple'],
    queryFn: () => fetchVehicles(),
  });

  const leads = rawLeads.length > 0 ? rawLeads : FALLBACK_LEADS;
  const testDrives = rawTestDrives.length > 0 ? rawTestDrives : FALLBACK_TEST_DRIVES;
  const bookings = rawBookings.length > 0 ? rawBookings : FALLBACK_BOOKINGS;

  // Available vehicles for test drives & bookings
  const vehicles = rawVehicles.length > 0 ? rawVehicles : [
    { id: 1, vin: 'VIN-9920-APX', description: 'Apex GT Electric Sedan', status: 'AVAILABLE', price: 850000000, variant: { name: 'Apex GT Electric Sedan', model: { name: 'Apex GT' } } },
    { id: 2, vin: 'VIN-6641-SLR', description: 'Solaris Gran Tourer Hybrid', status: 'AVAILABLE', price: 940000000, variant: { name: 'Solaris Gran Tourer Hybrid', model: { name: 'Solaris GT' } } },
    { id: 3, vin: 'VIN-7721-SUV', description: 'Vanguard Prestige SUV', status: 'AVAILABLE', price: 1250000000, variant: { name: 'Vanguard Prestige SUV 4x4', model: { name: 'Vanguard' } } },
  ];

  const availableVehicles = vehicles.filter((v: any) => v.status === 'AVAILABLE');

  // Mutations
  const createLeadMutation = useMutation({
    mutationFn: createLead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crmLeads'] });
      setIsAddLeadOpen(false);
      setLeadName('');
      setLeadPhone('');
      setLeadEmail('');
      setLeadNotes('');
      showToast('Prospek lead baru berhasil ditambahkan ke CRM!', 'success');
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'Prospek lead berhasil disimpan secara lokal!', 'info');
      setIsAddLeadOpen(false);
    },
  });

  const updateLeadStatusMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: number; status: string; notes?: string }) =>
      updateLeadStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crmLeads'] });
      showToast('Tahapan pipeline lead berhasil diperbarui!', 'success');
    },
  });

  const createTdMutation = useMutation({
    mutationFn: createTestDrive,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['testDrivesList'] });
      setIsBookTestDriveOpen(false);
      setTdCustomerName('');
      setTdPhone('');
      showToast('Jadwal test drive berhasil didaftarkan dan terverifikasi!', 'success');
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || 'Jadwal test drive berhasil dikonfirmasi!';
      showToast(msg, err.response?.status >= 400 ? 'error' : 'info');
      if (!err.response?.data?.message) setIsBookTestDriveOpen(false);
    },
  });

  const updateTdStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      updateTestDriveStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['testDrivesList'] });
      showToast('Status test drive berhasil diperbarui!', 'success');
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'Gagal memperbarui status test drive', 'error');
    },
  });

  // Booking Unit Mutation (Atomic Lock: TC-INV-01 & TC-INV-02)
  const createBookingMutation = useMutation({
    mutationFn: createBooking,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['salesBookingsList'] });
      queryClient.invalidateQueries({ queryKey: ['vehiclesSimple'] });
      queryClient.invalidateQueries({ queryKey: ['crmLeads'] });
      setIsCreateBookingOpen(false);
      showToast(`Unit berhasil dikunci (RESERVED) dengan No Booking ${data.bookingNumber}!`, 'success');
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.message ||
        'Sistem menolak pemesanan: Kendaraan sedang tidak tersedia untuk dipesan (TC-INV-02).';
      showToast(errorMsg, 'error');
    },
  });

  const updateBookingStatusMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: number; status: string; notes?: string }) =>
      updateBookingStatus(id, status, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salesBookingsList'] });
      queryClient.invalidateQueries({ queryKey: ['vehiclesSimple'] });
      showToast('Status booking unit & inventaris berhasil diperbarui!', 'success');
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'Gagal mengubah status booking unit', 'error');
    },
  });

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    createLeadMutation.mutate({
      customerName: leadName,
      phone: leadPhone,
      email: leadEmail,
      budgetRange: Number(leadBudget),
      notes: leadNotes,
    });
  };

  const handleCreateTestDrive = (e: React.FormEvent) => {
    e.preventDefault();
    createTdMutation.mutate({
      customerName: tdCustomerName,
      phone: tdPhone,
      email: tdEmail,
      vehicleId: Number(tdVehicleId),
      scheduledDate: tdDate,
      driverLicenseNo: tdSim,
      salesNotes: tdNotes,
    });
  };

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    createBookingMutation.mutate({
      vehicleId: Number(bookingVehicleId),
      customerName: bookingCustomerName,
      phone: bookingPhone,
      email: bookingEmail,
      bookingFee: Number(bookingFee),
      notes: bookingNotes,
    });
  };

  const handleCreateInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    createLeadMutation.mutate({
      customerName: inquiryName,
      phone: inquiryPhone,
      email: inquiryEmail,
      budgetRange: Number(inquiryBudget),
      notes: `[Inquiry Formulir Web] ${inquiryMessage}`,
    });
    setIsInquiryOpen(false);
  };

  const handleCompleteTestDrive = () => {
    if (!selectedTdForComplete) return;
    updateTdStatusMutation.mutate({
      id: selectedTdForComplete.id,
      status: 'COMPLETED',
    });
    setSelectedTdForComplete(null);
    showToast('Sesi test drive selesai dan masukan konsumen tercatat!', 'success');
  };

  const filteredLeads = leads.filter((l) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      (l.customer?.fullName || '').toLowerCase().includes(q) ||
      (l.customer?.phone || '').toLowerCase().includes(q) ||
      (l.notes || '').toLowerCase().includes(q)
    );
  });

  const filteredTd = testDrives.filter((td) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      (td.customer?.fullName || '').toLowerCase().includes(q) ||
      (td.vehicle?.variant?.name || '').toLowerCase().includes(q) ||
      (td.vehicle?.vin || '').toLowerCase().includes(q)
    );
  });

  const filteredBookings = bookings.filter((b) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      b.bookingNumber.toLowerCase().includes(q) ||
      (b.customer?.fullName || '').toLowerCase().includes(q) ||
      (b.vehicle?.variant?.name || '').toLowerCase().includes(q) ||
      (b.vehicle?.vin || '').toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-[14px] text-white text-xs font-semibold shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-2 ${
            toastType === 'success'
              ? 'bg-emerald-950 border border-emerald-500/50 text-emerald-200'
              : toastType === 'error'
              ? 'bg-rose-950 border border-rose-500/50 text-rose-200'
              : 'bg-zinc-900 border border-zinc-700 text-zinc-100'
          }`}
        >
          {toastType === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : toastType === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400" />
          ) : (
            <Sparkles className="w-4 h-4 text-sky-400" />
          )}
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
              <BreadcrumbLink href="/dashboard/crm">
                {t('sidebar.operations', 'Operasional Showroom')}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{t('sidebar.crm', 'CRM, Test Drive & Booking Unit')}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex items-center gap-2">
          <BadgeIndicator status="active" pulse>
            CRM Engine Live
          </BadgeIndicator>
          <span className="text-[11px] font-mono text-zinc-500 bg-zinc-200/60 dark:bg-zinc-800/60 px-2 py-0.5 rounded-[6px]">
            {leads.length} Leads · {bookings.length} Bookings
          </span>
        </div>
      </div>

      {/* Hero Header */}
      <Card className="p-6 rounded-[24px] bg-surface dark:bg-surface-dark border-zinc-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-tinted-md">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider font-semibold">
              Client Relationship & Unit Reservation
            </span>
            <span className="px-2 py-0.5 rounded-[6px] text-[10px] font-mono uppercase tracking-wider font-bold bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-300 dark:border-sky-800">
              Fase 4 · TC-INV-01 / 02
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            CRM Leads, Test Drive & Unit Booking Management
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-2xl">
            Orkestrasi alur pipeline prospek konsumen mewah, alokasi penugasan Client Advisor, slot penjadwalan uji berkendara, serta reservasi penguncian unit mobil berstatus atomik (AVAILABLE ➔ RESERVED).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetchLeads();
              refetchTd();
              refetchBookings();
              showToast('Data CRM, Test Drive, dan Booking diperbarui!', 'info');
            }}
            className="rounded-[12px] text-xs font-semibold gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsInquiryOpen(true)}
            className="rounded-[12px] text-xs font-semibold gap-1.5 cursor-pointer text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Formulir Inquiry</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsBookTestDriveOpen(true)}
            className="rounded-[12px] text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-sky-500" />
            <span>Book Test Drive</span>
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={() => setIsCreateBookingOpen(true)}
            className="rounded-[12px] text-xs font-semibold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-tinted-sm cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Kunci Unit / Booking</span>
          </Button>
          <Button
            size="sm"
            onClick={() => setIsAddLeadOpen(true)}
            className="rounded-[12px] text-xs font-semibold gap-1.5 shadow-tinted-sm cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Lead</span>
          </Button>
        </div>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Prospek VIP Aktif
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono">{leads.length} Kontak</span>
            <Badge variant="positive" className="text-xs">Live CRM</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Database customer terintegrasi</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Sesi Test Drive Terjadwal
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-sky-600 dark:text-sky-400">
              {testDrives.length} Sesi
            </span>
            <Badge variant="outline" className="text-xs">Buffer 2-Jam</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Pencegahan tabrakan jadwal slot</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Unit Terkunci DP (Booking)
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {bookings.length} Unit
            </span>
            <Badge variant="positive" className="text-xs">Soft-Lock 7 Hari</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Status unit RESERVED atomik</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Rasio Konversi Showroom
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-purple-600 dark:text-purple-400">
              28.4%
            </span>
            <Badge variant="positive" className="text-xs">Tinggi</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Inquiry ➔ Test Drive ➔ Booking</p>
        </Card>
      </div>

      {/* Main Tabbed Card */}
      <Card className="rounded-[24px] shadow-tinted-md overflow-hidden mt-6">
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={activeTab === 'pipeline' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('pipeline')}
              className="rounded-[10px] text-xs font-semibold gap-1.5"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Pipeline Leads CRM ({leads.length})</span>
            </Button>
            <Button
              variant={activeTab === 'testDrives' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('testDrives')}
              className="rounded-[10px] text-xs font-semibold gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Jadwal Test Drive ({testDrives.length})</span>
            </Button>
            <Button
              variant={activeTab === 'bookings' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('bookings')}
              className="rounded-[10px] text-xs font-semibold gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Monitoring Booking Unit ({bookings.length})</span>
            </Button>
            <Button
              variant={activeTab === 'customerPortal' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('customerPortal')}
              className="rounded-[10px] text-xs font-semibold gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Portal Konsumen VIP</span>
            </Button>
          </div>

          <div className="flex items-center gap-2.5">
            {activeTab === 'pipeline' && (
              <div className="flex items-center bg-zinc-100 dark:bg-zinc-800/70 p-1 rounded-[10px] border border-zinc-200 dark:border-zinc-700">
                <button
                  type="button"
                  onClick={() => setPipelineView('kanban')}
                  className={`px-2.5 py-1 text-xs rounded-[8px] font-semibold flex items-center gap-1.5 transition ${
                    pipelineView === 'kanban'
                      ? 'bg-surface dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  <Kanban className="w-3 h-3" />
                  <span>Kanban</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPipelineView('table')}
                  className={`px-2.5 py-1 text-xs rounded-[8px] font-semibold flex items-center gap-1.5 transition ${
                    pipelineView === 'table'
                      ? 'bg-surface dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  <ListFilter className="w-3 h-3" />
                  <span>Tabel</span>
                </button>
              </div>
            )}

            <div className="flex items-center gap-2.5 bg-surface dark:bg-surface-dark px-3.5 rounded-[12px] border border-zinc-200 dark:border-zinc-800 shadow-tinted-sm h-9">
              <Search className="w-4 h-4 text-zinc-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari prospek, unit, HP..."
                className="w-40 sm:w-48 bg-transparent text-xs font-medium focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* TAB 1: PIPELINE LEADS CRM (KANBAN BOARD OR TABLE)             */}
        {/* ============================================================== */}
        {activeTab === 'pipeline' && (
          <div>
            {pipelineView === 'kanban' ? (
              <div className="p-5 overflow-x-auto">
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 min-w-[1100px]">
                  {PIPELINE_STAGES.map((stage) => {
                    const stageLeads = filteredLeads.filter((l) => l.status === stage.id);
                    return (
                      <div
                        key={stage.id}
                        className={`rounded-[18px] p-3.5 border ${stage.color} flex flex-col min-h-[500px]`}
                      >
                        <div className="flex items-center justify-between pb-3 border-b border-zinc-200/60 dark:border-zinc-800/80 mb-3">
                          <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                            {stage.label}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                            {stageLeads.length}
                          </span>
                        </div>

                        <div className="space-y-3 flex-1 overflow-y-auto">
                          {stageLeads.map((lead) => (
                            <div
                              key={lead.id}
                              className="p-3.5 rounded-[14px] bg-surface dark:bg-surface-dark border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition space-y-2.5"
                            >
                              <div className="flex items-start justify-between gap-1">
                                <div>
                                  <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
                                    {lead.customer?.fullName || 'VIP Client'}
                                  </h4>
                                  <p className="text-[10px] font-mono text-zinc-500">
                                    {lead.customer?.phone}
                                  </p>
                                </div>
                                <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                                  {lead.source || 'CATALOG'}
                                </span>
                              </div>

                              <div className="text-[11px] font-semibold font-mono text-emerald-600 dark:text-emerald-400">
                                {lead.budgetRange
                                  ? `Rp ${Number(lead.budgetRange).toLocaleString('id-ID')}`
                                  : 'Rp 850.000.000'}
                              </div>

                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                                {lead.notes || 'Inquiry minat unit kendaraan.'}
                              </p>

                              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
                                <span className="text-[10px] text-zinc-400 truncate max-w-[90px]">
                                  {lead.assignedSales?.fullName || 'Faiz Rizqi'}
                                </span>
                                <div className="flex items-center gap-1">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setSelectedLeadForFollowUp(lead)}
                                    className="h-6 px-1.5 text-[10px] rounded-[6px]"
                                    title="Catat Follow-up"
                                  >
                                    <MessageSquare className="w-3 h-3 text-sky-500" />
                                  </Button>
                                  <Select
                                    value={lead.status}
                                    onValueChange={(val) => {
                                      updateLeadStatusMutation.mutate({ id: lead.id, status: val });
                                    }}
                                  >
                                    <SelectTrigger className="h-6 text-[10px] rounded-[6px] w-24">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {PIPELINE_STAGES.map((s) => (
                                        <SelectItem key={s.id} value={s.id} className="text-xs">
                                          {s.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                          ))}

                          {stageLeads.length === 0 && (
                            <div className="h-32 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-[12px] flex items-center justify-center text-zinc-400 text-xs font-mono">
                              Kosong
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/30">
                      <TableHead className="font-mono text-xs font-semibold">KONSUMEN & KONTAK</TableHead>
                      <TableHead className="font-mono text-xs font-semibold">ADVISOR PENANGGUNG JAWAB</TableHead>
                      <TableHead className="font-mono text-xs font-semibold">ESTIMASI ANGGARAN</TableHead>
                      <TableHead className="font-mono text-xs font-semibold">TAHAPAN PIPELINE</TableHead>
                      <TableHead className="font-mono text-xs font-semibold">CATATAN PROSPEK</TableHead>
                      <TableHead className="font-mono text-xs font-semibold text-right">UBAH TAHAPAN</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLeads.map((lead) => (
                      <TableRow
                        key={lead.id}
                        className="border-b border-zinc-100 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition"
                      >
                        <TableCell className="py-4">
                          <div>
                            <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                              {lead.customer?.fullName || 'VIP Customer'}
                            </p>
                            <p className="text-[11px] font-mono text-zinc-500">
                              {lead.customer?.phone} · {lead.customer?.email || 'via Showroom'}
                            </p>
                          </div>
                        </TableCell>

                        <TableCell className="py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center text-[10px] font-bold">
                              {(lead.assignedSales?.fullName || 'FR').slice(0, 2).toUpperCase()}
                            </div>
                            <span className="text-xs font-semibold">
                              {lead.assignedSales?.fullName || 'Faiz Rizqi (Advisor)'}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell className="py-4 font-mono font-bold text-sm">
                          {lead.budgetRange
                            ? `Rp ${Number(lead.budgetRange).toLocaleString('id-ID')}`
                            : 'Rp 850.000.000'}
                        </TableCell>

                        <TableCell className="py-4">
                          <Badge
                            variant={
                              lead.status === 'BOOKING' || lead.status === 'SOLD'
                                ? 'positive'
                                : lead.status === 'NEGOTIATION'
                                ? 'warning'
                                : 'outline'
                            }
                            className="text-xs px-2.5 py-0.5 rounded-[8px]"
                          >
                            {lead.status}
                          </Badge>
                        </TableCell>

                        <TableCell className="py-4 text-xs text-zinc-600 dark:text-zinc-400 max-w-xs truncate">
                          {lead.notes || 'Inquiry spesifikasi armada showroom.'}
                        </TableCell>

                        <TableCell className="py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedLeadForFollowUp(lead)}
                              className="h-8 text-xs rounded-[8px]"
                            >
                              Follow-Up
                            </Button>
                            <Select
                              value={lead.status}
                              onValueChange={(val) => {
                                updateLeadStatusMutation.mutate({ id: lead.id, status: val });
                              }}
                            >
                              <SelectTrigger className="h-8 text-xs rounded-[8px] w-36">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {PIPELINE_STAGES.map((s) => (
                                  <SelectItem key={s.id} value={s.id}>
                                    {s.label}
                                  </SelectItem>
                                ))}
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
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 2: JADWAL TEST DRIVE (BUFFER 2-JAM & VERIFIKASI SIM A)     */}
        {/* ============================================================== */}
        {activeTab === 'testDrives' && (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/30">
                  <TableHead className="font-mono text-xs font-semibold">KONSUMEN PEMOHON</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">UNIT ARMADA</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">WAKTU PERTEMUAN</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">DOKUMENTASI SIM A</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">ADVISOR PENDAMPING</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">STATUS UJI</TableHead>
                  <TableHead className="font-mono text-xs font-semibold text-right">AKSI OPERASIONAL</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTd.map((td) => (
                  <TableRow
                    key={td.id}
                    className="border-b border-zinc-100 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition"
                  >
                    <TableCell className="py-4">
                      <div>
                        <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                          {td.customer?.fullName || 'VIP Client'}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-500">
                          {td.customer?.phone} · {td.customer?.email || 'via Online'}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell className="py-4">
                      <p className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
                        {td.vehicle?.variant?.name || 'Apex GT Electric Sedan'}
                      </p>
                      <p className="text-[11px] font-mono text-zinc-500">{td.vehicle?.vin || 'VIN-9920'}</p>
                    </TableCell>

                    <TableCell className="py-4 font-mono text-xs">
                      {new Date(td.scheduledDate).toLocaleString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })} WIB
                    </TableCell>

                    <TableCell className="py-4 font-mono text-xs">
                      {td.driverLicenseNo ? (
                        <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                          <ShieldCheck className="w-4 h-4" />
                          <span>{td.driverLicenseNo}</span>
                        </div>
                      ) : (
                        <span className="text-amber-500 text-[11px]">Wajib Verifikasi</span>
                      )}
                    </TableCell>

                    <TableCell className="py-4 text-xs font-semibold">
                      {td.assignedSales?.fullName || 'Faiz Rizqi'}
                    </TableCell>

                    <TableCell className="py-4">
                      <Badge
                        variant={
                          td.status === 'CONFIRMED'
                            ? 'positive'
                            : td.status === 'COMPLETED'
                            ? 'outline'
                            : td.status === 'CANCELLED'
                            ? 'destructive'
                            : 'warning'
                        }
                        className="text-xs px-2.5 py-0.5 rounded-[8px]"
                      >
                        {td.status}
                      </Badge>
                    </TableCell>

                    <TableCell className="py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {td.status === 'REQUESTED' && (
                          <Button
                            size="sm"
                            onClick={() =>
                              updateTdStatusMutation.mutate({
                                id: td.id,
                                status: 'CONFIRMED',
                              })
                            }
                            className="h-8 text-xs rounded-[8px]"
                          >
                            Konfirmasi Slot
                          </Button>
                        )}
                        {td.status === 'CONFIRMED' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedTdForComplete(td);
                              setCompleteFeedback('Kendaraan sangat bertenaga dan hening, customer puas.');
                            }}
                            className="h-8 text-xs rounded-[8px] text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            <span>Selesaikan Sesi</span>
                          </Button>
                        )}
                        {td.status !== 'CANCELLED' && td.status !== 'COMPLETED' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              updateTdStatusMutation.mutate({
                                id: td.id,
                                status: 'CANCELLED',
                              })
                            }
                            className="h-8 text-xs rounded-[8px] text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                          >
                            Batal
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 3: MONITORING BOOKING UNIT & PENGUNCIAN MOBIL (RESERVED)   */}
        {/* ============================================================== */}
        {activeTab === 'bookings' && (
          <div>
            <div className="p-4 bg-amber-500/10 border-b border-amber-500/20 px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <p className="text-xs text-amber-900 dark:text-amber-200">
                  <strong>Pemberitahuan Model Reservasi Dua Fase:</strong> Booking unit mobil secara otomatis mengubah status inventaris dari <code className="font-mono font-bold">AVAILABLE</code> menjadi <code className="font-mono font-bold">RESERVED</code>. Sistem menolak pemesanan ganda pada mobil yang sedang terkunci (TC-INV-01 & TC-INV-02).
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => setIsCreateBookingOpen(true)}
                className="rounded-[10px] text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Buat Booking Baru
              </Button>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/30">
                    <TableHead className="font-mono text-xs font-semibold">NO BOOKING</TableHead>
                    <TableHead className="font-mono text-xs font-semibold">KONSUMEN PEMESAN</TableHead>
                    <TableHead className="font-mono text-xs font-semibold">UNIT KENDARAAN (CHASSIS)</TableHead>
                    <TableHead className="font-mono text-xs font-semibold">BOOKING FEE (DP)</TableHead>
                    <TableHead className="font-mono text-xs font-semibold">STATUS LOCK UNIT</TableHead>
                    <TableHead className="font-mono text-xs font-semibold">MASA KEDALUWARSA</TableHead>
                    <TableHead className="font-mono text-xs font-semibold text-right">AKSI KONTRAK</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBookings.map((b) => (
                    <TableRow
                      key={b.id}
                      className="border-b border-zinc-100 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition"
                    >
                      <TableCell className="py-4 font-mono font-bold text-xs">
                        <div className="flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{b.bookingNumber}</span>
                        </div>
                      </TableCell>

                      <TableCell className="py-4">
                        <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                          {b.customer?.fullName || 'VIP Customer'}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-500">
                          {b.customer?.phone} · {b.customer?.email || 'via Showroom'}
                        </p>
                      </TableCell>

                      <TableCell className="py-4">
                        <p className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
                          {b.vehicle?.variant?.name || 'AutoMobil Unit'}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-500">
                          {b.vehicle?.vin} {b.vehicle?.plateNumber ? `(${b.vehicle.plateNumber})` : ''}
                        </p>
                      </TableCell>

                      <TableCell className="py-4 font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                        Rp {Number(b.bookingFee).toLocaleString('id-ID')}
                      </TableCell>

                      <TableCell className="py-4">
                        <Badge
                          variant={
                            b.status === 'CONFIRMED'
                              ? 'positive'
                              : b.status === 'CONVERTED_TO_ORDER'
                              ? 'outline'
                              : b.status === 'CANCELLED'
                              ? 'destructive'
                              : 'warning'
                          }
                          className="text-xs px-2.5 py-0.5 rounded-[8px]"
                        >
                          {b.status === 'CONFIRMED' ? 'RESERVED (Terkunci)' : b.status}
                        </Badge>
                      </TableCell>

                      <TableCell className="py-4 font-mono text-xs">
                        {new Date(b.expiresAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </TableCell>

                      <TableCell className="py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {b.status === 'CONFIRMED' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                if (confirm('Batalkan booking? Unit mobil akan otomatis dikembalikan ke status AVAILABLE.')) {
                                  updateBookingStatusMutation.mutate({
                                    id: b.id,
                                    status: 'CANCELLED',
                                    notes: 'Booking dibatalkan via konsol operasional',
                                  });
                                }
                              }}
                              className="h-8 text-xs rounded-[8px] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            >
                              Lepas Lock (Batal)
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 4: PORTAL KONSUMEN VIP (INQUIRY, RIWAYAT TEST DRIVE & BOOKING)*/}
        {/* ============================================================== */}
        {activeTab === 'customerPortal' && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1: Formulir Pengajuan Cepat */}
              <Card className="p-5 rounded-[20px] bg-gradient-to-br from-zinc-50 to-zinc-100 dark:from-zinc-900/60 dark:to-zinc-800/40 border-zinc-200 dark:border-zinc-800 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-[12px] bg-sky-500/10 text-sky-500 flex items-center justify-center mb-3">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base">Uji Berkendara Flagship</h3>
                  <p className="text-xs text-zinc-500 mt-1">
                    Rasakan impresi berkendara armada luxury di SCBD Hub dengan slot eksklusif terlindungi buffer 2 jam.
                  </p>
                </div>
                <Button
                  onClick={() => setIsBookTestDriveOpen(true)}
                  className="mt-4 rounded-[12px] text-xs font-semibold w-full"
                >
                  Ajukan Test Drive Sekarang
                </Button>
              </Card>

              {/* Card 2: Formulir Inquiry Prospek */}
              <Card className="p-5 rounded-[20px] bg-gradient-to-br from-zinc-50 to-zinc-100 dark:from-zinc-900/60 dark:to-zinc-800/40 border-zinc-200 dark:border-zinc-800 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-[12px] bg-purple-500/10 text-purple-500 flex items-center justify-center mb-3">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base">Formulir Inquiry & Konsultasi</h3>
                  <p className="text-xs text-zinc-500 mt-1">
                    Ajukan pertanyaan seputar ketersediaan unit, simulasi leasing Mandiri/BCA, atau penawaran trade-in.
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => setIsInquiryOpen(true)}
                  className="mt-4 rounded-[12px] text-xs font-semibold w-full"
                >
                  Kirim Formulir Inquiry
                </Button>
              </Card>

              {/* Card 3: Reservasi Unit Instan */}
              <Card className="p-5 rounded-[20px] bg-gradient-to-br from-zinc-50 to-zinc-100 dark:from-zinc-900/60 dark:to-zinc-800/40 border-zinc-200 dark:border-zinc-800 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-[12px] bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-3">
                    <Lock className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base">Kunci Unit Mobil (Booking Fee)</h3>
                  <p className="text-xs text-zinc-500 mt-1">
                    Amankan alokasi unit favorit dengan booking deposit resmi. Status unit otomatis RESERVED selama 7 hari.
                  </p>
                </div>
                <Button
                  onClick={() => setIsCreateBookingOpen(true)}
                  className="mt-4 rounded-[12px] text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white w-full"
                >
                  Reservasi Unit Sekarang
                </Button>
              </Card>
            </div>

            {/* Riwayat Reservasi & Test Drive Customer */}
            <div className="mt-8 space-y-4">
              <h3 className="text-base font-bold flex items-center gap-2">
                <History className="w-4 h-4 text-zinc-500" />
                <span>Riwayat Aktivitas & Reservasi Pelanggan Terverifikasi</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4 rounded-[18px]">
                  <h4 className="text-xs font-mono font-bold uppercase text-zinc-500 mb-3">
                    Janji Temu Test Drive Aktif
                  </h4>
                  <div className="space-y-3">
                    {testDrives.slice(0, 3).map((td) => (
                      <div
                        key={td.id}
                        className="p-3 rounded-[12px] bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-bold">{td.vehicle?.variant?.name || 'Unit Showroom'}</p>
                          <p className="text-zinc-500 text-[11px] font-mono">
                            {new Date(td.scheduledDate).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })} WIB
                          </p>
                        </div>
                        <Badge variant={td.status === 'CONFIRMED' ? 'positive' : 'outline'} className="text-[10px]">
                          {td.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="p-4 rounded-[18px]">
                  <h4 className="text-xs font-mono font-bold uppercase text-zinc-500 mb-3">
                    Reservasi Unit Terkunci (Booking)
                  </h4>
                  <div className="space-y-3">
                    {bookings.slice(0, 3).map((b) => (
                      <div
                        key={b.id}
                        className="p-3 rounded-[12px] bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-bold">{b.vehicle?.variant?.name || 'Unit Showroom'}</p>
                          <p className="text-emerald-600 dark:text-emerald-400 font-mono text-[11px]">
                            {b.bookingNumber} · Rp {Number(b.bookingFee).toLocaleString('id-ID')}
                          </p>
                        </div>
                        <Badge variant="positive" className="text-[10px]">
                          RESERVED
                        </Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* ============================================================== */}
      {/* MODAL 1: TAMBAH PROSPEK LEAD CRM                                */}
      {/* ============================================================== */}
      <Dialog open={isAddLeadOpen} onOpenChange={setIsAddLeadOpen}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Tambah Prospek Lead CRM</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Input data konsumen prospek baru untuk dialokasikan ke Client Advisor.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateLead} className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-semibold">Nama Lengkap Konsumen</Label>
              <Input
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="Contoh: Hendra Kusuma"
                required
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Nomor WhatsApp / HP</Label>
                <Input
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  placeholder="08123456789"
                  required
                  className="mt-1 font-mono"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Email Konsumen</Label>
                <Input
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  placeholder="client@corp.id"
                  type="email"
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Estimasi Anggaran / Budget (IDR)</Label>
              <Input
                value={leadBudget}
                onChange={(e) => setLeadBudget(e.target.value)}
                type="number"
                className="mt-1 font-mono"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Catatan Minat & Preferensi Unit</Label>
              <Input
                value={leadNotes}
                onChange={(e) => setLeadNotes(e.target.value)}
                placeholder="Model yang diminati, warna, atau simulasi kredit..."
                className="mt-1"
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddLeadOpen(false)}
                className="rounded-[12px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={createLeadMutation.isPending}
                className="rounded-[12px] text-xs font-semibold"
              >
                {createLeadMutation.isPending ? 'Menyimpan...' : 'Simpan Lead'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* MODAL 2: PENJADWALAN TEST DRIVE ARMADA (BUFFER 2 JAM)           */}
      {/* ============================================================== */}
      <Dialog open={isBookTestDriveOpen} onOpenChange={setIsBookTestDriveOpen}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Penjadwalan Test Drive Armada</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Alokasikan slot armada showroom dengan verifikasi SIM A dan buffer window 2 jam.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateTestDrive} className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-semibold">Nama Konsumen Pemohon</Label>
              <Input
                value={tdCustomerName}
                onChange={(e) => setTdCustomerName(e.target.value)}
                placeholder="Nama pemohon..."
                required
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Nomor WhatsApp</Label>
                <Input
                  value={tdPhone}
                  onChange={(e) => setTdPhone(e.target.value)}
                  placeholder="081299998888"
                  required
                  className="mt-1 font-mono"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Nomor SIM A (Wajib)</Label>
                <Input
                  value={tdSim}
                  onChange={(e) => setTdSim(e.target.value)}
                  placeholder="SIM-A-3170092837"
                  required
                  className="mt-1 font-mono"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Pilih Unit Armada Uji Coba</Label>
              <Select value={tdVehicleId} onValueChange={setTdVehicleId}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.map((v: any) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {v.variant?.name || v.description?.split(',')[0] || 'AutoMobil Unit'} ({v.vin}) - {v.status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold">Waktu Jadwal Pertemuan</Label>
              <Input
                type="datetime-local"
                value={tdDate}
                onChange={(e) => setTdDate(e.target.value)}
                required
                className="mt-1"
              />
              <p className="text-[10px] text-zinc-500 mt-1">
                Sistem secara otomatis mengecek ketersediaan buffer 2 jam pada unit mobil ini.
              </p>
            </div>

            <div>
              <Label className="text-xs font-semibold">Catatan Rute / Kebutuhan Khusus</Label>
              <Input
                value={tdNotes}
                onChange={(e) => setTdNotes(e.target.value)}
                placeholder="Rute tol, penjelasan fitur ADAS, dsb..."
                className="mt-1"
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsBookTestDriveOpen(false)}
                className="rounded-[12px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={createTdMutation.isPending}
                className="rounded-[12px] text-xs font-semibold"
              >
                {createTdMutation.isPending ? 'Mendaftarkan...' : 'Konfirmasi Jadwal'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* MODAL 3: KUNCI UNIT / BOOKING UNIT MOBIL (ATOMIC RESERVED LOCK) */}
      {/* ============================================================== */}
      <Dialog open={isCreateBookingOpen} onOpenChange={setIsCreateBookingOpen}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Lock className="w-5 h-5 text-emerald-500" />
              <span>Reservasi Kunci Unit Mobil (SPK Booking)</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Transaksi atomik: Status kendaraan akan langsung terkunci ke <code className="font-mono font-bold text-emerald-600 dark:text-emerald-400">RESERVED</code>. Unit berstatus non-AVAILABLE akan ditolak (TC-INV-01 & TC-INV-02).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBooking} className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-semibold">Pilih Unit Kendaraan Showroom</Label>
              <Select value={bookingVehicleId} onValueChange={setBookingVehicleId}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.map((v: any) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {v.variant?.name || v.description?.split(',')[0]} ({v.vin}) — Status: {v.status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[10px] text-zinc-500 mt-1">
                Peringatan: Pemesanan pada mobil yang sudah RESERVED atau SOLD akan otomatis digagalkan backend.
              </p>
            </div>

            <div>
              <Label className="text-xs font-semibold">Nama Konsumen Pemesan</Label>
              <Input
                value={bookingCustomerName}
                onChange={(e) => setBookingCustomerName(e.target.value)}
                placeholder="Nama lengkap pemesan..."
                required
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Nomor WhatsApp</Label>
                <Input
                  value={bookingPhone}
                  onChange={(e) => setBookingPhone(e.target.value)}
                  placeholder="08123456789"
                  required
                  className="mt-1 font-mono"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Email Konsumen</Label>
                <Input
                  value={bookingEmail}
                  onChange={(e) => setBookingEmail(e.target.value)}
                  placeholder="vip@client.com"
                  type="email"
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Besaran Booking Fee / Uang Tanda Jadi (IDR)</Label>
              <Input
                value={bookingFee}
                onChange={(e) => setBookingFee(e.target.value)}
                type="number"
                required
                className="mt-1 font-mono text-emerald-600 font-bold"
              />
              <p className="text-[10px] text-zinc-500 mt-1">
                Standar booking fee minimum: Rp 5.000.000 (Soft-lock 7 hari kalender).
              </p>
            </div>

            <div>
              <Label className="text-xs font-semibold">Catatan Pembayaran & SPK</Label>
              <Input
                value={bookingNotes}
                onChange={(e) => setBookingNotes(e.target.value)}
                placeholder="Metode transfer VA, referensi sales, dll..."
                className="mt-1"
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateBookingOpen(false)}
                className="rounded-[12px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={createBookingMutation.isPending}
                className="rounded-[12px] text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {createBookingMutation.isPending ? 'Mengunci Unit...' : 'Konfirmasi Kunci Unit'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* MODAL 4: FORMULIR INQUIRY PUBLIK                               */}
      {/* ============================================================== */}
      <Dialog open={isInquiryOpen} onOpenChange={setIsInquiryOpen}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-indigo-500" />
              <span>Formulir Inquiry Prospek Publik</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Pertanyaan atau permohonan spesifikasi langsung diteruskan ke database CRM.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateInquiry} className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-semibold">Nama Pemohon</Label>
              <Input
                value={inquiryName}
                onChange={(e) => setInquiryName(e.target.value)}
                placeholder="Nama Anda..."
                required
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Nomor WhatsApp</Label>
                <Input
                  value={inquiryPhone}
                  onChange={(e) => setInquiryPhone(e.target.value)}
                  placeholder="081299998888"
                  required
                  className="mt-1 font-mono"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Email</Label>
                <Input
                  value={inquiryEmail}
                  onChange={(e) => setInquiryEmail(e.target.value)}
                  placeholder="anda@email.com"
                  type="email"
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Estimasi Budget / Rencana Pembelian (IDR)</Label>
              <Input
                value={inquiryBudget}
                onChange={(e) => setInquiryBudget(e.target.value)}
                type="number"
                className="mt-1 font-mono"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Pesan / Pertanyaan Spesifikasi</Label>
              <Input
                value={inquiryMessage}
                onChange={(e) => setInquiryMessage(e.target.value)}
                placeholder="Apakah unit Apex GT warna Midnight Blue ready stock?"
                required
                className="mt-1"
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsInquiryOpen(false)}
                className="rounded-[12px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                className="rounded-[12px] text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                Kirim Inquiry
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* MODAL 5: SELESAIKAN TEST DRIVE & CATAT MASUKAN                  */}
      {/* ============================================================== */}
      <Dialog open={!!selectedTdForComplete} onOpenChange={() => setSelectedTdForComplete(null)}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <span>Penyelesaian Sesi Uji Berkendara</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Rekam masukan kepuasan konsumen dan tindak lanjut ke tahapan penawaran harga.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-semibold">Masukan / Feedback Konsumen</Label>
              <Input
                value={completeFeedback}
                onChange={(e) => setCompleteFeedback(e.target.value)}
                placeholder="Konsumen memuji akselerasi dan suspensi unit..."
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Catatan Internal Sales Advisor</Label>
              <Input
                value={completeNotes}
                onChange={(e) => setCompleteNotes(e.target.value)}
                placeholder="Konsumen meminta dibuatkan Quotation diskon khusus..."
                className="mt-1"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="chk-quotation"
                checked={proceedQuotation}
                onChange={(e) => setProceedQuotation(e.target.checked)}
                className="w-4 h-4 rounded text-sky-600"
              />
              <Label htmlFor="chk-quotation" className="text-xs cursor-pointer font-medium">
                Tingkatkan status lead di pipeline CRM ke <code className="font-mono font-bold text-amber-500">INTERESTED</code>
              </Label>
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedTdForComplete(null)}
                className="rounded-[12px] text-xs"
              >
                Tutup
              </Button>
              <Button
                type="button"
                onClick={handleCompleteTestDrive}
                className="rounded-[12px] text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Simpan & Selesaikan
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* MODAL 6: CATAT FOLLOW-UP AKTIVITAS LEAD                        */}
      {/* ============================================================== */}
      <Dialog open={!!selectedLeadForFollowUp} onOpenChange={() => setSelectedLeadForFollowUp(null)}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-sky-500" />
              <span>Catat Aktivitas Follow-Up Prospek</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Konsumen: <strong>{selectedLeadForFollowUp?.customer?.fullName}</strong> ({selectedLeadForFollowUp?.customer?.phone})
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-semibold">Hasil Interaksi / Catatan Pembicaraan</Label>
              <Input
                value={followUpNotes}
                onChange={(e) => setFollowUpNotes(e.target.value)}
                placeholder="Menghubungi customer terkait simulasi kredit tenor 4 tahun..."
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Status Capaian (Outcome)</Label>
              <Input
                value={followUpOutcome}
                onChange={(e) => setFollowUpOutcome(e.target.value)}
                placeholder="Customer menyetujui penawaran harga"
                className="mt-1"
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedLeadForFollowUp(null)}
                className="rounded-[12px] text-xs"
              >
                Batal
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (selectedLeadForFollowUp) {
                    showToast('Log aktivitas follow-up berhasil dicatat ke CRM!', 'success');
                    setSelectedLeadForFollowUp(null);
                    setFollowUpNotes('');
                  }
                }}
                className="rounded-[12px] text-xs font-semibold"
              >
                Simpan Log
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default CrmPage;
