import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi, vehicleApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { UserPlus, Car, Phone, User, DollarSign, Briefcase, Search, CheckCircle2 } from 'lucide-react';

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
  const [matchedCustomer, setMatchedCustomer] = useState<any>(null);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  // Fetch available vehicles from Modul 01
  const { data: vehiclesData } = useQuery({
    queryKey: ['available-vehicles-walkin'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 50 }),
    enabled: isOpen,
  });

  const availableVehicles = vehiclesData?.data?.items || [];

  const handleSearchExistingCustomer = async () => {
    if (!phone.trim()) {
      toast.error('Masukkan nomor telepon untuk mencari data tamu.');
      return;
    }
    setIsSearching(true);
    try {
      const res = await crmApi.getCustomers({ search: phone.trim() });
      const customers = res?.data?.items || res?.data || [];
      if (customers.length > 0) {
        const found = customers[0];
        setMatchedCustomer(found);
        setFullName(found.fullName || found.full_name || '');
        if (found.email) setEmail(found.email);
        toast.success(`Data tamu lama ditemukan: ${found.fullName || found.full_name}`);
      } else {
        setMatchedCustomer(null);
        toast.info('Tamu belum terdaftar. Silakan lengkapi data tamu baru.');
      }
    } catch (e) {
      toast.error('Gagal memeriksa data pelanggan.');
    } finally {
      setIsSearching(false);
    }
  };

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
      setMatchedCustomer(null);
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
      <DialogContent className="max-w-md rounded-[14px] p-6 bg-white border border-zinc-200/80 shadow-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-[10px] bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold font-heading text-zinc-900">
                Pencatatan Tamu Showroom (Walk-In)
              </DialogTitle>
              <p className="text-xs text-zinc-500">
                Cari data tamu lama atau simpan profil tamu baru langsung di showroom
              </p>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
          {/* Phone Search First */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-700 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-zinc-500" /> No. WhatsApp / Telepon *
              </span>
              {matchedCustomer && (
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] px-2 py-0.5">
                  <CheckCircle2 className="w-3 h-3 mr-1 inline" /> Tamu Lama
                </Badge>
              )}
            </label>
            <div className="flex gap-2">
              <Input
                required
                placeholder="08123456789"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (matchedCustomer) setMatchedCustomer(null);
                }}
                className="rounded-lg font-mono text-xs flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSearchExistingCustomer}
                disabled={isSearching || !phone.trim()}
                className="rounded-lg text-xs px-3"
              >
                <Search className="w-3.5 h-3.5 mr-1" />
                {isSearching ? 'Mencari...' : 'Cari'}
              </Button>
            </div>
          </div>

          {/* Guest Identity */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-700 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-zinc-500" /> Nama Lengkap Calon Pembeli *
            </label>
            <Input
              required
              placeholder="Contoh: Hendra Wijaya"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="rounded-lg text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-700 flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5 text-zinc-500" /> Pekerjaan / Profesi
              </label>
              <Input
                placeholder="Wiraswasta / Karyawan"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                className="rounded-lg text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-700 flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5 text-zinc-500" /> Perkiraan Budget
              </label>
              <Input
                type="number"
                placeholder="Rp 350.000.000"
                value={budgetRange}
                onChange={(e) => setBudgetRange(e.target.value)}
                className="rounded-lg font-mono text-xs"
              />
            </div>
          </div>

          {/* Interested Vehicle Selection */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-700 flex items-center gap-1.5">
              <Car className="h-3.5 w-3.5 text-zinc-500" /> Mobil yang Dilihat / Diminati
            </label>
            <Select value={interestedVehicleId} onValueChange={setInterestedVehicleId}>
              <SelectTrigger className="rounded-lg text-xs">
                <SelectValue placeholder="Pilih unit display showroom..." />
              </SelectTrigger>
              <SelectContent className="rounded-lg">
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

          {/* Priority Score */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-700">Prioritas Minat:</label>
            <div className="grid grid-cols-3 gap-1.5 pt-0.5">
              {[
                { val: 1, label: 'Rendah (Lihat-lihat)' },
                { val: 2, label: 'Sedang (Bandingkan)' },
                { val: 3, label: 'Tinggi (Siap Beli)' },
              ].map((p) => (
                <Button
                  key={p.val}
                  type="button"
                  size="sm"
                  variant={priorityScore === p.val ? 'default' : 'outline'}
                  onClick={() => setPriorityScore(p.val)}
                  className={`h-8 rounded-lg text-xs p-0 ${priorityScore === p.val ? 'bg-zinc-900 text-white' : ''}`}
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-700">Catatan Kebutuhan Tamu:</label>
            <Textarea
              rows={2}
              placeholder="Contoh: Menanyakan opsi DP minim atau tukar tambah mobil lama."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-lg text-xs"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} className="rounded-lg text-xs">
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={walkInMutation.isPending}
              className="rounded-lg text-xs bg-zinc-900 hover:bg-zinc-800 text-white"
            >
              {walkInMutation.isPending ? 'Menyimpan...' : 'Simpan Tamu'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
