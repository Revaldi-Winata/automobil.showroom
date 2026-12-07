import React, { useState, useMemo, useEffect } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useAuth } from '../../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { salesApi } from '../../../services/api';
import { QuotationItem } from '../../../types/sales';
import { CreateQuotationModal } from '../../../components/sales/CreateQuotationModal';
import { QuotationDetailModal } from '../../../components/sales/QuotationDetailModal';
import { CreateBookingModal } from '../../../components/sales/CreateBookingModal';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../../../components/ui/card';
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
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '../../../components/ui/dropdown-menu';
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
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  Inbox,
  Loader2,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
  Eye,
} from 'lucide-react';

export const QuotationsPage: React.FC = () => {
  const { t, language } = useLanguage();
  const { role } = useAuth();
  const isManagerOrAdmin = role === 'SALES_MANAGER' || role === 'ADMIN';

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [page, setPage] = useState<number>(1);
  const perPage = 15;

  // State Modal Dialogs
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState<boolean>(false);
  const [selectedQuotation, setSelectedQuotation] = useState<QuotationItem | null>(null);

  // Debounce search input by 300ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const getVehicleLabel = (v?: any) => {
    if (!v) return '-';
    const brand = typeof v.brand === 'object' ? v.brand?.name : v.brand;
    const model = typeof v.model === 'object' ? v.model?.name : v.model;
    const variant = typeof v.variant === 'object' ? v.variant?.name : v.variant;
    const year = v.manufactureYear || v.year || '';
    return `${brand || ''} ${model || ''} ${variant || ''} ${year ? `(${year})` : ''}`.trim();
  };

  const {
    data: quotationsResponse,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['quotations-list', statusFilter, debouncedSearch, page, perPage],
    queryFn: () =>
      salesApi.getQuotations({
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        search: debouncedSearch.trim() || undefined,
        page,
        per_page: perPage,
      }),
    staleTime: 30000,
  });

  const quotations: QuotationItem[] = quotationsResponse?.data || [];
  const meta = quotationsResponse?.meta;
  const totalItems = meta?.total ?? quotations.length;
  const lastPage = Math.max(1, meta?.last_page ?? 1);
  const isFiltered = Boolean(searchQuery.trim() || statusFilter !== 'ALL');

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setPage(1);
  };

  // Stats calculation
  const stats = useMemo(() => {
    const draft = quotations.filter((q) => q.status === 'DRAFT').length;
    const issued = quotations.filter((q) => q.status === 'ISSUED').length;
    const accepted = quotations.filter((q) => q.status === 'ACCEPTED').length;
    return {
      total: totalItems,
      draft,
      issued,
      accepted,
    };
  }, [quotations, totalItems]);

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

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return (
          <Badge variant="warning">
            <Clock className="h-3 w-3 mr-1" strokeWidth={1.75} />
            Menunggu Persetujuan
          </Badge>
        );
      case 'ISSUED':
        return (
          <Badge variant="success">
            <CheckCircle2 className="h-3 w-3 mr-1" strokeWidth={1.75} />
            Resmi Terbit
          </Badge>
        );
      case 'ACCEPTED':
        return (
          <Badge variant="info">
            <CheckCircle2 className="h-3 w-3 mr-1" strokeWidth={1.75} />
            Disetujui
          </Badge>
        );
      case 'REJECTED':
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" strokeWidth={1.75} />
            Ditolak
          </Badge>
        );
      case 'EXPIRED':
        return <Badge variant="secondary">Kedaluwarsa</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const visiblePages = useMemo(() => {
    const start = Math.max(1, page - 2);
    const end = Math.min(lastPage, start + 4);
    const adjustedStart = Math.max(1, end - 4);
    return Array.from({ length: end - adjustedStart + 1 }, (_, i) => adjustedStart + i);
  }, [page, lastPage]);

  return (
    <div className="space-y-6">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Penawaran Harga
          </h1>
          <p className="text-sm text-muted-foreground">
            Penerbitan surat penawaran harga resmi (OTR), kalkulasi estimasi tukar tambah, dan persetujuan diskon berjenjang.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            onClick={() => {
              setSelectedQuotation(null);
              setIsCreateModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            {t('sales.btnNewQuotation')}
          </Button>
        </div>
      </div>

      {/* 2. KPI Telemetry Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Penawaran
            </CardTitle>
            <FileText className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {stats.total}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Seluruh surat penawaran terdaftar
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Perlu Persetujuan
            </CardTitle>
            <Clock className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {stats.draft}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Menunggu persetujuan diskon manajer
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Resmi Terbit
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {stats.issued}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Siap diserahkan ke calon pembeli
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Disetujui &amp; Booking
            </CardTitle>
            <Lock className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {stats.accepted}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Telah berlanjut ke pemesanan unit
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 3. Filter Controls Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 rounded-lg bg-stone-50 border border-stone-200">
        <div className="relative flex-1">
          <Search
            className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <Input
            placeholder="Cari no. penawaran, pelanggan, atau unit kendaraan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-8"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div className="w-full sm:w-56">
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <div className="flex items-center gap-2 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                <SelectValue placeholder="Filter status" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="DRAFT">Menunggu Persetujuan</SelectItem>
              <SelectItem value="ISSUED">Resmi Terbit</SelectItem>
              <SelectItem value="ACCEPTED">Disetujui</SelectItem>
              <SelectItem value="REJECTED">Ditolak</SelectItem>
              <SelectItem value="EXPIRED">Kedaluwarsa</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isFiltered && (
          <Button variant="outline" size="sm" onClick={handleResetFilters}>
            <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Reset Filter
          </Button>
        )}
      </div>

      {/* 4. Data Table & Pagination */}
      <Card>
        <CardContent
          className={`p-0 transition-opacity ${
            isFetching && !isLoading ? 'opacity-60' : 'opacity-100'
          }`}
        >
          {isLoading ? (
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
                <span>Memuat data penawaran harga...</span>
              </div>
              <div className="space-y-2.5">
                <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
                <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
              </div>
            </div>
          ) : isError ? (
            <div className="py-12 px-6 text-center space-y-3">
              <AlertTriangle className="h-6 w-6 text-rose-600 mx-auto" strokeWidth={1.75} />
              <p className="text-xs text-rose-600">Gagal memuat data penawaran harga.</p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </div>
          ) : quotations.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
                <Inbox className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Tidak ada penawaran harga ditemukan
                </p>
                <p className="text-xs text-muted-foreground">
                  Ubah filter pencarian atau buat surat penawaran harga baru.
                </p>
              </div>
              {isFiltered && (
                <div className="pt-1 flex items-center justify-center">
                  <Button variant="outline" size="sm" onClick={handleResetFilters}>
                    Reset Filter
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="h-12">
                  <TableHead>{t('sales.colQuotationNo')}</TableHead>
                  <TableHead>{t('sales.colLead')}</TableHead>
                  <TableHead>{t('sales.colVehicle')}</TableHead>
                  <TableHead>{t('sales.colDiscount')}</TableHead>
                  <TableHead className="text-right">{t('sales.colNet')}</TableHead>
                  <TableHead>{t('sales.colStatus')}</TableHead>
                  <TableHead className="text-right">{t('sales.colActions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quotations.map((q) => {
                  const isHighDiscount = Number(q.discountAmount) > 5_000_000;
                  return (
                    <TableRow key={q.id} className="h-12">
                      <TableCell>
                        <div className="space-y-0.5">
                          <span className="font-mono text-xs tabular-nums whitespace-nowrap font-medium text-foreground block select-text">
                            {q.quotationNumber}
                          </span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {formatDate(q.createdAt)}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="space-y-0.5 max-w-[180px]">
                          <span className="font-medium text-foreground block truncate">
                            {q.lead?.customer?.fullName || 'Pelanggan'}
                          </span>
                          <span className="text-xs text-muted-foreground font-mono tabular-nums select-text">
                            {q.lead?.customer?.phone || '-'}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="space-y-0.5 max-w-[220px]">
                          <span className="font-medium text-foreground block truncate" title={getVehicleLabel(q.vehicle)}>
                            {getVehicleLabel(q.vehicle)}
                          </span>
                          <span className="text-xs text-muted-foreground font-mono tabular-nums whitespace-nowrap select-text">
                            OTR: {formatCurrency(q.vehiclePrice)}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="space-y-1">
                          <span className="font-semibold tabular-nums whitespace-nowrap text-foreground block select-text">
                            {formatCurrency(q.discountAmount)}
                          </span>
                          {isHighDiscount ? (
                            <Badge variant="warning">
                              <ShieldAlert className="h-3 w-3 mr-1" strokeWidth={1.75} />
                              Persetujuan Manajer
                            </Badge>
                          ) : (
                            <Badge variant="success">
                              <CheckCircle2 className="h-3 w-3 mr-1" strokeWidth={1.75} />
                              Disetujui Otomatis
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-right font-semibold tabular-nums whitespace-nowrap text-foreground select-text">
                        {formatCurrency(q.netQuotation)}
                      </TableCell>

                      <TableCell>{renderStatusBadge(q.status)}</TableCell>

                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="Menu aksi">
                              <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedQuotation(q);
                                setIsDetailModalOpen(true);
                              }}
                              className="flex items-center justify-between gap-4 cursor-pointer"
                            >
                              <span>Lihat Rincian</span>
                              <Eye className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </DropdownMenuItem>

                            {q.status === 'DRAFT' && isManagerOrAdmin && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedQuotation(q);
                                  setIsDetailModalOpen(true);
                                }}
                                className="flex items-center justify-between gap-4 cursor-pointer text-amber-700"
                              >
                                <span>Persetujuan Diskon</span>
                                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </DropdownMenuItem>
                            )}

                            {q.status === 'ISSUED' && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedQuotation(q);
                                  setIsBookingModalOpen(true);
                                }}
                                className="flex items-center justify-between gap-4 cursor-pointer text-flush-orange-700"
                              >
                                <span>Lanjut ke Booking Unit</span>
                                <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedQuotation(q);
                                setIsDetailModalOpen(true);
                                setTimeout(() => window.print(), 350);
                              }}
                              className="flex items-center justify-between gap-4 cursor-pointer"
                            >
                              <span>Cetak Surat Penawaran</span>
                              <Printer className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </DropdownMenuItem>

                            {q.lead?.customer?.phone && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => {
                                    const rawPhone = q.lead?.customer?.phone || '';
                                    const phone = rawPhone.replace(/^0/, '62').replace(/[^0-9]/g, '');
                                    const text = encodeURIComponent(
                                      `Halo ${q.lead?.customer?.fullName || 'Bapak/Ibu'}, kami dari dealer Automobil ingin mengonfirmasi surat penawaran harga #${q.quotationNumber}.`
                                    );
                                    window.open(`https://wa.me/${phone}?text=${text}`, '_blank');
                                  }}
                                  className="flex items-center justify-between gap-4 cursor-pointer text-emerald-700"
                                >
                                  <span>Hubungi via WhatsApp</span>
                                  <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>

        <CardFooter className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-border pt-4">
          <span className="text-xs text-muted-foreground tabular-nums">
            Menampilkan {isLoading || isError ? 0 : quotations.length} dari {totalItems} penawaran (Halaman {page}/{lastPage})
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <PaginationJump
              currentPage={page}
              totalPages={lastPage}
              onJump={setPage}
            />
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationFirst
                    disabled={page <= 1 || isLoading}
                    onClick={() => setPage(1)}
                  />
                </PaginationItem>
                <PaginationItem>
                  <PaginationPrevious
                    disabled={page <= 1 || isLoading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  />
                </PaginationItem>
                {visiblePages.map((pageNum) => (
                  <PaginationItem key={pageNum}>
                    <PaginationLink
                      isActive={page === pageNum}
                      disabled={isLoading}
                      onClick={() => setPage(pageNum)}
                    >
                      {pageNum}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    disabled={page >= lastPage || isLoading}
                    onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                  />
                </PaginationItem>
                <PaginationItem>
                  <PaginationLast
                    disabled={page >= lastPage || isLoading}
                    onClick={() => setPage(lastPage)}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </CardFooter>
      </Card>

      {/* Unified Modals and Dialogs */}
      <CreateQuotationModal
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
      />

      <QuotationDetailModal
        open={isDetailModalOpen}
        onOpenChange={setIsDetailModalOpen}
        quotation={selectedQuotation}
        onProceedBooking={(q) => {
          setSelectedQuotation(q);
          setIsBookingModalOpen(true);
        }}
      />

      <CreateBookingModal
        open={isBookingModalOpen}
        onOpenChange={setIsBookingModalOpen}
        preselectedQuotation={selectedQuotation}
      />
    </div>
  );
};
