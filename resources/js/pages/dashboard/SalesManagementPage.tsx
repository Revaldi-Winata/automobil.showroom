import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { salesApi } from '../../services/api';
import {
  QuotationItem,
  BookingItem,
  SalesOrderItem,
} from '../../types/sales';
import { CreateQuotationModal } from '../../components/sales/CreateQuotationModal';
import { QuotationDetailModal } from '../../components/sales/QuotationDetailModal';
import { CreateBookingModal } from '../../components/sales/CreateBookingModal';
import { CreateSalesOrderModal } from '../../components/sales/CreateSalesOrderModal';
import { SalesOrderDetailModal } from '../../components/sales/SalesOrderDetailModal';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/dialog';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../components/ui/table';
import {
  Receipt,
  Lock,
  FileText,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Search,
  RefreshCw,
  Plus,
  Check,
  ArrowRight,
  Eye,
  Printer,
  XCircle,
  AlertTriangle,
  Loader2,
  Truck,
  CreditCard,
} from 'lucide-react';

/**
 * Halaman Manajemen Penjualan, Penawaran & Booking Showroom (/dashboard/sales).
 * Menegakkan:
 * - TC-FIN-01: Diskon penawaran berjenjang (threshold Rp 5.000.000).
 * - TC-INV-01 & TC-INV-02: Transisi status unit AVAILABLE -> RESERVED secara atomik.
 * - Konversi Booking terkonfirmasi menjadi Sales Order resmi (SPK).
 */
export const SalesManagementPage: React.FC = () => {
  const { t, language } = useLanguage();
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as 'quotations' | 'bookings' | 'orders' | null;
  const [activeTab, setActiveTab] = useState<'quotations' | 'bookings' | 'orders'>(
    tabParam && ['quotations', 'bookings', 'orders'].includes(tabParam) ? tabParam : 'quotations'
  );

  useEffect(() => {
    if (tabParam && ['quotations', 'bookings', 'orders'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const handleTabChange = (val: string) => {
    setActiveTab(val as any);
    setSearchParams((prev: URLSearchParams) => {
      const next = new URLSearchParams(prev);
      next.set('tab', val);
      return next;
    });
  };
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // State Modal Dialogs
  const [isQuotationModalOpen, setIsQuotationModalOpen] = useState<boolean>(false);
  const [isApproveModalOpen, setIsApproveModalOpen] = useState<boolean>(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState<boolean>(false);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState<boolean>(false);
  const [cancelTargetBookingId, setCancelTargetBookingId] = useState<number | null>(null);

  // Modal Dialogs Baru
  const [isViewQuotationModalOpen, setIsViewQuotationModalOpen] = useState<boolean>(false);
  const [selectedQuotationForView, setSelectedQuotationForView] = useState<QuotationItem | null>(null);

  const [isViewOrderModalOpen, setIsViewOrderModalOpen] = useState<boolean>(false);
  const [selectedOrderForView, setSelectedOrderForView] = useState<SalesOrderItem | null>(null);

  const [isPrintOrderModalOpen, setIsPrintOrderModalOpen] = useState<boolean>(false);
  const [selectedOrderForPrint, setSelectedOrderForPrint] = useState<SalesOrderItem | null>(null);

  const [selectedQuotation, setSelectedQuotation] = useState<QuotationItem | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null);

  const isManagerOrAdmin = role === 'SALES_MANAGER' || role === 'ADMIN';

  // Mutasi Pembatalan Booking
  const cancelBookingMutation = useMutation({
    mutationFn: (bookingId: number) =>
      salesApi.cancelBooking(bookingId, 'Dibatalkan oleh staf via dashboard'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      toast.success(t('sales.cancelBookingSuccess'));
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || t('common.error'));
    },
  });

  // Mutasi Pembersihan Booking Kadaluwarsa
  const releaseExpiredMutation = useMutation({
    mutationFn: () => salesApi.releaseExpiredBookings(),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      toast.success(res?.message || t('sales.releaseExpiredSuccess'));
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || t('common.error'));
    },
  });

  const getBookingCountdown = (expiresAt: string) => {
    const diffMs = new Date(expiresAt).getTime() - Date.now();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      return {
        label: t('sales.countdownExpired'),
        className: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30',
        isExpired: true,
      };
    }
    if (diffDays === 0) {
      return {
        label: t('sales.countdownToday'),
        className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
        isExpired: false,
      };
    }
    return {
      label: t('sales.countdownDays', { days: diffDays }),
      className:
        diffDays <= 2
          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
          : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
      isExpired: false,
    };
  };

  const getVehicleLabel = (v?: any) => {
    if (!v) return '-';
    const brand = typeof v.brand === 'object' ? v.brand?.name : v.brand;
    const model = typeof v.model === 'object' ? v.model?.name : v.model;
    const variant = typeof v.variant === 'object' ? v.variant?.name : v.variant;
    const year = v.manufactureYear || v.year || '';
    return `${brand || ''} ${model || ''} ${variant || ''} ${year ? `(${year})` : ''}`.trim();
  };

  // 1. Fetch Quotations
  const {
    data: quotationsData,
    isLoading: isLoadingQuotations,
    refetch: refetchQuotations,
    isFetching: isFetchingQuotations,
  } = useQuery({
    queryKey: ['quotations', statusFilter],
    queryFn: () =>
      salesApi.getQuotations({
        status: statusFilter !== 'ALL' && activeTab === 'quotations' ? statusFilter : undefined,
        limit: 100,
      }),
  });

  // 2. Fetch Bookings
  const {
    data: bookingsData,
    isLoading: isLoadingBookings,
    refetch: refetchBookings,
    isFetching: isFetchingBookings,
  } = useQuery({
    queryKey: ['bookings', statusFilter],
    queryFn: () =>
      salesApi.getBookings({
        status: statusFilter !== 'ALL' && activeTab === 'bookings' ? statusFilter : undefined,
        limit: 100,
      }),
  });

  // 3. Fetch Sales Orders
  const {
    data: ordersData,
    isLoading: isLoadingOrders,
    refetch: refetchOrders,
    isFetching: isFetchingOrders,
  } = useQuery({
    queryKey: ['sales-orders', statusFilter],
    queryFn: () =>
      salesApi.getSalesOrders({
        status: statusFilter !== 'ALL' && activeTab === 'orders' ? statusFilter : undefined,
        limit: 100,
      }),
  });

  const quotations: QuotationItem[] = quotationsData?.data?.items || [];
  const bookings: BookingItem[] = bookingsData?.data?.items || [];
  const orders: SalesOrderItem[] = ordersData?.data?.items || [];

  // Filter Quotations
  const filteredQuotations = useMemo(() => {
    return quotations.filter((q) => {
      const matchStatus = statusFilter === 'ALL' || q.status === statusFilter;
      const search = searchQuery.toLowerCase().trim();
      const matchSearch =
        !search ||
        q.quotationNumber.toLowerCase().includes(search) ||
        q.lead?.customer?.fullName?.toLowerCase().includes(search) ||
        q.lead?.customer?.phone?.includes(search) ||
        getVehicleLabel(q.vehicle).toLowerCase().includes(search);
      return matchStatus && matchSearch;
    });
  }, [quotations, statusFilter, searchQuery]);

  // Filter Bookings
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const matchStatus = statusFilter === 'ALL' || b.status === statusFilter;
      const search = searchQuery.toLowerCase().trim();
      const matchSearch =
        !search ||
        b.bookingNumber.toLowerCase().includes(search) ||
        b.customer?.fullName?.toLowerCase().includes(search) ||
        b.customer?.phone?.includes(search) ||
        getVehicleLabel(b.vehicle).toLowerCase().includes(search);
      return matchStatus && matchSearch;
    });
  }, [bookings, statusFilter, searchQuery]);

  // Filter Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'ALL' || o.status === statusFilter;
      const search = searchQuery.toLowerCase().trim();
      const matchSearch =
        !search ||
        o.orderNumber.toLowerCase().includes(search) ||
        o.customer?.fullName?.toLowerCase().includes(search) ||
        getVehicleLabel(o.vehicle).toLowerCase().includes(search);
      return matchStatus && matchSearch;
    });
  }, [orders, statusFilter, searchQuery]);

  // Telemetry Metrics
  const stats = useMemo(() => {
    const totalQuotations = quotations.length;
    const draftQuotations = quotations.filter((q) => q.status === 'DRAFT').length;
    const confirmedBookings = bookings.filter((b) => b.status === 'CONFIRMED').length;
    const totalOrders = orders.length;
    return { totalQuotations, draftQuotations, confirmedBookings, totalOrders };
  }, [quotations, bookings, orders]);

  const handleRefresh = () => {
    if (activeTab === 'quotations') refetchQuotations();
    else if (activeTab === 'bookings') refetchBookings();
    else refetchOrders();
  };

  const isRefreshing =
    isFetchingQuotations || isFetchingBookings || isFetchingOrders;

  // Aksi persetujuan diskon manager
  const handleOpenApproveModal = (quotation: QuotationItem) => {
    setSelectedQuotation(quotation);
    setIsApproveModalOpen(true);
  };

  // Aksi booking dari baris quotation
  const handleProceedBookingFromQuotation = (quotation: QuotationItem) => {
    setSelectedQuotation(quotation);
    setIsBookingModalOpen(true);
  };

  // Aksi konversi booking ke sales order
  const handleConvertBookingToOrder = (booking: BookingItem) => {
    setSelectedBooking(booking);
    setIsOrderModalOpen(true);
  };

  const formatCurrency = (val: number | string) => {
    return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  const formatDate = (isoString: string) => {
    try {
      return new Date(isoString).toLocaleDateString(
        language === 'id' ? 'id-ID' : 'en-US',
        { dateStyle: 'medium' }
      );
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight flex items-center gap-2">
            <Receipt className="h-6 w-6 text-primary" />
            {t('sales.title')}
          </h1>
          <p className="text-xs text-muted-foreground mt-1 max-w-2xl leading-relaxed">
            {t('sales.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="rounded-md text-xs h-9"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            {t('common.refresh')}
          </Button>

          {isManagerOrAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => releaseExpiredMutation.mutate()}
              disabled={releaseExpiredMutation.isPending}
              className="rounded-md text-xs h-9 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
              title="Pindai dan pulihkan unit dari booking yang melewati batas 7 hari"
            >
              {releaseExpiredMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 mr-1.5 text-amber-500" />
              )}
              {t('sales.btnReleaseExpired')}
            </Button>
          )}

          <Button
            size="sm"
            onClick={() => {
              setSelectedQuotation(null);
              setIsQuotationModalOpen(true);
            }}
            className="rounded-lg text-xs font-semibold h-9 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 shadow"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            {t('sales.btnNewQuotation')}
          </Button>

          <Button
            size="sm"
            onClick={() => {
              setSelectedQuotation(null);
              setIsBookingModalOpen(true);
            }}
            className="rounded-lg text-xs font-semibold h-9 bg-primary hover:bg-primary/90 text-primary-foreground shadow"
          >
            <Lock className="h-4 w-4 mr-1.5" />
            {t('sales.btnNewBooking')}
          </Button>
        </div>
      </div>

      {/* 2. KPI Telemetry Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="rounded-xl bg-card border-border/80 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">
              {t('sales.tabQuotations')}
            </span>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="text-2xl font-bold tracking-tight mt-2 text-foreground">
            {stats.totalQuotations}
          </div>
        </Card>

        <Card className="rounded-xl bg-card border-border/80 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">
              Approval Manager (TC-FIN-01)
            </span>
            <ShieldAlert className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight mt-2 text-amber-500">
            {stats.draftQuotations}
          </div>
        </Card>

        <Card className="rounded-xl bg-card border-border/80 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">
              Unit Reserved (TC-INV-01)
            </span>
            <Lock className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight mt-2 text-emerald-500">
            {stats.confirmedBookings}
          </div>
        </Card>

        <Card className="rounded-xl bg-card border-border/80 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">
              SPK Diterbitkan
            </span>
            <CheckCircle2 className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight mt-2 text-blue-500">
            {stats.totalOrders}
          </div>
        </Card>
      </div>

      {/* 3. Triple Navigation Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          handleTabChange(val);
          setStatusFilter('ALL');
        }}
        className="space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
          <TabsList className="bg-muted/60 p-1 rounded-lg">
            <TabsTrigger
              value="quotations"
              className="rounded-sm text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground shadow-sm"
            >
              <FileText className="h-3.5 w-3.5 mr-1.5" />
              {t('sales.tabQuotations')} ({quotations.length})
            </TabsTrigger>
            <TabsTrigger
              value="bookings"
              className="rounded-sm text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground shadow-sm"
            >
              <Lock className="h-3.5 w-3.5 mr-1.5" />
              {t('sales.tabBookings')} ({bookings.length})
            </TabsTrigger>
            <TabsTrigger
              value="orders"
              className="rounded-sm text-xs font-semibold data-[state=active]:bg-card data-[state=active]:text-foreground shadow-sm"
            >
              <Receipt className="h-3.5 w-3.5 mr-1.5" />
              {t('sales.tabOrders')} ({orders.length})
            </TabsTrigger>
          </TabsList>

          {/* Search bar */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder={t('common.search')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs rounded-md"
            />
          </div>
        </div>

        {/* ======================================================== */}
        {/* TAB 1: QUOTATIONS TABLE                                  */}
        {/* ======================================================== */}
        <TabsContent value="quotations" className="space-y-4 mt-0">
          <Card className="rounded-2xl bg-card border-border shadow-sm">
            <CardContent className="p-4 space-y-4">
              {/* Filter status */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'ALL', label: t('common.all') },
                  { key: 'DRAFT', label: t('sales.status.DRAFT') },
                  { key: 'ISSUED', label: t('sales.status.ISSUED') },
                  { key: 'ACCEPTED', label: t('sales.status.ACCEPTED') },
                  { key: 'REJECTED', label: t('sales.status.REJECTED') },
                ].map((pill) => (
                  <button
                    key={pill.key}
                    onClick={() => setStatusFilter(pill.key)}
                    className={`px-3 py-1.5 rounded-sm text-xs font-semibold transition-all ${
                      statusFilter === pill.key
                        ? 'bg-zinc-800 text-zinc-100 dark:bg-zinc-800 dark:text-zinc-100 border border-zinc-700/80 shadow-sm'
                        : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              {/* Table */}
              <div className="rounded-xl border border-border/80 overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colQuotationNo')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colLead')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colVehicle')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colDiscount')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colNet')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colStatus')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-right">
                        {t('sales.colActions')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingQuotations ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-xs font-mono">
                          {t('common.loading')}
                        </TableCell>
                      </TableRow>
                    ) : filteredQuotations.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                          {t('sales.noQuotations')}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredQuotations.map((q) => {
                        const isHighDiscount = Number(q.discountAmount) > 5_000_000;
                        return (
                          <TableRow key={q.id} className="hover:bg-muted/30 transition-colors">
                            <TableCell>
                              <div className="space-y-0.5">
                                <span className="font-mono font-bold text-xs text-foreground block">
                                  {q.quotationNumber}
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  {formatDate(q.createdAt)}
                                </span>
                              </div>
                            </TableCell>

                            <TableCell>
                              <div className="space-y-0.5 text-xs">
                                <span className="font-semibold text-foreground block">
                                  {q.lead?.customer?.fullName || 'Customer'}
                                </span>
                                <span className="text-[10px] text-muted-foreground font-mono">
                                  {q.lead?.customer?.phone || '-'}
                                </span>
                              </div>
                            </TableCell>

                            <TableCell>
                              <div className="space-y-0.5 text-xs">
                                <span className="font-medium text-foreground block">
                                  {getVehicleLabel(q.vehicle)}
                                </span>
                                <span className="text-[10px] text-muted-foreground font-mono">
                                  Base: {formatCurrency(q.vehiclePrice)}
                                </span>
                              </div>
                            </TableCell>

                            {/* Discount Amount with Threshold Warning */}
                            <TableCell>
                              <div className="space-y-1">
                                <span className="font-mono font-bold text-xs text-foreground block">
                                  {formatCurrency(q.discountAmount)}
                                </span>
                                {isHighDiscount ? (
                                  <Badge
                                    variant="outline"
                                    className="text-[9px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 flex items-center gap-1 w-fit"
                                  >
                                    <ShieldAlert className="h-2.5 w-2.5" />
                                    TC-FIN-01 Approval
                                  </Badge>
                                ) : (
                                  <Badge
                                    variant="outline"
                                    className="text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 flex items-center gap-1 w-fit"
                                  >
                                    <CheckCircle2 className="h-2.5 w-2.5" />
                                    Auto-Approved
                                  </Badge>
                                )}
                              </div>
                            </TableCell>

                            {/* Net Quotation */}
                            <TableCell>
                              <span className="font-mono font-black text-xs text-foreground block">
                                {formatCurrency(q.netQuotation)}
                              </span>
                            </TableCell>

                            {/* Status */}
                            <TableCell>
                              {q.status === 'DRAFT' ? (
                                <Badge className="bg-amber-950/40 text-amber-400 border border-amber-800/60 rounded-xs text-[10px] font-mono">
                                  <Clock className="h-3 w-3 mr-1" />
                                  {t('sales.status.DRAFT')}
                                </Badge>
                              ) : q.status === 'ISSUED' ? (
                                <Badge className="bg-emerald-950/40 text-emerald-400 border border-emerald-800/60 rounded-xs text-[10px] font-mono">
                                  <CheckCircle2 className="h-3 w-3 mr-1" />
                                  {t('sales.status.ISSUED')}
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="rounded-xs text-[10px] font-mono">
                                  {q.status}
                                </Badge>
                              )}
                            </TableCell>

                            {/* Actions */}
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {/* Tombol Lihat Rincian Penawaran */}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setSelectedQuotationForView(q);
                                    setIsViewQuotationModalOpen(true);
                                  }}
                                  className="h-8 rounded-sm text-[11px] font-semibold"
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  {t('sales.btnViewDetail')}
                                </Button>

                                {/* Tombol Persetujuan Diskon Manajer */}
                                {q.status === 'DRAFT' && isManagerOrAdmin && (
                                  <Button
                                    size="sm"
                                    onClick={() => handleOpenApproveModal(q)}
                                    className="h-8 rounded-sm text-[11px] font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow"
                                  >
                                    <Check className="h-3 w-3 mr-1" />
                                    {t('sales.btnApprove')}
                                  </Button>
                                )}

                                {/* Lanjut Booking jika sudah ISSUED */}
                                {q.status === 'ISSUED' && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleProceedBookingFromQuotation(q)}
                                    className="h-8 rounded-sm text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                                  >
                                    <Lock className="h-3 w-3 mr-1" />
                                    {t('sales.btnProceedBooking')}
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ======================================================== */}
        {/* TAB 2: BOOKINGS TABLE                                    */}
        {/* ======================================================== */}
        <TabsContent value="bookings" className="space-y-4 mt-0">
          <Card className="rounded-2xl bg-card border-border shadow-sm">
            <CardContent className="p-4 space-y-4">
              {/* Filter status */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'ALL', label: t('common.all') },
                  { key: 'CONFIRMED', label: t('sales.status.CONFIRMED') },
                  { key: 'CONVERTED_TO_ORDER', label: t('sales.status.CONVERTED_TO_ORDER') },
                  { key: 'PENDING', label: t('sales.status.PENDING') },
                  { key: 'CANCELLED', label: t('sales.status.CANCELLED') },
                ].map((pill) => (
                  <button
                    key={pill.key}
                    onClick={() => setStatusFilter(pill.key)}
                    className={`px-3 py-1.5 rounded-sm text-xs font-semibold transition-all ${
                      statusFilter === pill.key
                        ? 'bg-zinc-800 text-zinc-100 dark:bg-zinc-800 dark:text-zinc-100 border border-zinc-700/80 shadow-sm'
                        : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              {/* Table */}
              <div className="rounded-xl border border-border/80 overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colBookingNo')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colCustomer')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colVehicle')} (TC-INV-01)
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colBookingFee')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colExpiry')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colStatus')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-right">
                        {t('sales.colActions')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingBookings ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-xs font-mono">
                          {t('common.loading')}
                        </TableCell>
                      </TableRow>
                    ) : filteredBookings.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                          {t('sales.noBookings')}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredBookings.map((b) => (
                        <TableRow key={b.id} className="hover:bg-muted/30 transition-colors">
                          <TableCell>
                            <span className="font-mono font-bold text-xs text-foreground block">
                              {b.bookingNumber}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {formatDate(b.bookingDate)}
                            </span>
                          </TableCell>

                          <TableCell>
                            <div className="space-y-0.5 text-xs">
                              <span className="font-semibold text-foreground block">
                                {b.customer?.fullName}
                              </span>
                              <span className="text-[10px] text-muted-foreground font-mono">
                                {b.customer?.phone}
                              </span>
                            </div>
                          </TableCell>

                          {/* Vehicle Unit with RESERVED Badge */}
                          <TableCell>
                            <div className="space-y-1 text-xs">
                              <span className="font-medium text-foreground block">
                                {getVehicleLabel(b.vehicle)}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <Badge
                                  variant="outline"
                                  className="text-[9px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 font-mono"
                                >
                                  <Lock className="h-2.5 w-2.5 mr-1" />
                                  UNIT STATUS: {b.vehicle?.status || 'RESERVED'}
                                </Badge>
                              </div>
                            </div>
                          </TableCell>

                          {/* Booking Fee */}
                          <TableCell>
                            <span className="font-mono font-bold text-xs text-emerald-500 block">
                              {formatCurrency(b.bookingFee)}
                            </span>
                          </TableCell>

                          {/* Expiry with Urgency Countdown Badge */}
                          <TableCell>
                            <div className="space-y-1">
                              <span className="font-mono text-xs text-foreground block">
                                {formatDate(b.expiresAt)}
                              </span>
                              {b.status === 'CONFIRMED' && (() => {
                                const countdown = getBookingCountdown(b.expiresAt);
                                return (
                                  <Badge
                                    variant="outline"
                                    className={`text-[9px] font-mono px-1.5 py-0 flex items-center gap-1 w-fit ${countdown.className}`}
                                  >
                                    <Clock className="h-2.5 w-2.5" />
                                    {countdown.label}
                                  </Badge>
                                );
                              })()}
                            </div>
                          </TableCell>

                          {/* Status */}
                          <TableCell>
                            {b.status === 'CONFIRMED' ? (
                              <Badge className="bg-emerald-950/40 text-emerald-400 border border-emerald-800/60 rounded-xs text-[10px] font-mono">
                                <Lock className="h-3 w-3 mr-1" />
                                {t('sales.status.CONFIRMED')}
                              </Badge>
                            ) : b.status === 'CONVERTED_TO_ORDER' ? (
                              <Badge className="bg-blue-950/40 text-blue-400 border border-blue-800/60 rounded-xs text-[10px] font-mono">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                {t('sales.status.CONVERTED_TO_ORDER')}
                              </Badge>
                            ) : b.status === 'CANCELLED' ? (
                              <Badge className="bg-rose-950/40 text-rose-400 border border-rose-800/60 rounded-xs text-[10px] font-mono">
                                <XCircle className="h-3 w-3 mr-1" />
                                {t('sales.status.CANCELLED')}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="rounded-xs text-[10px] font-mono">
                                {b.status}
                              </Badge>
                            )}
                          </TableCell>

                          {/* Actions */}
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {b.status === 'CONFIRMED' && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setCancelTargetBookingId(b.id)}
                                    disabled={cancelBookingMutation.isPending}
                                    className="h-8 rounded-sm text-[11px] font-semibold text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/10"
                                  >
                                    <XCircle className="h-3 w-3 mr-1" />
                                    {t('sales.btnCancelBooking')}
                                  </Button>

                                  <Button
                                    size="sm"
                                    onClick={() => handleConvertBookingToOrder(b)}
                                    className="h-8 rounded-sm text-[11px] font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 shadow"
                                  >
                                    <ArrowRight className="h-3 w-3 mr-1" />
                                    {t('sales.btnConvertOrder')}
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ======================================================== */}
        {/* TAB 3: SALES ORDERS (SPK) TABLE                          */}
        {/* ======================================================== */}
        <TabsContent value="orders" className="space-y-4 mt-0">
          <Card className="rounded-2xl bg-card border-border shadow-sm">
            <CardContent className="p-4 space-y-4">
              <div className="rounded-xl border border-border/80 overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colOrderNo')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colCustomer')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colVehicle')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colTotal')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colPaid')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colBalance')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold">
                        {t('sales.colStatus')}
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-right">
                        {t('sales.colActions')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingOrders ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-12 text-xs font-mono">
                          {t('common.loading')}
                        </TableCell>
                      </TableRow>
                    ) : filteredOrders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-12 text-xs text-muted-foreground">
                          {t('sales.noOrders')}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredOrders.map((o) => (
                        <TableRow key={o.id} className="hover:bg-muted/30 transition-colors">
                          <TableCell>
                            <span className="font-mono font-bold text-xs text-foreground block">
                              {o.orderNumber}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {formatDate(o.createdAt)}
                            </span>
                          </TableCell>

                          <TableCell>
                            <div className="space-y-0.5 text-xs">
                              <span className="font-semibold text-foreground block">
                                {o.customer?.fullName}
                              </span>
                              <span className="text-[10px] text-muted-foreground font-mono">
                                {o.customer?.phone}
                              </span>
                            </div>
                          </TableCell>

                          <TableCell>
                            <span className="text-xs font-medium text-foreground block">
                              {getVehicleLabel(o.vehicle)}
                            </span>
                          </TableCell>

                          <TableCell>
                            <span className="font-mono font-bold text-xs text-foreground block">
                              {formatCurrency(o.totalOrderPrice)}
                            </span>
                          </TableCell>

                          <TableCell>
                            <span className="font-mono text-xs text-emerald-500 font-medium block">
                              {formatCurrency(o.totalPaidAmount)}
                            </span>
                          </TableCell>

                          <TableCell>
                            <span className="font-mono text-xs text-primary font-bold block">
                              {formatCurrency(o.outstandingBalance || 0)}
                            </span>
                          </TableCell>

                          <TableCell>
                            {o.status === 'DRAFT' && (
                              <Badge className="bg-amber-950/40 text-amber-400 border border-amber-800/60 rounded-xs text-[10px] font-mono">
                                <Clock className="h-3 w-3 mr-1" />
                                DRAFT
                              </Badge>
                            )}
                            {o.status === 'CONFIRMED' && (
                              <Badge className="bg-blue-950/40 text-blue-400 border border-blue-800/60 rounded-xs text-[10px] font-mono">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                CONFIRMED
                              </Badge>
                            )}
                            {o.status === 'PROCESSING_FINANCE' && (
                              <Badge className="bg-purple-950/40 text-purple-400 border border-purple-800/60 rounded-xs text-[10px] font-mono">
                                <CreditCard className="h-3 w-3 mr-1" />
                                PROSES LEASING
                              </Badge>
                            )}
                            {o.status === 'PAID' && (
                              <Badge className="bg-emerald-950/40 text-emerald-400 border border-emerald-800/60 rounded-xs text-[10px] font-mono">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                LUNAS (PAID)
                              </Badge>
                            )}
                            {o.status === 'DELIVERED' && (
                              <Badge className="bg-emerald-700 text-white rounded-xs text-[10px] font-mono">
                                <Truck className="h-3 w-3 mr-1" />
                                DELIVERED (SOLD)
                              </Badge>
                            )}
                            {o.status === 'CANCELLED' && (
                              <Badge className="bg-rose-950/40 text-rose-400 border border-rose-800/60 rounded-xs text-[10px] font-mono">
                                <XCircle className="h-3 w-3 mr-1" />
                                CANCELLED
                              </Badge>
                            )}
                          </TableCell>

                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedOrderForView(o);
                                  setIsViewOrderModalOpen(true);
                                }}
                                className="h-8 rounded-sm text-[11px] font-semibold"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                {t('sales.btnViewDetail')}
                              </Button>

                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedOrderForPrint(o);
                                  setIsPrintOrderModalOpen(true);
                                }}
                                className="h-8 rounded-sm text-[11px] font-semibold text-zinc-800 dark:text-zinc-200"
                              >
                                <Printer className="h-3 w-3 mr-1" />
                                {t('sales.btnPrintOrder')}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 4. Modals and Dialogs */}
      <CreateQuotationModal
        open={isQuotationModalOpen}
        onOpenChange={setIsQuotationModalOpen}
        preselectedLeadId={selectedQuotation?.leadId}
      />

      <CreateBookingModal
        open={isBookingModalOpen}
        onOpenChange={setIsBookingModalOpen}
        preselectedQuotation={selectedQuotation}
      />

      <CreateSalesOrderModal
        open={isOrderModalOpen}
        onOpenChange={setIsOrderModalOpen}
        booking={selectedBooking}
      />

      <QuotationDetailModal
        open={isViewQuotationModalOpen || isApproveModalOpen}
        onOpenChange={(open) => {
          setIsViewQuotationModalOpen(open);
          setIsApproveModalOpen(open);
        }}
        quotation={selectedQuotationForView || selectedQuotation}
        onProceedBooking={(q) => handleProceedBookingFromQuotation(q)}
      />

      <SalesOrderDetailModal
        open={isViewOrderModalOpen || isPrintOrderModalOpen}
        onOpenChange={(open) => {
          setIsViewOrderModalOpen(open);
          setIsPrintOrderModalOpen(open);
        }}
        order={isPrintOrderModalOpen ? selectedOrderForPrint : selectedOrderForView}
        initialPrintMode={isPrintOrderModalOpen}
      />

      <Dialog open={!!cancelTargetBookingId} onOpenChange={(open) => !open && setCancelTargetBookingId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Konfirmasi Pembatalan</DialogTitle>
            <DialogDescription>
              {t('sales.confirmCancelBooking')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setCancelTargetBookingId(null)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              disabled={cancelBookingMutation.isPending}
              onClick={() => {
                if (cancelTargetBookingId) {
                  cancelBookingMutation.mutate(cancelTargetBookingId);
                  setCancelTargetBookingId(null);
                }
              }}
            >
              {cancelBookingMutation.isPending ? 'Membatalkan...' : 'Batalkan Booking'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
