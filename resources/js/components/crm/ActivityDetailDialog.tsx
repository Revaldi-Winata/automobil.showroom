import React from 'react';
import { CalendarCheck, CheckCircle2 } from 'lucide-react';
import type { CrmFollowUp } from '../../types/crm';
import { formatActivityDateTime, getFollowUpDueStatus, getFollowUpMethodMeta } from '../../utils/followUpMeta';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';

interface ActivityDetailDialogProps {
  activity: CrmFollowUp | null;
  canMutate: boolean;
  language: string;
  onClose: () => void;
  onCompleteRequest: (activity: CrmFollowUp) => void;
}

export const ActivityDetailDialog: React.FC<ActivityDetailDialogProps> = ({
  activity,
  canMutate,
  language,
  onClose,
  onCompleteRequest,
}) => {
  if (!activity) return null;

  const methodMeta = getFollowUpMethodMeta(activity.method || activity.followUpMethod);
  const dueStatus = getFollowUpDueStatus(activity.scheduledDate, activity.isCompleted);
  const vehicle = activity.lead?.interestedVehicle;
  const vehicleLabel = [
    vehicle?.variant?.model?.brand?.name,
    vehicle?.variant?.model?.name,
    vehicle?.variant?.name,
    vehicle?.manufactureYear,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Dialog open={Boolean(activity)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Detail Jadwal Kontak</span>
          </DialogTitle>
          <DialogDescription>Rincian agenda tindak lanjut prospek showroom.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={methodMeta.variant}>{methodMeta.label}</Badge>
            <Badge variant={dueStatus.variant}>{dueStatus.label}</Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-stone-200 p-3">
            <div>
              <p className="text-xs text-muted-foreground">Pelanggan</p>
              <p className="font-medium text-foreground">{activity.lead?.customer?.fullName || 'Tamu Showroom'}</p>
              <p className="text-xs font-mono tabular-nums text-muted-foreground">{activity.lead?.customer?.phone || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Sales Penanggung Jawab</p>
              <p className="font-medium text-foreground">{activity.salesStaff?.fullName || '-'}</p>
              <p className="text-xs font-mono tabular-nums text-muted-foreground">{formatActivityDateTime(activity.scheduledDate, language)}</p>
            </div>
            {vehicleLabel && (
              <div className="sm:col-span-2 pt-1 border-t border-stone-100">
                <p className="text-xs text-muted-foreground">Unit Diminati</p>
                <p className="font-medium text-foreground">{vehicleLabel}</p>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Rencana Pembahasan</p>
            <p className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-foreground whitespace-pre-wrap">{activity.notes}</p>
          </div>

          {activity.isCompleted && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
              <AlertTitle>Hasil Tindak Lanjut</AlertTitle>
              <AlertDescription className="space-y-1">
                <p className="whitespace-pre-wrap">{activity.outcomeStatus || activity.outcome || 'Tindak lanjut telah selesai.'}</p>
                {activity.actualDate && (
                  <p className="text-xs text-muted-foreground font-mono tabular-nums">
                    Diselesaikan: {formatActivityDateTime(activity.actualDate, language)}
                  </p>
                )}
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Tutup
          </Button>
          {!activity.isCompleted && canMutate && (
            <Button
              type="button"
              onClick={() => {
                onClose();
                onCompleteRequest(activity);
              }}
            >
              Selesaikan Jadwal
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
