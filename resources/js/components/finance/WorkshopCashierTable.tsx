import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  FileText,
  Loader2,
  MoreHorizontal,
  Printer,
  RotateCcw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardFooter } from '../ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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

interface WorkshopCashierTableProps {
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
  onVerifyPayment: (payment: any) => void;
}

const formatRupiah = (val?: number | string | null) =>
  `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

const getStatusBadge = (status?: string) => {
  switch (status) {
    case 'VERIFIED':
      return <Badge variant="success">Lunas</Badge>;
    case 'REJECTED':
      return <Badge variant="destructive">Ditolak</Badge>;
    case 'REFUNDED':
      return <Badge variant="secondary">Refund</Badge>;
    default:
      return (
        <Badge variant="warning" className="gap-1">
          <Clock className="h-3 w-3" strokeWidth={1.75} />
          Perlu Verifikasi
        </Badge>
      );
  }
};

export const WorkshopCashierTable: React.FC<WorkshopCashierTableProps> = ({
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
  onVerifyPayment,
}) => {
  if (isLoading) {
    return (
      <div className="rounded-xl bg-card border border-border p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground pb-1">
          <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
          <span>Memuat antrean tagihan servis bengkel...</span>
        </div>
        {[1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl bg-card border border-border p-8 text-center space-y-3">
        <div className="h-12 w-12 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <p className="text-xs text-rose-600">Gagal memuat antrean tagihan servis bengkel.</p>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
          Coba Lagi
        </Button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl bg-card border border-border p-10 text-center space-y-3">
        <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center mx-auto">
          <Wrench className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">Belum ada tagihan servis menunggu</p>
          <p className="text-xs text-muted-foreground">
            {hasActiveFilter
              ? 'Tidak ada tagihan servis yang sesuai dengan kata kunci pencarian Anda.'
              : 'Seluruh tagihan servis SPK bengkel sudah terverifikasi lunas.'}
          </p>
        </div>
        {hasActiveFilter && (
          <Button type="button" variant="outline" size="sm" onClick={onResetFilter}>
            <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Reset Filter
          </Button>
        )}
      </div>
    );
  }

  const pageNumbers: number[] = [];
  for (let i = 1; i <= lastPage; i += 1) {
    if (i === 1 || i === lastPage || (i >= currentPage - 1 && i <= currentPage + 1)) {
      pageNumbers.push(i);
    }
  }

  return (
    <Card className="rounded-xl bg-card border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="h-12">
              <TableHead>No. Pembayaran / Faktur</TableHead>
              <TableHead>SPK &amp; Kendaraan</TableHead>
              <TableHead>Rincian Biaya</TableHead>
              <TableHead className="text-right">Nominal</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((p: any) => {
              const wo = p.work_order || p.workOrder;
              const payNum = p.payment_number || p.paymentNumber;
              const partsCount = (wo?.parts_used || wo?.partsUsed || []).length;

              return (
                <TableRow key={p.id} className="h-12">
                  <TableCell>
                    <div className="font-mono text-xs tabular-nums font-medium text-foreground select-text">
                      {payNum}
                    </div>
                    <div className="text-xs font-mono text-muted-foreground select-text">
                      {wo?.invoice_number || '-'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground select-text">
                      {wo?.order_number || '-'} &bull;{' '}
                      <span className="font-mono text-xs">{wo?.display_license_plate || '-'}</span>
                    </div>
                    <div className="text-xs text-muted-foreground truncate max-w-[220px]">
                      {wo?.customer?.fullName || wo?.customer?.full_name || 'Pelanggan Umum'}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    <div>
                      Jasa: <span className="font-mono tabular-nums text-foreground">{formatRupiah(wo?.labor_cost)}</span>
                    </div>
                    <div>
                      Sparepart ({partsCount} item):{' '}
                      <span className="font-mono tabular-nums text-foreground">{formatRupiah(wo?.parts_cost)}</span>
                    </div>
                    {Number(wo?.warranty_discount_amount) > 0 && (
                      <div className="text-emerald-600">
                        Garansi: -{formatRupiah(wo?.warranty_discount_amount)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums whitespace-nowrap text-foreground">
                    {formatRupiah(p.amount)}
                  </TableCell>
                  <TableCell>{getStatusBadge(p.status)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label="Menu aksi">
                          <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52">
                        {p.status === 'PENDING_VERIFICATION' && canWrite && (
                          <DropdownMenuItem
                            onClick={() => onVerifyPayment(p)}
                            className="flex items-center justify-between gap-4 cursor-pointer"
                          >
                            <span>Terima &amp; Verifikasi</span>
                            <ShieldCheck className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        )}
                        {wo?.id && (
                          <DropdownMenuItem asChild className="cursor-pointer">
                            <Link
                              to={`/dashboard/workshop/invoices/${wo.id}`}
                              target="_blank"
                              className="flex items-center justify-between gap-4"
                            >
                              <span>Buka Faktur Invoice</span>
                              <FileText className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                            </Link>
                          </DropdownMenuItem>
                        )}
                        {p.status === 'VERIFIED' && (
                          <DropdownMenuItem asChild className="cursor-pointer">
                            <Link
                              to={`/dashboard/finance/payments/${p.id}/receipt`}
                              target="_blank"
                              className="flex items-center justify-between gap-4"
                            >
                              <span>Cetak Kuitansi Sah</span>
                              <Printer className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                            </Link>
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border">
        <div className="text-xs text-muted-foreground tabular-nums">
          Menampilkan <span className="font-medium text-foreground">{items.length}</span> dari{' '}
          <span className="font-medium text-foreground">{totalItems}</span> tagihan
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PaginationJump currentPage={currentPage} totalPages={lastPage} onJump={onPageChange} />
          <Pagination className="w-auto mx-0 justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationFirst onClick={() => onPageChange(1)} disabled={currentPage <= 1} />
              </PaginationItem>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                  disabled={currentPage <= 1}
                />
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
                <PaginationNext
                  onClick={() => onPageChange(Math.min(lastPage, currentPage + 1))}
                  disabled={currentPage >= lastPage}
                />
              </PaginationItem>
              <PaginationItem>
                <PaginationLast onClick={() => onPageChange(lastPage)} disabled={currentPage >= lastPage} />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </CardFooter>
    </Card>
  );
};
