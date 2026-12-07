import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { workshopApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ServiceReservationItem } from '../../types/workshop';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { CalendarClock, MoreHorizontal, UserCheck, XCircle, Loader2 } from 'lucide-react';

interface WorkshopReservationsTableProps {
  reservations: ServiceReservationItem[];
  isLoading: boolean;
  onCheckedIn: () => void;
}

export const WorkshopReservationsTable: React.FC<WorkshopReservationsTableProps> = ({
  reservations,
  isLoading,
  onCheckedIn,
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const checkInMutation = useMutation({
    mutationFn: (id: number) => workshopApi.checkInReservation(id),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['workshop-reservations'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
      toast.success(res?.message || 'Reservasi berhasil check-in.', 'Check-In Berhasil');
      onCheckedIn();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal check-in reservasi.', 'Gagal'),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => workshopApi.cancelReservationByStaff(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workshop-reservations'] });
      toast.success('Reservasi dibatalkan.', 'Dibatalkan');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal membatalkan reservasi.', 'Gagal'),
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
          <span>Memuat reservasi online...</span>
        </div>
        <div className="space-y-2.5">
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
        </div>
      </div>
    );
  }

  if (reservations.length === 0) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-center px-4 space-y-3">
        <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
          <CalendarClock className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <div className="text-sm font-semibold text-foreground">Belum Ada Reservasi Menunggu</div>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Reservasi servis dari pelanggan berakun akan muncul di sini untuk check-in saat tiba.
          </p>
        </div>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="h-12">
          <TableHead className="w-40">Kode & Jadwal</TableHead>
          <TableHead>Kendaraan & Pelanggan</TableHead>
          <TableHead className="w-32 text-center">Kategori</TableHead>
          <TableHead className="text-right w-16">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {reservations.map((r) => (
          <TableRow key={r.id} className="h-12">
            <TableCell>
              <div className="font-mono tabular-nums font-bold text-xs text-primary">{r.reservation_code}</div>
              <div className="text-xs tabular-nums text-muted-foreground mt-0.5">
                {new Date(r.preferred_date).toLocaleDateString('id-ID')} • {r.preferred_time}
              </div>
            </TableCell>
            <TableCell>
              <div className="font-semibold text-sm text-foreground flex items-center gap-2">
                {r.vehicle_name}
                <span className="font-mono px-1.5 py-0.5 rounded bg-muted text-foreground text-[10px]">{r.license_plate}</span>
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">{r.customer_name} • {r.customer_phone}</div>
            </TableCell>
            <TableCell className="text-center">
              {r.is_aftersales_warranty ? (
                <Badge variant="success">Garansi</Badge>
              ) : (
                <Badge variant="secondary">Umum</Badge>
              )}
            </TableCell>
            <TableCell className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Menu aksi">
                    <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem disabled={checkInMutation.isPending} onClick={() => checkInMutation.mutate(r.id)} className="flex items-center justify-between gap-4 text-emerald-700 font-medium">
                    <span>Check-In Antrean</span>
                    <UserCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled={cancelMutation.isPending} onClick={() => cancelMutation.mutate(r.id)} className="flex items-center justify-between gap-4 text-destructive focus:text-destructive">
                    <span>Batalkan Reservasi</span>
                    <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
