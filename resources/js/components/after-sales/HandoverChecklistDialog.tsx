import React, { useEffect, useState } from 'react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Checkbox } from '../ui/checkbox';
import { FileCheck, Loader2 } from 'lucide-react';
import { formatVehicleLabel } from '../../utils/formatters';
import {
  ChecklistKey, HANDOVER_CHECKLIST_ITEMS, INITIAL_CHECKLIST, VehicleHandoverDTO,
} from './afterSalesConstants';

interface HandoverChecklistDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  handover: VehicleHandoverDTO | null;
  isPending: boolean;
  onSubmit: (id: number, payload: { checklist: Record<ChecklistKey, boolean>; notes?: string }) => void;
}

export const HandoverChecklistDialog: React.FC<HandoverChecklistDialogProps> = ({
  open, onOpenChange, handover, isPending, onSubmit,
}) => {
  const [checklist, setChecklist] = useState<Record<ChecklistKey, boolean>>({ ...INITIAL_CHECKLIST });
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open) {
      setChecklist({ ...INITIAL_CHECKLIST });
      setNotes(handover?.notes || '');
    }
  }, [open, handover]);

  const checkedCount = HANDOVER_CHECKLIST_ITEMS.filter((item) => checklist[item.key]).length;
  const allChecked = checkedCount === HANDOVER_CHECKLIST_ITEMS.length;

  const toggleItem = (key: ChecklistKey) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handover || !allChecked) return;
    onSubmit(handover.id, {
      checklist,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileCheck className="h-4 w-4 text-flush-orange-600" />
            <span>Checklist Inspeksi 10-Titik BASTK</span>
          </DialogTitle>
          <DialogDescription>
            {handover?.salesOrder?.orderNumber} — {handover?.salesOrder?.customer?.fullName || '-'} ({formatVehicleLabel(handover?.vehicle)}). Seluruh 10 titik wajib terverifikasi ({checkedCount}/10).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            {HANDOVER_CHECKLIST_ITEMS.map((item, idx) => {
              const isChecked = checklist[item.key];
              return (
                <label
                  key={item.key}
                  className={`flex items-start gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                    isChecked
                      ? 'bg-accent border-flush-orange-200 text-accent-foreground'
                      : 'bg-background border-border hover:bg-muted/50'
                  }`}
                >
                  <Checkbox
                    checked={isChecked}
                    onCheckedChange={() => toggleItem(item.key)}
                    className="mt-0.5"
                  />
                  <span className="text-xs leading-relaxed">
                    <span className="font-mono font-medium mr-1.5">{idx + 1}.</span>
                    {item.inspectionLabel}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Catatan Serah Terima (Opsional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={1000}
              rows={2}
              placeholder="Catatan tambahan saat serah terima unit..."
              className="text-xs"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Batal
            </Button>
            <Button type="submit" disabled={!allChecked || isPending}>
              {isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Terbitkan BASTK & Sertifikat Garansi
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
