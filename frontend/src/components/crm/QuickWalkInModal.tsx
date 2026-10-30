import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi, vehicleApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { UserPlus, Car, Phone, User, DollarSign, Briefcase } from 'lucide-react';

interface QuickWalkInModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickWalkInModal: React.FC<QuickWalkInModalProps> = ({ isOpen, onClose }) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [occupation, setOccupation] = useState('');
  const [interestedVehicleId, setInterestedVehicleId] = useState<string>('NONE');
  const [budgetRange, setBudgetRange] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [priorityScore, setPriorityScore] = useState<number>(2); // Warm

  // Fetch available vehicles from Modul 01
  const { data: vehiclesData } = useQuery({
    queryKey: ['available-vehicles-walkin'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 50 }),
    enabled: isOpen,
  });

  const availableVehicles = vehiclesData?.data?.items || [];

  const walkInMutation = useMutation({
    mutationFn: async () => {
      return crmApi.createQuickWalkIn({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        occupation: occupation.trim() || undefined,
        interestedVehicleId: interestedVehicleId !== 'NONE' ? Number(interestedVehicleId) : undefined,
        budgetRange: budgetRange ? Number(budgetRange) : undefined,
        priorityScore,
        source: 'WALK_IN',
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      queryClient.invalidateQueries({ queryKey: ['crm-summary'] });
      queryClient.invalidateQueries({ queryKey: ['crm-activities'] });
      toast.success(res.message || 'Tamu showroom berhasil didaftarkan!');
      onClose();
      // Reset form
      setFullName('');
      setPhone('');
      setEmail('');
      setOccupation('');
      setInterestedVehicleId('NONE');
      setBudgetRange('');
      setNotes('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mendaftarkan tamu showroom.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      toast.error('Nama lengkap dan nomor WhatsApp wajib diisi.');
      return;
    }
    walkInMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-[24px] p-6 border-border/80 shadow-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-[12px] bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                {t('crm.walkin.title') || '+ Tamu Showroom (Input Cepat)'}
              </DialogTitle>
              <p className="text-xs text-muted-foreground">
                {t('crm.walkin.subtitle') || 'Input kilat 30 detik untuk tamu yang berkunjung langsung ke showroom'}
              </p>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
          {/* Guest Identity */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-muted-foreground" /> Nama Lengkap Calon Pembeli *
            </label>
            <Input
              required
              placeholder="Contoh: Hendra Wijaya"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="rounded-[12px] text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" /> No. WhatsApp *
              </label>
              <Input
                required
                placeholder="08123456789"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded-[12px] font-mono text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5 text-muted-foreground" /> Pekerjaan / Profesi
              </label>
              <Input
                placeholder="Wiraswasta / Karyawan"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                className="rounded-[12px] text-xs"
              />
            </div>
          </div>

          {/* Interested Vehicle Selection from Modul 01 */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
              <Car className="h-3.5 w-3.5 text-muted-foreground" /> Mobil yang Dilihat / Diminati
            </label>
            <Select value={interestedVehicleId} onValueChange={setInterestedVehicleId}>
              <SelectTrigger className="rounded-[12px] text-xs">
                <SelectValue placeholder="Pilih unit display showroom..." />
              </SelectTrigger>
              <SelectContent className="rounded-[14px]">
                <SelectItem value="NONE" className="text-xs italic">
                  Belum spesifik / Masih lihat-lihat
                </SelectItem>
                {availableVehicles.map((v: any) => (
                  <SelectItem key={v.id} value={String(v.id)} className="text-xs">
                    {v.variant?.model?.brand?.name} {v.variant?.model?.name} {v.variant?.name} ({v.manufactureYear}) - Rp {Number(v.price).toLocaleString('id-ID')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Budget Range & Priority Score */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5 text-muted-foreground" /> Anggaran (Budget)
              </label>
              <Input
                type="number"
                placeholder="Rp 500.000.000"
                value={budgetRange}
                onChange={(e) => setBudgetRange(e.target.value)}
                className="rounded-[12px] font-mono text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Prioritas Minat:</label>
              <div className="grid grid-cols-3 gap-1 pt-0.5">
                {[
                  { val: 1, label: 'Cold' },
                  { val: 2, label: 'Warm' },
                  { val: 3, label: 'Hot 🔥' },
                ].map((p) => (
                  <Button
                    key={p.val}
                    type="button"
                    size="sm"
                    variant={priorityScore === p.val ? 'default' : 'outline'}
                    onClick={() => setPriorityScore(p.val)}
                    className="h-8 rounded-[8px] text-[11px] p-0"
                  >
                    {p.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Catatan Pembicaraan:</label>
            <Textarea
              rows={2}
              placeholder="Contoh: Tertarik transmisi matik, mau ajak istri lihat unit besok."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-[12px] text-xs resize-none"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} className="rounded-[12px] text-xs">
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={walkInMutation.isPending}
              className="rounded-[12px] text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {walkInMutation.isPending ? 'Menyimpan...' : 'Simpan Tamu Showroom'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
