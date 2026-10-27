import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import {
  vehicleApi,
  paymentsApi,
  workshopApi,
  afterSalesApi,
  crmApi,
} from '../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import {
  Boxes,
  CheckCircle2,
  Activity,
  ExternalLink,
  Settings,
  TrendingUp,
  Banknote,
  Wrench,
  ShieldCheck,
  BarChart3,
} from 'lucide-react';

export const DashboardOverviewPage: React.FC = () => {
  const { user, role } = useAuth();

  // 1. Vehicle Inventory
  const { data: vehiclesData } = useQuery({
    queryKey: ['dashboard-vehicles-summary'],
    queryFn: () => vehicleApi.getVehicles({ limit: 100 }),
  });

  // 2. Financial Summary
  const { data: financialData } = useQuery({
    queryKey: ['dashboard-financial-summary'],
    queryFn: () => paymentsApi.getFinancialSummary(),
    enabled: role === 'ADMIN' || role === 'FINANCE_STAFF' || role === 'MANAGEMENT' || role === 'SALES_MANAGER',
  });

  // 3. Workshop Summary
  const { data: workshopData } = useQuery({
    queryKey: ['dashboard-workshop-summary'],
    queryFn: () => workshopApi.getSummary(),
    enabled: role === 'ADMIN' || role === 'WORKSHOP_STAFF' || role === 'MANAGEMENT',
  });

  // 4. After-Sales Summary
  const { data: afterSalesData } = useQuery({
    queryKey: ['dashboard-after-sales-summary'],
    queryFn: () => afterSalesApi.getSummary(),
    enabled: role === 'ADMIN' || role === 'SALES' || role === 'SALES_MANAGER' || role === 'MANAGEMENT',
  });

  // 5. CRM Pipeline Summary
  const { data: crmData } = useQuery({
    queryKey: ['dashboard-crm-summary'],
    queryFn: () => crmApi.getPipelineSummary(),
    enabled: role === 'ADMIN' || role === 'SALES' || role === 'SALES_MANAGER' || role === 'MANAGEMENT',
  });

  const vehicles = vehiclesData?.data?.items || [];
  const totalVehicles = vehiclesData?.data?.meta?.total || 0;
  const availableVehicles = vehicles.filter((v: any) => v.status === 'AVAILABLE').length;
  const reservedVehicles = vehicles.filter((v: any) => v.status === 'RESERVED').length;

  const totalAssetValue = vehicles.reduce((sum: number, v: any) => sum + Number(v.price || 0), 0);
  const formattedAssetValue =
    totalAssetValue >= 1_000_000_000
      ? `Rp ${(totalAssetValue / 1_000_000_000).toFixed(2)} M`
      : `Rp ${(totalAssetValue / 1_000_000).toFixed(0)} Jt`;

  const finSummary = financialData?.data || {
    totalSalesVolume: 0,
    totalReceived: 0,
    totalOutstanding: 0,
    pendingVerificationsCount: 0,
  };

  const wsSummary = workshopData?.data || {
    activeWorkOrders: 0,
    completedThisMonth: 0,
    totalPartsCount: 0,
    lowStockCount: 0,
  };

  const asSummary = afterSalesData?.data || {
    completedHandovers: 0,
    scheduledHandovers: 0,
    activeWarranties: 0,
    pendingReminders: 0,
  };

  const crmSummary = crmData?.data || {
    totalLeads: 0,
    hotProspects: 0,
    activeInquiries: 0,
    closedWon: 0,
  };

  const formatRupiah = (val: number) => `Rp ${Number(val || 0).toLocaleString('id-ID')}`;

  return (
    <div className="space-y-8">
      {/* Welcome Banner Cockpit */}
      <div className="p-6 sm:p-8 rounded-[24px] border border-border bg-card shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5">
              SCBD Mega Showroom &bull; IMS v2.0
            </Badge>
            <span className="flex items-center gap-1.5 text-[11px] text-emerald-500 font-mono font-bold">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Sistem Operasional Aktif
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Selamat Datang, {user?.fullName}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
            Sesi operasional terverifikasi dengan hak akses peran{' '}
            <span className="font-mono font-bold text-foreground">[{role}]</span>. Akses seluruh
            siklus penjualan, kasir finansial, bengkel servis SPK, purna jual BASTK, dan analitik eksekutif.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <Button asChild variant="outline" size="sm" className="rounded-[12px] text-xs min-h-[44px] px-4 font-semibold">
            <Link to="/vehicles">
              <ExternalLink className="h-4 w-4 mr-1.5 text-muted-foreground" />
              Web Showroom
            </Link>
          </Button>

          {(role === 'ADMIN' || role === 'MANAGEMENT' || role === 'SALES_MANAGER') && (
            <Button asChild size="sm" className="rounded-[12px] text-xs min-h-[44px] px-4 font-semibold">
              <Link to="/dashboard/reports">
                <BarChart3 className="h-4 w-4 mr-1.5" />
                15 Laporan Operasional
              </Link>
            </Button>
          )}

          <Button asChild variant="ghost" size="sm" className="rounded-[12px] text-xs min-h-[44px] px-3 font-semibold border border-border/50">
            <Link to="/dashboard/settings">
              <Settings className="h-4 w-4 mr-1.5 text-muted-foreground" />
              Settings
            </Link>
          </Button>
        </div>
      </div>

      {/* Primary KPI Bento Matrix (Fleet, Valuation, Cashier, Workshop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Fleet & Showroom Valuation */}
        <Card className="rounded-[20px] border border-border bg-card hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-muted-foreground tracking-wider">
              Total Armada Showroom
            </CardTitle>
            <div className="h-8 w-8 rounded-[10px] bg-muted flex items-center justify-center">
              <Boxes className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="text-3xl font-extrabold font-mono tracking-tight">{totalVehicles}</div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2 pt-2 border-t border-border/50">
              <span>Valuasi Aset:</span>
              <span className="font-mono font-bold text-foreground">{formattedAssetValue}</span>
            </div>
          </CardContent>
        </Card>

        {/* Available Units (Showroom Ready) */}
        <Card className="rounded-[20px] border border-emerald-500/20 bg-card hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-emerald-600 dark:text-emerald-400 tracking-wider">
              Unit Siap Dijual (Ready)
            </CardTitle>
            <div className="h-8 w-8 rounded-[10px] bg-emerald-500/10 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="text-3xl font-extrabold font-mono tracking-tight text-emerald-600 dark:text-emerald-400">
              {availableVehicles}
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2 pt-2 border-t border-border/50">
              <span>Terkunci Booking:</span>
              <span className="font-mono font-bold text-amber-500">{reservedVehicles} Unit</span>
            </div>
          </CardContent>
        </Card>

        {/* Finance & Cashier Settlement */}
        <Card className="rounded-[20px] border border-border bg-card hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-muted-foreground tracking-wider">
              Kas Masuk Terverifikasi
            </CardTitle>
            <div className="h-8 w-8 rounded-[10px] bg-muted flex items-center justify-center">
              <Banknote className="h-4 w-4 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="text-2xl font-extrabold font-mono tracking-tight text-foreground truncate">
              {formatRupiah(finSummary.totalReceived)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2 pt-2 border-t border-border/50">
              <span>Menunggu Verifikasi:</span>
              <span className="font-mono font-bold text-rose-500">
                {finSummary.pendingVerificationsCount} Transaksi
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Workshop & Safety Stock */}
        <Card className="rounded-[20px] border border-border bg-card hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-muted-foreground tracking-wider">
              Work Order Servis Aktif
            </CardTitle>
            <div className="h-8 w-8 rounded-[10px] bg-muted flex items-center justify-center">
              <Wrench className="h-4 w-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="text-3xl font-extrabold font-mono tracking-tight text-foreground">
              {wsSummary.activeWorkOrders}
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2 pt-2 border-t border-border/50">
              <span>Stok Suku Cadang Kritis:</span>
              <span
                className={`font-mono font-bold ${
                  wsSummary.lowStockCount > 0 ? 'text-rose-500' : 'text-emerald-500'
                }`}
              >
                {wsSummary.lowStockCount} Item
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Departmental Cockpit Quick Jump (6 Modul Utama Dealer) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold tracking-tight">Pusat Navigasi & Modul Terintegrasi</h3>
            <p className="text-xs text-muted-foreground">
              Akses cepat ke alur kerja operasional dealer dengan submenu berakar
            </p>
          </div>
          <Badge variant="outline" className="font-mono text-[10px]">
            11 Modul Backend &bull; 8 Peran
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Card 1: Commercial & CRM */}
          <div className="p-5 rounded-[20px] bg-card border border-border hover:border-foreground/30 transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="h-10 w-10 rounded-[12px] bg-primary/10 text-primary flex items-center justify-center">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <Badge variant="outline" className="text-[10px] font-mono">
                  {crmSummary.hotProspects} Hot Prospects
                </Badge>
              </div>
              <h4 className="font-bold text-sm text-foreground">CRM Leads & Sales Pipeline</h4>
              <p className="text-xs text-muted-foreground">
                Pelacakan 8 stage pipeline prospek, jadwal kontak follow-up, penjadwalan test drive berbuffer 2 jam, dan penerbitan penawaran harga (Quotation).
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-border/60">
              <Button asChild size="sm" variant="outline" className="rounded-[10px] text-xs flex-1">
                <Link to="/dashboard/crm">Pipeline CRM</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-[10px] text-xs flex-1">
                <Link to="/dashboard/sales">SPK & Booking</Link>
              </Button>
            </div>
          </div>

          {/* Card 2: Finance & Cashier */}
          <div className="p-5 rounded-[20px] bg-card border border-border hover:border-foreground/30 transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="h-10 w-10 rounded-[12px] bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                  <Banknote className="h-5 w-5" />
                </div>
                <Badge variant="outline" className="text-[10px] font-mono">
                  Finansial & Kasir
                </Badge>
              </div>
              <h4 className="font-bold text-sm text-foreground">Keuangan, Leasing & Trade-In</h4>
              <p className="text-xs text-muted-foreground">
                Verifikasi slip transfer masuk, pelunasan Sales Order otomatis, pengajuan kredit leasing (BCA/MTF), dan persetujuan appraisal mobil tukar tambah.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-border/60">
              <Button asChild size="sm" variant="outline" className="rounded-[10px] text-xs flex-1">
                <Link to="/dashboard/finance?tab=payments">Verifikasi Bayar</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-[10px] text-xs flex-1">
                <Link to="/dashboard/finance?tab=financing">Kredit Leasing</Link>
              </Button>
            </div>
          </div>

          {/* Card 3: Workshop & Spare Parts */}
          <div className="p-5 rounded-[20px] bg-card border border-border hover:border-foreground/30 transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="h-10 w-10 rounded-[12px] bg-amber-500/10 text-amber-500 flex items-center justify-center">
                  <Wrench className="h-5 w-5" />
                </div>
                <Badge variant="outline" className="text-[10px] font-mono">
                  Bengkel & Servis
                </Badge>
              </div>
              <h4 className="font-bold text-sm text-foreground">Workshop & Suku Cadang</h4>
              <p className="text-xs text-muted-foreground">
                Penerbitan Surat Perintah Kerja (SPK Servis), alokasi teknisi, pemotongan stok suku cadang atomik 2-tahap, dan peringatan batas aman suku cadang.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-border/60">
              <Button asChild size="sm" variant="outline" className="rounded-[10px] text-xs flex-1">
                <Link to="/dashboard/workshop?tab=workOrders">SPK Servis</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-[10px] text-xs flex-1">
                <Link to="/dashboard/workshop?tab=spareParts">Suku Cadang</Link>
              </Button>
            </div>
          </div>

          {/* Card 4: After-Sales & BASTK */}
          <div className="p-5 rounded-[20px] bg-card border border-border hover:border-foreground/30 transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="h-10 w-10 rounded-[12px] bg-blue-500/10 text-blue-500 flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <Badge variant="outline" className="text-[10px] font-mono">
                  {asSummary.activeWarranties} Garansi Aktif
                </Badge>
              </div>
              <h4 className="font-bold text-sm text-foreground">Serah Terima BASTK & Garansi</h4>
              <p className="text-xs text-muted-foreground">
                Digital checklist 10-titik inspeksi fisik serah terima kendaraan, penerbitan sertifikat garansi resmi 3 tahun, dan otomatisasi pengingat servis pertama.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-border/60">
              <Button asChild size="sm" variant="outline" className="rounded-[10px] text-xs flex-1">
                <Link to="/dashboard/after-sales?tab=handovers">Jadwal BASTK</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-[10px] text-xs flex-1">
                <Link to="/dashboard/after-sales?tab=warranties">Cek Garansi</Link>
              </Button>
            </div>
          </div>

          {/* Card 5: Inventory & Fleet */}
          <div className="p-5 rounded-[20px] bg-card border border-border hover:border-foreground/30 transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="h-10 w-10 rounded-[12px] bg-zinc-500/10 text-foreground flex items-center justify-center">
                  <Boxes className="h-5 w-5" />
                </div>
                <Badge variant="outline" className="text-[10px] font-mono">
                  Armada Showroom
                </Badge>
              </div>
              <h4 className="font-bold text-sm text-foreground">Inventaris Unit & Spesifikasi</h4>
              <p className="text-xs text-muted-foreground">
                Manajemen unit mobil fisik, filter VIN & spesifikasi teknis, status ketersediaan atomik, upload foto multi-sudut, dan penambahan armada baru.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-border/60">
              <Button asChild size="sm" variant="outline" className="rounded-[10px] text-xs flex-1">
                <Link to="/dashboard/inventory">Kelola Armada</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-[10px] text-xs flex-1">
                <Link to="/vehicles">Web Publik</Link>
              </Button>
            </div>
          </div>

          {/* Card 6: Executive Reports Center */}
          <div className="p-5 rounded-[20px] bg-card border border-border hover:border-foreground/30 transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="h-10 w-10 rounded-[12px] bg-purple-500/10 text-purple-500 flex items-center justify-center">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <Badge variant="outline" className="text-[10px] font-mono">
                  Eksekutif
                </Badge>
              </div>
              <h4 className="font-bold text-sm text-foreground">Pusat 15 Laporan & Ekspor Data</h4>
              <p className="text-xs text-muted-foreground">
                Analitik komprehensif dari penjualan, CRM funnel, turnover suku cadang, hingga pendapatan bengkel dengan fitur filter tanggal dan ekspor CSV/JSON.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-border/60">
              <Button asChild size="sm" variant="outline" className="rounded-[10px] text-xs flex-1">
                <Link to="/dashboard/reports?tab=reports">15 Laporan</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-[10px] text-xs flex-1">
                <Link to="/dashboard/reports?tab=kpi">KPI Telemetri</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* System Operational Readiness & Invariant Integrity Status */}
      <div className="p-6 rounded-[24px] border border-border bg-card shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-500" />
            <h4 className="text-sm font-bold tracking-tight">Status Kesiapan Operasional Dealership OS</h4>
          </div>
          <span className="text-[11px] font-mono text-emerald-500 font-bold flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
            Semua Layanan Aktif & Terlindungi Guardrails
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
          <div className="p-4 rounded-[14px] bg-muted/30 border border-border/60 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] uppercase">
              <span>Relational Database</span>
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
            </div>
            <p className="font-bold text-foreground">MariaDB &bull; Transaksi ACID</p>
            <p className="text-[10px] text-muted-foreground">Invariants TC-INV-01/02 & Two-Phase</p>
          </div>

          <div className="p-4 rounded-[14px] bg-muted/30 border border-border/60 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] uppercase">
              <span>Core REST Engine</span>
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
            </div>
            <p className="font-bold text-foreground">NestJS &bull; Prisma ORM</p>
            <p className="text-[10px] text-muted-foreground">11 Modul REST API & Swagger</p>
          </div>

          <div className="p-4 rounded-[14px] bg-muted/30 border border-border/60 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] uppercase">
              <span>Web Interface Client</span>
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
            </div>
            <p className="font-bold text-foreground">React 19 &bull; Vite SPA</p>
            <p className="text-[10px] text-muted-foreground">Luxury Monochrome & Submenu Tree</p>
          </div>

          <div className="p-4 rounded-[14px] bg-muted/30 border border-border/60 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[10px] uppercase">
              <span>AI Vehicle Assistant</span>
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
            </div>
            <p className="font-bold text-foreground">Gemini Flash &bull; Context Grounded</p>
            <p className="text-[10px] text-muted-foreground">Strictly Read-Only (TC-AI-01 s/d 03)</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardOverviewPage;
