import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { AdvancedExportDialog } from '../../../components/common/AdvancedExportDialog';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { paymentsApi, financingApi } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import {
  DollarSign,
  TrendingUp,
  Clock,
  Car,
  Wrench,
  Package,
  Building2,
  Receipt,
  Landmark,
  CreditCard,
  QrCode,
  ArrowRight,
  ArrowLeft,
  Eye,
  Calendar,
  Layers,
  Banknote,
  CheckCircle2,
} from 'lucide-react';

type AnalyticsDesk = 'ALL' | 'SHOWROOM' | 'WORKSHOP' | 'SPARE_PARTS' | 'LEASING';

export const CashierAnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeDesk = (searchParams.get('desk')?.toUpperCase() as AnalyticsDesk) || 'ALL';

  // 1. Telemetri Terpusat Harian
  const { data: analyticsRes, isLoading: isLoadingAnalytics } = useQuery({
    queryKey: ['cashier-daily-analytics'],
    queryFn: () => paymentsApi.getCashierDailySummary(),
    refetchInterval: 30_000,
  });

  // 2. Query Transaksi Spesifik saat melihat Detail Loket
  const categoryParam =
    activeDesk === 'SHOWROOM' ? 'SALES' :
    activeDesk === 'WORKSHOP' ? 'WORKSHOP' :
    activeDesk === 'SPARE_PARTS' ? 'SPARE_PARTS' : undefined;

  const { data: deskPaymentsRes, isLoading: isLoadingDeskPayments } = useQuery({
    queryKey: ['cashier-desk-payments', categoryParam],
    queryFn: () => paymentsApi.getPayments({ category: categoryParam, limit: 50 }),
    enabled: activeDesk === 'SHOWROOM' || activeDesk === 'WORKSHOP' || activeDesk === 'SPARE_PARTS',
  });

  // 3. Query Aplikasi Leasing saat melihat Detail Leasing
  const { data: financingRes, isLoading: isLoadingFinancing } = useQuery({
    queryKey: ['cashier-financing-applications'],
    queryFn: () => financingApi.getApplications({ limit: 50 }),
    enabled: activeDesk === 'LEASING',
  });

  const data = analyticsRes?.data;
  const categories = data?.byCategory || {};
  const methods = data?.paymentMethods || {};
  const recentTransactions: any[] = data?.recentTransactions || [];
  const deskPayments: any[] = deskPaymentsRes?.data?.items || [];
  const financingApps: any[] = financingRes?.data?.items || [];

  const setDesk = (desk: AnalyticsDesk) => {
    if (desk === 'ALL') {
      searchParams.delete('desk');
      setSearchParams(searchParams);
    } else {
      searchParams.set('desk', desk.toLowerCase());
      setSearchParams(searchParams);
    }
  };

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return dateStr;
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case 'SALES':
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] select-text">
            SHOWROOM
          </Badge>
        );
      case 'WORKSHOP':
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] select-text">
            BENGKEL
          </Badge>
        );
      case 'SPARE_PARTS':
        return (
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] select-text">
            SPAREPART
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="bg-zinc-100 text-zinc-700 border-zinc-200 text-[10px] select-text">
            {category}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            {activeDesk !== 'ALL' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDesk('ALL')}
                className="h-8 w-8 p-0 rounded-lg hover:bg-zinc-100 text-zinc-600 mr-1"
                title="Kembali ke Analitik Terpusat"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
            )}
            <h1 className="text-xl md:text-2xl font-heading font-bold tracking-tight text-zinc-900">
              {activeDesk === 'ALL' && 'Analitik Kasir Terpusat'}
              {activeDesk === 'SHOWROOM' && 'Analitik Kasir Showroom'}
              {activeDesk === 'WORKSHOP' && 'Analitik Kasir Workshop (Servis)'}
              {activeDesk === 'SPARE_PARTS' && 'Analitik Kasir Workshop (Sparepart OTC)'}
              {activeDesk === 'LEASING' && 'Analitik Aplikasi Leasing'}
            </h1>
            {activeDesk !== 'ALL' && (
              <Badge variant="outline" className="text-xs bg-zinc-100 text-zinc-800 border-zinc-300 font-mono">
                DETAIL SUB-KASIR
              </Badge>
            )}
            <AdvancedExportDialog
              title="Export Finance & Cashier Analytics"
              endpoint="/payments/daily-analytics/export"
              allowedRoles={['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT']}
              userRole={user?.role}
              filterFields={[
                {
                  key: 'method',
                  label: 'Metode Pembayaran',
                  type: 'select',
                  options: [
                    { value: 'CASH', label: 'Tunai (Cash)' },
                    { value: 'BANK_TRANSFER', label: 'Transfer Bank' },
                    { value: 'QRIS', label: 'QRIS' },
                    { value: 'LEASING', label: 'Leasing' },
                  ],
                },
                {
                  key: 'category',
                  label: 'Kategori Transaksi',
                  type: 'select',
                  options: [
                    { value: 'VEHICLE_SALES', label: 'Penjualan Unit' },
                    { value: 'WORKSHOP', label: 'Servis Bengkel' },
                    { value: 'SPARE_PARTS', label: 'Sparepart OTC' },
                  ],
                },
              ]}
              sections={[
                { key: 'summary', label: 'Finance Summary', description: 'Ringkasan pendapatan & transaksi harian' },
                { key: 'methods', label: 'Payment Methods', description: 'Breakdown metode pembayaran' },
                { key: 'categories', label: 'Transaction Categories', description: 'Breakdown kategori transaksi' },
                { key: 'recent_transactions', label: 'Recent Transactions', description: 'Daftar transaksi terbaru' },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <Badge variant="outline" className="text-[11px] font-mono font-medium text-zinc-600 bg-zinc-50 border-zinc-200/90 gap-1.5 py-0.5 px-2">
              <Calendar className="w-3.5 h-3.5 text-zinc-400" />
              <span>{data?.dateFormatted || 'Hari Ini'}</span>
            </Badge>
            <span className="hidden sm:inline text-xs text-zinc-300">•</span>
            <p className="text-xs text-zinc-500 max-w-2xl leading-relaxed">
              {activeDesk === 'ALL'
                ? 'Konsolidasi arus kas harian seluruh loket: Showroom, Bengkel, Suku Cadang, dan Pembiayaan Leasing.'
                : 'Rincian performa keuangan, transaksi, dan arus penerimaan kasir ini.'}
            </p>
          </div>
        </div>

        {/* Link Log Transaksi Kasir */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <Link to="/dashboard/finance/logs">
            <Button
              variant="outline"
              size="sm"
              className="h-9 text-xs rounded-xl border-zinc-200/80 bg-white hover:bg-zinc-50 text-zinc-700 shadow-xs gap-1.5"
            >
              <Receipt className="w-4 h-4 text-zinc-500" />
              <span>Log Transaksi Kasir</span>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
            </Button>
          </Link>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAMPILAN A: TOTAL-RANGKUMAN PUSAT (MASTER EXECUTIVE VIEW)               */}
      {/* ========================================================================= */}
      {activeDesk === 'ALL' && (
        <div className="space-y-5">
          {/* Hero KPI Strip Harian (4 Kartu) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-zinc-500">
                  <span className="text-[11px] font-medium uppercase tracking-wider">Total Kas Masuk Hari Ini</span>
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-heading font-bold font-mono tracking-tight text-zinc-900 mt-2 select-text">
                  {formatRupiah(data?.todayTotalCashIn || 0)}
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">Uang terverifikasi masuk ke rekening dealer</p>
              </CardContent>
            </Card>

            <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-zinc-500">
                  <span className="text-[11px] font-medium uppercase tracking-wider">Transaksi Lunas Hari Ini</span>
                  <Receipt className="w-4 h-4 text-blue-600" />
                </div>
                <div className="text-2xl font-heading font-bold font-mono tracking-tight text-zinc-900 mt-2 select-text">
                  {data?.todayTransactionsCount || 0} Nota
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">Kwitansi sah terbit di semua loket</p>
              </CardContent>
            </Card>

            <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-zinc-500">
                  <span className="text-[11px] font-medium uppercase tracking-wider">Antrean Verifikasi Loket</span>
                  <Clock className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-2xl font-heading font-bold font-mono tracking-tight text-amber-700 mt-2 select-text">
                  {data?.pendingVerificationsTotal || 0} Antrean
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">Menunggu konfirmasi kasir</p>
              </CardContent>
            </Card>

            <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-zinc-500">
                  <span className="text-[11px] font-medium uppercase tracking-wider">Pencairan Leasing Hari Ini</span>
                  <Building2 className="w-4 h-4 text-indigo-600" />
                </div>
                <div className="text-2xl font-heading font-bold font-mono tracking-tight text-indigo-700 mt-2 select-text">
                  {formatRupiah(categories?.LEASING?.todayDisbursed || 0)}
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">Dana pokok pembiayaan cair</p>
              </CardContent>
            </Card>
          </div>

          {/* Panel 4 Loket Kasir Terpadu (Klik Membuka Halaman Analitik Lengkap Masing-Masing Kasir) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Kasir Showroom */}
            <Card
              onClick={() => setDesk('SHOWROOM')}
              className="rounded-lg bg-white border border-zinc-200/80 shadow-xs flex flex-col justify-between cursor-pointer hover:border-blue-400 hover:shadow-md transition-all group"
            >
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-[10px]">
                    POS SHOWROOM
                  </Badge>
                  <Car className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
                </div>
                <CardTitle className="text-sm font-heading font-bold text-zinc-900 mt-2">
                  Kasir Showroom
                </CardTitle>
                <CardDescription className="text-xs text-zinc-500">
                  Pelunasan booking fee & DP pembelian mobil
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-1 space-y-3">
                <div className="p-2.5 bg-zinc-50 rounded-lg group-hover:bg-blue-50/50 transition-colors">
                  <span className="text-[10px] text-zinc-500 block uppercase font-bold">Omzet Hari Ini</span>
                  <span className="text-lg font-bold font-mono text-zinc-900 select-text">
                    {formatRupiah(categories?.SALES?.todayReceived || 0)}
                  </span>
                  <span className="text-[11px] text-zinc-500 block mt-0.5 font-mono">
                    {categories?.SALES?.todayCount || 0} Transaksi Lunas
                  </span>
                </div>
                <Button variant="outline" size="sm" className="w-full h-8 text-xs rounded-lg justify-between border-zinc-200 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 text-zinc-800 transition-colors">
                  <span>Buka Analitik Showroom</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </CardContent>
            </Card>

            {/* Kasir Bengkel */}
            <Card
              onClick={() => setDesk('WORKSHOP')}
              className="rounded-lg bg-white border border-zinc-200/80 shadow-xs flex flex-col justify-between cursor-pointer hover:border-amber-400 hover:shadow-md transition-all group"
            >
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px]">
                    POS BENGKEL
                  </Badge>
                  <Wrench className="w-4 h-4 text-amber-600 group-hover:scale-110 transition-transform" />
                </div>
                <CardTitle className="text-sm font-heading font-bold text-zinc-900 mt-2">
                  Kasir Bengkel
                </CardTitle>
                <CardDescription className="text-xs text-zinc-500">
                  Pelunasan SPK servis, jasa, & suku cadang
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-1 space-y-3">
                <div className="p-2.5 bg-zinc-50 rounded-lg group-hover:bg-amber-50/50 transition-colors">
                  <span className="text-[10px] text-zinc-500 block uppercase font-bold">Omzet Hari Ini</span>
                  <span className="text-lg font-bold font-mono text-zinc-900 select-text">
                    {formatRupiah(categories?.WORKSHOP?.todayReceived || 0)}
                  </span>
                  <span className="text-[11px] text-zinc-500 block mt-0.5 font-mono">
                    {categories?.WORKSHOP?.todayCount || 0} SPK Selesai
                  </span>
                </div>
                <Button variant="outline" size="sm" className="w-full h-8 text-xs rounded-lg justify-between border-zinc-200 group-hover:bg-amber-600 group-hover:text-white group-hover:border-amber-600 text-zinc-800 transition-colors">
                  <span>Buka Analitik Bengkel</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </CardContent>
            </Card>

            {/* Kasir Sparepart */}
            <Card
              onClick={() => setDesk('SPARE_PARTS')}
              className="rounded-lg bg-white border border-zinc-200/80 shadow-xs flex flex-col justify-between cursor-pointer hover:border-emerald-400 hover:shadow-md transition-all group"
            >
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                    POS SPAREPART
                  </Badge>
                  <Package className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
                </div>
                <CardTitle className="text-sm font-heading font-bold text-zinc-900 mt-2">
                  Kasir Sparepart
                </CardTitle>
                <CardDescription className="text-xs text-zinc-500">
                  Penjualan langsung suku cadang OTC
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-1 space-y-3">
                <div className="p-2.5 bg-zinc-50 rounded-lg group-hover:bg-emerald-50/50 transition-colors">
                  <span className="text-[10px] text-zinc-500 block uppercase font-bold">Omzet Hari Ini</span>
                  <span className="text-lg font-bold font-mono text-zinc-900 select-text">
                    {formatRupiah(categories?.SPARE_PARTS?.todayReceived || 0)}
                  </span>
                  <span className="text-[11px] text-zinc-500 block mt-0.5 font-mono">
                    {categories?.SPARE_PARTS?.todayCount || 0} Nota Kasir
                  </span>
                </div>
                <Button variant="outline" size="sm" className="w-full h-8 text-xs rounded-lg justify-between border-zinc-200 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600 text-zinc-800 transition-colors">
                  <span>Buka Analitik Sparepart</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </CardContent>
            </Card>

            {/* Aplikasi Leasing */}
            <Card
              onClick={() => setDesk('LEASING')}
              className="rounded-lg bg-white border border-zinc-200/80 shadow-xs flex flex-col justify-between cursor-pointer hover:border-indigo-400 hover:shadow-md transition-all group"
            >
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px]">
                    LEASING PARTNER
                  </Badge>
                  <Building2 className="w-4 h-4 text-indigo-600 group-hover:scale-110 transition-transform" />
                </div>
                <CardTitle className="text-sm font-heading font-bold text-zinc-900 mt-2">
                  Aplikasi Leasing
                </CardTitle>
                <CardDescription className="text-xs text-zinc-500">
                  Pipeline kredit & PO mitra leasing dealer
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-1 space-y-3">
                <div className="p-2.5 bg-zinc-50 rounded-lg group-hover:bg-indigo-50/50 transition-colors">
                  <span className="text-[10px] text-zinc-500 block uppercase font-bold">Cair Hari Ini</span>
                  <span className="text-lg font-bold font-mono text-zinc-900 select-text">
                    {formatRupiah(categories?.LEASING?.todayDisbursed || 0)}
                  </span>
                  <span className="text-[11px] text-zinc-500 block mt-0.5 font-mono">
                    {categories?.LEASING?.activeCount || 0} Pengajuan Aktif
                  </span>
                </div>
                <Button variant="outline" size="sm" className="w-full h-8 text-xs rounded-lg justify-between border-zinc-200 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 text-zinc-800 transition-colors">
                  <span>Buka Analitik Leasing</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Distribusi Metode Pembayaran Kasir Hari Ini */}
          <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-heading font-bold text-zinc-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-zinc-700" />
                Distribusi Metode Pembayaran Hari Ini
              </CardTitle>
              <CardDescription className="text-xs text-zinc-500">
                Komposisi kas masuk berdasarkan instrumen pembayaran yang digunakan pelanggan hari ini.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200/80">
                  <div className="flex items-center justify-between text-zinc-500 text-xs">
                    <span>Tunai Kasir</span>
                    <DollarSign className="w-3.5 h-3.5 text-zinc-600" />
                  </div>
                  <div className="text-base font-bold font-mono text-zinc-900 mt-1 select-text">
                    {formatRupiah(methods?.CASH?.amount || 0)}
                  </div>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    {methods?.CASH?.count || 0} Transaksi
                  </span>
                </div>

                <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200/80">
                  <div className="flex items-center justify-between text-zinc-500 text-xs">
                    <span>Transfer BCA</span>
                    <Landmark className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  <div className="text-base font-bold font-mono text-zinc-900 mt-1 select-text">
                    {formatRupiah(methods?.BANK_TRANSFER?.amount || 0)}
                  </div>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    {methods?.BANK_TRANSFER?.count || 0} Transaksi
                  </span>
                </div>

                <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200/80">
                  <div className="flex items-center justify-between text-zinc-500 text-xs">
                    <span>QRIS Dinamis</span>
                    <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <div className="text-base font-bold font-mono text-zinc-900 mt-1 select-text">
                    {formatRupiah(methods?.QRIS?.amount || 0)}
                  </div>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    {methods?.QRIS?.count || 0} Transaksi
                  </span>
                </div>

                <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200/80">
                  <div className="flex items-center justify-between text-zinc-500 text-xs">
                    <span>Kartu Debit/Kredit</span>
                    <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                  </div>
                  <div className="text-base font-bold font-mono text-zinc-900 mt-1 select-text">
                    {formatRupiah((methods?.DEBIT_CARD?.amount || 0) + (methods?.CREDIT_CARD?.amount || 0))}
                  </div>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    {(methods?.DEBIT_CARD?.count || 0) + (methods?.CREDIT_CARD?.count || 0)} Transaksi
                  </span>
                </div>

                <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200/80 col-span-2 sm:col-span-1">
                  <div className="flex items-center justify-between text-zinc-500 text-xs">
                    <span>Pencairan Leasing</span>
                    <Building2 className="w-3.5 h-3.5 text-amber-600" />
                  </div>
                  <div className="text-base font-bold font-mono text-zinc-900 mt-1 select-text">
                    {formatRupiah(methods?.LEASING_DISBURSEMENT?.amount || 0)}
                  </div>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    {methods?.LEASING_DISBURSEMENT?.count || 0} Transaksi
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Transaksi Kasir Terkini Hari Ini */}
          <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs overflow-hidden">
            <CardHeader className="p-4 pb-2 border-b border-zinc-100 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-heading font-bold text-zinc-900 flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-zinc-700" />
                  Transaksi Kasir Terverifikasi Hari Ini
                </CardTitle>
                <CardDescription className="text-xs text-zinc-500">
                  Arus transaksi yang telah diverifikasi dan diterbitkan kwitansi resminya hari ini.
                </CardDescription>
              </div>
              <Link to="/dashboard/finance/logs">
                <Button variant="ghost" size="sm" className="text-xs h-8 text-zinc-600 hover:text-zinc-900">
                  Buka Semua di Log Kasir &rarr;
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-zinc-50/75">
                  <TableRow>
                    <TableHead className="text-xs font-semibold text-zinc-600">No. Kwitansi</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Kategori Kasir</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Pelanggan / Entitas</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Metode Bayar</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600 text-right">Nominal</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Waktu</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600 text-right">Kwitansi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingAnalytics ? (
                    <TableRow>
                      <TableCell colSpan={7} className="p-8 text-center text-xs text-zinc-500 font-mono">
                        Memuat telemetri kasir harian...
                      </TableCell>
                    </TableRow>
                  ) : recentTransactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="p-8 text-center text-xs text-zinc-500">
                        Belum ada transaksi kasir yang diverifikasi lunas pada hari ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    recentTransactions.map((tx: any) => {
                      const customerName =
                        tx.salesOrder?.customer?.fullName ||
                        tx.salesOrder?.customer?.full_name ||
                        tx.workOrder?.customer?.fullName ||
                        tx.workOrder?.customer?.full_name ||
                        tx.sparePartSale?.buyer_name ||
                        'Pelanggan Umum';

                      return (
                        <TableRow key={tx.id} className="hover:bg-zinc-50/50">
                          <TableCell className="font-mono font-bold text-zinc-900 text-xs select-text">
                            {tx.payment_number || tx.paymentNumber}
                          </TableCell>
                          <TableCell className="text-xs">
                            {getCategoryBadge(tx.transaction_category || tx.transactionCategory)}
                          </TableCell>
                          <TableCell className="text-xs font-semibold text-zinc-800 select-text">
                            {customerName}
                          </TableCell>
                          <TableCell className="text-xs text-zinc-600 font-mono">
                            {tx.payment_method || tx.paymentMethod}
                          </TableCell>
                          <TableCell className="text-xs font-mono font-bold text-zinc-900 text-right select-text">
                            {formatRupiah(tx.amount)}
                          </TableCell>
                          <TableCell className="text-xs font-mono text-zinc-500 select-text">
                            {formatTime(tx.paid_at || tx.paidAt)}
                          </TableCell>
                          <TableCell className="text-xs text-right">
                            <Button
                              asChild
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-xs rounded-md text-zinc-700 hover:bg-zinc-100"
                            >
                              <Link to={`/dashboard/finance/payments/${tx.id}/receipt`} target="_blank">
                                <Eye className="w-3.5 h-3.5 mr-1 text-primary" />
                                <span>Kwitansi</span>
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAMPILAN B: DETAIL ANALITIK SUB-KASIR (SHOWROOM / BENGKEL / SPAREPART)   */}
      {/* ========================================================================= */}
      {(activeDesk === 'SHOWROOM' || activeDesk === 'WORKSHOP' || activeDesk === 'SPARE_PARTS') && (
        <div className="space-y-5">
          {/* 3 Kartu Metrik Spesifik Sub-Kasir */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs">
              <CardContent className="p-4">
                <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 block">
                  Kas Masuk Hari Ini
                </span>
                <div className="text-2xl font-heading font-bold font-mono tracking-tight text-zinc-900 mt-2 select-text">
                  {activeDesk === 'SHOWROOM' && formatRupiah(categories?.SALES?.todayReceived || 0)}
                  {activeDesk === 'WORKSHOP' && formatRupiah(categories?.WORKSHOP?.todayReceived || 0)}
                  {activeDesk === 'SPARE_PARTS' && formatRupiah(categories?.SPARE_PARTS?.todayReceived || 0)}
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">Uang terverifikasi lunas hari ini</p>
              </CardContent>
            </Card>

            <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs">
              <CardContent className="p-4">
                <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 block">
                  Volume Transaksi Hari Ini
                </span>
                <div className="text-2xl font-heading font-bold font-mono tracking-tight text-zinc-900 mt-2 select-text">
                  {activeDesk === 'SHOWROOM' && `${categories?.SALES?.todayCount || 0} SPK Unit`}
                  {activeDesk === 'WORKSHOP' && `${categories?.WORKSHOP?.todayCount || 0} SPK Servis`}
                  {activeDesk === 'SPARE_PARTS' && `${categories?.SPARE_PARTS?.todayCount || 0} Nota OTC`}
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">Kwitansi sah terbit hari ini</p>
              </CardContent>
            </Card>

            <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs">
              <CardContent className="p-4">
                <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 block">
                  Antrean Verifikasi Loket
                </span>
                <div className="text-2xl font-heading font-bold font-mono tracking-tight text-amber-700 mt-2 select-text">
                  {activeDesk === 'SHOWROOM' && `${categories?.SALES?.pendingCount || 0} Berkas`}
                  {activeDesk === 'WORKSHOP' && `${categories?.WORKSHOP?.pendingCount || 0} Berkas`}
                  {activeDesk === 'SPARE_PARTS' && `${categories?.SPARE_PARTS?.pendingCount || 0} Berkas`}
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">Menunggu validasi kasir</p>
              </CardContent>
            </Card>
          </div>

          {/* Tabel Detail Arus Setoran Loket */}
          <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs overflow-hidden">
            <CardHeader className="p-4 pb-2 border-b border-zinc-100 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-heading font-bold text-zinc-900 flex items-center gap-2">
                  <Banknote className="w-4 h-4 text-zinc-700" />
                  Rincian Transaksi Terverifikasi di Loket Ini
                </CardTitle>
                <CardDescription className="text-xs text-zinc-500">
                  Daftar seluruh setoran pembayaran sah yang telah dicatat pada loket kasir ini.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-zinc-50/75">
                  <TableRow>
                    <TableHead className="text-xs font-semibold text-zinc-600">No. Kwitansi & Bayar</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Pelanggan / Entitas</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Target Referensi</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Metode Bayar</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600 text-right">Nominal</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Tanggal Bayar</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600 text-right">Kwitansi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingDeskPayments ? (
                    <TableRow>
                      <TableCell colSpan={7} className="p-8 text-center text-xs text-zinc-500 font-mono">
                        Memuat data transaksi loket kasir...
                      </TableCell>
                    </TableRow>
                  ) : deskPayments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="p-8 text-center text-xs text-zinc-500">
                        Belum ada transaksi pada loket kasir ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    deskPayments.map((p: any) => {
                      const custName =
                        p.salesOrder?.customer?.fullName ||
                        p.salesOrder?.customer?.full_name ||
                        p.workOrder?.customer?.fullName ||
                        p.workOrder?.customer?.full_name ||
                        p.sparePartSale?.buyer_name ||
                        'Pelanggan Umum';

                      const targetRef =
                        p.salesOrder?.orderNumber || p.salesOrder?.order_number ||
                        p.workOrder?.orderNumber || p.workOrder?.order_number ||
                        p.sparePartSale?.receipt_number || p.sparePartSale?.receiptNumber ||
                        '-';

                      return (
                        <TableRow key={p.id} className="hover:bg-zinc-50/50">
                          <TableCell className="font-mono font-bold text-zinc-900 text-xs select-text">
                            {p.payment_number || p.paymentNumber}
                          </TableCell>
                          <TableCell className="text-xs font-semibold text-zinc-800 select-text">
                            {custName}
                          </TableCell>
                          <TableCell className="text-xs font-mono text-zinc-600 select-text">
                            {targetRef}
                          </TableCell>
                          <TableCell className="text-xs font-mono text-zinc-700">
                            {p.payment_method || p.paymentMethod}
                          </TableCell>
                          <TableCell className="text-xs font-mono font-bold text-zinc-900 text-right select-text">
                            {formatRupiah(p.amount)}
                          </TableCell>
                          <TableCell className="text-xs font-mono text-zinc-500 select-text">
                            {formatDate(p.paid_at || p.paidAt)}
                          </TableCell>
                          <TableCell className="text-xs text-right">
                            <Button
                              asChild
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-xs rounded-md text-zinc-700 hover:bg-zinc-100"
                            >
                              <Link to={`/dashboard/finance/payments/${p.id}/receipt`} target="_blank">
                                <Eye className="w-3.5 h-3.5 mr-1 text-primary" />
                                <span>Lihat</span>
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAMPILAN C: DETAIL ANALITIK APLIKASI LEASING                              */}
      {/* ========================================================================= */}
      {activeDesk === 'LEASING' && (
        <div className="space-y-5">
          {/* 3 Kartu Metrik Leasing */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs">
              <CardContent className="p-4">
                <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 block">
                  Dana Pokok Cair Hari Ini
                </span>
                <div className="text-2xl font-heading font-bold font-mono tracking-tight text-indigo-700 mt-2 select-text">
                  {formatRupiah(categories?.LEASING?.todayDisbursed || 0)}
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">Kliring dana masuk ke rekening dealer</p>
              </CardContent>
            </Card>

            <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs">
              <CardContent className="p-4">
                <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 block">
                  Aplikasi Aktif (In Progress)
                </span>
                <div className="text-2xl font-heading font-bold font-mono tracking-tight text-zinc-900 mt-2 select-text">
                  {categories?.LEASING?.activeCount || 0} Berkas
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">Tahap survei, analisis, & PO</p>
              </CardContent>
            </Card>

            <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs">
              <CardContent className="p-4">
                <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 block">
                  Mitra Leasing Terdaftar
                </span>
                <div className="text-2xl font-heading font-bold font-mono tracking-tight text-zinc-900 mt-2 select-text">
                  5 Lembaga
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">BCA Finance, MTF, Maybank, CIMB, Adira</p>
              </CardContent>
            </Card>
          </div>

          {/* Tabel Rincian Aplikasi Leasing Terkini */}
          <Card className="rounded-lg bg-white border border-zinc-200/80 shadow-xs overflow-hidden">
            <CardHeader className="p-4 pb-2 border-b border-zinc-100 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-heading font-bold text-zinc-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  Daftar Berkas Pembiayaan Leasing
                </CardTitle>
                <CardDescription className="text-xs text-zinc-500">
                  Daftar pengajuan kredit kendaraan yang terhubung ke Sales Order showroom.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-zinc-50/75">
                  <TableRow>
                    <TableHead className="text-xs font-semibold text-zinc-600">No. SPK</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Pelanggan</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Mitra Leasing</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Pokok Dibiayai</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Tenor</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Cicilan / Bln</TableHead>
                    <TableHead className="text-xs font-semibold text-zinc-600">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingFinancing ? (
                    <TableRow>
                      <TableCell colSpan={7} className="p-8 text-center text-xs text-zinc-500 font-mono">
                        Memuat data aplikasi kredit leasing...
                      </TableCell>
                    </TableRow>
                  ) : financingApps.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="p-8 text-center text-xs text-zinc-500">
                        Belum ada berkas aplikasi leasing yang tercatat.
                      </TableCell>
                    </TableRow>
                  ) : (
                    financingApps.map((f: any) => {
                      const so = f.salesOrder;
                      return (
                        <TableRow key={f.id} className="hover:bg-zinc-50/50">
                          <TableCell className="font-mono font-bold text-zinc-900 text-xs select-text">
                            {so?.orderNumber || `#SO-${f.salesOrderId}`}
                          </TableCell>
                          <TableCell className="text-xs font-semibold text-zinc-800 select-text">
                            {so?.customer?.fullName || '-'}
                          </TableCell>
                          <TableCell className="text-xs font-semibold text-zinc-900">
                            {f.leasingProviderName}
                          </TableCell>
                          <TableCell className="text-xs font-mono font-bold text-zinc-900 select-text">
                            {formatRupiah(f.financedAmount)}
                          </TableCell>
                          <TableCell className="text-xs font-mono text-zinc-600 select-text">
                            {f.tenorMonths} Bulan
                          </TableCell>
                          <TableCell className="text-xs font-mono font-bold text-emerald-700 select-text">
                            {formatRupiah(f.estimatedMonthlyCost)}
                          </TableCell>
                          <TableCell className="text-xs">
                            <Badge variant="outline" className="text-[10px] select-text">
                              {f.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default CashierAnalyticsPage;
