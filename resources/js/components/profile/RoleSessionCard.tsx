import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { ShieldCheck, Building2, Laptop, LogOut } from 'lucide-react';

const ROLE_METADATA: Record<string, { title: string; department: string; description: string }> = {
  ADMIN: { title: 'Administrator Sistem', department: 'Operasional & Teknologi', description: 'Mengelola seluruh akses pengguna dan modul operasional dealer.' },
  MANAGEMENT: { title: 'Direksi & Manajemen', department: 'Manajemen Eksekutif', description: 'Memantau performa penjualan, menyetujui transaksi, dan laporan operasional.' },
  SALES_MANAGER: { title: 'Manajer Penjualan', department: 'Tim Penjualan', description: 'Mengkoordinasikan tim penjualan showroom dan persetujuan SPK pemesanan unit.' },
  SALES: { title: 'Sales Consultant', department: 'Tim Penjualan', description: 'Melayani calon pembeli mobil, jadwal test drive, dan penawaran harga.' },
  INVENTORY_STAFF: { title: 'Staf Inventaris Mobil', department: 'Gudang & Armada Mobil', description: 'Mencatat ketersediaan unit mobil showroom dan pengecekan fisik unit.' },
  SPARE_PART_STAFF: { title: 'Staf Suku Cadang', department: 'Gudang Suku Cadang', description: 'Mengelola stok suku cadang, mutasi gudang, dan penjualan langsung.' },
  FINANCE_STAFF: { title: 'Staf Keuangan & Kasir', department: 'Kasir & Keuangan', description: 'Menerima pembayaran transaksi, pencatatan kas, dan kuitansi resmi.' },
  WORKSHOP_STAFF: { title: 'Petugas Bengkel & Servis', department: 'Bengkel Servis', description: 'Mencatat pendaftaran servis mobil, jadwal mekanik, dan surat perintah kerja.' },
  CUSTOMER: { title: 'Pelanggan', department: 'Pelanggan Showroom', description: 'Memantau status pesanan mobil dan riwayat servis berkala.' },
};

export const RoleSessionCard: React.FC = () => {
  const { role, logout } = useAuth();
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  const meta = ROLE_METADATA[role || 'CUSTOMER'] || ROLE_METADATA.CUSTOMER;

  return (
    <>
      <Card className="rounded-xl border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            Peran & Sesi Aktif
          </CardTitle>
          <CardDescription>Hak akses operasional Anda di sistem AutoMobil.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-border bg-stone-50 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-foreground">{meta.title}</span>
              <Badge variant="info">Aktif</Badge>
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Departemen: {meta.department}
            </p>
            <p className="text-xs text-muted-foreground">{meta.description}</p>
          </div>

          <div className="rounded-lg border border-border p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
                <Laptop className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Sesi Peramban Saat Ini</p>
                <p className="text-xs text-muted-foreground">Terautentikasi melalui Sanctum Token</p>
              </div>
            </div>
            <Badge variant="success">Terhubung</Badge>
          </div>
        </CardContent>
        <CardFooter className="border-t border-border pt-4 flex justify-end">
          <Button type="button" variant="destructive" onClick={() => setIsLogoutOpen(true)}>
            <LogOut className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Keluar dari Sesi
          </Button>
        </CardFooter>
      </Card>

      <Dialog open={isLogoutOpen} onOpenChange={setIsLogoutOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LogOut className="h-4 w-4 text-destructive" strokeWidth={1.75} />
              Konfirmasi Keluar Sesi
            </DialogTitle>
            <DialogDescription>
              Anda akan keluar dari sesi dashboard saat ini dan perlu masuk kembali untuk mengakses sistem.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsLogoutOpen(false)}>
              Batal
            </Button>
            <Button type="button" variant="destructive" onClick={logout}>
              Keluar Sekarang
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
