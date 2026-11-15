import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../../context/LanguageContext';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { salesApi } from '../../../services/api';
import { BookingItem } from '../../../types/sales';
import { CreateBookingModal } from '../../../components/sales/CreateBookingModal';
import { CreateSalesOrderModal } from '../../../components/sales/CreateSalesOrderModal';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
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
  Lock,
  Clock,
  Search,
  Plus,
  ArrowRight,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

export const BookingsPage: React.FC = () => {
  const { t, language } = useLanguage();
  const { role } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // State Modal Dialogs
  const [isBookingModalOpen, setIsBookingModalOpen] = useState<boolean>(false);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState<boolean>(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null);

  const isManagerOrAdmin = role === 'SALES_MANAGER' || role === 'ADMIN';

  const getVehicleLabel = (v?: any) => {
    if (!v) return '-';
    const brand = typeof v.brand === 'object' ? v.brand?.name : v.brand;
    const model = typeof v.model === 'object' ? v.model?.name : v.model;
    const variant = typeof v.variant === 'object' ? v.variant?.name : v.variant;
    const year = v.manufactureYear || v.year || '';
    return `${brand || ''} ${model || ''} ${variant || ''} ${year ? `(${year})` : ''}`.trim();
  };

  const {
    data: bookingsData,
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['bookings-list', statusFilter],
    queryFn: () =>
      salesApi.getBookings({
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        limit: 100,
      }),
  });

  const bookings: BookingItem[] = bookingsData?.data || [];

  const cancelBookingMutation = useMutation({
    mutationFn: (bookingId: number) =>
      salesApi.cancelBooking(bookingId, 'Dibatalkan oleh staf via meja kerja booking'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings-list'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      toast.success(t('sales.cancelBookingSuccess'));
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || t('common.error'));
    },
  });

  const releaseExpiredMutation = useMutation({
    mutationFn: () => salesApi.releaseExpiredBookings(),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['bookings-list'] });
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
        className: 'bg-amber-50 text-amber-700 border-amber-200',
        isExpired: false,
      };
    }
    return {
      label: t('sales.countdownDays', { days: diffDays }),
      className:
        diffDays <= 2
          ? 'bg-amber-50 text-amber-700 border-amber-200'
          : 'bg-emerald-50 text-emerald-700 border-emerald-200',
      isExpired: false,
    };
  };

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

  const stats = useMemo(() => {
    const total = bookings.length;
    const confirmed = bookings.filter((b) => b.status === 'CONFIRMED').length;
    const converted = bookings.filter((b) => b.status === 'CONVERTED_TO_ORDER').length;
    const cancelled = bookings.filter((b) => b.status === 'CANCELLED' || b.status === 'EXPIRED').length;
    return { total, confirmed, converted, cancelled };
  }, [bookings]);

  const formatCurrency = (val: number | string) => {
    return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return '-';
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
    <div className="space-y-5">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Booking Unit
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl leading-relaxed">
            Penguncian unit inventaris menjadi RESERVED, monitoring batas masa berlaku 7 hari, dan konversi ke Surat Pesanan (SPK).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {isManagerOrAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => releaseExpiredMutation.mutate()}
              disabled={releaseExpiredMutation.isPending}
              className="rounded-lg text-xs h-9 px-3 border-amber-200 text-amber-700 hover:bg-amber-50"
              title="Pindai dan pulihkan unit dari booking yang melewati batas 7 hari"
            >
              {releaseExpiredMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 mr-1.5 text-amber-600" />
              )}
              {t('sales.btnReleaseExpired')}
            </Button>
          )}

          <Button
            size="sm"
            onClick={() => {
              setSelectedBooking(null);
              setIsBookingModalOpen(true);
            }}
            className="rounded-lg text-xs font-semibold h-9 px-3.5 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs flex items-center gap-1.5"
          >
            <Lock className="h-4 w-4" />
            {t('sales.btnNewBooking')}
          </Button>
        </div>
      </div>

      {/* 2. KPI Telemetry Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Transaksi Booking</span>
            <Lock className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-foreground select-text">
            {stats.total}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Unit Terkunci (RESERVED)</span>
            <Lock className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-emerald-600 select-text">
            {stats.confirmed}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Dikonversi ke SPK</span>
            <CheckCircle2 className="h-4 w-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-blue-600 select-text">
            {stats.converted}
          </div>
        </Card>

        <Card className="rounded-[14px] bg-card border border-border/80 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Batal / Kadaluwarsa</span>
            <XCircle className="h-4 w-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold font-mono tracking-tight mt-2 text-rose-600 select-text">
            {stats.cancelled}
          </div>
        </Card>
      </div>

      {/* 3. Search & Compact Filter Bar */}
      <Card className="rounded-[14px] bg-card border border-border/80 shadow-xs">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Input Pencarian di KIRI */}
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Cari no. booking, customer, unit..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs rounded-lg"
              />
            </div>

            {/* Filter Status Menggunakan Dropdown Select Rapi di KANAN */}
            <div className="w-full sm:w-auto">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-64 h-9 rounded-lg text-xs bg-muted/30">
                  <div className="flex items-center gap-2 truncate">
                    <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <SelectValue placeholder="Pilih Status Booking" />
                  </div>
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="ALL">Semua Status Booking</SelectItem>
                  <SelectItem value="CONFIRMED">Terkonfirmasi (Unit Reserved)</SelectItem>
                  <SelectItem value="CONVERTED_TO_ORDER">Dikonversi ke SPK Resmi</SelectItem>
                  <SelectItem value="CANCELLED">Dibatalkan (Cancelled)</SelectItem>
                  <SelectItem value="EXPIRED">Telah Kadaluwarsa (Expired)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Table Bookings */}
          <div className="rounded-[10px] border border-border/80 overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="text-[11px] font-bold">{t('sales.colBookingNo')}</TableHead>
                  <TableHead className="text-[11px] font-bold">{t('sales.colCustomer')}</TableHead>
                  <TableHead className="text-[11px] font-bold">{t('sales.colVehicle')} (TC-INV-01)</TableHead>
                  <TableHead className="text-[11px] font-bold">{t('sales.colBookingFee')}</TableHead>
                  <TableHead className="text-[11px] font-bold">{t('sales.colExpiry')}</TableHead>
                  <TableHead className="text-[11px] font-bold">{t('sales.colStatus')}</TableHead>
                  <TableHead className="text-[11px] font-bold text-right">{t('sales.colActions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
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
                              className="text-[10px] bg-amber-50 text-amber-700 border-amber-200 font-mono rounded-md select-text font-medium"
                            >
                              <Lock className="h-2.5 w-2.5 mr-1" />
                              UNIT STATUS: {b.vehicle?.status || 'RESERVED'}
                            </Badge>
                          </div>
                        </div>
                      </TableCell>

                      {/* Booking Fee */}
                      <TableCell>
                        <span className="font-mono font-bold text-xs text-emerald-600 block select-text">
                          {formatCurrency(b.bookingFee)}
                        </span>
                      </TableCell>

                      {/* Expiry with Countdown Badge */}
                      <TableCell>
                        <div className="space-y-1">
                          <span className="font-mono text-xs text-foreground block select-text">
                            {formatDate(b.expiresAt)}
                          </span>
                          {b.status === 'CONFIRMED' && (() => {
                            const countdown = getBookingCountdown(b.expiresAt);
                            return (
                              <Badge
                                variant="outline"
                                className={`text-[10px] font-mono px-1.5 py-0.5 flex items-center gap-1 w-fit rounded-md select-text ${countdown.className}`}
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
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 rounded-md text-[11px] font-sans select-text font-medium">
                            <Lock className="h-3 w-3 mr-1" />
                            {t('sales.status.CONFIRMED')}
                          </Badge>
                        ) : b.status === 'CONVERTED_TO_ORDER' ? (
                          <Badge className="bg-blue-50 text-blue-700 border-blue-200 rounded-md text-[11px] font-sans select-text font-medium">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            {t('sales.status.CONVERTED_TO_ORDER')}
                          </Badge>
                        ) : b.status === 'CANCELLED' ? (
                          <Badge className="bg-rose-50 text-rose-700 border-rose-200 rounded-md text-[11px] font-sans select-text font-medium">
                            <XCircle className="h-3 w-3 mr-1" />
                            {t('sales.status.CANCELLED')}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="rounded-md text-[11px] font-sans select-text font-medium bg-zinc-100 text-zinc-700 border-zinc-200">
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
                                onClick={() => {
                                  if (window.confirm(t('sales.confirmCancelBooking'))) {
                                    cancelBookingMutation.mutate(b.id);
                                  }
                                }}
                                disabled={cancelBookingMutation.isPending}
                                className="h-8 rounded-lg text-xs font-semibold text-rose-700 border-rose-200 hover:bg-rose-50"
                              >
                                <XCircle className="h-3 w-3 mr-1" />
                                {t('sales.btnCancelBooking')}
                              </Button>

                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedBooking(b);
                                  setIsOrderModalOpen(true);
                                }}
                                className="h-8 rounded-lg text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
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

      {/* Modals and Dialogs */}
      <CreateBookingModal
        open={isBookingModalOpen}
        onOpenChange={setIsBookingModalOpen}
      />

      <CreateSalesOrderModal
        open={isOrderModalOpen}
        onOpenChange={setIsOrderModalOpen}
        booking={selectedBooking}
      />
    </div>
  );
};

