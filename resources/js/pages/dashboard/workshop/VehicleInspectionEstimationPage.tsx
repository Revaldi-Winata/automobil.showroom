import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { workshopApi, sparePartsApi, mechanicApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { WorkOrderItem, SparePartItem, MechanicItem } from '../../../types/workshop';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Textarea } from '../../../components/ui/textarea';
import { Badge } from '../../../components/ui/badge';
import { Card } from '../../../components/ui/card';
import { Label } from '../../../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../../components/ui/dialog';
import {
  ArrowLeft,
  CheckSquare,
  ShieldCheck,
  Search,
  Plus,
  Minus,
  Check,
  ClipboardList,
  Users,
  XCircle,
  Printer,
  CheckCircle2,
  Save,
  Lock,
} from 'lucide-react';

interface ChecklistItem {
  id: string;
  category: string;
  component: string;
  condition: 'OK' | 'SERVICE' | 'REPLACE';
  notes: string;
}

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: 'eng-1', category: 'Mesin & Ruang Bakar', component: 'Ketinggian & Kualitas Oli Mesin', condition: 'OK', notes: '' },
  { id: 'eng-2', category: 'Mesin & Ruang Bakar', component: 'Filter Oli Mesin', condition: 'SERVICE', notes: 'Ganti berkala' },
  { id: 'eng-3', category: 'Mesin & Ruang Bakar', component: 'Kondisi Busi Pengapian', condition: 'OK', notes: '' },
  { id: 'eng-4', category: 'Mesin & Ruang Bakar', component: 'Air Radiator & Reservoir Coolant', condition: 'OK', notes: '' },
  { id: 'eng-5', category: 'Mesin & Ruang Bakar', component: 'Tali Kipas / Drive Belt', condition: 'OK', notes: '' },
  { id: 'brk-1', category: 'Sistem Pengereman', component: 'Kampas Rem Depan (Front Brake Pad)', condition: 'OK', notes: 'Ketebalan aman' },
  { id: 'brk-2', category: 'Sistem Pengereman', component: 'Kampas Rem Belakang (Rear Pad/Shoe)', condition: 'OK', notes: '' },
  { id: 'brk-3', category: 'Sistem Pengereman', component: 'Minyak Rem & Kebocoran Selang Master', condition: 'OK', notes: '' },
  { id: 'sus-1', category: 'Kaki-kaki & Suspensi', component: 'Shock Absorber Depan & Belakang', condition: 'OK', notes: '' },
  { id: 'sus-2', category: 'Kaki-kaki & Suspensi', component: 'Tie Rod End & Rack End Kemudi', condition: 'OK', notes: '' },
  { id: 'sus-3', category: 'Kaki-kaki & Suspensi', component: 'Bushing Arm & Karet Stabilizer', condition: 'OK', notes: '' },
  { id: 'ele-1', category: 'Kelistrikan & Penerangan', component: 'Kondisi Aki & Tegangan Pengisian', condition: 'OK', notes: '12.6V Sehat' },
  { id: 'ele-2', category: 'Kelistrikan & Penerangan', component: 'Lampu Utama, Senja, Sein & Rem', condition: 'OK', notes: '' },
  { id: 'tyr-1', category: 'Roda & Ban', component: 'Tekanan Angin & Alur 4 Roda', condition: 'OK', notes: '32 PSI Rata' },
];

export const VehicleInspectionEstimationPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const workOrderId = Number(id);

  const { data: woRes, isLoading: isWOLoading } = useQuery({
    queryKey: ['workshop-order-detail', workOrderId],
    queryFn: () => workshopApi.getWorkOrderById(workOrderId),
    enabled: !isNaN(workOrderId),
  });

  const { data: partsRes } = useQuery({
    queryKey: ['spare-parts-inventory-list'],
    queryFn: () => sparePartsApi.getSpareParts({ limit: 200 }),
  });

  const { data: mechanicsRes } = useQuery({
    queryKey: ['mechanics-select-list'],
    queryFn: () => mechanicApi.getMechanics(),
  });

  const workOrder: WorkOrderItem | undefined = woRes?.data;
  const spareParts: SparePartItem[] = Array.isArray(partsRes?.data) ? partsRes.data : [];
  const mechanics: MechanicItem[] = Array.isArray(mechanicsRes?.data) ? mechanicsRes.data : [];

  const [selectedMechanicIds, setSelectedMechanicIds] = useState<number[]>([]);
  const [odometerKm, setOdometerKm] = useState<number>(0);
  const [laborCost, setLaborCost] = useState<number>(150000);
  const [diagnosticResult, setDiagnosticResult] = useState('');
  const [mechanicNotes, setMechanicNotes] = useState('');
  const [checklist, setChecklist] = useState<ChecklistItem[]>(DEFAULT_CHECKLIST);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);

  const [initialPartsMap, setInitialPartsMap] = useState<Record<number, number>>({});
  const [selectedPartsMap, setSelectedPartsMap] = useState<Record<number, number>>({});
  const [partSearch, setPartSearch] = useState('');

  const getPartPrice = (p: SparePartItem) => Number(p.unit_price ?? p.unitPrice ?? 0);
  const getPartStock = (p: SparePartItem) => Number(p.stock_quantity ?? p.stockQuantity ?? 0);
  const getPartNumber = (p: SparePartItem) => p.part_number || p.partNumber || '-';
  const getPartUom = (p: SparePartItem) => p.unit_of_measure || p.unitOfMeasure || 'PCS';

  useEffect(() => {
    if (workOrder) {
      const assignedList = Array.isArray(workOrder.mechanics) && workOrder.mechanics.length > 0
        ? workOrder.mechanics.map((m) => m.id)
        : workOrder.mechanic_id
          ? [workOrder.mechanic_id]
          : [];
      setSelectedMechanicIds(assignedList);

      if (workOrder.current_mileage) setOdometerKm(Number(workOrder.current_mileage));
      if (workOrder.labor_cost !== undefined) setLaborCost(Number(workOrder.labor_cost) || 150000);
      if (workOrder.diagnostic_result) setDiagnosticResult(workOrder.diagnostic_result);
      if (workOrder.mechanic_handwritten_notes) setMechanicNotes(workOrder.mechanic_handwritten_notes);
      if (workOrder.standard_checklist_data && Array.isArray(workOrder.standard_checklist_data)) {
        setChecklist(workOrder.standard_checklist_data);
      }

      const rawParts = workOrder.parts_used || workOrder.partsUsed || [];
      if (Array.isArray(rawParts)) {
        const pMap: Record<number, number> = {};
        rawParts.forEach((p: any) => {
          const pid = p.spare_part_id || p.sparePartId;
          if (pid) pMap[pid] = p.quantity;
        });
        setInitialPartsMap(pMap);
        setSelectedPartsMap(pMap);
      }
    }
  }, [workOrder]);

  const isLocked = Boolean(
    workOrder && ['IN_PROGRESS', 'COMPLETED', 'CLOSED', 'CANCELLED'].includes(workOrder.status)
  );

  const activeMechanics = useMemo(
    () => mechanics.filter((m) => m.status !== 'INACTIVE' && m.status !== 'OFF'),
    [mechanics]
  );

  const invalidateWorkshop = () => {
    queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
    queryClient.invalidateQueries({ queryKey: ['workshop-order-detail', workOrderId] });
    queryClient.invalidateQueries({ queryKey: ['mechanics-list'] });
    queryClient.invalidateQueries({ queryKey: ['mechanics-select-list'] });
    queryClient.invalidateQueries({ queryKey: ['workshop-mechanics-list'] });
    queryClient.invalidateQueries({ queryKey: ['spare-parts-inventory-list'] });
  };

  const saveEstimationMutation = useMutation({
    mutationFn: async ({ payload, openPrint }: { payload: any; openPrint: boolean }) => {
      const res = await workshopApi.submitEstimation(workOrderId, payload);
      return { res, openPrint };
    },
    onSuccess: ({ openPrint }) => {
      invalidateWorkshop();
      setIsSaveModalOpen(false);
      toast.success(
        openPrint
          ? 'Estimasi disimpan. Membuka lembar estimasi untuk dicetak.'
          : 'Perubahan estimasi & alokasi sparepart berhasil disimpan.',
        'Estimasi Tersimpan'
      );
      if (openPrint) {
        window.open(`/dashboard/workshop/invoices/${workOrderId}`, '_blank');
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan estimasi.', 'Gagal');
    },
  });

  const confirmAndStartMutation = useMutation({
    mutationFn: async (payload: any) => {
      await workshopApi.submitEstimation(workOrderId, payload);
      return workshopApi.startWorkOrder(workOrderId);
    },
    onSuccess: () => {
      invalidateWorkshop();
      toast.success('Servis dikonfirmasi dan pengerjaan dimulai.', 'Servis Dimulai');
      navigate('/dashboard/workshop/orders');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memulai eksekusi servis.', 'Gagal');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => workshopApi.cancelWorkOrder(workOrderId),
    onSuccess: () => {
      invalidateWorkshop();
      setIsCancelConfirmOpen(false);
      toast.success('SPK dibatalkan dan alokasi stok telah dipulihkan.', 'SPK Dibatalkan');
      navigate('/dashboard/workshop/orders');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal membatalkan SPK.', 'Gagal');
    },
  });

  const toggleMechanic = (mechId: number) => {
    if (isLocked) return;
    setSelectedMechanicIds((prev) =>
      prev.includes(mechId) ? prev.filter((idVal) => idVal !== mechId) : [...prev, mechId]
    );
  };

  const togglePart = (partId: number) => {
    if (isLocked) return;
    setSelectedPartsMap((prev) => {
      const next = { ...prev };
      if (next[partId]) {
        delete next[partId];
      } else {
        next[partId] = 1;
      }
      return next;
    });
  };

  const updateQuantity = (partId: number, delta: number, maxAllowed: number) => {
    if (isLocked) return;
    setSelectedPartsMap((prev) => {
      const curr = prev[partId] || 1;
      const nextQty = Math.min(Math.max(1, maxAllowed), Math.max(1, curr + delta));
      return { ...prev, [partId]: nextQty };
    });
  };

  const updateChecklistCondition = (itemId: string, condition: 'OK' | 'SERVICE' | 'REPLACE') => {
    if (isLocked) return;
    setChecklist((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, condition } : item))
    );
  };

  const filteredParts = useMemo(() => {
    if (!partSearch.trim()) return spareParts;
    const q = partSearch.toLowerCase();
    return spareParts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        getPartNumber(p).toLowerCase().includes(q) ||
        p.category?.name?.toLowerCase().includes(q)
    );
  }, [spareParts, partSearch]);

  const totalPartsCost = useMemo(() => {
    let sum = 0;
    Object.entries(selectedPartsMap).forEach(([idStr, qty]) => {
      const part = spareParts.find((p) => p.id === Number(idStr));
      if (part) {
        sum += getPartPrice(part) * qty;
      }
    });
    return sum;
  }, [selectedPartsMap, spareParts]);

  const grossTotal = (Number(laborCost) || 0) + totalPartsCost;
  const isWarranty = Boolean(workOrder?.is_aftersales_warranty);
  const warrantyDiscount = isWarranty ? (Number(laborCost) || 0) : 0;
  const netTotal = Math.max(0, grossTotal - warrantyDiscount);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const getPayload = () => {
    const partsPayload = Object.entries(selectedPartsMap).map(([idStr, qty]) => ({
      spare_part_id: Number(idStr),
      quantity: qty,
    }));

    return {
      mechanicIds: selectedMechanicIds,
      laborCost: Number(laborCost) || 0,
      currentMileage: Number(odometerKm) || 0,
      diagnosticResult: diagnosticResult || 'Pemeriksaan fisik sistem selesai.',
      mechanicHandwrittenNotes: mechanicNotes,
      standardChecklistData: checklist,
      parts: partsPayload,
      isAftersalesWarranty: isWarranty,
      warrantyDiscountAmount: warrantyDiscount,
    };
  };

  const handleStartWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;
    if (selectedMechanicIds.length === 0) {
      toast.error('Mohon pilih minimal 1 mekanik sebelum memulai pengerjaan.', 'Mekanik Belum Dipilih');
      return;
    }
    confirmAndStartMutation.mutate(getPayload());
  };

  if (isWOLoading) {
    return (
      <div className="py-20 text-center text-xs text-muted-foreground font-sans">
        Memuat data SPK servis...
      </div>
    );
  }

  if (!workOrder) {
    return (
      <div className="py-20 text-center text-xs text-muted-foreground font-sans">
        Data SPK Servis tidak ditemukan.
      </div>
    );
  }

  const customerName = workOrder.customer?.fullName || workOrder.customer?.full_name || workOrder.customer_name || 'Pelanggan Umum';
  const vehicleName = workOrder.display_vehicle_name || workOrder.external_vehicle_name || 'Mobil Pelanggan';
  const licensePlate = workOrder.display_license_plate || workOrder.external_license_plate || '-';

  return (
    <div className="workshop-modular-ui space-y-6 font-sans max-w-6xl mx-auto pb-16">
      <div className="flex items-center justify-between border-b border-border/70 pb-3 gap-2">
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="rounded-[10px] text-xs h-8 text-muted-foreground hover:text-foreground">
            <Link to="/dashboard/workshop/orders">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Kembali ke SPK Servis
            </Link>
          </Button>
          <span className="text-muted-foreground/50">/</span>
          <span className="text-xs font-semibold text-foreground">
            Detail & Estimasi SPK #{workOrder.order_number}
          </span>
        </div>
      </div>

      {isLocked && (
        <div className="p-3.5 rounded-[12px] bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              SPK berstatus <strong>{workOrder.status}</strong> (mode baca saja). Penambahan part susulan dapat dilakukan dari menu titik tiga pada tabel Operasional SPK.
            </span>
          </div>
          <Button asChild size="sm" variant="outline" className="h-7 text-[11px] rounded-[8px] shrink-0">
            <Link to={`/dashboard/workshop/invoices/${workOrder.id}`} target="_blank">
              <Printer className="w-3.5 h-3.5 mr-1" />
              Lihat Dokumen
            </Link>
          </Button>
        </div>
      )}

      <div className="p-4 rounded-[16px] bg-card border border-border/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="ws-title font-bold text-foreground">{vehicleName}</h1>
            <span className="font-mono font-bold px-2 py-0.5 rounded bg-neutral-200 text-neutral-900 text-xs">
              {licensePlate}
            </span>
            <Badge variant="outline" className="border-indigo-500 text-indigo-700 bg-indigo-50 text-[10px] font-semibold">
              {workOrder.queue_number || `A-${workOrder.id}`}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Pemilik: <strong className="text-foreground">{customerName}</strong> • Odometer: {Number(workOrder.current_mileage || 0).toLocaleString()} KM
          </p>
          <p className="text-xs text-muted-foreground italic">
            Keluhan: &ldquo;{workOrder.customer_complaint || 'Pemeriksaan berkala'}&rdquo;
          </p>
        </div>

        {isWarranty && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-semibold shrink-0">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Garansi Showroom 1 Thn (Subsidi Jasa)
          </div>
        )}
      </div>

      <form onSubmit={handleStartWork} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <div className="p-5 rounded-[16px] bg-card border border-border/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <div className="flex items-center gap-2 text-foreground font-bold text-sm">
                <Users className="w-4 h-4 text-primary" />
                <span>1. Penugasan Mekanik, Odometer & Biaya Jasa</span>
              </div>
              <span className="text-xs font-semibold text-primary">
                {selectedMechanicIds.length} Mekanik Dipilih
              </span>
            </div>

            <div className="space-y-2">
              <Label className="font-semibold text-foreground block text-xs">
                Pilih Mekanik (Bisa lebih dari 1) *
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeMechanics.map((m) => {
                  const isSelected = selectedMechanicIds.includes(m.id);
                  const statusLabel = m.status === 'AVAILABLE' ? 'Tersedia' : 'Bertugas';
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={isLocked}
                      onClick={() => toggleMechanic(m.id)}
                      className={`flex items-center justify-between px-3 py-2 rounded-[10px] border text-left text-xs transition-colors ${
                        isSelected
                          ? 'border-primary bg-primary/5 text-foreground font-semibold'
                          : 'border-border bg-background hover:bg-muted/40 text-muted-foreground'
                      } ${isLocked ? 'opacity-70 cursor-default' : 'cursor-pointer'}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-primary text-primary-foreground'
                              : 'border border-neutral-400 bg-background'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <div className="truncate">
                          <div className="text-foreground truncate">{m.name}</div>
                          <div className="text-[10px] text-muted-foreground truncate">
                            {m.specialization}
                          </div>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10px] shrink-0 ml-2 ${
                          m.status === 'AVAILABLE'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-blue-200 bg-blue-50 text-blue-700'
                        }`}
                      >
                        {statusLabel}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <Label className="font-semibold text-foreground block mb-1 text-xs">
                  Odometer Aktual (KM) *
                </Label>
                <Input
                  type="number"
                  disabled={isLocked}
                  value={odometerKm}
                  onChange={(e) => setOdometerKm(Number(e.target.value))}
                  className="h-9 text-xs rounded-[10px] font-mono font-semibold"
                  required
                />
              </div>

              <div>
                <Label className="font-semibold text-foreground block mb-1 text-xs">
                  Biaya Jasa Servis (Rp) *
                </Label>
                <Input
                  type="number"
                  disabled={isLocked}
                  value={laborCost}
                  onChange={(e) => setLaborCost(Number(e.target.value))}
                  className="h-9 text-xs rounded-[10px] font-mono font-bold"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <Label className="font-semibold text-foreground block mb-1 text-xs">
                  Laporan Pengecekan Mekanik
                </Label>
                <Textarea
                  rows={2}
                  disabled={isLocked}
                  value={diagnosticResult}
                  onChange={(e) => setDiagnosticResult(e.target.value)}
                  placeholder="cth: Oli pekat, filter oli kotor, kampas rem depan tipis."
                  className="text-xs rounded-[10px] resize-none"
                />
              </div>
              <div>
                <Label className="font-semibold text-foreground block mb-1 text-xs">
                  Catatan Tambahan / Negosiasi
                </Label>
                <Textarea
                  rows={2}
                  disabled={isLocked}
                  value={mechanicNotes}
                  onChange={(e) => setMechanicNotes(e.target.value)}
                  placeholder="cth: Customer tunda ganti kampas rem."
                  className="text-xs rounded-[10px] resize-none"
                />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-[16px] bg-card border border-border/80 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <div className="flex items-center gap-2 text-foreground font-bold text-sm">
                <CheckSquare className="w-4 h-4 text-primary" />
                <span>2. Pilihan Item Sparepart</span>
              </div>
              <span className="text-xs font-semibold text-primary">
                {Object.keys(selectedPartsMap).length} Item Dipilih
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
              <Input
                value={partSearch}
                onChange={(e) => setPartSearch(e.target.value)}
                placeholder="Cari nama atau kode sparepart..."
                className="pl-9 h-9 text-xs rounded-[10px]"
              />
            </div>

            <div className="border border-border/70 rounded-[12px] divide-y divide-border/60 max-h-72 overflow-y-auto bg-muted/10">
              {filteredParts.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Tidak ditemukan suku cadang dengan kata kunci &ldquo;{partSearch}&rdquo;.
                </div>
              ) : (
                filteredParts.map((part) => {
                  const isChecked = Boolean(selectedPartsMap[part.id]);
                  const qty = selectedPartsMap[part.id] || 1;
                  const warehouseStock = getPartStock(part);
                  const alreadyOnSpk = initialPartsMap[part.id] || 0;
                  const maxAllowedStock = warehouseStock + alreadyOnSpk;
                  const price = getPartPrice(part);
                  const partNo = getPartNumber(part);
                  const uom = getPartUom(part);
                  const isOutOfStock = maxAllowedStock <= 0;

                  return (
                    <div
                      key={part.id}
                      className={`p-3 flex items-center justify-between gap-3 text-xs transition-colors ${
                        isChecked ? 'bg-primary/5' : 'hover:bg-muted/30'
                      } ${isOutOfStock && !isChecked ? 'opacity-50' : ''}`}
                    >
                      <div
                        onClick={() => (!isOutOfStock || isChecked) && togglePart(part.id)}
                        className={`flex items-start gap-3 flex-1 select-none ${isLocked ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        <div className="mt-0.5">
                          {isChecked ? (
                            <div className="w-4 h-4 rounded bg-primary text-primary-foreground flex items-center justify-center">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-4 h-4 rounded border border-neutral-400 bg-background" />
                          )}
                        </div>

                        <div>
                          <div className="font-semibold text-foreground flex items-center gap-2">
                            {part.name}
                            {part.category?.name && (
                              <span className="text-[10px] font-normal px-1.5 py-0.2 rounded bg-muted text-muted-foreground">
                                {part.category.name}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
                            {partNo} • {formatCurrency(price)} / {uom}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${
                            warehouseStock <= 0 && !isChecked
                              ? 'border-destructive text-destructive'
                              : 'border-neutral-300 text-neutral-600'
                          }`}
                        >
                          Stok: {warehouseStock} {uom}
                        </Badge>

                        {isChecked && (
                          <div className="flex items-center border border-border rounded-[8px] bg-background p-0.5 shadow-xs">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={isLocked}
                              onClick={() => updateQuantity(part.id, -1, maxAllowedStock)}
                              className="h-6 w-6 rounded-[6px]"
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-6 text-center font-bold text-xs font-mono">
                              {qty}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={isLocked || qty >= maxAllowedStock}
                              onClick={() => updateQuantity(part.id, 1, maxAllowedStock)}
                              className="h-6 w-6 rounded-[6px]"
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="p-5 rounded-[16px] bg-card border border-border/80 shadow-xs space-y-3.5">
            <div className="flex items-center gap-2 text-foreground font-bold text-sm border-b border-border/60 pb-2">
              <ClipboardList className="w-4 h-4 text-primary" />
              <span>3. Checklist Kondisi Mobil Keseluruhan</span>
            </div>

            <div className="divide-y divide-border/60">
              {checklist.map((item) => (
                <div key={item.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-foreground">{item.component}</span>
                    <span className="text-[11px] text-muted-foreground ml-2">({item.category})</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => updateChecklistCondition(item.id, 'OK')}
                      className={`px-2.5 py-1 rounded-[6px] text-[11px] font-semibold transition-colors ${
                        item.condition === 'OK'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      Bagus / OK
                    </button>
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => updateChecklistCondition(item.id, 'SERVICE')}
                      className={`px-2.5 py-1 rounded-[6px] text-[11px] font-semibold transition-colors ${
                        item.condition === 'SERVICE'
                          ? 'bg-amber-500 text-white'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      Perlu Servis
                    </button>
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => updateChecklistCondition(item.id, 'REPLACE')}
                      className={`px-2.5 py-1 rounded-[6px] text-[11px] font-semibold transition-colors ${
                        item.condition === 'REPLACE'
                          ? 'bg-rose-600 text-white'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      Perlu Ganti
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:sticky lg:top-6">
          <Card className="p-5 rounded-[16px] bg-card border border-border/80 shadow-xs space-y-4 text-xs">
            <div className="border-b border-border/60 pb-2">
              <h3 className="font-bold text-sm text-foreground">Ringkasan Estimasi SPK</h3>
            </div>

            <div className="space-y-2 text-muted-foreground">
              <div className="flex justify-between">
                <span>Biaya Jasa:</span>
                <strong className="text-foreground">{formatCurrency(Number(laborCost) || 0)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Suku Cadang:</span>
                <strong className="text-foreground">{formatCurrency(totalPartsCost)}</strong>
              </div>
              <div className="flex justify-between pt-1 border-t border-border/60">
                <span>Subtotal:</span>
                <span className="font-semibold text-foreground">{formatCurrency(grossTotal)}</span>
              </div>

              {warrantyDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 bg-emerald-50 p-2 rounded-[8px] font-semibold">
                  <span>Subsidi Jasa Garansi:</span>
                  <span>- {formatCurrency(warrantyDiscount)}</span>
                </div>
              )}

              <div className="flex justify-between items-center pt-2 border-t-2 border-border text-foreground">
                <span className="font-bold text-xs">TOTAL ESTIMASI:</span>
                <span className="text-base font-extrabold text-primary font-mono">
                  {formatCurrency(netTotal)}
                </span>
              </div>
            </div>

            {!isLocked && (
              <div className="pt-1 space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsSaveModalOpen(true)}
                  disabled={saveEstimationMutation.isPending || confirmAndStartMutation.isPending}
                  className="w-full h-10 rounded-[10px] text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  Simpan Estimasi
                </Button>

                <Button
                  type="submit"
                  disabled={confirmAndStartMutation.isPending || saveEstimationMutation.isPending || cancelMutation.isPending}
                  className="w-full h-10 rounded-[10px] text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow"
                >
                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                  {confirmAndStartMutation.isPending ? 'Memproses...' : 'Confirm & Mulai Pengerjaan'}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsCancelConfirmOpen(true)}
                  disabled={cancelMutation.isPending || confirmAndStartMutation.isPending}
                  className="w-full h-9 rounded-[10px] text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                >
                  <XCircle className="w-3.5 h-3.5 mr-1.5" />
                  Batalkan SPK
                </Button>
              </div>
            )}
          </Card>
        </div>
      </form>

      {/* Modal Simpan Estimasi (2 Opsi: Dengan Print / Tanpa Print) */}
      <Dialog open={isSaveModalOpen} onOpenChange={setIsSaveModalOpen}>
        <DialogContent className="max-w-sm rounded-[14px] p-5 font-sans">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Simpan Perubahan Estimasi</DialogTitle>
            <DialogDescription className="text-xs">
              Pilih cara penyimpanan estimasi dan alokasi suku cadang untuk SPK #{workOrder.order_number}.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-2 pt-2">
            <Button
              type="button"
              disabled={saveEstimationMutation.isPending}
              onClick={() => saveEstimationMutation.mutate({ payload: getPayload(), openPrint: true })}
              className="w-full h-10 rounded-[10px] text-xs font-semibold"
            >
              <Printer className="w-4 h-4 mr-1.5" />
              {saveEstimationMutation.isPending ? 'Menyimpan...' : 'Simpan & Print Estimasi'}
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={saveEstimationMutation.isPending}
              onClick={() => saveEstimationMutation.mutate({ payload: getPayload(), openPrint: false })}
              className="w-full h-10 rounded-[10px] text-xs font-semibold"
            >
              <Save className="w-4 h-4 mr-1.5" />
              Simpan Tanpa Print
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Pembatalan SPK */}
      <Dialog open={isCancelConfirmOpen} onOpenChange={setIsCancelConfirmOpen}>
        <DialogContent className="max-w-sm rounded-[14px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Batalkan SPK Servis?</DialogTitle>
            <DialogDescription className="text-xs">
              Pembatalan akan mengembalikan seluruh alokasi stok sparepart ke gudang dan membebaskan mekanik yang bertugas.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsCancelConfirmOpen(false)}>
              Kembali
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate()}
            >
              {cancelMutation.isPending ? 'Membatalkan...' : 'Ya, Batalkan SPK'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VehicleInspectionEstimationPage;
