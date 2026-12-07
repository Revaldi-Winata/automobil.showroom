import React from 'react';
import { SparePartStockHistoryItem } from '@/types/workshop';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
} from '@/components/ui/pagination';
import { ArrowDownRight, ArrowUpRight, RotateCcw, Boxes, Loader2 } from 'lucide-react';

interface StockMovementsTableProps {
  histories: SparePartStockHistoryItem[];
  isLoading: boolean;
  currentPage: number;
  lastPage: number;
  total: number;
  onPageChange: (page: number) => void;
}

export const StockMovementsTable: React.FC<StockMovementsTableProps> = ({
  histories,
  isLoading,
  currentPage,
  lastPage,
  total,
  onPageChange,
}) => {
  const getMutationBadge = (type: string) => {
    switch (type) {
      case 'RESTOCK':
        return (
          <Badge variant="success" className="inline-flex items-center gap-1">
            <ArrowDownRight className="w-3 h-3" strokeWidth={1.75} />
            Barang Masuk
          </Badge>
        );
      case 'CONSUMPTION_WORK_ORDER':
        return (
          <Badge variant="warning" className="inline-flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3" strokeWidth={1.75} />
            Dipakai SPK
          </Badge>
        );
      case 'OTC_SALE':
        return (
          <Badge variant="info" className="inline-flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3" strokeWidth={1.75} />
            Nota Penjualan
          </Badge>
        );
      case 'CORRECTION_MANUAL':
      default:
        return (
          <Badge variant="secondary" className="inline-flex items-center gap-1">
            <RotateCcw className="w-3 h-3" strokeWidth={1.75} />
            Koreksi Stok
          </Badge>
        );
    }
  };

  const renderPages = () => {
    const items = [];
    const max = Math.max(1, lastPage);
    for (let i = 1; i <= max; i++) {
      if (max > 6 && Math.abs(i - currentPage) > 1 && i !== 1 && i !== max) {
        if (i === 2 || i === max - 1) {
          items.push(
            <PaginationItem key={`ellipsis-${i}`}>
              <PaginationEllipsis />
            </PaginationItem>
          );
        }
        continue;
      }
      items.push(
        <PaginationItem key={i}>
          <PaginationLink
            isActive={i === currentPage}
            onClick={() => onPageChange(i)}
          >
            {i}
          </PaginationLink>
        </PaginationItem>
      );
    }
    return items;
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
          <span>Memuat riwayat mutasi stok...</span>
        </div>
        <div className="space-y-2.5">
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
        </div>
      </div>
    );
  }

  if (histories.length === 0) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-center px-4 space-y-3">
        <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
          <Boxes className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-semibold text-foreground">Tidak Ada Mutasi</h4>
          <p className="text-xs text-muted-foreground max-w-sm">
            Belum ada catatan transaksi pergerakan stok yang sesuai dengan filter.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <Table>
        <TableHeader>
          <TableRow className="h-12">
            <TableHead className="w-40">Waktu</TableHead>
            <TableHead>Suku Cadang</TableHead>
            <TableHead className="w-36">Jenis Mutasi</TableHead>
            <TableHead className="text-center w-28">Perubahan</TableHead>
            <TableHead className="text-center w-28">Saldo Akhir</TableHead>
            <TableHead>Catatan Referensi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {histories.map((hist) => {
            const delta = Number(hist.quantity_delta ?? hist.quantityDelta ?? 0);
            const balance = Number(hist.balance_after ?? hist.balanceAfter ?? 0);
            const partNum = (hist as any).partNumber || (hist as any).part_number || hist.sparePart?.part_number || hist.spare_part?.part_number || '-';
            const partName = (hist as any).partName || hist.sparePart?.name || hist.spare_part?.name || 'Suku Cadang';
            const note = hist.reference_note || hist.referenceNote || '-';
            const dateStr = hist.created_at || hist.createdAt;

            return (
              <TableRow key={hist.id} className="h-12">
                <TableCell className="font-mono tabular-nums text-[11px] text-muted-foreground whitespace-nowrap">
                  {dateStr ? new Date(dateStr).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : '-'}
                </TableCell>
                <TableCell>
                  <div className="text-xs font-semibold text-foreground">{partName}</div>
                  <span className="font-mono text-[10px] text-muted-foreground">{partNum}</span>
                </TableCell>
                <TableCell>{getMutationBadge(hist.type)}</TableCell>
                <TableCell className="text-center font-mono tabular-nums text-xs font-bold">
                  <span className={delta > 0 ? 'text-emerald-600' : 'text-rose-600'}>
                    {delta > 0 ? `+${delta}` : delta}
                  </span>
                </TableCell>
                <TableCell className="text-center font-mono tabular-nums text-xs font-bold text-foreground">
                  {balance}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground max-w-xs truncate" title={note}>
                  {note}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3 border-t border-border bg-card text-xs text-muted-foreground">
        <span className="tabular-nums">
          Menampilkan {histories.length} dari <span className="font-semibold text-foreground">{total}</span> mutasi (Halaman {currentPage}/{Math.max(1, lastPage)})
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <PaginationJump
            currentPage={currentPage}
            totalPages={Math.max(1, lastPage)}
            onJump={onPageChange}
          />
          <Pagination className="justify-center sm:justify-end w-auto mx-0">
            <PaginationContent>
              <PaginationItem>
                <PaginationFirst onClick={() => onPageChange(1)} disabled={currentPage <= 1} />
              </PaginationItem>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => onPageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                />
              </PaginationItem>
              {renderPages()}
              <PaginationItem>
                <PaginationNext
                  onClick={() => onPageChange(currentPage + 1)}
                  disabled={currentPage >= lastPage}
                />
              </PaginationItem>
              <PaginationItem>
                <PaginationLast onClick={() => onPageChange(lastPage)} disabled={currentPage >= lastPage} />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </div>
    </div>
  );
};
