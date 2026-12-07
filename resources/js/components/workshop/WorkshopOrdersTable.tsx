import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { workshopApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { WorkOrderItem } from '../../types/workshop';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { ClipboardCheck, Play, CheckCircle2, Wrench, Clock, Send, Plus, XCircle, Printer, MoreHorizontal, FileText, ShieldCheck, Loader2 } from 'lucide-react';

export type WorkshopTabKey = 'RESERVATIONS' | 'QUEUE' | 'PIT_ESTIMATION' | 'IN_PROGRESS' | 'COMPLETED';

interface WorkshopOrdersTableProps {
  orders: WorkOrderItem[];
  isLoading: boolean;
  activeTab: WorkshopTabKey;
  onReassign: (wo: WorkOrderItem) => void;
  onAddPart: (wo: WorkOrderItem) => void;
  onComplete: (wo: WorkOrderItem) => void;
  onStarted: () => void;
}

const formatCurrency = (val: number | string) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(val) || 0);

const getStatusBadge = (wo: WorkOrderItem) => {
  switch (wo.status) {
    case 'TICKET_REGISTERED':
    case 'REQUESTED':
      return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Antrean</Badge>;
    case 'INSPECTION_DIAGNOSING':
      return <Badge variant="info"><Wrench className="w-3 h-3 mr-1" />Dicek Mekanik</Badge>;
    case 'ESTIMATION_APPROVED':
    case 'WAITING_PAYMENT_APPROVAL':
    case 'PAID_READY_TO_EXECUTE':
      return <Badge variant="warning">Estimasi / Nego</Badge>;
    case 'IN_PROGRESS':
      return <Badge variant="info"><Play className="w-3 h-3 mr-1" />Dikerjakan</Badge>;
    case 'COMPLETED':
    case 'CLOSED': {
      const payStatus = wo.payment_status || 'PENDING_VERIFICATION';
      if (payStatus === 'PAID' || wo.status === 'CLOSED') {
        return <Badge variant="success" className="gap-1"><CheckCircle2 className="w-3 h-3" />Lunas • Siap Serah Kunci</Badge>;
      }
      if (payStatus === 'WAIVED_INTERNAL') return <Badge variant="info">Internal HPP</Badge>;
      if (payStatus === 'WAIVED_WARRANTY') return <Badge variant="success">Garansi 100%</Badge>;
      return <Badge variant="warning" className="gap-1"><Clock className="w-3 h-3" />Menunggu Kasir Bengkel</Badge>;
    }
    case 'CANCELLED':
      return <Badge variant="destructive">Dibatalkan</Badge>;
    default:
      return <Badge variant="outline">{wo.status}</Badge>;
  }
};

export const WorkshopOrdersTable: React.FC<WorkshopOrdersTableProps> = ({
  orders, isLoading, activeTab, onReassign, onAddPart, onComplete, onStarted,
}) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [cancelTarget, setCancelTarget] = useState<WorkOrderItem | null>(null);

  const startWorkMutation = useMutation({
    mutationFn: (id: number) => workshopApi.startWorkOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
      toast.success('Pengerjaan servis dimulai.', 'Sedang Dikerjakan');
      onStarted();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal memulai pengerjaan.', 'Gagal'),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => workshopApi.cancelWorkOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-mechanics-list'] });
      queryClient.invalidateQueries({ queryKey: ['spare-parts-inventory-list'] });
      setCancelTarget(null);
      toast.success('SPK dibatalkan dan stok/mekanik telah dipulihkan.', 'SPK Dibatalkan');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal membatalkan SPK.', 'Gagal'),
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
          <span>Memuat data operasional bengkel...</span>
        </div>
        <div className="space-y-2.5">
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
        </div>
      </div>
    );
  }
  if (orders.length === 0) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-center px-4 space-y-3">
        <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
          <ClipboardCheck className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <div className="text-sm font-semibold text-foreground">Tidak Ada Kendaraan di Tahap Ini</div>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">Gunakan tombol <strong>+ Ambil Antrean Servis</strong> jika ada kendaraan masuk.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow className="h-12">
            <TableHead className="w-24">Antrean</TableHead>
            <TableHead>Kendaraan & Pelanggan</TableHead>
            <TableHead className="w-52">Mekanik</TableHead>
            <TableHead className="w-36 text-center">Status</TableHead>
            <TableHead className="w-32 text-right">Estimasi</TableHead>
            <TableHead className="text-right w-16">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((wo) => {
            const customerName = wo.customer?.fullName || wo.customer?.full_name || wo.customer_name || 'Pelanggan Umum';
            const vehicleName = wo.display_vehicle_name || wo.external_vehicle_name || 'Mobil Pelanggan';
            const licensePlate = wo.display_license_plate || wo.external_license_plate || '-';
            const mechanicNames = Array.isArray(wo.mechanics) && wo.mechanics.length > 0 ? wo.mechanics.map((m) => m.name).join(', ') : wo.mechanic?.name || null;
            return (
              <TableRow key={wo.id} onClick={() => navigate(`/dashboard/workshop/orders/${wo.id}/process`)} className="h-12 cursor-pointer hover:bg-muted/40 transition-colors">
                <TableCell><span className="font-mono tabular-nums font-bold text-xs bg-flush-orange-50 text-flush-orange-700 rounded-md px-2.5 py-1 inline-block">{wo.queue_number || `A-${wo.id}`}</span></TableCell>
                <TableCell>
                  <div className="font-semibold text-foreground text-sm flex items-center gap-2"><span className="truncate">{vehicleName}</span><span className="font-mono font-semibold px-1.5 py-0.5 rounded bg-muted text-foreground text-[10px] shrink-0">{licensePlate}</span></div>
                  <div className="text-xs text-muted-foreground mt-0.5 truncate">{customerName}</div>
                </TableCell>
                <TableCell>{mechanicNames ? <div className="text-xs font-medium text-foreground line-clamp-1">{mechanicNames}</div> : <span className="text-xs text-amber-600 font-medium">Belum dipilih</span>}</TableCell>
                <TableCell className="text-center">{getStatusBadge(wo)}</TableCell>
                <TableCell className="text-right font-mono tabular-nums font-bold text-xs text-foreground">{formatCurrency(wo.total_cost || 0)}</TableCell>
                <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label="Menu aksi">
                        <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuItem onClick={() => navigate(`/dashboard/workshop/orders/${wo.id}/process`)} className="flex items-center justify-between gap-4 font-medium">
                        <span>Buka Detail & Proses SPK</span>
                        <FileText className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                      </DropdownMenuItem>
                      {activeTab === 'QUEUE' && (
                        <>
                          <DropdownMenuItem onClick={() => onReassign(wo)} className="flex items-center justify-between gap-4">
                            <span>Pilih Mekanik & Masuk Pit</span>
                            <Wrench className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => setCancelTarget(wo)} className="flex items-center justify-between gap-4 text-destructive focus:text-destructive">
                            <span>Batalkan SPK</span>
                            <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        </>
                      )}
                      {activeTab === 'PIT_ESTIMATION' && (
                        <>
                          <DropdownMenuItem onClick={() => onReassign(wo)} className="flex items-center justify-between gap-4">
                            <span>Pilih / Ganti Mekanik</span>
                            <Wrench className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link to={`/dashboard/workshop/invoices/${wo.id}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-4">
                              <span>Print Lembar Estimasi</span>
                              <Printer className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem disabled={startWorkMutation.isPending} onClick={() => startWorkMutation.mutate(wo.id)} className="flex items-center justify-between gap-4 text-emerald-700 font-semibold">
                            <span>Confirm & Mulai Pengerjaan</span>
                            <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => setCancelTarget(wo)} className="flex items-center justify-between gap-4 text-destructive focus:text-destructive">
                            <span>Batalkan SPK</span>
                            <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        </>
                      )}
                      {activeTab === 'IN_PROGRESS' && (
                        <>
                          <DropdownMenuItem onClick={() => onAddPart(wo)} className="flex items-center justify-between gap-4">
                            <span>Tambah Part Susulan</span>
                            <Plus className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onReassign(wo)} className="flex items-center justify-between gap-4">
                            <span>Ganti / Tambah Mekanik</span>
                            <Wrench className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onComplete(wo)} className="flex items-center justify-between gap-4 text-emerald-700 font-semibold">
                            <span>Selesai Servis & Ke Kasir</span>
                            <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => setCancelTarget(wo)} className="flex items-center justify-between gap-4 text-destructive focus:text-destructive">
                            <span>Batalkan SPK</span>
                            <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </DropdownMenuItem>
                        </>
                      )}
                      {activeTab === 'COMPLETED' && (
                        <>
                          <DropdownMenuItem asChild>
                            <Link to={`/dashboard/workshop/invoices/${wo.id}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-4">
                              <span>Buka Faktur Invoice</span>
                              <Printer className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </Link>
                          </DropdownMenuItem>
                          {wo.payment_status !== 'PAID' && wo.status !== 'CLOSED' && (
                            <DropdownMenuItem asChild>
                              <Link to="/dashboard/finance/workshop-cashier" className="flex items-center justify-between gap-4">
                                <span>Buka Kasir Bengkel</span>
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
                              </Link>
                            </DropdownMenuItem>
                          )}
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <Dialog open={Boolean(cancelTarget)} onOpenChange={(v) => !v && setCancelTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2 text-destructive">
              <XCircle className="w-4 h-4" />
              Batalkan SPK #{cancelTarget?.order_number}?
            </DialogTitle>
            <DialogDescription className="text-xs">Pembatalan akan mengembalikan seluruh alokasi stok sparepart ke gudang dan membebaskan mekanik yang bertugas.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCancelTarget(null)}>Kembali</Button>
            <Button type="button" variant="destructive" size="sm" disabled={cancelMutation.isPending} onClick={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}>
              {cancelMutation.isPending ? 'Membatalkan...' : 'Ya, Batalkan SPK'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
