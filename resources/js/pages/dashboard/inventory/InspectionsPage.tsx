import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { useDebounce } from '../../../hooks/useDebounce';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../../components/ui/table';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ClipboardCheck,
  Truck,
  MoreHorizontal,
  Filter,
} from 'lucide-react';

export const InspectionsPage: React.FC = () => {
  const { role } = useAuth();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, gradeFilter]);

  const handleResetFilters = () => {
    setSearch('');
    setGradeFilter('ALL');
    setPage(1);
  };

  // Fetch Procurements (server-side pagination, filter & KPI summary)
  const { data: procurementsData, isLoading, isError, refetch } = useQuery({
    queryKey: ['inspections-list', page, debouncedSearch, gradeFilter],
    queryFn: () =>
      procurementApi.getProcurements({
        page,
        limit: 15,
        search: debouncedSearch.trim() || undefined,
        grade: gradeFilter === 'ALL' ? undefined : gradeFilter,
      }),
  });

  const items: any[] = procurementsData?.data?.items || [];
  const meta = procurementsData?.data?.meta || { total: 0, page: 1, limit: 15, totalPages: 1 };
  const summary = procurementsData?.data?.summary || {
    pendingInspection: 0,
    gradeA: 0,
    gradeB: 0,
    gradeCD: 0,
  };

  const getGradeBadge = (grade?: string | null) => {
    switch (grade) {
      case 'GRADE_A':
        return <Badge variant="success">Grade A (Sempurna)</Badge>;
      case 'GRADE_B':
        return <Badge variant="info">Grade B (Minor Baret)</Badge>;
      case 'GRADE_C':
        return <Badge variant="warning">Grade C (Perlu Rekondisi)</Badge>;
      case 'GRADE_D':
        return <Badge variant="destructive">Grade D (Mayor/Ditolak)</Badge>;
      default:
        return <Badge variant="warning">Menunggu Cek Fisik</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Inspeksi Fisik
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Ruang kerja orang lapangan: verifikasi ketokan nomor rangka/mesin, uji ketebalan cat bodi, kebersihan kolong bebas banjir, dan penetapan Grade unit.
          </p>
        </div>
      </div>

      {/* 4 Focused KPI Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Menunggu Uji Fisik</span>
            <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-stone-100 animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">{summary.pendingInspection ?? 0}</div>
          )}
          <span className="text-xs text-amber-600 font-medium">Antrean di yard / bay inspeksi</span>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Grade A (Prima)</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-stone-100 animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">{summary.gradeA ?? 0}</div>
          )}
          <span className="text-xs text-emerald-600 font-medium">Siap tayang tanpa poles</span>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Grade B (Normal Wear)</span>
            <div className="h-8 w-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center">
              <ClipboardCheck className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-stone-100 animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">{summary.gradeB ?? 0}</div>
          )}
          <span className="text-xs text-muted-foreground">Baret halus pemakaian wajar</span>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Perlu Rekondisi</span>
            <div className="h-8 w-8 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-stone-100 animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">{summary.gradeCD ?? 0}</div>
          )}
          <span className="text-xs text-rose-600 font-medium">Grade C / D perlu perbaikan</span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-50 p-3 rounded-lg border border-stone-200">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[200px] max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
            <Input
              placeholder="Cari nomor tiket, VIN, atau merk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={gradeFilter} onValueChange={setGradeFilter}>
            <SelectTrigger className="w-[185px]">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                <SelectValue placeholder="Predikat Grade" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Predikat</SelectItem>
              <SelectItem value="PENDING">Menunggu Cek Fisik</SelectItem>
              <SelectItem value="GRADE_A">Grade A (Sempurna)</SelectItem>
              <SelectItem value="GRADE_B">Grade B (Standar)</SelectItem>
              <SelectItem value="GRADE_C">Grade C (Perlu Poles)</SelectItem>
              <SelectItem value="GRADE_D">Grade D (Cacat Berat)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Inspections Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="h-12">
              <TableHead className="w-14 text-center">ID</TableHead>
              <TableHead className="min-w-[190px]">Tiket & Mobil</TableHead>
              <TableHead className="min-w-[170px]">Identitas VIN & Rangka</TableHead>
              <TableHead className="min-w-[140px] whitespace-nowrap">Kedatangan Towing</TableHead>
              <TableHead className="min-w-[130px] whitespace-nowrap">Odometer Aktual</TableHead>
              <TableHead className="min-w-[160px]">Predikat Kelayakan Fisik</TableHead>
              <TableHead className="w-12 text-center">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <TableRow key={`skeleton-${idx}`} className="h-12">
                  <TableCell colSpan={7} className="py-3">
                    <div className="h-6 w-full bg-stone-100 animate-pulse rounded-lg" />
                  </TableCell>
                </TableRow>
              ))
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10">
                  <div className="flex flex-col items-center gap-2 text-xs text-rose-600">
                    <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
                    <span>Gagal memuat data antrean inspeksi fisik.</span>
                    <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
                      Coba Lagi
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12">
                  <div className="flex flex-col items-center gap-3 text-xs text-muted-foreground">
                    <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
                      <ClipboardCheck className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <span>Tidak ada data yang sesuai filter</span>
                    <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
                      Reset Filter
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => {
                const ticketNumber = item.ticket_number ?? item.ticketNumber;
                const brandName = item.variant?.model?.brand?.name ?? item.brandName ?? '';
                const modelName = item.variant?.model?.name ?? item.modelName ?? '';
                const variantName = item.variant?.name ?? item.variantName ?? '';
                const engineNumber = item.engine_number ?? item.engineNumber;
                const plateNumber = item.plate_number ?? item.plateNumber;
                const actualArrivalDate = item.actual_arrival_date ?? item.actualArrivalDate;
                const scheduledArrivalDate = item.scheduled_arrival_date ?? item.scheduledArrivalDate;
                const actualOdometer = item.actual_odometer ?? item.actualOdometer;
                const expectedOdometer = item.expected_odometer ?? item.expectedOdometer;
                const grade = item.inspection_order?.overall_grade ?? item.latestInspectionGrade;

                return (
                  <TableRow key={item.id} className="hover:bg-muted/30">
                    <TableCell className="text-center font-mono text-xs font-bold text-muted-foreground">
                      #{item.id}
                    </TableCell>
                    <TableCell>
                      <div className="font-mono text-xs font-bold text-foreground">
                        {ticketNumber}
                      </div>
                      <div className="text-xs font-semibold text-foreground/90 mt-0.5">
                        {brandName} {modelName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {variantName} • {item.color}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="font-mono text-xs text-foreground">
                        VIN: {item.vin}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground mt-0.5">
                        Mesin: {engineNumber}
                      </div>
                      {plateNumber && (
                        <Badge variant="outline" className="mt-1 text-[10px] font-mono rounded-lg">
                          {plateNumber}
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      <div className="text-xs font-medium text-foreground flex items-center gap-1.5">
                        <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{actualArrivalDate ? 'Sudah di Bay' : 'Estimasi Masuk'}</span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5 font-mono">
                        {scheduledArrivalDate ? new Date(scheduledArrivalDate).toLocaleDateString('id-ID') : '-'}
                      </div>
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-foreground">
                        {actualOdometer != null
                          ? `${Number(actualOdometer).toLocaleString('id-ID')} KM`
                          : `${Number(expectedOdometer || 0).toLocaleString('id-ID')} KM (Est)`}
                      </div>
                    </TableCell>

                    <TableCell>
                      {getGradeBadge(grade)}
                    </TableCell>

                    <TableCell className="text-center w-12">
                      {(role === 'WORKSHOP_STAFF' || role === 'INVENTORY_STAFF' || role === 'ADMIN' || role === 'MANAGEMENT') && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="Menu aksi">
                              <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuItem
                              onClick={() => navigate(`/dashboard/inventory/inspections/${item.id}`)}
                              className="flex items-center justify-between gap-4"
                            >
                              <span>{grade ? 'Ubah Cek Fisik' : 'Inspeksi'}</span>
                              <ClipboardCheck className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1 text-xs text-muted-foreground">
        <span className="tabular-nums">
          Menampilkan {items.length} dari <span className="font-semibold text-foreground">{meta.total}</span> tiket (Halaman {meta.page}/{Math.max(1, meta.totalPages)})
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <PaginationJump
            currentPage={meta.page}
            totalPages={Math.max(1, meta.totalPages)}
            onJump={setPage}
          />
          <Pagination className="w-auto mx-0">
            <PaginationContent>
              <PaginationItem>
                <PaginationFirst onClick={() => setPage(1)} disabled={meta.page <= 1} />
              </PaginationItem>
              <PaginationItem>
                <PaginationPrevious onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={meta.page <= 1} />
              </PaginationItem>
              {Array.from({ length: Math.max(1, meta.totalPages) }, (_, i) => i + 1)
                .slice(Math.max(0, meta.page - 3), Math.min(Math.max(1, meta.totalPages), meta.page + 2))
                .map((p) => (
                  <PaginationItem key={p}>
                    <PaginationLink isActive={p === meta.page} onClick={() => setPage(p)}>
                      {p}
                    </PaginationLink>
                  </PaginationItem>
                ))}
              <PaginationItem>
                <PaginationNext onClick={() => setPage((p) => p + 1)} disabled={meta.page >= meta.totalPages} />
              </PaginationItem>
              <PaginationItem>
                <PaginationLast onClick={() => setPage(meta.totalPages)} disabled={meta.page >= meta.totalPages} />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </div>
    </div>
  );
};
export default InspectionsPage;
