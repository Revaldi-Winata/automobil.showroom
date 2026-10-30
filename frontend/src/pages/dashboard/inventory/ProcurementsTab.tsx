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
import { AdminAuditModal } from './AdminAuditModal';
import { InspectionModal } from './InspectionModal';
import { GateApprovalModal } from './GateApprovalModal';
import {
  Search,
  Plus,
  FileCheck,
  Wrench,
  ShieldCheck,
  Eye,
} from 'lucide-react';

interface ProcurementsTabProps {
  role: UserRole | null;
  onOpenNewModal: () => void;
  variants: VehicleVariant[];
}

export const ProcurementsTab: React.FC<ProcurementsTabProps> = ({
  role,
  onOpenNewModal,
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
        return <Badge variant="outline" className="text-zinc-600 bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700 font-mono text-[10px]">1. Draft Manifes</Badge>;
      case 'PRE_ADMIN_VERIFIED':
        return <Badge variant="outline" className="text-sky-600 bg-sky-50 dark:bg-sky-950/30 border-sky-300 dark:border-sky-800 font-mono text-[10px]">2. Lolos Dokumen Tahap 1</Badge>;
      case 'SCHEDULED_TOWING':
        return <Badge variant="outline" className="text-indigo-600 bg-indigo-50 dark:bg-indigo-950/30 border-indigo-300 font-mono text-[10px]">3. Towing Dijadwalkan</Badge>;
      case 'ARRIVED_IN_BAY':
        return <Badge variant="outline" className="text-amber-600 bg-amber-50 dark:bg-amber-950/30 border-amber-300 font-mono text-[10px]">4. Tiba di Bay Showroom</Badge>;
      case 'IN_INSPECTION':
        return <Badge variant="outline" className="text-orange-600 bg-orange-50 dark:bg-orange-950/30 border-orange-300 font-mono text-[10px]">5. Sedang Uji Fisik</Badge>;
      case 'INSPECTION_COMPLETE':
        return <Badge variant="outline" className="text-blue-600 bg-blue-50 dark:bg-blue-950/30 border-blue-300 font-mono text-[10px]">6. Uji Fisik Selesai</Badge>;
      case 'POST_ADMIN_REVIEW':
        return <Badge variant="outline" className="text-purple-600 bg-purple-50 dark:bg-purple-950/30 border-purple-300 font-mono text-[10px]">7. Review Dokumen Tahap 2</Badge>;
      case 'PENDING_APPROVAL':
        return <Badge variant="outline" className="text-amber-700 bg-amber-100 dark:bg-amber-950/50 border-amber-400 font-mono text-[10px] animate-pulse">Menunggu Persetujuan Manajer</Badge>;
      case 'APPROVED':
        return <Badge variant="outline" className="text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 font-mono text-[10px]">Disahkan Masuk Stok</Badge>;
      case 'REJECTED':
        return <Badge variant="outline" className="text-rose-600 bg-rose-50 dark:bg-rose-950/30 border-rose-300 font-mono text-[10px]">Ditolak</Badge>;
      default:
        return <Badge variant="outline">{stage}</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-[#18181B] p-4 rounded-[18px] border border-zinc-200/80 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[220px] max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
            <Input
              placeholder="Cari tiket, VIN, penjual, model..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs rounded-[10px] bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
            />
          </div>

          <Select value={stageFilter} onValueChange={setStageFilter}>
            <SelectTrigger className="w-[190px] h-9 text-xs rounded-[10px] bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
              <SelectValue placeholder="Filter Tahapan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Tahapan Staging</SelectItem>
              <SelectItem value="PRE_ADMIN_DRAFT">1. Draft Manifes</SelectItem>
              <SelectItem value="PRE_ADMIN_VERIFIED">2. Lolos Dokumen Tahap 1</SelectItem>
              <SelectItem value="ARRIVED_IN_BAY">4. Tiba di Bay Showroom</SelectItem>
              <SelectItem value="INSPECTION_COMPLETE">6. Uji Fisik Selesai</SelectItem>
              <SelectItem value="PENDING_APPROVAL">Menunggu Persetujuan Manajer</SelectItem>
              <SelectItem value="APPROVED">Disahkan Masuk Stok</SelectItem>
              <SelectItem value="REJECTED">Ditolak</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {(role === 'ADMIN' || role === 'INVENTORY_STAFF') && (
          <Button
            onClick={onOpenNewModal}
            size="sm"
            className="rounded-[12px] h-9 text-xs font-semibold gap-1.5 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800"
          >
            <Plus className="h-4 w-4" />
            Daftarkan Manifes Baru
          </Button>
        )}
      </div>

      {/* Two-Man Rule Invariant Helper Alert */}
      <div className="p-3.5 rounded-[16px] bg-zinc-100/70 dark:bg-[#18181B] border border-zinc-200/80 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 flex items-start gap-3">
        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">Protokol Verifikasi Berlapis (Two-Man Rule): </span>
          Setiap unit mobil yang masuk wajib melalui verifikasi dokumen legalitas oleh Staf Kantor dan uji fisik 150-titik oleh Inspektor Lapangan sebelum dapat disahkan oleh Manajer ke katalog showroom.
        </div>
      </div>

      {/* Tickets Table */}
      <div className="bg-white dark:bg-[#18181B] rounded-[20px] border border-zinc-200/80 dark:border-zinc-800 overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-zinc-50/75 dark:bg-zinc-900/50">
            <TableRow>
              <TableHead className="w-14 text-xs font-semibold text-center">ID</TableHead>
              <TableHead className="text-xs font-semibold">Tiket & Mobil</TableHead>
              <TableHead className="text-xs font-semibold">Kondisi & Sumber</TableHead>
              <TableHead className="text-xs font-semibold">Penjual / Vendor</TableHead>
              <TableHead className="text-xs font-semibold">Modal Beli (HPP)</TableHead>
              <TableHead className="text-xs font-semibold">Tahapan Two-Man Rule</TableHead>
              <TableHead className="text-xs font-semibold text-right">Aksi Operasional</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-xs text-zinc-500">
                  Memuat antrean pengadaan unit...
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-xs text-zinc-500">
                  Belum ada unit dalam antrean pengadaan staging.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30">
                  <TableCell className="text-center font-mono text-xs font-bold text-muted-foreground">
                    #{item.id}
                  </TableCell>
                  <TableCell>
                    <div className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {item.ticketNumber}
                    </div>
                    <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 mt-0.5">
                      {item.brandName} {item.modelName}
                    </div>
                    <div className="text-[11px] text-zinc-500 font-mono">
                      VIN: {item.vin} • {item.manufactureYear}
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      {item.conditionType === 'BRAND_NEW' ? 'Mobil Baru' : 'Bekas Certified'}
                    </Badge>
                    <div className="text-[11px] text-zinc-500 mt-1">
                      {item.procurementType.replace(/_/g, ' ')}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      {item.vendorName}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      {item.vendorContactPhone || 'Tanpa Kontak'}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      Rp {Number(item.purchaseCost || 0).toLocaleString('id-ID')}
                    </div>
                    <div className="text-[11px] text-zinc-500 font-mono">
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

                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* View Detail Button */}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setSelectedDetailId(item.id);
                          setDetailModalOpen(true);
                        }}
                        className="h-8 px-2 text-xs rounded-[8px]"
                        title="Lihat Detail Berkas"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>

                      {/* Stage 1 Admin Audit (Staf Kantor) */}
                      {(role === 'ADMIN' || role === 'INVENTORY_STAFF') &&
                        item.stage === 'PRE_ADMIN_DRAFT' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedItem(item);
                              setAuditStage('STAGE_1_PRE_ARRIVAL');
                              setAuditModalOpen(true);
                            }}
                            className="h-8 text-[11px] rounded-[8px] gap-1 text-sky-600 border-sky-200 hover:bg-sky-50 dark:hover:bg-sky-950/20"
                          >
                            <FileCheck className="h-3.5 w-3.5" />
                            Audit Dokumen
                          </Button>
                        )}

                      {/* Physical Inspection 150 Poin (Inspektor Lapangan) */}
                      {(role === 'ADMIN' || role === 'WORKSHOP_STAFF' || role === 'INVENTORY_STAFF') &&
                        item.stage !== 'APPROVED' &&
                        item.stage !== 'REJECTED' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedItem(item);
                              setInspectionModalOpen(true);
                            }}
                            className="h-8 text-[11px] rounded-[8px] gap-1 text-amber-600 border-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/20"
                          >
                            <Wrench className="h-3.5 w-3.5" />
                            Uji Fisik
                          </Button>
                        )}

                      {/* Stage 2 Admin Audit (Pasca-Inspeksi) */}
                      {(role === 'ADMIN' || role === 'INVENTORY_STAFF') &&
                        item.stage === 'INSPECTION_COMPLETE' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedItem(item);
                              setAuditStage('STAGE_2_POST_ARRIVE');
                              setAuditModalOpen(true);
                            }}
                            className="h-8 text-[11px] rounded-[8px] gap-1 text-purple-600 border-purple-200 hover:bg-purple-50 dark:hover:bg-purple-950/20"
                          >
                            <FileCheck className="h-3.5 w-3.5" />
                            Audit Tahap 2
                          </Button>
                        )}

                      {/* Manager Gate Approval */}
                      {(role === 'ADMIN' || role === 'MANAGEMENT') &&
                        item.stage === 'PENDING_APPROVAL' && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedItem(item);
                              setApprovalModalOpen(true);
                            }}
                            className="h-8 text-[11px] rounded-[8px] gap-1 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Sahkan Unit
                          </Button>
                        )}
                    </div>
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
