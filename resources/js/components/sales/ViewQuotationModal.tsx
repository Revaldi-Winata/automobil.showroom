import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { salesApi } from '../../services/api';
import { QuotationItem } from '../../types/sales';
import { useAuth } from '../../context/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  FileText,
  Printer,
  ShieldAlert,
  CheckCircle2,
  Clock,
  XCircle,
  Calendar,
  User,
  Car,
  DollarSign,
  AlertOctagon,
} from 'lucide-react';

interface ViewQuotationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: QuotationItem | null;
  onProceedBooking?: (quotation: QuotationItem) => void;
}

export const ViewQuotationModal: React.FC<ViewQuotationModalProps> = ({
  open,
  onOpenChange,
  quotation,
  onProceedBooking,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const { role } = useAuth();
  const queryClient = useQueryClient();

  const isManagerOrAdmin = role === 'SALES_MANAGER' || role === 'ADMIN';

  const rejectMutation = useMutation({
    mutationFn: async () => {
      if (!quotation) return;
      return salesApi.rejectQuotation(quotation.id, 'Ditolak melalui meja peninjauan penawaran.');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast.success('Surat penawaran berhasil ditolak.');
      onOpenChange(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || t('common.error'));
    },
  });

  if (!quotation) return null;

  const formatCurrency = (val: number | string) => {
    return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return '-';
    try {
      return new Date(isoString).toLocaleDateString(
        language === 'id' ? 'id-ID' : 'en-US',
        { dateStyle: 'medium' }
      );
    } catch {
      return isoString;
    }
  };

  const isHighDiscount = Number(quotation.discountAmount) > 5_000_000;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-card border-border rounded-[24px] shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground shadow">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold">
                  Surat Penawaran #{quotation.quotationNumber}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Diterbitkan pada {formatDate(quotation.createdAt)} • Berlaku hingga {formatDate(quotation.validUntil)}
                </DialogDescription>
              </div>
            </div>

            <div>
              {quotation.status === 'DRAFT' && (
                <Badge className="bg-amber-950/40 text-amber-400 border border-amber-800/60 rounded-[8px] text-xs font-mono">
                  <Clock className="h-3 w-3 mr-1" />
                  DRAFT (TC-FIN-01)
                </Badge>
              )}
              {quotation.status === 'ISSUED' && (
                <Badge className="bg-emerald-950/40 text-emerald-400 border border-emerald-800/60 rounded-[8px] text-xs font-mono">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  ISSUED (Sah)
                </Badge>
              )}
              {quotation.status === 'ACCEPTED' && (
                <Badge className="bg-blue-950/40 text-blue-400 border border-blue-800/60 rounded-[8px] text-xs font-mono">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  ACCEPTED (Dipesan)
                </Badge>
              )}
              {quotation.status === 'REJECTED' && (
                <Badge className="bg-rose-950/40 text-rose-400 border border-rose-800/60 rounded-[8px] text-xs font-mono">
                  <XCircle className="h-3 w-3 mr-1" />
                  REJECTED
                </Badge>
              )}
              {quotation.status === 'EXPIRED' && (
                <Badge variant="outline" className="rounded-[8px] text-xs font-mono">
                  EXPIRED
                </Badge>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Banner Tata Kelola Diskon */}
        {isHighDiscount ? (
          <div className="p-3.5 rounded-[14px] bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 my-1 text-xs">
            <ShieldAlert className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <span className="font-bold text-amber-700 dark:text-amber-300">
                Otorisasi Diskon Manajerial (TC-FIN-01)
              </span>
              <p className="text-muted-foreground text-[11px] leading-relaxed">
                Diskon sebesar {formatCurrency(quotation.discountAmount)} melebihi batas reguler Rp 5.000.000. Dokumen memerlukan persetujuan Sales Manager sebelum dapat dicetak resmi.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-[12px] bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 my-1 text-xs text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Diskon dalam ambang batas aman staf sales (&le; Rp 5.000.000) - Terbit otomatis.</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-2 text-xs">
          {/* Identitas Prospek & Pelanggan */}
          <div className="p-4 rounded-[16px] bg-muted/40 border border-border/80 space-y-2.5">
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <User className="h-4 w-4 text-primary" />
              <span>Informasi Calon Pembeli</span>
            </div>
            <div className="space-y-1 text-muted-foreground">
              <div className="flex justify-between">
                <span>Nama:</span>
                <span className="font-semibold text-foreground">
                  {quotation.lead?.customer?.fullName || '-'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>No. Telepon / WA:</span>
                <span className="font-mono text-foreground">
                  {quotation.lead?.customer?.phone || '-'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Email:</span>
                <span>{quotation.lead?.customer?.email || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span>Sales Pendamping:</span>
                <span className="text-foreground">
                  {quotation.lead?.assignedSales?.fullName || 'Sales Showroom'}
                </span>
              </div>
            </div>
          </div>

          {/* Unit Kendaraan Pilihan */}
          <div className="p-4 rounded-[16px] bg-muted/40 border border-border/80 space-y-2.5">
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <Car className="h-4 w-4 text-primary" />
              <span>Unit Kendaraan Showroom</span>
            </div>
            <div className="space-y-1 text-muted-foreground">
              <div className="flex justify-between">
                <span>Unit:</span>
                <span className="font-semibold text-foreground text-right">
                  {quotation.vehicle?.brand} {quotation.vehicle?.model} {quotation.vehicle?.variant}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tahun Pembuatan:</span>
                <span className="font-mono text-foreground">
                  {quotation.vehicle?.manufactureYear || '-'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Warna Eksterior:</span>
                <span className="text-foreground">{quotation.vehicle?.color || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span>Status Stok Fisik:</span>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {quotation.vehicle?.status || 'AVAILABLE'}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Struktur Finansial & Kalkulasi Harga Bersih */}
        <div className="p-4 rounded-[16px] bg-card border border-border space-y-2.5 my-2 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-foreground uppercase tracking-wider text-[11px] border-b pb-2">
            <DollarSign className="h-4 w-4 text-emerald-500" />
            <span>Kalkulasi Struktur Harga OTR</span>
          </div>

          <div className="flex justify-between text-muted-foreground">
            <span>Harga Dasar Kendaraan (OTR)</span>
            <span className="font-mono font-bold text-foreground">
              {formatCurrency(quotation.vehiclePrice)}
            </span>
          </div>

          <div className="flex justify-between text-amber-500 font-medium">
            <span>Potongan Diskon Khusus</span>
            <span className="font-mono font-bold">
              - {formatCurrency(quotation.discountAmount)}
            </span>
          </div>

          {Number(quotation.estimatedTradeIn) > 0 && (
            <div className="flex justify-between text-emerald-500 font-medium">
              <span>Estimasi Alokasi Mobil Lama (Trade-In)</span>
              <span className="font-mono font-bold">
                - {formatCurrency(quotation.estimatedTradeIn)}
              </span>
            </div>
          )}

          <div className="flex justify-between pt-2.5 border-t font-black text-foreground text-sm">
            <span>Harga Penawaran Bersih (Net OTR)</span>
            <span className="font-mono text-base text-primary">
              {formatCurrency(quotation.netQuotation)}
            </span>
          </div>
        </div>

        {/* Catatan Dokumen */}
        {quotation.notes && (
          <div className="p-3 rounded-[12px] bg-muted/30 border border-border/60 text-xs">
            <span className="font-bold text-muted-foreground block mb-1">Catatan Tambahan / Approval History:</span>
            <p className="whitespace-pre-line text-foreground/90 font-mono text-[11px]">
              {quotation.notes}
            </p>
          </div>
        )}

        <DialogFooter className="pt-3 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handlePrint}
            className="rounded-[12px] text-xs"
          >
            <Printer className="h-4 w-4 mr-1.5" />
            Cetak Pratinjau
          </Button>

          {quotation.status === 'DRAFT' && isManagerOrAdmin && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => rejectMutation.mutate()}
              disabled={rejectMutation.isPending}
              className="rounded-[12px] text-xs"
            >
              <AlertOctagon className="h-4 w-4 mr-1.5" />
              Tolak Diskon
            </Button>
          )}

          {quotation.status === 'ISSUED' && onProceedBooking && (
            <Button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onProceedBooking(quotation);
              }}
              className="rounded-[12px] text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow"
            >
              <CheckCircle2 className="h-4 w-4 mr-1.5" />
              Lanjut ke Booking Unit
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-[12px] text-xs"
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
