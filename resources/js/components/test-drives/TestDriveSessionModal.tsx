import React, { useState, useEffect } from 'react';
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
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Checkbox } from '../ui/checkbox';
import { NumericInput } from '../ui/numeric-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Play, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';

export type BridgeTransactionType = 'booking_fee' | 'quotation' | 'spk';

export interface TestDriveSessionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'start' | 'complete';
  testDrive: TestDriveItem | null;
  onCompleteSuccess?: (testDrive: TestDriveItem, bridgeType?: BridgeTransactionType) => void;
}

export const TestDriveSessionModal: React.FC<TestDriveSessionModalProps> = ({
  open,
  onOpenChange,
  mode,
  testDrive,
  onCompleteSuccess,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isStart = mode === 'start';

  // State Start
  const [startOdometer, setStartOdometer] = useState<string>('');
  const [preInspectionNotes, setPreInspectionNotes] = useState<string>('');

  // State Complete
  const [endOdometer, setEndOdometer] = useState<string>('');
  const [postConditionStatus, setPostConditionStatus] = useState<'AMAN_NORMAL' | 'BARET_RINGAN' | 'INSIDEN_RUSAK'>('AMAN_NORMAL');
  const [incidentNotes, setIncidentNotes] = useState<string>('');
  const [customerFeedback, setCustomerFeedback] = useState<string>('');
  const [salesNotes, setSalesNotes] = useState<string>('');
  const [bridgeToTransaction, setBridgeToTransaction] = useState<boolean>(false);
  const [bridgeType, setBridgeType] = useState<BridgeTransactionType>('booking_fee');

  useEffect(() => {
    if (open && testDrive) {
      if (isStart) {
        setStartOdometer(testDrive.startOdometer ? String(testDrive.startOdometer) : String((testDrive.vehicle as any)?.odometer || ''));
        setPreInspectionNotes(testDrive.preInspectionNotes || '');
      } else {
        setEndOdometer(testDrive.endOdometer ? String(testDrive.endOdometer) : '');
        setPostConditionStatus((testDrive.postConditionStatus as any) || 'AMAN_NORMAL');
        setIncidentNotes(testDrive.incidentNotes || '');
        setCustomerFeedback(testDrive.customerFeedback || '');
        setSalesNotes(testDrive.salesNotes || '');
        setBridgeToTransaction(false);
        setBridgeType('booking_fee');
      }
    }
  }, [open, isStart, testDrive]);

  const sessionMutation = useMutation({
    mutationFn: async () => {
      if (!testDrive) return;

      if (isStart) {
        const odo = Number(startOdometer);
        if (isNaN(odo) || odo < 0) throw new Error('KM Odometer awal wajib berupa angka non-negatif.');
        return testDriveApi.startTestDriveSession(testDrive.id, {
          startOdometer: odo,
          preInspectionNotes: preInspectionNotes.trim() || undefined,
        });
      }

      const odoEnd = Number(endOdometer);
      if (isNaN(odoEnd) || odoEnd < 0) throw new Error('KM Odometer akhir wajib diisi.');
      const startOdo = testDrive.startOdometer ?? 0;
      if (odoEnd < startOdo) {
        throw new Error(`KM Akhir (${odoEnd}) tidak boleh lebih kecil dari KM Awal (${startOdo}).`);
      }

      return testDriveApi.completeTestDriveSession(testDrive.id, {
        endOdometer: odoEnd,
        postConditionStatus,
        incidentNotes: postConditionStatus !== 'AMAN_NORMAL' ? incidentNotes.trim() || undefined : undefined,
        customerFeedback: customerFeedback.trim() || undefined,
        salesNotes: salesNotes.trim() || undefined,
      });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['test-drives'] });
      if (isStart) {
        toast.success('Sesi test drive resmi dimulai! Status unit kini Sedang Berjalan.');
        onOpenChange(false);
      } else {
        toast.success('Sesi test drive selesai dievaluasi.');
        onOpenChange(false);
        const updatedItem = data?.data || testDrive;
        if (onCompleteSuccess && updatedItem) {
          onCompleteSuccess(updatedItem, bridgeToTransaction ? bridgeType : undefined);
        }
      }
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || err?.message || 'Terjadi kesalahan sistem.';
      toast.error(msg);
    },
  });

  if (!testDrive) return null;

  const isSubmitDisabled = isStart
    ? sessionMutation.isPending || startOdometer.trim() === '' || Number(startOdometer) < 0
    : sessionMutation.isPending ||
      endOdometer.trim() === '' ||
      Number(endOdometer) < (testDrive.startOdometer ?? 0) ||
      (postConditionStatus !== 'AMAN_NORMAL' && !incidentNotes.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isStart ? (
              <Play className="h-4 w-4 text-primary" strokeWidth={1.75} />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
            )}
            {isStart ? 'Mulai Sesi Test Drive' : 'Selesaikan Sesi Test Drive'}
          </DialogTitle>
          <DialogDescription>
            {isStart
              ? 'Catat KM awal dan pra-inspeksi sebelum unit keluar showroom.'
              : 'Catat KM akhir, kondisi fisik, dan evaluasi hasil pengujian.'}
          </DialogDescription>
        </DialogHeader>

        <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-xs space-y-1.5">
          <div className="flex justify-between gap-2">
            <span className="text-muted-foreground">Pengemudi:</span>
            <span className="font-semibold text-foreground">{testDrive.customer?.fullName}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-muted-foreground">Unit Mobil:</span>
            <span className="font-semibold text-foreground font-mono tabular-nums">
              {(testDrive.vehicle as any)?.brand?.name || (testDrive.vehicle as any)?.variant?.model?.brand?.name || ''}{' '}
              {(testDrive.vehicle as any)?.model?.name || (testDrive.vehicle as any)?.variant?.model?.name || ''}{' '}
              ({testDrive.vehicle?.plateNumber})
            </span>
          </div>
          {testDrive.driverLicenseNo && (
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">SIM A:</span>
              <span className="font-mono tabular-nums text-foreground font-semibold">{testDrive.driverLicenseNo}</span>
            </div>
          )}
          {!isStart && (
            <div className="flex justify-between gap-2 pt-1.5 border-t border-stone-200">
              <span className="text-muted-foreground">KM Awal:</span>
              <span className="font-mono tabular-nums font-semibold text-foreground">
                {testDrive.startOdometer?.toLocaleString('id-ID') ?? 0} KM
              </span>
            </div>
          )}
        </div>

        <div className="space-y-4 py-2">
          {isStart ? (
            <>
              <div className="space-y-2">
                <Label>KM Awal Speedometer *</Label>
                <NumericInput
                  placeholder="Contoh: 45230"
                  value={startOdometer}
                  onValueChange={setStartOdometer}
                />
              </div>
              <div className="space-y-2">
                <Label>Catatan Pra-Inspeksi (Opsional)</Label>
                <Textarea
                  placeholder="Kondisi body bersih, bensin terisi 50%, dll..."
                  value={preInspectionNotes}
                  onChange={(e) => setPreInspectionNotes(e.target.value)}
                  rows={3}
                />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label>KM Akhir Speedometer *</Label>
                <NumericInput
                  placeholder="Contoh: 45245"
                  value={endOdometer}
                  onValueChange={setEndOdometer}
                />
                {endOdometer !== '' && Number(endOdometer) < (testDrive.startOdometer ?? 0) && (
                  <p className="text-xs font-medium text-destructive">
                    KM Akhir tidak boleh lebih kecil dari KM Awal ({testDrive.startOdometer?.toLocaleString('id-ID') ?? 0} KM).
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Kondisi Fisik Pasca Test Drive *</Label>
                <Select
                  value={postConditionStatus}
                  onValueChange={(val: any) => setPostConditionStatus(val)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AMAN_NORMAL">Aman &amp; Normal (Tetap Tersedia)</SelectItem>
                    <SelectItem value="BARET_RINGAN">Baret Ringan (Perlu Salon/Poles)</SelectItem>
                    <SelectItem value="INSIDEN_RUSAK">Insiden / Rusak (Isolasi Unit)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {postConditionStatus === 'INSIDEN_RUSAK' && (
                <div className="flex items-start gap-2 p-3 text-xs rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                  <span>
                    Perhatian: Unit mobil akan otomatis dialihkan ke status tidak aktif dan ditarik dari etalase showroom untuk investigasi/perbaikan bengkel.
                  </span>
                </div>
              )}

              {postConditionStatus !== 'AMAN_NORMAL' && (
                <div className="space-y-2">
                  <Label>Rincian Kerusakan / Insiden *</Label>
                  <Textarea
                    placeholder="Jelaskan detail benturan atau goresan yang terjadi..."
                    value={incidentNotes}
                    onChange={(e) => setIncidentNotes(e.target.value)}
                    rows={3}
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label>Ulasan / Feedback Pelanggan</Label>
                <Textarea
                  placeholder="Kesan rasa berkendara, keheningan kabin, respons mesin..."
                  value={customerFeedback}
                  onChange={(e) => setCustomerFeedback(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="pt-2 border-t border-stone-200 space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="bridge-to-transaction"
                    checked={bridgeToTransaction}
                    onCheckedChange={(val) => setBridgeToTransaction(!!val)}
                  />
                  <Label htmlFor="bridge-to-transaction" className="font-medium cursor-pointer">
                    Lanjut Buat Dokumen Transaksi
                  </Label>
                </div>

                {bridgeToTransaction && (
                  <div className="space-y-1.5 pl-6">
                    <Label className="text-xs text-muted-foreground">Jenis Dokumen Transaksi</Label>
                    <Select value={bridgeType} onValueChange={(val: any) => setBridgeType(val)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih dokumen..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="booking_fee">Tanda Jadi / Booking Fee</SelectItem>
                        <SelectItem value="quotation">Surat Penawaran / Quotation</SelectItem>
                        <SelectItem value="spk">Surat Pesanan Kendaraan / SPK</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={sessionMutation.isPending}>
            Batal
          </Button>
          <Button
            onClick={() => sessionMutation.mutate()}
            disabled={isSubmitDisabled}
            variant="default"
          >
            {sessionMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {isStart ? 'Mulai Test Drive' : 'Selesaikan Test Drive'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
