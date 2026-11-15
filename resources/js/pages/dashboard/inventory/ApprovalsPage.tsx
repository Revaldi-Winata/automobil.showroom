import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
import { VehicleProcurementItem } from '../../../types/vehicle';
import { useAuth } from '../../../context/AuthContext';
import { GateApprovalModal } from './GateApprovalModal';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../../components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  FileCheck2,
  MoreHorizontal,
  Filter,
} from 'lucide-react';

export const ApprovalsPage: React.FC = () => {
  const { role } = useAuth();

  const [search, setSearch] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('ALL');
  const [selectedItem, setSelectedItem] = useState<VehicleProcurementItem | null>(null);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);

  // Fetch Procurements
  const { data: procurementsData, isLoading } = useQuery({
    queryKey: ['approvals-list', search, decisionFilter],
    queryFn: () => procurementApi.getProcurements({ limit: 100 }),
  });

  const allItems: VehicleProcurementItem[] = procurementsData?.data || [];

  // Filter items for approval view
  const items = allItems.filter((item) => {
    const s = search.toLowerCase();
    const matchSearch =
      !search ||
      item.ticketNumber.toLowerCase().includes(s) ||
      item.vin.toLowerCase().includes(s) ||
      item.brandName.toLowerCase().includes(s) ||
      item.modelName.toLowerCase().includes(s) ||
      (item.vendorName && item.vendorName.toLowerCase().includes(s));

    const approvalStatus = item.approvalStatus ?? (item.stage === 'APPROVED' ? 'APPROVED' : item.stage === 'REJECTED' ? 'REJECTED' : 'PENDING');
    const matchDecision =
      decisionFilter === 'ALL' ||
      (decisionFilter === 'PENDING' && approvalStatus === 'PENDING') ||
      (decisionFilter === 'APPROVED' && approvalStatus === 'APPROVED') ||
      (decisionFilter === 'REJECTED' && approvalStatus === 'REJECTED');

    return matchSearch && matchDecision;
  });

  // Telemetry Counts
  const pendingCount = allItems.filter((i) => (i.approvalStatus ?? (i.stage === 'APPROVED' || i.stage === 'REJECTED' ? i.stage : 'PENDING')) === 'PENDING').length;
  const approvedCount = allItems.filter((i) => (i.approvalStatus ?? i.stage) === 'APPROVED').length;
  const rejectedCount = allItems.filter((i) => (i.approvalStatus ?? i.stage) === 'REJECTED').length;

  const handleOpenApproval = (item: VehicleProcurementItem) => {
    setSelectedItem(item);
    setApprovalModalOpen(true);
  };

  const getStageBadge = (item: VehicleProcurementItem) => {
    const status = item.approvalStatus ?? (item.stage === 'APPROVED' ? 'APPROVED' : item.stage === 'REJECTED' ? 'REJECTED' : 'PENDING');
    switch (status) {
      case 'PENDING':
        return <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-mono font-medium select-text">PENDING</Badge>;
      case 'APPROVED':
        return <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-mono font-medium select-text">APPROVED</Badge>;
      case 'REJECTED':
        return <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-[10px] font-mono font-medium select-text">REJECTED</Badge>;
      default:
        return <Badge variant="outline" className="text-[10px] font-mono select-text">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Persetujuan Masuk
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Meja kerja manajer & direksi: validasi akhir rekonsiliasi dokumen legalitas kantor vs uji fisik lapangan sebelum unit mobil resmi tayang ke inventaris showroom.
          </p>
        </div>
      </div>

      {/* 3 Focused KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Menunggu Keputusan Manajer</span>
            <div className="h-8 w-8 rounded-[8px] bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{pendingCount}</div>
          <span className="text-[11px] text-amber-600 font-medium">Dokumen & fisik lengkap siap disahkan</span>
        </div>

        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Disetujui Masuk Stok</span>
            <div className="h-8 w-8 rounded-[8px] bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{approvedCount}</div>
          <span className="text-[11px] text-emerald-600 font-medium">Telah terbit ke katalog showroom</span>
        </div>

        <div className="p-4 rounded-[16px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Ditolak / Retur Unit</span>
            <div className="h-8 w-8 rounded-[8px] bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <XCircle className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{rejectedCount}</div>
          <span className="text-[11px] text-rose-600 font-medium">Batal intake karena cacat/surat bermasalah</span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-3.5 rounded-[14px] border border-border/70">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[200px] max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Cari nomor tiket, VIN, atau merk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs rounded-[8px] bg-background border-border/70"
            />
          </div>

          <Select value={decisionFilter} onValueChange={setDecisionFilter}>
            <SelectTrigger className="w-[185px] h-9 text-xs rounded-[8px] bg-background border-border/70">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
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
      <div className="bg-card rounded-[16px] border border-border/70 overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-14 text-xs font-semibold text-center">ID</TableHead>
              <TableHead className="min-w-[190px] text-xs font-semibold">Tiket & Mobil</TableHead>
              <TableHead className="min-w-[160px] text-xs font-semibold">Identitas & Plat</TableHead>
              <TableHead className="min-w-[140px] text-xs font-semibold">Audit Legalitas</TableHead>
              <TableHead className="min-w-[130px] text-xs font-semibold">Uji Fisik</TableHead>
              <TableHead className="min-w-[160px] text-xs font-semibold whitespace-nowrap">Analisis Finansial</TableHead>
              <TableHead className="min-w-[150px] text-xs font-semibold">Status Gate</TableHead>
              <TableHead className="w-12 text-xs font-semibold text-center">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-xs text-muted-foreground">
                  Memuat data persetujuan masuk stok...
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-xs text-muted-foreground">
                  Tidak ada data unit dalam antrean persetujuan dengan filter ini.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30">
                  <TableCell className="text-center font-mono text-xs font-bold text-muted-foreground">
                    #{item.id}
                  </TableCell>
                  <TableCell>
                    <div className="font-mono text-xs font-bold text-foreground">
                      {item.ticketNumber}
                    </div>
                    <div className="text-xs font-semibold text-foreground/90 mt-0.5">
                      {item.brandName} {item.modelName}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {item.variantName} • {item.color}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="font-mono text-xs text-foreground">
                      VIN: {item.vin}
                    </div>
                    {item.plateNumber ? (
                      <Badge variant="outline" className="mt-1 text-[10px] font-mono rounded-[4px]">
                        {item.plateNumber}
                      </Badge>
                    ) : (
                      <span className="text-[11px] text-muted-foreground italic">Unit Baru (Tanpa Plat)</span>
                    )}
                  </TableCell>

                  <TableCell>
                    <div className="text-xs font-medium text-foreground">
                      {item.bpkbStatus === 'IN_HAND' ? 'BPKB On-Hand' : item.bpkbStatus}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      Pajak: {item.stnkStatus === 'ACTIVE' ? 'STNK Hidup' : 'STNK Mati'}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1">
                        <Badge
                          className={
                            item.adminStatus === 'COMPLETE'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-mono select-text'
                              : 'bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-mono select-text'
                          }
                        >
                          Admin: {item.adminStatus ?? 'DRAFT'}
                        </Badge>
                        <Badge
                          className={
                            item.inspectionStatus === 'COMPLETED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-mono select-text'
                              : 'bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-mono select-text'
                          }
                        >
                          Inspeksi: {item.inspectionStatus ?? 'PENDING'}
                        </Badge>
                      </div>
                      {item.hasDiscrepancy && (
                        <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] w-fit select-text">
                          Selisih Kedatangan
                        </Badge>
                      )}
                      {item.latestInspectionGrade && (
                        <span className="text-[11px] font-mono text-muted-foreground">
                          Grade: <strong className="text-foreground">{item.latestInspectionGrade}</strong>
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="whitespace-nowrap">
                    <div className="font-mono text-xs font-bold text-foreground">
                      HPP: Rp {Number(item.purchaseCost || 0).toLocaleString('id-ID')}
                    </div>
                    <div className="font-mono text-[11px] text-muted-foreground">
                      Target: Rp {Number(item.targetSellingPrice || 0).toLocaleString('id-ID')}
                    </div>
                  </TableCell>

                  <TableCell>
                    {getStageBadge(item)}
                  </TableCell>

                  <TableCell className="text-center w-12">
                    {(role === 'MANAGEMENT' || role === 'ADMIN') && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-[8px] hover:bg-muted"
                            title="Menu Aksi"
                          >
                            <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52 rounded-[12px]">
                          <DropdownMenuItem
                            onClick={() => handleOpenApproval(item)}
                            disabled={item.stage === 'APPROVED'}
                            className="text-xs cursor-pointer gap-2 py-2"
                          >
                            <FileCheck2 className="h-4 w-4 text-primary" />
                            <span>{item.stage === 'APPROVED' ? 'Sudah Disahkan' : 'Tinjau & Putuskan'}</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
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
