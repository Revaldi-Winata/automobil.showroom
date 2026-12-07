import React, { useState, useMemo, useEffect } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { salesApi } from '../../../services/api';
import { BookingItem } from '../../../types/sales';
import { CreateBookingModal } from '../../../components/sales/CreateBookingModal';
import { CreateSalesOrderModal } from '../../../components/sales/CreateSalesOrderModal';
import { BookingStatsCards } from '../../../components/sales/BookingStatsCards';
import { BookingTable } from '../../../components/sales/BookingTable';
import { CancelBookingDialog } from '../../../components/sales/CancelBookingDialog';
import { Card, CardContent, CardFooter } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import {
  Pagination,
  PaginationContent,
  PaginationFirst,
  PaginationItem,
  PaginationJump,
  PaginationLast,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '../../../components/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import { Lock, Search, Filter, AlertTriangle, Loader2, RotateCcw } from 'lucide-react';

const PAGE_SIZE = 10;

export const BookingsPage: React.FC = () => {
  const { t } = useLanguage();
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState<boolean>(false);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState<boolean>(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null);
  const [cancelTargetBooking, setCancelTargetBooking] = useState<BookingItem | null>(null);

  const isManagerOrAdmin = role === 'SALES_MANAGER' || role === 'ADMIN';
  const isFiltered = searchQuery.trim() !== '' || statusFilter !== 'ALL';

  const { data: bookingsData, isLoading, isError, refetch } = useQuery({
    queryKey: ['bookings', statusFilter],
    queryFn: () => salesApi.getBookings({ status: statusFilter !== 'ALL' ? statusFilter : undefined }),
  });

  const bookings: BookingItem[] = bookingsData?.data || [];

  const cancelBookingMutation = useMutation({
    mutationFn: ({ bookingId, reason }: { bookingId: number; reason?: string }) =>
      salesApi.cancelBooking(bookingId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      toast.success(t('sales.cancelBookingSuccess'));
      setCancelTargetBooking(null);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || err?.message || t('common.error')),
  });

  const releaseExpiredMutation = useMutation({
    mutationFn: () => salesApi.releaseExpiredBookings(),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      toast.success(res?.message || t('sales.releaseExpiredSuccess'));
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || err?.message || t('common.error')),
  });

  const filteredBookings = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();
    if (!search) return bookings;
    return bookings.filter(
      (b) =>
        b.bookingNumber.toLowerCase().includes(search) ||
        b.customer?.fullName?.toLowerCase().includes(search) ||
        b.vehicle?.vin?.toLowerCase().includes(search)
    );
  }, [bookings, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedBookings = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredBookings.slice(start, start + PAGE_SIZE);
  }, [filteredBookings, safePage]);

  const handleResetFilter = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Booking Unit</h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Penguncian unit inventaris menjadi terkunci, pemantauan batas masa berlaku 7 hari, dan konversi ke Surat Pesanan (SPK).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isManagerOrAdmin && (
            <Button
              variant="outline"
              onClick={() => releaseExpiredMutation.mutate()}
              disabled={releaseExpiredMutation.isPending}
            >
              {releaseExpiredMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
              ) : (
                <AlertTriangle className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
              )}
              Rilis Kedaluwarsa
            </Button>
          )}
          <Button onClick={() => { setSelectedBooking(null); setIsBookingModalOpen(true); }}>
            <Lock className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Booking Baru
          </Button>
        </div>
      </div>

      <BookingStatsCards bookings={bookings} />

      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 rounded-lg bg-stone-50 border border-stone-200">
            <div className="relative flex-1">
              <Search
                className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <Input
                type="text"
                placeholder="Cari no. booking, customer, VIN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="w-full sm:w-64">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <div className="flex items-center gap-2 truncate">
                    <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                    <SelectValue placeholder="Pilih Status Booking" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Status Booking</SelectItem>
                  <SelectItem value="CONFIRMED">Terkonfirmasi (Unit Terkunci)</SelectItem>
                  <SelectItem value="CONVERTED_TO_ORDER">Dikonversi ke SPK Resmi</SelectItem>
                  <SelectItem value="CANCELLED">Dibatalkan</SelectItem>
                  <SelectItem value="EXPIRED">Telah Kedaluwarsa</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isFiltered && (
              <Button variant="outline" size="sm" onClick={handleResetFilter}>
                <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                Reset Filter
              </Button>
            )}
          </div>

          {isError ? (
            <div className="py-12 text-center space-y-3">
              <AlertTriangle className="h-5 w-5 text-rose-600 mx-auto" strokeWidth={1.75} />
              <p className="text-xs text-rose-600">Gagal memuat data booking. Silakan coba lagi.</p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </div>
          ) : (
            <BookingTable
              bookings={paginatedBookings}
              isLoading={isLoading}
              isFiltered={isFiltered}
              role={role}
              isCancelling={cancelBookingMutation.isPending}
              onCancelClick={(b) => setCancelTargetBooking(b)}
              onConvertOrderClick={(b) => { setSelectedBooking(b); setIsOrderModalOpen(true); }}
              onResetFilter={handleResetFilter}
              onCreateClick={() => setIsBookingModalOpen(true)}
            />
          )}
        </CardContent>

        {!isError && !isLoading && filteredBookings.length > 0 && (
          <CardFooter className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-xs text-muted-foreground tabular-nums">
              Menampilkan {paginatedBookings.length} dari {filteredBookings.length} booking (Halaman {safePage}/{totalPages})
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <PaginationJump
                currentPage={safePage}
                totalPages={totalPages}
                onJump={setCurrentPage}
              />
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationFirst
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage(1)}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationPrevious
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    />
                  </PaginationItem>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        isActive={safePage === page}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationLast
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage(totalPages)}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          </CardFooter>
        )}
      </Card>

      <CreateBookingModal open={isBookingModalOpen} onOpenChange={setIsBookingModalOpen} />
      <CreateSalesOrderModal open={isOrderModalOpen} onOpenChange={setIsOrderModalOpen} booking={selectedBooking} />
      <CancelBookingDialog
        booking={cancelTargetBooking}
        open={!!cancelTargetBooking}
        onOpenChange={(open) => !open && setCancelTargetBooking(null)}
        isPending={cancelBookingMutation.isPending}
        onConfirm={(bookingId, reason) => cancelBookingMutation.mutate({ bookingId, reason })}
      />
    </div>
  );
};
