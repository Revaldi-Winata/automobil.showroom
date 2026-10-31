import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
import { VehicleProcurementItem, VehicleVariant, ProcurementStage } from '../../../types/vehicle';
import { UserRole } from '../../../types/auth';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import { AdminAuditModal } from './AdminAuditModal';
import { InspectionModal } from './InspectionModal';
import { GateApprovalModal } from './GateApprovalModal';
import {
  Search,
  FileCheck,
  Wrench,
  ShieldCheck,
  Eye,
  MoreHorizontal,
} from 'lucide-react';

interface ProcurementsTabProps {
  role: UserRole | null;
  onOpenNewModal?: () => void;
  variants: VehicleVariant[];
}

export const ProcurementsTab: React.FC<ProcurementsTabProps> = ({
  role,
  onOpenNewModal: _onOpenNewModal,
}) => {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('ALL');

  // Modal states
  const [selectedItem, setSelectedItem] = useState<VehicleProcurementItem | null>(null);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [auditStage, setAuditStage] = useState<'STAGE_1_PRE_ARRIVAL' | 'STAGE_2_POST_ARRIVE'>('STAGE_1_PRE_ARRIVAL');
  const [inspectionModalOpen, setInspectionModalOpen] = useState(false);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);

  // Detail Drawer State
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedDetailId, setSelectedDetailId] = useState<number | null>(null);

  const { data: procurementsData, isLoading } = useQuery({
    queryKey: ['procurements-list', search, stageFilter],
    queryFn: () =>
      procurementApi.getProcurements({
        search: search || undefined,
        stage: stageFilter === 'ALL' ? undefined : stageFilter,
        limit: 50,
      }),
  });

  const { data: detailData } = useQuery({
    queryKey: ['procurement-detail', selectedDetailId],
    queryFn: () => procurementApi.getProcurementById(selectedDetailId!),
    enabled: Boolean(selectedDetailId && detailModalOpen),
  });

  const items: VehicleProcurementItem[] = procurementsData?.data || [];

  const getStageBadge = (stage: ProcurementStage) => {
    switch (stage) {
      case 'PRE_ADMIN_DRAFT':
        return <Badge variant="outline" className="text-zinc-600 bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700 font-mono text-[10px] rounded-[4px]">PRE_ADMIN_DRAFT</Badge>;
      case 'PRE_ADMIN_VERIFIED':
        return <Badge variant="outline" className="text-sky-600 bg-sky-50 dark:bg-sky-950/30 border-sky-300 dark:border-sky-800 font-mono text-[10px] rounded-[4px]">PRE_ADMIN_VERIFIED</Badge>;
      case 'SCHEDULED_TOWING':
        return <Badge variant="outline" className="text-indigo-600 bg-indigo-50 dark:bg-indigo-950/30 border-indigo-300 font-mono text-[10px] rounded-[4px]">SCHEDULED_TOWING</Badge>;
      case 'ARRIVED_IN_BAY':
        return <Badge variant="outline" className="text-amber-600 bg-amber-50 dark:bg-amber-950/30 border-amber-300 font-mono text-[10px] rounded-[4px]">ARRIVED_IN_BAY</Badge>;
      case 'IN_INSPECTION':
        return <Badge variant="outline" className="text-orange-600 bg-orange-50 dark:bg-orange-950/30 border-orange-300 font-mono text-[10px] rounded-[4px]">IN_INSPECTION</Badge>;
      case 'INSPECTION_COMPLETE':
        return <Badge variant="outline" className="text-blue-600 bg-blue-50 dark:bg-blue-950/30 border-blue-300 font-mono text-[10px] rounded-[4px]">INSPECTION_COMPLETE</Badge>;
      case 'POST_ADMIN_REVIEW':
        return <Badge variant="outline" className="text-purple-600 bg-purple-50 dark:bg-purple-950/30 border-purple-300 font-mono text-[10px] rounded-[4px]">POST_ADMIN_REVIEW</Badge>;
      case 'PENDING_APPROVAL':
        return <Badge variant="outline" className="text-amber-700 bg-amber-100 dark:bg-amber-950/50 border-amber-400 font-mono text-[10px] rounded-[4px]">PENDING_APPROVAL</Badge>;
      case 'APPROVED':
        return <Badge variant="outline" className="text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 font-mono text-[10px] rounded-[4px]">APPROVED</Badge>;
      case 'REJECTED':
        return <Badge variant="outline" className="text-rose-600 bg-rose-50 dark:bg-rose-950/30 border-rose-300 font-mono text-[10px] rounded-[4px]">REJECTED</Badge>;
      default:
        return <Badge variant="outline" className="text-[10px] font-mono rounded-[4px]">{stage}</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3.5 rounded-[14px] border border-border/70">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[220px] max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Cari tiket, VIN, penjual, model..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs rounded-[8px] bg-background border-border/70"
            />
          </div>

          <Select value={stageFilter} onValueChange={setStageFilter}>
            <SelectTrigger className="w-[190px] h-9 text-xs rounded-[8px] bg-background border-border/70">
              <SelectValue placeholder="Filter Tahapan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Tahapan</SelectItem>
              <SelectItem value="PRE_ADMIN_DRAFT">PRE_ADMIN_DRAFT</SelectItem>
              <SelectItem value="PRE_ADMIN_VERIFIED">PRE_ADMIN_VERIFIED</SelectItem>
              <SelectItem value="ARRIVED_IN_BAY">ARRIVED_IN_BAY</SelectItem>
              <SelectItem value="INSPECTION_COMPLETE">INSPECTION_COMPLETE</SelectItem>
              <SelectItem value="PENDING_APPROVAL">PENDING_APPROVAL</SelectItem>
              <SelectItem value="APPROVED">APPROVED</SelectItem>
              <SelectItem value="REJECTED">REJECTED</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tickets Table */}
      <div className="bg-card rounded-[16px] border border-border/70 overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-14 text-xs font-semibold text-center">ID</TableHead>
              <TableHead className="min-w-[190px] text-xs font-semibold">Tiket & Mobil</TableHead>
              <TableHead className="min-w-[140px] text-xs font-semibold">Kondisi & Sumber</TableHead>
              <TableHead className="min-w-[150px] text-xs font-semibold">Penjual / Vendor</TableHead>
              <TableHead className="min-w-[160px] text-xs font-semibold whitespace-nowrap">Modal Beli (HPP)</TableHead>
              <TableHead className="min-w-[170px] text-xs font-semibold">Tahapan Alur Staging</TableHead>
              <TableHead className="w-12 text-xs font-semibold text-center">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-xs text-muted-foreground">
                  Memuat antrean pengadaan unit...
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                  Belum ada unit dalam antrean pengadaan staging.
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
                    <div className="text-[11px] text-muted-foreground font-mono">
                      VIN: {item.vin} • {item.manufactureYear}
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge variant="outline" className="text-[10px] font-mono rounded-[4px]">
                      {item.conditionType === 'BRAND_NEW' ? 'Mobil Baru' : 'Bekas Certified'}
                    </Badge>
                    <div className="text-[11px] text-muted-foreground mt-1">
                      {item.procurementType.replace(/_/g, ' ')}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="text-xs font-medium text-foreground">
                      {item.vendorName}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {item.vendorContactPhone || 'Tanpa Kontak'}
                    </div>
                  </TableCell>

                  <TableCell className="whitespace-nowrap">
                    <div className="font-mono text-xs font-bold text-foreground">
                      Rp {Number(item.purchaseCost || 0).toLocaleString('id-ID')}
                    </div>
                    <div className="text-[11px] text-muted-foreground font-mono">
                      Target: Rp {Number(item.targetSellingPrice || 0).toLocaleString('id-ID')}
                    </div>
                  </TableCell>

                  <TableCell>
                    {getStageBadge(item.stage)}
                    {item.latestInspectionGrade && (
                      <div className="mt-1 text-[11px] font-mono text-emerald-600 font-semibold">
                        Predikat: {item.latestInspectionGrade}
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="text-center w-12">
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
                          onClick={() => {
                            setSelectedDetailId(item.id);
                            setDetailModalOpen(true);
                          }}
                          className="text-xs cursor-pointer gap-2 py-2"
                        >
                          <Eye className="h-4 w-4 text-muted-foreground" />
                          <span>Lihat Detail Berkas</span>
                        </DropdownMenuItem>

                        {(role === 'ADMIN' || role === 'INVENTORY_STAFF') &&
                          item.stage === 'PRE_ADMIN_DRAFT' && (
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedItem(item);
                                setAuditStage('STAGE_1_PRE_ARRIVAL');
                                setAuditModalOpen(true);
                              }}
                              className="text-xs cursor-pointer gap-2 py-2 text-sky-600 dark:text-sky-400"
                            >
                              <FileCheck className="h-4 w-4" />
                              <span>Audit Dokumen (Tahap 1)</span>
                            </DropdownMenuItem>
                          )}

                        {(role === 'ADMIN' || role === 'WORKSHOP_STAFF' || role === 'INVENTORY_STAFF') &&
                          item.stage !== 'APPROVED' &&
                          item.stage !== 'REJECTED' && (
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedItem(item);
                                setInspectionModalOpen(true);
                              }}
                              className="text-xs cursor-pointer gap-2 py-2 text-amber-600 dark:text-amber-400"
                            >
                              <Wrench className="h-4 w-4" />
                              <span>Uji Fisik 150-Titik</span>
                            </DropdownMenuItem>
                          )}

                        {(role === 'ADMIN' || role === 'INVENTORY_STAFF') &&
                          item.stage === 'INSPECTION_COMPLETE' && (
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedItem(item);
                                setAuditStage('STAGE_2_POST_ARRIVE');
                                setAuditModalOpen(true);
                              }}
                              className="text-xs cursor-pointer gap-2 py-2 text-purple-600 dark:text-purple-400"
                            >
                              <FileCheck className="h-4 w-4" />
                              <span>Audit Dokumen (Tahap 2)</span>
                            </DropdownMenuItem>
                          )}

                        {(role === 'ADMIN' || role === 'MANAGEMENT') &&
                          item.stage === 'PENDING_APPROVAL' && (
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedItem(item);
                                setApprovalModalOpen(true);
                              }}
                              className="text-xs cursor-pointer gap-2 py-2 text-emerald-600 dark:text-emerald-400 font-semibold"
                            >
                              <ShieldCheck className="h-4 w-4" />
                              <span>Sahkan Masuk Stok</span>
                            </DropdownMenuItem>
                          )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Child Dialog Modals */}
      <AdminAuditModal
        open={auditModalOpen}
        onOpenChange={setAuditModalOpen}
        procurement={selectedItem}
        stage={auditStage}
      />

      <InspectionModal
        open={inspectionModalOpen}
        onOpenChange={setInspectionModalOpen}
        procurement={selectedItem}
      />

      <GateApprovalModal
        open={approvalModalOpen}
        onOpenChange={setApprovalModalOpen}
        procurement={selectedItem}
      />

      {/* Detail Dialog Drawer */}
      <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-[#FAFAFA] dark:bg-[#141517] border-zinc-200 dark:border-zinc-800 rounded-[20px] p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Eye className="h-5 w-5 text-zinc-600" />
              Detail Berkas Pengadaan #{detailData?.ticketNumber}
            </DialogTitle>
          </DialogHeader>

          {detailData && (
            <div className="space-y-4 pt-2 text-xs">
              <div className="p-3 bg-white dark:bg-[#18181B] rounded-[12px] border border-zinc-200 dark:border-zinc-800 space-y-1">
                <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {detailData.variant?.model?.brand?.name} {detailData.variant?.model?.name} - {detailData.variant?.name}
                </div>
                <div className="text-zinc-500 font-mono">
                  VIN: {detailData.vin} | Mesin: {detailData.engineNumber} | Warna: {detailData.color} ({detailData.manufactureYear})
                </div>
                <div className="text-zinc-500">
                  Vendor: {detailData.vendorName} ({detailData.vendorContactPhone || 'Tanpa telp'})
                </div>
              </div>

              {/* Two-Man Rule Audit History */}
              <div className="space-y-2">
                <div className="font-semibold text-zinc-800 dark:text-zinc-200">
                  Riwayat Verifikasi Dokumen Kantor (Tahap 1 & 2):
                </div>
                {detailData.adminChecks && detailData.adminChecks.length > 0 ? (
                  detailData.adminChecks.map((ac: any) => (
                    <div key={ac.id} className="p-2.5 rounded-[10px] bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200">{ac.checkStage}</span>
                        <Badge variant="outline" className="text-[10px] font-mono text-emerald-600 border-emerald-300">
                          {ac.result}
                        </Badge>
                      </div>
                      <p className="text-zinc-600 dark:text-zinc-400">{ac.notes}</p>
                      <div className="text-[10px] text-zinc-400 font-mono">
                        Diverifikasi oleh: {ac.verifiedBy?.fullName} • {new Date(ac.checkedAt).toLocaleString('id-ID')}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-zinc-400 italic">Belum ada catatan audit administrasi dokumen.</p>
                )}
              </div>

              {/* Physical Inspection Summary */}
              <div className="space-y-2">
                <div className="font-semibold text-zinc-800 dark:text-zinc-200">
                  Hasil Uji Fisik 150-Titik Lapangan:
                </div>
                {detailData.inspectionOrder ? (
                  <div className="p-3 rounded-[12px] bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-emerald-600 font-mono">
                        Predikat: {detailData.inspectionOrder.overallGrade || 'GRADE_A'}
                      </span>
                      <span className="text-zinc-500 text-[11px]">
                        Inspektor: {detailData.inspectionOrder.inspector?.fullName}
                      </span>
                    </div>
                    <p className="text-zinc-600 dark:text-zinc-400">
                      {detailData.inspectionOrder.generalNotes || 'Seluruh sektor teknis lulus uji kelayakan standar showroom.'}
                    </p>
                    <div className="flex gap-2 text-[10px] font-mono">
                      <Badge variant="outline" className="text-emerald-600 border-emerald-300">
                        {detailData.inspectionOrder.isAccidentFree ? 'Bebas Tabrakan' : 'Ada Bekas Benturan'}
                      </Badge>
                      <Badge variant="outline" className="text-emerald-600 border-emerald-300">
                        {detailData.inspectionOrder.isFloodFree ? 'Bebas Banjir' : 'Indikasi Banjir'}
                      </Badge>
                    </div>
                  </div>
                ) : (
                  <p className="text-zinc-400 italic">Unit belum diuji fisik oleh teknisi lapangan.</p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
