import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { workshopApi } from '../../services/api';
import { WorkOrderServiceType } from '../../types/workshop';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import {
  Ticket,
  Car,
  CheckCircle2,
  Printer,
  Sparkles,
  ArrowRight,
  User,
} from 'lucide-react';

interface FastQueueTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (ticketData: any) => void;
}

export const FastQueueTicketModal: React.FC<FastQueueTicketModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const queryClient = useQueryClient();

  // Form states - Fast, minimal input as requested
  const [licensePlate, setLicensePlate] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [serviceType, setServiceType] = useState<WorkOrderServiceType>('GENERAL_SERVICE_EXTERNAL');
  const [notes, setNotes] = useState('');

  // Result state
  const [issuedTicket, setIssuedTicket] = useState<{
    queueNumber: string;
    ticketNumber: string;
    licensePlate: string;
    customerName: string;
    serviceType: string;
  } | null>(null);

  const resetForm = () => {
    setLicensePlate('');
    setCustomerName('');
    setServiceType('GENERAL_SERVICE_EXTERNAL');
    setNotes('');
    setIssuedTicket(null);
  };

  const handleModalClose = () => {
    resetForm();
    onClose();
  };

  const createMutation = useMutation({
    mutationFn: (payload: any) => workshopApi.createIntakeTicket(payload),
    onSuccess: (res: any) => {
      const order = res?.data || res;
      setIssuedTicket({
        queueNumber: order.queue_number || `A-${order.id}`,
        ticketNumber: order.intake_ticket_number || order.order_number || `TKT-${order.id}`,
        licensePlate: order.external_license_plate || licensePlate.toUpperCase().trim(),
        customerName: order.customer_name || customerName.trim() || 'Pelanggan Umum',
        serviceType: order.service_type || serviceType,
      });

      queryClient.invalidateQueries({ queryKey: ['workshop-active-queue'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });

      if (onSuccess) {
        onSuccess(order);
      }
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Gagal menerbitkan nomor antrean. Periksa input data.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanPlate = licensePlate.toUpperCase().trim();
    if (!cleanPlate) {
      alert('Silakan masukkan nomor polisi (nopol) kendaraan.');
      return;
    }

    createMutation.mutate({
      externalLicensePlate: cleanPlate,
      customerName: customerName.trim() || undefined,
      serviceType: serviceType,
      notes: notes.trim() || undefined,
      customerComplaint: notes.trim() || 'Pemeriksaan & Servis Rutin',
      parkingBayLocation: 'Parkiran Depan',
      isAftersalesWarranty: serviceType === 'AFTERSALES_SHOWROOM',
    });
  };

  const printTicketSlip = () => {
    window.print();
  };

  const getServiceTypeLabel = (st: string) => {
    switch (st) {
      case 'AFTERSALES_SHOWROOM':
        return 'Klaim Garansi Showroom';
      case 'INTERNAL_RECONDITION':
        return 'Rekondisi Unit Internal';
      case 'GENERAL_SERVICE_EXTERNAL':
      default:
        return 'Servis Berkala / Rutin';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleModalClose}>
      <DialogContent className="max-w-md max-h-[82vh] overflow-y-auto rounded-[14px] p-5 font-sans">
        {issuedTicket ? (
          // ================= SUCCESS VIEW (TICKET ISSUED) =================
          <div className="py-2 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-5 h-5" />
            </div>

            <div>
              <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Nomor Antrean Anda
              </span>
              <div className="text-2xl font-bold tracking-tight text-primary font-mono mt-0.5">
                {issuedTicket.queueNumber}
              </div>
              <div className="text-[11px] font-mono text-muted-foreground">
                {issuedTicket.ticketNumber}
              </div>
            </div>

            <div className="bg-muted/40 rounded-[10px] p-2.5 border border-border/80 text-left space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">No. Polisi:</span>
                <span className="font-mono font-bold text-foreground">{issuedTicket.licensePlate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Pelanggan:</span>
                <span className="font-semibold text-foreground">{issuedTicket.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Kategori:</span>
                <span className="font-medium text-foreground">{getServiceTypeLabel(issuedTicket.serviceType)}</span>
              </div>
            </div>

            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Nomor antrean berhasil dicatat. Silakan arahkan kendaraan ke area parkir tunggu. Service Advisor (SA) akan memanggil saat masuk ke SPK.
            </p>

            <div className="pt-1 flex flex-col gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={printTicketSlip}
                className="rounded-[8px] text-xs h-8"
              >
                <Printer className="w-3.5 h-3.5 mr-1.5" />
                Cetak Struk Antrean
              </Button>
              <Button
                size="sm"
                onClick={handleModalClose}
                className="rounded-[8px] text-xs h-8 bg-primary text-primary-foreground font-semibold"
              >
                Selesai & Tutup
              </Button>
            </div>
          </div>
        ) : (
          // ================= FORM VIEW (INPUT NOPOL & KATEGORI) =================
          <form onSubmit={handleSubmit} className="space-y-3">
            <DialogHeader className="pb-2 border-b border-border/70 text-left">
              <div className="flex items-center gap-1.5 text-primary">
                <Ticket className="w-4 h-4 text-primary" />
                <DialogTitle className="text-base font-bold tracking-tight">
                  Ambil Nomor Antrean Servis
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Input cepat nomor polisi dan kategori servis untuk mengambil nomor antrean masuk bengkel.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2.5 text-xs">
              {/* 1. Nomor Polisi (Wajib) */}
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Nomor Polisi (Nopol) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Car className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    required
                    autoFocus
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                    placeholder="Contoh: B 1234 ABC"
                    className="pl-8 h-8 rounded-[8px] text-xs font-mono font-bold tracking-wider uppercase"
                  />
                </div>
              </div>

              {/* 2. Nama Pemilik / Pelanggan (Opsional / Singkat) */}
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Nama Pelanggan <span className="text-[10px] text-muted-foreground font-normal">(Opsional)</span>
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nama pemilik (misal: Pak Budi)"
                    className="pl-8 h-8 rounded-[8px] text-xs"
                  />
                </div>
              </div>

              {/* 3. Kategori Servis (Wajib) */}
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Kategori Servis <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setServiceType('GENERAL_SERVICE_EXTERNAL')}
                    className={`flex items-center justify-between p-2 rounded-[8px] border text-left transition-all ${
                      serviceType === 'GENERAL_SERVICE_EXTERNAL'
                        ? 'border-primary bg-primary/5 text-primary font-semibold ring-1 ring-primary'
                        : 'border-border/80 bg-background hover:bg-muted/40 text-foreground'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">Servis Berkala / Rutin</div>
                      <div className="text-[10px] text-muted-foreground">Perawatan berkala, ganti oli, cek rem & kaki-kaki</div>
                    </div>
                    {serviceType === 'GENERAL_SERVICE_EXTERNAL' && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setServiceType('AFTERSALES_SHOWROOM')}
                    className={`flex items-center justify-between p-2 rounded-[8px] border text-left transition-all ${
                      serviceType === 'AFTERSALES_SHOWROOM'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold ring-1 ring-emerald-600'
                        : 'border-border/80 bg-background hover:bg-muted/40 text-foreground'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">Klaim Garansi Showroom</div>
                      <div className="text-[10px] text-muted-foreground">Garansi aftersales mobil showroom AutoMobil</div>
                    </div>
                    {serviceType === 'AFTERSALES_SHOWROOM' && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setServiceType('INTERNAL_RECONDITION')}
                    className={`flex items-center justify-between p-2 rounded-[8px] border text-left transition-all ${
                      serviceType === 'INTERNAL_RECONDITION'
                        ? 'border-amber-600 bg-amber-50 text-amber-800 font-semibold ring-1 ring-amber-600'
                        : 'border-border/80 bg-background hover:bg-muted/40 text-foreground'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">Rekondisi Unit Showroom</div>
                      <div className="text-[10px] text-muted-foreground">Perbaikan unit display / stok showroom sebelum dijual</div>
                    </div>
                    {serviceType === 'INTERNAL_RECONDITION' && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    )}
                  </button>
                </div>
              </div>

              {/* 4. Catatan Tambahan (Opsional) */}
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Catatan Tambahan <span className="text-[10px] text-muted-foreground font-normal">(Opsional)</span>
                </label>
                <Textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: ganti oli mesin 10W-40, bunyi decit di rem..."
                  className="rounded-[8px] text-xs resize-none h-14"
                />
              </div>
            </div>

            <DialogFooter className="pt-2 border-t border-border/70 flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleModalClose}
                className="rounded-[8px] text-xs h-8"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={createMutation.isPending || !licensePlate.trim()}
                className="rounded-[8px] text-xs font-semibold h-8 bg-primary text-primary-foreground shadow-xs"
              >
                <Ticket className="w-3.5 h-3.5 mr-1" />
                {createMutation.isPending ? 'Menerbitkan...' : 'Ambil Nomor Antrean'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

