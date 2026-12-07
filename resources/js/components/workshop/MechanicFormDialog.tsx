import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mechanicApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { MechanicItem, CreateMechanicPayload, MechanicStatus, MechanicEvaluationItem } from '../../types/workshop';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { NumericInput } from '../ui/numeric-input';
import { Label } from '../ui/label';
import { CertificationNotesField } from './CertificationNotesField';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Edit2, Plus, ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react';

export const SPECIALIZATIONS = [
  'Servis Berkala & Tune Up',
  'Master Engine & Transmisi',
  'Sistem Rem & Kaki-kaki',
  'Kelistrikan & AC Mobil',
  'Diagnosa Scanner OBD-II',
];

interface MechanicFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mechanic: MechanicItem | null;
  initialTab?: 'CONFIG' | 'KPI_HISTORY';
  onOpenEvaluation?: (mech: MechanicItem) => void;
}

const EMPTY_FORM: CreateMechanicPayload = {
  name: '', code: '', phone: '', specialization: SPECIALIZATIONS[0], status: 'AVAILABLE', notes: '',
};

export const MechanicFormDialog: React.FC<MechanicFormDialogProps> = ({
  open, onOpenChange, mechanic, initialTab = 'CONFIG', onOpenEvaluation,
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isEdit = Boolean(mechanic);

  const [detailTab, setDetailTab] = useState<'CONFIG' | 'KPI_HISTORY'>(initialTab);
  const [formData, setFormData] = useState<CreateMechanicPayload>(EMPTY_FORM);

  useEffect(() => {
    if (!open) return;
    setDetailTab(initialTab);
    if (mechanic) {
      setFormData({
        name: mechanic.name, code: mechanic.code, phone: mechanic.phone || '',
        specialization: mechanic.specialization, status: mechanic.status, notes: mechanic.notes || '',
      });
    } else {
      setFormData(EMPTY_FORM);
    }
  }, [open, mechanic, initialTab]);

  const { data: evaluationsRes, isLoading: isEvalLoading } = useQuery({
    queryKey: ['mechanic-evaluations', mechanic?.id],
    queryFn: () => mechanicApi.getEvaluations(mechanic!.id),
    enabled: Boolean(open && mechanic && detailTab === 'KPI_HISTORY'),
    staleTime: 30_000,
    gcTime: 300_000,
  });

  const evaluationsList: MechanicEvaluationItem[] = Array.isArray(evaluationsRes?.data) ? evaluationsRes.data : [];

  const invalidateMechanics = () => {
    queryClient.invalidateQueries({ queryKey: ['mechanics-list'] });
    queryClient.invalidateQueries({ queryKey: ['workshop-mechanics-list'] });
    queryClient.invalidateQueries({ queryKey: ['mechanics-select-list'] });
    if (mechanic?.id) queryClient.invalidateQueries({ queryKey: ['mechanic-detail', mechanic.id] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateMechanicPayload) => mechanicApi.createMechanic(payload),
    onSuccess: () => {
      invalidateMechanics();
      onOpenChange(false);
      toast.success('Teknisi mekanik baru berhasil ditambahkan.', 'Data Tersimpan');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menambah teknisi mekanik.', 'Gagal'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) => mechanicApi.updateMechanic(id, payload),
    onSuccess: () => {
      invalidateMechanics();
      onOpenChange(false);
      toast.success('Profil & konfigurasi mekanik berhasil diperbarui.', 'Konfigurasi Disimpan');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal memperbarui data mekanik.', 'Gagal'),
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const formFields = (
    <div className="space-y-3 text-xs">
      <div>
        <Label className="text-xs font-semibold block mb-1">Nama Lengkap *</Label>
        <Input placeholder="cth: Bambang Sudrajat" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="h-9 text-xs" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs font-semibold block mb-1">{isEdit ? 'Kode Teknisi' : 'Kode (Opsional)'}</Label>
          <Input placeholder="MCH-005" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} className="h-9 text-xs font-mono" />
        </div>
        <div>
          <Label className="text-xs font-semibold block mb-1">No. HP / WhatsApp</Label>
          <NumericInput
            placeholder="081234567890"
            value={formData.phone || ''}
            onValueChange={(val) => setFormData({ ...formData, phone: val })}
          />
        </div>
      </div>
      <div className={isEdit ? 'grid grid-cols-2 gap-3' : ''}>
        <div>
          <Label className="text-xs font-semibold block mb-1">Spesialisasi *</Label>
          <Select value={formData.specialization} onValueChange={(val) => setFormData({ ...formData, specialization: val })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{SPECIALIZATIONS.map((s) => <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {isEdit && (
          <div>
            <Label className="text-xs font-semibold block mb-1">Status Shift Kerja</Label>
            <Select value={formData.status} onValueChange={(val) => setFormData({ ...formData, status: val as MechanicStatus })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="AVAILABLE" className="text-xs">Tersedia</SelectItem>
                <SelectItem value="ON_DUTY" className="text-xs">Sedang Bertugas</SelectItem>
                <SelectItem value="OFF" className="text-xs">Libur / Cuti</SelectItem>
                <SelectItem value="INACTIVE" className="text-xs">Nonaktif</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
      <div>
        <Label className="text-xs font-semibold block mb-1">Catatan Sertifikasi</Label>
        <CertificationNotesField
          value={formData.notes || ''}
          onChange={(val) => setFormData({ ...formData, notes: val })}
          placeholder="cth: Teknisi Senior Level 3, sertifikasi sistem injeksi & OBD-II"
        />
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`${isEdit ? 'max-w-xl max-h-[85vh] overflow-y-auto' : 'max-w-md'} rounded-lg p-5 font-sans`}>
        <DialogHeader className="pb-2 border-b border-border/70 text-left">
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            {isEdit ? <Edit2 className="w-4 h-4 text-primary" /> : <Plus className="w-4 h-4 text-primary" />}
            {isEdit ? mechanic?.name : 'Tambah Teknisi Mekanik'}
          </DialogTitle>
          <DialogDescription className={`text-xs ${isEdit ? 'font-mono mt-0.5' : ''}`}>
            {isEdit ? `${mechanic?.code} • ${mechanic?.completed_jobs_count || 0} SPK Selesai • ${mechanic?.kpi_points || 0} Poin KPI` : 'Daftarkan teknisi baru ke master data bengkel AutoMobil.'}
          </DialogDescription>
        </DialogHeader>

        {isEdit ? (
          <Tabs value={detailTab} onValueChange={(v) => setDetailTab(v as 'CONFIG' | 'KPI_HISTORY')} className="pt-1">
            <TabsList className="grid grid-cols-2 h-9 bg-muted/60 p-1">
              <TabsTrigger value="CONFIG" className="text-xs">Profil & Konfigurasi Shift</TabsTrigger>
              <TabsTrigger value="KPI_HISTORY" className="text-xs">Riwayat KPI & Evaluasi</TabsTrigger>
            </TabsList>
            <TabsContent value="CONFIG" className="space-y-3 pt-3">
              {formFields}
              <DialogFooter className="pt-3 border-t border-border/70 gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>Tutup</Button>
                <Button type="button" size="sm" disabled={!formData.name || isPending} onClick={() => mechanic && updateMutation.mutate({ id: mechanic.id, payload: formData })} className="font-semibold">
                  {isPending ? 'Menyimpan...' : 'Simpan Konfigurasi'}
                </Button>
              </DialogFooter>
            </TabsContent>
            <TabsContent value="KPI_HISTORY" className="space-y-3 pt-3">
              <div className="flex justify-end">
                <Button type="button" size="sm" variant="outline" onClick={() => mechanic && onOpenEvaluation?.(mechanic)} className="h-8 text-xs border-amber-300 text-amber-800 hover:bg-amber-50">
                  <ShieldAlert className="w-3.5 h-3.5 mr-1.5" />
                  Tambah Evaluasi / Sanksi
                </Button>
              </div>
              {isEvalLoading ? (
                <div className="py-8 text-center text-xs text-muted-foreground">Memuat riwayat KPI...</div>
              ) : evaluationsList.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground italic border border-dashed">Belum ada catatan evaluasi atau riwayat KPI.</div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {evaluationsList.map((item) => (
                    <div key={item.id} className="p-3 border border-border/80 bg-muted/15 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground flex items-center gap-1.5">
                          {item.points_delta >= 0 ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                          {item.title}
                        </span>
                        <span className={`font-mono font-bold text-xs px-2 py-0.5 rounded shrink-0 ${item.points_delta >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {item.points_delta >= 0 ? `+${item.points_delta}` : item.points_delta} Poin
                        </span>
                      </div>
                      {item.description && <p className="text-muted-foreground text-xs">{item.description}</p>}
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/50">
                        <span>{item.incident_date}</span><span>{item.type}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          <>
            <div className="py-1">{formFields}</div>
            <DialogFooter className="pt-2 border-t border-border/70 gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>Batal</Button>
              <Button type="button" size="sm" disabled={!formData.name || isPending} onClick={() => createMutation.mutate(formData)} className="font-semibold">
                {isPending ? 'Menyimpan...' : 'Simpan Teknisi'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
