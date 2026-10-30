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
import {
  Search,
  Car,
  RotateCcw,
  MapPin,
  Calendar,
  MoreHorizontal,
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

  const [selectedVehicle, setSelectedVehicle] = useState<VehicleListItem | null>(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<VehicleStatus>('AVAILABLE');
  const [statusNotes, setStatusNotes] = useState('');

  // Status mutation
  const statusMutation = useMutation({
    mutationFn: () => {
      if (!selectedVehicle) throw new Error('No vehicle selected');
      return vehicleApi.updateStatus(selectedVehicle.id, newStatus, statusNotes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      setStatusModalOpen(false);
      setSelectedVehicle(null);
      setStatusNotes('');
      alert('Status operasional unit berhasil diperbarui!');
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Gagal memperbarui status unit.');
    },
  });

  const openStatusModal = (vehicle: VehicleListItem) => {
    setSelectedVehicle(vehicle);
    setNewStatus(vehicle.status);
    setStatusNotes('');
    setStatusModalOpen(true);
  };

  const getStatusBadge = (status: VehicleStatus) => {
    switch (status) {
      case 'AVAILABLE':
        return <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] font-mono">AVAILABLE (Siap Jual)</Badge>;
      case 'RESERVED':
        return <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] font-mono">RESERVED (Terkunci SPK)</Badge>;
      case 'SOLD':
        return <Badge className="bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30 text-[10px] font-mono">SOLD (Terjual)</Badge>;
      case 'INACTIVE':
        return <Badge className="bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 text-[10px] font-mono">INACTIVE (Rekondisi)</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Helper untuk menentukan plat ganjil/genap dari nomor polisi
  const getPlatePolicyBadge = (plate?: string, explicitPolicy?: string) => {
    if (explicitPolicy) {
      return (
        <Badge variant="outline" className="text-[10px] font-mono bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700">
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
      <Badge variant="outline" className="text-[10px] font-mono bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700">
        {isEven ? 'Genap' : 'Ganjil'}
      </Badge>
    );
  };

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
              <SelectItem value="AVAILABLE">AVAILABLE (Siap Jual)</SelectItem>
              <SelectItem value="RESERVED">RESERVED (Booking)</SelectItem>
              <SelectItem value="SOLD">SOLD (Terjual)</SelectItem>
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
                        HPP: Rp {Number(v.purchaseCost).toLocaleString('id-ID')}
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
                        <DropdownMenuContent align="end" className="w-44 rounded-[10px]">
                          <DropdownMenuItem
                            onClick={() => openStatusModal(v)}
                            className="text-xs cursor-pointer flex items-center gap-2"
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

      {/* Status Update Modal */}
      <Dialog open={statusModalOpen} onOpenChange={setStatusModalOpen}>
        <DialogContent className="max-w-md bg-[#FAFAFA] dark:bg-[#141517] border-zinc-200 dark:border-zinc-800 rounded-[20px] p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
              Mutasi Status Unit Showroom
            </DialogTitle>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Ubah status operasional kendaraan #{selectedVehicle?.id} ({selectedVehicle?.brand} {selectedVehicle?.model})
            </p>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-xs">Status Baru</Label>
              <Select
                value={newStatus}
                onValueChange={(val) => setNewStatus(val as VehicleStatus)}
              >
                <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-white dark:bg-zinc-900">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AVAILABLE">AVAILABLE (Tersedia / Siap Jual)</SelectItem>
                  <SelectItem value="RESERVED">RESERVED (Terkunci Booking / SPK)</SelectItem>
                  <SelectItem value="SOLD">SOLD (Telah Terjual & Serah Terima)</SelectItem>
                  <SelectItem value="INACTIVE">INACTIVE (Masuk Bengkel Rekondisi / Non-aktif)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Alasan / Catatan Riwayat Mutasi</Label>
              <Textarea
                rows={3}
                placeholder="Catat alasan pemindahan status unit (misal: masuk bengkel detailing, booking DP konsumen, dsb)..."
                value={statusNotes}
                onChange={(e) => setStatusNotes(e.target.value)}
                className="text-xs rounded-[8px] mt-1 bg-white dark:bg-zinc-900"
                required
              />
            </div>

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
                disabled={statusMutation.isPending || !statusNotes.trim()}
                className="rounded-[8px] h-9 text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
              >
                {statusMutation.isPending ? 'Menyimpan...' : 'Simpan Mutasi Status'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
