import React from 'react';
import {
  AlertTriangle,
  ArrowRightCircle,
  Building2,
  Eye,
  Loader2,
  MoreHorizontal,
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

interface FinancingTableProps {
  items: any[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  hasActiveFilter: boolean;
  onResetFilter: () => void;
  canUpdateStatus: boolean;
  currentPage: number;
  lastPage: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onViewDetail: (application: any) => void;
  onUpdateStatus: (application: any) => void;
}

const formatRupiah = (val?: number | string | null) =>
  `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

const getVehicleFullName = (v?: any) => {
  if (!v) return '-';
  const brand = v.variant?.model?.brand?.name || '';
  const model = v.variant?.model?.name || '';
  const variant = v.variant?.name || '';
  return `${brand} ${model} ${variant}`.trim() || '-';
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'SUBMITTED':
      return <Badge variant="secondary">Diajukan</Badge>;
    case 'SURVEY_IN_PROGRESS':
    case 'UNDER_REVIEW':
      return <Badge variant="warning">Survei</Badge>;
    case 'APPROVED':
      return <Badge variant="info">Disetujui</Badge>;
    case 'DISBURSED':
      return <Badge variant="success">Dana Cair</Badge>;
    case 'REJECTED':
      return <Badge variant="destructive">Ditolak</Badge>;
    case 'CANCELLED':
      return <Badge variant="outline">Dibatalkan</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

export const FinancingTable: React.FC<FinancingTableProps> = ({
  items,
  isLoading,
  isError,
  onRetry,
  hasActiveFilter,
  onResetFilter,
  canUpdateStatus,
  currentPage,
  lastPage,
  totalItems,
  onPageChange,
  onViewDetail,
  onUpdateStatus,
}) => {
  if (isLoading) {
    return (
      <Card className="rounded-xl bg-card border border-border p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground pb-1">
          <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
          <span>Memuat data aplikasi leasing...</span>
        </div>
        {[1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
        ))}
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-xl bg-card border border-border py-12 px-6 flex flex-col items-center justify-center text-center gap-3">
        <div className="h-12 w-12 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
          <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">Gagal memuat data aplikasi leasing.</p>
          <p className="text-xs text-rose-600">Terjadi gangguan saat mengambil data dari server.</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Coba Lagi
        </Button>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="rounded-xl bg-card border border-border py-12 px-6 flex flex-col items-center justify-center text-center gap-3">
        <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
          <Building2 className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">Belum ada aplikasi leasing</p>
          <p className="text-xs text-muted-foreground max-w-md">
            {hasActiveFilter
              ? 'Tidak ada aplikasi leasing yang cocok dengan pencarian atau filter status saat ini.'
              : "Belum ada pengajuan kredit kendaraan yang tercatat. Klik 'Ajukan Leasing' untuk memulai."}
          </p>
        </div>
        {hasActiveFilter && (
          <Button type="button" variant="outline" size="sm" onClick={onResetFilter}>
            Reset Filter
          </Button>
        )}
      </Card>
    );
  }

  const safeLastPage = Math.max(1, lastPage);
  const pageNumbers: number[] = [];
  for (let p = 1; p <= safeLastPage; p++) {
    if (p === 1 || p === safeLastPage || Math.abs(p - currentPage) <= 1) {
      pageNumbers.push(p);
    }
  }

  return (
    <Card className="rounded-xl bg-card border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-stone-50 border-b border-border">
            <TableRow className="h-12">
              <TableHead>No. SPK</TableHead>
              <TableHead>Pelanggan &amp; Unit</TableHead>
              <TableHead>Mitra Leasing</TableHead>
              <TableHead>Pokok Dibiayai</TableHead>
              <TableHead>Tenor</TableHead>
              <TableHead>Cicilan / Bulan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Catatan / No. PO</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((f: any) => {
              const so = f.salesOrder;
              const isTerminal = f.status === 'DISBURSED' || f.status === 'REJECTED' || f.status === 'CANCELLED';

              return (
                <TableRow key={f.id} className="h-12 hover:bg-stone-50/70 transition-colors border-b border-stone-100">
                  <TableCell className="font-mono text-xs font-medium text-foreground tabular-nums whitespace-nowrap select-text">
                    {so?.orderNumber || `#SO-${f.salesOrderId}`}
                  </TableCell>
                  <TableCell className="text-sm">
                    <div className="font-medium text-foreground select-text">
                      {so?.customer?.fullName || '-'}
                    </div>
                    <div className="text-xs text-muted-foreground truncate max-w-[220px]">
                      {getVehicleFullName(so?.vehicle)}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm font-medium text-foreground whitespace-nowrap">
                    {f.leasingProviderName}
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold text-foreground tabular-nums whitespace-nowrap select-text">
                    {formatRupiah(f.financedAmount)}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap select-text">
                    {f.tenorMonths} Bulan
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold text-emerald-700 tabular-nums whitespace-nowrap select-text">
                    {formatRupiah(f.estimatedMonthlyCost)}
                  </TableCell>
                  <TableCell>{getStatusBadge(f.status)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[220px] truncate select-text">
                    {f.approvalNotes || '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button type="button" variant="ghost" size="icon" aria-label="Menu aksi">
                            <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 rounded-lg">
                          <DropdownMenuItem
                            onClick={() => onViewDetail(f)}
                            className="flex items-center justify-between gap-4 cursor-pointer"
                          >
                            <span>Detail Aplikasi</span>
                            <Eye className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>
                          {canUpdateStatus && (
                            <DropdownMenuItem
                              disabled={isTerminal}
                              onClick={() => onUpdateStatus(f)}
                              className="flex items-center justify-between gap-4 cursor-pointer"
                            >
                              <span>Perbarui Status</span>
                              <ArrowRightCircle className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                            </DropdownMenuItem>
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
      </div>

      <CardFooter className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-border bg-stone-50/50">
        <span className="text-xs text-muted-foreground tabular-nums">
          Total <span className="font-medium text-foreground">{totalItems}</span> aplikasi &bull; Halaman{' '}
          <span className="font-medium text-foreground">{currentPage}</span> dari {safeLastPage}
        </span>

        <div className="flex flex-wrap items-center gap-3">
          <PaginationJump currentPage={currentPage} totalPages={safeLastPage} onJump={onPageChange} />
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
                <PaginationNext disabled={currentPage >= safeLastPage} onClick={() => onPageChange(currentPage + 1)} />
              </PaginationItem>
              <PaginationItem>
                <PaginationLast disabled={currentPage >= safeLastPage} onClick={() => onPageChange(safeLastPage)} />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </CardFooter>
    </Card>
  );
};
