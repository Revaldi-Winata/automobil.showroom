import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi, vehicleApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { NumericInput } from '../ui/numeric-input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { UserPlus, CheckCircle2, Loader2 } from 'lucide-react';

interface ShowroomGuestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShowroomGuestModal: React.FC<ShowroomGuestModalProps> = ({ isOpen, onClose }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [interestedVehicleId, setInterestedVehicleId] = useState<string>('NONE');
  const [priorityScore, setPriorityScore] = useState<string>('2');
  const [budgetRange, setBudgetRange] = useState<string>('');
  const [notes, setNotes] = useState('');

  // Lookup state
  const [isExistingCustomer, setIsExistingCustomer] = useState(false);
  const [isSearchingPhone, setIsSearchingPhone] = useState(false);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setPhone('');
      setFullName('');
      setEmail('');
      setInterestedVehicleId('NONE');
      setPriorityScore('2');
      setBudgetRange('');
      setNotes('');
      setIsExistingCustomer(false);
      setIsSearchingPhone(false);
    }
  }, [isOpen]);

  // Fetch available vehicles
  const { data: vehiclesData } = useQuery({
    queryKey: ['available-vehicles-showroom-guest'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 100 }),
    enabled: isOpen,
  });

  const availableVehicles = vehiclesData?.data?.items || [];

  // Debounced auto-lookup on phone (400ms)
  useEffect(() => {
    const rawDigits = phone.replace(/\D/g, '');
    if (rawDigits.length < 9) {
      setIsExistingCustomer(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingPhone(true);
      try {
        const res = await crmApi.getCustomers({ search: rawDigits, limit: 5 });
        const items = res?.data?.items || res?.data || [];
        if (items.length > 0) {
          const match = items[0];
          setFullName(match.fullName || match.full_name || '');
          if (match.email && !email) {
            setEmail(match.email);
          }
          setIsExistingCustomer(true);
        } else {
          setIsExistingCustomer(false);
        }
      } catch {
        setIsExistingCustomer(false);
      } finally {
        setIsSearchingPhone(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [phone]);

  const walkInMutation = useMutation({
    mutationFn: async () => {
      return crmApi.createQuickWalkIn({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        interestedVehicleId: interestedVehicleId !== 'NONE' ? Number(interestedVehicleId) : undefined,
        priorityScore: Number(priorityScore),
        budgetRange: budgetRange ? Number(budgetRange) : undefined,
        source: 'WALK_IN',
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      queryClient.invalidateQueries({ queryKey: ['crm-summary'] });
      queryClient.invalidateQueries({ queryKey: ['crm-activities'] });
      toast.success(res.message || 'Tamu showroom berhasil didaftarkan.');
      onClose();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mendaftarkan tamu showroom.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawDigits = phone.replace(/\D/g, '');
    if (rawDigits.length < 9) {
      toast.error('Nomor WhatsApp minimal 9 digit angka.');
      return;
    }
    if (!fullName.trim()) {
      toast.error('Nama lengkap tamu wajib diisi.');
      return;
    }
    walkInMutation.mutate();
  };

  const isSubmitDisabled =
    walkInMutation.isPending || phone.replace(/\D/g, '').length < 9 || !fullName.trim();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Catat Tamu Showroom</span>
          </DialogTitle>
          <DialogDescription>
            Pendaftaran kilat tamu walk-in dengan verifikasi nomor WhatsApp otomatis.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Nomor WhatsApp */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="guest-phone">
                Nomor WhatsApp <span className="text-destructive">*</span>
              </Label>
              {isSearchingPhone && (
                <span className="text-xs text-muted-foreground flex items-center gap-1 font-mono">
                  <Loader2 className="h-3 w-3 animate-spin" strokeWidth={1.75} /> Memeriksa...
                </span>
              )}
              {isExistingCustomer && (
                <Badge variant="success" className="flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} /> Pelanggan Terverifikasi
                </Badge>
              )}
            </div>
            <NumericInput
              id="guest-phone"
              autoFocus
              placeholder="081234567890"
              value={phone}
              onValueChange={setPhone}
              required
            />
          </div>

          {/* Nama Lengkap Tamu */}
          <div className="space-y-1.5">
            <Label htmlFor="guest-name">
              Nama Lengkap Tamu <span className="text-destructive">*</span>
            </Label>
            <Input
              id="guest-name"
              placeholder="Nama Lengkap Tamu"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          {/* Email (Opsional) */}
          <div className="space-y-1.5">
            <Label htmlFor="guest-email">Email (Opsional)</Label>
            <Input
              id="guest-email"
              type="email"
              placeholder="tamu@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* Pilihan Unit Mobil */}
          <div className="space-y-1.5">
            <Label>Unit Mobil yang Diminati</Label>
            <Select value={interestedVehicleId} onValueChange={setInterestedVehicleId}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih unit mobil tersedia..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">
                  Tidak ada unit spesifik (Browsing Umum)
                </SelectItem>
                {availableVehicles.map((v: any) => {
                  const title = `${v.brand || ''} ${v.model || ''} ${v.variant || ''} ${v.manufactureYear || ''}`.trim();
                  const priceFormatted = v.price ? `Rp ${(Number(v.price) / 1_000_000).toLocaleString('id-ID')} Jt` : '';
                  return (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {title} {priceFormatted ? `- ${priceFormatted}` : ''}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Pilihan Prioritas & Estimasi Anggaran */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>
                Tingkat Prioritas <span className="text-destructive">*</span>
              </Label>
              <Select value={priorityScore} onValueChange={setPriorityScore}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 — Dingin (Browsing santai)</SelectItem>
                  <SelectItem value="2">2 — Hangat (Ada rencana beli)</SelectItem>
                  <SelectItem value="3">3 — Panas (Siap transaksi)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="guest-budget">Estimasi Anggaran (Rp)</Label>
              <NumericInput
                id="guest-budget"
                placeholder="350000000"
                value={budgetRange}
                onValueChange={setBudgetRange}
              />
            </div>
          </div>

          {/* Catatan / Kebutuhan Khusus */}
          <div className="space-y-1.5">
            <Label htmlFor="guest-notes">Catatan Kunjungan</Label>
            <Textarea
              id="guest-notes"
              rows={3}
              placeholder="Kebutuhan khusus, estimasi DP/angsuran, rencana tukar tambah, dll."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={walkInMutation.isPending}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitDisabled}>
              {walkInMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
                  Menyimpan...
                </>
              ) : (
                'Simpan Tamu'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
