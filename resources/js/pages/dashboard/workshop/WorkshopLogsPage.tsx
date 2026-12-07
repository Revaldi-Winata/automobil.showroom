import React, { useState, useMemo } from 'react';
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
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { workshopApi } from '../../../services/api';
import { WorkOrderItem } from '../../../types/workshop';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { DatePicker } from '../../../components/ui/date-picker';
import { Card, CardContent } from '../../../components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import {
  History,
  Search,
  Printer,
  CheckCircle2,
  Receipt,
  ShieldCheck,
  MoreHorizontal,
  Eye,
  FileText,
  Loader2,
} from 'lucide-react';

export const WorkshopLogsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [filterDate, setFilterDate] = useState<string>('');
  const [selectedLog, setSelectedLog] = useState<WorkOrderItem | null>(null);

  const { data: logsRes, isLoading } = useQuery({
    queryKey: ['workshop-service-logs', search],
    queryFn: () => workshopApi.getServiceLogs({ search: search || undefined }),
  });

  const rawLogs: WorkOrderItem[] = Array.isArray(logsRes?.data) ? logsRes.data : [];
  const logs = useMemo(() => {
    if (!filterDate) return rawLogs;
    return rawLogs.filter((wo) => {
      const d = wo.completed_at || wo.updated_at;
      if (!d) return false;
      try {
        return format(new Date(d), 'yyyy-MM-dd') === filterDate;
      } catch {
        return false;
      }
    });
  }, [rawLogs, filterDate]);

  const [page, setPage] = useState(1);
  const PER_PAGE = 10;
  const totalPages = Math.max(1, Math.ceil(logs.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedLogs = useMemo(
    () => logs.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE),
    [logs, safePage]
  );

  const formatCurrency = (val: number | string) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  const getMechanicsDisplay = (wo: WorkOrderItem) => {
    if (Array.isArray(wo.mechanics) && wo.mechanics.length > 0) {
      return wo.mechanics.map((m) => m.name).join(', ');
    }
    return wo.mechanic?.name || 'Mekanik AutoMobil';
  };

  const renderStatusBadge = (wo: WorkOrderItem) => {
    const payStatus = wo.payment_status || 'UNPAID';
    const isPaid = payStatus === 'PAID' || wo.status === 'CLOSED';
    const isInternal = payStatus === 'WAIVED_INTERNAL' || wo.service_type === 'INTERNAL_RECONDITION';
    const isWaivedWarranty = payStatus === 'WAIVED_WARRANTY';

    if (isPaid) {
      return <Badge variant="success">Lunas</Badge>;
    }
    if (isInternal) {
      return <Badge variant="info">Internal HPP</Badge>;
    }
    if (isWaivedWarranty) {
      return <Badge variant="success">Garansi 100%</Badge>;
    }
    return <Badge variant="warning">Menunggu Kasir</Badge>;
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Header Bar */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Log Riwayat Servis
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Arsip kendaraan yang telah selesai diservis. Klik baris untuk melihat detail pekerjaan dan rincian suku cadang.
        </p>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card className="shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Total Servis Selesai</span>
              <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </div>
            <div className="text-2xl font-semibold tracking-tight mt-2 text-foreground font-mono tabular-nums">
              {logs.length} Unit
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Servis Garansi Showroom</span>
              <div className="h-8 w-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center">
                <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </div>
            <div className="text-2xl font-semibold tracking-tight mt-2 text-foreground font-mono tabular-nums">
              {logs.filter((l) => l.is_aftersales_warranty).length} Unit
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Total Nilai Pengerjaan</span>
              <div className="h-8 w-8 rounded-lg bg-flush-orange-50 text-flush-orange-600 flex items-center justify-center">
                <Receipt className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </div>
            <div className="text-2xl font-semibold tracking-tight mt-2 text-foreground font-mono tabular-nums">
              {formatCurrency(logs.reduce((sum, l) => sum + Number(l.total_cost || 0), 0))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search & Date Filter Bar */}
      <Card className="shadow-xs">
        <CardContent className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari No. Faktur, No. SPK, No. Polisi, atau Nama Pelanggan..."
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-1.5 sm:w-56">
            <DatePicker
              value={filterDate}
              onChange={(d) => setFilterDate(format(d, 'yyyy-MM-dd'))}
              placeholder="Filter tanggal..."
              className="h-9"
            />
            {filterDate && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setFilterDate('')}
                className="h-9 px-2.5 text-xs shrink-0"
              >
                Reset
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Compact Table */}
      <Card className="overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
              <span>Memuat data log servis kendaraan...</span>
            </div>
            <div className="space-y-2.5">
              <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
              <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
            </div>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center px-4 space-y-3">
            <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
              <History className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-semibold text-foreground">Belum Ada Riwayat Log Servis</div>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Kendaraan yang telah selesai diservis akan tercatat di halaman ini.
              </p>
            </div>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="h-12">
                <TableHead className="w-28">Tanggal</TableHead>
                <TableHead className="w-36">No. Faktur</TableHead>
                <TableHead>Kendaraan & Pelanggan</TableHead>
                <TableHead className="w-44">Mekanik</TableHead>
                <TableHead className="w-32 text-right">Total</TableHead>
                <TableHead className="w-32 text-center">Status</TableHead>
                <TableHead className="text-right w-14">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedLogs.map((wo) => {
                const customerName = wo.customer?.fullName || wo.customer?.full_name || wo.customer_name || 'Pelanggan Umum';
                const vehicleName = wo.display_vehicle_name || wo.external_vehicle_name || 'Mobil Pelanggan';
                const licensePlate = wo.display_license_plate || wo.external_license_plate || '-';
                const mechanicName = getMechanicsDisplay(wo);

                return (
                  <TableRow
                    key={wo.id}
                    onClick={() => setSelectedLog(wo)}
                    className="h-12 cursor-pointer hover:bg-muted/40 transition-colors"
                  >
                    <TableCell className="text-muted-foreground tabular-nums whitespace-nowrap">
                      {formatDate(wo.completed_at || wo.updated_at)}
                    </TableCell>

                    <TableCell className="font-mono tabular-nums font-semibold text-primary whitespace-nowrap">
                      {wo.invoice_number || wo.order_number}
                    </TableCell>

                    <TableCell>
                      <div className="font-semibold text-foreground flex items-center gap-2">
                        <span className="truncate">{vehicleName}</span>
                        <span className="font-mono font-semibold px-1.5 py-0.5 rounded bg-muted text-foreground text-[10px] shrink-0">
                          {licensePlate}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {customerName}
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className="text-foreground line-clamp-1">{mechanicName}</span>
                    </TableCell>

                    <TableCell className="text-right font-mono tabular-nums font-bold text-foreground whitespace-nowrap">
                      {formatCurrency(wo.total_cost || 0)}
                    </TableCell>

                    <TableCell className="text-center">
                      {renderStatusBadge(wo)}
                    </TableCell>

                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label="Menu aksi">
                            <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem
                            onClick={() => setSelectedLog(wo)}
                            className="flex items-center justify-between gap-4"
                          >
                            <span>Lihat Detail Servis</span>
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link to={`/dashboard/workshop/invoices/${wo.id}`} target="_blank" className="flex items-center justify-between gap-4">
                              <span>Buka Faktur / Invoice</span>
                              <Printer className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </Link>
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

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3 border-t border-border bg-card text-xs text-muted-foreground">
          <span className="tabular-nums">
            Menampilkan {paginatedLogs.length} dari <span className="font-semibold text-foreground">{logs.length}</span> data (Halaman {safePage}/{totalPages})
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <PaginationJump
              currentPage={safePage}
              totalPages={totalPages}
              onJump={setPage}
            />
            <Pagination className="w-auto mx-0">
              <PaginationContent>
                <PaginationItem>
                  <PaginationFirst onClick={() => setPage(1)} disabled={safePage <= 1} />
                </PaginationItem>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <PaginationItem key={p}>
                    <PaginationLink
                      isActive={p === safePage}
                      onClick={() => setPage(p)}
                    >
                      {p}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                  />
                </PaginationItem>
                <PaginationItem>
                  <PaginationLast onClick={() => setPage(totalPages)} disabled={safePage >= totalPages} />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      </Card>

      {/* Detail Modal */}
      <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="max-w-lg font-sans">
          <DialogHeader className="pb-2 border-b border-border/70">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Detail Riwayat Servis ({selectedLog?.invoice_number || selectedLog?.order_number})
            </DialogTitle>
            <DialogDescription className="text-xs font-mono">
              SPK: {selectedLog?.order_number} • {formatDate(selectedLog?.completed_at || selectedLog?.updated_at)}
            </DialogDescription>
          </DialogHeader>

          {selectedLog && (
            <div className="space-y-3 py-1 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-muted/30 border border-border/60">
                <div>
                  <div className="text-xs text-muted-foreground">Kendaraan & Pelanggan</div>
                  <div className="font-bold text-foreground mt-0.5">
                    {selectedLog.display_vehicle_name || selectedLog.external_vehicle_name} ({selectedLog.display_license_plate || selectedLog.external_license_plate})
                  </div>
                  <div className="text-muted-foreground">
                    {selectedLog.customer?.fullName || selectedLog.customer?.full_name || selectedLog.customer_name || 'Pelanggan Umum'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Teknisi & Odometer</div>
                  <div className="font-semibold text-foreground mt-0.5">
                    {getMechanicsDisplay(selectedLog)}
                  </div>
                  <div className="font-mono text-muted-foreground">
                    {Number(selectedLog.current_mileage || 0).toLocaleString('id-ID')} KM
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="font-semibold text-foreground">Tindakan & Diagnosa</div>
                <p className="text-muted-foreground bg-muted/20 p-2.5 rounded-lg border border-border/50">
                  {selectedLog.actions_taken || selectedLog.diagnostic_result || 'Servis berkala selesai.'}
                </p>
              </div>

              <div className="space-y-1">
                <div className="font-semibold text-foreground">Rincian Suku Cadang ({(selectedLog.parts_used || selectedLog.partsUsed || []).length} Item)</div>
                <div className="border border-border/60 rounded-lg divide-y divide-border/50 max-h-36 overflow-y-auto">
                  {(selectedLog.parts_used || selectedLog.partsUsed || []).length === 0 ? (
                    <div className="p-2.5 text-muted-foreground italic text-center">
                      Hanya jasa servis (tanpa penggantian suku cadang).
                    </div>
                  ) : (
                    (selectedLog.parts_used || selectedLog.partsUsed || []).map((p: any, idx: number) => (
                      <div key={idx} className="px-3 py-1.5 flex justify-between">
                        <span>
                          {p.spare_part?.name || p.sparePart?.name || 'Part'} ({p.quantity}x)
                        </span>
                        <span className="font-mono font-semibold">{formatCurrency(p.subtotal)}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-border">
                <span className="font-bold text-foreground">Total Biaya Servis</span>
                <span className="font-mono font-extrabold text-sm text-primary">
                  {formatCurrency(selectedLog.total_cost || 0)}
                </span>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 pt-2 border-t border-border/70">
            <Button type="button" variant="outline" size="sm" onClick={() => setSelectedLog(null)}>
              Tutup
            </Button>
            {selectedLog && (
              <Button asChild size="sm">
                <Link to={`/dashboard/workshop/invoices/${selectedLog.id}`} target="_blank">
                  <Printer className="w-3.5 h-3.5 mr-1.5" />
                  Buka Faktur / Invoice
                </Link>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkshopLogsPage;
