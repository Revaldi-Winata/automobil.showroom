import React, { useState } from 'react';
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
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import {
  FileText,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  User,
  Car,
  DollarSign,
  Loader2,
} from 'lucide-react';

export interface QuotationDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: QuotationItem | null;
  onProceedBooking?: (quotation: QuotationItem) => void;
}

/**
 * Komponen Modal Tunggal Rincian, Persetujuan, Penolakan, dan Cetak Surat Penawaran.
 * Menggabungkan fungsi ApproveQuotationModal dan ViewQuotationModal sesuai PRD G-02.
 */
export const QuotationDetailModal: React.FC<QuotationDetailModalProps> = ({
  open,
  onOpenChange,
  quotation,
  onProceedBooking,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const { role } = useAuth();
  const queryClient = useQueryClient();

  const [managerNotes, setManagerNotes] = useState<string>('');
  const [rejectError, setRejectError] = useState<string>('');

  const isManagerOrAdmin = role === 'SALES_MANAGER' || role === 'ADMIN';

  const approveMutation = useMutation({
    mutationFn: async () => {
      if (!quotation) return;
      return salesApi.approveQuotation(quotation.id, managerNotes.trim() || undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['quotations-list'] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success(t('sales.approveSuccess') || 'Surat penawaran berhasil disetujui.');
      setManagerNotes('');
      setRejectError('');
      onOpenChange(false);
    },
    onError: (err: any) => {
      const errorMsg =
        err?.response?.data?.message || err?.message || t('common.error') || 'Gagal menyetujui penawaran';
      toast.error(errorMsg);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async () => {
      if (!quotation) return;
      const notes = managerNotes.trim();
      if (!notes || notes.length < 5) {
        throw new Error('Alasan penolakan wajib diisi minimal 5 karakter.');
      }
      return salesApi.rejectQuotation(quotation.id, notes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['quotations-list'] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success('Surat penawaran ditolak.');
      setManagerNotes('');
      setRejectError('');
      onOpenChange(false);
    },
    onError: (err: any) => {
      const errorMsg =
        err?.response?.data?.message || err?.message || t('common.error') || 'Gagal menolak penawaran';
      toast.error(errorMsg);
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

  const handleRejectClick = () => {
    const trimmed = managerNotes.trim();
    if (!trimmed || trimmed.length < 5) {
      setRejectError('Alasan penolakan wajib diisi minimal 5 karakter.');
      return;
    }
    setRejectError('');
    rejectMutation.mutate();
  };

  const handleApproveClick = () => {
    setRejectError('');
    approveMutation.mutate();
  };

  const vehicleObj = quotation.vehicle as any;
  const brandName = typeof vehicleObj?.brand === 'object' ? vehicleObj?.brand?.name : vehicleObj?.brand;
  const modelName = typeof vehicleObj?.model === 'object' ? vehicleObj?.model?.name : vehicleObj?.model;
  const variantName = typeof vehicleObj?.variant === 'object' ? vehicleObj?.variant?.name : vehicleObj?.variant;
  const vehicleFullName = `${brandName || ''} ${modelName || ''} ${variantName || ''}`.trim() || '-';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        {/* Style khusus cetak A4 portrait */}
        <style>{`
              @media print {
                body * {
                  visibility: hidden !important;
                }
                #quotation-printable-area, #quotation-printable-area * {
                  visibility: visible !important;
                }
                #quotation-printable-area {
                  position: absolute !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100% !important;
                  margin: 0 !important;
                  padding: 24px !important;
                  background: white !important;
                  color: black !important;
                }
                @page {
                  size: A4 portrait;
                  margin: 12mm;
                }
              }
        `}</style>

        <div id="quotation-printable-area" className="space-y-4 print:p-8 print:w-[210mm] print:min-h-[297mm] print:bg-white print:text-black print:[color-adjust:exact]">
          {/* Header Modal / Surat */}
          <DialogHeader className="space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <DialogTitle className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-flush-orange-600 print:text-black" strokeWidth={1.75} />
                  <span>Surat Penawaran #{quotation.quotationNumber}</span>
                </DialogTitle>
                <DialogDescription className="print:text-black tabular-nums">
                  Diterbitkan: {formatDate(quotation.createdAt)} • Berlaku hingga: {formatDate(quotation.validUntil)}
                </DialogDescription>
              </div>

              <div className="flex items-center gap-2">
                {quotation.status === 'DRAFT' && (
                  <Badge variant="warning">
                    <Clock className="h-3 w-3 mr-1" strokeWidth={1.75} />
                    Menunggu Persetujuan
                  </Badge>
                )}
                {quotation.status === 'ISSUED' && (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3 mr-1" strokeWidth={1.75} />
                    Resmi Terbit
                  </Badge>
                )}
                {quotation.status === 'ACCEPTED' && (
                  <Badge variant="info">
                    <CheckCircle2 className="h-3 w-3 mr-1" strokeWidth={1.75} />
                    Disetujui &amp; Booking
                  </Badge>
                )}
                {quotation.status === 'REJECTED' && (
                  <Badge variant="destructive">
                    <XCircle className="h-3 w-3 mr-1" strokeWidth={1.75} />
                    Ditolak
                  </Badge>
                )}
                {quotation.status === 'EXPIRED' && (
                  <Badge variant="secondary">
                    Kedaluwarsa
                  </Badge>
                )}
              </div>
            </div>
          </DialogHeader>

          {/* Banner Otorisasi Diskon TC-FIN-01 (Screen only) */}
          <div className="print:hidden">
            {isHighDiscount ? (
              <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs">
                <ShieldAlert className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" strokeWidth={1.75} />
                <div className="space-y-1">
                  <span className="font-semibold text-amber-800">
                    Otorisasi Diskon Manajerial
                  </span>
                  <p className="text-muted-foreground leading-relaxed tabular-nums">
                    Diskon sebesar {formatCurrency(quotation.discountAmount)} melebihi batas reguler Rp 5.000.000. Memerlukan persetujuan Sales Manager.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" strokeWidth={1.75} />
                <span>Diskon dalam ambang batas staf sales (&le; Rp 5.000.000) — Terbit otomatis.</span>
              </div>
            )}
          </div>

          {/* Section 1 & 2: Identitas Prospek & Kendaraan */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Identitas Prospek & Pelanggan */}
            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2.5 print:border-black print:bg-transparent">
              <div className="flex items-center gap-1.5 font-semibold text-foreground print:text-black">
                <User className="h-4 w-4 text-flush-orange-600 print:text-black" strokeWidth={1.75} />
                <span>Informasi Calon Pembeli</span>
              </div>
              <div className="space-y-1.5 text-muted-foreground print:text-black">
                <div className="flex justify-between gap-2">
                  <span>Nama:</span>
                  <span className="font-medium text-foreground print:text-black text-right">
                    {quotation.lead?.customer?.fullName || '-'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>No. Telepon / WA:</span>
                  <span className="font-mono tabular-nums text-foreground print:text-black">
                    {quotation.lead?.customer?.phone || '-'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Sales Penanggung Jawab:</span>
                  <span className="text-foreground print:text-black text-right">
                    {quotation.lead?.assignedSales?.fullName || 'Sales Showroom'}
                  </span>
                </div>
              </div>
            </div>

            {/* Unit Kendaraan Pilihan */}
            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2.5 print:border-black print:bg-transparent">
              <div className="flex items-center gap-1.5 font-semibold text-foreground print:text-black">
                <Car className="h-4 w-4 text-flush-orange-600 print:text-black" strokeWidth={1.75} />
                <span>Unit Kendaraan Showroom</span>
              </div>
              <div className="space-y-1.5 text-muted-foreground print:text-black">
                <div className="flex justify-between gap-2">
                  <span>Unit:</span>
                  <span className="font-medium text-foreground text-right print:text-black">
                    {vehicleFullName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Tahun Pembuatan:</span>
                  <span className="font-mono tabular-nums text-foreground print:text-black">
                    {vehicleObj?.manufactureYear || vehicleObj?.year || '-'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Warna:</span>
                  <span className="text-foreground print:text-black">
                    {vehicleObj?.color || '-'}
                  </span>
                </div>
                {vehicleObj?.vin && (
                  <div className="flex justify-between gap-2">
                    <span>VIN / Rangka:</span>
                    <span className="font-mono text-xs text-foreground print:text-black">
                      {vehicleObj.vin}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Struktur Finansial & Kalkulasi Harga Bersih */}
          <div className="p-4 rounded-xl bg-card border border-border space-y-2.5 text-xs print:border-black">
            <div className="flex items-center gap-1.5 font-semibold text-foreground border-b border-border pb-2 print:text-black print:border-black">
              <DollarSign className="h-4 w-4 text-flush-orange-600 print:text-black" strokeWidth={1.75} />
              <span>Rincian Finansial &amp; Struktur Harga OTR</span>
            </div>

            <div className="flex justify-between text-muted-foreground print:text-black">
              <span>Harga Dasar Kendaraan (OTR)</span>
              <span className="font-mono font-semibold tabular-nums text-foreground print:text-black">
                {formatCurrency(quotation.vehiclePrice)}
              </span>
            </div>

            <div className="flex justify-between text-amber-700 font-medium print:text-black">
              <span>Potongan Diskon Khusus</span>
              <span className="font-mono font-semibold tabular-nums">
                - {formatCurrency(quotation.discountAmount)}
              </span>
            </div>

            {Number(quotation.estimatedTradeIn) > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium print:text-black">
                <span>Estimasi Tukar Tambah (Trade-In)</span>
                <span className="font-mono font-semibold tabular-nums">
                  - {formatCurrency(quotation.estimatedTradeIn)}
                </span>
              </div>
            )}

            <div className="flex justify-between items-center pt-2.5 border-t border-border font-semibold text-foreground text-sm print:border-black print:text-black">
              <span>Harga Penawaran Bersih</span>
              <span className="font-mono text-base font-semibold tabular-nums text-flush-orange-700 print:text-black">
                {formatCurrency(quotation.netQuotation)}
              </span>
            </div>
          </div>

          {/* Section 4: Catatan & Masa Berlaku */}
          {quotation.notes && (
            <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-xs print:border-black">
              <span className="font-semibold text-muted-foreground block mb-1 print:text-black">
                Catatan Tambahan / Riwayat Persetujuan:
              </span>
              <p className="whitespace-pre-line text-foreground font-mono text-xs print:text-black">
                {quotation.notes}
              </p>
            </div>
          )}

          {/* Section 5: Panel Manajerial (Hanya jika DRAFT dan Role Manager/Admin) */}
          {quotation.status === 'DRAFT' && isManagerOrAdmin && (
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 space-y-3 print:hidden">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-700" strokeWidth={1.75} />
                <span className="text-xs font-semibold text-foreground">
                  Panel Persetujuan Diskon Manajer
                </span>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="manager-notes">
                  Catatan Persetujuan / Alasan Penolakan
                </Label>
                <Textarea
                  id="manager-notes"
                  value={managerNotes}
                  onChange={(e) => {
                    setManagerNotes(e.target.value);
                    if (rejectError && e.target.value.trim().length >= 5) {
                      setRejectError('');
                    }
                  }}
                  placeholder="Masukkan catatan persetujuan (opsional) atau alasan penolakan (wajib minimal 5 karakter)..."
                  className={rejectError ? 'border-destructive focus-visible:ring-destructive' : ''}
                  rows={3}
                />
                {rejectError && (
                  <p className="text-xs text-destructive font-medium">
                    {rejectError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleRejectClick}
                  disabled={rejectMutation.isPending || approveMutation.isPending}
                >
                  {rejectMutation.isPending && (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
                  )}
                  Tolak Penawaran
                </Button>
                <Button
                  type="button"
                  onClick={handleApproveClick}
                  disabled={approveMutation.isPending || rejectMutation.isPending}
                >
                  {approveMutation.isPending && (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
                  )}
                  Setujui Penawaran
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Aksi Modal (Print:hidden) */}
        <DialogFooter className="pt-3 gap-2 print:hidden border-t border-border mt-2">
          <Button
            type="button"
            variant="outline"
            onClick={handlePrint}
          >
            Cetak Surat Penawaran
          </Button>

          {/* Section 6: Aksi Konversi ke Booking Unit */}
          {quotation.status === 'ISSUED' && onProceedBooking && (
            <Button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onProceedBooking(quotation);
              }}
            >
              Lanjut ke Booking Unit
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
