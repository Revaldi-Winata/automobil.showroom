import React, { useState, useMemo } from 'react';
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
      return (
        <Badge variant="outline" className="border-emerald-600 text-emerald-700 bg-emerald-50 text-[11px] font-semibold">
          Lunas
        </Badge>
      );
    }
    if (isInternal) {
      return (
        <Badge variant="outline" className="border-blue-600 text-blue-700 bg-blue-50 text-[11px] font-semibold">
          Internal HPP
        </Badge>
      );
    }
    if (isWaivedWarranty) {
      return (
        <Badge variant="outline" className="border-emerald-600 text-emerald-700 bg-emerald-50 text-[11px] font-semibold">
          Garansi 100%
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="border-amber-500 text-amber-700 bg-amber-50 text-[11px] font-semibold">
        Menunggu Kasir
      </Badge>
    );
  };

  return (
    <div className="workshop-modular-ui space-y-5 font-sans">
      {/* Header Bar */}
      <div>
        <h1 className="ws-title font-bold tracking-tight text-foreground">
          Log Riwayat Servis
        </h1>
        <p className="ws-subtitle text-muted-foreground mt-0.5">
          Arsip kendaraan yang telah selesai diservis. Klik baris untuk melihat detail pekerjaan dan rincian suku cadang.
        </p>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="rounded-[14px] border-border/80 shadow-xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="ws-caption font-medium text-muted-foreground">Total Servis Selesai</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="ws-metric font-bold tracking-tight mt-1 text-foreground font-mono">
              {logs.length} Unit
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border-border/80 shadow-xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="ws-caption font-medium text-muted-foreground">Servis Garansi Showroom</span>
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="ws-metric font-bold tracking-tight mt-1 text-foreground font-mono">
              {logs.filter((l) => l.is_aftersales_warranty).length} Unit
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border-border/80 shadow-xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="ws-caption font-medium text-muted-foreground">Total Nilai Pengerjaan</span>
              <Receipt className="h-4 w-4 text-primary" />
            </div>
            <div className="ws-metric font-bold tracking-tight mt-1 text-foreground font-mono">
              {formatCurrency(logs.reduce((sum, l) => sum + Number(l.total_cost || 0), 0))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search & Date Filter Bar */}
      <Card className="rounded-[14px] border-border/80 shadow-xs">
        <CardContent className="p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari No. Faktur, No. SPK, No. Polisi, atau Nama Pelanggan..."
              className="pl-9 h-9 rounded-[8px] ws-body"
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
      <Card className="border-border/80 rounded-[14px] overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center ws-body text-muted-foreground">
            Memuat data log servis kendaraan...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <History className="w-10 h-10 text-muted-foreground/40 mx-auto" />
            <div className="ws-section-title font-semibold text-foreground">Belum Ada Riwayat Log Servis</div>
            <p className="ws-body text-muted-foreground max-w-sm mx-auto">
              Kendaraan yang telah selesai diservis akan tercatat di halaman ini.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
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
              {logs.map((wo) => {
                const customerName = wo.customer?.fullName || wo.customer?.full_name || wo.customer_name || 'Pelanggan Umum';
                const vehicleName = wo.display_vehicle_name || wo.external_vehicle_name || 'Mobil Pelanggan';
                const licensePlate = wo.display_license_plate || wo.external_license_plate || '-';
                const mechanicName = getMechanicsDisplay(wo);

                return (
                  <TableRow
                    key={wo.id}
                    onClick={() => setSelectedLog(wo)}
                    className="cursor-pointer hover:bg-muted/40 transition-colors"
                  >
                    <TableCell className="text-muted-foreground whitespace-nowrap">
                      {formatDate(wo.completed_at || wo.updated_at)}
                    </TableCell>

                    <TableCell className="font-mono font-semibold text-primary whitespace-nowrap">
                      {wo.invoice_number || wo.order_number}
                    </TableCell>

                    <TableCell>
                      <div className="font-semibold text-foreground flex items-center gap-2">
                        <span className="truncate">{vehicleName}</span>
                        <span className="font-mono font-semibold px-1.5 py-0.5 rounded bg-neutral-200 text-neutral-800 text-[10px] shrink-0">
                          {licensePlate}
                        </span>
                      </div>
                      <div className="ws-caption text-muted-foreground truncate">
                        {customerName}
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className="text-foreground line-clamp-1">{mechanicName}</span>
                    </TableCell>

                    <TableCell className="text-right font-mono font-bold text-foreground whitespace-nowrap">
                      {formatCurrency(wo.total_cost || 0)}
                    </TableCell>

                    <TableCell className="text-center">
                      {renderStatusBadge(wo)}
                    </TableCell>

                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-[8px]">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44 text-xs">
                          <DropdownMenuItem
                            onClick={() => setSelectedLog(wo)}
                            className="cursor-pointer text-xs"
                          >
                            <Eye className="w-3.5 h-3.5 mr-2 text-primary" />
                            Lihat Detail Servis
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild className="cursor-pointer text-xs">
                            <Link to={`/dashboard/workshop/invoices/${wo.id}`} target="_blank">
                              <Printer className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                              Buka Faktur / Invoice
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
      </Card>

      {/* Detail Modal */}
      <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="max-w-lg rounded-[14px] p-5 font-sans">
          <DialogHeader className="pb-2 border-b border-border/70">
            <DialogTitle className="text-base font-bold">
              Detail Riwayat Servis ({selectedLog?.invoice_number || selectedLog?.order_number})
            </DialogTitle>
            <DialogDescription className="text-xs font-mono">
              SPK: {selectedLog?.order_number} • {formatDate(selectedLog?.completed_at || selectedLog?.updated_at)}
            </DialogDescription>
          </DialogHeader>

          {selectedLog && (
            <div className="space-y-3 py-1 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-[10px] bg-muted/30 border border-border/60">
                <div>
                  <div className="text-[11px] text-muted-foreground">Kendaraan & Pelanggan</div>
                  <div className="font-bold text-foreground mt-0.5">
                    {selectedLog.display_vehicle_name || selectedLog.external_vehicle_name} ({selectedLog.display_license_plate || selectedLog.external_license_plate})
                  </div>
                  <div className="text-muted-foreground">
                    {selectedLog.customer?.fullName || selectedLog.customer?.full_name || selectedLog.customer_name || 'Pelanggan Umum'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">Teknisi & Odometer</div>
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
                <p className="text-muted-foreground bg-muted/20 p-2.5 rounded-[8px] border border-border/50">
                  {selectedLog.actions_taken || selectedLog.diagnostic_result || 'Servis berkala selesai.'}
                </p>
              </div>

              <div className="space-y-1">
                <div className="font-semibold text-foreground">Rincian Suku Cadang ({(selectedLog.parts_used || selectedLog.partsUsed || []).length} Item)</div>
                <div className="border border-border/60 rounded-[8px] divide-y divide-border/50 max-h-36 overflow-y-auto">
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
