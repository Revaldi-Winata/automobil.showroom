import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { mechanicApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { MechanicItem } from '../../types/workshop';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { NumericInput } from '../ui/numeric-input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { DatePicker } from '../ui/date-picker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { ShieldAlert } from 'lucide-react';

type EvalType = 'KPI_JOB_COMPLETION' | 'COMMENDATION' | 'DISCIPLINARY_INFRACTION' | 'CHEATING_FRAUD';

interface MechanicEvaluationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mechanic: MechanicItem | null;
}

const DEFAULT_DELTAS: Record<EvalType, number> = {
  DISCIPLINARY_INFRACTION: -15,
  CHEATING_FRAUD: -50,
  COMMENDATION: 20,
  KPI_JOB_COMPLETION: 15,
};

export const MechanicEvaluationDialog: React.FC<MechanicEvaluationDialogProps> = ({
  open,
  onOpenChange,
  mechanic,
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [evalType, setEvalType] = useState<EvalType>('DISCIPLINARY_INFRACTION');
  const [evalPointsDelta, setEvalPointsDelta] = useState<number>(-15);
  const [evalTitle, setEvalTitle] = useState('');
  const [evalDescription, setEvalDescription] = useState('');
  const [evalIncidentDate, setEvalIncidentDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (open) {
      setEvalType('DISCIPLINARY_INFRACTION');
      setEvalPointsDelta(-15);
      setEvalTitle('');
      setEvalDescription('');
      setEvalIncidentDate(new Date().toISOString().split('T')[0]);
    }
  }, [open]);

  const addEvaluationMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) =>
      mechanicApi.addEvaluation(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mechanics-list'] });
      if (mechanic?.id) {
        queryClient.invalidateQueries({ queryKey: ['mechanic-evaluations', mechanic.id] });
        queryClient.invalidateQueries({ queryKey: ['mechanic-detail', mechanic.id] });
      }
      onOpenChange(false);
      toast.success('Evaluasi & penyesuaian poin KPI tersimpan.', 'Evaluasi Tersimpan');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan evaluasi.', 'Gagal');
    },
  });

  const handleSubmit = () => {
    if (!mechanic || !evalTitle.trim()) {
      toast.error('Mohon isi judul evaluasi atau catatan.', 'Form Belum Lengkap');
      return;
    }
    addEvaluationMutation.mutate({
      id: mechanic.id,
      payload: {
        type: evalType,
        pointsDelta: Number(evalPointsDelta),
        title: evalTitle,
        description: evalDescription || '-',
        incidentDate: evalIncidentDate,
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md font-sans">
        <DialogHeader className="pb-2 border-b border-border/70 text-left">
          <DialogTitle className="text-base font-bold flex items-center gap-2 text-amber-700">
            <ShieldAlert className="w-4 h-4" />
            Catat Evaluasi / Sanksi KPI
          </DialogTitle>
          <DialogDescription className="text-xs">
            {mechanic?.name} ({mechanic?.code}) • KPI saat ini: {mechanic?.kpi_points || 0} Poin
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1 text-xs">
          <div>
            <Label className="text-xs font-semibold block mb-1">Kategori *</Label>
            <Select
              value={evalType}
              onValueChange={(t: EvalType) => {
                setEvalType(t);
                setEvalPointsDelta(DEFAULT_DELTAS[t]);
              }}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="DISCIPLINARY_INFRACTION" className="text-xs">Pelanggaran Disiplin (-15 Poin)</SelectItem>
                <SelectItem value="CHEATING_FRAUD" className="text-xs">Kecurangan Kerja (-50 Poin)</SelectItem>
                <SelectItem value="COMMENDATION" className="text-xs">Apresiasi / Bonus Kinerja (+20 Poin)</SelectItem>
                <SelectItem value="KPI_JOB_COMPLETION" className="text-xs">Reward Penyelesaian (+15 Poin)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold block mb-1">Poin KPI (+/-)</Label>
              <NumericInput
                allowSigned
                value={evalPointsDelta}
                onValueChange={(val) => setEvalPointsDelta(val === '' || val === '-' ? 0 : Number(val))}
              />
            </div>
            <div>
              <Label className="text-xs font-semibold block mb-1">Tanggal</Label>
              <DatePicker
                value={evalIncidentDate}
                onChange={(date) => setEvalIncidentDate(format(date, 'yyyy-MM-dd'))}
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs font-semibold block mb-1">Judul Catatan *</Label>
            <Input
              value={evalTitle}
              onChange={(e) => setEvalTitle(e.target.value)}
              placeholder="cth: Terlambat masuk shift / baut roda belum kencang"
              className="h-9 text-xs"
            />
          </div>

          <div>
            <Label className="text-xs font-semibold block mb-1">Keterangan</Label>
            <Textarea
              rows={2}
              value={evalDescription}
              onChange={(e) => setEvalDescription(e.target.value)}
              placeholder="Detail kejadian..."
              className="text-xs resize-none"
            />
          </div>
        </div>

        <DialogFooter className="pt-2 border-t border-border/70 gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSubmit}
            disabled={addEvaluationMutation.isPending}
            className="bg-amber-600 hover:bg-amber-700 text-white font-semibold"
          >
            {addEvaluationMutation.isPending ? 'Menyimpan...' : 'Simpan Evaluasi'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
