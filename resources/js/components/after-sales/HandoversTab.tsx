import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { AlertTriangle, Calendar, FileCheck, FileText, Filter, FolderOpen, Loader2, MoreHorizontal, Printer, RotateCcw, Search } from 'lucide-react';
import { formatDate, formatVehicleLabel } from '../../utils/formatters';
import { AfterSalesPaginationFooter } from './AfterSalesPaginationFooter';
import { PAGE_SIZE, VehicleHandoverDTO, getHandoverStatusBadge } from './afterSalesConstants';

interface HandoversTabProps {
  handovers: VehicleHandoverDTO[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  canMutate: boolean;
  onOpenChecklist: (handover: VehicleHandoverDTO) => void;
  onOpenReschedule: (handover: VehicleHandoverDTO) => void;
  onOpenDocument: (handover: VehicleHandoverDTO, autoPrint: boolean) => void;
}

export const HandoversTab: React.FC<HandoversTabProps> = ({
  handovers, isLoading, isError, refetch, statusFilter, onStatusFilterChange,
  canMutate, onOpenChecklist, onOpenReschedule, onOpenDocument,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const isFiltered = searchQuery.trim() !== '' || statusFilter !== 'ALL';

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return handovers;
    return handovers.filter((item) =>
      (item.salesOrder?.orderNumber || '').toLowerCase().includes(q) ||
      (item.salesOrder?.customer?.fullName || '').toLowerCase().includes(q) ||
      (item.vehicle?.vin || '').toLowerCase().includes(q)
    );
  }, [handovers, searchQuery]);

  useEffect(() => { setCurrentPage(1); }, [searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const handleReset = () => { setSearchQuery(''); onStatusFilterChange('ALL'); setCurrentPage(1); };

  return (
    <Card className="border-border/80 shadow-xs">
      <div className="p-4 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari No. SPK, pelanggan, atau VIN..." className="pl-9 h-9 text-xs" />
        </div>
        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={onStatusFilterChange}>
            <SelectTrigger className="w-[180px] h-9 text-xs">
              <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" strokeWidth={1.75} />
              <SelectValue placeholder="Filter Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="SCHEDULED">Dijadwalkan</SelectItem>
              <SelectItem value="RESCHEDULED">Dijadwalkan Ulang</SelectItem>
              <SelectItem value="COMPLETED">Selesai</SelectItem>
            </SelectContent>
          </Select>
          {isFiltered && (
            <Button variant="ghost" size="sm" onClick={handleReset} className="h-9 text-xs">
              <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} /> Reset Filter
            </Button>
          )}
        </div>
      </div>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" />
              <span>Memuat daftar jadwal serah terima...</span>
            </div>
            <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
            <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          </div>
        ) : isError ? (
          <div className="p-10 flex flex-col items-center justify-center text-center gap-3">
            <AlertTriangle className="h-8 w-8 text-rose-600" strokeWidth={1.75} />
            <p className="text-xs text-rose-600">Gagal memuat data serah terima kendaraan.</p>
            <Button variant="outline" size="sm" onClick={refetch}>Coba Lagi</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 flex flex-col items-center justify-center text-center gap-3">
            <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
              <FolderOpen className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">Belum ada jadwal BASTK</p>
              <p className="text-xs text-muted-foreground">
                {isFiltered ? 'Tidak ada data yang cocok dengan filter pencarian.' : 'Jadwalkan BASTK untuk Surat Pesanan yang telah lunas.'}
              </p>
            </div>
            {isFiltered && (
              <Button variant="outline" size="sm" onClick={handleReset}>
                <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} /> Reset Filter
              </Button>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">No. SPK</TableHead>
                <TableHead className="text-xs">Pelanggan</TableHead>
                <TableHead className="text-xs">Unit & VIN</TableHead>
                <TableHead className="text-xs">Jadwal BASTK</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((item) => {
                const badge = getHandoverStatusBadge(item.status);
                return (
                  <TableRow key={item.id} className="h-12">
                    <TableCell className="text-xs font-mono font-medium">{item.salesOrder?.orderNumber || `#${item.salesOrderId}`}</TableCell>
                    <TableCell className="text-xs">
                      <div className="font-medium text-foreground">{item.salesOrder?.customer?.fullName || '-'}</div>
                      <div className="text-muted-foreground">{item.salesOrder?.customer?.phone || '-'}</div>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-medium text-foreground">{formatVehicleLabel(item.vehicle)}</div>
                      <div className="font-mono text-muted-foreground">{item.vehicle?.vin || '-'}</div>
                    </TableCell>
                    <TableCell className="text-xs font-mono tabular-nums">{formatDate(item.actualHandoverDate || item.scheduledDate)}</TableCell>
                    <TableCell><Badge variant={badge.variant}>{badge.label}</Badge></TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Aksi BASTK">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {item.status !== 'COMPLETED' && canMutate && (
                            <>
                              <DropdownMenuItem onClick={() => onOpenChecklist(item)}>
                                <FileCheck className="h-4 w-4 mr-2" /> Isi Checklist BASTK
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => onOpenReschedule(item)}>
                                <Calendar className="h-4 w-4 mr-2" /> Jadwal Ulang
                              </DropdownMenuItem>
                            </>
                          )}
                          {item.status === 'COMPLETED' && (
                            <>
                              <DropdownMenuItem onClick={() => onOpenDocument(item, false)}>
                                <FileText className="h-4 w-4 mr-2" /> Lihat Dokumen BASTK
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => onOpenDocument(item, true)}>
                                <Printer className="h-4 w-4 mr-2" /> Cetak BASTK
                              </DropdownMenuItem>
                            </>
                          )}
                          {item.status !== 'COMPLETED' && !canMutate && <DropdownMenuItem disabled>Hanya Baca</DropdownMenuItem>}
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

      {!isLoading && !isError && filtered.length > 0 && (
        <AfterSalesPaginationFooter currentPage={safePage} totalPages={totalPages} totalItems={filtered.length} itemLabel="jadwal" onPageChange={setCurrentPage} />
      )}
    </Card>
  );
};
