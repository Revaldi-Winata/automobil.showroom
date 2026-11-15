import React, { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../context/ToastContext';
import { testDriveApi } from '../../services/api';
import { TestDriveItem, TestDriveStatus } from '../../types/sales';
import { CreateTestDriveModal } from '../../components/test-drives/CreateTestDriveModal';
import { ConfirmOrRescheduleModal } from '../../components/test-drives/ConfirmOrRescheduleModal';
import { CompleteTestDriveDialog } from '../../components/test-drives/CompleteTestDriveDialog';
import { StartTestDriveModal } from '../../components/test-drives/StartTestDriveModal';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../components/ui/table';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '../../components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { Calendar as CalendarPicker } from '../../components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../../components/ui/popover';
import {
  Calendar,
  Clock,
  Car,
  ShieldCheck,
  AlertTriangle,
  Search,
  CheckCircle2,
  CalendarCheck,
  MoreVertical,
  Plus,
  User,
  MessageSquare,
  Filter,
  X,
  Calendar as CalendarIcon,
  Play,
  UserCheck,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

/**
 * Halaman Manajemen Jadwal Test Drive Backoffice (/dashboard/test-drives).
 * Mengelola jadwal sesi uji kendara armada dealer, verifikasi SIM A pelanggan,
 * penjadwalan ulang dengan jeda buffer 2 jam (TC-DRV-01), dan pencatatan ulasan.
 */
export const TestDrivesPage: React.FC = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlStatus = searchParams.get('status');
  const [statusFilter, setStatusFilter] = useState<string>(urlStatus || 'ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);

  // Parse dateFilter (YYYY-MM-DD) ke objek Date tanpa offset timezone
  const selectedDateObj = useMemo(() => {
    if (!dateFilter) return undefined;
    const parts = dateFilter.split('-');
    if (parts.length === 3) {
      return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }
    return undefined;
  }, [dateFilter]);

  // Label tampilan tombol kalender
  const formattedDateLabel = useMemo(() => {
    if (!selectedDateObj) return 'Pilih Tanggal';
    return new Intl.DateTimeFormat(language === 'id' ? 'id-ID' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(selectedDateObj);
  }, [selectedDateObj, language]);

  // Sinkronisasi state filter ketika parameter query status di URL berubah
  useEffect(() => {
    if (urlStatus) {
      setStatusFilter(urlStatus);
    } else {
      setStatusFilter('ALL');
    }
  }, [urlStatus]);

  const handleStatusChange = (newStatus: string) => {
    setStatusFilter(newStatus);
    const newParams = new URLSearchParams(searchParams);
    if (newStatus === 'ALL') {
      newParams.delete('status');
    } else {
      newParams.set('status', newStatus);
    }
    setSearchParams(newParams, { replace: true });
  };

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // State Dialog & Modal
  const [activeViewTab, setActiveViewTab] = useState<'schedule' | 'logs'>('schedule');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState<boolean>(false);
  const [isStartModalOpen, setIsStartModalOpen] = useState<boolean>(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState<boolean>(false);
  const [selectedTestDrive, setSelectedTestDrive] = useState<TestDriveItem | null>(null);

  const claimMutation = useMutation({
    mutationFn: (id: number) => testDriveApi.claimTestDrive(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-drives'] });
      toast.success('Janji temu berhasil Anda klaim! Anda tercatat sebagai sales pendamping resmi.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mengklaim janji temu.');
    },
  });

  const handleOpenStart = (item: TestDriveItem) => {
    setSelectedTestDrive(item);
    setIsStartModalOpen(true);
  };

  // Ambil daftar sesi test drive dari backend
  const {
    data: responseData,
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['test-drives', statusFilter, dateFilter],
    queryFn: () =>
      testDriveApi.getTestDrives({
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        date: dateFilter || undefined,
        limit: 100,
      }),
  });

  const testDrives: TestDriveItem[] = Array.isArray(responseData?.data)
    ? responseData.data
    : responseData?.data?.items || [];

  const getVehicleLabel = (v?: any) => {
    if (!v) return '-';
    const brand = typeof v.brand === 'object' ? v.brand?.name : v.brand;
    const model = typeof v.model === 'object' ? v.model?.name : v.model;
    const variant = typeof v.variant === 'object' ? v.variant?.name : v.variant;
    const year = v.manufactureYear || v.year || '';
    return `${brand || ''} ${model || ''} ${variant || ''} ${year ? `(${year})` : ''}`.trim();
  };

  // Filter pencarian teks di sisi klien (Customer name, vehicle, SIM A)
  const filteredTestDrives = useMemo(() => {
    if (!searchQuery.trim()) return testDrives;
    const q = searchQuery.toLowerCase().trim();
    return testDrives.filter((item) => {
      const customerMatch =
        item.customer?.fullName?.toLowerCase().includes(q) ||
        item.customer?.phone?.includes(q);
      const vLabel = getVehicleLabel(item.vehicle).toLowerCase();
      const vehicleMatch =
        vLabel.includes(q) ||
        (item.vehicle?.plateNumber &&
          item.vehicle.plateNumber.toLowerCase().includes(q));
      const simMatch = item.driverLicenseNo?.toLowerCase().includes(q);
      return customerMatch || vehicleMatch || simMatch;
    });
  }, [testDrives, searchQuery]);

  // Statistik Telemetri
  const stats = useMemo(() => {
    const total = testDrives.length;
    const requested = testDrives.filter((i) => i.status === 'REQUESTED').length;
    const active = testDrives.filter(
      (i) => i.status === 'CONFIRMED' || i.status === 'RESCHEDULED'
    ).length;
    const completed = testDrives.filter((i) => i.status === 'COMPLETED').length;
    return { total, requested, active, completed };
  }, [testDrives]);

  // Buka modal konfirmasi atau reschedule
  const handleOpenConfirm = (item: TestDriveItem) => {
    setSelectedTestDrive(item);
    setIsConfirmModalOpen(true);
  };

  // Buka dialog penyelesaian test drive
  const handleOpenComplete = (item: TestDriveItem) => {
    setSelectedTestDrive(item);
    setIsCompleteModalOpen(true);
  };

  // Callback dari CompleteTestDriveDialog jika memilih lanjut ke Quotation
  const handleProceedToQuotation = (_item: TestDriveItem) => {
    navigate('/dashboard/sales');
  };

  // Format tanggal & waktu
  const formatDateTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleString(language === 'id' ? 'id-ID' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return isoString;
    }
  };

  // Badge status sesuai standar Clean Studio Slate (WCAG AAA Tinted Glass & Bahasa Indonesia)
  const renderStatusBadge = (status: TestDriveStatus) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <Badge className="bg-blue-50 text-blue-700 border-blue-200 rounded-md text-[11px] font-sans select-text px-2 py-0.5 font-medium">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Terkonfirmasi
          </Badge>
        );
      case 'IN_PROGRESS':
        return (
          <Badge className="bg-blue-50 text-blue-700 border-blue-200 rounded-md text-[11px] font-sans select-text px-2 py-0.5 font-medium animate-pulse">
            <Clock className="h-3 w-3 mr-1" />
            Sedang Berjalan
          </Badge>
        );
      case 'REQUESTED':
        return (
          <Badge className="bg-amber-50 text-amber-700 border-amber-200 rounded-md text-[11px] font-sans select-text px-2 py-0.5 font-medium">
            <Clock className="h-3 w-3 mr-1" />
            Menunggu Konfirmasi
          </Badge>
        );
      case 'RESCHEDULED':
        return (
          <Badge className="bg-amber-50 text-amber-700 border-amber-200 rounded-md text-[11px] font-sans select-text px-2 py-0.5 font-medium">
            <CalendarCheck className="h-3 w-3 mr-1" />
            Jadwal Ulang
          </Badge>
        );
      case 'COMPLETED':
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 rounded-md text-[11px] font-sans select-text px-2 py-0.5 font-medium">
            <ShieldCheck className="h-3 w-3 mr-1" />
            Selesai
          </Badge>
        );
      case 'CANCELLED':
        return (
          <Badge className="bg-rose-50 text-rose-700 border-rose-200 rounded-md text-[11px] font-sans select-text px-2 py-0.5 font-medium">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Dibatalkan
          </Badge>
        );
      default:
        return <Badge variant="outline" className="rounded-md select-text text-[11px] font-medium">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Uji Kendara (Test Drive)
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl leading-relaxed">
            {t('testDrives.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            className="rounded-lg text-xs font-semibold h-9 px-3.5 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            {t('testDrives.scheduleNew')}
          </Button>
        </div>
      </div>

      {/* 2. KPI Telemetry Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t('common.all')}
            </span>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-foreground select-text">
            {stats.total}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t('testDrives.status.REQUESTED')}
            </span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-amber-600 select-text">
            {stats.requested}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t('testDrives.status.CONFIRMED')}
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-emerald-600 select-text">
            {stats.active}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t('testDrives.status.COMPLETED')}
            </span>
            <ShieldCheck className="h-4 w-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-blue-600 select-text">
            {stats.completed}
          </div>
        </Card>
      </div>

      {/* Tabs View Selector: Jadwal Aktif vs Log Riwayat Odometer/Insiden */}
      <div className="flex items-center justify-between">
        <Tabs value={activeViewTab} onValueChange={(v: any) => setActiveViewTab(v)}>
          <TabsList className="h-9 rounded-[10px] bg-muted/60 p-1 border border-border/80">
            <TabsTrigger
              value="schedule"
              className="text-xs rounded-md h-7 px-3 font-semibold data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              Jadwal & Sesi Aktif
            </TabsTrigger>
            <TabsTrigger
              value="logs"
              className="text-xs rounded-md h-7 px-3 font-semibold data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              Log Riwayat Odometer & Insiden
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* 3. Filter Controls & Search Bar */}
      <Card className="rounded-[14px] bg-card border border-border/80 shadow-xs">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Input Pencarian di KIRI */}
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder={t('testDrives.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs rounded-lg"
              />
            </div>

            {/* Filter Dropdown Status & Tanggal di KANAN */}
            <div className="flex flex-wrap items-center gap-2">
              <Select value={statusFilter} onValueChange={handleStatusChange}>
                <SelectTrigger className="w-52 h-9 text-xs rounded-lg bg-background border-border/80">
                  <div className="flex items-center gap-2">
                    <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                    <SelectValue placeholder="Pilih Filter Status" />
                  </div>
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="ALL" className="text-xs">
                    {t('common.all')}
                  </SelectItem>
                  <SelectItem value="REQUESTED" className="text-xs">
                    {t('testDrives.status.REQUESTED')}
                  </SelectItem>
                  <SelectItem value="CONFIRMED" className="text-xs">
                    {t('testDrives.status.CONFIRMED')}
                  </SelectItem>
                  <SelectItem value="RESCHEDULED" className="text-xs">
                    {t('testDrives.status.RESCHEDULED')}
                  </SelectItem>
                  <SelectItem value="COMPLETED" className="text-xs">
                    {t('testDrives.status.COMPLETED')}
                  </SelectItem>
                  <SelectItem value="CANCELLED" className="text-xs">
                    {t('testDrives.status.CANCELLED')}
                  </SelectItem>
                </SelectContent>
              </Select>

              {statusFilter !== 'ALL' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleStatusChange('ALL')}
                  className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground rounded-lg"
                >
                  <X className="h-3.5 w-3.5 mr-1" />
                  Reset
                </Button>
              )}

              {/* Popover with Calendar Component */}
              <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-9 px-3 text-xs font-normal rounded-lg border-border/80 flex items-center gap-2 bg-background"
                  >
                    <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{formattedDateLabel}</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-2 rounded-[14px] border-border/80 shadow-lg" align="end">
                  <CalendarPicker
                    selected={selectedDateObj}
                    onSelect={(d) => {
                      if (d) {
                        const y = d.getFullYear();
                        const m = String(d.getMonth() + 1).padStart(2, '0');
                        const day = String(d.getDate()).padStart(2, '0');
                        setDateFilter(`${y}-${m}-${day}`);
                      } else {
                        setDateFilter('');
                      }
                      setIsCalendarOpen(false);
                    }}
                  />
                  {dateFilter && (
                    <div className="pt-2 border-t border-border/50 flex justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDateFilter('');
                          setIsCalendarOpen(false);
                        }}
                        className="text-xs h-7 text-muted-foreground hover:text-destructive"
                      >
                        Reset Tanggal
                      </Button>
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* 4. Table of Test Drives */}
          <div className="rounded-[10px] border border-border/80 overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="text-[11px] font-bold">
                    {t('testDrives.colCustomer')}
                  </TableHead>
                  <TableHead className="text-[11px] font-bold">
                    {t('testDrives.colVehicle')}
                  </TableHead>
                  <TableHead className="text-[11px] font-bold">
                    {t('testDrives.colSchedule')}
                  </TableHead>
                  <TableHead className="text-[11px] font-bold">
                    {t('testDrives.colSales')}
                  </TableHead>
                  <TableHead className="text-[11px] font-bold">
                    {t('testDrives.colStatus')}
                  </TableHead>
                  <TableHead className="text-[11px] font-bold text-right">
                    {t('testDrives.colActions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center py-12 text-xs text-muted-foreground font-mono"
                    >
                      {t('common.loading')}
                    </TableCell>
                  </TableRow>
                ) : filteredTestDrives.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <Calendar className="h-8 w-8 text-muted-foreground/40" />
                        <span className="text-xs font-semibold text-foreground">
                          {t('testDrives.noData')}
                        </span>
                        <p className="text-[11px] text-muted-foreground">
                          {t('testDrives.noDataDesc')}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTestDrives.map((item) => (
                    <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                      {/* Customer & SIM A */}
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-foreground">
                              {item.customer.fullName}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground font-mono">
                            {item.customer.phone}
                          </p>
                          {item.driverLicenseNo ? (
                            <Badge
                              variant="outline"
                              className="text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-mono"
                            >
                              <ShieldCheck className="h-2.5 w-2.5 mr-1" />
                              {item.driverLicenseNo}
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-[9px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                            >
                              <AlertTriangle className="h-2.5 w-2.5 mr-1" />
                              {t('testDrives.simMissing')}
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      {/* Fleet Vehicle */}
                      <TableCell>
                        <div className="space-y-1 text-xs">
                          <span className="font-semibold text-foreground flex items-center gap-1.5">
                            <Car className="h-3.5 w-3.5 text-muted-foreground" />
                            {getVehicleLabel(item.vehicle)}
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {item.vehicle?.color && (
                              <span className="text-[11px] text-muted-foreground">
                                Warna: {item.vehicle.color}
                              </span>
                            )}
                            {item.vehicle?.plateNumber && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-800 border border-zinc-200">
                                {item.vehicle.plateNumber}
                              </span>
                            )}
                          </div>
                          {item.hasConflictAlert && (
                            <div className="flex items-center gap-1 text-[10px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 mt-1">
                              <AlertTriangle className="h-3 w-3 shrink-0 text-rose-600" />
                              <span>Unit telah di-booking pelanggan lain di showroom!</span>
                            </div>
                          )}
                        </div>
                      </TableCell>

                      {/* Scheduled Date & Time */}
                      <TableCell>
                        <div className="space-y-1">
                          <span className="text-xs font-mono font-semibold text-foreground block">
                            {formatDateTime(item.scheduledDate)}
                          </span>
                          {item.startOdometer !== null && item.startOdometer !== undefined && (
                            <span className="text-[10px] font-mono text-zinc-600 block">
                              KM Awal: {item.startOdometer} {item.endOdometer ? `-> Akhir: ${item.endOdometer} (+${item.endOdometer - item.startOdometer} KM)` : ''}
                            </span>
                          )}
                          {item.postConditionStatus && (
                            <span className={`text-[10px] font-medium block ${item.postConditionStatus === 'INSIDEN_RUSAK' ? 'text-rose-600 font-bold' : 'text-emerald-600'}`}>
                              Kondisi: {item.postConditionStatus}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Assigned Sales Rep */}
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600 text-[11px] font-bold">
                            <User className="h-3.5 w-3.5" />
                          </div>
                          <div className="text-xs">
                            <span className="font-medium text-foreground block">
                              {item.assignedSales?.fullName || (
                                <span className="text-amber-600 italic font-normal">Menunggu Klaim</span>
                              )}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {item.assignedSales?.email || 'Antrean Pool'}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      {/* Status */}
                      <TableCell>{renderStatusBadge(item.status)}</TableCell>

                      {/* Operational Actions */}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {/* If REQUESTED and no sales assigned: Claim Appointment */}
                          {item.status === 'REQUESTED' && !item.assignedSalesId && (
                            <Button
                              size="sm"
                              onClick={() => claimMutation.mutate(item.id)}
                              disabled={claimMutation.isPending}
                              className="h-8 rounded-[8px] text-[11px] font-semibold bg-zinc-900 hover:bg-zinc-800 text-white shadow flex items-center gap-1"
                            >
                              <UserCheck className="h-3 w-3" />
                              Klaim Tamu
                            </Button>
                          )}

                          {/* If REQUESTED and sales is assigned: Confirm Schedule */}
                          {item.status === 'REQUESTED' && item.assignedSalesId && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenConfirm(item)}
                              className="h-8 rounded-[8px] text-[11px] font-semibold text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10 flex items-center gap-1"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Konfirmasi
                            </Button>
                          )}

                          {/* If CONFIRMED or RESCHEDULED: Start Session (Input KM Awal) */}
                          {(item.status === 'CONFIRMED' || item.status === 'RESCHEDULED') && (
                            <Button
                              size="sm"
                              onClick={() => handleOpenStart(item)}
                              className="h-8 rounded-[8px] text-[11px] font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow flex items-center gap-1"
                            >
                              <Play className="h-3 w-3" />
                              Mulai Sesi
                            </Button>
                          )}

                          {/* If IN_PROGRESS: Complete Session (Input KM Akhir & Kondisi) */}
                          {item.status === 'IN_PROGRESS' && (
                            <Button
                              size="sm"
                              onClick={() => handleOpenComplete(item)}
                              className="h-8 rounded-[8px] text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow flex items-center gap-1"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Selesai Uji
                            </Button>
                          )}

                          {/* Action Dropdown Menu */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 rounded-[8px]"
                              >
                                <MoreVertical className="h-4 w-4 text-muted-foreground" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="end"
                              className="rounded-[14px] w-48"
                            >
                              <DropdownMenuItem
                                onClick={() => handleOpenConfirm(item)}
                                className="text-xs cursor-pointer"
                              >
                                <Clock className="h-3.5 w-3.5 mr-2" />
                                {t('testDrives.btnReschedule')}
                              </DropdownMenuItem>

                              {item.status !== 'COMPLETED' &&
                                item.status !== 'CANCELLED' && (
                                  <DropdownMenuItem
                                    onClick={() => handleOpenConfirm(item)}
                                    className="text-xs cursor-pointer text-rose-500"
                                  >
                                    <AlertTriangle className="h-3.5 w-3.5 mr-2 text-rose-500" />
                                    {t('testDrives.btnCancel')}
                                  </DropdownMenuItem>
                                )}

                              {item.customerFeedback && (
                                <>
                                  <DropdownMenuSeparator />
                                  <div className="p-2 text-[10px] text-muted-foreground space-y-1">
                                    <span className="font-semibold text-foreground flex items-center gap-1">
                                      <MessageSquare className="h-3 w-3" />
                                      Feedback:
                                    </span>
                                    <p className="line-clamp-2 italic">
                                      "{item.customerFeedback}"
                                    </p>
                                  </div>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* 5. Modals and Dialogs */}
      <CreateTestDriveModal
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
      />

      <ConfirmOrRescheduleModal
        open={isConfirmModalOpen}
        onOpenChange={setIsConfirmModalOpen}
        testDrive={selectedTestDrive}
      />

      <StartTestDriveModal
        open={isStartModalOpen}
        onOpenChange={setIsStartModalOpen}
        testDrive={selectedTestDrive}
      />

      <CompleteTestDriveDialog
        open={isCompleteModalOpen}
        onOpenChange={setIsCompleteModalOpen}
        testDrive={selectedTestDrive}
        onProceedToQuotation={handleProceedToQuotation}
      />
    </div>
  );
};
