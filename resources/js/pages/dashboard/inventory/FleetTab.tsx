import React, { useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { vehicleApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { VehicleListItem, VehicleStatus } from '../../../types/vehicle';
import { UserRole } from '../../../types/auth';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../../components/ui/dialog';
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
  Camera,
  Star,
  Trash2,
  UploadCloud,
  AlertTriangle,
  Filter,
} from 'lucide-react';

interface FleetTabProps {
  vehicles: VehicleListItem[];
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onResetFilters?: () => void;
  meta?: { total: number; page: number; limit: number; totalPages: number };
  onPageChange?: (page: number) => void;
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
  isError,
  onRetry,
  onResetFilters,
  meta,
  onPageChange,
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
  const { toast } = useToast();

  // Status Modal State
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleListItem | null>(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [confirmStatusDiscardOpen, setConfirmStatusDiscardOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<VehicleStatus>('AVAILABLE');
  const [reasonCategory, setReasonCategory] = useState<string>('');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [statusNotes, setStatusNotes] = useState<string>('');
  const [isAcknowledged, setIsAcknowledged] = useState<boolean>(false);

  const isStatusDirty = Boolean(
    selectedVehicle && (
      newStatus !== selectedVehicle.status ||
      reasonCategory.trim().length > 0 ||
      referenceNumber.trim().length > 0 ||
      statusNotes.trim().length > 0 ||
      isAcknowledged
    )
  );

  const closeStatusModalSafely = () => {
    setStatusModalOpen(false);
    setConfirmStatusDiscardOpen(false);
    setReasonCategory('');
    setReferenceNumber('');
    setStatusNotes('');
    setIsAcknowledged(false);
  };

  const handleStatusModalOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isStatusDirty) {
      setConfirmStatusDiscardOpen(true);
      return;
    }
    if (!nextOpen) {
      closeStatusModalSafely();
    } else {
      setStatusModalOpen(true);
    }
  };

  // Photo Manager Modal State
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoVehicle, setPhotoVehicle] = useState<VehicleListItem | null>(null);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoCaption, setNewPhotoCaption] = useState('Foto Display Showroom');
  const [newPhotoPrimary, setNewPhotoPrimary] = useState(false);
  const [draftPhotos, setDraftPhotos] = useState<Array<{ id: string; photoUrl: string; caption: string; isPrimary: boolean; fileName: string }>>([]);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [photoToDelete, setPhotoToDelete] = useState<{ id: number; caption?: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasUnsavedPhotoDraft = draftPhotos.length > 0 || newPhotoUrl.trim().length > 0;

  const closePhotoModalSafely = () => {
    setPhotoModalOpen(false);
    setDraftPhotos([]);
    setNewPhotoUrl('');
    setNewPhotoCaption('Foto Display Showroom');
    setNewPhotoPrimary(false);
    setConfirmDiscardOpen(false);
  };

  const handlePhotoModalOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && hasUnsavedPhotoDraft) {
      setConfirmDiscardOpen(true);
      return;
    }
    if (!nextOpen) {
      closePhotoModalSafely();
    } else {
      setPhotoModalOpen(true);
    }
  };

  const { data: vehicleDetailData, refetch: refetchVehicleDetail } = useQuery({
    queryKey: ['admin-vehicle-detail', photoVehicle?.id],
    queryFn: () => vehicleApi.getVehicleById(photoVehicle!.id),
    enabled: Boolean(photoModalOpen && photoVehicle?.id),
  });

  const addPhotoMutation = useMutation({
    mutationFn: async (items: Array<{ photoUrl: string; caption?: string; isPrimary?: boolean }>) => {
      for (const item of items) {
        await vehicleApi.addPhoto(photoVehicle!.id, item);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      refetchVehicleDetail();
      setDraftPhotos([]);
      setNewPhotoUrl('');
      setNewPhotoPrimary(false);
      toast.success('Foto display showroom berhasil disimpan!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mengunggah foto unit.');
    },
  });

  const setPrimaryMutation = useMutation({
    mutationFn: (photoId: number) => vehicleApi.setPrimaryPhoto(photoVehicle!.id, photoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      refetchVehicleDetail();
      toast.success('Foto utama katalog publik berhasil diperbarui!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mengatur foto utama.');
    },
  });

  const deletePhotoMutation = useMutation({
    mutationFn: (photoId: number) => vehicleApi.deletePhoto(photoVehicle!.id, photoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      refetchVehicleDetail();
      setPhotoToDelete(null);
      toast.success('Foto berhasil dihapus dari galeri unit.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menghapus foto.');
    },
  });

  const handlePhotoFilesSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !photoVehicle) return;
    Array.from(files).forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const resultStr = reader.result;
          setDraftPhotos((prev) => [
            ...prev,
            {
              id: Math.random().toString(36).substring(2, 9),
              photoUrl: resultStr,
              caption: newPhotoCaption.trim() || file.name,
              isPrimary: idx === 0 && prev.length === 0 && newPhotoPrimary,
              fileName: file.name,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleSaveDraftPhotos = () => {
    const itemsToSave: Array<{ photoUrl: string; caption?: string; isPrimary?: boolean }> = draftPhotos.map((d) => ({
      photoUrl: d.photoUrl,
      caption: d.caption,
      isPrimary: d.isPrimary,
    }));
    if (newPhotoUrl.trim()) {
      itemsToSave.push({
        photoUrl: newPhotoUrl.trim(),
        caption: newPhotoCaption.trim() || 'Foto Display Showroom',
        isPrimary: itemsToSave.length === 0 ? newPhotoPrimary : false,
      });
    }
    if (itemsToSave.length === 0) return;
    addPhotoMutation.mutate(itemsToSave);
  };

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
      toast.success('Mutasi status unit showroom berhasil dicatat dan diverifikasi!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memperbarui status unit.');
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
        return <Badge variant="success">Tersedia</Badge>;
      case 'RESERVED':
        return <Badge variant="warning">Ter-Booking</Badge>;
      case 'SOLD':
        return <Badge variant="secondary">Terjual</Badge>;
      case 'INACTIVE':
        return <Badge variant="destructive">Nonaktif</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Helper untuk menentukan plat ganjil/genap dari nomor polisi
  const getPlatePolicyBadge = (plate?: string, explicitPolicy?: string) => {
    if (explicitPolicy) {
      return (
        <Badge variant="outline" className="font-mono">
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
      <Badge variant="outline" className="font-mono">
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
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-3 rounded-lg border border-border/70 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[220px] max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
            <Input
              placeholder="Cari VIN, plat, model, warna..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[155px]">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                <SelectValue placeholder="Status Unit" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="AVAILABLE">Tersedia</SelectItem>
              <SelectItem value="RESERVED">Ter-Booking</SelectItem>
              <SelectItem value="SOLD">Terjual</SelectItem>
              <SelectItem value="INACTIVE">Nonaktif</SelectItem>
            </SelectContent>
          </Select>

          <Select value={conditionFilter} onValueChange={setConditionFilter}>
            <SelectTrigger className="w-[155px]">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                <SelectValue placeholder="Kondisi Unit" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Kondisi</SelectItem>
              <SelectItem value="BRAND_NEW">Mobil Baru (ATPM)</SelectItem>
              <SelectItem value="USED_CERTIFIED">Bekas Certified</SelectItem>
            </SelectContent>
          </Select>

          <Select value={platePolicyFilter} onValueChange={setPlatePolicyFilter}>
            <SelectTrigger className="w-[145px]">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                <SelectValue placeholder="Aturan Plat" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Plat</SelectItem>
              <SelectItem value="ODD">Plat Ganjil</SelectItem>
              <SelectItem value="EVEN">Plat Genap</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Fleet Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="h-12">
              <TableHead className="w-14 text-center">ID</TableHead>
              <TableHead className="min-w-[200px]">Mobil & Varian</TableHead>
              <TableHead className="min-w-[130px]">Identitas & Plat</TableHead>
              <TableHead className="min-w-[130px]">Legalitas BPKB & Pajak</TableHead>
              <TableHead className="min-w-[130px]">Lokasi Showroom</TableHead>
              <TableHead className="min-w-[140px] whitespace-nowrap">Harga OTR / Modal</TableHead>
              <TableHead className="min-w-[130px]">Status</TableHead>
              <TableHead className="w-14 text-center">Aksi</TableHead>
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
                    <span>Gagal memuat data inventaris showroom.</span>
                    {onRetry && (
                      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                        Coba Lagi
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : vehicles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12">
                  <div className="flex flex-col items-center gap-3 text-xs text-muted-foreground">
                    <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
                      <Car className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <span>Tidak ada data yang sesuai filter</span>
                    {onResetFilters && (
                      <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
                        Reset Filter
                      </Button>
                    )}
                  </div>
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
                          className="w-14 h-10 object-cover rounded-lg border border-border/70 shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-10 bg-muted rounded-lg flex items-center justify-center text-muted-foreground shrink-0">
                          <Car className="h-5 w-5" />
                        </div>
                      )}
                      <div>
                        <div className="font-semibold text-xs text-foreground">
                          {v.brand} {v.model}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {v.variant} • {v.color}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 font-mono rounded-lg select-text">
                            {v.conditionType === 'BRAND_NEW' ? 'BARU' : 'BEKAS'}
                          </Badge>
                          {v.ownershipType === 'CONSIGNMENT' && (
                            <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-[9px] px-1.5 py-0 h-4 font-mono rounded-lg select-text">
                              TITIP JUAL
                            </Badge>
                          )}
                          {v.ownershipType === 'TRADE_IN' && (
                            <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[9px] px-1.5 py-0 h-4 font-mono rounded-lg select-text">
                              TRADE-IN
                            </Badge>
                          )}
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
                    <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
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
                          <Button variant="ghost" size="icon" aria-label="Menu aksi">
                            <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuItem
                            onClick={() => {
                              setPhotoVehicle(v);
                              setPhotoModalOpen(true);
                            }}
                            className="flex items-center justify-between gap-4"
                          >
                            <span>Kelola Foto Publik</span>
                            <Camera className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => openStatusModal(v)}
                            className="flex items-center justify-between gap-4"
                          >
                            <span>Mutasi Status Unit</span>
                            <RotateCcw className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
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

      {/* Pagination Controls */}
      {meta && onPageChange && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Menampilkan {vehicles.length} dari <span className="font-semibold text-foreground">{meta.total}</span> unit (Halaman {meta.page}/{Math.max(1, meta.totalPages)})
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <PaginationJump
              currentPage={meta.page}
              totalPages={Math.max(1, meta.totalPages)}
              onJump={onPageChange}
            />
            <Pagination className="w-auto mx-0">
              <PaginationContent>
                <PaginationItem>
                  <PaginationFirst onClick={() => onPageChange(1)} disabled={meta.page <= 1} />
                </PaginationItem>
                <PaginationItem>
                  <PaginationPrevious onClick={() => onPageChange(meta.page - 1)} disabled={meta.page <= 1} />
                </PaginationItem>
                {Array.from({ length: Math.max(1, meta.totalPages) }, (_, i) => i + 1)
                  .slice(Math.max(0, meta.page - 3), Math.min(Math.max(1, meta.totalPages), meta.page + 2))
                  .map((p) => (
                    <PaginationItem key={p}>
                      <PaginationLink isActive={p === meta.page} onClick={() => onPageChange(p)}>
                        {p}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                <PaginationItem>
                  <PaginationNext onClick={() => onPageChange(meta.page + 1)} disabled={meta.page >= meta.totalPages} />
                </PaginationItem>
                <PaginationItem>
                  <PaginationLast onClick={() => onPageChange(meta.totalPages)} disabled={meta.page >= meta.totalPages} />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      )}

      {/* Audit-Grade Status Mutation Dialog */}
      <Dialog open={statusModalOpen} onOpenChange={handleStatusModalOpenChange}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto bg-white border border-border/80 rounded-lg p-5 shadow-2xl">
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
              <div className="p-3.5 bg-muted/40 rounded-lg border border-border/70 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-semibold text-xs text-foreground">
                    {selectedVehicle.brand} {selectedVehicle.model} {selectedVehicle.variant}
                  </div>
                  <div className="text-xs text-muted-foreground font-mono">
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
                <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 space-y-2">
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
                      className="rounded-lg h-8 text-xs font-semibold"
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
                        <SelectTrigger className="h-9 text-xs rounded-lg bg-background border-border/70">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-lg">
                          <SelectItem value="AVAILABLE">AVAILABLE</SelectItem>
                          <SelectItem value="RESERVED">RESERVED</SelectItem>
                          <SelectItem value="SOLD">SOLD</SelectItem>
                          <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                        </SelectContent>
                      </Select>

                      <div className="h-9 px-3 rounded-lg bg-muted/30 border border-border/60 flex items-center justify-between text-xs font-mono">
                        <span className="text-muted-foreground">{selectedVehicle.status}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="font-bold text-foreground">{newStatus}</span>
                      </div>
                    </div>

                    {/* Operational Impact Notice */}
                    {newStatus !== selectedVehicle.status && (
                      <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/20 text-foreground text-xs leading-relaxed flex items-start gap-2">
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
                        <SelectTrigger className="h-9 text-xs rounded-lg bg-background border-border/70">
                          <SelectValue placeholder="Pilih Dasar Alasan..." />
                        </SelectTrigger>
                        <SelectContent className="rounded-lg">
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
                        className="h-9 text-xs rounded-lg bg-background border-border/70 font-mono"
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
                      className="text-xs rounded-lg bg-background border-border/70 resize-none"
                    />
                  </div>

                  {/* Step 4: Responsibility Checkbox */}
                  <div className="p-3 rounded-md bg-muted/30 border border-border/60">
                    <div className="flex items-start gap-2.5">
                      <Checkbox
                        id="acknowledge-status"
                        checked={isAcknowledged}
                        onCheckedChange={(checked) => setIsAcknowledged(Boolean(checked))}
                        className="rounded-lg mt-0.5"
                      />
                      <label
                        htmlFor="acknowledge-status"
                        className="text-xs leading-relaxed text-muted-foreground cursor-pointer select-none"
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
                      onClick={() => handleStatusModalOpenChange(false)}
                      className="rounded-lg h-9 text-xs"
                    >
                      Batal
                    </Button>
                    <Button
                      type="button"
                      onClick={() => statusMutation.mutate()}
                      disabled={statusMutation.isPending || !isFormValid}
                      className="rounded-lg h-9 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm gap-1.5"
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

      {/* Modal Konfirmasi Buang Mutasi Status */}
      <Dialog
        open={confirmStatusDiscardOpen}
        onOpenChange={(open) => {
          if (!open) setConfirmStatusDiscardOpen(false);
        }}
      >
        <DialogContent className="max-w-md bg-white border border-border/80 rounded-lg p-5 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Buang Perubahan Mutasi Status?
            </DialogTitle>
            <p className="text-xs text-muted-foreground leading-relaxed pt-1">
              Anda telah mengisi formulir mutasi status unit showroom. Jika Anda membatalkan sekarang, data audit yang baru saja diinput akan dibuang dan status unit tetap seperti semula.
            </p>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmStatusDiscardOpen(false)}
              className="rounded-lg h-9 text-xs font-medium"
            >
              Lanjut Mengedit
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={closeStatusModalSafely}
              className="rounded-lg h-9 text-xs font-semibold"
            >
              Buang & Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Kelola Foto Publik Dialog */}
      <Dialog open={photoModalOpen} onOpenChange={handlePhotoModalOpenChange}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-white border border-border/80 rounded-lg p-5 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <Camera className="h-5 w-5 text-stone-800" />
              Kelola Foto Showroom & Portal Publik
            </DialogTitle>
            {photoVehicle && (
              <p className="text-xs text-muted-foreground">
                {photoVehicle.brand} {photoVehicle.model} {photoVehicle.variant} •{' '}
                <span className="font-mono">{photoVehicle.plateNumber || photoVehicle.vin}</span>
              </p>
            )}
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Upload / Add Photo Form */}
            <div className="p-3.5 rounded-lg bg-stone-50 border border-border/80 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-stone-900">Tambah Foto Display Baru</div>
                  <div className="text-xs text-muted-foreground">
                    Pilih file foto atau tempel URL gambar, lalu klik Simpan Foto.
                  </div>
                </div>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoFilesSelect}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={addPhotoMutation.isPending}
                    className="h-8 text-xs rounded-lg gap-1.5 bg-primary text-primary-foreground"
                  >
                    <UploadCloud className="h-3.5 w-3.5" />
                    <span>Pilih File Foto</span>
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Input
                  placeholder="Atau tempel URL foto (https://...)"
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  className="h-8 text-xs rounded-lg bg-white border-border/80 sm:col-span-2"
                />
                <Input
                  placeholder="Keterangan (mis. Tampak Depan)"
                  value={newPhotoCaption}
                  onChange={(e) => setNewPhotoCaption(e.target.value)}
                  className="h-8 text-xs rounded-lg bg-white border-border/80"
                />
              </div>

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={newPhotoPrimary}
                  onCheckedChange={(c) => setNewPhotoPrimary(Boolean(c))}
                />
                <span>Jadikan foto utama di Portal Publik</span>
              </label>

              {/* Draft Preview */}
              {draftPhotos.length > 0 && (
                <div className="pt-2 border-t border-border/60 space-y-2">
                  <div className="text-xs font-semibold text-amber-700">
                    Draf Belum Tersimpan ({draftPhotos.length} file)
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {draftPhotos.map((d) => (
                      <div key={d.id} className="relative rounded-lg border border-amber-200 bg-white overflow-hidden">
                        <img src={d.photoUrl} alt={d.fileName} className="w-full aspect-video object-cover" />
                        <button
                          type="button"
                          onClick={() => setDraftPhotos((prev) => prev.filter((item) => item.id !== d.id))}
                          className="absolute top-1 right-1 h-5 w-5 rounded bg-white/90 text-rose-700 flex items-center justify-center shadow-xs"
                          title="Hapus dari draf"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Existing Gallery */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-stone-800">
                Galeri Unit Saat Ini ({vehicleDetailData?.data?.photos?.length || 0})
              </div>
              {!vehicleDetailData?.data?.photos?.length ? (
                <div className="p-6 text-center text-xs text-muted-foreground border border-dashed border-border/80 rounded-lg">
                  Belum ada foto pada unit ini. Unggah foto di atas agar tampil di Portal Publik.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {vehicleDetailData.data.photos.map((p: any) => {
                    const isPrimary = Boolean(p.isPrimary ?? p.is_primary);
                    return (
                      <div key={p.id} className="rounded-lg border border-border/80 bg-white overflow-hidden flex flex-col">
                        <div className="relative aspect-video bg-stone-100">
                          <img
                            src={p.photoUrl || p.photo_url}
                            alt={p.caption || 'Foto Mobil'}
                            className="w-full h-full object-cover"
                          />
                          {isPrimary && (
                            <Badge className="absolute top-2 left-2 bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-mono select-text">
                              Utama
                            </Badge>
                          )}
                        </div>
                        <div className="p-2 flex items-center justify-between gap-1 text-xs">
                          <span className="truncate text-stone-600">{p.caption || 'Foto Unit'}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            {!isPrimary && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Jadikan Foto Utama"
                                onClick={() => setPrimaryMutation.mutate(p.id)}
                                className="h-6 w-6 rounded-md text-amber-700 hover:bg-amber-50"
                              >
                                <Star className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              title="Hapus Foto"
                              onClick={() => setPhotoToDelete({ id: p.id, caption: p.caption })}
                              className="h-6 w-6 rounded-md text-rose-700 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2 pt-3 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handlePhotoModalOpenChange(false)}
              className="rounded-lg h-9 text-xs"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!hasUnsavedPhotoDraft || addPhotoMutation.isPending}
              onClick={handleSaveDraftPhotos}
              className="rounded-lg h-9 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {addPhotoMutation.isPending ? 'Menyimpan...' : 'Simpan Foto'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Discard Photo Draft Dialog */}
      <Dialog open={confirmDiscardOpen} onOpenChange={setConfirmDiscardOpen}>
        <DialogContent className="max-w-sm bg-white border border-border/80 rounded-lg p-5 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-stone-900">Buang Draf Foto?</DialogTitle>
            <p className="text-xs text-muted-foreground pt-1">
              Anda memiliki draf foto yang belum disimpan. Yakin ingin menutup dan membuang draf tersebut?
            </p>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-3">
            <Button type="button" variant="outline" size="sm" onClick={() => setConfirmDiscardOpen(false)} className="rounded-lg h-8 text-xs">
              Lanjut Edit
            </Button>
            <Button type="button" size="sm" onClick={closePhotoModalSafely} className="rounded-lg h-8 text-xs bg-rose-600 hover:bg-rose-700 text-white">
              Ya, Buang Draf
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete Saved Photo Dialog */}
      <Dialog open={Boolean(photoToDelete)} onOpenChange={(o) => !o && setPhotoToDelete(null)}>
        <DialogContent className="max-w-sm bg-white border border-border/80 rounded-lg p-5 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-stone-900">Hapus Foto Unit?</DialogTitle>
            <p className="text-xs text-muted-foreground pt-1">
              Foto <strong>{photoToDelete?.caption || 'ini'}</strong> akan dihapus permanen dari galeri Showroom & Portal Publik.
            </p>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-3">
            <Button type="button" variant="outline" size="sm" onClick={() => setPhotoToDelete(null)} className="rounded-lg h-8 text-xs">
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={deletePhotoMutation.isPending}
              onClick={() => photoToDelete && deletePhotoMutation.mutate(photoToDelete.id)}
              className="rounded-lg h-8 text-xs bg-rose-600 hover:bg-rose-700 text-white"
            >
              {deletePhotoMutation.isPending ? 'Menghapus...' : 'Ya, Hapus Foto'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
