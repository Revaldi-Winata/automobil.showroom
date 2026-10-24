import React from 'react';
import {
  Settings,
  Database,
  Building2,
  Users,
  ShieldCheck,
  Server,
  Globe,
  Sliders,
  CheckCircle2,
  Check,
  Sun,
  Moon,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { BadgeIndicator } from '../../components/ui/badge-indicator';
import { Separator } from '../../components/ui/separator';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../../components/ui/breadcrumb';

export const SettingsPage: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const BRANCH_HUBS = [
    { name: 'SCBD Gallery Center', city: 'Jakarta Selatan', type: 'Flagship Showroom & EV Atelier', status: 'Active Online', stalls: '4 Bays' },
    { name: 'BSD Flagship Hub', city: 'Tangerang Selatan', type: 'Central Showroom & Main Workshop', status: 'Active Online', stalls: '6 Bays' },
    { name: 'PIK 2 Waterfront Hub', city: 'Jakarta Utara', type: 'Exclusive Delivery & Delivery Suite', status: 'Active Online', stalls: '2 Bays' },
    { name: 'Surabaya West Hub', city: 'Surabaya Barat', type: 'Regional Showroom & Service Center', status: 'Active Online', stalls: '4 Bays' },
    { name: 'Bandung Dago Gallery', city: 'Bandung', type: 'Boutique Gallery & Fast Charging Hub', status: 'Active Online', stalls: '2 Bays' },
  ];

  const ROLES_DIRECTORY = [
    { role: 'ADMIN', label: 'Super Administrator', user: 'Revaldi Winata', email: 'admin@automobil.local', scope: 'Full Access (11 Modules + System Settings)' },
    { role: 'SALES_MANAGER', label: 'Sales Director & Manager', user: 'Hendro Wijaya', email: 'manager@automobil.local', scope: 'SPK Approval, CRM Pipeline, Discounts' },
    { role: 'SALES', label: 'Senior Client Advisor', user: 'Faiz Rizqi', email: 'sales@automobil.local', scope: 'Leads, Inquiries, Test Drive Concierge, SPK' },
    { role: 'FINANCE_STAFF', label: 'Treasury & Finance Specialist', user: 'Rendy Wijaya', email: 'finance@automobil.local', scope: 'Payment Verification, Leasing Clearances, Refunds' },
    { role: 'INVENTORY_STAFF', label: 'Inventory & Fleet Officer', user: 'Revaldi Winata', email: 'inventory@automobil.local', scope: 'Vehicle VIN Registry, PDI Inspections, Multi-Hub Transfers' },
    { role: 'WORKSHOP_STAFF', label: 'Master Workshop Technician', user: 'Doni Pratama', email: 'workshop@automobil.local', scope: 'Service Work Orders, OEM Spare Parts Allocation' },
    { role: 'CUSTOMER', label: 'VIP Private Client', user: 'Budi Santoso', email: 'budi@gmail.com', scope: 'Customer Portal, Booking Passes, Service Passport' },
  ];

  return (
    <DashboardLayout>
      {/* Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1 pb-1">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/dashboard">
                {t('sidebar.workspace', 'Ruang Kerja')}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{t('sidebar.settings', 'Pengaturan Sistem')}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex items-center gap-2">
          <BadgeIndicator status="active" pulse>
            System Online (Production Ready)
          </BadgeIndicator>
        </div>
      </div>

      {/* Hero Header */}
      <Card className="p-6 rounded-[24px] bg-surface dark:bg-surface-dark border-zinc-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-tinted-md">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider font-semibold">
              Configuration & Infrastructure
            </span>
            <span className="px-2 py-0.5 rounded-[6px] text-[10px] font-mono uppercase tracking-wider font-bold bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
              Dealership OS v3.1.0
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Pengaturan Sistem & Infrastruktur Dealer
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xl">
            Konfigurasi koneksi basis data MySQL via XAMPP, arsitektur 7-role RBAC, jaringan cabang showroom, serta preferensi visual tema dan multi-bahasa.
          </p>
        </div>
      </Card>

      {/* Database & Backend Telemetry Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <Card className="p-6 rounded-[24px] shadow-tinted-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[12px] bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm">Status Basis Data MySQL / MariaDB</h3>
                <p className="text-[11px] text-zinc-500">XAMPP Server Localhost</p>
              </div>
            </div>
            <Badge variant="positive" className="text-xs px-2.5 py-0.5 rounded-[8px]">
              Connected
            </Badge>
          </div>

          <Separator />

          <div className="space-y-2.5 text-xs font-mono">
            <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-800">
              <span className="text-zinc-500">Host & Port</span>
              <span className="font-bold">localhost:3306</span>
            </div>
            <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-800">
              <span className="text-zinc-500">Database Name</span>
              <span className="font-bold">autodealer_db</span>
            </div>
            <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-800">
              <span className="text-zinc-500">Prisma ORM Synchronization</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">100% In Sync</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-zinc-500">Seeded Records</span>
              <span className="font-bold">Users, Vehicles, Parts, Orders Active</span>
            </div>
          </div>
        </Card>

        {/* System Preferences Card */}
        <Card className="p-6 rounded-[24px] shadow-tinted-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[12px] bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-sky-400">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm">Preferensi Antarmuka Pengguna</h3>
                <p className="text-[11px] text-zinc-500">Tema dan Lokalisasi Bahasa</p>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">Tema Visual Antarmuka</p>
                <p className="text-[11px] text-zinc-500">Monochrome luxury Light / Dark Mode</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={toggleTheme}
                className="rounded-[10px] text-xs gap-1.5"
              >
                {isDark ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">Bahasa Operasional (Localization)</p>
                <p className="text-[11px] text-zinc-500">Bahasa Indonesia (ID) & English (EN)</p>
              </div>
              <div className="flex items-center gap-1.5 bg-zinc-200 dark:bg-zinc-800 p-1 rounded-[10px]">
                <button
                  type="button"
                  onClick={() => setLanguage('id')}
                  className={`px-2.5 py-1 rounded-[8px] text-[11px] font-bold transition ${
                    language === 'id' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-500'
                  }`}
                >
                  ID
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2.5 py-1 rounded-[8px] text-[11px] font-bold transition ${
                    language === 'en' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-500'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Network Branches List Card */}
      <Card className="rounded-[24px] shadow-tinted-md p-6 mt-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-zinc-500" />
            <h3 className="font-bold text-sm">Jaringan Cabang Showroom Resmi (Multi-Hub)</h3>
          </div>
          <Badge variant="outline" className="text-xs">
            5 Hub Aktif
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          {BRANCH_HUBS.map((hub, idx) => (
            <div
              key={idx}
              className="p-4 rounded-[16px] bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-bold text-xs">{hub.name}</h4>
                  <Badge variant="positive" className="text-[10px] px-2 py-0.2">
                    {hub.status}
                  </Badge>
                </div>
                <p className="text-[11px] text-zinc-500">{hub.city} · {hub.stalls}</p>
                <p className="text-[11px] text-zinc-400 mt-1">{hub.type}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* RBAC 7-Role Directory Card */}
      <Card className="rounded-[24px] shadow-tinted-md p-6 mt-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-zinc-500" />
            <h3 className="font-bold text-sm">Direktori Akses Peran Pengguna (7-Role RBAC Architecture)</h3>
          </div>
          <Badge variant="outline" className="text-xs font-mono">
            JWT Guarded
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          {ROLES_DIRECTORY.map((item, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-[16px] bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 flex items-start gap-3"
            >
              <div className="w-8 h-8 rounded-[10px] bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5">
                {item.role.slice(0, 2)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="font-bold text-xs truncate">{item.label}</p>
                  <Badge variant="outline" className="text-[10px] font-mono shrink-0">
                    {item.role}
                  </Badge>
                </div>
                <p className="text-[11px] text-zinc-500 font-mono mt-0.5">{item.user} ({item.email})</p>
                <p className="text-[10px] text-zinc-400 mt-1">{item.scope}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </DashboardLayout>
  );
};

export default SettingsPage;
