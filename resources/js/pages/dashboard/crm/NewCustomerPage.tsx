import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { CustomerClassification } from '../../../types/crm';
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
import { ArrowLeft, UserPlus, ShieldCheck, MapPin, Briefcase, Phone, Mail, User } from 'lucide-react';

export const NewCustomerPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [identityNumber, setIdentityNumber] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [occupation, setOccupation] = useState('');
  const [classification, setClassification] = useState<CustomerClassification>('INDIVIDUAL_REGULAR');

  const createMutation = useMutation({
    mutationFn: async () => {
      return crmApi.createCustomer({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        identityNumber: identityNumber.trim() || undefined,
        address: address.trim() || undefined,
        city: city.trim() || undefined,
        occupation: occupation.trim() || undefined,
        classification,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-customers'] });
      toast.success(res.message || 'Pelanggan baru berhasil didaftarkan.');
      navigate('/dashboard/crm/customers');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mendaftarkan pelanggan baru.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      toast.error('Nama lengkap dan nomor WhatsApp wajib diisi.');
      return;
    }
    createMutation.mutate();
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
            onClick={() => navigate('/dashboard/crm/customers')}
            className="h-9 w-9 p-0 rounded-[10px] text-muted-foreground hover:text-foreground"
            aria-label="Kembali"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-black tracking-tight text-foreground">
              Pendaftaran Pelanggan Baru
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Registrasi profil lengkap konsumen, kontak resmi, dan klasifikasi keanggotaan showroom
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Identitas & Kontak */}
        <Card className="rounded-[20px] border border-border/80 shadow-sm">
          <CardHeader className="pb-3 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <span>Identitas Pokok & Klasifikasi</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="cust-name" className="text-xs font-semibold">
                  Nama Lengkap <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    id="cust-name"
                    required
                    placeholder="Contoh: Hendra Pratama"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-9 rounded-[12px] text-xs h-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cust-phone" className="text-xs font-semibold">
                  Nomor WhatsApp / Telepon <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    id="cust-phone"
                    required
                    placeholder="Contoh: 081234567890"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="pl-9 rounded-[12px] text-xs h-9 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cust-email" className="text-xs font-semibold">
                  Alamat Email (Opsional)
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    id="cust-email"
                    type="email"
                    placeholder="hendra@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9 rounded-[12px] text-xs h-9 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cust-nik" className="text-xs font-semibold">
                  Nomor Induk Kependudukan (NIK KTP)
                </Label>
                <div className="relative">
                  <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    id="cust-nik"
                    maxLength={16}
                    placeholder="3271xxxxxxxxxxxx"
                    value={identityNumber}
                    onChange={(e) => setIdentityNumber(e.target.value)}
                    className="pl-9 rounded-[12px] text-xs h-9 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="cust-class" className="text-xs font-semibold">
                  Klasifikasi Pelanggan
                </Label>
                <Select value={classification} onValueChange={(val) => setClassification(val as CustomerClassification)}>
                  <SelectTrigger id="cust-class" className="rounded-[12px] text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-[14px]">
                    <SelectItem value="INDIVIDUAL_REGULAR" className="text-xs">
                      Pelanggan Reguler (Individual)
                    </SelectItem>
                    <SelectItem value="INDIVIDUAL_VIP" className="text-xs">
                      Pelanggan Prioritas / VIP
                    </SelectItem>
                    <SelectItem value="CORPORATE" className="text-xs">
                      Entitas Korporasi / Perusahaan
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Alamat & Pekerjaan */}
        <Card className="rounded-[20px] border border-border/80 shadow-sm">
          <CardHeader className="pb-3 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              <span>Domisili & Pekerjaan</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="cust-address" className="text-xs font-semibold">
                  Alamat Lengkap KTP / Domisili
                </Label>
                <Textarea
                  id="cust-address"
                  rows={2}
                  placeholder="Jl. Boulevard Raya Blok A4 No. 12"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="rounded-[12px] text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cust-city" className="text-xs font-semibold">
                  Kota / Kabupaten
                </Label>
                <Input
                  id="cust-city"
                  placeholder="Jakarta Selatan"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="rounded-[12px] text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cust-job" className="text-xs font-semibold">
                  Profesi / Pekerjaan
                </Label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    id="cust-job"
                    placeholder="Wiraswasta / Manajer Keuangan"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    className="pl-9 rounded-[12px] text-xs h-9"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/dashboard/crm/customers')}
            className="rounded-[12px] text-xs h-9 px-4"
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={createMutation.isPending}
            className="rounded-[12px] text-xs h-9 px-6 bg-primary text-primary-foreground font-semibold shadow-xs"
          >
            {createMutation.isPending ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      </form>
    </div>
  );
};
