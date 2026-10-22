import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  CarFront,
  Users,
  Wrench,
  Settings,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  Layers,
  Component,
  LayoutDashboard,
  LucideIcon,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from '../../components/ui/button';
import { Card, CardTitle } from '../../components/ui/card';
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

export type OperationalModuleType = 'inventory' | 'crm' | 'workshop' | 'settings';

interface ModuleConfig {
  type: OperationalModuleType;
  titleKey: string;
  defaultTitle: string;
  breadcrumbLabel: string;
  description: string;
  icon: LucideIcon;
  badgeTag: string;
  stats: {
    label: string;
    value: string;
    trend?: string;
  }[];
  features: {
    title: string;
    description: string;
    tag: string;
  }[];
}

const MODULE_CONFIGS: Record<OperationalModuleType, ModuleConfig> = {
  inventory: {
    type: 'inventory',
    titleKey: 'sidebar.inventory',
    defaultTitle: 'Inventaris Unit Showroom',
    breadcrumbLabel: 'Inventaris Unit',
    description:
      'Sistem inventaris terpadu untuk alokasi fisik unit showroom, pencatatan kode VIN 17-karakter, pelacakan batch armada transit pabrik, serta integrasi endpoint backend /api/vehicles.',
    icon: CarFront,
    badgeTag: 'Vehicle Registry & Fleet Ops',
    stats: [
      { label: 'Total Unit Terdaftar', value: '142 Unit', trend: '+12 unit bulan ini' },
      { label: 'Ready Showroom Floor', value: '86 Unit', trend: 'Siap display' },
      { label: 'Dalam Bay PDI / QA', value: '18 Unit', trend: 'Pemeriksaan aktif' },
      { label: 'Reserved / Booking SPK', value: '38 Unit', trend: 'Terkunci DP' },
    ],
    features: [
      {
        title: 'Alokasi Fisik & Masked VIN Registry',
        description:
          'Pencatatan nomor rangka unit dengan validasi checksum otomatis dan sinkronisasi status ke database MySQL transactional.',
        tag: 'Live Backend Ready',
      },
      {
        title: 'Checklist 10-Titik Pre-Delivery Inspection (PDI)',
        description:
          'Prosedur quality assurance pra-serah terima yang terintegrasi dengan modul bengkel teknisi profesional.',
        tag: 'PDI Bay Protocol',
      },
      {
        title: 'Log Mutasi & Perpindahan Antar Cabang',
        description:
          'Jejak audit pemindahan fisik unit antara BSD Flagship, SCBD Gallery, PIK 2, dan Surabaya West Hub.',
        tag: 'Multi-Branch Sync',
      },
      {
        title: 'Filtering Komprehensif Berdasarkan Kategori',
        description:
          'Segmentasi instan armada EV Fleet, Luxury SUVs, dan Executive Touring Sedan berakurasi tinggi.',
        tag: 'Smart Cataloging',
      },
    ],
  },
  crm: {
    type: 'crm',
    titleKey: 'sidebar.crm',
    defaultTitle: 'CRM & Manajemen Test Drive',
    breadcrumbLabel: 'CRM & Test Drive',
    description:
      'Konsol relasi pelanggan eksklusif, orkestrasi jadwal test drive unit flagship, manajemen pipeline prospek SPK, serta riwayat interaksi personal.',
    icon: Users,
    badgeTag: 'VIP Client Care & Test Drives',
    stats: [
      { label: 'Prospek VIP Aktif', value: '64 Kontak', trend: '+18 prospek baru' },
      { label: 'Test Drive Hari Ini', value: '8 Sesi', trend: '100% kapasitas terisi' },
      { label: 'Pipeline Nilai SPK', value: '€1.42M', trend: 'Target kuartal berjalan' },
      { label: 'Rasio Konversi Showroom', value: '28.4%', trend: 'Di atas rata-rata industri' },
    ],
    features: [
      {
        title: 'Profil Konsumen 360° & Preferensi Unit',
        description:
          'Perekaman riwayat minat model mobil, kapasitas daya beli, serta preferensi powertrain elektrifikasi atau performa ICE.',
        tag: 'Client Intelligence',
      },
      {
        title: 'Penjadwalan Interaktif Slot Test Drive',
        description:
          'Sistem alokasi unit armada test drive dengan pencegahan double-booking dan verifikasi SIM resmi otomatis.',
        tag: 'Reservation Grid',
      },
      {
        title: 'Pipeline Surat Pemesanan Kendaraan (SPK)',
        description:
          'Penghubung langsung bukti deposit DP bank transfer dengan status soft-lock inventaris di konsol operasional.',
        tag: 'Order Locking',
      },
      {
        title: 'Notifikasi Multi-Saluran & WhatsApp Concierge',
        description:
          'Pengingat jadwal pertemuan dan status serah terima unit secara personal langsung ke gawai pelanggan.',
        tag: 'Automated Messaging',
      },
    ],
  },
  workshop: {
    type: 'workshop',
    titleKey: 'sidebar.workshop',
    defaultTitle: 'Bengkel & Layanan Purnajual',
    breadcrumbLabel: 'Bengkel & Servis',
    description:
      'Pusat kontrol bengkel resmi AutoMobil, alokasi stall teknisi ahli, pemeliharaan berkala, manajemen garansi 3-tahun, dan log suku cadang asli.',
    icon: Wrench,
    badgeTag: 'Aftersales & Workshop Operations',
    stats: [
      { label: 'Stall Servis Aktif', value: '12 / 16 Stall', trend: '75% utilisasi' },
      { label: 'Antrian Servis Hari Ini', value: '24 Unit', trend: 'Estimasi on-time 96%' },
      { label: 'Rata-rata Waktu Siklus', value: '1.8 Jam', trend: 'Standar express service' },
      { label: 'Klaim Garansi Pabrik', value: '3 Pending', trend: 'SLA < 24 jam' },
    ],
    features: [
      {
        title: 'Papan Dispatch Stall Teknisi Real-Time',
        description:
          'Visualisasi pemanfaatan stall bengkel, jadwal kerja mekanik bersertifikat, dan estimasi waktu selesai.',
        tag: 'Bay Telemetry',
      },
      {
        title: 'Integrasi Modul Aftersales Backend',
        description:
          'Sinkronisasi riwayat servis berkala ke entitas service order dan kartu inspeksi digital kendaraan.',
        tag: 'Service API Synced',
      },
      {
        title: 'Katalog & Inventaris Suku Cadang Resmi',
        description:
          'Pencatatan suku cadang orisinal pabrikan dengan level batas minimum re-order otomatis.',
        tag: 'Parts Inventory',
      },
      {
        title: 'Digital Work Order & Bukti Foto Audit',
        description:
          'Formulir penerimaan servis digital dengan checklist sebelum dan sesudah pengerjaan beserta tanda tangan pelanggan.',
        tag: 'Digital Inspection',
      },
    ],
  },
  settings: {
    type: 'settings',
    titleKey: 'sidebar.settings',
    defaultTitle: 'Pengaturan & Konfigurasi Sistem',
    breadcrumbLabel: 'Pengaturan Sistem',
    description:
      'Tata kelola sistem terpusat Dealership OS: manajemen hak akses berbasis peran (RBAC), kunci API telemetri cabang, preferensi audit log, dan lokalisasi antarmuka.',
    icon: Settings,
    badgeTag: 'System Administration & Governance',
    stats: [
      { label: 'Akun Staf Terdaftar', value: '28 Staf', trend: '5 Peran Aktif' },
      { label: 'Hub Cabang Terkoneksi', value: '5 Lokasi', trend: 'Semua latency < 45ms' },
      { label: 'Enkripsi & Keamanan', value: '2FA Enforced', trend: 'JWT Session Active' },
      { label: 'Retensi Audit Log', value: '365 Hari', trend: 'Tersimpan aman' },
    ],
    features: [
      {
        title: 'Matriks Peran & Hak Akses (RBAC)',
        description:
          'Konfigurasi hak otorisasi untuk Sales Manager, Inventory Staff, Finance Staff, dan Workshop Specialist.',
        tag: 'Role Security',
      },
      {
        title: 'Kredensial API Cabang & Webhook Telemetri',
        description:
          'Pengaturan endpoint penghubung gateway data operasional antara showroom pusat dan satelit regional.',
        tag: 'Branch Endpoints',
      },
      {
        title: 'Jejak Audit Aktivitas & Sesi Pengguna',
        description:
          'Pencatatan setiap mutasi status kendaraan, pembuatan SPK, dan login sistem untuk kepatuhan tata kelola.',
        tag: 'Audit Trail',
      },
      {
        title: 'Preferensi Lokalisasi & Skema Tampilan',
        description:
          'Penyetelan default bahasa (Bahasa Indonesia / English), format mata uang IDR/EUR, serta sinkronisasi tema gelap/terang.',
        tag: 'Design System v3.1.0',
      },
    ],
  },
};

export interface OperationalPlaceholderPageProps {
  module: OperationalModuleType;
}

export const OperationalPlaceholderPage: React.FC<OperationalPlaceholderPageProps> = ({
  module,
}) => {
  const { t } = useLanguage();
  const location = useLocation();
  const config = MODULE_CONFIGS[module] || MODULE_CONFIGS.inventory;
  const IconComponent = config.icon;

  return (
    <DashboardLayout>
      {/* 1. TOP BREADCRUMB NAVIGATION */}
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
              <BreadcrumbLink href="/dashboard">
                {t('sidebar.operations', 'Operasional Showroom')}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{t(config.titleKey, config.breadcrumbLabel)}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex items-center gap-2">
          <BadgeIndicator status="active" pulse>
            {t('placeholder.schemaReady', 'Skema API Terintegrasi')}
          </BadgeIndicator>
          <span className="text-[11px] font-mono text-zinc-500 bg-zinc-200/60 dark:bg-zinc-800/60 px-2 py-0.5 rounded-[6px]">
            {location.pathname}
          </span>
        </div>
      </div>

      {/* 2. HERO CARD WITH MONOCHROME LUXURY AESTHETIC */}
      <Card className="p-6 sm:p-8 rounded-[24px] bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 text-white border-zinc-800 shadow-tinted-lg relative overflow-hidden">
        {/* Subtle decorative background watermark */}
        <div className="absolute -right-8 -bottom-8 opacity-5 pointer-events-none select-none text-zinc-100 dark:text-zinc-400">
          <IconComponent className="w-64 h-64" />
        </div>

        <div className="relative z-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-12 h-12 rounded-[16px] bg-white/10 border border-white/15 flex items-center justify-center text-white shadow-tinted-sm">
                <IconComponent className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-[6px] bg-white/15 text-zinc-200">
                    {config.badgeTag}
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-[6px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" />
                    {t('placeholder.statusDev', 'Fase Rilis Q4 2026')}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
                  {t(config.titleKey, config.defaultTitle)}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Link to="/dashboard">
                <Button
                  variant="secondary"
                  size="sm"
                  className="rounded-[12px] text-xs font-semibold gap-2 bg-white/10 text-white hover:bg-white/20 border-white/10"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>{t('placeholder.backToDashboard', 'Kembali ke Ringkasan Dasbor')}</span>
                </Button>
              </Link>
              <Link to="/dashboard/library">
                <Button
                  size="sm"
                  className="rounded-[12px] text-xs font-semibold gap-2 bg-white text-zinc-950 hover:bg-zinc-100 shadow-tinted-sm"
                >
                  <Component className="w-3.5 h-3.5" />
                  <span>{t('placeholder.openLibrary', 'Buka Katalog Library UI/UX')}</span>
                </Button>
              </Link>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-zinc-300 max-w-3xl leading-relaxed">
            {config.description}
          </p>

          {/* Telemetry Metric Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {config.stats.map((stat, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-[16px] bg-white/5 border border-white/10 backdrop-blur-sm space-y-1"
              >
                <div className="text-[11px] font-mono text-zinc-400">{stat.label}</div>
                <div className="text-lg sm:text-xl font-bold text-white font-mono">{stat.value}</div>
                {stat.trend && (
                  <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>{stat.trend}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* 3. PLANNED CAPABILITIES & BENTO FEATURE GRID */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              Spesifikasi Sub-Modul
            </span>
            <h2 className="text-base sm:text-lg font-bold">
              {t('placeholder.plannedSpecs', 'Fitur & Arsitektur Terjadwal')}
            </h2>
          </div>
          <span className="text-[11px] text-zinc-500 font-mono">
            Standard: DESIGN.md v3.1.0 (Skymetrics OS)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {config.features.map((feat, idx) => (
            <Card
              key={idx}
              className="p-6 rounded-[20px] space-y-3 shadow-tinted-sm hover:shadow-tinted-md transition border-zinc-200 dark:border-zinc-800"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-zinc-500">
                  0{idx + 1} // CAPABILITY
                </span>
                <Badge variant="outline" className="text-[10px] font-mono border-zinc-300 dark:border-zinc-700">
                  {feat.tag}
                </Badge>
              </div>

              <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                {feat.title}
              </h3>

              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {feat.description}
              </p>

              <div className="pt-2 flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Ready for module view integration</span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 4. CONTEXTUAL CALLOUT & NAVIGATION SHORTCUT */}
      <Card className="p-5 rounded-[20px] bg-zinc-100 dark:bg-zinc-900 border-dashed border-zinc-300 dark:border-zinc-700 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[12px] bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300 shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-zinc-900 dark:text-white">
              Navigasi Operasional Terpadu AutoMobil OS
            </h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Gunakan sidebar navigasi untuk berpindah antar ringkasan operasional dan katalog komponen UI.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link to="/dashboard">
            <Button size="sm" variant="outline" className="rounded-[10px] text-xs font-semibold gap-1.5">
              <span>Buka Dasbor</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </Card>
    </DashboardLayout>
  );
};

export default OperationalPlaceholderPage;
