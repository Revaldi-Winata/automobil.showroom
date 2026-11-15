import React, { useState } from 'react';
import { WorkOrderItem } from '../../types/workshop';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import {
  Printer,
  FileCheck2,
  Car,
  User,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  ClipboardList,
} from 'lucide-react';

interface PhysicalChecklistSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  workOrder: WorkOrderItem | null;
  onSaveChecklist?: (checklistData: any, handwrittenNotes: string) => void;
  isEditable?: boolean;
}

interface ChecklistItem {
  id: string;
  category: string;
  component: string;
  condition: 'OK' | 'SERVICE' | 'REPLACE' | 'NOT_CHECKED';
  notes: string;
}

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  // 1. Ruang Mesin & Pelumas
  { id: 'eng-1', category: 'Mesin & Ruang Bakar', component: 'Ketinggian & Kualitas Oli Mesin', condition: 'OK', notes: '' },
  { id: 'eng-2', category: 'Mesin & Ruang Bakar', component: 'Filter Oli Mesin', condition: 'SERVICE', notes: 'Ganti berkala' },
  { id: 'eng-3', category: 'Mesin & Ruang Bakar', component: 'Kondisi Busi Pengapian', condition: 'OK', notes: '' },
  { id: 'eng-4', category: 'Mesin & Ruang Bakar', component: 'Air Radiator & Reservoir Coolant', condition: 'OK', notes: '' },
  { id: 'eng-5', category: 'Mesin & Ruang Bakar', component: 'Tali Kipas / Drive Belt', condition: 'OK', notes: '' },

  // 2. Sistem Pengereman
  { id: 'brk-1', category: 'Sistem Pengereman', component: 'Kampas Rem Depan (Front Brake Pad)', condition: 'OK', notes: 'Ketebalan 7mm' },
  { id: 'brk-2', category: 'Sistem Pengereman', component: 'Kampas Rem Belakang (Rear Pad/Shoe)', condition: 'OK', notes: '' },
  { id: 'brk-3', category: 'Sistem Pengereman', component: 'Minyak Rem & Kebocoran Selang Master', condition: 'OK', notes: '' },
  { id: 'brk-4', category: 'Sistem Pengereman', component: 'Fungsi Rem Tangan / Parkir', condition: 'OK', notes: '' },

  // 3. Kaki-kaki & Suspensi
  { id: 'sus-1', category: 'Kaki-kaki & Suspensi', component: 'Peredam Kejut (Shock Absorber) Depan & Belakang', condition: 'OK', notes: 'Tidak ada rembesan' },
  { id: 'sus-2', category: 'Kaki-kaki & Suspensi', component: 'Tie Rod End & Rack End Kemudi', condition: 'OK', notes: '' },
  { id: 'sus-3', category: 'Kaki-kaki & Suspensi', component: 'Bushing Arm & Karet Stabilizer', condition: 'OK', notes: '' },

  // 4. Kelistrikan & Penerangan
  { id: 'ele-1', category: 'Kelistrikan & Penerangan', component: 'Kondisi Aki & Tegangan Pengisian', condition: 'OK', notes: '12.6 Volt (Sehat)' },
  { id: 'ele-2', category: 'Kelistrikan & Penerangan', component: 'Lampu Utama, Senja, Sein, Rem & Mundur', condition: 'OK', notes: '' },
  { id: 'ele-3', category: 'Kelistrikan & Penerangan', component: 'Motor Wiper & Air Penyemprot Kaca', condition: 'OK', notes: '' },

  // 5. Roda & Ban
  { id: 'tyr-1', category: 'Roda & Ban', component: 'Tekanan Angin & Alur 4 Roda', condition: 'OK', notes: '32 PSI Rata' },
  { id: 'tyr-2', category: 'Roda & Ban', component: 'Kondisi Ban Cadangan & Dongkrak', condition: 'OK', notes: 'Lengkap' },
];

export const PhysicalChecklistSheetModal: React.FC<PhysicalChecklistSheetModalProps> = ({
  isOpen,
  onClose,
  workOrder,
  onSaveChecklist,
  isEditable = false,
}) => {
  const [items, setItems] = useState<ChecklistItem[]>(() => {
    if (workOrder?.standard_checklist_data && Array.isArray(workOrder.standard_checklist_data)) {
      return workOrder.standard_checklist_data;
    }
    return DEFAULT_CHECKLIST;
  });

  const [handwrittenNotes, setHandwrittenNotes] = useState<string>(
    workOrder?.mechanic_handwritten_notes || ''
  );

  React.useEffect(() => {
    if (workOrder) {
      if (workOrder.standard_checklist_data && Array.isArray(workOrder.standard_checklist_data)) {
        setItems(workOrder.standard_checklist_data);
      } else {
        setItems(DEFAULT_CHECKLIST);
      }
      setHandwrittenNotes(workOrder.mechanic_handwritten_notes || '');
    }
  }, [workOrder]);

  if (!workOrder) return null;

  const handlePrint = () => {
    window.print();
  };

  const updateItemCondition = (id: string, condition: 'OK' | 'SERVICE' | 'REPLACE') => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, condition } : item))
    );
  };

  const updateItemNotes = (id: string, notes: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, notes } : item))
    );
  };

  const handleSave = () => {
    if (onSaveChecklist) {
      onSaveChecklist(items, handwrittenNotes);
    }
    onClose();
  };

  const customerName = workOrder.customer?.fullName || workOrder.customer_name || 'Pelanggan Walk-In';
  const vehicleName = workOrder.display_vehicle_name || workOrder.external_vehicle_name || 'Kendaraan Pelanggan';
  const licensePlate = workOrder.display_license_plate || workOrder.external_license_plate || '-';
  const mechanicName = workOrder.mechanic?.name || 'Teknisi AutoMobil';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl rounded-[18px] p-6 max-h-[92vh] flex flex-col font-sans print:p-0 print:border-none print:shadow-none print:max-w-none print:w-full">
        {/* Toolbar Header (Hidden on Print) */}
        <div className="flex items-center justify-between pb-3 border-b border-border/70 print:hidden">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-primary" />
            <div>
              <DialogTitle className="text-lg font-bold tracking-tight">
                Lembar Checklist Fisik Pemeriksaan Servis
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Format standar pemeriksaan teknisi di Car Lift / Pit Servis Bengkel AutoMobil.
              </DialogDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="rounded-[10px] text-xs h-8"
            >
              <Printer className="w-3.5 h-3.5 mr-1.5" />
              Cetak Kertas Fisik (A4)
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="rounded-[10px] text-xs h-8"
            >
              Tutup
            </Button>
          </div>
        </div>

        {/* Scrollable Printable Document Container */}
        <div className="flex-1 overflow-y-auto p-4 bg-card rounded-[14px] border border-border/80 print:border-none print:p-0 print:bg-white text-xs space-y-4">
          {/* Header AutoMobil */}
          <div className="border-b-2 border-neutral-800 pb-3 flex justify-between items-start">
            <div>
              <div className="text-2xl font-black tracking-tight text-neutral-900">
                AutoMobil
              </div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-neutral-500">
                Divisi Bengkel & Perawatan Berkala • Pit Servis
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold text-neutral-500 uppercase">
                LEMBAR KERJA INSPEKSI FISIK
              </div>
              <div className="font-mono font-bold text-sm text-neutral-900">
                {workOrder.order_number}
              </div>
              <div className="text-[10px] text-neutral-500 font-medium">
                Antrean: <strong className="text-neutral-900">{workOrder.queue_number || '-'}</strong> | Tiket: {workOrder.intake_ticket_number || '-'}
              </div>
            </div>
          </div>

          {/* Vehicle & Customer Info Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-neutral-100 p-3 rounded-[10px] text-[11px]">
            <div>
              <span className="text-neutral-500 block">Pelanggan:</span>
              <strong className="text-neutral-900">{customerName}</strong>
            </div>
            <div>
              <span className="text-neutral-500 block">Kendaraan:</span>
              <strong className="text-neutral-900">{vehicleName}</strong>
            </div>
            <div>
              <span className="text-neutral-500 block">No. Polisi / Odometer:</span>
              <strong className="text-neutral-900 font-mono">{licensePlate}</strong> • {workOrder.current_mileage || 0} KM
            </div>
            <div>
              <span className="text-neutral-500 block">Mekanik Penanggung Jawab:</span>
              <strong className="text-neutral-900">{mechanicName}</strong>
            </div>
          </div>

          {/* Customer Complaint */}
          <div className="p-2.5 rounded-[8px] bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-950">
            <strong>Keluhan Pelanggan: </strong> {workOrder.customer_complaint || 'Pemeriksaan rutin & servis berkala.'}
          </div>

          {/* Checklist Matrix Table */}
          <div className="border border-neutral-300 rounded-[10px] overflow-hidden">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-neutral-200 text-neutral-800 font-bold border-b border-neutral-300">
                  <th className="p-2 w-8 text-center">No</th>
                  <th className="p-2 w-44">Kategori Sistem</th>
                  <th className="p-2">Komponen yang Diperiksa</th>
                  <th className="p-2 w-36 text-center">Kondisi Fisik</th>
                  <th className="p-2 w-48">Keterangan / Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {items.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-neutral-50">
                    <td className="p-2 text-center text-neutral-500">{idx + 1}</td>
                    <td className="p-2 font-semibold text-neutral-700">{item.category}</td>
                    <td className="p-2 font-medium text-neutral-900">{item.component}</td>
                    <td className="p-2 text-center">
                      {isEditable ? (
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateItemCondition(item.id, 'OK')}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                              item.condition === 'OK'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-neutral-100 text-neutral-600 border-neutral-300'
                            }`}
                          >
                            OK
                          </button>
                          <button
                            type="button"
                            onClick={() => updateItemCondition(item.id, 'SERVICE')}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                              item.condition === 'SERVICE'
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-neutral-100 text-neutral-600 border-neutral-300'
                            }`}
                          >
                            Servis
                          </button>
                          <button
                            type="button"
                            onClick={() => updateItemCondition(item.id, 'REPLACE')}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                              item.condition === 'REPLACE'
                                ? 'bg-rose-600 text-white border-rose-600'
                                : 'bg-neutral-100 text-neutral-600 border-neutral-300'
                            }`}
                          >
                            Ganti
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.condition === 'OK'
                              ? 'bg-emerald-100 text-emerald-800'
                              : item.condition === 'SERVICE'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {item.condition === 'OK' ? '✓ BAIK (OK)' : item.condition === 'SERVICE' ? '⚠ PERLU SERVIS' : '✗ GANTI PART'}
                        </span>
                      )}
                    </td>
                    <td className="p-2">
                      {isEditable ? (
                        <Input
                          value={item.notes}
                          onChange={(e) => updateItemNotes(item.id, e.target.value)}
                          placeholder="Catatan..."
                          className="h-6 text-[10px] rounded-[6px]"
                        />
                      ) : (
                        <span className="text-neutral-600">{item.notes || '-'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mechanic's Handwritten Opinion Box */}
          <div className="border border-neutral-300 rounded-[10px] p-3 bg-neutral-50/50">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-bold text-[11px] uppercase tracking-wider text-neutral-800 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-neutral-600" />
                Catatan & Rekomendasi Bebas Teknisi Mekanik (Tulis Tangan / Input Admin):
              </span>
              <span className="text-[10px] text-neutral-500 italic">
                *Format bebas pendapat mekanik di lapangan
              </span>
            </div>

            {isEditable ? (
              <Textarea
                rows={4}
                value={handwrittenNotes}
                onChange={(e) => setHandwrittenNotes(e.target.value)}
                placeholder="Tuliskan catatan teknis dari lembar kertas mekanik... (cth: Busi ruang 2 berkerak, disarankan kuras injector dan ganti filter oli)."
                className="text-xs rounded-[8px]"
              />
            ) : (
              <div className="min-h-[80px] p-2.5 rounded-[8px] bg-white border border-neutral-200 text-neutral-700 whitespace-pre-wrap leading-relaxed">
                {handwrittenNotes || (
                  <div className="h-20 flex flex-col justify-around text-neutral-300 print:text-neutral-400">
                    <div className="border-b border-dashed border-neutral-300 pb-2">1. ____________________________________________________________________________________</div>
                    <div className="border-b border-dashed border-neutral-300 pb-2">2. ____________________________________________________________________________________</div>
                    <div className="border-b border-dashed border-neutral-300 pb-2">3. ____________________________________________________________________________________</div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Signatures on Paper */}
          <div className="grid grid-cols-2 gap-12 pt-4 text-center text-[11px]">
            <div>
              <p className="text-neutral-500">Mekanik Pemeriksa Pit,</p>
              <div className="h-14 flex items-center justify-center">
                <span className="text-neutral-300 italic text-[10px]">[Paraf Teknisi]</span>
              </div>
              <p className="font-bold text-neutral-900 border-t border-neutral-300 pt-1 inline-block min-w-[140px]">
                {mechanicName}
              </p>
            </div>
            <div>
              <p className="text-neutral-500">Admin Bengkel (Pintu Workshop),</p>
              <div className="h-14 flex items-center justify-center">
                <span className="text-neutral-300 italic text-[10px]">[Paraf Admin Bengkel]</span>
              </div>
              <p className="font-bold text-neutral-900 border-t border-neutral-300 pt-1 inline-block min-w-[140px]">
                Admin Shift Bengkel
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        {isEditable && (
          <div className="pt-3 border-t border-border/70 flex justify-end gap-2 print:hidden">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="rounded-[10px] text-xs h-9"
            >
              Tutup
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              className="rounded-[12px] text-xs font-semibold h-9 bg-primary hover:bg-primary/90 text-primary-foreground shadow"
            >
              <FileCheck2 className="w-4 h-4 mr-1.5" />
              Simpan Hasil Checklist ke Sistem
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PhysicalChecklistSheetModal;

