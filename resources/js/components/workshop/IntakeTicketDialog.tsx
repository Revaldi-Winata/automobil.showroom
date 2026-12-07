import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { workshopApi, crmApi, vehicleApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { MechanicItem, WorkOrderServiceType } from '../../types/workshop';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { NumericInput } from '../ui/numeric-input';
import { Label } from '../ui/label';
import { Checkbox } from '../ui/checkbox';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Ticket, Check } from 'lucide-react';

interface IntakeTicketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeMechanics: MechanicItem[];
  onSuccess?: (order?: any) => void;
}

export const IntakeTicketDialog: React.FC<IntakeTicketDialogProps> = ({
  open,
  onOpenChange,
  activeMechanics,
  onSuccess,
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [serviceType, setServiceType] = useState<WorkOrderServiceType>('GENERAL_SERVICE_EXTERNAL');
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInVehicle, setWalkInVehicle] = useState('');
  const [walkInPlate, setWalkInPlate] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [intakeMileage, setIntakeMileage] = useState<number>(15000);
  const [intakeComplaint, setIntakeComplaint] = useState('');
  const [intakeMechanicIds, setIntakeMechanicIds] = useState<number[]>([]);
  const [isAftersalesWarranty, setIsAftersalesWarranty] = useState(false);

  const { data: customersRes } = useQuery({
    queryKey: ['workshop-customers-select'],
    queryFn: () => crmApi.getCustomers({ limit: 100 }),
    enabled: open && serviceType === 'AFTERSALES_SHOWROOM',
    staleTime: 30_000,
    gcTime: 300_000,
  });

  const { data: vehiclesRes } = useQuery({
    queryKey: ['workshop-vehicles-select'],
    queryFn: () => vehicleApi.getVehicles({ limit: 100 }),
    enabled: open && serviceType !== 'GENERAL_SERVICE_EXTERNAL',
    staleTime: 30_000,
    gcTime: 300_000,
  });

  const rawCust = customersRes?.data;
  const customersList: any[] = Array.isArray(rawCust?.items) ? rawCust.items : Array.isArray(rawCust) ? rawCust : [];
  const rawVeh = vehiclesRes?.data;
  const vehiclesList: any[] = Array.isArray(rawVeh?.items) ? rawVeh.items : Array.isArray(rawVeh) ? rawVeh : [];

  const resetForm = () => {
    setServiceType('GENERAL_SERVICE_EXTERNAL');
    setWalkInName('');
    setWalkInPhone('');
    setWalkInVehicle('');
    setWalkInPlate('');
    setSelectedCustomerId('');
    setSelectedVehicleId('');
    setIntakeMileage(15000);
    setIntakeComplaint('');
    setIntakeMechanicIds([]);
    setIsAftersalesWarranty(false);
  };

  const intakeMutation = useMutation({
    mutationFn: (payload: any) => workshopApi.createIntakeTicket(payload),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-summary-analytics'] });
      if (intakeMechanicIds.length > 0) {
        queryClient.invalidateQueries({ queryKey: ['workshop-mechanics-list'] });
      }
      onOpenChange(false);
      resetForm();
      const order = res?.data;
      toast.success(res?.message || `Antrean ${order?.queue_number || ''} berhasil dibuat.`, 'Tiket Antrean Dibuat');
      onSuccess?.(order);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menerbitkan antrean.', 'Gagal');
    },
  });

  const toggleMechanic = (id: number) => {
    setIntakeMechanicIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intakeComplaint.trim()) {
      toast.error('Isi keluhan atau kebutuhan servis kendaraan.', 'Form Belum Lengkap');
      return;
    }

    const payload: any = {
      serviceType,
      currentMileage: Number(intakeMileage) || 0,
      customerComplaint: intakeComplaint.trim(),
      isAftersalesWarranty: serviceType === 'AFTERSALES_SHOWROOM' ? isAftersalesWarranty : false,
    };
    if (intakeMechanicIds.length > 0) payload.mechanicIds = intakeMechanicIds;

    if (serviceType === 'GENERAL_SERVICE_EXTERNAL') {
      if (!walkInName.trim() || !walkInVehicle.trim() || !walkInPlate.trim()) {
        toast.error('Lengkapi Nama Pelanggan, Nama Mobil, dan Nomor Polisi.', 'Form Belum Lengkap');
        return;
      }
      payload.customerName = walkInName.trim();
      payload.customerPhone = walkInPhone.trim() || undefined;
      payload.externalVehicleName = walkInVehicle.trim();
      payload.externalLicensePlate = walkInPlate.toUpperCase().trim();
    } else if (serviceType === 'AFTERSALES_SHOWROOM') {
      if (!selectedCustomerId) {
        toast.error('Pilih pelanggan showroom terlebih dahulu.', 'Form Belum Lengkap');
        return;
      }
      payload.customerId = Number(selectedCustomerId);
      if (selectedVehicleId) payload.vehicleId = Number(selectedVehicleId);
    } else {
      if (!selectedVehicleId) {
        toast.error('Pilih unit stok showroom yang akan direkondisi.', 'Form Belum Lengkap');
        return;
      }
      payload.vehicleId = Number(selectedVehicleId);
    }
    intakeMutation.mutate(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto font-sans">
        <DialogHeader className="pb-2 border-b border-border/70">
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Ticket className="w-4 h-4 text-primary" />
            Ambil Nomor Antrean Servis
          </DialogTitle>
          <DialogDescription className="text-xs">
            Pelanggan datang langsung tidak memerlukan akun. Pilih mekanik langsung atau kosongkan untuk masuk Antrean Tunggu.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3 text-xs pt-1">
          <div>
            <Label className="text-xs font-semibold block mb-1">Jenis Layanan *</Label>
            <Select value={serviceType} onValueChange={(v) => setServiceType(v as WorkOrderServiceType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="GENERAL_SERVICE_EXTERNAL" className="text-xs">Servis Umum (Walk-In Tanpa Akun)</SelectItem>
                <SelectItem value="AFTERSALES_SHOWROOM" className="text-xs">Pelanggan Showroom / Klaim Garansi 1 Thn</SelectItem>
                <SelectItem value="INTERNAL_RECONDITION" className="text-xs">Rekondisi Internal Stok Showroom (HPP)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {serviceType === 'GENERAL_SERVICE_EXTERNAL' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div><Label className="text-xs font-semibold block mb-1">Nama Pelanggan *</Label><Input value={walkInName} onChange={(e) => setWalkInName(e.target.value)} placeholder="cth: Bapak Budi" className="h-8 text-xs" required /></div>
              <div><Label className="text-xs font-semibold block mb-1">No. HP / WhatsApp</Label><NumericInput value={walkInPhone} onValueChange={setWalkInPhone} placeholder="081234567890" /></div>
              <div><Label className="text-xs font-semibold block mb-1">Merek & Tipe Mobil *</Label><Input value={walkInVehicle} onChange={(e) => setWalkInVehicle(e.target.value)} placeholder="cth: Honda Brio 2022" className="h-8 text-xs" required /></div>
              <div><Label className="text-xs font-semibold block mb-1">Nomor Polisi *</Label><Input value={walkInPlate} onChange={(e) => setWalkInPlate(e.target.value.toUpperCase())} placeholder="B 1234 XYZ" className="h-8 text-xs font-mono font-bold uppercase" required /></div>
            </div>
          )}
          {serviceType === 'AFTERSALES_SHOWROOM' && (
            <div className="space-y-2.5">
              <div>
                <Label className="text-xs font-semibold block mb-1">Pilih Pelanggan Showroom *</Label>
                <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="-- Pilih Pelanggan --" /></SelectTrigger>
                  <SelectContent>{customersList.map((c: any) => <SelectItem key={c.id} value={String(c.id)}>{c.fullName || c.full_name} ({c.phone})</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-semibold block mb-1">Pilih Unit Mobil (Opsional)</Label>
                <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="-- Pilih Unit Showroom --" /></SelectTrigger>
                  <SelectContent>{vehiclesList.map((v: any) => <SelectItem key={v.id} value={String(v.id)}>{v.variant?.model?.brand?.name} {v.variant?.model?.name} ({v.plateNumber || v.plate_number || v.vin})</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <label className="flex items-center gap-2 cursor-pointer p-2 bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold text-xs">
                <Checkbox checked={isAftersalesWarranty} onCheckedChange={(c) => setIsAftersalesWarranty(!!c)} />
                <span>Gunakan Garansi 1 Tahun Showroom (Subsidi Jasa)</span>
              </label>
            </div>
          )}
          {serviceType === 'INTERNAL_RECONDITION' && (
            <div>
              <Label className="text-xs font-semibold block mb-1">Pilih Unit Stok Showroom *</Label>
              <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId}>
                <SelectTrigger className="w-full"><SelectValue placeholder="-- Pilih Mobil Stok Showroom --" /></SelectTrigger>
                <SelectContent>{vehiclesList.map((v: any) => <SelectItem key={v.id} value={String(v.id)}>{v.variant?.model?.brand?.name} {v.variant?.model?.name} ({v.vin}) — {v.status}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div><Label className="text-xs font-semibold block mb-1">Odometer (KM)</Label><NumericInput value={intakeMileage} onValueChange={(val) => setIntakeMileage(Number(val) || 0)} /></div>
          <div>
            <Label className="text-xs font-semibold block mb-1">Pilih Mekanik (Opsional — Bisa lebih dari 1)</Label>
            <div className="border border-border max-h-32 overflow-y-auto divide-y divide-border/50 bg-muted/10">
              {activeMechanics.map((m) => {
                const checked = intakeMechanicIds.includes(m.id);
                return (
                  <button key={m.id} type="button" onClick={() => toggleMechanic(m.id)} className={`w-full px-3 py-2 flex items-center justify-between text-left text-xs transition-colors ${checked ? 'bg-primary/10 font-semibold text-foreground' : 'hover:bg-muted/30'}`}>
                    <span className="flex items-center gap-2">
                      <span className={`w-4 h-4 rounded flex items-center justify-center ${checked ? 'bg-primary text-primary-foreground' : 'border border-border bg-background'}`}>{checked && <Check className="w-3 h-3 stroke-[3]" />}</span>
                      {m.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{m.status === 'AVAILABLE' ? 'Tersedia' : 'Bertugas'}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div><Label className="text-xs font-semibold block mb-1">Keluhan / Permintaan Servis *</Label><Textarea rows={2} value={intakeComplaint} onChange={(e) => setIntakeComplaint(e.target.value)} placeholder="cth: Servis berkala, ganti oli, cek rem bergetar." className="text-xs resize-none" required /></div>
          <DialogFooter className="pt-2 border-t border-border/70 gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>Batal</Button>
            <Button type="submit" size="sm" disabled={intakeMutation.isPending} className="font-semibold">{intakeMutation.isPending ? 'Memproses...' : 'Terbitkan Nomor Antrean'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
