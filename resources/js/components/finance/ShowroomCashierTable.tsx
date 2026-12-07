import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  FileText,
  Loader2,
  MoreHorizontal,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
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
} from '../ui/pagination';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

interface ShowroomCashierTableProps {
  items: any[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  hasActiveFilter: boolean;
  onResetFilter: () => void;
  canWrite: boolean;
  currentPage: number;
  lastPage: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onRecordPayment: (salesOrderId: number) => void;
  onVerifyPayment: (payment: any) => void;
  onRefundPayment: (payment: any) => void;
  onViewCommission: (order: any) => void;
  onViewTradeIn?: (tradeIn: any) => void;
}

const formatRupiah = (val?: number | string | null) =>
  `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

const formatDate = (isoString?: string | null) => {
  if (!isoString) return '-';
  try {
    return new Date(isoString).toLocaleDateString('id-ID', { dateStyle: 'medium' });
  } catch {
    return isoString;
  }
};

const getVehicleFullName = (v?: any) => {
  if (!v) return 'Unit Kendaraan';
  const brand = v.variant?.model?.brand?.name || (typeof v.brand === 'object' ? v.brand?.name : v.brand) || '';
  const model = v.variant?.model?.name || (typeof v.model === 'object' ? v.model?.name : v.model) || '';
  const variant = v.variant?.name || (typeof v.variant === 'object' ? v.variant?.name : v.variant) || '';
  return `${brand} ${model} ${variant}`.trim() || 'Unit Kendaraan';
};

const cleanCustomerName = (name?: string) => {
  if (!name) return 'Pelanggan';
  return name.replace(/\s*\([^)]*\)\s*/g, '').trim();
};

const getVehicleBadge = (status?: string, orderStatus?: string) => {
  const effective = orderStatus === 'PAID' || orderStatus === 'DELIVERED' ? 'SOLD' : status || 'AVAILABLE';
  switch (effective) {
    case 'AVAILABLE':
      return <Badge variant="success">Tersedia</Badge>;
    case 'RESERVED':
      return <Badge variant="warning">Dipesan</Badge>;
    case 'SOLD':
      return <Badge variant="secondary">Terjual</Badge>;
    default:
      return <Badge variant="outline">{effective}</Badge>;
  }
};

const getCashierStatusBadge = (hasPending: boolean, orderStatus?: string) => {
  if (hasPending) {
    return (
      <Badge variant="warning" className="gap-1">
        <Clock className="h-3 w-3" strokeWidth={1.75} />
        Perlu Verifikasi
      </Badge>
    );
  }
  switch (orderStatus) {
    case 'PAID':
    case 'DELIVERED':
      return <Badge variant="success">Lunas</Badge>;
    case 'CONFIRMED':
      return <Badge variant="info">Terkonfirmasi</Badge>;
    case 'PROCESSING_FINANCE':
      return <Badge variant="secondary">Proses Leasing</Badge>;
    default:
      return <Badge variant="outline">Draf</Badge>;
  }
};

export const ShowroomCashierTable: React.FC<ShowroomCashierTableProps> = ({
  items,
  isLoading,
  isError,
  onRetry,
  hasActiveFilter,
  onResetFilter,
  canWrite,
  currentPage,
  lastPage,
  totalItems,
  onPageChange,
  onRecordPayment,
  onVerifyPayment,
  onRefundPayment,
  onViewCommission,
  onViewTradeIn,
}) => {
  if (isLoading) {
    return (
      <div className="rounded-xl bg-card border border-border p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground pb-1">
          <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
          <span>Memuat data antrean kasir showroom...</span>
        </div>
        {[1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl bg-card border border-border py-12 px-6 flex flex-col items-center justify-center text-center gap-3">
        <div className="h-12 w-12 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
          <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">Gagal memuat antrean kasir showroom</p>
          <p className="text-xs text-rose-600">Terjadi gangguan koneksi ke server. Silakan coba lagi.</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onRetry} className="rounded-lg">
          Coba Lagi
        </Button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl bg-card border border-border py-12 px-6 flex flex-col items-center justify-center text-center gap-3">
        <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
          <Receipt className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">Tidak ada antrean SPK</p>
          <p className="text-xs text-muted-foreground">
            {hasActiveFilter
              ? 'Tidak ada transaksi SPK yang sesuai dengan filter atau pencarian saat ini.'
              : 'Seluruh SPK aktif telah diselesaikan atau belum ada SPK baru.'}
          </p>
        </div>
        {hasActiveFilter && (
          <Button type="button" variant="outline" size="sm" onClick={onResetFilter} className="rounded-lg">
            Reset Filter
          </Button>
        )}
      </div>
    );
  }

  const pageNumbers: number[] = [];
  for (let p = 1; p <= lastPage; p++) {
    if (p === 1 || p === lastPage || Math.abs(p - currentPage) <= 1) {
      pageNumbers.push(p);
    }
  }

  return (
    <div className="rounded-xl bg-card border border-border overflow-hidden">
      <Table>
        <TableHeader className="bg-stone-50 border-b border-border">
          <TableRow>
            <TableHead className="text-stone-600 font-medium text-xs">No. SPK</TableHead>
            <TableHead className="text-stone-600 font-medium text-xs">Pelanggan</TableHead>
            <TableHead className="text-stone-600 font-medium text-xs">Unit Kendaraan</TableHead>
            <TableHead className="text-stone-600 font-medium text-xs text-right">Total Tagihan</TableHead>
            <TableHead className="text-stone-600 font-medium text-xs text-right">Sisa Tagihan</TableHead>
            <TableHead className="text-stone-600 font-medium text-xs text-center">Status Kasir</TableHead>
            <TableHead className="text-stone-600 font-medium text-xs text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((so: any) => {
            const v = so.vehicle;
            const vehicleFullName = getVehicleFullName(v);
            const outstanding = Number(so.outstandingBalance ?? so.outstanding_balance ?? 0);
            const totalOrder = Number(so.totalOrderPrice ?? so.total_order_price ?? 0);
            const commStatus = so.commission_status || 'PENDING';
            const payments: any[] = so.payments || [];
            const pendingPayment = payments.find((p: any) => p.status === 'PENDING_VERIFICATION');
            const latestVerifiedPayment = payments.find((p: any) => p.status === 'VERIFIED');
            const tradeInRecord = so.tradeIn || so.trade_in;
            const hasTradeIn = Boolean(tradeInRecord) || Number(so.trade_in_allowance ?? so.tradeInAllowance ?? 0) > 0;

            return (
              <TableRow key={so.id} className="h-12 hover:bg-stone-50/70 transition-colors border-b border-stone-100">
                <TableCell className="font-mono text-xs tabular-nums select-text">
                  <div className="font-semibold text-foreground">{so.orderNumber || so.order_number}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {formatDate(so.orderDate || so.order_date || so.created_at)}
                  </div>
                </TableCell>

                <TableCell className="text-xs">
                  <div className="font-medium text-foreground select-text">
                    {cleanCustomerName(so.customer?.fullName || so.customer?.full_name)}
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono tabular-nums select-text">
                    {so.customer?.phone || '-'}
                  </div>
                </TableCell>

                <TableCell className="text-xs">
                  <div className="font-medium text-foreground truncate max-w-[200px] select-text">
                    {vehicleFullName}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-mono mt-0.5">
                    <span className="select-text">{v?.plate_number || v?.plateNumber || 'Plat Dealer'}</span>
                    <span>&bull;</span>
                    {getVehicleBadge(v?.status, so.status)}
                  </div>
                </TableCell>

                <TableCell className="text-xs font-mono font-semibold text-foreground text-right tabular-nums whitespace-nowrap select-text">
                  {formatRupiah(totalOrder)}
                </TableCell>

                <TableCell className="text-xs font-mono font-semibold text-right tabular-nums whitespace-nowrap select-text">
                  {outstanding > 0 ? (
                    <span className="text-flush-orange-700">{formatRupiah(outstanding)}</span>
                  ) : (
                    <span className="text-emerald-700">Lunas</span>
                  )}
                </TableCell>

                <TableCell className="text-center">
                  {getCashierStatusBadge(Boolean(pendingPayment), so.status)}
                </TableCell>

                <TableCell className="text-right">
                  <div className="flex justify-end">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-lg text-stone-600 hover:bg-stone-100"
                          aria-label="Menu aksi"
                        >
                          <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-lg w-56 p-1.5 border-border bg-card">
                        {pendingPayment && canWrite && (
                          <DropdownMenuItem
                            onClick={() => onVerifyPayment({ ...pendingPayment, sales_order: so })}
                            className="flex items-center justify-between gap-4 text-xs px-2.5 py-1.5 rounded-md cursor-pointer font-semibold text-amber-700"
                          >
                            <span>Verifikasi Mutasi</span>
                            <ShieldCheck className="h-3.5 w-3.5 text-amber-600" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        )}

                        {outstanding > 0 && canWrite && (
                          <DropdownMenuItem
                            onClick={() => onRecordPayment(so.id)}
                            className="flex items-center justify-between gap-4 text-xs px-2.5 py-1.5 rounded-md cursor-pointer font-medium text-flush-orange-700"
                          >
                            <span>Catat Transfer Masuk</span>
                            <Plus className="h-3.5 w-3.5 text-flush-orange-600" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        )}

                        {latestVerifiedPayment && (
                          <DropdownMenuItem asChild className="text-xs px-2.5 py-1.5 rounded-md cursor-pointer">
                            <Link
                              to={`/dashboard/finance/payments/${latestVerifiedPayment.id}/receipt`}
                              target="_blank"
                              className="flex items-center justify-between gap-4 w-full"
                            >
                              <span>Cetak Kwitansi Sah</span>
                              <FileText className="h-3.5 w-3.5 text-stone-500" strokeWidth={1.75} />
                            </Link>
                          </DropdownMenuItem>
                        )}

                        {latestVerifiedPayment && canWrite && (
                          <DropdownMenuItem
                            onClick={() => onRefundPayment(latestVerifiedPayment)}
                            className="flex items-center justify-between gap-4 text-xs px-2.5 py-1.5 rounded-md cursor-pointer text-rose-700"
                          >
                            <span>Proses Refund</span>
                            <RotateCcw className="h-3.5 w-3.5 text-rose-600" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        )}

                        <DropdownMenuItem
                          onClick={() => onViewCommission(so)}
                          className="flex items-center justify-between gap-4 text-xs px-2.5 py-1.5 rounded-md cursor-pointer"
                        >
                          <span>Rincian SPK &amp; Komisi</span>
                          <DollarSign className="h-3.5 w-3.5 text-stone-500" strokeWidth={1.75} />
                        </DropdownMenuItem>

                        {hasTradeIn && onViewTradeIn && tradeInRecord && (
                          <DropdownMenuItem
                            onClick={() => onViewTradeIn({ ...tradeInRecord, sales_order: so })}
                            className="flex items-center justify-between gap-4 text-xs px-2.5 py-1.5 rounded-md cursor-pointer"
                          >
                            <span>Lihat Detail Trade-In</span>
                            <RefreshCw className="h-3.5 w-3.5 text-stone-500" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        )}

                        {commStatus === 'ACCRUED' && canWrite && (
                          <DropdownMenuItem
                            onClick={() => onViewCommission(so)}
                            className="flex items-center justify-between gap-4 text-xs px-2.5 py-1.5 rounded-md cursor-pointer font-semibold text-emerald-700"
                          >
                            <span>Cairkan Komisi Sales</span>
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        )}

                        <DropdownMenuSeparator className="my-1" />

                        <DropdownMenuItem asChild className="text-xs px-2.5 py-1.5 rounded-md cursor-pointer">
                          <Link
                            to={`/dashboard/sales/orders?search=${so.orderNumber || so.order_number || ''}`}
                            className="flex items-center justify-between gap-4 w-full"
                          >
                            <span>Buka Berkas SPK</span>
                            <ExternalLink className="h-3.5 w-3.5 text-stone-500" strokeWidth={1.75} />
                          </Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-border bg-stone-50/50">
        <span className="text-xs text-muted-foreground tabular-nums">
          Total <span className="font-medium text-foreground">{totalItems}</span> SPK &bull; Halaman{' '}
          <span className="font-medium text-foreground">{currentPage}</span> dari {Math.max(1, lastPage)}
        </span>

        <div className="flex flex-wrap items-center gap-3">
          <PaginationJump currentPage={currentPage} totalPages={Math.max(1, lastPage)} onJump={onPageChange} />
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationFirst disabled={currentPage <= 1} onClick={() => onPageChange(1)} />
              </PaginationItem>
              <PaginationItem>
                <PaginationPrevious disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)} />
              </PaginationItem>

              {pageNumbers.map((page, idx) => {
                const prev = pageNumbers[idx - 1];
                return (
                  <React.Fragment key={page}>
                    {prev && page - prev > 1 && (
                      <PaginationItem>
                        <PaginationEllipsis />
                      </PaginationItem>
                    )}
                    <PaginationItem>
                      <PaginationLink isActive={page === currentPage} onClick={() => onPageChange(page)}>
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  </React.Fragment>
                );
              })}

              <PaginationItem>
                <PaginationNext disabled={currentPage >= lastPage} onClick={() => onPageChange(currentPage + 1)} />
              </PaginationItem>
              <PaginationItem>
                <PaginationLast disabled={currentPage >= lastPage} onClick={() => onPageChange(lastPage)} />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </div>
    </div>
  );
};
