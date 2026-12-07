import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { testDriveApi } from '../../services/api';
import { TestDriveItem, TestDriveStatus } from '../../types/sales';
import { useToast } from '../../context/ToastContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { DatePicker } from '../../components/ui/date-picker';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '../../components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/dialog';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationJump,
  PaginationLast,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '../../components/ui/pagination';
import {
  Calendar,
  Search,
  CheckCircle2,
  MoreHorizontal,
  Plus,
  Play,
  Check,
  AlertTriangle,
  RotateCcw,
  MessageCircle,
  FileCheck,
  FileText,
  BookmarkPlus,
  Inbox,
  Loader2,
  X,
  Filter,
  Clock,
} from 'lucide-react';
import { TestDriveScheduleModal } from '../../components/test-drives/TestDriveScheduleModal';
import { TestDriveSessionModal, BridgeTransactionType } from '../../components/test-drives/TestDriveSessionModal';
import { CreateBookingModal } from '../../components/sales/CreateBookingModal';
import { CreateQuotationModal } from '../../components/sales/CreateQuotationModal';
import { CreateSalesOrderModal } from '../../components/sales/CreateSalesOrderModal';

const PAGE_SIZE = 10;

export const TestDrivesPage: React.FC = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewTab, setViewTab] = useState<'ALL' | 'ACTIVE' | 'HISTORY'>('ALL');
  const [dateFilter, setDateFilter] = useState<Date | undefined>();
  const [currentPage, setCurrentPage] = useState(1);

  const [scheduleModal, setScheduleModal] = useState<{ open: boolean; mode: 'create' | 'reschedule' }>({ open: false, mode: 'create' });
  const [sessionModal, setSessionModal] = useState<{ open: boolean; mode: 'start' | 'complete' }>({ open: false, mode: 'start' });
  const [selected, setSelected] = useState<TestDriveItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<TestDriveItem | null>(null);

  const [bookingOpen, setBookingOpen] = useState(false);
  const [quotationOpen, setQuotationOpen] = useState(false);
  const [salesOrderOpen, setSalesOrderOpen] = useState(false);

  const { data: res, isLoading, isError, refetch } = useQuery({
    queryKey: ['test-drives'],
    queryFn: () => testDriveApi.getTestDrives({ limit: 150 }),
  });
  const items: TestDriveItem[] = useMemo(() => res?.data || [], [res]);

  const claimMutation = useMutation({
    mutationFn: (id: number) => testDriveApi.claimTestDrive(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-drives'] });
      toast.success('Janji temu berhasil diklaim.');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Gagal mengklaim.'),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => testDriveApi.updateTestDriveStatus(id, { status: 'CANCELLED', salesNotes: 'Dibatalkan showroom' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-drives'] });
      toast.success('Sesi test drive dibatalkan.');
      setCancelTarget(null);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Gagal membatalkan.'),
  });

  const stats = useMemo(() => ({
    total: items.length,
    requested: items.filter((i) => i.status === 'REQUESTED').length,
    active: items.filter((i) => ['CONFIRMED', 'RESCHEDULED', 'IN_PROGRESS'].includes(i.status)).length,
    completed: items.filter((i) => i.status === 'COMPLETED').length,
  }), [items]);

  const isFiltered = search.trim() !== '' || statusFilter !== 'ALL' || viewTab !== 'ALL' || Boolean(dateFilter);

  const filtered = useMemo(() => items.filter((item) => {
    if (viewTab === 'ACTIVE' && !['REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'IN_PROGRESS'].includes(item.status)) return false;
    if (viewTab === 'HISTORY' && !['COMPLETED', 'CANCELLED'].includes(item.status)) return false;
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
    if (dateFilter && item.scheduledDate && new Date(item.scheduledDate).toDateString() !== dateFilter.toDateString()) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const str = `${item.customer?.fullName || ''} ${item.customer?.phone || ''} ${item.vehicle?.plateNumber || ''} ${item.driverLicenseNo || ''} ${(item.vehicle as any)?.brand?.name || ''} ${(item.vehicle as any)?.model?.name || ''}`.toLowerCase();
      return str.includes(q);
    }
    return true;
  }), [items, viewTab, statusFilter, dateFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages: (number | 'ellipsis')[] = [1];
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    if (start > 2) pages.push('ellipsis');
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < totalPages - 1) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  }, [totalPages, safePage]);

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setViewTab('ALL');
    setDateFilter(undefined);
    setCurrentPage(1);
  };

  const onBridge = (item: TestDriveItem, type?: BridgeTransactionType) => {
    setSelected(item);
    if (type === 'booking_fee') setBookingOpen(true);
    if (type === 'quotation') setQuotationOpen(true);
    if (type === 'spk') setSalesOrderOpen(true);
  };

  const statusBadge = (s: TestDriveStatus) => {
    const map: Record<TestDriveStatus, { v: 'success' | 'warning' | 'info' | 'secondary' | 'destructive' | 'outline'; label: string }> = {
      CONFIRMED: { v: 'success', label: 'Terkonfirmasi' },
      COMPLETED: { v: 'success', label: 'Selesai' },
      REQUESTED: { v: 'warning', label: 'Menunggu Konfirmasi' },
      IN_PROGRESS: { v: 'info', label: 'Sedang Berjalan' },
      RESCHEDULED: { v: 'secondary', label: 'Jadwal Ulang' },
      CANCELLED: { v: 'destructive', label: 'Dibatalkan' },
    };
    const c = map[s] || { v: 'outline' as const, label: s };
    return <Badge variant={c.v}>{c.label}</Badge>;
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-200 pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Test Drive
          </h1>
          <p className="text-sm text-muted-foreground">
            Manajemen jadwal uji kendara, proteksi jeda buffer 2 jam, dan jembatan transaksi showroom.
          </p>
        </div>
        <Button
          type="button"
          variant="default"
          onClick={() => { setSelected(null); setScheduleModal({ open: true, mode: 'create' }); }}
        >
          <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
          Jadwalkan Test Drive
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Semua Jadwal
            </CardTitle>
            <Calendar className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {stats.total}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Total seluruh sesi reservasi
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Menunggu Konfirmasi
            </CardTitle>
            <Clock className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {stats.requested}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Tiket pool menunggu klaim sales
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Terkonfirmasi &amp; Berjalan
            </CardTitle>
            <Play className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {stats.active}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Sesi terkonfirmasi &amp; sedang di jalan
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Selesai Test Drive
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {stats.completed}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Selesai evaluasi &amp; siap transaksi
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Controls Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3 rounded-lg bg-stone-50 border border-stone-200">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <Input
            placeholder="Cari pelanggan, plat, SIM..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-9 pr-8"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCurrentPage(1);
              }}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            value={viewTab}
            onValueChange={(v) => {
              setViewTab(v as 'ALL' | 'ACTIVE' | 'HISTORY');
              setCurrentPage(1);
            }}
          >
            <TabsList>
              <TabsTrigger value="ALL">Semua</TabsTrigger>
              <TabsTrigger value="ACTIVE">Aktif</TabsTrigger>
              <TabsTrigger value="HISTORY">Riwayat</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="w-full sm:w-48">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger>
                <div className="flex items-center gap-2 truncate">
                  <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                  <SelectValue placeholder="Semua Status" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Status</SelectItem>
                <SelectItem value="REQUESTED">Menunggu Konfirmasi</SelectItem>
                <SelectItem value="CONFIRMED">Terkonfirmasi</SelectItem>
                <SelectItem value="IN_PROGRESS">Sedang Berjalan</SelectItem>
                <SelectItem value="RESCHEDULED">Jadwal Ulang</SelectItem>
                <SelectItem value="COMPLETED">Selesai</SelectItem>
                <SelectItem value="CANCELLED">Dibatalkan</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-full sm:w-44">
            <DatePicker
              value={dateFilter}
              onChange={(d) => {
                setDateFilter(d);
                setCurrentPage(1);
              }}
              placeholder="Pilih tanggal"
            />
          </div>

          {isFiltered && (
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
              Reset Filter
            </Button>
          )}
        </div>
      </div>

      {/* Data Table Card */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold tracking-tight">
            Daftar Jadwal Test Drive
          </CardTitle>
          <CardDescription>
            Pantau status reservasi, klaim sales pendamping, dan catatan odometer setiap sesi uji kendara.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-10 space-y-4">
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
                <span>Memuat data jadwal test drive...</span>
              </div>
              <div className="space-y-2.5">
                <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
                <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
                <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
              </div>
            </div>
          ) : isError ? (
            <div className="py-12 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">Gagal memuat jadwal test drive</p>
                <p className="text-xs text-rose-600">
                  Terjadi kesalahan saat mengambil data jadwal dari server.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                Coba Lagi
              </Button>
            </div>
          ) : paginated.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
                <Inbox className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">Belum ada jadwal test drive</p>
                <p className="text-xs text-muted-foreground">
                  {isFiltered
                    ? 'Tidak ada jadwal test drive yang sesuai dengan filter saat ini.'
                    : 'Tambahkan jadwal test drive baru untuk memulai sesi uji kendara.'}
                </p>
              </div>
              <div className="pt-1 flex items-center justify-center gap-2">
                {isFiltered && (
                  <Button variant="outline" size="sm" onClick={handleResetFilters}>
                    <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                    Reset Filter
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={() => { setSelected(null); setScheduleModal({ open: true, mode: 'create' }); }}
                >
                  <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                  Jadwalkan Test Drive
                </Button>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="h-12">
                  <TableHead>Pelanggan &amp; SIM A</TableHead>
                  <TableHead>Armada Unit</TableHead>
                  <TableHead>Jadwal &amp; Odometer</TableHead>
                  <TableHead>Sales Pendamping</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginated.map((item) => (
                  <TableRow key={item.id} className="h-12">
                    <TableCell>
                      <div className="font-medium text-foreground">{item.customer?.fullName || '-'}</div>
                      <div className="text-xs font-mono tabular-nums text-muted-foreground">
                        {item.customer?.phone || '-'}
                      </div>
                      {item.driverLicenseNo && (
                        <Badge variant="outline" className="mt-1 font-mono">
                          {item.driverLicenseNo}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-foreground">
                        {(item.vehicle as any)?.brand?.name || (item.vehicle as any)?.variant?.model?.brand?.name || ''}{' '}
                        {(item.vehicle as any)?.model?.name || (item.vehicle as any)?.variant?.model?.name || ''}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Badge variant="outline" className="font-mono">
                          {item.vehicle?.plateNumber || 'Unit'}
                        </Badge>
                        {item.hasConflictAlert && (
                          <Badge variant="destructive">Konflik Booking</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium text-foreground tabular-nums">
                        {item.scheduledDate
                          ? new Date(item.scheduledDate).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
                          : '-'}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono tabular-nums whitespace-nowrap mt-0.5">
                        KM: {item.startOdometer !== null && item.startOdometer !== undefined ? item.startOdometer.toLocaleString('id-ID') : '-'} &rarr; {item.endOdometer !== null && item.endOdometer !== undefined ? item.endOdometer.toLocaleString('id-ID') : '-'}
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.assignedSales ? (
                        <div className="flex items-center gap-2">
                          <Avatar className="h-7 w-7">
                            <AvatarFallback className="text-xs bg-flush-orange-100 text-flush-orange-800 font-semibold">
                              {item.assignedSales.fullName?.[0] || 'S'}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm font-medium text-foreground">
                            {item.assignedSales.fullName}
                          </span>
                        </div>
                      ) : (
                        <Badge variant="secondary">Menunggu Klaim</Badge>
                      )}
                    </TableCell>
                    <TableCell>{statusBadge(item.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {item.status === 'REQUESTED' && !item.assignedSalesId && (
                          <Button
                            size="sm"
                            onClick={() => claimMutation.mutate(item.id)}
                            disabled={claimMutation.isPending}
                          >
                            <Check className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                            Klaim
                          </Button>
                        )}
                        {(item.status === 'CONFIRMED' || item.status === 'RESCHEDULED') && (
                          <Button
                            size="sm"
                            onClick={() => { setSelected(item); setSessionModal({ open: true, mode: 'start' }); }}
                          >
                            <Play className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                            Mulai
                          </Button>
                        )}
                        {item.status === 'IN_PROGRESS' && (
                          <Button
                            size="sm"
                            onClick={() => { setSelected(item); setSessionModal({ open: true, mode: 'complete' }); }}
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                            Selesai
                          </Button>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="icon" variant="ghost" aria-label="Menu aksi">
                              <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {['REQUESTED', 'CONFIRMED'].includes(item.status) && (
                              <DropdownMenuItem
                                className="flex items-center justify-between gap-4"
                                onClick={() => { setSelected(item); setScheduleModal({ open: true, mode: 'reschedule' }); }}
                              >
                                <span>Jadwal Ulang</span>
                                <Calendar className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                              </DropdownMenuItem>
                            )}
                            {item.customer?.phone && (
                              <DropdownMenuItem
                                className="flex items-center justify-between gap-4"
                                onClick={() => {
                                  const p = item.customer.phone.replace(/^0/, '62').replace(/[^0-9]/g, '');
                                  window.open(`https://wa.me/${p}?text=${encodeURIComponent(`Halo ${item.customer.fullName}, konfirmasi test drive armada ${item.vehicle?.plateNumber || ''}.`)}`, '_blank');
                                }}
                              >
                                <span>Hubungi via WhatsApp</span>
                                <MessageCircle className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="flex items-center justify-between gap-4"
                              onClick={() => { setSelected(item); setBookingOpen(true); }}
                            >
                              <span>Lanjut ke Booking Unit</span>
                              <BookmarkPlus className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="flex items-center justify-between gap-4"
                              onClick={() => { setSelected(item); setQuotationOpen(true); }}
                            >
                              <span>Buat Penawaran</span>
                              <FileText className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="flex items-center justify-between gap-4"
                              onClick={() => { setSelected(item); setSalesOrderOpen(true); }}
                            >
                              <span>Buat SPK</span>
                              <FileCheck className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </DropdownMenuItem>
                            {['REQUESTED', 'CONFIRMED', 'RESCHEDULED'].includes(item.status) && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="flex items-center justify-between gap-4 text-destructive"
                                  onClick={() => setCancelTarget(item)}
                                >
                                  <span>Batalkan Sesi</span>
                                  <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <span className="text-xs text-muted-foreground tabular-nums">
            Menampilkan {paginated.length} dari {filtered.length} jadwal (Halaman {safePage}/{totalPages})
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
                {pageNumbers.map((page, idx) =>
                  page === 'ellipsis' ? (
                    <PaginationItem key={`ellipsis-${idx}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={page}>
                      <PaginationLink
                        isActive={safePage === page}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  )
                )}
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

      {/* Cancel Confirmation Dialog */}
      <Dialog open={Boolean(cancelTarget)} onOpenChange={(open) => { if (!open) setCancelTarget(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive" strokeWidth={1.75} />
              Batalkan Sesi Test Drive
            </DialogTitle>
            <DialogDescription>
              Sesi test drive atas nama <span className="font-semibold text-foreground">{cancelTarget?.customer?.fullName || 'pelanggan ini'}</span> akan dibatalkan dan tidak dapat dilanjutkan kembali.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)} disabled={cancelMutation.isPending}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
              disabled={cancelMutation.isPending}
            >
              {cancelMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Batalkan Sesi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TestDriveScheduleModal
        open={scheduleModal.open}
        onOpenChange={(o) => setScheduleModal((s) => ({ ...s, open: o }))}
        mode={scheduleModal.mode}
        testDrive={selected}
      />
      <TestDriveSessionModal
        open={sessionModal.open}
        onOpenChange={(o) => setSessionModal((s) => ({ ...s, open: o }))}
        mode={sessionModal.mode}
        testDrive={selected}
        onCompleteSuccess={onBridge}
      />
      <CreateBookingModal
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        preselectedLead={
          selected
            ? ({
                id: 0,
                customerId: selected.customerId,
                customer: selected.customer,
                interestedVehicleId: selected.vehicleId,
                interestedVehicle: selected.vehicle,
              } as any)
            : null
        }
      />
      <CreateQuotationModal
        open={quotationOpen}
        onOpenChange={setQuotationOpen}
        preselectedLeadId={selected?.customerId}
      />
      <CreateSalesOrderModal
        open={salesOrderOpen}
        onOpenChange={setSalesOrderOpen}
        booking={null}
      />
    </div>
  );
};
