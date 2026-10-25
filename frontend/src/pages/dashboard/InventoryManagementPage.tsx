import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { vehicleApi } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { VehicleListItem, VehicleStatus } from '../../types/vehicle';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog';
import {
  Plus,
  Search,
  Car,
} from 'lucide-react';

export const InventoryManagementPage: React.FC = () => {
  const { t } = useLanguage();
  const { role } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modal dialog states
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleListItem | null>(null);

  // New vehicle form state
  const [formData, setFormData] = useState({
    variantId: 1,
    vin: '',
    engineNumber: '',
    plateNumber: '',
    color: 'Platinum White Pearl',
    manufactureYear: 2025,
    price: 500000000,
    odometer: 0,
    description: '',
    photoUrl: 'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=800&q=80',
  });

  // Status update state
  const [newStatus, setNewStatus] = useState<VehicleStatus>('AVAILABLE');
  const [statusNotes, setStatusNotes] = useState('');

  // Fetch vehicles
  const { data: vehiclesData, isLoading } = useQuery({
    queryKey: ['admin-vehicles', search, statusFilter],
    queryFn: () =>
      vehicleApi.getVehicles({
        search: search || undefined,
        status: statusFilter === 'ALL' ? undefined : (statusFilter as VehicleStatus),
        limit: 50,
      }),
  });

  // Fetch variants for add modal
  const { data: variantsData } = useQuery({
    queryKey: ['variants-list'],
    queryFn: () => vehicleApi.getVariants(),
  });

  const vehicles = vehiclesData?.data?.items || [];
  const variants = variantsData?.data || [];

  // Mutation: Create Vehicle
  const createMutation = useMutation({
    mutationFn: () =>
      vehicleApi.createVehicle({
        variantId: Number(formData.variantId),
        vin: formData.vin,
        engineNumber: formData.engineNumber,
        plateNumber: formData.plateNumber || undefined,
        color: formData.color,
        manufactureYear: Number(formData.manufactureYear),
        price: Number(formData.price),
        odometer: Number(formData.odometer),
        description: formData.description || undefined,
        photos: formData.photoUrl ? [formData.photoUrl] : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-vehicles-summary'] });
      setAddModalOpen(false);
      setFormData({
        variantId: variants[0]?.id || 1,
        vin: '',
        engineNumber: '',
        plateNumber: '',
        color: 'Platinum White Pearl',
        manufactureYear: 2025,
        price: 500000000,
        odometer: 0,
        description: '',
        photoUrl: '',
      });
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Gagal menambahkan unit kendaraan.');
    },
  });

  // Mutation: Update Status
  const statusMutation = useMutation({
    mutationFn: () => {
      if (!selectedVehicle) throw new Error('No vehicle selected');
      return vehicleApi.updateStatus(selectedVehicle.id, newStatus, statusNotes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-vehicles-summary'] });
      setStatusModalOpen(false);
      setSelectedVehicle(null);
      setStatusNotes('');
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

  const getStatusBadgeClass = (status: VehicleStatus) => {
    switch (status) {
      case 'AVAILABLE':
        return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
      case 'RESERVED':
        return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
      case 'SOLD':
        return 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30';
      case 'INACTIVE':
        return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge variant="outline" className="font-mono text-[10px] uppercase mb-1">
            Backoffice Showroom Operations
          </Badge>
          <h2 className="text-2xl font-extrabold tracking-tight">
            {t('inventory.title')}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t('inventory.subtitle')}
          </p>
        </div>

        {(role === 'ADMIN' || role === 'INVENTORY_STAFF') && (
          <Button
            onClick={() => setAddModalOpen(true)}
            size="sm"
            className="rounded-[12px] h-9 text-xs font-semibold gap-1.5 self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            {t('inventory.addVehicle')}
          </Button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-[20px] bg-card border border-border flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari berdasarkan VIN, model, plat nomor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 rounded-[12px] text-xs"
          />
        </div>

        {/* Status Filter Buttons */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'AVAILABLE', 'RESERVED', 'SOLD', 'INACTIVE'].map((st) => (
            <Button
              key={st}
              variant={statusFilter === st ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter(st)}
              className="rounded-[8px] h-7 text-[10px] font-mono px-2.5"
            >
              {st}
            </Button>
          ))}
        </div>
      </div>

      {/* Inventory Data Table */}
      <div className="bg-card rounded-[20px] border border-border overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Foto</TableHead>
              <TableHead>Spesifikasi Model & Varian</TableHead>
              <TableHead>Nomor Rangka (VIN) & Mesin</TableHead>
              <TableHead>Tahun & KM</TableHead>
              <TableHead>Harga OTR</TableHead>
              <TableHead>Status Unit</TableHead>
              {(role === 'ADMIN' || role === 'INVENTORY_STAFF') && (
                <TableHead className="text-right">Aksi</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                  Memuat data inventaris kendaraan showroom...
                </TableCell>
              </TableRow>
            ) : vehicles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-xs text-muted-foreground">
                  Tidak ada unit kendaraan yang ditemukan.
                </TableCell>
              </TableRow>
            ) : (
              vehicles.map((v) => (
                <TableRow key={v.id} className="hover:bg-muted/40 transition-colors">
                  <TableCell>
                    <div className="h-10 w-14 rounded-[8px] bg-muted overflow-hidden border border-border">
                      {v.primaryPhoto ? (
                        <img src={v.primaryPhoto} alt={v.model} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          <Car className="h-4 w-4 opacity-40" />
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-bold text-xs">{v.brand} {v.model}</div>
                    <div className="text-[11px] text-muted-foreground truncate max-w-[200px]">{v.variant}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">{v.color} &bull; {v.transmission}</div>
                  </TableCell>
                  <TableCell>
                    <div className="font-mono text-xs font-semibold">{v.vin}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">{v.engineNumber}</div>
                    {v.plateNumber && (
                      <Badge variant="outline" className="text-[9px] font-mono mt-0.5 px-1 py-0">
                        {v.plateNumber}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="font-mono text-xs">{v.manufactureYear}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">{v.odometer} KM</div>
                  </TableCell>
                  <TableCell>
                    <div className="font-mono text-xs font-bold">
                      Rp {v.price.toLocaleString('id-ID')}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-[6px] text-[10px] font-mono font-bold border ${getStatusBadgeClass(
                        v.status
                      )}`}
                    >
                      {v.status}
                    </span>
                  </TableCell>
                  {(role === 'ADMIN' || role === 'INVENTORY_STAFF') && (
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openStatusModal(v)}
                        className="rounded-[8px] text-[11px] h-7 px-2.5"
                      >
                        Ubah Status
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modal Dialog: Add New Vehicle */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Tambah Unit Kendaraan Showroom</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Masukkan data nomor fisik (VIN, Mesin) dan pilih spesifikasi varian trim.
            </p>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="variantSelect">Pilihan Varian Spesifikasi *</Label>
              <select
                id="variantSelect"
                value={formData.variantId}
                onChange={(e) => setFormData({ ...formData, variantId: Number(e.target.value) })}
                className="w-full h-9 rounded-[12px] border border-input bg-card px-3 text-xs"
              >
                {variants.map((v: any) => (
                  <option key={v.id} value={v.id}>
                    {v.model?.brand?.name} {v.model?.name} - {v.name} ({v.year})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="vin">Nomor Rangka (VIN) *</Label>
              <Input
                id="vin"
                placeholder="MH1KF1234PK998877"
                value={formData.vin}
                onChange={(e) => setFormData({ ...formData, vin: e.target.value.toUpperCase() })}
                className="rounded-[12px] h-8 text-xs font-mono"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="engineNumber">Nomor Mesin *</Label>
              <Input
                id="engineNumber"
                placeholder="M20A-FXS-987654"
                value={formData.engineNumber}
                onChange={(e) => setFormData({ ...formData, engineNumber: e.target.value.toUpperCase() })}
                className="rounded-[12px] h-8 text-xs font-mono"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="color">Warna Eksterior *</Label>
              <Input
                id="color"
                placeholder="Platinum White Pearl"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                className="rounded-[12px] h-8 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="plateNumber">Plat Nomor (Opsional)</Label>
              <Input
                id="plateNumber"
                placeholder="B 1234 SSX"
                value={formData.plateNumber}
                onChange={(e) => setFormData({ ...formData, plateNumber: e.target.value.toUpperCase() })}
                className="rounded-[12px] h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="year">Tahun Pembuatan *</Label>
              <Input
                id="year"
                type="number"
                value={formData.manufactureYear}
                onChange={(e) => setFormData({ ...formData, manufactureYear: Number(e.target.value) })}
                className="rounded-[12px] h-8 text-xs font-mono"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="price">Harga Penawaran OTR (IDR) *</Label>
              <Input
                id="price"
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                className="rounded-[12px] h-8 text-xs font-mono"
                required
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="photoUrl">URL Foto Kendaraan</Label>
              <Input
                id="photoUrl"
                placeholder="https://images.unsplash.com/..."
                value={formData.photoUrl}
                onChange={(e) => setFormData({ ...formData, photoUrl: e.target.value })}
                className="rounded-[12px] h-8 text-xs"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setAddModalOpen(false)} className="rounded-[12px]">
              Batal
            </Button>
            <Button
              size="sm"
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending || !formData.vin || !formData.engineNumber}
              className="rounded-[12px]"
            >
              {createMutation.isPending ? 'Menyimpan...' : 'Simpan Unit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Dialog: Update Status */}
      <Dialog open={statusModalOpen} onOpenChange={setStatusModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Ubah Status Unit Kendaraan</DialogTitle>
            <p className="text-xs text-muted-foreground">
              {selectedVehicle?.brand} {selectedVehicle?.model} &bull; VIN: {selectedVehicle?.vin}
            </p>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Status Baru *</Label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as VehicleStatus)}
                className="w-full h-9 rounded-[12px] border border-input bg-card px-3 text-xs"
              >
                <option value="AVAILABLE">AVAILABLE (Showroom Ready)</option>
                <option value="RESERVED">RESERVED (Terkunci Booking)</option>
                <option value="SOLD">SOLD (Terjual & Serah Terima)</option>
                <option value="INACTIVE">INACTIVE (Perawatan / Nonaktif)</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label>Catatan Mutasi Status (Audit Log)</Label>
              <Input
                placeholder="Alasan perubahan status operasional..."
                value={statusNotes}
                onChange={(e) => setStatusNotes(e.target.value)}
                className="rounded-[12px] h-9 text-xs"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setStatusModalOpen(false)} className="rounded-[12px]">
              Batal
            </Button>
            <Button
              size="sm"
              onClick={() => statusMutation.mutate()}
              disabled={statusMutation.isPending}
              className="rounded-[12px]"
            >
              {statusMutation.isPending ? 'Menyimpan...' : 'Perbarui Status'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
