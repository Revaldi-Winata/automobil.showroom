import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { AlertTriangle, FolderOpen, Loader2, RotateCcw, Search } from 'lucide-react';
import { formatDate, formatVehicleLabel } from '../../utils/formatters';
import { AfterSalesPaginationFooter } from './AfterSalesPaginationFooter';
import { PAGE_SIZE, WarrantyDTO, getWarrantyStatusBadge } from './afterSalesConstants';

interface WarrantiesTabProps {
  warranties: WarrantyDTO[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

export const WarrantiesTab: React.FC<WarrantiesTabProps> = ({ warranties, isLoading, isError, refetch }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const isFiltered = searchQuery.trim() !== '';

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return warranties;
    return warranties.filter((item) =>
      (item.warrantyCode || '').toLowerCase().includes(q) ||
      (item.vehicle?.vin || '').toLowerCase().includes(q) ||
      formatVehicleLabel(item.vehicle).toLowerCase().includes(q)
    );
  }, [warranties, searchQuery]);

  useEffect(() => { setCurrentPage(1); }, [searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  return (
    <Card className="border-border/80 shadow-xs">
      <div className="p-4 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari kode garansi, unit, atau VIN..." className="pl-9 h-9 text-xs" />
        </div>
        {isFiltered && (
          <Button variant="ghost" size="sm" onClick={() => setSearchQuery('')} className="h-9 text-xs">
            <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} /> Reset Filter
          </Button>
        )}
      </div>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" />
              <span>Memuat sertifikat garansi...</span>
            </div>
            <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
            <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          </div>
        ) : isError ? (
          <div className="p-10 flex flex-col items-center justify-center text-center gap-3">
            <AlertTriangle className="h-8 w-8 text-rose-600" strokeWidth={1.75} />
            <p className="text-xs text-rose-600">Gagal memuat data sertifikat garansi.</p>
            <Button variant="outline" size="sm" onClick={refetch}>Coba Lagi</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 flex flex-col items-center justify-center text-center gap-3">
            <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
              <FolderOpen className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">Belum ada sertifikat garansi</p>
              <p className="text-xs text-muted-foreground">
                {isFiltered ? 'Tidak ada sertifikat yang cocok dengan pencarian.' : 'Sertifikat garansi otomatis terbit setelah BASTK selesai.'}
              </p>
            </div>
            {isFiltered && (
              <Button variant="outline" size="sm" onClick={() => setSearchQuery('')}>
                <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} /> Reset Filter
              </Button>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Kode Garansi</TableHead>
                <TableHead className="text-xs">Unit & VIN</TableHead>
                <TableHead className="text-xs">Cakupan</TableHead>
                <TableHead className="text-xs">Periode Berlaku</TableHead>
                <TableHead className="text-xs">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((item) => {
                const badge = getWarrantyStatusBadge(item.status);
                return (
                  <TableRow key={item.id} className="h-12">
                    <TableCell className="text-xs font-mono font-medium">{item.warrantyCode}</TableCell>
                    <TableCell className="text-xs">
                      <div className="font-medium text-foreground">{formatVehicleLabel(item.vehicle)}</div>
                      <div className="font-mono text-muted-foreground">{item.vehicle?.vin || '-'}</div>
                    </TableCell>
                    <TableCell className="text-xs font-mono tabular-nums">{item.durationMonths} Bulan / {item.maxMileage.toLocaleString('id-ID')} KM</TableCell>
                    <TableCell className="text-xs font-mono tabular-nums">{formatDate(item.startDate)} - {formatDate(item.endDate)}</TableCell>
                    <TableCell><Badge variant={badge.variant}>{badge.label}</Badge></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>

      {!isLoading && !isError && filtered.length > 0 && (
        <AfterSalesPaginationFooter currentPage={safePage} totalPages={totalPages} totalItems={filtered.length} itemLabel="sertifikat" onPageChange={setCurrentPage} />
      )}
    </Card>
  );
};
