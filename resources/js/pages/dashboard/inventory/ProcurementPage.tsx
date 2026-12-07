import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
import { VehicleProcurementItem } from '../../../types/vehicle';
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
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog';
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
import { AdminAuditModal } from './AdminAuditModal';
import { GateApprovalModal } from './GateApprovalModal';
import {
  Plus,
  Truck,
  CheckCircle2,
  Clock,
  ChevronDown,
  Car,
  RefreshCw,
  Handshake,
  Factory,
  Search,
  FileCheck,
  Wrench,
  ShieldCheck,
  Eye,
  MoreHorizontal,
  Filter,
  AlertTriangle,
} from 'lucide-react';

export const ProcurementPage: React.FC = () => {
  const { role } = useAuth();
  const navigate = useNavigate();

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [adminStatusFilter, setAdminStatusFilter] = useState<string>('ALL');
  const [approvalStatusFilter, setApprovalStatusFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, adminStatusFilter, approvalStatusFilter]);

  const handleResetFilters = () => {
    setSearch('');
    setAdminStatusFilter('ALL');
    setApprovalStatusFilter('ALL');
    setPage(1);
  };

  // Modal states
  const [selectedItem, setSelectedItem] = useState<VehicleProcurementItem | null>(null);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [auditStage, setAuditStage] = useState<'STAGE_1_PRE_ARRIVAL' | 'STAGE_2_POST_ARRIVE'>('STAGE_1_PRE_ARRIVAL');
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);

  // Detail Drawer State
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedDetailId, setSelectedDetailId] = useState<number | null>(null);

  // Fetch Procurements (server-side pagination, filter & KPI summary)
  const { data: procurementsData, isLoading, isError, refetch } = useQuery({
    queryKey: ['procurements-list', page, debouncedSearch, adminStatusFilter, approvalStatusFilter],
    queryFn: () =>
      procurementApi.getProcurements({
        page,
        limit: 15,
        search: debouncedSearch.trim() || undefined,
        adminStatus: adminStatusFilter === 'ALL' ? undefined : adminStatusFilter,
        approvalStatus: approvalStatusFilter === 'ALL' ? undefined : approvalStatusFilter,
      }),
  });

  const { data: detailResponse } = useQuery({
    queryKey: ['procurement-detail', selectedDetailId],
    queryFn: () => procurementApi.getProcurementById(selectedDetailId!),
    enabled: Boolean(selectedDetailId && detailModalOpen),
  });

  const items: any[] = procurementsData?.data?.items || [];
  const meta = procurementsData?.data?.meta || { total: 0, page: 1, limit: 15, totalPages: 1 };
  const summary = procurementsData?.data?.summary || {
    pendingApproval: 0,
    draftAdmin: 0,
    completeAdmin: 0,
  };
  const detailData = detailResponse?.data ?? detailResponse;

  const renderMenuStatusBadges = (item: any) => {
    const adminSt = item.admin_status ?? item.adminStatus ?? 'DRAFT';
    const inspSt = item.inspection_status ?? item.inspectionStatus ?? 'PENDING';
    const apprSt = item.approval_status ?? item.approvalStatus ?? 'PENDING';
    const hasDiscrepancy = Boolean(item.has_discrepancy ?? item.hasDiscrepancy);

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge
              variant={apprSt === 'APPROVED' ? 'success' : apprSt === 'REJECTED' ? 'destructive' : 'warning'}
              className="whitespace-nowrap cursor-help"
            >
              {apprSt === 'APPROVED' ? 'Disetujui' : apprSt === 'REJECTED' ? 'Ditolak' : 'Menunggu'}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <div className="space-y-1 text-xs">
              <div>Admin: <strong>{adminSt}</strong></div>
              <div>Inspeksi: <strong>{inspSt}</strong></div>
              {hasDiscrepancy && <div className="text-amber-500 font-medium">Selisih Kedatangan</div>}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Pengadaan Unit
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Pendaftaran pengadaan unit baru, bekas, trade-in, dan titip jual beserta kelengkapan administrasi kendaraan.
          </p>
        </div>

        {(role === 'ADMIN' || role === 'MANAGEMENT' || role === 'INVENTORY_STAFF') && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Plus className="h-4 w-4" strokeWidth={1.75} />
                <span>Pengadaan Baru</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-80" strokeWidth={1.75} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuItem
                onClick={() => navigate('/dashboard/inventory/procurement/new?type=BRAND_NEW_FACTORY')}
                className="flex items-center justify-between gap-4"
              >
                <span>Unit Baru (Pabrik / ATPM)</span>
                <Factory className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate('/dashboard/inventory/procurement/new?type=USED_DIRECT_BUY')}
                className="flex items-center justify-between gap-4"
              >
                <span>Unit Bekas (Beli Putus)</span>
                <Car className="h-3.5 w-3.5 text-emerald-700" strokeWidth={1.75} />
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate('/dashboard/inventory/procurement/new?type=USED_TRADE_IN')}
                className="flex items-center justify-between gap-4"
              >
                <span>Trade-In (Tukar Tambah)</span>
                <RefreshCw className="h-3.5 w-3.5 text-amber-700" strokeWidth={1.75} />
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate('/dashboard/inventory/procurement/new?type=CONSIGNMENT')}
                className="flex items-center justify-between gap-4"
              >
                <span>Titip Jual (Konsinyasi)</span>
                <Handshake className="h-3.5 w-3.5 text-flush-orange-600" strokeWidth={1.75} />
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* 3 Focused KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Aktif di Proses Pengadaan</span>
            <div className="h-8 w-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center">
              <Truck className="h-4 w-4" />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-muted animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-bold font-mono text-foreground mt-2">{summary.pendingApproval ?? 0}</div>
          )}
          <span className="text-xs text-muted-foreground">Unit belum masuk stok showroom</span>
        </div>

        <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Administrasi Draft</span>
            <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-muted animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-bold font-mono text-foreground mt-2">{summary.draftAdmin ?? 0}</div>
          )}
          <span className="text-xs text-amber-700 font-medium">Perlu dilengkapi berkasnya</span>
        </div>

        <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Administrasi Lengkap</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-muted animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-bold font-mono text-foreground mt-2">{summary.completeAdmin ?? 0}</div>
          )}
          <span className="text-xs text-emerald-700 font-medium">Data & berkas kendaraan terverifikasi</span>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-stone-50 p-3 rounded-lg border border-stone-200">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[220px] max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
            <Input
              placeholder="Cari tiket, VIN, penjual, model..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={adminStatusFilter} onValueChange={setAdminStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                <SelectValue placeholder="Status Admin" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status Admin</SelectItem>
              <SelectItem value="DRAFT">Admin: Draft</SelectItem>
              <SelectItem value="COMPLETE">Admin: Lengkap</SelectItem>
            </SelectContent>
          </Select>

          <Select value={approvalStatusFilter} onValueChange={setApprovalStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                <SelectValue placeholder="Status Approval" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Approval</SelectItem>
              <SelectItem value="PENDING">Approval: Menunggu</SelectItem>
              <SelectItem value="APPROVED">Approval: Disetujui</SelectItem>
              <SelectItem value="REJECTED">Approval: Ditolak</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tickets Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="h-12">
              <TableHead className="w-14 text-center">ID</TableHead>
              <TableHead className="min-w-[190px]">Tiket & Mobil</TableHead>
              <TableHead className="min-w-[140px]">Kondisi & Sumber</TableHead>
              <TableHead className="min-w-[150px]">Penjual / Vendor</TableHead>
              <TableHead className="min-w-[160px] whitespace-nowrap">Modal Beli (HPP)</TableHead>
              <TableHead className="min-w-[200px]">Status Pengadaan</TableHead>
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
                    <span>Gagal memuat data antrean pengadaan unit.</span>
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
                      <Truck className="h-5 w-5" strokeWidth={1.75} />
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
                const manufactureYear = item.manufacture_year ?? item.manufactureYear;
                const conditionType = item.condition_type ?? item.conditionType;
                const procurementType = item.procurement_type ?? item.procurementType ?? '';
                const vendorName = item.vendor_name ?? item.vendorName;
                const vendorPhone = item.vendor_contact_phone ?? item.vendorContactPhone;
                const purchaseCost = Number(item.purchase_cost ?? item.purchaseCost ?? 0);
                const targetSellingPrice = Number(item.target_selling_price ?? item.targetSellingPrice ?? 0);
                const approvalStatus = item.approval_status ?? item.approvalStatus ?? 'PENDING';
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
                      <div className="text-xs text-muted-foreground font-mono">
                        VIN: {item.vin} • {manufactureYear}
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge variant="outline" className="text-[10px] font-mono rounded-lg">
                        {conditionType === 'BRAND_NEW' ? 'Mobil Baru' : 'Bekas Certified'}
                      </Badge>
                      <div className="text-xs text-muted-foreground mt-1">
                        {procurementType.replace(/_/g, ' ')}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="text-xs font-medium text-foreground">
                        {vendorName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {vendorPhone || 'Tanpa Kontak'}
                      </div>
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      <div className="font-mono text-xs font-bold text-foreground">
                        Rp {purchaseCost.toLocaleString('id-ID')}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">
                        Target: Rp {targetSellingPrice.toLocaleString('id-ID')}
                      </div>
                    </TableCell>

                    <TableCell>
                      {renderMenuStatusBadges(item)}
                      {grade && (
                        <div className="mt-1 text-xs font-mono text-emerald-700 font-semibold">
                          Predikat: {grade}
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="text-center w-12">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label="Menu aksi">
                            <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedDetailId(item.id);
                              setDetailModalOpen(true);
                            }}
                            className="flex items-center justify-between gap-4"
                          >
                            <span>Lihat Detail Berkas</span>
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>

                          {(role === 'ADMIN' || role === 'MANAGEMENT' || role === 'INVENTORY_STAFF') &&
                            approvalStatus !== 'APPROVED' && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedItem(item);
                                  setAuditStage('STAGE_2_POST_ARRIVE');
                                  setAuditModalOpen(true);
                                }}
                                className="flex items-center justify-between gap-4 text-blue-700"
                              >
                                <span>Audit Admin</span>
                                <FileCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </DropdownMenuItem>
                            )}

                          {(role === 'ADMIN' || role === 'MANAGEMENT' || role === 'WORKSHOP_STAFF' || role === 'INVENTORY_STAFF') &&
                            approvalStatus === 'PENDING' && (
                              <DropdownMenuItem
                                onClick={() => {
                                  navigate(`/dashboard/inventory/inspections/${item.id}`);
                                }}
                                className="flex items-center justify-between gap-4 text-amber-700"
                              >
                                <span>Inspeksi Fisik Unit</span>
                                <Wrench className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </DropdownMenuItem>
                            )}

                          {(role === 'ADMIN' || role === 'MANAGEMENT') &&
                            approvalStatus === 'PENDING' && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedItem(item);
                                  setApprovalModalOpen(true);
                                }}
                                className="flex items-center justify-between gap-4 text-emerald-700 font-semibold"
                              >
                                <span>Review & Putuskan</span>
                                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                      </DropdownMenu>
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

      {/* Child Dialog Modals */}
      <AdminAuditModal
        open={auditModalOpen}
        onOpenChange={setAuditModalOpen}
        procurement={selectedItem}
        stage={auditStage}
      />

      <GateApprovalModal
        open={approvalModalOpen}
        onOpenChange={setApprovalModalOpen}
        procurement={selectedItem}
      />

      {/* Detail Dialog Drawer */}
      <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-card border-border rounded-xl p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <Eye className="h-5 w-5 text-muted-foreground" />
              Detail Berkas Pengadaan #{detailData?.ticket_number ?? detailData?.ticketNumber}
            </DialogTitle>
          </DialogHeader>

          {detailData && (
            <div className="space-y-4 pt-2 text-xs">
              <div className="p-3 bg-muted/50 rounded-lg border border-border space-y-1">
                <div className="font-semibold text-foreground">
                  {detailData.variant?.model?.brand?.name} {detailData.variant?.model?.name} - {detailData.variant?.name}
                </div>
                <div className="text-muted-foreground font-mono">
                  VIN: {detailData.vin} | Mesin: {detailData.engine_number ?? detailData.engineNumber} | Warna: {detailData.color} ({detailData.manufacture_year ?? detailData.manufactureYear})
                </div>
                <div className="text-muted-foreground">
                  Vendor: {detailData.vendor_name ?? detailData.vendorName} ({detailData.vendor_contact_phone ?? detailData.vendorContactPhone ?? 'Tanpa telp'})
                </div>
              </div>

              {/* Two-Man Rule Audit History */}
              <div className="space-y-2">
                <div className="font-semibold text-foreground">
                  Riwayat Verifikasi Dokumen Kantor (Tahap 1 & 2):
                </div>
                {(detailData.admin_checks ?? detailData.adminChecks)?.length > 0 ? (
                  (detailData.admin_checks ?? detailData.adminChecks).map((ac: any) => (
                    <div key={ac.id} className="p-2.5 rounded-md bg-muted/50 border border-border space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-foreground">{ac.check_stage ?? ac.checkStage}</span>
                        <Badge variant="outline" className="text-[10px] font-mono text-emerald-600 border-emerald-300">
                          {ac.result}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground">{ac.notes}</p>
                      <div className="text-[10px] text-muted-foreground font-mono">
                        Diverifikasi oleh: {ac.verified_by?.full_name ?? ac.verifiedBy?.fullName} • {new Date(ac.checked_at ?? ac.checkedAt).toLocaleString('id-ID')}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground italic">Belum ada catatan audit administrasi dokumen.</p>
                )}
              </div>

              {/* Physical Inspection Summary */}
              <div className="space-y-2">
                <div className="font-semibold text-foreground">
                  Hasil Uji Fisik 150-Titik Lapangan:
                </div>
                {(detailData.inspection_order ?? detailData.inspectionOrder) ? (() => {
                  const order = detailData.inspection_order ?? detailData.inspectionOrder;
                  return (
                    <div className="p-3 rounded-lg bg-muted/50 border border-border space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-emerald-600 font-mono">
                          Predikat: {order.overall_grade ?? order.overallGrade ?? 'GRADE_A'}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          Inspektor: {order.inspector?.full_name ?? order.inspector?.fullName}
                        </span>
                      </div>
                      <p className="text-muted-foreground">
                        {order.general_notes ?? order.generalNotes ?? 'Seluruh sektor teknis lulus uji kelayakan standar showroom.'}
                      </p>
                      <div className="flex gap-2 text-[10px] font-mono">
                        <Badge variant="outline" className="text-emerald-600 border-emerald-300">
                          {(order.is_accident_free ?? order.isAccidentFree) ? 'Bebas Tabrakan' : 'Ada Bekas Benturan'}
                        </Badge>
                        <Badge variant="outline" className="text-emerald-600 border-emerald-300">
                          {(order.is_flood_free ?? order.isFloodFree) ? 'Bebas Banjir' : 'Indikasi Banjir'}
                        </Badge>
                      </div>
                    </div>
                  );
                })() : (
                  <p className="text-muted-foreground italic">Unit belum diuji fisik oleh teknisi lapangan.</p>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDetailModalOpen(false)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
export default ProcurementPage;
