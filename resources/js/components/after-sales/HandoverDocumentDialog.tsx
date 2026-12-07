import React, { useEffect, useMemo } from 'react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { AlertCircle, CheckCircle2, FileText } from 'lucide-react';
import { formatDate, formatVehicleLabel } from '../../utils/formatters';
import { HANDOVER_CHECKLIST_ITEMS, VehicleHandoverDTO } from './afterSalesConstants';

interface HandoverDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  handover: VehicleHandoverDTO | null;
  autoPrint: boolean;
}

export const HandoverDocumentDialog: React.FC<HandoverDocumentDialogProps> = ({
  open, onOpenChange, handover, autoPrint,
}) => {
  const parsedChecklist = useMemo<Record<string, boolean>>(() => {
    if (!handover?.checklistDocument) return {};
    try {
      const parsed = JSON.parse(handover.checklistDocument);
      return typeof parsed === 'object' && parsed !== null ? parsed : {};
    } catch {
      return {};
    }
  }, [handover?.checklistDocument]);

  useEffect(() => {
    if (open && autoPrint && handover) {
      const timer = window.setTimeout(() => window.print(), 250);
      return () => window.clearTimeout(timer);
    }
  }, [open, autoPrint, handover]);

  if (!handover) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-flush-orange-600" />
            <span>Dokumen Resmi BASTK</span>
          </DialogTitle>
          <DialogDescription>
            Berita Acara Serah Terima Kendaraan — {handover.salesOrder?.orderNumber || `#${handover.salesOrderId}`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg border border-border bg-stone-50">
            <div>
              <p className="text-muted-foreground">Pelanggan</p>
              <p className="font-semibold text-foreground">{handover.salesOrder?.customer?.fullName || '-'}</p>
              <p className="text-muted-foreground">{handover.salesOrder?.customer?.phone || '-'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Unit Kendaraan</p>
              <p className="font-semibold text-foreground">{formatVehicleLabel(handover.vehicle)}</p>
              <p className="font-mono text-muted-foreground">VIN: {handover.vehicle?.vin || '-'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Tanggal Penyerahan Aktual</p>
              <p className="font-mono font-medium text-foreground">
                {formatDate(handover.actualHandoverDate || handover.scheduledDate)}
              </p>
            </div>
            <div className="flex flex-col items-start gap-1">
              <p className="text-muted-foreground">Status Verifikasi</p>
              <Badge variant="success">Selesai & Terkunci</Badge>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-foreground">Hasil Inspeksi 10-Titik</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {HANDOVER_CHECKLIST_ITEMS.map((item) => {
                const passed = parsedChecklist[item.key] === true;
                return (
                  <div
                    key={item.key}
                    className={`flex items-center gap-2 p-2 rounded-lg border ${
                      passed ? 'bg-accent border-flush-orange-200' : 'bg-stone-50 border-stone-200'
                    }`}
                  >
                    {passed ? (
                      <CheckCircle2 className="h-4 w-4 text-flush-orange-600 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-muted-foreground shrink-0" />
                    )}
                    <span className="text-xs text-foreground">{item.docLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {handover.notes && (
            <div className="p-3 rounded-lg border border-border bg-background">
              <p className="text-muted-foreground mb-1">Catatan Serah Terima</p>
              <p className="text-foreground">{handover.notes}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
          <Button type="button" onClick={() => window.print()}>
            Cetak Dokumen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
