import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { useQuery } from '@tanstack/react-query';
import { paymentsApi, salesApi } from '../../../services/api';
import { Button } from '../../../components/ui/button';
import { Card, CardContent } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../../components/ui/table';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '../../../components/ui/dropdown-menu';
import {
  Receipt,
  CheckCircle2,
  Clock,
  Search,
  Plus,
  ExternalLink,
  ShieldCheck,
  Landmark,
  Copy,
  Car,
  DollarSign,
  MoreHorizontal,
  FileText,
  Filter,
} from 'lucide-react';
import { RecordPaymentModal } from '../../../components/finance/RecordPaymentModal';
import { VerifyPaymentModal } from '../../../components/finance/VerifyPaymentModal';
import { RefundModal } from '../../../components/finance/RefundModal';
import { ViewCommissionDetailModal } from '../../../components/finance/ViewCommissionDetailModal';

export const PaymentsPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [channelFilter, setChannelFilter] = useState<string>('ALL');

  // Modal Dialogs
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [selectedRecordSalesOrderId, setSelectedRecordSalesOrderId] = useState<number | undefined>();
  const [selectedVerifyPayment, setSelectedVerifyPayment] = useState<any>(null);
  const [selectedRefundPayment, setSelectedRefundPayment] = useState<any>(null);
  const [selectedCommissionOrder, setSelectedCommissionOrder] = useState<any>(null);

  // Queries
  const { data: summaryData } = useQuery({
    queryKey: ['financial-summary'],
    queryFn: () => paymentsApi.getFinancialSummary(),
  });

  const {
    data: salesOrdersData,
    isLoading: isSalesOrdersLoading,
  } = useQuery({
    queryKey: ['sales-orders-cashier-master'],
    queryFn: () => salesApi.getSalesOrders({ limit: 100 }),
  });

  const rawSalesOrders: any[] = salesOrdersData?.data || [];

  const summary = {
    totalSalesVolume: Number(summaryData?.data?.totalSalesVolume ?? summaryData?.data?.totalRevenue ?? 0),
    totalReceived: Number(summaryData?.data?.totalReceived ?? summaryData?.data?.totalRevenue ?? 0),
    totalOutstanding: Number(summaryData?.data?.totalOutstanding ?? 0),
    pendingVerificationsCount: Number(summaryData?.data?.pendingVerificationsCount ?? summaryData?.data?.pendingVerificationCount ?? 0),
    totalCommissionAccrued: Number(summaryData?.data?.commissions?.totalAccrued ?? 0),
  };

  const getVehicleFullName = (v?: any) => {
    if (!v) return 'Unit Kendaraan';
    const brand = v.variant?.model?.brand?.name || (typeof v.brand === 'object' ? v.brand?.name : v.brand) || '';
    const model = v.variant?.model?.name || (typeof v.model === 'object' ? v.model?.name : v.model) || '';
    const variant = v.variant?.name || (typeof v.variant === 'object' ? v.variant?.name : v.variant) || '';
    return `${brand} ${model} ${variant}`.trim() || 'Unit Kendaraan';
  };

  const cleanCustomerName = (name?: string) => {
    if (!name) return 'Pelanggan';
    return name.replace(/\s*\([^)]*\)\s*/g, '').trim();
  };

  // Filtered Orders
  const filteredSalesOrders = useMemo(() => {
    return rawSalesOrders.filter((so: any) => {
      const q = searchQuery.toLowerCase().trim();
      const vehicle = so.vehicle;
      const fullName = getVehicleFullName(vehicle).toLowerCase();
      const plate = (vehicle?.plate_number || vehicle?.plateNumber || '').toLowerCase();
      const vin = (vehicle?.vin || '').toLowerCase();
      const orderNum = (so.orderNumber || so.order_number || '').toLowerCase();
      const custName = cleanCustomerName(so.customer?.fullName || so.customer?.full_name).toLowerCase();
      const salesName = (so.offlineSales?.fullName || so.offlineSales?.full_name || so.sales?.fullName || so.sales?.full_name || '').toLowerCase();
      const onlineSalesName = (so.onlineSales?.fullName || so.onlineSales?.full_name || '').toLowerCase();

      const matchSearch =
        !q ||
        orderNum.includes(q) ||
        custName.includes(q) ||
        fullName.includes(q) ||
        plate.includes(q) ||
        vin.includes(q) ||
        salesName.includes(q) ||
        onlineSalesName.includes(q);

      if (!matchSearch) return false;

      // Channel Filter
      const isOnline = so.channel_source !== 'OFFLINE_WALKIN' && Boolean(so.online_sales_id || so.onlineSales);
      if (channelFilter === 'ONLINE' && !isOnline) return false;
      if (channelFilter === 'OFFLINE' && isOnline) return false;

      // Status Filter
      const outstanding = Number(so.outstandingBalance || so.outstanding_balance || 0);
      const payments = so.payments || [];
      const hasPendingVerification = payments.some((p: any) => p.status === 'PENDING_VERIFICATION');

      // Transaksi yang sudah LUNAS (PAID/DELIVERED dan tidak ada piutang/verifikasi tertunda)
      // otomatis masuk ke Log Transaksi Kasir, bukan tetap di meja kasir operasional
      const isFullySettled = (so.status === 'PAID' || so.status === 'DELIVERED') && outstanding <= 0 && !hasPendingVerification;

      if (statusFilter === 'ALL' && isFullySettled) return false;
      if (statusFilter === 'PENDING_VERIF' && !hasPendingVerification) return false;
      if (statusFilter === 'OUTSTANDING' && outstanding <= 0) return false;
      if (statusFilter === 'PAID' && !isFullySettled && so.status !== 'PAID') return false;
      if (statusFilter === 'COMMISSION_ACCRUED' && so.commission_status !== 'ACCRUED') return false;
      if (statusFilter === 'DELIVERED' && so.status !== 'DELIVERED') return false;

      return true;
    });
  }, [rawSalesOrders, searchQuery, statusFilter, channelFilter]);

  const isFinanceOrAdmin =
    user?.role === 'FINANCE_STAFF' ||
    user?.role === 'ADMIN' ||
    user?.role === 'MANAGEMENT';

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return '-';
    try {
      return new Date(isoString).toLocaleDateString('id-ID', { dateStyle: 'medium' });
    } catch {
      return isoString;
    }
  };

  const copyDealerAccount = () => {
    navigator.clipboard.writeText('8880912345');
    toast.success('Nomor rekening 888-091-2345 a/n PT AutoMobil disalin ke papan klip.');
  };

  const getVehicleStockBadge = (status?: string, orderStatus?: string) => {
    // If order is PAID, the unit is SOLD
    const effectiveStatus = (orderStatus === 'PAID' || orderStatus === 'DELIVERED') ? 'SOLD' : (status || 'AVAILABLE');

    switch (effectiveStatus) {
      case 'AVAILABLE':
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-mono font-medium select-text rounded-[4px] px-1.5 py-0">
            AVAILABLE
          </Badge>
        );
      case 'RESERVED':
        return (
          <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-mono font-medium select-text rounded-[4px] px-1.5 py-0">
            RESERVED
          </Badge>
        );
      case 'SOLD':
        return (
          <Badge className="bg-zinc-100 text-zinc-700 border-zinc-200 text-[10px] font-mono font-medium select-text rounded-[4px] px-1.5 py-0">
            SOLD
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[10px] text-muted-foreground font-mono select-text rounded-[4px] px-1.5 py-0">
            {effectiveStatus}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-900 font-heading">
            Kasir Showroom
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Penerimaan pembayaran SPK unit mobil, verifikasi mutasi kasir, dan penguncian unit kendaraan.
          </p>
        </div>

        <div>
          <Button
            onClick={() => {
              setSelectedRecordSalesOrderId(undefined);
              setIsRecordPaymentOpen(true);
            }}
            size="sm"
            className="rounded-lg text-xs font-semibold h-9 px-3.5 bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Catat Pembayaran</span>
          </Button>
        </div>
      </div>

      {/* Banner Rekening Resmi Showroom (Terpusat) */}
      <Card className="rounded-[12px] bg-emerald-50/50 border border-emerald-200/80 shadow-xs">
        <CardContent className="p-3.5 flex items-center gap-3 text-xs">
          <div className="h-9 w-9 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <Landmark className="h-4 w-4" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold text-emerald-700 uppercase block select-text">
              Rekening Giro Resmi Showroom (Terpusat)
            </span>
            <span className="font-mono font-bold text-zinc-900 select-text">
              BANK BCA 888-091-2345 a/n PT AutoMobil
            </span>
          </div>
        </CardContent>
      </Card>

      {/* 2. 4 Focused KPI Metric Cards (Sesuai Pola Stok Mobil & DESIGN.md) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Kas Masuk Terverifikasi</span>
            <div className="h-8 w-8 rounded-[8px] bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2 select-text">
            {formatRupiah(summary.totalReceived)}
          </div>
          <span className="text-[11px] text-emerald-600 font-medium">Dana kliring mutasi kasir</span>
        </div>

        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Piutang SPK Berjalan</span>
            <div className="h-8 w-8 rounded-[8px] bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Receipt className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-amber-600 mt-2 select-text">
            {formatRupiah(summary.totalOutstanding)}
          </div>
          <span className="text-[11px] text-amber-600 font-medium">Menunggu pelunasan customer</span>
        </div>

        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Antrean Verifikasi Mutasi</span>
            <div className="h-8 w-8 rounded-[8px] bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2 select-text">
            {summary.pendingVerificationsCount}
          </div>
          <span className="text-[11px] text-rose-600 font-medium">Transaksi butuh rekonsiliasi</span>
        </div>

        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Komisi Siap Dicairkan</span>
            <div className="h-8 w-8 rounded-[8px] bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-blue-600 mt-2 select-text">
            {formatRupiah(summary.totalCommissionAccrued)}
          </div>
          <span className="text-[11px] text-muted-foreground">Dari berkas invoice SPK lunas</span>
        </div>
      </div>

      {/* 3. Filter Toolbar & Compact Dealer Bank Notice (Responsive, No Wrapping) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-3 rounded-[14px] border border-border/70 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search Box */}
          <div className="relative w-64 sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Cari no. SPK, pelanggan, plat, mobil..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs rounded-[8px] bg-background border-border/70"
            />
          </div>

          {/* Status Pembayaran Filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48 h-9 text-xs rounded-[8px] bg-background border-border/70">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder="Status Pembayaran" />
              </div>
            </SelectTrigger>
            <SelectContent className="rounded-[10px]">
              <SelectItem value="ALL">Semua Transaksi</SelectItem>
              <SelectItem value="PENDING_VERIF">Butuh Verifikasi Kasir</SelectItem>
              <SelectItem value="OUTSTANDING">Piutang Aktif</SelectItem>
              <SelectItem value="PAID">Lunas (PAID)</SelectItem>
              <SelectItem value="COMMISSION_ACCRUED">Komisi Siap Cair</SelectItem>
              <SelectItem value="DELIVERED">Diserahkan (BASTK)</SelectItem>
            </SelectContent>
          </Select>

          {/* Kanal Kedatangan Filter */}
          <Select value={channelFilter} onValueChange={setChannelFilter}>
            <SelectTrigger className="w-44 h-9 text-xs rounded-[8px] bg-background border-border/70">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder="Kanal Kedatangan" />
              </div>
            </SelectTrigger>
            <SelectContent className="rounded-[10px]">
              <SelectItem value="ALL">Semua Kanal Sales</SelectItem>
              <SelectItem value="OFFLINE">Walk-In Showroom</SelectItem>
              <SelectItem value="ONLINE">Online Lead (Web/WA)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 4. Master Cashier Table (Clean, High-Density, Tanpa Kolom Melebar) */}
      <div className="bg-white rounded-[14px] border border-zinc-200/80 overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-zinc-50/75 border-b border-zinc-200">
            <TableRow>
              <TableHead className="text-zinc-600 font-medium text-xs">No. SPK</TableHead>
              <TableHead className="text-zinc-600 font-medium text-xs">Pelanggan</TableHead>
              <TableHead className="text-zinc-600 font-medium text-xs">Unit Kendaraan</TableHead>
              <TableHead className="text-zinc-600 font-medium text-xs text-right">Total Tagihan</TableHead>
              <TableHead className="text-zinc-600 font-medium text-xs text-right">Sisa Tagihan</TableHead>
              <TableHead className="text-zinc-600 font-medium text-xs text-center">Status Kasir</TableHead>
              <TableHead className="text-zinc-600 font-medium text-xs text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isSalesOrdersLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-xs text-zinc-500 font-mono">
                  Memuat data transaksi kasir showroom...
                </TableCell>
              </TableRow>
            ) : filteredSalesOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-xs text-zinc-500">
                  Tidak ada transaksi SPK yang sesuai kriteria pencarian.
                </TableCell>
              </TableRow>
            ) : (
              filteredSalesOrders.map((so: any) => {
                const v = so.vehicle;
                const vehicleFullName = getVehicleFullName(v);
                const outstanding = Number(so.outstandingBalance || so.outstanding_balance || 0);
                const totalOrder = Number(so.totalOrderPrice || so.total_order_price || 0);
                const isOnline = so.channel_source !== 'OFFLINE_WALKIN' && Boolean(so.online_sales_id || so.onlineSales);
                const commStatus = so.commission_status || 'PENDING';

                const payments: any[] = so.payments || [];
                const pendingPayment = payments.find((p: any) => p.status === 'PENDING_VERIFICATION');
                const latestVerifiedPayment = payments.find((p: any) => p.status === 'VERIFIED');

                return (
                  <TableRow key={so.id} className="hover:bg-zinc-50/50 transition-colors border-b border-zinc-100">
                    {/* 1. No. SPK */}
                    <TableCell className="font-mono text-xs select-text">
                      <div className="font-bold text-zinc-900">{so.orderNumber || so.order_number}</div>
                      <div className="text-[11px] text-zinc-500">
                        {formatDate(so.orderDate || so.order_date || so.createdAt)} &bull; {isOnline ? 'Online' : 'Walk-In'}
                      </div>
                    </TableCell>

                    {/* 2. Pelanggan */}
                    <TableCell className="text-xs">
                      <div className="font-semibold text-zinc-900 select-text">
                        {cleanCustomerName(so.customer?.fullName || so.customer?.full_name)}
                      </div>
                      <div className="text-[11px] text-zinc-500 font-mono select-text">
                        {so.customer?.phone || '-'}
                      </div>
                    </TableCell>

                    {/* 3. Unit Kendaraan */}
                    <TableCell className="text-xs">
                      <div className="font-semibold text-zinc-900 truncate max-w-[200px] select-text">
                        {vehicleFullName}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 font-mono">
                        <span className="select-text">{v?.plate_number || v?.plateNumber || 'Plat Dealer'}</span>
                        <span>&bull;</span>
                        {getVehicleStockBadge(v?.status, so.status)}
                      </div>
                    </TableCell>

                    {/* 4. Total Tagihan */}
                    <TableCell className="text-xs font-mono font-bold text-zinc-900 text-right select-text">
                      {formatRupiah(totalOrder)}
                    </TableCell>

                    {/* 5. Sisa Tagihan */}
                    <TableCell className="text-xs font-mono text-right select-text">
                      {outstanding > 0 ? (
                        <span className="font-bold text-amber-700">{formatRupiah(outstanding)}</span>
                      ) : (
                        <span className="font-bold text-emerald-700">Lunas</span>
                      )}
                    </TableCell>

                    {/* 6. Status Kasir */}
                    <TableCell className="text-center">
                      {pendingPayment ? (
                        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-semibold select-text">
                          <Clock className="h-3 w-3 mr-1" />
                          Perlu Verifikasi
                        </Badge>
                      ) : so.status === 'PAID' ? (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-semibold select-text">
                          Lunas
                        </Badge>
                      ) : so.status === 'CONFIRMED' ? (
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-semibold select-text">
                          Terkonfirmasi
                        </Badge>
                      ) : so.status === 'PROCESSING_FINANCE' ? (
                        <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 text-[10px] font-semibold select-text">
                          Proses Leasing
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-zinc-100 text-zinc-700 border-zinc-200 text-[10px] font-semibold select-text">
                          {so.status || 'DRAFT'}
                        </Badge>
                      )}
                    </TableCell>

                    {/* 7. Menu Aksi Titik Tiga */}
                    <TableCell className="text-right">
                      <div className="flex justify-end">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 rounded-lg hover:bg-zinc-100 text-zinc-600"
                              aria-label="Menu Aksi Kasir"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="rounded-[10px] w-52 p-1.5 shadow-lg border-zinc-200/80 bg-white">
                            {/* Verifikasi Mutasi jika ada transaksi tertunda */}
                            {pendingPayment && isFinanceOrAdmin && (
                              <DropdownMenuItem
                                onClick={() => setSelectedVerifyPayment(pendingPayment)}
                                className="text-xs px-2.5 py-1.5 min-h-[28px] rounded-md cursor-pointer font-bold text-amber-700 hover:text-amber-800 hover:bg-amber-50"
                              >
                                <ShieldCheck className="h-3.5 w-3.5 mr-2 text-amber-600" />
                                Verifikasi Pembayaran
                              </DropdownMenuItem>
                            )}

                            {/* Catat Pembayaran jika sisa > 0 */}
                            {outstanding > 0 && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedRecordSalesOrderId(so.id);
                                  setIsRecordPaymentOpen(true);
                                }}
                                className="text-xs px-2.5 py-1.5 min-h-[28px] rounded-md cursor-pointer font-semibold text-primary hover:bg-zinc-50"
                              >
                                <Plus className="h-3.5 w-3.5 mr-2 text-primary" />
                                Catat Pembayaran
                              </DropdownMenuItem>
                            )}

                            {/* Kwitansi Pembayaran Sah */}
                            {latestVerifiedPayment && (
                              <DropdownMenuItem asChild className="text-xs px-2.5 py-1.5 min-h-[28px] rounded-md cursor-pointer">
                                <Link to={`/dashboard/finance/payments/${latestVerifiedPayment.id}/receipt`} target="_blank">
                                  <FileText className="h-3.5 w-3.5 mr-2 text-zinc-500" />
                                  Cetak Kwitansi Sah
                                </Link>
                              </DropdownMenuItem>
                            )}

                            {/* Rincian SPK & Audit Komisi */}
                            <DropdownMenuItem
                              onClick={() => setSelectedCommissionOrder(so)}
                              className="text-xs px-2.5 py-1.5 min-h-[28px] rounded-md cursor-pointer"
                            >
                              <DollarSign className="h-3.5 w-3.5 mr-2 text-blue-600" />
                              Rincian SPK & Komisi
                            </DropdownMenuItem>

                            {/* Cairkan Komisi jika ACCRUED */}
                            {commStatus === 'ACCRUED' && isFinanceOrAdmin && (
                              <DropdownMenuItem
                                onClick={() => setSelectedCommissionOrder(so)}
                                className="text-xs px-2.5 py-1.5 min-h-[28px] rounded-md cursor-pointer font-semibold text-emerald-700 hover:bg-emerald-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 mr-2 text-emerald-600" />
                                Cairkan Komisi Sales
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuSeparator className="my-1 border-zinc-100" />

                            {/* Buka Berkas SPK */}
                            <DropdownMenuItem asChild className="text-xs px-2.5 py-1.5 min-h-[28px] rounded-md cursor-pointer">
                              <Link to={`/dashboard/sales/orders?search=${so.orderNumber || so.order_number || ''}`}>
                                <ExternalLink className="h-3.5 w-3.5 mr-2 text-zinc-500" />
                                Buka Berkas SPK
                              </Link>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modals & Dialogs (Clean Studio Slate Standard) */}
      <RecordPaymentModal
        isOpen={isRecordPaymentOpen}
        onClose={() => {
          setIsRecordPaymentOpen(false);
          setSelectedRecordSalesOrderId(undefined);
        }}
        defaultSalesOrderId={selectedRecordSalesOrderId}
      />

      {selectedVerifyPayment && (
        <VerifyPaymentModal
          isOpen={Boolean(selectedVerifyPayment)}
          onClose={() => setSelectedVerifyPayment(null)}
          payment={selectedVerifyPayment}
          onSuccess={(verifiedPayment) => {
            if (verifiedPayment?.id) {
              window.open(`/dashboard/finance/payments/${verifiedPayment.id}/receipt`, '_blank');
            }
          }}
        />
      )}

      {selectedRefundPayment && (
        <RefundModal
          isOpen={Boolean(selectedRefundPayment)}
          onClose={() => setSelectedRefundPayment(null)}
          payment={selectedRefundPayment}
        />
      )}

      {selectedCommissionOrder && (
        <ViewCommissionDetailModal
          isOpen={Boolean(selectedCommissionOrder)}
          onClose={() => setSelectedCommissionOrder(null)}
          order={selectedCommissionOrder}
        />
      )}
    </div>
  );
};

export default PaymentsPage;
