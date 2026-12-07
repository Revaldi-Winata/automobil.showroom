import React from 'react';
import {
  LayoutDashboard,
  Users,
  Car,
  TrendingUp,
  Receipt,
  FileText,
  Lock,
  ShieldCheck,
  CalendarCheck,
  BrainCircuit,
  Truck,
  ClipboardCheck,
  Database,
  Building2,
  RefreshCw,
  History,
  Wrench,
  Package,
  Boxes,
  BarChart3,
  Palette,
  Inbox,
  KeyRound,
  MessageSquare,
  CreditCard,
  UserCheck,
} from 'lucide-react';
import { UserRole } from '../../types/auth';

export interface NavSubItem {
  id: string;
  title: string;
  href: string;
  badge?: string;
  allowedRoles?: UserRole[];
}

export type BadgeType = 'inquiries' | 'pipeline' | 'test-drives' | 'finance' | 'messages';

export interface NavItem {
  id: string;
  title: string;
  href: string;
  icon: React.ElementType;
  badgeType?: BadgeType;
  badge?: string;
  badgeVariant?: 'default' | 'outline' | 'secondary' | 'emerald' | 'destructive';
  allowedRoles?: UserRole[];
  children?: NavSubItem[];
}

export interface NavGroup {
  groupId: string;
  groupTitle: string;
  allowedRoles?: UserRole[];
  items: NavItem[];
}

export const STAFF_ROLES: UserRole[] = [
  'ADMIN',
  'SALES',
  'SALES_MANAGER',
  'FINANCE_STAFF',
  'INVENTORY_STAFF',
  'WORKSHOP_STAFF',
  'SPARE_PART_STAFF',
  'MANAGEMENT',
];

export const BACKOFFICE_NAV_GROUPS: NavGroup[] = [
  {
    groupId: 'overview-intelligence',
    groupTitle: 'Overview & Telemetri',
    allowedRoles: STAFF_ROLES,
    items: [
      {
        id: 'dashboard',
        title: 'Dashboard',
        href: '/dashboard',
        icon: LayoutDashboard,
        allowedRoles: STAFF_ROLES,
      },
      {
        id: 'messages',
        title: 'Pesan',
        href: '/dashboard/messages',
        icon: MessageSquare,
        badgeType: 'messages',
        allowedRoles: STAFF_ROLES,
      },
    ],
  },
  {
    groupId: 'prospek-penjualan',
    groupTitle: 'Prospek & Penjualan',
    allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF', 'INVENTORY_STAFF', 'MANAGEMENT'],
    items: [
      {
        id: 'crm-inquiries',
        title: 'Pesan Masuk Web',
        href: '/dashboard/web-messages',
        icon: Inbox,
        badgeType: 'inquiries',
        allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER'],
      },
      {
        id: 'crm-pipeline',
        title: 'Tamu & Prospek',
        href: '/dashboard/crm/pipeline',
        icon: TrendingUp,
        badgeType: 'pipeline',
        allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
      },
      {
        id: 'test-drives',
        title: 'Test Drive',
        href: '/dashboard/test-drives',
        icon: KeyRound,
        badgeType: 'test-drives',
        allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER'],
      },
      {
        id: 'sales-quotations',
        title: 'Penawaran Harga',
        href: '/dashboard/sales/quotations',
        icon: FileText,
        allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER'],
      },
      {
        id: 'sales-bookings',
        title: 'Booking Unit',
        href: '/dashboard/sales/bookings',
        icon: Lock,
        allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF'],
      },
      {
        id: 'sales-orders',
        title: 'Surat Pesanan (SPK)',
        href: '/dashboard/sales/orders',
        icon: Receipt,
        allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF'],
      },
      {
        id: 'after-sales-mgmt',
        title: 'Serah Terima & Garansi',
        href: '/dashboard/after-sales',
        icon: ShieldCheck,
        allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'INVENTORY_STAFF'],
      },
      {
        id: 'crm-customers',
        title: 'Data Pelanggan',
        href: '/dashboard/crm/customers',
        icon: Users,
        allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER'],
      },
      {
        id: 'crm-activities',
        title: 'Jadwal Kontak',
        href: '/dashboard/crm/activities',
        icon: CalendarCheck,
        allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER'],
      },
      {
        id: 'crm-analytics',
        title: 'Rekap & Analisis CRM',
        href: '/dashboard/crm/analytics',
        icon: BrainCircuit,
        allowedRoles: ['ADMIN', 'SALES_MANAGER', 'MANAGEMENT'],
      },
    ],
  },
  {
    groupId: 'inventory-fleet',
    groupTitle: 'Inventaris & Showroom',
    allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT'],
    items: [
      {
        id: 'inv-stock',
        title: 'Stok Mobil',
        href: '/dashboard/inventory/stock',
        icon: Car,
        allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'MANAGEMENT'],
      },
      {
        id: 'inv-procurement',
        title: 'Pengadaan Unit',
        href: '/dashboard/inventory/procurement',
        icon: Truck,
        allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT'],
      },
      {
        id: 'inv-inspections',
        title: 'Inspeksi Fisik',
        href: '/dashboard/inventory/inspections',
        icon: ClipboardCheck,
        allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT'],
      },
      {
        id: 'inv-approvals',
        title: 'Persetujuan Masuk',
        href: '/dashboard/inventory/approvals',
        icon: ShieldCheck,
        allowedRoles: ['ADMIN', 'MANAGEMENT'],
      },
      {
        id: 'inv-master',
        title: 'Master Mobil',
        href: '/dashboard/inventory/master-data',
        icon: Database,
        allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'MANAGEMENT'],
      },
    ],
  },
  {
    groupId: 'finance-settlement',
    groupTitle: 'Keuangan & Kasir Dealer',
    allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT', 'SALES_MANAGER', 'INVENTORY_STAFF', 'SALES', 'WORKSHOP_STAFF', 'SPARE_PART_STAFF'],
    items: [
      {
        id: 'fin-analytics',
        title: 'Analitik Kasir',
        href: '/dashboard/finance/analytics',
        icon: TrendingUp,
        allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'],
      },
      {
        id: 'fin-payments',
        title: 'Kasir Showroom',
        href: '/dashboard/finance/payments',
        icon: Receipt,
        badgeType: 'finance',
        allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'],
      },
      {
        id: 'fin-workshop-cashier',
        title: 'Kasir Workshop',
        href: '/dashboard/finance/workshop-cashier',
        icon: Wrench,
        allowedRoles: ['ADMIN', 'FINANCE_STAFF'],
      },
      {
        id: 'fin-leasing',
        title: 'Aplikasi Leasing',
        href: '/dashboard/finance/financing',
        icon: Building2,
        allowedRoles: ['ADMIN', 'FINANCE_STAFF'],
      },
      {
        id: 'fin-logs',
        title: 'Log Transaksi Kasir',
        href: '/dashboard/finance/logs',
        icon: History,
        allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT', 'SALES_MANAGER', 'WORKSHOP_STAFF', 'SPARE_PART_STAFF'],
      },
    ],
  },
  {
    groupId: 'operational-workshop',
    groupTitle: 'Operasional Bengkel & Servis',
    allowedRoles: ['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'],
    items: [
      {
        id: 'ws-orders',
        title: 'Operasional & SPK Servis',
        href: '/dashboard/workshop/orders',
        icon: ClipboardCheck,
        allowedRoles: ['ADMIN', 'WORKSHOP_STAFF'],
      },
      {
        id: 'ws-logs',
        title: 'Log Riwayat Servis',
        href: '/dashboard/workshop/logs',
        icon: History,
        allowedRoles: ['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'],
      },
      {
        id: 'ws-mechanics',
        title: 'Master Data Mekanik',
        href: '/dashboard/workshop/mechanics',
        icon: Users,
        allowedRoles: ['ADMIN', 'WORKSHOP_STAFF'],
      },
      {
        id: 'ws-analytics',
        title: 'Analitik Bengkel',
        href: '/dashboard/workshop/analytics',
        icon: BarChart3,
        allowedRoles: ['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'],
      },
    ],
  },
  {
    groupId: 'spare-parts-inventory',
    groupTitle: 'Gudang Suku Cadang',
    allowedRoles: ['ADMIN', 'SPARE_PART_STAFF', 'MANAGEMENT'],
    items: [
      {
        id: 'sp-catalog',
        title: 'Stok & Katalog',
        href: '/dashboard/spare-parts/inventory',
        icon: Boxes,
        allowedRoles: ['ADMIN', 'SPARE_PART_STAFF'],
      },
      {
        id: 'sp-movements',
        title: 'Mutasi & Barang Masuk',
        href: '/dashboard/spare-parts/stock-movements',
        icon: RefreshCw,
        allowedRoles: ['ADMIN', 'SPARE_PART_STAFF'],
      },
      {
        id: 'sp-analytics',
        title: 'Analitik Stok',
        href: '/dashboard/spare-parts/analytics',
        icon: BarChart3,
        allowedRoles: ['ADMIN', 'SPARE_PART_STAFF', 'MANAGEMENT'],
      },
    ],
  },
  {
    groupId: 'administration',
    groupTitle: 'Sistem & Pengaturan',
    allowedRoles: ['ADMIN'],
    items: [
      {
        id: 'users-management',
        title: 'Manajemen Staf & Akses',
        href: '/dashboard/users',
        icon: Users,
        allowedRoles: ['ADMIN'],
      },
      {
        id: 'ui-fixed',
        title: 'UI/UX Fixed',
        href: '/dashboard/ui-fixed',
        icon: Palette,
        allowedRoles: ['ADMIN'],
      },
    ],
  },
];

export const CUSTOMER_NAV_ITEMS: NavItem[] = [
  { id: 'overview', title: 'Beranda', href: '/dashboard', icon: LayoutDashboard },
  { id: 'chat', title: 'Chat Sales', href: '/dashboard/chat', icon: MessageSquare },
  { id: 'orders', title: 'Pembelian Saya', href: '/dashboard/my-orders', icon: Receipt },
  { id: 'test-drives', title: 'Test Drive', href: '/dashboard/my-test-drives', icon: KeyRound },
  { id: 'trade-in', title: 'Tukar Tambah', href: '/dashboard/my-trade-in', icon: RefreshCw },
  { id: 'services', title: 'Servis & Garansi', href: '/dashboard/my-services', icon: Wrench },
  { id: 'payments', title: 'Pembayaran', href: '/dashboard/my-payments', icon: CreditCard },
];

export const CUSTOMER_NAV_GROUPS: NavGroup[] = [
  {
    groupId: 'customer-portal',
    groupTitle: 'Menu Layanan',
    allowedRoles: ['CUSTOMER'],
    items: CUSTOMER_NAV_ITEMS,
  },
];

