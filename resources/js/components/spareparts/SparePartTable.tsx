import React from 'react';
import { SparePartItem } from '@/types/workshop';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationFirst, PaginationItem, PaginationJump, PaginationLast, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Boxes, MoreHorizontal, Edit2, SlidersHorizontal, Trash2, Loader2 } from 'lucide-react';

interface SparePartTableProps {
  parts: SparePartItem[];
  isLoading: boolean;
  currentPage: number;
  lastPage: number;
  total: number;
  onPageChange: (page: number) => void;
  onEdit: (part: SparePartItem) => void;
  onAdjust: (part: SparePartItem) => void;
  onDelete: (part: SparePartItem) => void;
}

export const SparePartTable: React.FC<SparePartTableProps> = ({
  parts,
  isLoading,
  currentPage,
  lastPage,
  total,
  onPageChange,
  onEdit,
  onAdjust,
  onDelete,
}) => {
  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

  const renderStockBadge = (status?: string, qty?: number, min?: number) => {
    const s = status || (qty === 0 ? 'OUT_OF_STOCK' : (qty ?? 0) <= (min ?? 0) ? 'LOW_STOCK' : 'IN_STOCK');
    if (s === 'OUT_OF_STOCK') return <Badge variant="destructive">Habis</Badge>;
    if (s === 'LOW_STOCK') return <Badge variant="warning">Menipis</Badge>;
    return <Badge variant="success">Aman</Badge>;
  };

  const renderPages = () => {
    const items = [];
    const max = Math.max(1, lastPage);
    for (let i = 1; i <= max; i++) {
      if (max > 6 && Math.abs(i - currentPage) > 1 && i !== 1 && i !== max) {
        if (i === 2 || i === max - 1) items.push(<PaginationItem key={`el-${i}`}><PaginationEllipsis /></PaginationItem>);
        continue;
      }
      items.push(
        <PaginationItem key={i}>
          <PaginationLink isActive={i === currentPage} onClick={() => onPageChange(i)}>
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
          <span>Memuat katalog suku cadang...</span>
        </div>
        <div className="space-y-2.5">
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
        </div>
      </div>
    );
  }
  if (parts.length === 0) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-center px-4 space-y-3">
        <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
          <Boxes className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-semibold text-foreground">Tidak Ada Suku Cadang</h4>
          <p className="text-xs text-muted-foreground max-w-sm">Tidak ada data suku cadang yang cocok dengan kriteria filter.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <Table>
        <TableHeader>
          <TableRow className="h-12">
            <TableHead className="w-36">Nomor Part</TableHead>
            <TableHead>Nama Suku Cadang</TableHead>
            <TableHead className="w-36">Kategori</TableHead>
            <TableHead className="text-center w-24">Stok</TableHead>
            <TableHead className="text-center w-24">Batas Min</TableHead>
            <TableHead className="text-right w-36">Harga Satuan</TableHead>
            <TableHead className="text-center w-28">Status</TableHead>
            <TableHead className="text-right w-16">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {parts.map((p) => {
            const pNumber = p.partNumber || p.part_number || '-';
            const sQty = p.stockQuantity ?? p.stock_quantity ?? 0;
            const mThresh = p.minStockThreshold ?? p.min_stock_threshold ?? 5;
            const uPrice = p.unitPrice ?? p.unit_price ?? 0;
            const uom = p.unitOfMeasure || p.unit_of_measure || 'PCS';

            return (
              <TableRow key={p.id} className="h-12">
                <TableCell className="font-mono text-xs tabular-nums whitespace-nowrap font-semibold text-foreground">{pNumber}</TableCell>
                <TableCell className="font-medium text-foreground text-xs">{p.name}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{p.category?.name || 'Tanpa Kategori'}</TableCell>
                <TableCell className="text-center font-mono tabular-nums text-xs font-semibold">
                  {sQty} <span className="text-[10px] text-muted-foreground font-normal">{uom}</span>
                </TableCell>
                <TableCell className="text-center font-mono tabular-nums text-xs text-muted-foreground">{mThresh} {uom}</TableCell>
                <TableCell className="text-right font-mono tabular-nums text-xs font-semibold text-foreground">{formatRupiah(Number(uPrice))}</TableCell>
                <TableCell className="text-center">{renderStockBadge(p.stockStatus, sQty, mThresh)}</TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label="Menu aksi">
                        <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onAdjust(p)} className="flex items-center justify-between gap-4">
                        <span>Sesuaikan Stok (Opname)</span>
                        <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onEdit(p)} className="flex items-center justify-between gap-4">
                        <span>Edit Informasi SKU</span>
                        <Edit2 className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => onDelete(p)} className="flex items-center justify-between gap-4 text-destructive focus:text-destructive">
                        <span>Hapus Suku Cadang</span>
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3 border-t border-border bg-card text-xs text-muted-foreground">
        <span className="tabular-nums">
          Menampilkan {parts.length} dari <span className="font-semibold text-foreground">{total}</span> suku cadang (Halaman {currentPage}/{Math.max(1, lastPage)})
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
                <PaginationPrevious onClick={() => onPageChange(currentPage - 1)} disabled={currentPage <= 1} />
              </PaginationItem>
              {renderPages()}
              <PaginationItem>
                <PaginationNext onClick={() => onPageChange(currentPage + 1)} disabled={currentPage >= lastPage} />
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
