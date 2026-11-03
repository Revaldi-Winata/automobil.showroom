import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { vehicleApi } from '../../../services/api';
import { VehicleListItem, VehicleStatus } from '../../../types/vehicle';
import { UserRole } from '../../../types/auth';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Checkbox } from '../../../components/ui/checkbox';
import {
  Search,
  Car,
  RotateCcw,
  MapPin,
  Calendar,
  MoreHorizontal,
  ArrowRight,
  ShieldAlert,
  FileCheck2,
  Lock,
} from 'lucide-react';

interface FleetTabProps {
  vehicles: VehicleListItem[];
  isLoading: boolean;
  role: UserRole | null;
  search: string;
  setSearch: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  conditionFilter: string;
  setConditionFilter: (v: string) => void;
  platePolicyFilter: string;
  setPlatePolicyFilter: (v: string) => void;
}

export const FleetTab: React.FC<FleetTabProps> = ({
  vehicles,
  isLoading,
  role,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  conditionFilter,
  setConditionFilter,
  platePolicyFilter,
  setPlatePolicyFilter,
}) => {
  const queryClient = useQueryClient();

  // Status Modal State
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleListItem | null>(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<VehicleStatus>('AVAILABLE');
  const [reasonCategory, setReasonCategory] = useState<string>('');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [statusNotes, setStatusNotes] = useState<string>('');
  const [isAcknowledged, setIsAcknowledged] = useState<boolean>(false);

  // Status mutation with structured audit note
  const statusMutation = useMutation({
    mutationFn: () => {
      if (!selectedVehicle) throw new Error('No vehicle selected');
      const compositeNotes = `[ALASAN: ${reasonCategory}] [REF: ${referenceNumber.trim()}] ${statusNotes.trim()}`;
      return vehicleApi.updateStatus(selectedVehicle.id, newStatus, compositeNotes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      setStatusModalOpen(false);
      setSelectedVehicle(null);
      setReasonCategory('');
      setReferenceNumber('');
      setStatusNotes('');
      setIsAcknowledged(false);
      alert('Mutasi status unit showroom berhasil dicatat dan diverifikasi!');
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Gagal memperbarui status unit.');
    },
  });

  const openStatusModal = (vehicle: VehicleListItem) => {
    setSelectedVehicle(vehicle);
    setNewStatus(vehicle.status);
    setReasonCategory('');
    setReferenceNumber('');
    setStatusNotes('');
    setIsAcknowledged(false);
    setStatusModalOpen(true);
  };

  const getStatusBadge = (status: VehicleStatus) => {
    switch (status) {
      case 'AVAILABLE':
        return (
          <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] font-mono font-medium rounded-[6px]">
            AVAILABLE
          </Badge>
        );
      case 'RESERVED':
        return (
          <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] font-mono font-medium rounded-[6px]">
            RESERVED
          </Badge>
        );
      case 'SOLD':
        return (
          <Badge className="bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30 text-[10px] font-mono font-medium rounded-[6px]">
            SOLD
          </Badge>
        );
      case 'INACTIVE':
        return (
          <Badge className="bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 text-[10px] font-mono font-medium rounded-[6px]">
            INACTIVE
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[10px] font-mono rounded-[6px]">
            {status}
          </Badge>
        );
    }
  };

  // Helper untuk menentukan plat ganjil/genap dari nomor polisi
  const getPlatePolicyBadge = (plate?: string, explicitPolicy?: string) => {
    if (explicitPolicy) {
      return (
        <Badge variant="outline" className="text-[10px] font-mono bg-muted/50 border-border/70 rounded-[4px]">
          {explicitPolicy === 'ODD' ? 'Ganjil' : 'Genap'}
        </Badge>
      );
    }
    if (!plate) return null;
    const match = plate.match(/\d+/);
    if (!match) return null;
    const num = parseInt(match[0].slice(-1), 10);
    const isEven = num % 2 === 0;
    return (
      <Badge variant="outline" className="text-[10px] font-mono bg-muted/50 border-border/70 rounded-[4px]">
        {isEven ? 'Genap' : 'Ganjil'}
      </Badge>
    );
  };

  // Dynamic reason options depending on target status
  const getReasonOptions = (status: VehicleStatus) => {
    switch (status) {
      case 'RESERVED':
        return [
          { value: 'SPK_BOOKING_DP', label: 'SPK Baru Diterbitkan & Down Payment (DP) Dikonfirmasi' },
          { value: 'MANAGEMENT_EVENT_HOLD', label: 'Hold Khusus Event Pameran Showroom / Direksi' },
          { value: 'TRADE_IN_CONTINGENCY', label: 'Penahanan Unit Terkait Transaksi Tukar Tambah' },
        ];
      case 'INACTIVE':
        return [
          { value: 'WORKSHOP_RECONDITIONING', label: 'Masuk Bengkel Rekondisi / Pengecatan Bodi' },
          { value: 'SHOWROOM_DETAILING', label: 'Masuk Salon Mobil & Coating Showroom' },
          { value: 'SAMSAT_LEGAL_HOLD', label: 'Pengurusan Berkas BPKB / STNK / Mutasi Samsat' },
          { value: 'QUARANTINE_DEFECT', label: 'Karantina Internal atas Temuan Cacat Fisik' },
        ];
      case 'AVAILABLE':
        return [
          { value: 'WORKSHOP_QC_PASSED', label: 'Rekondisi / Perawatan Selesai & Lulus QC Bengkel' },
          { value: 'SPK_CANCELLED_RETURN', label: 'Pembatalan SPK Konsumen (Unit Kembali ke Display)' },
          { value: 'ROUTINE_AUDIT_RELEASE', label: 'Pemeriksaan Audit Stok Rutin Selesai' },
        ];
      case 'SOLD':
        return [
          { value: 'CUSTOMER_HANDOVER_BASTK', label: 'Serah Terima Unit ke Konsumen Akhir (BASTK Terbit)' },
          { value: 'B2B_FLEET_DISPATCH', label: 'Pengiriman Armada Penjualan Korporat / B2B' },
        ];
      default:
        return [];
    }
  };

  // Operational impact description
  const getImpactDescription = (target: VehicleStatus) => {
    switch (target) {
      case 'RESERVED':
        return 'Unit dikunci dari katalog publik & etalase penjualan. Wiraniaga tidak dapat menjadwalkan test drive atau menautkan unit ini ke SPK konsumen lain.';
      case 'INACTIVE':
        return 'Unit dinonaktifkan dari inventaris siap jual showroom dan ditandai sedang dalam pengerjaan bengkel atau karantina legalitas.';
      case 'AVAILABLE':
        return 'Unit dipulihkan ke stok display aktif siap jual, dapat dipilih dalam simulasi kredit, pemesanan SPK, dan sesi test drive.';
      case 'SOLD':
        return 'PERHATIAN: Status SOLD bersifat terminal & permanen. Unit akan diarsipkan dari perputaran stok aktif showroom dan mengunci riwayat penjualan.';
      default:
        return '';
    }
  };

  const isFormValid =
    selectedVehicle &&
    newStatus !== selectedVehicle.status &&
    reasonCategory.trim().length > 0 &&
    referenceNumber.trim().length >= 3 &&
    statusNotes.trim().length >= 15 &&
    isAcknowledged &&
    selectedVehicle.status !== 'SOLD';

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-3 rounded-[14px] border border-border/70 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[220px] max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Cari VIN, plat, model, warna..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs rounded-[8px] bg-background border-border/70"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px] h-9 text-xs rounded-[8px] bg-background border-border/70">
              <SelectValue placeholder="Status Unit" />
            </SelectTrigger>
            <SelectContent className="rounded-[10px]">
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="AVAILABLE">AVAILABLE</SelectItem>
              <SelectItem value="RESERVED">RESERVED</SelectItem>
              <SelectItem value="SOLD">SOLD</SelectItem>
              <SelectItem value="INACTIVE">INACTIVE</SelectItem>
            </SelectContent>
          </Select>

          <Select value={conditionFilter} onValueChange={setConditionFilter}>
            <SelectTrigger className="w-[150px] h-9 text-xs rounded-[8px] bg-background border-border/70">
              <SelectValue placeholder="Kondisi Unit" />
            </SelectTrigger>
            <SelectContent className="rounded-[10px]">
              <SelectItem value="ALL">Semua Kondisi</SelectItem>
              <SelectItem value="BRAND_NEW">Mobil Baru (ATPM)</SelectItem>
              <SelectItem value="USED_CERTIFIED">Bekas Certified</SelectItem>
            </SelectContent>
          </Select>

          <Select value={platePolicyFilter} onValueChange={setPlatePolicyFilter}>
            <SelectTrigger className="w-[140px] h-9 text-xs rounded-[8px] bg-background border-border/70">
              <SelectValue placeholder="Aturan Plat" />
            </SelectTrigger>
            <SelectContent className="rounded-[10px]">
              <SelectItem value="ALL">Semua Plat</SelectItem>
              <SelectItem value="ODD">Plat Ganjil</SelectItem>
              <SelectItem value="EVEN">Plat Genap</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Fleet Table */}
      <div className="bg-card rounded-[16px] border border-border/70 overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-14 text-center text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">ID</TableHead>
              <TableHead className="min-w-[200px] text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Mobil & Varian</TableHead>
              <TableHead className="min-w-[130px] text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Identitas & Plat</TableHead>
              <TableHead className="min-w-[130px] text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Legalitas BPKB & Pajak</TableHead>
              <TableHead className="min-w-[130px] text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Lokasi Showroom</TableHead>
              <TableHead className="min-w-[140px] text-[11px] font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Harga OTR / Modal</TableHead>
              <TableHead className="min-w-[130px] text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Status</TableHead>
              <TableHead className="w-14 text-center text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-xs text-muted-foreground">
                  Memuat data inventaris showroom...
                </TableCell>
              </TableRow>
            ) : vehicles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-xs text-muted-foreground">
                  Tidak ada kendaraan yang sesuai dengan kriteria filter pencarian.
                </TableCell>
              </TableRow>
            ) : (
              vehicles.map((v) => (
                <TableRow key={v.id} className="hover:bg-muted/30">
                  <TableCell className="text-center font-mono text-xs font-bold text-muted-foreground">
                    #{v.id}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {v.primaryPhoto ? (
                        <img
                          src={v.primaryPhoto}
                          alt={v.model}
                          className="w-14 h-10 object-cover rounded-[8px] border border-border/70 shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-10 bg-muted rounded-[8px] flex items-center justify-center text-muted-foreground shrink-0">
                          <Car className="h-5 w-5" />
                        </div>
                      )}
                      <div>
                        <div className="font-semibold text-xs text-foreground">
                          {v.brand} {v.model}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {v.variant} • {v.color}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 font-mono rounded-[4px]">
                            {v.conditionType === 'BRAND_NEW' ? 'BARU' : 'BEKAS'}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {Number(v.odometer || 0).toLocaleString('id-ID')} KM
                          </span>
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-foreground">
                        {v.plateNumber || 'Belum Ada Plat'}
                      </span>
                      {getPlatePolicyBadge(v.plateNumber, v.platePolicy)}
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground mt-1">
                      VIN: {v.vin}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="text-xs font-medium text-foreground">
                      {v.bpkbStatus === 'IN_HAND'
                        ? 'BPKB On-Hand'
                        : v.bpkbStatus === 'LEASING_COLLATERAL'
                        ? 'Agunan Leasing'
                        : 'Proses Samsat'}
                    </div>
                    <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Calendar className="h-3 w-3" />
                      PKB: {v.taxAnnualExpiryDate ? new Date(v.taxAnnualExpiryDate).toLocaleDateString('id-ID') : 'Aktif Hidup'}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-1 text-xs text-foreground">
                      <MapPin className="h-3 w-3 text-muted-foreground" />
                      <span>{v.yardSlotLocation || 'Showroom Display A1'}</span>
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="font-mono text-xs font-bold text-foreground whitespace-nowrap">
                      Rp {Number(v.price || 0).toLocaleString('id-ID')}
                    </div>
                    {v.purchaseCost != null && (role === 'ADMIN' || role === 'INVENTORY_STAFF' || role === 'MANAGEMENT') && (
                      <div className="font-mono text-[10px] text-muted-foreground whitespace-nowrap">
                        HPP: Rp {Number(v.purchaseCost || 0).toLocaleString('id-ID')}
                      </div>
                    )}
                  </TableCell>

                  <TableCell>{getStatusBadge(v.status)}</TableCell>

                  <TableCell className="text-center w-14">
                    {(role === 'ADMIN' || role === 'INVENTORY_STAFF') ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 rounded-[8px] text-muted-foreground hover:text-foreground"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Buka Menu Aksi</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 rounded-[12px] p-1.5 shadow-lg border border-border/80">
                          <DropdownMenuItem
                            onClick={() => openStatusModal(v)}
                            className="text-xs cursor-pointer flex items-center gap-2 py-2 rounded-[8px]"
                          >
                            <RotateCcw className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>Mutasi Status Unit</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <span className="text-muted-foreground text-xs">-</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Audit-Grade Status Mutation Dialog */}
      <Dialog open={statusModalOpen} onOpenChange={setStatusModalOpen}>
        <DialogContent className="max-w-xl bg-card border border-border/80 rounded-[20px] p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-primary" />
              Mutasi Status Kendaraan Showroom
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Perubahan status unit fisik showroom wajib memiliki dasar operasional yang jelas, nomor acuan berkas, serta verifikasi fisik riil.
            </p>
          </DialogHeader>

          {selectedVehicle && (
            <div className="space-y-4 pt-1">
              {/* Vehicle Context Card */}
              <div className="p-3.5 bg-muted/40 rounded-[14px] border border-border/70 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-semibold text-xs text-foreground">
                    {selectedVehicle.brand} {selectedVehicle.model} {selectedVehicle.variant}
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono">
                    VIN: {selectedVehicle.vin} • Plat: {selectedVehicle.plateNumber || 'Belum Ada Plat'}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground block mb-1">Status Saat Ini</span>
                  {getStatusBadge(selectedVehicle.status)}
                </div>
              </div>

              {selectedVehicle.status === 'SOLD' ? (
                /* Terminal Status Notice */
                <div className="p-4 rounded-[14px] bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-xs">
                    <Lock className="h-4 w-4" />
                    <span>Unit Berstatus Terminal SOLD (Terjual)</span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Unit kendaraan ini telah diserahterimakan kepada pembeli dan diarsipkan secara permanen. Status tidak dapat dimutasi kembali secara sepihak untuk menjaga audit trail kepatuhan penjualan, perpajakan, dan pembukuan dealer.
                  </p>
                  <div className="pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStatusModalOpen(false)}
                      className="rounded-[8px] h-8 text-xs font-semibold"
                    >
                      Tutup
                    </Button>
                  </div>
                </div>
              ) : (
                /* Structured Mutation Form */
                <div className="space-y-4">
                  {/* Step 1: Status Target & State Transition Preview */}
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold text-foreground">1. Pilih Status Target</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Select
                        value={newStatus}
                        onValueChange={(val) => {
                          setNewStatus(val as VehicleStatus);
                          setReasonCategory('');
                        }}
                      >
                        <SelectTrigger className="h-9 text-xs rounded-[8px] bg-background border-border/70">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-[10px]">
                          <SelectItem value="AVAILABLE">AVAILABLE</SelectItem>
                          <SelectItem value="RESERVED">RESERVED</SelectItem>
                          <SelectItem value="SOLD">SOLD</SelectItem>
                          <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                        </SelectContent>
                      </Select>

                      <div className="h-9 px-3 rounded-[8px] bg-muted/30 border border-border/60 flex items-center justify-between text-xs font-mono">
                        <span className="text-muted-foreground">{selectedVehicle.status}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="font-bold text-foreground">{newStatus}</span>
                      </div>
                    </div>

                    {/* Operational Impact Notice */}
                    {newStatus !== selectedVehicle.status && (
                      <div className="p-2.5 rounded-[10px] bg-primary/5 border border-primary/20 text-foreground text-xs leading-relaxed flex items-start gap-2">
                        <ShieldAlert className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <span>{getImpactDescription(newStatus)}</span>
                      </div>
                    )}
                  </div>

                  {/* Step 2: Reason Category & Reference Document */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold text-foreground">2. Kategori Alasan Operasional *</Label>
                      <Select
                        value={reasonCategory}
                        onValueChange={setReasonCategory}
                      >
                        <SelectTrigger className="h-9 text-xs rounded-[8px] bg-background border-border/70">
                          <SelectValue placeholder="Pilih Dasar Alasan..." />
                        </SelectTrigger>
                        <SelectContent className="rounded-[10px]">
                          {getReasonOptions(newStatus).map((opt) => (
                            <SelectItem key={opt.value} value={opt.value} className="text-xs">
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-semibold text-foreground">Nomor Dokumen Acuan *</Label>
                      <Input
                        placeholder="Contoh: SPK-202610-0012 / WO-089"
                        value={referenceNumber}
                        onChange={(e) => setReferenceNumber(e.target.value)}
                        className="h-9 text-xs rounded-[8px] bg-background border-border/70 font-mono"
                      />
                    </div>
                  </div>

                  {/* Step 3: Justification Notes */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold text-foreground">3. Uraian Catatan Audit (Min. 15 Karakter) *</Label>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {statusNotes.trim().length} / 15 Karakter
                      </span>
                    </div>
                    <Textarea
                      rows={2}
                      placeholder="Jelaskan dasar teknis atau kesepakatan transaksi yang mendasari pemindahan status ini..."
                      value={statusNotes}
                      onChange={(e) => setStatusNotes(e.target.value)}
                      className="text-xs rounded-[8px] bg-background border-border/70 resize-none"
                    />
                  </div>

                  {/* Step 4: Responsibility Checkbox */}
                  <div className="p-3 rounded-[12px] bg-muted/30 border border-border/60">
                    <div className="flex items-start gap-2.5">
                      <Checkbox
                        id="acknowledge-status"
                        checked={isAcknowledged}
                        onCheckedChange={(checked) => setIsAcknowledged(Boolean(checked))}
                        className="rounded-[4px] mt-0.5"
                      />
                      <label
                        htmlFor="acknowledge-status"
                        className="text-[11px] leading-relaxed text-muted-foreground cursor-pointer select-none"
                      >
                        Saya mengonfirmasi bahwa mutasi status ini sah, telah diverifikasi secara fisik terhadap unit riil di showroom/bengkel, dan didukung oleh dokumen acuan yang valid.
                      </label>
                    </div>
                  </div>

                  {/* Footer Buttons */}
                  <DialogFooter className="gap-2 sm:gap-0 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStatusModalOpen(false)}
                      className="rounded-[8px] h-9 text-xs"
                    >
                      Batal
                    </Button>
                    <Button
                      type="button"
                      onClick={() => statusMutation.mutate()}
                      disabled={statusMutation.isPending || !isFormValid}
                      className="rounded-[8px] h-9 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm gap-1.5"
                    >
                      <FileCheck2 className="h-4 w-4" />
                      <span>{statusMutation.isPending ? 'Memproses Audit...' : 'Simpan Mutasi Status'}</span>
                    </Button>
                  </DialogFooter>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
