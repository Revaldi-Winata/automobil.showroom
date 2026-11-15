import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { testDriveApi } from '../../services/api';
import { TestDriveItem } from '../../types/sales';
import { useToast } from '../../context/ToastContext';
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
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Car, Play, ShieldAlert, Loader2 } from 'lucide-react';

interface StartTestDriveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  testDrive: TestDriveItem | null;
}

export const StartTestDriveModal: React.FC<StartTestDriveModalProps> = ({
  open,
  onOpenChange,
  testDrive,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [startOdometer, setStartOdometer] = useState<string>('');
  const [preInspectionNotes, setPreInspectionNotes] = useState<string>('');

  const startMutation = useMutation({
    mutationFn: async () => {
      if (!testDrive) return;
      if (!startOdometer.trim()) {
        throw new Error('KM Odometer awal wajib dicatat sebelum mobil keluar.');
      }
      return testDriveApi.startTestDriveSession(testDrive.id, {
        startOdometer: Number(startOdometer),
        preInspectionNotes: preInspectionNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-drives'] });
      toast.success('Sesi uji kendara dimulai! Status unit kini Sedang Berjalan.');
      setStartOdometer('');
      setPreInspectionNotes('');
      onOpenChange(false);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Gagal memulai sesi uji kendara.');
    },
  });

  if (!testDrive) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-white border border-zinc-200/80 rounded-[14px] shadow-2xl p-6">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[10px] bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
              <Play className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold font-heading text-zinc-900">
                Mulai Sesi Uji Kendara
              </DialogTitle>
              <DialogDescription className="text-xs text-zinc-500">
                Pemeriksaan fisik awal dan pencatatan KM sebelum armada keluar showroom
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Ringkasan Unit & Driver */}
        <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs space-y-1 my-1">
          <div className="flex justify-between">
            <span className="text-zinc-500">Pengemudi:</span>
            <span className="font-semibold text-zinc-900">{testDrive.customer?.fullName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500">Unit Mobil:</span>
            <span className="font-semibold text-zinc-900 font-mono">
              {testDrive.vehicle?.variant?.model?.brand?.name} {testDrive.vehicle?.variant?.model?.name} ({testDrive.vehicle?.plateNumber || 'Display'})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500">SIM A Terverifikasi:</span>
            <span className="font-mono text-emerald-600 font-semibold">{testDrive.driverLicenseNo || '-'}</span>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            startMutation.mutate();
          }}
          className="space-y-3.5 pt-2"
        >
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-zinc-900">
              KM Odometer Awal (Spidometer) <span className="text-rose-500">*</span>
            </Label>
            <Input
              type="number"
              required
              placeholder="Contoh: 42100"
              value={startOdometer}
              onChange={(e) => setStartOdometer(e.target.value)}
              className="font-mono text-xs rounded-lg h-9"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold text-zinc-900">
              Catatan Kondisi Awal & Bensin:
            </Label>
            <Textarea
              rows={2}
              placeholder="Contoh: Bensin 1/2 tangki, ada baret halus bawaan di pintu kiri."
              value={preInspectionNotes}
              onChange={(e) => setPreInspectionNotes(e.target.value)}
              className="text-xs rounded-lg"
            />
          </div>

          <DialogFooter className="pt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="rounded-lg text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={startMutation.isPending}
              className="rounded-lg text-xs bg-blue-600 hover:bg-blue-700 text-white"
            >
              {startMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : <Play className="w-3.5 h-3.5 mr-1" />}
              Mulai Uji Kendara
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

