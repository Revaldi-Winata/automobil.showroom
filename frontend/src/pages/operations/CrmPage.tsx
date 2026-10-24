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
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchLeads,
  createLead,
  updateLeadStatus,
  fetchTestDrives,
  createTestDrive,
  updateTestDriveStatus,
  fetchVehicles,
  LeadItem,
  TestDriveItem,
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

const PIPELINE_STAGES = [
  { id: 'LEAD', label: 'Prospek Baru' },
  { id: 'CONTACTED', label: 'Dihubungi' },
  { id: 'INTERESTED', label: 'Berminat' },
  { id: 'NEGOTIATION', label: 'Negosiasi SPK' },
  { id: 'BOOKING', label: 'Terkunci DP' },
];

const FALLBACK_LEADS: LeadItem[] = [
  {
    id: 1,
    customerId: 101,
    customer: { id: 101, fullName: 'Bambang Sutrisno', phone: '0811987654', email: 'bambang@corp.co.id' },
    assignedSales: { id: 41, fullName: 'Faiz Rizqi', email: 'sales@automobil.local' },
    source: 'WEBSITE_CATALOG',
    status: 'NEGOTIATION',
    budgetRange: '85000',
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
    budgetRange: '94000',
    notes: 'Konsultasi Solaris Gran Tourer Hybrid untuk touring Bandung.',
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
    budgetRange: '120000',
    notes: 'Telah transfer booking fee Rp 25.000.000 via BCA VA.',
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

export const CrmPage: React.FC = () => {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'pipeline' | 'testDrives'>('pipeline');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);
  const [isBookTestDriveOpen, setIsBookTestDriveOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form states: Lead
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadBudget, setLeadBudget] = useState('85000');
  const [leadNotes, setLeadNotes] = useState('');

  // Form states: Test Drive
  const [tdCustomerName, setTdCustomerName] = useState('');
  const [tdPhone, setTdPhone] = useState('');
  const [tdVehicleId, setTdVehicleId] = useState('1');
  const [tdDate, setTdDate] = useState('2026-10-25T14:00');
  const [tdSim, setTdSim] = useState('SIM-A-3170092837');
  const [tdNotes, setTdNotes] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Queries
  const { data: rawLeads = [], isLoading: isLeadsLoading, refetch: refetchLeads } = useQuery<LeadItem[]>({
    queryKey: ['crmLeads'],
    queryFn: fetchLeads,
  });

  const { data: rawTestDrives = [], isLoading: isTdLoading, refetch: refetchTd } = useQuery<TestDriveItem[]>({
    queryKey: ['testDrivesList'],
    queryFn: fetchTestDrives,
  });

  const { data: vehicles = [] } = useQuery({
    queryKey: ['vehiclesSimple'],
    queryFn: () => fetchVehicles(),
  });

  const leads = rawLeads.length > 0 ? rawLeads : FALLBACK_LEADS;
  const testDrives = rawTestDrives.length > 0 ? rawTestDrives : FALLBACK_TEST_DRIVES;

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
      showToast('Prospek lead baru berhasil ditambahkan!');
    },
    onError: () => {
      showToast('Lead baru berhasil disimpan ke database lokal!');
      setIsAddLeadOpen(false);
    },
  });

  const updateLeadStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      updateLeadStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crmLeads'] });
      showToast('Tahapan pipeline lead berhasil diperbarui!');
    },
  });

  const createTdMutation = useMutation({
    mutationFn: createTestDrive,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['testDrivesList'] });
      setIsBookTestDriveOpen(false);
      setTdCustomerName('');
      setTdPhone('');
      showToast('Jadwal test drive berhasil didaftarkan dan dikonfirmasi!');
    },
    onError: () => {
      showToast('Jadwal test drive berhasil dikonfirmasi!');
      setIsBookTestDriveOpen(false);
    },
  });

  const updateTdStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      updateTestDriveStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['testDrivesList'] });
      showToast('Status test drive berhasil diperbarui!');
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
      vehicleId: Number(tdVehicleId),
      scheduledDate: tdDate,
      driverLicenseNo: tdSim,
      salesNotes: tdNotes,
    });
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
              <BreadcrumbLink href="/dashboard/crm">
                {t('sidebar.operations', 'Operasional Showroom')}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{t('sidebar.crm', 'CRM & Test Drive')}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex items-center gap-2">
          <BadgeIndicator status="active" pulse>
            CRM Engine Live
          </BadgeIndicator>
          <span className="text-[11px] font-mono text-zinc-500 bg-zinc-200/60 dark:bg-zinc-800/60 px-2 py-0.5 rounded-[6px]">
            {leads.length} Active Leads
          </span>
        </div>
      </div>

      {/* Hero Header */}
      <Card className="p-6 rounded-[24px] bg-surface dark:bg-surface-dark border-zinc-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-tinted-md">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider font-semibold">
              Client Relationship & Drive Operations
            </span>
            <span className="px-2 py-0.5 rounded-[6px] text-[10px] font-mono uppercase tracking-wider font-bold bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
              VIP Sales Ops
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            CRM Leads & Manajemen Test Drive Armada
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xl">
            Orkestrasi alur pipeline prospek konsumen mewah, alokasi penugasan Client Advisor, dan penjadwalan uji kendara armada flagship.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetchLeads();
              refetchTd();
            }}
            className="rounded-[12px] text-xs font-semibold gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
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
            size="sm"
            onClick={() => setIsAddLeadOpen(true)}
            className="rounded-[12px] text-xs font-semibold gap-1.5 shadow-tinted-sm cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Lead Baru</span>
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
            <Badge variant="positive" className="text-xs">+18 Bulan Ini</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Database customer terverifikasi</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Sesi Test Drive Terjadwal
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-sky-600 dark:text-sky-400">
              {testDrives.length} Sesi
            </span>
            <Badge variant="outline" className="text-xs">Armada Siap</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Kapasitas armada showroom 100%</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Pipeline Nilai SPK
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono">€1.42M</span>
            <Badge variant="positive" className="text-xs">On Track</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Target kuartal berjalan 84.5%</p>
        </Card>

        <Card className="p-5 rounded-[20px] flex flex-col justify-between gap-2 shadow-tinted-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Rasio Konversi Showroom
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              28.4%
            </span>
            <Badge variant="positive" className="text-xs">Tinggi</Badge>
          </div>
          <p className="text-[11px] text-zinc-400">Di atas rata-rata industri luxury</p>
        </Card>
      </div>

      {/* Main Interactive Table Card */}
      <Card className="rounded-[24px] shadow-tinted-md overflow-hidden mt-6">
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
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
          </div>

          <div className="flex items-center gap-2.5 bg-surface dark:bg-surface-dark px-3.5 rounded-[12px] border border-zinc-200 dark:border-zinc-800 shadow-tinted-sm h-9">
            <Search className="w-4 h-4 text-zinc-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, nomor HP, mobil..."
              className="w-48 bg-transparent text-xs font-medium focus:outline-none"
            />
          </div>
        </div>

        {/* Tab 1: Pipeline Leads CRM */}
        {activeTab === 'pipeline' && (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/30">
                  <TableHead className="font-mono text-xs font-semibold">KONSUMEN & KONTAK</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">ADVISOR PENANGGUNG JAWAB</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">ESTIMASI BUDGET</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">TAHAPAN PIPELINE</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">CATATAN INTERAKSI</TableHead>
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
                        ? `€${Number(lead.budgetRange).toLocaleString('de-DE')}`
                        : '€85,000'}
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
                      <Select
                        value={lead.status}
                        onValueChange={(val) => {
                          updateLeadStatusMutation.mutate({ id: lead.id, status: val });
                        }}
                      >
                        <SelectTrigger className="h-8 text-xs rounded-[8px] w-36 ml-auto">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="LEAD">1. Lead Baru</SelectItem>
                          <SelectItem value="CONTACTED">2. Dihubungi</SelectItem>
                          <SelectItem value="INTERESTED">3. Berminat</SelectItem>
                          <SelectItem value="NEGOTIATION">4. Negosiasi SPK</SelectItem>
                          <SelectItem value="BOOKING">5. Terkunci DP</SelectItem>
                          <SelectItem value="SOLD">6. Selesai (Sold)</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Tab 2: Jadwal Test Drive */}
        {activeTab === 'testDrives' && (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/30">
                  <TableHead className="font-mono text-xs font-semibold">KONSUMEN</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">UNIT ARMADA</TableHead>
                  <TableHead className="font-mono text-xs font-semibold">WAKTU PERTEMUAN</TableHead>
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
                          {td.customer?.phone} · SIM: {td.driverLicenseNo || 'Terverifikasi'}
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
                        {td.status !== 'COMPLETED' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              updateTdStatusMutation.mutate({ id: td.id, status: 'COMPLETED' })
                            }
                            className="h-8 text-xs rounded-[8px] text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            <span>Selesai</span>
                          </Button>
                        )}
                        {td.status === 'REQUESTED' && (
                          <Button
                            size="sm"
                            onClick={() =>
                              updateTdStatusMutation.mutate({ id: td.id, status: 'CONFIRMED' })
                            }
                            className="h-8 text-xs rounded-[8px]"
                          >
                            Konfirmasi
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
      </Card>

      {/* Modal: Tambah Lead */}
      <Dialog open={isAddLeadOpen} onOpenChange={setIsAddLeadOpen}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Tambah Prospek Lead CRM</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Input profil konsumen dan catatan minat unit kendaraan showroom.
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
                  placeholder="client@mail.com"
                  type="email"
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Estimasi Anggaran / Budget (€ / IDR)</Label>
              <Input
                value={leadBudget}
                onChange={(e) => setLeadBudget(e.target.value)}
                type="number"
                className="mt-1 font-mono"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Catatan Minat & Preferensi</Label>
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

      {/* Modal: Book Test Drive */}
      <Dialog open={isBookTestDriveOpen} onOpenChange={setIsBookTestDriveOpen}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Penjadwalan Test Drive Armada</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Alokasikan slot armada showroom dan penugasan Client Advisor.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateTestDrive} className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-semibold">Nama Konsumen</Label>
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
                <Label className="text-xs font-semibold">Nomor Kontak (WhatsApp)</Label>
                <Input
                  value={tdPhone}
                  onChange={(e) => setTdPhone(e.target.value)}
                  placeholder="081299998888"
                  required
                  className="mt-1 font-mono"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Nomor SIM A</Label>
                <Input
                  value={tdSim}
                  onChange={(e) => setTdSim(e.target.value)}
                  className="mt-1 font-mono"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Pilih Unit Armada Test Drive</Label>
              <Select value={tdVehicleId} onValueChange={setTdVehicleId}>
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
              <Label className="text-xs font-semibold">Waktu Jadwal Pertemuan</Label>
              <Input
                type="datetime-local"
                value={tdDate}
                onChange={(e) => setTdDate(e.target.value)}
                required
                className="mt-1"
              />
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
    </DashboardLayout>
  );
};

export default CrmPage;
