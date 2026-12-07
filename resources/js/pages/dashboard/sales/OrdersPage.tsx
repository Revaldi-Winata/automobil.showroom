import React, { useEffect, useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../context/AuthContext';
import { salesApi } from '../../../services/api';
import {
  SalesOrderItem,
  SalesOrderListResponse,
  SalesOrderStatus,
} from '../../../types/sales';
import { formatCurrency, formatDate, formatVehicleLabel } from '../../../utils/formatters';
import { SalesOrderDetailModal } from '../../../components/sales/SalesOrderDetailModal';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../../components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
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
} from '../../../components/ui/pagination';
import {
  Receipt,
  CheckCircle2,
  Clock,
  Search,
  Eye,
  Printer,
  Filter,
  Truck,
  CreditCard,
  XCircle,
  MoreHorizontal,
  Loader2,
  AlertTriangle,
  FolderOpen,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';

const PAGE_SIZE = 10;

const STATUS_BADGE_MAP: Record<
  SalesOrderStatus,
  {
    variant: 'secondary' | 'info' | 'warning' | 'success' | 'danger';
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }
> = {
  DRAFT: { variant: 'secondary', label: 'Draf', icon: Clock },
  CONFIRMED: { variant: 'info', label: 'Terkonfirmasi', icon: CheckCircle2 },
  PROCESSING_FINANCE: { variant: 'warning', label: 'Proses Leasing', icon: CreditCard },
  PAID: { variant: 'success', label: 'Lunas', icon: CheckCircle2 },
  DELIVERED: { variant: 'success', label: 'Sudah Diserahkan', icon: Truck },
  CANCELLED: { variant: 'danger', label: 'Dibatalkan', icon: XCircle },
};

export const OrdersPage: React.FC = () => {
  const { role } = useAuth();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);
  const [detailPrintMode, setDetailPrintMode] = useState<boolean>(false);
  const [selectedOrder, setSelectedOrder] = useState<SalesOrderItem | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const {
    data: ordersData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<SalesOrderListResponse>({
    queryKey: ['sales-orders-list', statusFilter, debouncedSearch, currentPage],
    queryFn: () =>
      salesApi.getSalesOrders({
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        search: debouncedSearch || undefined,
        page: currentPage,
        per_page: PAGE_SIZE,
      }),
    enabled: role !== 'CUSTOMER',
    retry: (failureCount, err: any) => {
      const status = err?.response?.status;
      if (status === 401 || status === 403) return false;
      return failureCount < 1;
    },
  });

  if (role === 'CUSTOMER') {
    return <Navigate to="/dashboard/my-orders" replace />;
  }

  const orders: SalesOrderItem[] = ordersData?.data || [];
  const meta = ordersData?.meta || {
    currentPage: 1,
    perPage: PAGE_SIZE,
    total: orders.length,
    lastPage: 1,
  };
  const summary = ordersData?.summary || {
    total: 0,
    confirmed: 0,
    paid: 0,
    delivered: 0,
  };

  const totalPages = Math.max(1, meta.lastPage || 1);
  const safePage = Math.min(currentPage, totalPages);
  const isFiltered = debouncedSearch !== '' || statusFilter !== 'ALL';
  const httpStatus = (error as any)?.response?.status;
  const isForbiddenError = isError && httpStatus === 403;

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setCurrentPage(1);
  };

  const handleOpenDetail = (order: SalesOrderItem, printMode: boolean) => {
    setSelectedOrder(order);
    setDetailPrintMode(printMode);
    setIsDetailModalOpen(true);
  };

  if (isForbiddenError) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Surat Pesanan (SPK)
          </h1>
          <p className="text-sm text-muted-foreground">
            Penerbitan berkas SPK, perhitungan OTR bersih, rekonsiliasi pembayaran kasir &amp; leasing, hingga serah terima unit.
          </p>
        </div>

        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <div className="mx-auto h-12 w-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <ShieldAlert className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <p className="text-sm font-medium text-foreground">
              Anda tidak memiliki izin mengakses halaman Surat Pesanan.
            </p>
            <Button variant="outline" size="sm" onClick={() => navigate('/dashboard')}>
              Kembali ke Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Surat Pesanan (SPK)
        </h1>
        <p className="text-sm text-muted-foreground">
          Penerbitan berkas SPK, perhitungan OTR bersih, rekonsiliasi pembayaran kasir &amp; leasing, hingga serah terima unit.
        </p>
      </div>

      {/* 2. KPI Telemetry Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Berkas SPK
            </CardTitle>
            <Receipt className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {summary.total}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Seluruh SPK tercatat</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              SPK Terkonfirmasi
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {summary.confirmed}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Menunggu pelunasan / PO</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Lunas / PO Terbit
            </CardTitle>
            <CreditCard className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {summary.paid}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Siap dijadwalkan serah terima</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Sudah Diserahkan
            </CardTitle>
            <Truck className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {summary.delivered}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Unit telah diterima pembeli</p>
          </CardContent>
        </Card>
      </div>

      {/* 3. Filter Toolbar, Data Table & Pagination */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="text-base font-semibold tracking-tight">
                Daftar Surat Pesanan Kendaraan
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Pantau status transaksi, sisa tagihan, dan cetak berkas SPK resmi.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 rounded-lg bg-stone-50 border border-stone-200">
            <div className="relative flex-1">
              <Search
                className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <Input
                type="text"
                placeholder="Cari no. SPK, pelanggan, atau unit..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="w-full sm:w-56">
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
                    <SelectValue placeholder="Pilih Status SPK" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Status SPK</SelectItem>
                  <SelectItem value="DRAFT">Draf</SelectItem>
                  <SelectItem value="CONFIRMED">Terkonfirmasi</SelectItem>
                  <SelectItem value="PROCESSING_FINANCE">Proses Leasing</SelectItem>
                  <SelectItem value="PAID">Lunas</SelectItem>
                  <SelectItem value="DELIVERED">Sudah Diserahkan</SelectItem>
                  <SelectItem value="CANCELLED">Dibatalkan</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isFiltered && (
              <Button variant="outline" size="sm" onClick={handleResetFilters}>
                <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                Reset Filter
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="py-10 space-y-4">
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
                <span>Memuat data Surat Pesanan (SPK)...</span>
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
              <p className="text-xs text-rose-600">
                Gagal memuat data Surat Pesanan (SPK). Silakan coba kembali.
              </p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </div>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
                <FolderOpen className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  {isFiltered ? 'Tidak ada SPK yang sesuai filter' : 'Belum ada berkas SPK'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isFiltered
                    ? 'Ubah kata kunci pencarian atau pilih status SPK lainnya.'
                    : 'Surat Pesanan akan muncul setelah Booking Unit dikonversi menjadi SPK.'}
                </p>
              </div>
              {isFiltered && (
                <div className="pt-1">
                  <Button variant="outline" size="sm" onClick={handleResetFilters}>
                    Reset Filter
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="h-12">
                  <TableHead>No. SPK</TableHead>
                  <TableHead>Pelanggan</TableHead>
                  <TableHead>Unit Kendaraan</TableHead>
                  <TableHead className="text-right">Total SPK</TableHead>
                  <TableHead className="text-right">Sudah Dibayar</TableHead>
                  <TableHead className="text-right">Sisa Tagihan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => {
                  const vehicleLabel = formatVehicleLabel(o.vehicle as any);
                  const badgeInfo = STATUS_BADGE_MAP[o.status];
                  const BadgeIcon = badgeInfo?.icon;

                  return (
                    <TableRow key={o.id} className="h-12">
                      <TableCell>
                        <span className="font-mono text-xs tabular-nums whitespace-nowrap font-medium text-foreground block">
                          {o.orderNumber}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(o.createdAt)}
                        </span>
                      </TableCell>

                      <TableCell className="max-w-[180px]">
                        <span
                          className="font-medium text-foreground block truncate"
                          title={o.customer?.fullName}
                        >
                          {o.customer?.fullName}
                        </span>
                        <span className="text-xs text-muted-foreground font-mono tabular-nums">
                          {o.customer?.phone}
                        </span>
                      </TableCell>

                      <TableCell className="font-medium max-w-[220px]">
                        <span className="block truncate" title={vehicleLabel}>
                          {vehicleLabel}
                        </span>
                      </TableCell>

                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        {formatCurrency(o.totalOrderPrice)}
                      </TableCell>

                      <TableCell className="text-right font-mono text-xs tabular-nums whitespace-nowrap text-emerald-600 font-medium">
                        {formatCurrency(o.totalPaidAmount)}
                      </TableCell>

                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap text-flush-orange-700">
                        {formatCurrency(o.outstandingBalance || 0)}
                      </TableCell>

                      <TableCell>
                        {badgeInfo ? (
                          <Badge variant={badgeInfo.variant} className="gap-1">
                            {BadgeIcon && <BadgeIcon className="h-3 w-3" strokeWidth={1.75} />}
                            {badgeInfo.label}
                          </Badge>
                        ) : (
                          <Badge variant="outline">{o.status}</Badge>
                        )}
                      </TableCell>

                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="Menu aksi">
                              <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {o.status === 'PAID' && (
                              <DropdownMenuItem
                                onClick={() =>
                                  navigate(
                                    `/dashboard/after-sales?tab=handovers&salesOrderId=${o.id}&action=schedule`
                                  )
                                }
                                className="flex items-center justify-between gap-4 text-emerald-700"
                              >
                                <span>Serah Terima Unit</span>
                                <Truck className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => handleOpenDetail(o, false)}
                              className="flex items-center justify-between gap-4"
                            >
                              <span>Lihat Detail</span>
                              <Eye className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleOpenDetail(o, true)}
                              className="flex items-center justify-between gap-4"
                            >
                              <span>Cetak SPK</span>
                              <Printer className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>

        <CardFooter className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <span className="text-xs text-muted-foreground tabular-nums">
            Menampilkan {orders.length} dari {meta.total} berkas SPK (Halaman {safePage}/
            {totalPages})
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

      {/* Unified Detail & Print Modal */}
      <SalesOrderDetailModal
        open={isDetailModalOpen}
        onOpenChange={setIsDetailModalOpen}
        order={selectedOrder}
        initialPrintMode={detailPrintMode}
      />
    </div>
  );
};
