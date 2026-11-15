import React, { useState } from 'react';
import { UserRole } from '../../types/auth';
import { DEMO_USERS } from '../../context/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  Sparkles,
  Shield,
  Briefcase,
  Users,
  Car,
  Package,
  Receipt,
  Wrench,
  UserCheck,
  Loader2,
  ArrowRight,
} from 'lucide-react';

interface QuickDemoLoginModalProps {
  onSelectRole: (role: UserRole) => Promise<void>;
  loading?: boolean;
}

// Metadata deskripsi dan ikon setiap peran sistem untuk kejelasan pengujian
const ROLE_METADATA: Record<
  UserRole,
  { label: string; description: string; icon: React.ElementType; badgeVariant: 'default' | 'secondary' | 'outline' }
> = {
  ADMIN: {
    label: 'System Administrator',
    description: 'Akses penuh kontrol sistem, manajemen staf, konfigurasi dan audit log.',
    icon: Shield,
    badgeVariant: 'default',
  },
  MANAGEMENT: {
    label: 'Direksi / Eksekutif',
    description: 'Akses laporan analitik profitabilitas, performa penjualan, dan margin showroom.',
    icon: Briefcase,
    badgeVariant: 'secondary',
  },
  SALES_MANAGER: {
    label: 'Sales Manager',
    description: 'Persetujuan diskon SPK di atas Rp 5jt, tinjauan pipeline prospek, dan alokasi unit.',
    icon: Users,
    badgeVariant: 'secondary',
  },
  SALES: {
    label: 'Sales Consultant',
    description: 'Penerbitan surat penawaran (Quotation), booking unit mobil, dan follow-up prospek.',
    icon: Car,
    badgeVariant: 'outline',
  },
  INVENTORY_STAFF: {
    label: 'Staf Inventaris Mobil',
    description: 'Penerimaan unit fisik mobil showroom, inspeksi kelaikan, dan pembaruan status unit.',
    icon: Package,
    badgeVariant: 'outline',
  },
  SPARE_PART_STAFF: {
    label: 'Staf Gudang Sparepart',
    description: 'Kelola katalog & stok suku cadang, barang masuk supplier, dan stok opname gudang.',
    icon: Package,
    badgeVariant: 'outline',
  },
  FINANCE_STAFF: {
    label: 'Staf Finansial & Kasir',
    description: 'Verifikasi pembayaran Kasir Showroom, Kasir Bengkel, Kasir Sparepart, dan leasing.',
    icon: Receipt,
    badgeVariant: 'outline',
  },
  WORKSHOP_STAFF: {
    label: 'SA / Admin Bengkel',
    description: 'Kelola antrean servis, check-in reservasi, SPK bengkel, dan penugasan mekanik.',
    icon: Wrench,
    badgeVariant: 'outline',
  },
  CUSTOMER: {
    label: 'Pelanggan Showroom',
    description: 'Eksplorasi katalog mobil, pengajuan jadwal uji kendara (Test Drive), dan reservasi unit.',
    icon: UserCheck,
    badgeVariant: 'outline',
  },
};

export const QuickDemoLoginModal: React.FC<QuickDemoLoginModalProps> = ({
  onSelectRole,
  loading = false,
}) => {
  const [open, setOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  const handleRoleClick = async (role: UserRole) => {
    setSelectedRole(role);
    try {
      await onSelectRole(role);
      setOpen(false);
    } catch {
      // Error ditangani oleh parent component
    } finally {
      setSelectedRole(null);
    }
  };

  return (
    <>
      {/* Tombol pemicu tunggal - dapat dihapus kapan saja dengan menghapus baris pemanggilan komponen ini */}
      <div className="pt-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
          disabled={loading}
          className="w-full h-10 rounded-[12px] border-dashed border-border/80 hover:border-foreground/40 bg-muted/20 hover:bg-muted/50 text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center justify-center gap-2 transition-all shadow-none"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
          <span>Quick Demo Login (8 System Roles)</span>
        </Button>
      </div>

      {/* Dialog modal pemilih akun demo */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-[24px] p-6 sm:p-8">
          <DialogHeader className="space-y-1.5 text-left border-b pb-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-[10px] bg-primary/10 flex items-center justify-center text-primary">
                <Sparkles className="h-4 w-4 text-amber-500" />
              </div>
              <DialogTitle className="text-lg font-bold tracking-tight">
                Quick Demo Login (8 System Roles)
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Pilih salah satu peran pengguna di bawah untuk login instan ke AutoMobil IMS tanpa
              perlu memasukkan password secara manual.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
            {(Object.keys(DEMO_USERS) as UserRole[]).map((role) => {
              const meta = ROLE_METADATA[role];
              const demoUser = DEMO_USERS[role];
              const isCurrentSelected = selectedRole === role && loading;
              const Icon = meta.icon;

              return (
                <button
                  key={role}
                  type="button"
                  disabled={loading}
                  onClick={() => handleRoleClick(role)}
                  className="flex flex-col text-left p-3.5 rounded-[16px] border border-border/80 bg-card hover:bg-muted/50 hover:border-foreground/30 transition-all duration-200 group relative disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-7 w-7 rounded-[8px] bg-muted flex items-center justify-center text-foreground shrink-0 group-hover:scale-105 transition-transform">
                        <Icon className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground" />
                      </div>
                      <Badge variant={meta.badgeVariant} className="text-[10px] font-mono px-2 py-0">
                        {role}
                      </Badge>
                    </div>

                    {isCurrentSelected ? (
                      <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    )}
                  </div>

                  <p className="text-xs font-bold text-foreground truncate">{demoUser.name}</p>
                  <p className="text-[11px] font-mono text-muted-foreground truncate mb-1.5">
                    {demoUser.email}
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2 mt-auto">
                    {meta.description}
                  </p>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
