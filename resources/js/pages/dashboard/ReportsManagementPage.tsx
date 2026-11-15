import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import {
  Calendar,
  RefreshCw,
  TrendingUp,
  Boxes,
  Wrench,
  DollarSign,
  FileSpreadsheet,
  FileJson,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface ReportCategory {
  id: string;
  name: string;
  nameEn: string;
  icon: string;
}

const REPORT_CATEGORIES: ReportCategory[] = [
  { id: 'sales', name: '1. Transaksi Penjualan', nameEn: '1. Sales Orders', icon: 'DollarSign' },
  { id: 'sales-performance', name: '2. Kinerja Tenaga Sales', nameEn: '2. Sales Performance', icon: 'TrendingUp' },
  { id: 'sales-pipeline', name: '3. Funnel Pipeline CRM', nameEn: '3. CRM Pipeline Funnel', icon: 'BarChart3' },
  { id: 'inventory', name: '4. Stok & Aging Armada', nameEn: '4. Inventory Aging', icon: 'Boxes' },
  { id: 'customers', name: '5. Segmentasi Pelanggan', nameEn: '5. Customer Segmentation', icon: 'Users' },
  { id: 'inquiries', name: '6. Minat & Pertanyaan Masuk', nameEn: '6. Inquiries Stream', icon: 'HelpCircle' },
  { id: 'test-drives', name: '7. Pelaksanaan Uji Kendara', nameEn: '7. Test Drives', icon: 'Compass' },
  { id: 'bookings', name: '8. Pesanan Booking Fee', nameEn: '8. Bookings Ledger', icon: 'CheckSquare' },
  { id: 'financing', name: '9. Pembiayaan Kredit Leasing', nameEn: '9. Leasing Applications', icon: 'CreditCard' },
  { id: 'trade-in', name: '10. Valuasi Tukar Tambah', nameEn: '10. Trade-In Appraisals', icon: 'Repeat' },
  { id: 'payments', name: '11. Mutasi Kas & Pelunasan', nameEn: '11. Payment Ledger', icon: 'Receipt' },
  { id: 'revenue', name: '12. Konsolidasi Pendapatan', nameEn: '12. Revenue Stream', icon: 'DollarSign' },
  { id: 'after-sales', name: '13. BASTK & Garansi Aktif', nameEn: '13. Handovers & Warranties', icon: 'ShieldCheck' },
  { id: 'workshop', name: '14. Produktivitas Bengkel SPK', nameEn: '14. Workshop Productivity', icon: 'Wrench' },
  { id: 'spare-parts', name: '15. Perputaran Suku Cadang', nameEn: '15. Spare Parts Turnover', icon: 'Package' },
];

export const ReportsManagementPage: React.FC = () => {
  const { t, language } = useLanguage();

  const [searchParams, setSearchParams] = useSearchParams();
  const reportParam = searchParams.get('report') || searchParams.get('type');
  const [activeReport, setActiveReport] = useState<string>(reportParam || 'sales');

  useEffect(() => {
    if (reportParam) {
      setActiveReport(reportParam);
    }
  }, [reportParam]);

  const handleReportChange = (reportId: string) => {
    setActiveReport(reportId);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('report', reportId);
      return next;
    });
  };
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // 1. Kueri Telemetri KPI Eksekutif
  const { data: kpiData, refetch: refetchKpi } = useQuery({
    queryKey: ['executive-kpi', startDate, endDate],
    queryFn: () => reportsApi.getKpi({ startDate, endDate }),
  });

  // 2. Kueri Detail Laporan Aktif
  const {
    data: reportResult,
    refetch: refetchReport,
    isLoading: isLoadingReport,
  } = useQuery({
    queryKey: ['operational-report', activeReport, startDate, endDate],
    queryFn: () => reportsApi.getReport(activeReport, { startDate, endDate }),
  });

  const kpi = kpiData?.kpi;

  // Format Rupiah rapi
  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  // Handler Unduh CSV
  const handleExportCsv = async () => {
    try {
      const blob = await reportsApi.downloadExport(activeReport, { startDate, endDate });
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `automobil-report-${activeReport}-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Failed to export CSV', err);
    }
  };

  // Handler Unduh JSON
  const handleExportJson = () => {
    if (!reportResult) return;
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(reportResult, null, 2))}`;
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', jsonString);
    downloadAnchor.setAttribute('download', `automobil-report-${activeReport}-${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Persiapan data rows untuk tabel
  const rows: any[] = useMemo(() => {
    if (!reportResult) return [];
    if (Array.isArray(reportResult)) return reportResult;
    if (Array.isArray(reportResult.items)) return reportResult.items;
    if (Array.isArray(reportResult.data)) return reportResult.data;
    if (reportResult.data && Array.isArray(reportResult.data.items)) return reportResult.data.items;
    if (Array.isArray(reportResult.handovers)) return reportResult.handovers;
    return [];
  }, [reportResult]);

  const filteredRows = useMemo(() => {
    if (!Array.isArray(rows)) return [];
    return rows.filter((r) => {
      if (!searchTerm) return true;
      if (!r || typeof r !== 'object') return false;
      return Object.values(r).some((val) => {
        if (val === null || val === undefined) return false;
        if (typeof val === 'object') {
          return JSON.stringify(val).toLowerCase().includes(searchTerm.toLowerCase());
        }
        return String(val).toLowerCase().includes(searchTerm.toLowerCase());
      });
    });
  }, [rows, searchTerm]);

  // Data mock grafik tren bulanan untuk visualisasi Recharts
  const monthlyRevenueData = [
    { month: 'Mei', sales: 2400000000, workshop: 180000000 },
    { month: 'Jun', sales: 3100000000, workshop: 220000000 },
    { month: 'Jul', sales: 2800000000, workshop: 260000000 },
    { month: 'Agu', sales: 3900000000, workshop: 310000000 },
    { month: 'Sep', sales: 4200000000, workshop: 340000000 },
    { month: 'Okt', sales: kpi?.financial?.totalSalesRevenue || 4800000000, workshop: kpi?.financial?.workshopRevenue || 390000000 },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-[24px] border border-border bg-card shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5">
            Executive Intelligence & Analytics
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {t('reports.title')}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t('reports.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetchKpi();
              refetchReport();
            }}
            className="rounded-[12px] text-xs h-10 px-3.5 font-semibold"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            {t('reports.refresh')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="rounded-[12px] text-xs h-10 px-3.5 font-semibold"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 mr-1.5 text-emerald-500" />
            {t('reports.exportCsv')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportJson}
            className="rounded-[12px] text-xs h-10 px-3.5 font-semibold"
          >
            <FileJson className="h-3.5 w-3.5 mr-1.5 text-blue-500" />
            {t('reports.exportJson')}
          </Button>
        </div>
      </div>

      {/* KPI Telemetry Bento Cards (4-Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: Omset Penjualan Unit */}
        <Card className="rounded-[20px] border border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-muted-foreground tracking-wider">
              Omset Penjualan Mobil
            </CardTitle>
            <div className="h-8 w-8 rounded-[10px] bg-muted flex items-center justify-center">
              <DollarSign className="h-4 w-4 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="text-2xl font-extrabold font-mono tracking-tight">
              {kpi ? formatRupiah(kpi.financial.totalSalesRevenue) : 'Rp 0'}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {kpi?.sales?.completedOrdersCount || 0} unit transaksi terverifikasi
            </p>
          </CardContent>
        </Card>

        {/* Card 2: Valuasi Inventaris Showroom */}
        <Card className="rounded-[20px] border border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-muted-foreground tracking-wider">
              {t('reports.assetValuation')}
            </CardTitle>
            <div className="h-8 w-8 rounded-[10px] bg-muted flex items-center justify-center">
              <Boxes className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="text-2xl font-extrabold font-mono tracking-tight">
              {kpi ? formatRupiah(kpi.inventory.totalAssetValuation) : 'Rp 0'}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {kpi?.inventory?.availableUnits || 0} unit siap jual di showroom
            </p>
          </CardContent>
        </Card>

        {/* Card 3: Konversi Funnel CRM */}
        <Card className="rounded-[20px] border border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-muted-foreground tracking-wider">
              {t('reports.pipelineFunnel')}
            </CardTitle>
            <div className="h-8 w-8 rounded-[10px] bg-muted flex items-center justify-center">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="text-2xl font-extrabold font-mono tracking-tight">
              {kpi?.sales?.conversionRatePercent || 0}%
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {kpi?.sales?.closedWonLeadsCount || 0} deals won dari {kpi?.sales?.totalLeadsCount || 0} prospek
            </p>
          </CardContent>
        </Card>

        {/* Card 4: Pendapatan Bengkel & Servis */}
        <Card className="rounded-[20px] border border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-mono font-semibold uppercase text-muted-foreground tracking-wider">
              {t('reports.workshopThroughput')}
            </CardTitle>
            <div className="h-8 w-8 rounded-[10px] bg-muted flex items-center justify-center">
              <Wrench className="h-4 w-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="text-2xl font-extrabold font-mono tracking-tight">
              {kpi ? formatRupiah(kpi.financial.workshopRevenue) : 'Rp 0'}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {kpi?.workshop?.completedWorkOrders || 0} SPK tuntas dikerjakan
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Visualisasi Grafik Tren Eksekutif (Recharts Area & Bar) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Tren Arus Pendapatan (Revenue Stream) */}
        <Card className="rounded-[24px] border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold tracking-tight">{t('reports.revenueGrowth')}</h3>
              <p className="text-xs text-muted-foreground">Tren akumulasi penjualan unit showroom per bulan</p>
            </div>
            <Badge variant="outline" className="font-mono text-[10px]">
              IDR Trend
            </Badge>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRevenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis
                  tickFormatter={(val) => `${(val / 1_000_000_000).toFixed(1)}M`}
                  tick={{ fontSize: 10 }}
                />
                <Tooltip
                  formatter={(value: any) => [formatRupiah(Number(value)), 'Omset']}
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: 8, fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#salesGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 2: Komparasi Kontribusi Pendapatan Mobil vs Bengkel */}
        <Card className="rounded-[24px] border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold tracking-tight">Kinerja Servis Bengkel & Suku Cadang</h3>
              <p className="text-xs text-muted-foreground">Pertumbuhan volume perbaikan dan jam kerja mekanik</p>
            </div>
            <Badge variant="outline" className="font-mono text-[10px]">
              Workshop
            </Badge>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyRevenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis
                  tickFormatter={(val) => `${(val / 1_000_000).toFixed(0)}Jt`}
                  tick={{ fontSize: 10 }}
                />
                <Tooltip
                  formatter={(value: any) => [formatRupiah(Number(value)), 'Workshop Revenue']}
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="workshop" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Main Console: 15 Reports Center */}
      <Card className="rounded-[24px] border border-border bg-card">
        <CardHeader className="p-6 border-b border-border space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-bold">15 Modul Laporan Operasional Dealer</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Pilih modul laporan spesifik untuk memuat tabel analitik terfilter
              </p>
            </div>

            {/* Date Range & Search Filter */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="h-9 flex items-center gap-2 bg-white px-3 rounded-lg border border-zinc-200/90 text-xs text-zinc-700 shadow-xs">
                <Calendar className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-transparent border-0 text-xs text-zinc-700 focus:outline-none cursor-pointer"
                />
                <span className="text-zinc-400">&ndash;</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-transparent border-0 text-xs text-zinc-700 focus:outline-none cursor-pointer"
                />
              </div>

              <div className="w-48 sm:w-60">
                <Input
                  type="text"
                  placeholder="Cari dalam tabel..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-9"
                />
              </div>
            </div>
          </div>

          {/* 15 Report Categories Chips Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
            {REPORT_CATEGORIES.map((cat) => {
              const isSelected = activeReport === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => handleReportChange(cat.id)}
                  className={`px-3 py-1.5 rounded-[10px] text-xs font-semibold whitespace-nowrap transition-all border ${
                    isSelected
                      ? 'bg-foreground text-background border-foreground shadow-sm'
                      : 'bg-muted/40 text-muted-foreground border-border hover:bg-muted/80'
                  }`}
                >
                  {language === 'en' ? cat.nameEn : cat.name}
                </button>
              );
            })}
          </div>
        </CardHeader>

        {/* Report Data Table View */}
        <CardContent className="p-0">
          {isLoadingReport ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-muted-foreground" />
              Menyusun data laporan {activeReport}...
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              Tidak ada data yang ditemukan untuk periode atau filter yang dipilih.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 border-b border-border text-[11px] font-mono uppercase text-muted-foreground">
                  <tr>
                    {Object.keys(filteredRows[0]).map((colKey) => (
                      <th key={colKey} className="px-4 py-3 font-semibold">
                        {colKey}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredRows.slice(0, 50).map((row, idx) => (
                    <tr key={idx} className="hover:bg-muted/20 transition-colors">
                      {Object.entries(row).map(([key, val], cellIdx) => (
                        <td key={cellIdx} className="px-4 py-3 font-mono text-[11px]">
                          {typeof val === 'boolean' ? (
                            <Badge variant={val ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0">
                              {val ? 'TRUE' : 'FALSE'}
                            </Badge>
                          ) : typeof val === 'number' && (key.toLowerCase().includes('price') || key.toLowerCase().includes('amount') || key.toLowerCase().includes('balance') || key.toLowerCase().includes('revenue') || key.toLowerCase().includes('cost')) ? (
                            formatRupiah(Number(val))
                          ) : typeof val === 'object' && val !== null ? (
                            (val as any).fullName || (val as any).full_name || (val as any).name || (val as any).orderNumber || (val as any).order_number || '-'
                          ) : (
                            String(val ?? '-')
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
