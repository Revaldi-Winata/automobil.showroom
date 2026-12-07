import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { workshopApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { MechanicItem, WorkOrderItem } from '../../types/workshop';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Check, Wrench } from 'lucide-react';

interface ReassignMechanicDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrder: WorkOrderItem | null;
  activeMechanics: MechanicItem[];
  onSuccess?: () => void;
}

export const ReassignMechanicDialog: React.FC<ReassignMechanicDialogProps> = ({
  open,
  onOpenChange,
  workOrder,
  activeMechanics,
  onSuccess,
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [targetMechanicIds, setTargetMechanicIds] = useState<number[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open && workOrder) {
      const currentIds =
        Array.isArray(workOrder.mechanics) && workOrder.mechanics.length > 0
          ? workOrder.mechanics.map((m) => m.id)
          : workOrder.mechanic_id
            ? [workOrder.mechanic_id]
            : [];
      setTargetMechanicIds(currentIds);
      setValidationError(null);
    }
  }, [open, workOrder]);

  const reassignMutation = useMutation({
    mutationFn: ({ id, mechanicIds }: { id: number; mechanicIds: number[] }) =>
      workshopApi.assignMechanic(id, { mechanicIds }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
      if (workOrder?.id) {
        queryClient.invalidateQueries({ queryKey: ['workshop-order-detail', workOrder.id] });
      }
      queryClient.invalidateQueries({ queryKey: ['workshop-mechanics-list'] });
      queryClient.invalidateQueries({ queryKey: ['mechanics-list'] });
      onOpenChange(false);
      toast.success(res?.message || 'Mekanik berhasil ditugaskan.', 'Mekanik Diperbarui');
      onSuccess?.();
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || 'Gagal menugaskan mekanik.';
      setValidationError(msg);
      toast.error(msg, 'Gagal');
    },
  });

  const toggleMechanic = (mechId: number) => {
    setValidationError(null);
    setTargetMechanicIds((prev) =>
      prev.includes(mechId) ? prev.filter((id) => id !== mechId) : [...prev, mechId]
    );
  };

  const handleSave = () => {
    if (!workOrder) return;
    if (targetMechanicIds.length === 0) {
      setValidationError('Mohon pilih minimal 1 teknisi mekanik.');
      return;
    }
    reassignMutation.mutate({ id: workOrder.id, mechanicIds: targetMechanicIds });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md font-sans">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Wrench className="w-4 h-4 text-primary" />
            Pilih Mekanik SPK
          </DialogTitle>
          <DialogDescription className="text-xs">
            Pilih 1 atau lebih teknisi mekanik untuk SPK #{workOrder?.order_number}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-2">
          <div className="border border-border max-h-60 overflow-y-auto divide-y divide-border/50">
            {activeMechanics.map((m) => {
              const checked = targetMechanicIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMechanic(m.id)}
                  className={`w-full px-3 py-2.5 flex items-center justify-between text-left text-xs transition-colors ${
                    checked ? 'bg-primary/5 font-semibold' : 'hover:bg-muted/30'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center ${
                        checked ? 'bg-primary text-primary-foreground' : 'border border-border bg-background'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <div>
                      <div className="text-foreground">{m.name}</div>
                      <div className="text-[10px] text-muted-foreground">{m.specialization}</div>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-[10px] ${
                      m.status === 'AVAILABLE'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-blue-200 bg-blue-50 text-blue-700'
                    }`}
                  >
                    {m.status === 'AVAILABLE' ? 'Tersedia' : 'Bertugas'}
                  </Badge>
                </button>
              );
            })}
          </div>
          {validationError && (
            <p className="text-[11px] text-destructive font-medium">{validationError}</p>
          )}
          <div className="text-[11px] text-muted-foreground">
            {targetMechanicIds.length} mekanik dipilih
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={targetMechanicIds.length === 0 || reassignMutation.isPending}
            onClick={handleSave}
          >
            {reassignMutation.isPending ? 'Menyimpan...' : 'Simpan Mekanik'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
