import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { crmApi } from '../../services/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { RefreshCw, Car, CheckCircle2, ShieldCheck } from 'lucide-react';

interface TradeInRequestDialogProps {
  isOpen: boolean;
  onClose: () => void;
  targetVehicleName?: string;
  targetVehicleId?: number;
}

export const TradeInRequestDialog: React.FC<TradeInRequestDialogProps> = ({
  isOpen,
  onClose,
  targetVehicleName,
  targetVehicleId,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { user } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState<number>(2020);
  const [odometer, setOdometer] = useState<number>(45000);
  const [licensePlate, setLicensePlate] = useState('');
  const [condition, setCondition] = useState('Good');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Standar React 19 SyntheticEvent
  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();

    const senderName = user?.full_name || fullName.trim();
    const senderPhone = user?.phone || phone.trim();

    if (!senderName || !senderPhone) {
      toast.error('Mohon lengkapi nama lengkap dan nomor telepon / WhatsApp Anda.', 'Kontak Belum Lengkap');
      return;
    }

    if (!brand || !model || !licensePlate) {
      toast.error('Mohon lengkapi merek, model, dan plat nomor kendaraan Anda.', 'Formulir Belum Lengkap');
      return;
    }

    setIsSubmitting(true);
    try {
      await crmApi.createInquiry({
        fullName: senderName,
        phone: senderPhone,
        vehicleId: targetVehicleId,
        source: 'TRADE_IN_PORTAL',
        inquiryNotes: `Permohonan Tukar Tambah: ${brand} ${model} (${year}), Plat: ${licensePlate.toUpperCase()}, Odo: ${odometer} KM, Kondisi: ${condition}. Rencana Unit Pengganti: ${targetVehicleName || 'Showroom Vehicle'}. Catatan: ${notes || '-'}`,
      });

      toast.success(
        `Tim appraisal kami akan segera menghubungi Anda untuk menjadwalkan inspeksi fisik ${brand} ${model}.`,
        'Permohonan Trade-In Berhasil Dikirim'
      );
      onClose();

      // Reset form
      setBrand('');
      setModel('');
      setLicensePlate('');
      setNotes('');
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || 'Gagal mengirim pengajuan trade-in ke sistem.',
        'Terjadi Kendala'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[560px] p-0 overflow-hidden rounded-[28px] border-border bg-card shadow-2xl">
        <DialogHeader className="p-6 pb-4 bg-muted/30 border-b border-border/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-primary/10 flex items-center justify-center text-primary">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-extrabold tracking-tight">
                {t('tradeIn.dialogTitle') || 'Simulasi & Pengajuan Tukar Tambah'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('tradeIn.dialogDesc') || 'Tukarkan mobil lama Anda dengan unit baru impian di AutoMobil.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {targetVehicleName && (
            <div className="p-3 rounded-[12px] bg-primary/5 border border-primary/20 flex items-center gap-3 text-xs">
              <Car className="h-4 w-4 text-primary shrink-0" />
              <div>
                <span className="text-[11px] text-muted-foreground block">
                  Rencana Unit Pengganti:
                </span>
                <span className="font-bold text-foreground">{targetVehicleName}</span>
              </div>
            </div>
          )}

          {/* Kontak Pemohon */}
          {!user && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Nama Lengkap</Label>
                <Input
                  placeholder="e.g. Budi Santoso"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="rounded-[10px] text-xs h-9"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">No. WhatsApp / HP</Label>
                <Input
                  placeholder="e.g. 08123456789"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="rounded-[10px] text-xs h-9"
                  required
                />
              </div>
            </div>
          )}

          {/* Identitas Kendaraan */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t('tradeIn.brandModel')} (Merek)</Label>
              <Input
                placeholder="e.g. Toyota, Honda, Mazda"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="rounded-[10px] text-xs h-9"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Model & Varian</Label>
              <Input
                placeholder="e.g. Innova Reborn 2.4 V"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="rounded-[10px] text-xs h-9"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t('tradeIn.year') || 'Tahun'}</Label>
              <Input
                type="number"
                min={1995}
                max={2026}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="rounded-[10px] text-xs h-9 font-mono"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">KM Odometer</Label>
              <Input
                type="number"
                min={0}
                value={odometer}
                onChange={(e) => setOdometer(Number(e.target.value))}
                className="rounded-[10px] text-xs h-9 font-mono"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t('tradeIn.licensePlate') || 'No. Polisi'}</Label>
              <Input
                placeholder="B 1234 XYZ"
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                className="rounded-[10px] text-xs h-9 font-mono font-bold"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t('tradeIn.condition') || 'Kondisi Umum'}</Label>
            <div className="grid grid-cols-4 gap-2">
              {['Excellent', 'Good', 'Fair', 'Poor'].map((cond) => (
                <button
                  key={cond}
                  type="button"
                  onClick={() => setCondition(cond)}
                  className={`py-1.5 text-center text-xs font-bold rounded-[8px] border transition-all ${
                    condition === cond
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-muted/30 text-muted-foreground hover:bg-muted/70'
                  }`}
                >
                  {cond}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t('tradeIn.notes') || 'Catatan Tambahan'}</Label>
            <Textarea
              placeholder="Catatan riwayat servis berkala dealer resmi, kondisi ban, kelengkapan surat BPKB/STNK..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-[12px] text-xs min-h-[75px]"
            />
          </div>

          <div className="p-3 rounded-[12px] bg-muted/40 border border-border flex items-start gap-2.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              Taksiran harga akhir appraisal (Trade-In Allowance) akan diterbitkan secara resmi
              oleh Sales Manager dan langsung memotong sisa tagihan Sales Order Anda.
            </span>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-[12px] text-xs h-9"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="rounded-[12px] text-xs h-9 font-bold gap-2"
            >
              {isSubmitting ? (
                <span>Memproses...</span>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{t('tradeIn.submitBtn') || 'Kirim Pengajuan Tukar Tambah'}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TradeInRequestDialog;
