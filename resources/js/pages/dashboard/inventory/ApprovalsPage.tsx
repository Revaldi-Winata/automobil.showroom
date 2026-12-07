import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
import { VehicleProcurementItem } from '../../../types/vehicle';
import { useAuth } from '../../../context/AuthContext';
import { useDebounce } from '../../../hooks/useDebounce';
import { GateApprovalModal } from './GateApprovalModal';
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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../../../components/ui/tooltip';
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  FileCheck2,
  MoreHorizontal,
  Filter,
  AlertTriangle,
} from 'lucide-react';

export const ApprovalsPage: React.FC = () => {
  const { role } = useAuth();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [decisionFilter, setDecisionFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<VehicleProcurementItem | null>(null);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, decisionFilter]);

  const handleResetFilters = () => {
    setSearch('');
    setDecisionFilter('ALL');
    setPage(1);
  };

  // Fetch Procurements (server-side pagination, filter & KPI summary)
  const { data: procurementsData, isLoading, isError, refetch } = useQuery({
    queryKey: ['approvals-list', page, debouncedSearch, decisionFilter],
    queryFn: () =>
      procurementApi.getProcurements({
        page,
        limit: 15,
        search: debouncedSearch.trim() || undefined,
        approvalStatus: decisionFilter === 'ALL' ? undefined : decisionFilter,
      }),
  });

  const items: any[] = procurementsData?.data?.items || [];
  const meta = procurementsData?.data?.meta || { total: 0, page: 1, limit: 15, totalPages: 1 };
  const summary = procurementsData?.data?.summary || {
    pendingApproval: 0,
    approved: 0,
    rejected: 0,
  };

  const handleOpenApproval = (item: VehicleProcurementItem) => {
    setSelectedItem(item);
    setApprovalModalOpen(true);
  };

  const getApprovalBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Badge variant="warning">Menunggu</Badge>;
      case 'APPROVED':
        return <Badge variant="success">Disetujui</Badge>;
      case 'REJECTED':
        return <Badge variant="destructive">Ditolak</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Persetujuan Masuk
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Meja kerja manajer & direksi: validasi akhir rekonsiliasi dokumen legalitas kantor vs uji fisik lapangan sebelum unit mobil resmi tayang ke inventaris showroom.
          </p>
        </div>
      </div>

      {/* 3 Focused KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Menunggu Keputusan Manajer</span>
            <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-stone-100 animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">{summary.pendingApproval ?? 0}</div>
          )}
          <span className="text-xs text-amber-600 font-medium">Dokumen & fisik lengkap siap disahkan</span>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Disetujui Masuk Stok</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-stone-100 animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">{summary.approved ?? 0}</div>
          )}
          <span className="text-xs text-emerald-600 font-medium">Telah terbit ke katalog showroom</span>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Ditolak / Retur Unit</span>
            <div className="h-8 w-8 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <XCircle className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-stone-100 animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">{summary.rejected ?? 0}</div>
          )}
          <span className="text-xs text-rose-600 font-medium">Batal intake karena cacat/surat bermasalah</span>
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

          <Select value={decisionFilter} onValueChange={setDecisionFilter}>
            <SelectTrigger className="w-[185px]">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                <SelectValue placeholder="Status Persetujuan" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="PENDING">Menunggu Persetujuan</SelectItem>
              <SelectItem value="APPROVED">Disetujui Masuk Stok</SelectItem>
              <SelectItem value="REJECTED">Ditolak / Retur</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Approvals Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="h-12">
              <TableHead className="w-14 text-center">ID</TableHead>
              <TableHead className="min-w-[190px]">Tiket & Mobil</TableHead>
              <TableHead className="min-w-[160px]">Identitas & Plat</TableHead>
              <TableHead className="min-w-[140px]">Audit Legalitas</TableHead>
              <TableHead className="min-w-[130px]">Uji Fisik</TableHead>
              <TableHead className="min-w-[160px] whitespace-nowrap">Analisis Finansial</TableHead>
              <TableHead className="min-w-[150px]">Status Persetujuan</TableHead>
              <TableHead className="w-12 text-center">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <TableRow key={`skeleton-${idx}`} className="h-12">
                  <TableCell colSpan={8} className="py-3">
                    <div className="h-6 w-full bg-stone-100 animate-pulse rounded-lg" />
                  </TableCell>
                </TableRow>
              ))
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10">
                  <div className="flex flex-col items-center gap-2 text-xs text-rose-600">
                    <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
                    <span>Gagal memuat data persetujuan masuk stok.</span>
                    <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
                      Coba Lagi
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12">
                  <div className="flex flex-col items-center gap-3 text-xs text-muted-foreground">
                    <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
                      <FileCheck2 className="h-5 w-5" strokeWidth={1.75} />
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
                const plateNumber = item.plate_number ?? item.plateNumber;
                const bpkbStatus = item.bpkb_status ?? item.bpkbStatus;
                const stnkStatus = item.stnk_status ?? item.stnkStatus;
                const adminStatus = item.admin_status ?? item.adminStatus ?? 'DRAFT';
                const inspectionStatus = item.inspection_status ?? item.inspectionStatus ?? 'PENDING';
                const approvalStatus = item.approval_status ?? item.approvalStatus ?? 'PENDING';
                const hasDiscrepancy = Boolean(item.has_discrepancy ?? item.hasDiscrepancy);
                const grade = item.inspection_order?.overall_grade ?? item.latestInspectionGrade;
                const purchaseCost = Number(item.purchase_cost ?? item.purchaseCost ?? 0);
                const targetSellingPrice = Number(item.target_selling_price ?? item.targetSellingPrice ?? 0);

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
                      {plateNumber ? (
                        <Badge variant="outline" className="mt-1 text-[10px] font-mono rounded-lg">
                          {plateNumber}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">Unit Baru (Tanpa Plat)</span>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="text-xs font-medium text-foreground">
                        {bpkbStatus === 'IN_HAND' ? 'BPKB On-Hand' : bpkbStatus}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        Pajak: {stnkStatus === 'ACTIVE' ? 'STNK Hidup' : 'STNK Mati'}
                      </div>
                    </TableCell>

                    <TableCell>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="inline-flex items-center cursor-help">
                              {grade ? (
                                <Badge className="whitespace-nowrap bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-mono select-text">
                                  {grade}
                                </Badge>
                              ) : (
                                <span className="text-xs font-mono text-amber-700 font-semibold whitespace-nowrap">
                                  Belum Diinspeksi
                                </span>
                              )}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="space-y-1 text-xs">
                              <div>Admin: <strong>{adminStatus}</strong></div>
                              <div>Inspeksi: <strong>{inspectionStatus}</strong></div>
                              {hasDiscrepancy && <div className="text-amber-500 font-medium">Selisih Kedatangan</div>}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      <div className="font-mono text-xs font-bold text-foreground">
                        HPP: Rp {purchaseCost.toLocaleString('id-ID')}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">
                        Target: Rp {targetSellingPrice.toLocaleString('id-ID')}
                      </div>
                    </TableCell>

                    <TableCell>
                      {getApprovalBadge(approvalStatus)}
                    </TableCell>

                    <TableCell className="text-center w-12">
                      {(role === 'MANAGEMENT' || role === 'ADMIN') && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="Menu aksi">
                              <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuItem
                              onClick={() => handleOpenApproval(item)}
                              disabled={approvalStatus !== 'PENDING'}
                              className="flex items-center justify-between gap-4"
                            >
                              <span>{approvalStatus === 'PENDING' ? 'Review & Putuskan' : 'Sudah Diputuskan'}</span>
                              <FileCheck2 className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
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

      {/* Gate Approval Modal Dialog */}
      <GateApprovalModal
        open={approvalModalOpen}
        onOpenChange={setApprovalModalOpen}
        procurement={selectedItem}
      />
    </div>
  );
};
export default ApprovalsPage;
