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
import { NumericInput } from '../../../components/ui/numeric-input';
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
  TrendingUp,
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

      if (!finalCustomerId) {
        throw new Error('Pilih atau buat profil calon konsumen terlebih dahulu.');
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

  const isSubmitDisabled =
    createLeadMutation.isPending ||
    (customerMode === 'EXISTING' ? !selectedCustomerId : !newCustName.trim() || !newCustPhone.trim());

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Header Bar */}
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => navigate('/dashboard/crm/pipeline')}
          aria-label="Kembali"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
        </Button>
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Pencatatan Prospek Baru
          </h1>
          <p className="text-sm text-muted-foreground">
            Registrasi alur peluang penjualan baru, unit yang diminati, dan delegasi sales rep
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Calon Konsumen */}
        <Card>
          <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
              <User className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              <span>Data Calon Konsumen</span>
            </CardTitle>
            <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-lg">
              <Button
                type="button"
                size="sm"
                variant={customerMode === 'EXISTING' ? 'default' : 'ghost'}
                onClick={() => setCustomerMode('EXISTING')}
              >
                Konsumen Terdaftar
              </Button>
              <Button
                type="button"
                size="sm"
                variant={customerMode === 'NEW' ? 'default' : 'ghost'}
                onClick={() => setCustomerMode('NEW')}
              >
                Konsumen Baru
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            {customerMode === 'EXISTING' ? (
              <div className="space-y-1.5">
                <Label>
                  Pilih Konsumen Terdaftar <span className="text-destructive">*</span>
                </Label>
                <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Ketik atau pilih nama konsumen..." />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((c: any) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.fullName} - {c.phone} ({c.classification || 'REGULAR'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="new-cust-name">
                    Nama Lengkap <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="new-cust-name"
                    required
                    placeholder="Contoh: Anton Wijaya"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-cust-phone">
                    Nomor WhatsApp <span className="text-destructive">*</span>
                  </Label>
                  <NumericInput
                    id="new-cust-phone"
                    required
                    placeholder="081234567890"
                    value={newCustPhone}
                    onValueChange={setNewCustPhone}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-cust-email">Alamat Email</Label>
                  <Input
                    id="new-cust-email"
                    type="email"
                    placeholder="anton@example.com"
                    value={newCustEmail}
                    onChange={(e) => setNewCustEmail(e.target.value)}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Section 2: Unit Kendaraan & Estimasi Nilai */}
        <Card>
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
              <Car className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              <span>Unit Kendaraan Minat &amp; Budget</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Unit Showroom yang Diminati</Label>
                <Select value={interestedVehicleId} onValueChange={setInterestedVehicleId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih unit fisik..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">
                      Belum Memilih Unit Spesifik (Tanya Umum)
                    </SelectItem>
                    {vehicles.map((v: any) => {
                      const vehicleName = `${v.brand?.name || v.brand || ''} ${v.model?.name || v.model || ''} ${v.variant?.name || v.variant || ''}`.trim() || 'Unit Kendaraan';
                      return (
                        <SelectItem key={v.id} value={String(v.id)}>
                          {vehicleName} ({v.manufactureYear}) - Rp {(Number(v.price) / 1_000_000).toLocaleString('id-ID')} Jt
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-budget">Estimasi Rentang Budget Konsumen (IDR)</Label>
                <NumericInput
                  id="lead-budget"
                  placeholder="500000000"
                  value={budgetRange}
                  onValueChange={setBudgetRange}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 3: Saluran Masuk & Delegasi Sales Rep */}
        <Card>
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              <span>Sumber Saluran, Penugasan &amp; Prioritas</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Saluran Masuk</Label>
                <Select value={source} onValueChange={(val) => setSource(val as LeadSource)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WALK_IN">Tamu Showroom (Walk-In)</SelectItem>
                    <SelectItem value="WEBSITE_CATALOG">Katalog Web Showroom</SelectItem>
                    <SelectItem value="WHATSAPP_INQUIRY">WhatsApp Gateway</SelectItem>
                    <SelectItem value="AI_ASSISTANT">Konsultasi AI Gemini</SelectItem>
                    <SelectItem value="PHONE_INQUIRY">Panggilan Telepon</SelectItem>
                    <SelectItem value="REFERRAL">Rekomendasi (Referral)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Tugaskan ke Sales Rep</Label>
                {canAssign ? (
                  <Select value={assignedSalesId} onValueChange={setAssignedSalesId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Sales Rep..." />
                    </SelectTrigger>
                    <SelectContent>
                      {salesReps.map((sr: any) => (
                        <SelectItem key={sr.id} value={String(sr.id)}>
                          {sr.fullName} ({sr.role})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="h-10 px-3 rounded-lg bg-stone-100 border border-border flex items-center text-xs text-muted-foreground font-mono">
                    Penugasan Otomatis (Round-Robin)
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Skala Prioritas Minat</Label>
                <div className="grid grid-cols-3 gap-1.5 pt-0.5">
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
                    >
                      {p.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-3">
                <Label htmlFor="lead-notes">Catatan Kebutuhan / Preferensi Tambahan</Label>
                <Textarea
                  id="lead-notes"
                  rows={3}
                  placeholder="Contoh: Konsumen minta informasi tukar tambah mobil lama Avanza 2018..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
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
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={isSubmitDisabled}
          >
            {createLeadMutation.isPending ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      </form>
    </div>
  );
};
