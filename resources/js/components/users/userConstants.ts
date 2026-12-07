import { UserRole } from '../../types/auth';

export type BadgeVariant = 'default' | 'secondary' | 'outline' | 'destructive' | 'success' | 'warning' | 'danger' | 'info';

export interface RoleConfig {
  label: string;
  badgeVariant: BadgeVariant;
  description: string;
}

export const ROLE_CONFIG: Record<UserRole, RoleConfig> = {
  ADMIN: {
    label: 'Administrator',
    badgeVariant: 'default',
    description: 'Akses penuh ke seluruh konfigurasi sistem',
  },
  MANAGEMENT: {
    label: 'Manajemen Eksekutif',
    badgeVariant: 'info',
    description: 'Akses laporan, analitik, dan persetujuan',
  },
  SALES_MANAGER: {
    label: 'Manajer Penjualan',
    badgeVariant: 'info',
    description: 'Pengawasan tim penjualan dan persetujuan diskon',
  },
  SALES: {
    label: 'Sales Executive',
    badgeVariant: 'secondary',
    description: 'Manajemen prospek dan pemesanan unit kendaraan',
  },
  INVENTORY_STAFF: {
    label: 'Staf Gudang Mobil',
    badgeVariant: 'warning',
    description: 'Manajemen armada dan stok showroom',
  },
  SPARE_PART_STAFF: {
    label: 'Staf Suku Cadang',
    badgeVariant: 'warning',
    description: 'Katalog suku cadang dan kasir penjualan part',
  },
  WORKSHOP_STAFF: {
    label: 'Staf Bengkel & SA',
    badgeVariant: 'success',
    description: 'Penerimaan servis dan surat perintah kerja',
  },
  FINANCE_STAFF: {
    label: 'Staf Keuangan & Kasir',
    badgeVariant: 'success',
    description: 'Verifikasi pembayaran dan pembukuan kasir',
  },
  CUSTOMER: {
    label: 'Pelanggan',
    badgeVariant: 'outline',
    description: 'Akun pelanggan showroom dan bengkel',
  },
};

export const SELECTABLE_ROLES: UserRole[] = [
  'SALES',
  'SALES_MANAGER',
  'INVENTORY_STAFF',
  'SPARE_PART_STAFF',
  'FINANCE_STAFF',
  'WORKSHOP_STAFF',
  'MANAGEMENT',
  'ADMIN',
];
