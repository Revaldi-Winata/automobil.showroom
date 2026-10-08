import React, { useState } from 'react';
import { Calendar, CheckCircle2, ShieldCheck, Car, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export const TestDrivePage: React.FC = () => {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    driverLicenseNo: '',
    modelName: 'Innova Zenix 2.0 Q Hybrid TSS',
    scheduledDate: '',
    timeSlot: '10:00 - 11:30 WIB',
    notes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Reservasi Jadwal Test Drive</h1>
        <p className="text-sm text-slate-500 mt-1">
          Pilih mobil impian Anda dan tentukan jadwal nyaman untuk uji kendara bersama perwakilan Sales kami.
        </p>
      </div>

      {isSubmitted ? (
        <Card className="border-emerald-200 bg-emerald-50/50 p-8 text-center space-y-4">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Permohonan Test Drive Berhasil Dikirim!</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Terima kasih, <strong>{formData.fullName}</strong>. Tim Sales kami akan menghubungi nomor <strong>{formData.phone}</strong> dalam kurun waktu 1x24 jam untuk konfirmasi ketersediaan unit.
          </p>
          <div className="pt-4">
            <Button onClick={() => setIsSubmitted(false)} variant="outline">
              Buat Jadwal Lain
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" /> Formulir Registrasi Test Drive
            </CardTitle>
            <CardDescription>
              Harap isi data diri dan informasi Surat Izin Mengemudi (SIM A) yang valid.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Nama Lengkap *</label>
                  <Input
                    required
                    placeholder="Contoh: Budi Santoso"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Nomor WhatsApp / Telepon *</label>
                  <Input
                    required
                    placeholder="Contoh: 081234567890"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Alamat Email</label>
                  <Input
                    type="email"
                    placeholder="budi@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Nomor SIM A (Wajib) *</label>
                  <Input
                    required
                    placeholder="16 Digit Nomor SIM A Anda"
                    value={formData.driverLicenseNo}
                    onChange={(e) => setFormData({ ...formData, driverLicenseNo: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Pilihan Unit Mobil *</label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                    value={formData.modelName}
                    onChange={(e) => setFormData({ ...formData, modelName: e.target.value })}
                  >
                    <option value="Innova Zenix 2.0 Q Hybrid TSS">Innova Zenix 2.0 Q Hybrid TSS</option>
                    <option value="Avanza 1.5 G CVT TSS">Avanza 1.5 G CVT TSS</option>
                    <option value="Honda HR-V 1.5 Turbo RS">Honda HR-V 1.5 Turbo RS</option>
                    <option value="Hyundai Ioniq 5 Long Range">Hyundai Ioniq 5 Long Range</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Tanggal Uji Kendara *</label>
                  <Input
                    type="date"
                    required
                    value={formData.scheduledDate}
                    onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Sesi Waktu *</label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                    value={formData.timeSlot}
                    onChange={(e) => setFormData({ ...formData, timeSlot: e.target.value })}
                  >
                    <option value="09:00 - 10:30 WIB">Pagi: 09:00 - 10:30 WIB</option>
                    <option value="10:30 - 12:00 WIB">Pagi: 10:30 - 12:00 WIB</option>
                    <option value="13:30 - 15:00 WIB">Siang: 13:30 - 15:00 WIB</option>
                    <option value="15:30 - 17:00 WIB">Sore: 15:30 - 17:00 WIB</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8">
                  Konfirmasi Pengajuan Test Drive
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
