import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { crmApi } from '../../../services/api';
import {
  CrmCustomer,
  CustomerClassification,
  CustomerSummaryMeta,
} from '../../../types/crm';
import { EditCustomerDialog } from '../../../components/crm/EditCustomerDialog';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../../../components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import {
  AlertTriangle,
  Award,
  Building2,
  Eye,
  Filter,
  Heart,
  Loader2,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  RotateCcw,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

export const formatClassification = (cls?: string | null): string => {
  switch (cls) {
    case 'INDIVIDUAL_REGULAR':
      return 'Pelanggan Reguler';
    case 'INDIVIDUAL_VIP':
      return 'Pelanggan VIP';
    case 'CORPORATE':
      return 'Entitas Korporasi';
    default:
      return cls ? cls.replace(/_/g, ' ') : 'Pelanggan Reguler';
  }
};

const getClassificationBadgeVariant = (
  cls?: CustomerClassification | string | null
): 'secondary' | 'warning' | 'info' => {
  switch (cls) {
    case 'INDIVIDUAL_VIP':
      return 'warning';
    case 'CORPORATE':
      return 'info';
    default:
      return 'secondary';
  }
};

const PAGE_SIZE = 10;

export const CustomersPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClassification, setSelectedClassification] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [editingCustomer, setEditingCustomer] = useState<CrmCustomer | null>(null);

  const isFiltered = searchTerm.trim() !== '' || selectedClassification !== 'ALL';

  const { data: customersData, isLoading, isError, refetch } = useQuery({
    queryKey: ['crm-customers', searchTerm, selectedClassification, currentPage],
    queryFn: () =>
      crmApi.getCustomers({
        search: searchTerm.trim() || undefined,
        classification: selectedClassification !== 'ALL' ? selectedClassification : undefined,
        page: currentPage,
        limit: PAGE_SIZE,
      }),
  });

  const customers: CrmCustomer[] = customersData?.data?.items || [];
  const meta = customersData?.data?.meta as
    | {
        total?: number;
        page?: number;
        limit?: number;
        totalPages?: number;
        summary?: CustomerSummaryMeta;
      }
    | undefined;

  const totalCustomers: number = meta?.total ?? customers.length;
  const totalPages: number = Math.max(1, meta?.totalPages ?? 1);
  const safePage: number = Math.min(currentPage, totalPages);

  const summary = meta?.summary;
  const kpiTotalCustomers = summary?.totalCustomers ?? totalCustomers;
  const kpiVipCount = summary?.vipCount ?? 0;
  const kpiCorpCount = summary?.corporateCount ?? 0;
  const kpiWishlistCount = summary?.withWishlistCount ?? 0;

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedClassification('ALL');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-200 pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Data Pelanggan
          </h1>
          <p className="text-sm text-muted-foreground">
            Direktori terpusat profil 360° konsumen showroom, kriteria mobil idaman, dan riwayat interaksi.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button type="button" onClick={() => navigate('/dashboard/crm/customers/new')}>
            <UserPlus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Pelanggan Baru
          </Button>
        </div>
      </div>

      {/* KPI / Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Pelanggan
            </CardTitle>
            <Users className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {kpiTotalCustomers}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="secondary">Direktori</Badge>
              <span className="text-xs text-muted-foreground">terdaftar di sistem</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Pelanggan VIP
            </CardTitle>
            <Award className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {kpiVipCount}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="warning">Prioritas</Badge>
              <span className="text-xs text-muted-foreground">seluruh database</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Entitas Korporasi
            </CardTitle>
            <Building2 className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {kpiCorpCount}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="info">Korporasi</Badge>
              <span className="text-xs text-muted-foreground">seluruh database</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Memiliki Wishlist
            </CardTitle>
            <Heart className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {kpiWishlistCount}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="success">Mobil Idaman</Badge>
              <span className="text-xs text-muted-foreground">pelanggan aktif</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Data Table Card */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <CardTitle className="text-base font-semibold tracking-tight">
              Daftar Pelanggan Showroom
            </CardTitle>
            <span className="text-xs text-muted-foreground tabular-nums">
              Total {totalCustomers} pelanggan
            </span>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 rounded-lg bg-stone-50 border border-stone-200">
            <div className="relative flex-1">
              <Search
                className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <Input
                placeholder="Cari nama, nomor HP, email, atau kota..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-9 pr-9"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setCurrentPage(1);
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              )}
            </div>

            <div className="w-full sm:w-56">
              <Select
                value={selectedClassification}
                onValueChange={(value) => {
                  setSelectedClassification(value);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger>
                  <div className="flex items-center gap-2 truncate">
                    <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                    <SelectValue placeholder="Semua Klasifikasi" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Klasifikasi</SelectItem>
                  <SelectItem value="INDIVIDUAL_REGULAR">Pelanggan Reguler</SelectItem>
                  <SelectItem value="INDIVIDUAL_VIP">Pelanggan VIP</SelectItem>
                  <SelectItem value="CORPORATE">Entitas Korporasi</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isFiltered && (
              <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
                <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                Reset Filter
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="py-10 space-y-4">
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
                <span>Memuat data pelanggan...</span>
              </div>
              <div className="space-y-2.5">
                <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
                <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
                <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
              </div>
            </div>
          ) : isError ? (
            <div className="py-12 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">Gagal memuat data pelanggan</p>
                <p className="text-xs text-rose-600">
                  Terjadi kesalahan saat mengambil direktori pelanggan.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </div>
          ) : customers.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
                <Users className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">Belum ada data pelanggan</p>
                <p className="text-xs text-muted-foreground">
                  {isFiltered
                    ? 'Tidak ada pelanggan yang sesuai dengan filter pencarian.'
                    : 'Mulai tambahkan pelanggan baru untuk pencatatan profil 360°.'}
                </p>
              </div>
              <div className="pt-1 flex items-center justify-center gap-2">
                {isFiltered && (
                  <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
                    Reset Filter
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate('/dashboard/crm/customers/new')}
                >
                  <UserPlus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                  Pelanggan Baru
                </Button>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="h-12">
                  <TableHead>Nama Konsumen</TableHead>
                  <TableHead>Nomor Kontak</TableHead>
                  <TableHead>Kota / Domisili</TableHead>
                  <TableHead>Klasifikasi</TableHead>
                  <TableHead>Interaksi</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((c) => {
                  const leadsCount = c._count?.leads ?? 0;
                  const wishlistsCount = c._count?.wishlists ?? 0;

                  return (
                    <TableRow
                      key={c.id}
                      onClick={() => navigate(`/dashboard/crm/customers/${c.id}`)}
                      className="h-12 cursor-pointer"
                    >
                      <TableCell className="font-medium max-w-[240px]">
                        <div className="truncate text-foreground">
                          {c.fullName || 'Pelanggan Showroom'}
                        </div>
                        {c.email && (
                          <span className="text-xs text-muted-foreground font-mono block truncate">
                            {c.email}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-foreground">
                          <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                          {c.phone}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[180px]">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                          <span className="truncate">{c.city || '-'}</span>
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getClassificationBadgeVariant(c.classification)}>
                          {formatClassification(c.classification)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground font-mono tabular-nums whitespace-nowrap">
                        {leadsCount} Prospek · {wishlistsCount} Wishlist
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="Menu aksi">
                              <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              className="flex items-center justify-between gap-4"
                              onClick={() => navigate(`/dashboard/crm/customers/${c.id}`)}
                            >
                              <span>Lihat Profil 360°</span>
                              <Eye className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="flex items-center justify-between gap-4"
                              onClick={() => setEditingCustomer(c)}
                            >
                              <span>Edit Pelanggan</span>
                              <Pencil className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </DropdownMenuItem>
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

        <CardFooter className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <span className="text-xs text-muted-foreground tabular-nums">
            Menampilkan {customers.length} dari {totalCustomers} pelanggan (Halaman {safePage}/
            {totalPages})
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <PaginationJump
              currentPage={safePage}
              totalPages={totalPages}
              onJump={(p) => setCurrentPage(p)}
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
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                  .map((page) => (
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
      </Card>

      <EditCustomerDialog
        customer={editingCustomer}
        open={Boolean(editingCustomer)}
        onOpenChange={(open) => {
          if (!open) setEditingCustomer(null);
        }}
      />
    </div>
  );
};
