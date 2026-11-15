import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { crmApi, vehicleApi } from '../../services/api';
import { LeadSource, LeadStatus } from '../../types/crm';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { X, UserPlus, Car, DollarSign, UserCheck, ShieldCheck, Phone, Mail } from 'lucide-react';

interface AddLeadDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  salesReps?: Array<{ id: number; fullName: string; role: string }>;
}

export const AddLeadDrawer: React.FC<AddLeadDrawerProps> = ({
  open,
  onOpenChange,
  salesReps = [],
}) => {
  const { t } = useLanguage();
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [source, setSource] = useState<LeadSource>('WALK_IN');
  const [interestedVehicleId, setInterestedVehicleId] = useState<string>('NONE');
  const [budgetRange, setBudgetRange] = useState<string>('');
  const [priorityScore, setPriorityScore] = useState<string>('2');
  const [notes, setNotes] = useState('');
  const [assignedSalesId, setAssignedSalesId] = useState<string>('');

  const canAssign = role === 'ADMIN' || role === 'SALES_MANAGER';

  // Fetch Available Vehicles
  const { data: vehiclesData } = useQuery({
    queryKey: ['available-vehicles-add-lead'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 50 }),
    enabled: open,
  });

  const availableVehicles = vehiclesData?.data?.items || [];

  const resetForm = () => {
    setFullName('');
    setPhone('');
    setEmail('');
    setSource('WALK_IN');
    setInterestedVehicleId('NONE');
    setBudgetRange('');
    setPriorityScore('2');
    setNotes('');
    setAssignedSalesId('');
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      // 1. Create inquiry/lead
      const inquiryRes = await crmApi.createInquiry({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        vehicleId: interestedVehicleId !== 'NONE' ? Number(interestedVehicleId) : undefined,
        inquiryNotes: notes.trim() || 'Pendaftaran prospek baru showroom',
        source,
        budgetRange: budgetRange ? Number(budgetRange) : undefined,
        notes: notes.trim() || undefined,
      });

      const leadId = inquiryRes?.data?.leadId;

      // 2. Assign sales if selected
      if (leadId && assignedSalesId) {
        await crmApi.assignLead(leadId, { assignedSalesId: Number(assignedSalesId) });
      }

      return inquiryRes;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      queryClient.invalidateQueries({ queryKey: ['crm-summary'] });
      toast.success(t('crm.modal.leadCreated', undefined, 'Prospek baru berhasil dicatat dan masuk ke pipeline.'));
      resetForm();
      onOpenChange(false);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || err.message || 'Gagal menyimpan prospek baru';
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      toast.error('Nama lengkap dan nomor kontak wajib diisi.');
      return;
    }
    createMutation.mutate();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onOpenChange(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-[#09090B]/60 backdrop-blur-sm transition-opacity"
        onClick={() => onOpenChange(false)}
      />

      <aside
        className="fixed inset-y-0 right-0 z-50 w-full sm:max-w-xl md:max-w-xl bg-card border-l border-border shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-300"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="p-5 border-b border-border/60 bg-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-primary/10 text-primary flex items-center justify-center">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                Pendaftaran Prospek Baru
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Catat data lengkap calon pembeli untuk alur tindak lanjut penjualan
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 w-8 p-0 rounded-full text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Scrollable Form Body */}
        <form id="add-lead-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Section 1: Customer Identity */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 pb-1 border-b border-border/40">
              <UserCheck className="h-4 w-4 text-primary" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Identitas Calon Pembeli
              </h3>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Nama Lengkap *</Label>
              <Input
                required
                placeholder="Contoh: Budi Santoso"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="rounded-[10px] text-xs h-9"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold flex items-center gap-1">
                  <Phone className="h-3 w-3 text-muted-foreground" /> No. WhatsApp *
                </Label>
                <Input
                  required
                  placeholder="08123456789"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="rounded-[10px] font-mono text-xs h-9"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold flex items-center gap-1">
                  <Mail className="h-3 w-3 text-muted-foreground" /> Email (Opsional)
                </Label>
                <Input
                  type="email"
                  placeholder="budi@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded-[10px] text-xs h-9"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Vehicle & Budget Preferences */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 pb-1 border-b border-border/40">
              <Car className="h-4 w-4 text-primary" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Preferensi Unit Showroom
              </h3>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Unit Mobil Showroom yang Diminati</Label>
              <Select value={interestedVehicleId} onValueChange={setInterestedVehicleId}>
                <SelectTrigger className="rounded-[10px] text-xs h-9">
                  <SelectValue placeholder="Pilih unit mobil yang tersedia..." />
                </SelectTrigger>
                <SelectContent className="rounded-[12px] max-h-56">
                  <SelectItem value="NONE" className="text-xs">
                    Belum menentukan unit spesifik (Hanya tanya-tanya)
                  </SelectItem>
                  {availableVehicles.map((v) => (
                    <SelectItem key={v.id} value={String(v.id)} className="text-xs">
                      {v.variant?.model?.brand?.name} {v.variant?.model?.name} {v.variant?.name} ({v.manufactureYear}) - Rp {(Number(v.price) / 1_000_000).toLocaleString('id-ID')} Jt
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold flex items-center gap-1">
                  <DollarSign className="h-3 w-3 text-muted-foreground" /> Anggaran Maksimal (IDR)
                </Label>
                <Input
                  type="number"
                  placeholder="Contoh: 450000000"
                  value={budgetRange}
                  onChange={(e) => setBudgetRange(e.target.value)}
                  className="rounded-[10px] font-mono text-xs h-9"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Prioritas Prospek</Label>
                <Select value={priorityScore} onValueChange={setPriorityScore}>
                  <SelectTrigger className="rounded-[10px] text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-[12px]">
                    <SelectItem value="1" className="text-xs">1 - Dingin (Cold Lead)</SelectItem>
                    <SelectItem value="2" className="text-xs">2 - Hangat (Warm Deal)</SelectItem>
                    <SelectItem value="3" className="text-xs">3 - Sangat Potensial (Hot Deal)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Section 3: Sales Rep Assignment & Channel Source */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 pb-1 border-b border-border/40">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Saluran Masuk & Penugasan
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Sumber Saluran</Label>
                <Select value={source} onValueChange={(v) => setSource(v as LeadSource)}>
                  <SelectTrigger className="rounded-[10px] text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-[12px]">
                    <SelectItem value="WALK_IN" className="text-xs">Tamu Showroom (Walk-in)</SelectItem>
                    <SelectItem value="WEBSITE_CATALOG" className="text-xs">Katalog Website</SelectItem>
                    <SelectItem value="WHATSAPP_INQUIRY" className="text-xs">WhatsApp Langsung</SelectItem>
                    <SelectItem value="PHONE_INQUIRY" className="text-xs">Telepon Showroom</SelectItem>
                    <SelectItem value="EXHIBITION_EVENT" className="text-xs">Pameran / Event</SelectItem>
                    <SelectItem value="CORPORATE_OUTBOUND" className="text-xs">Fleet Korporat</SelectItem>
                    <SelectItem value="REFERRAL" className="text-xs">Rekomendasi (Referral)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Sales Penanggung Jawab</Label>
                {canAssign ? (
                  <Select value={assignedSalesId} onValueChange={setAssignedSalesId}>
                    <SelectTrigger className="rounded-[10px] text-xs h-9">
                      <SelectValue placeholder="Pilih Sales Rep..." />
                    </SelectTrigger>
                    <SelectContent className="rounded-[12px]">
                      <SelectItem value="" className="text-xs">Delegasikan via Round-Robin Nanti</SelectItem>
                      {salesReps.map((sr) => (
                        <SelectItem key={sr.id} value={String(sr.id)} className="text-xs">
                          {sr.fullName} ({sr.role})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="h-9 px-3 rounded-[10px] bg-muted/40 border text-xs flex items-center text-muted-foreground">
                    Otomatis ditugaskan ke akun Anda
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Catatan Kebutuhan / Preferensi Konsumen</Label>
              <Textarea
                rows={3}
                placeholder="Tuliskan catatan negosiasi, warna idaman, rencana trade-in, atau opsi simulasi leasing..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="rounded-[10px] text-xs"
              />
            </div>
          </div>
        </form>

        {/* Sticky Footer Action Bar */}
        <div className="p-4 border-t border-border/60 bg-muted/20 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="rounded-[10px] text-xs h-9"
          >
            Batal
          </Button>

          <Button
            type="submit"
            form="add-lead-form"
            disabled={createMutation.isPending}
            className="rounded-[10px] text-xs h-9 px-5 bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
          >
            {createMutation.isPending ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      </aside>
    </>
  );
};
