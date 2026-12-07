import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Eye,
  Loader2,
  MoreHorizontal,
  RefreshCw,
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

interface TradeInTableProps {
  items: any[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  hasActiveFilter: boolean;
  onResetFilter: () => void;
  canWrite: boolean;
  canApprove: boolean;
  currentPage: number;
  lastPage: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onViewDetail: (tradeIn: any) => void;
  onInspect: (tradeIn: any) => void;
  onApprove: (tradeIn: any) => void;
}

const formatRupiah = (val?: number | string | null) =>
  `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'ACCEPTED':
      return <Badge variant="success">Disetujui</Badge>;
    case 'APPRAISED':
      return <Badge variant="info">Sudah Ditaksir</Badge>;
    case 'PENDING_INSPECTION':
      return <Badge variant="warning">Menunggu Inspeksi</Badge>;
    case 'REJECTED':
      return <Badge variant="destructive">Ditolak</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

export const TradeInTable: React.FC<TradeInTableProps> = ({
  items,
  isLoading,
  isError,
  onRetry,
  hasActiveFilter,
  onResetFilter,
  canWrite,
  canApprove,
  currentPage,
  lastPage,
  totalItems,
  onPageChange,
  onViewDetail,
  onInspect,
  onApprove,
}) => {
  if (isLoading) {
    return (
      <div className="rounded-xl bg-card border border-border p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground pb-1">
          <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
          <span>Memuat data taksiran tukar tambah...</span>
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
          <p className="text-sm font-semibold text-foreground">Gagal memuat data tukar tambah</p>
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
          <RefreshCw className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">Belum ada data tukar tambah</p>
          <p className="text-xs text-muted-foreground">
            {hasActiveFilter
              ? 'Tidak ada data taksiran tukar tambah yang sesuai dengan filter atau pencarian saat ini.'
              : 'Belum ada permohonan atau appraisal tukar tambah yang tercatat.'}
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
            <TableHead className="text-stone-600 font-medium text-xs">Unit Mobil Lama</TableHead>
            <TableHead className="text-stone-600 font-medium text-xs">Tahun &amp; Odometer</TableHead>
            <TableHead className="text-stone-600 font-medium text-xs">No. Polisi</TableHead>
            <TableHead className="text-stone-600 font-medium text-xs text-right">Nilai Taksiran</TableHead>
            <TableHead className="text-stone-600 font-medium text-xs text-center">Status</TableHead>
            <TableHead className="text-stone-600 font-medium text-xs">Tiket Modul 01</TableHead>
            <TableHead className="text-stone-600 font-medium text-xs text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((tr: any) => {
            const so = tr.salesOrder || tr.sales_order;
            const inbound = tr.inboundProcurement || tr.inbound_procurement;
            const brand = tr.vehicleBrand || tr.vehicle_brand || '';
            const model = tr.vehicleModel || tr.vehicle_model || '';
            const condition = tr.overallCondition || tr.overall_condition || '-';
            const year = tr.manufactureYear || tr.manufacture_year || '-';
            const odometer = Number(tr.odometerReading ?? tr.odometer_reading ?? 0);
            const plate = tr.licensePlate || tr.license_plate || '-';
            const value = tr.appraisedValue ?? tr.appraised_value ?? 0;

            return (
              <TableRow key={tr.id} className="h-12 hover:bg-stone-50/70 transition-colors border-b border-stone-100">
                <TableCell className="font-mono text-xs tabular-nums font-semibold text-foreground select-text">
                  {so?.orderNumber || so?.order_number || '-'}
                </TableCell>
                <TableCell className="text-xs font-medium text-foreground select-text">
                  {so?.customer?.fullName || so?.customer?.full_name || '-'}
                </TableCell>
                <TableCell className="text-xs">
                  <div className="font-medium text-foreground select-text">
                    {brand} {model}
                  </div>
                  <div className="text-[11px] text-muted-foreground">Kondisi: {condition}</div>
                </TableCell>
                <TableCell className="font-mono text-xs tabular-nums text-muted-foreground select-text">
                  {year} &bull; {odometer.toLocaleString('id-ID')} KM
                </TableCell>
                <TableCell className="font-mono text-xs font-semibold text-foreground select-text">
                  {plate}
                </TableCell>
                <TableCell className="text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap text-emerald-700 select-text">
                  {formatRupiah(value)}
                </TableCell>
                <TableCell className="text-center">{getStatusBadge(tr.status)}</TableCell>
                <TableCell className="text-xs">
                  {inbound?.ticket_number || inbound?.ticketNumber ? (
                    <Link
                      to="/dashboard/inventory/procurement"
                      className="inline-flex items-center gap-1 font-mono text-xs font-medium text-flush-orange-700 hover:underline select-text"
                    >
                      <span>{inbound.ticket_number || inbound.ticketNumber}</span>
                      <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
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
                        <DropdownMenuItem
                          onClick={() => onViewDetail(tr)}
                          className="flex items-center justify-between gap-4 text-xs px-2.5 py-1.5 rounded-md cursor-pointer"
                        >
                          <span>Lihat Detail Appraisal</span>
                          <Eye className="h-3.5 w-3.5 text-stone-500" strokeWidth={1.75} />
                        </DropdownMenuItem>

                        {tr.status === 'PENDING_INSPECTION' && canWrite && (
                          <>
                            <DropdownMenuSeparator className="my-1" />
                            <DropdownMenuItem
                              onClick={() => onInspect(tr)}
                              className="flex items-center justify-between gap-4 text-xs px-2.5 py-1.5 rounded-md cursor-pointer font-medium text-flush-orange-700"
                            >
                              <span>Isi Hasil Cek Lapangan</span>
                              <ClipboardCheck className="h-3.5 w-3.5 text-flush-orange-600" strokeWidth={1.75} />
                            </DropdownMenuItem>
                          </>
                        )}

                        {tr.status === 'APPRAISED' && canApprove && (
                          <>
                            <DropdownMenuSeparator className="my-1" />
                            <DropdownMenuItem
                              onClick={() => onApprove(tr)}
                              className="flex items-center justify-between gap-4 text-xs px-2.5 py-1.5 rounded-md cursor-pointer font-semibold text-emerald-700"
                            >
                              <span>Persetujuan Nilai Taksiran</span>
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
                            </DropdownMenuItem>
                          </>
                        )}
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
          Total <span className="font-medium text-foreground">{totalItems}</span> Appraisal &bull; Halaman{' '}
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
