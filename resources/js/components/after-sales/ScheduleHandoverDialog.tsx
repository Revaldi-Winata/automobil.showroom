import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { afterSalesApi } from '../../services/api';
import { formatVehicleLabel } from '../../utils/formatters';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { DatePicker } from '../ui/date-picker';
import { Alert, AlertDescription } from '../ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { AlertCircle, Calendar, Loader2 } from 'lucide-react';
import { VehicleHandoverDTO } from './afterSalesConstants';

interface ScheduleHandoverDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'reschedule';
  initialSalesOrderId?: string;
  targetHandover?: VehicleHandoverDTO | null;
  isPending: boolean;
  onSubmitCreate: (payload: { salesOrderId: number; scheduledDate: string; notes?: string }) => void;
  onSubmitReschedule: (id: number, payload: { scheduledDate: string; notes?: string }) => void;
}

export const ScheduleHandoverDialog: React.FC<ScheduleHandoverDialogProps> = ({
  open, onOpenChange, mode, initialSalesOrderId, targetHandover,
  isPending, onSubmitCreate, onSubmitReschedule,
}) => {
  const [salesOrderId, setSalesOrderId] = useState('');
  const [scheduleDate, setScheduleDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [scheduleTime, setScheduleTime] = useState('10:00');
  const [notes, setNotes] = useState('');

  const { data: eligibleData, isLoading: loadingEligible, isError: errorEligible, refetch } = useQuery({
    queryKey: ['after-sales', 'eligible-orders'],
    queryFn: () => afterSalesApi.getEligibleOrders(),
    enabled: open && mode === 'create',
  });

  const eligibleOrders: any[] = eligibleData?.data || [];

  useEffect(() => {
    if (!open) return;
    if (mode === 'reschedule' && targetHandover) {
      const dt = new Date(targetHandover.scheduledDate);
      setScheduleDate(!isNaN(dt.getTime()) ? format(dt, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'));
      setScheduleTime(!isNaN(dt.getTime()) ? format(dt, 'HH:mm') : '10:00');
      setNotes(targetHandover.notes || '');
    } else {
      setSalesOrderId(initialSalesOrderId || '');
      setScheduleDate(format(new Date(), 'yyyy-MM-dd'));
      setScheduleTime('10:00');
      setNotes('');
    }
  }, [open, mode, targetHandover, initialSalesOrderId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleDate) return;
    const isoDate = new Date(`${scheduleDate}T${scheduleTime || '10:00'}:00`).toISOString();
    const trimmedNotes = notes.trim() || undefined;

    if (mode === 'reschedule' && targetHandover) {
      onSubmitReschedule(targetHandover.id, { scheduledDate: isoDate, notes: trimmedNotes });
    } else if (salesOrderId) {
      onSubmitCreate({ salesOrderId: Number(salesOrderId), scheduledDate: isoDate, notes: trimmedNotes });
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const isSubmitDisabled =
    isPending ||
    !scheduleDate ||
    (mode === 'create' && (loadingEligible || errorEligible || eligibleOrders.length === 0 || !salesOrderId));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-flush-orange-600" />
            <span>{mode === 'reschedule' ? 'Jadwal Ulang BASTK' : 'Jadwalkan Serah Terima (BASTK)'}</span>
          </DialogTitle>
          <DialogDescription>
            {mode === 'reschedule'
              ? `Perbarui rencana tanggal serah terima untuk SPK ${targetHandover?.salesOrder?.orderNumber || ''}.`
              : 'Pilih Surat Pesanan (SPK) berstatus PAID untuk menjadwalkan penyerahan unit.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'create' && (
            <div className="space-y-1.5">
              <Label className="text-xs">Surat Pesanan Kendaraan (SPK Lunas) *</Label>
              {errorEligible ? (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="flex items-center justify-between gap-2 text-xs">
                    <span>Gagal memuat daftar SPK lunas.</span>
                    <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>Muat Ulang</Button>
                  </AlertDescription>
                </Alert>
              ) : (
                <Select value={salesOrderId} onValueChange={setSalesOrderId} disabled={loadingEligible || eligibleOrders.length === 0}>
                  <SelectTrigger className="text-xs">
                    {loadingEligible ? (
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Memuat SPK...
                      </span>
                    ) : (
                      <SelectValue placeholder="Pilih SPK berstatus PAID..." />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    {eligibleOrders.map((order) => (
                      <SelectItem key={order.id} value={String(order.id)} className="text-xs">
                        {order.orderNumber} — {order.customer?.fullName || '-'} ({formatVehicleLabel(order.vehicle)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {!loadingEligible && !errorEligible && eligibleOrders.length === 0 && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-xs">
                    Tidak ada SPK berstatus PAID yang menunggu penjadwalan BASTK.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Rencana Tanggal BASTK *</Label>
              <DatePicker
                value={scheduleDate}
                minDate={today}
                onChange={(d) => setScheduleDate(format(d, 'yyyy-MM-dd'))}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Jam Serah Terima *</Label>
              <Input
                type="time"
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Catatan Persiapan (Opsional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="Contoh: Siapkan karpet dasar, kaca film, dan poles ulang sebelum penyerahan..."
              className="text-xs"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitDisabled}>
              {isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              {mode === 'reschedule' ? 'Simpan Jadwal Baru' : 'Daftarkan Jadwal BASTK'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
