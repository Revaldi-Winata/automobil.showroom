import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi, vehicleApi, userApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { useAuth } from '../../../context/AuthContext';
import { LeadSource } from '../../../types/crm';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  ArrowLeft,
  User,
  Car,
  DollarSign,
  TrendingUp,
  UserCheck,
  Flame,
  Plus,
} from 'lucide-react';

export const NewLeadPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { role } = useAuth();
  const queryClient = useQueryClient();

  const canAssign = role === 'ADMIN' || role === 'SALES_MANAGER' || role === 'MANAGEMENT';

  // Mode: existing customer or create new
  const [customerMode, setCustomerMode] = useState<'EXISTING' | 'NEW'>('EXISTING');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');

  // New customer fields
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');

  // Lead fields
  const [interestedVehicleId, setInterestedVehicleId] = useState<string>('NONE');
  const [budgetRange, setBudgetRange] = useState<string>('');
  const [source, setSource] = useState<LeadSource>('WALK_IN');
  const [assignedSalesId, setAssignedSalesId] = useState<string>('');
  const [priorityScore, setPriorityScore] = useState<number>(2); // Warm
  const [notes, setNotes] = useState('');

  // 1. Fetch Customers for dropdown
  const { data: customersData } = useQuery({
    queryKey: ['customers-dropdown-list'],
    queryFn: () => crmApi.getCustomers({ limit: 100 }),
  });
  const customers = customersData?.data?.items || [];

  // 2. Fetch Available Vehicles
  const { data: vehiclesData } = useQuery({
    queryKey: ['available-vehicles-dropdown'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 100 }),
  });
  const vehicles = vehiclesData?.data?.items || [];

  // 3. Fetch Sales Reps
  const { data: usersData } = useQuery({
    queryKey: ['sales-reps-dropdown'],
    queryFn: () => userApi.getUsers({ limit: 100 }),
    enabled: canAssign,
  });
  const salesReps = (usersData?.data?.items || []).filter((u: any) =>
    ['SALES', 'SALES_MANAGER', 'ADMIN'].includes(u.role)
  );

  // Mutation create lead
  const createLeadMutation = useMutation({
    mutationFn: async () => {
      let finalCustomerId: number | undefined;

      if (customerMode === 'NEW') {
        const custRes = await crmApi.createCustomer({
          fullName: newCustName.trim(),
          phone: newCustPhone.trim(),
          email: newCustEmail.trim() || undefined,
        });
        finalCustomerId = custRes.data?.id;
      } else {
        if (!selectedCustomerId) {
          throw new Error('Pilih calon konsumen terlebih dahulu.');
        }
        finalCustomerId = Number(selectedCustomerId);
      }

      return crmApi.createLead({
        customerId: finalCustomerId,
        interestedVehicleId: interestedVehicleId !== 'NONE' ? Number(interestedVehicleId) : undefined,
        budgetRange: budgetRange ? Number(budgetRange) : undefined,
        source,
        assignedSalesId: assignedSalesId ? Number(assignedSalesId) : undefined,
        priorityScore,
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      queryClient.invalidateQueries({ queryKey: ['crm-summary'] });
      toast.success(res.message || 'Prospek baru berhasil dicatat.');
      navigate('/dashboard/crm/pipeline');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Gagal mencatat prospek baru.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customerMode === 'NEW') {
      if (!newCustName.trim() || !newCustPhone.trim()) {
        toast.error('Nama dan nomor telepon calon konsumen wajib diisi.');
        return;
      }
    } else {
      if (!selectedCustomerId) {
        toast.error('Pilih salah satu konsumen terdaftar.');
        return;
      }
    }
    createLeadMutation.mutate();
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-4 bg-card p-4 rounded-[20px] border border-border/80 shadow-sm">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/dashboard/crm/pipeline')}
            className="h-9 w-9 p-0 rounded-[10px] text-muted-foreground hover:text-foreground"
            aria-label="Kembali"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-black tracking-tight text-foreground">
              Pencatatan Prospek Baru
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Registrasi alur peluang penjualan baru, unit yang diminati, dan delegasi sales rep
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Calon Konsumen */}
        <Card className="rounded-[20px] border border-border/80 shadow-sm">
          <CardHeader className="pb-3 border-b border-border/50 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <span>Data Calon Konsumen</span>
            </CardTitle>
            <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-[10px]">
              <Button
                type="button"
                size="sm"
                variant={customerMode === 'EXISTING' ? 'default' : 'ghost'}
                onClick={() => setCustomerMode('EXISTING')}
                className="h-6 px-2.5 rounded-[8px] text-[11px] font-semibold"
              >
                Konsumen Terdaftar
              </Button>
              <Button
                type="button"
                size="sm"
                variant={customerMode === 'NEW' ? 'default' : 'ghost'}
                onClick={() => setCustomerMode('NEW')}
                className="h-6 px-2.5 rounded-[8px] text-[11px] font-semibold"
              >
                Konsumen Baru
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            {customerMode === 'EXISTING' ? (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Pilih Konsumen Terdaftar *</Label>
                <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                  <SelectTrigger className="rounded-[12px] text-xs h-9">
                    <SelectValue placeholder="Ketik atau pilih nama konsumen..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-[14px]">
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)} className="text-xs">
                        {c.fullName} - {c.phone} ({c.classification || 'REGULAR'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Nama Lengkap *</Label>
                  <Input
                    required
                    placeholder="Contoh: Anton Wijaya"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    className="rounded-[12px] text-xs h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Nomor WhatsApp *</Label>
                  <Input
                    required
                    placeholder="Contoh: 0812xxxxxxxx"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    className="rounded-[12px] text-xs h-9 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Alamat Email</Label>
                  <Input
                    type="email"
                    placeholder="anton@example.com"
                    value={newCustEmail}
                    onChange={(e) => setNewCustEmail(e.target.value)}
                    className="rounded-[12px] text-xs h-9 font-mono"
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Section 2: Unit Kendaraan & Estimasi Nilai */}
        <Card className="rounded-[20px] border border-border/80 shadow-sm">
          <CardHeader className="pb-3 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Car className="h-4 w-4 text-primary" />
              <span>Unit Kendaraan Minat & Budget</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Unit Showroom yang Diminati</Label>
                <Select value={interestedVehicleId} onValueChange={setInterestedVehicleId}>
                  <SelectTrigger className="rounded-[12px] text-xs h-9">
                    <SelectValue placeholder="Pilih unit fisik..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-[14px]">
                    <SelectItem value="NONE" className="text-xs font-italic">
                      Belum Memilih Unit Spesifik (Tanya Umum)
                    </SelectItem>
                    {vehicles.map((v) => (
                      <SelectItem key={v.id} value={String(v.id)} className="text-xs">
                        {v.variant?.model?.brand?.name} {v.variant?.model?.name} {v.variant?.name} ({v.manufactureYear}) - Rp {(Number(v.price) / 1_000_000).toLocaleString('id-ID')} Jt
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Estimasi Rentang Budget Konsumen (IDR)</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    type="number"
                    placeholder="500000000"
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className="pl-9 rounded-[12px] text-xs h-9 font-mono"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 3: Saluran Masuk & Delegasi Sales Rep */}
        <Card className="rounded-[20px] border border-border/80 shadow-sm">
          <CardHeader className="pb-3 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <span>Sumber Saluran, Penugasan & Prioritas</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Saluran Masuk (Source Channel)</Label>
                <Select value={source} onValueChange={(val) => setSource(val as LeadSource)}>
                  <SelectTrigger className="rounded-[12px] text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-[14px]">
                    <SelectItem value="WALK_IN" className="text-xs">Tamu Showroom (Walk-In)</SelectItem>
                    <SelectItem value="WEBSITE_CATALOG" className="text-xs">Katalog Web Showroom</SelectItem>
                    <SelectItem value="WHATSAPP_INQUIRY" className="text-xs">WhatsApp Gateway</SelectItem>
                    <SelectItem value="AI_ASSISTANT" className="text-xs">Konsultasi AI Gemini</SelectItem>
                    <SelectItem value="PHONE_INQUIRY" className="text-xs">Panggilan Telepon</SelectItem>
                    <SelectItem value="REFERRAL" className="text-xs">Rekomendasi (Referral)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Tugaskan ke Sales Rep</Label>
                {canAssign ? (
                  <Select value={assignedSalesId} onValueChange={setAssignedSalesId}>
                    <SelectTrigger className="rounded-[12px] text-xs h-9">
                      <SelectValue placeholder="Pilih Sales Rep..." />
                    </SelectTrigger>
                    <SelectContent className="rounded-[14px]">
                      {salesReps.map((sr: any) => (
                        <SelectItem key={sr.id} value={String(sr.id)} className="text-xs">
                          {sr.fullName} ({sr.role})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="h-9 px-3 rounded-[12px] bg-muted/40 border border-border/60 flex items-center text-xs text-muted-foreground font-mono">
                    Penugasan Otomatis (Round-Robin)
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Skala Prioritas Minat</Label>
                <div className="grid grid-cols-3 gap-1 pt-0.5">
                  {[
                    { val: 1, label: 'Biasa' },
                    { val: 2, label: 'Potensial' },
                    { val: 3, label: 'Prioritas' },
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

              <div className="space-y-1.5 md:col-span-3">
                <Label className="text-xs font-semibold">Catatan Kebutuhan / Preferensi Tambahan</Label>
                <Textarea
                  rows={3}
                  placeholder="Contoh: Konsumen minta informasi tukar tambah mobil lama Avanza 2018..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="rounded-[12px] text-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/dashboard/crm/pipeline')}
            className="rounded-[12px] text-xs h-9 px-4"
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={createLeadMutation.isPending}
            className="rounded-[12px] text-xs h-9 px-6 bg-primary text-primary-foreground font-semibold shadow-xs"
          >
            {createLeadMutation.isPending ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      </form>
    </div>
  );
};
