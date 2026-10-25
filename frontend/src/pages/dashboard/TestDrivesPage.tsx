import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { testDriveApi } from '../../services/api';
import { TestDriveItem, TestDriveStatus } from '../../types/sales';
import { CreateTestDriveModal } from '../../components/test-drives/CreateTestDriveModal';
import { ConfirmOrRescheduleModal } from '../../components/test-drives/ConfirmOrRescheduleModal';
import { CompleteTestDriveDialog } from '../../components/test-drives/CompleteTestDriveDialog';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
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
  Calendar,
  Clock,
  Car,
  ShieldCheck,
  AlertTriangle,
  Search,
  CheckCircle2,
  CalendarCheck,
  MoreVertical,
  RefreshCw,
  Plus,
  User,
  MessageSquare,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Halaman Manajemen Jadwal Test Drive Backoffice (/dashboard/test-drives).
 * Mengelola jadwal sesi uji kendara armada dealer, verifikasi SIM A pelanggan,
 * penjadwalan ulang dengan jeda buffer 2 jam (TC-DRV-01), dan pencatatan ulasan.
 */
export const TestDrivesPage: React.FC = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<string>('');

  // State Dialog & Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState<boolean>(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState<boolean>(false);
  const [selectedTestDrive, setSelectedTestDrive] = useState<TestDriveItem | null>(null);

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

  const testDrives: TestDriveItem[] = responseData?.data?.items || [];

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

  // Badge status sesuai estetika Luxury Monochrome
  const renderStatusBadge = (status: TestDriveStatus) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <Badge className="bg-emerald-950/40 text-emerald-400 border border-emerald-800/60 rounded-[8px] text-[10px] font-mono">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            {t('testDrives.status.CONFIRMED')}
          </Badge>
        );
      case 'REQUESTED':
        return (
          <Badge className="bg-zinc-800 text-zinc-300 border border-zinc-700 rounded-[8px] text-[10px] font-mono">
            <Clock className="h-3 w-3 mr-1" />
            {t('testDrives.status.REQUESTED')}
          </Badge>
        );
      case 'RESCHEDULED':
        return (
          <Badge className="bg-amber-950/40 text-amber-400 border border-amber-800/60 rounded-[8px] text-[10px] font-mono">
            <CalendarCheck className="h-3 w-3 mr-1" />
            {t('testDrives.status.RESCHEDULED')}
          </Badge>
        );
      case 'COMPLETED':
        return (
          <Badge className="bg-blue-950/40 text-blue-400 border border-blue-800/60 rounded-[8px] text-[10px] font-mono">
            <ShieldCheck className="h-3 w-3 mr-1" />
            {t('testDrives.status.COMPLETED')}
          </Badge>
        );
      case 'CANCELLED':
        return (
          <Badge className="bg-rose-950/40 text-rose-400 border border-rose-800/60 rounded-[8px] text-[10px] font-mono">
            <AlertTriangle className="h-3 w-3 mr-1" />
            {t('testDrives.status.CANCELLED')}
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black tracking-tight flex items-center gap-2">
            <Calendar className="h-6 w-6 text-primary" />
            {t('testDrives.title')}
          </h1>
          <p className="text-xs text-muted-foreground mt-1 max-w-2xl leading-relaxed">
            {t('testDrives.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="rounded-[12px] text-xs h-9"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`}
            />
            {t('common.refresh')}
          </Button>
          <Button
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            className="rounded-[14px] text-xs font-semibold h-9 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 shadow"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            {t('testDrives.scheduleNew')}
          </Button>
        </div>
      </div>

      {/* 2. KPI Telemetry Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="rounded-[20px] bg-card border-border/80 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">
              {t('common.all')}
            </span>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="text-2xl font-black tracking-tight mt-2 text-foreground">
            {stats.total}
          </div>
        </Card>

        <Card className="rounded-[20px] bg-card border-border/80 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">
              {t('testDrives.status.REQUESTED')}
            </span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black tracking-tight mt-2 text-amber-500">
            {stats.requested}
          </div>
        </Card>

        <Card className="rounded-[20px] bg-card border-border/80 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">
              {t('testDrives.status.CONFIRMED')}
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black tracking-tight mt-2 text-emerald-500">
            {stats.active}
          </div>
        </Card>

        <Card className="rounded-[20px] bg-card border-border/80 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">
              {t('testDrives.status.COMPLETED')}
            </span>
            <ShieldCheck className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black tracking-tight mt-2 text-blue-500">
            {stats.completed}
          </div>
        </Card>
      </div>

      {/* 3. Filter Controls & Search Bar */}
      <Card className="rounded-[24px] bg-card border-border shadow-sm">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'ALL', label: t('common.all') },
                { key: 'REQUESTED', label: t('testDrives.status.REQUESTED') },
                { key: 'CONFIRMED', label: t('testDrives.status.CONFIRMED') },
                { key: 'RESCHEDULED', label: t('testDrives.status.RESCHEDULED') },
                { key: 'COMPLETED', label: t('testDrives.status.COMPLETED') },
                { key: 'CANCELLED', label: t('testDrives.status.CANCELLED') },
              ].map((pill) => (
                <button
                  key={pill.key}
                  onClick={() => setStatusFilter(pill.key)}
                  className={`px-3 py-1.5 rounded-[10px] text-xs font-semibold transition-all ${
                    statusFilter === pill.key
                      ? 'bg-zinc-800 text-zinc-100 dark:bg-zinc-800 dark:text-zinc-100 border border-zinc-700/80 shadow-sm'
                      : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* Search & Date Input */}
            <div className="flex items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder={t('testDrives.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-xs rounded-[12px]"
                />
              </div>
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-36 h-9 text-xs rounded-[12px]"
              />
            </div>
          </div>

          {/* 4. Table of Test Drives */}
          <div className="rounded-[16px] border border-border/80 overflow-hidden">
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
                          <p className="text-[11px] text-muted-foreground">
                            {item.vehicle?.color ? `Warna: ${item.vehicle.color}` : ''}
                          </p>
                          {item.vehicle?.plateNumber && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground border">
                              {item.vehicle.plateNumber}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Scheduled Date & Time */}
                      <TableCell>
                        <div className="space-y-1">
                          <span className="text-xs font-mono font-semibold text-foreground block">
                            {formatDateTime(item.scheduledDate)}
                          </span>
                          {item.completedAt && (
                            <span className="text-[10px] text-muted-foreground block">
                              Selesai: {formatDateTime(item.completedAt)}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Assigned Sales Rep */}
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-muted-foreground text-[11px] font-bold">
                            <User className="h-3.5 w-3.5" />
                          </div>
                          <div className="text-xs">
                            <span className="font-medium text-foreground block">
                              {item.assignedSales?.fullName || '-'}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {item.assignedSales?.email || ''}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      {/* Status */}
                      <TableCell>{renderStatusBadge(item.status)}</TableCell>

                      {/* Operational Actions */}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* If REQUESTED: Show Confirm Schedule button */}
                          {item.status === 'REQUESTED' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenConfirm(item)}
                              className="h-8 rounded-[10px] text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                            >
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              {t('testDrives.btnConfirm')}
                            </Button>
                          )}

                          {/* If CONFIRMED or RESCHEDULED: Show Complete Session button */}
                          {(item.status === 'CONFIRMED' ||
                            item.status === 'RESCHEDULED') && (
                            <Button
                              size="sm"
                              onClick={() => handleOpenComplete(item)}
                              className="h-8 rounded-[10px] text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow"
                            >
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              {t('testDrives.btnComplete')}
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

      <CompleteTestDriveDialog
        open={isCompleteModalOpen}
        onOpenChange={setIsCompleteModalOpen}
        testDrive={selectedTestDrive}
        onProceedToQuotation={handleProceedToQuotation}
      />
    </div>
  );
};
