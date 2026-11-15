import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Lead } from '../../types/crm';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { useToast } from '../../context/ToastContext';
import { Calculator, Copy, Check, Building2, Calendar } from 'lucide-react';

interface InstantLoanCalculatorModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
}

interface LeasingOption {
  id: string;
  name: string;
  ratePerYear: number; // e.g. 3.88%
  adminFee: number;
  insuranceRate: number; // e.g. 1.8%
}

const LEASING_PARTNERS: LeasingOption[] = [
  { id: 'bca', name: 'BCA Finance', ratePerYear: 3.88, adminFee: 2500000, insuranceRate: 1.8 },
  { id: 'muf', name: 'Mandiri Utama Finance', ratePerYear: 4.15, adminFee: 2200000, insuranceRate: 1.9 },
  { id: 'adira', name: 'Adira Dinamika Multi Finance', ratePerYear: 4.5, adminFee: 2000000, insuranceRate: 2.0 },
];

export const InstantLoanCalculatorModal: React.FC<InstantLoanCalculatorModalProps> = ({
  lead,
  isOpen,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const initialPrice = lead?.interestedVehicle?.price
    ? Number(lead.interestedVehicle.price)
    : lead?.budgetRange
    ? Number(lead.budgetRange)
    : 500000000;

  const [otrPrice, setOtrPrice] = useState<number>(initialPrice);
  const [dpPercent, setDpPercent] = useState<number>(25); // 25% standard
  const [tenorYears, setTenorYears] = useState<number>(3); // 3 tahun (36 bulan)
  const [selectedLeasing, setSelectedLeasing] = useState<string>('bca');

  const leasing = useMemo(
    () => LEASING_PARTNERS.find((l) => l.id === selectedLeasing) || LEASING_PARTNERS[0],
    [selectedLeasing]
  );

  // Perhitungan Simulasi Kredit Finansial
  const calculations = useMemo(() => {
    const dpNominal = Math.round((otrPrice * dpPercent) / 100);
    const pokokHutang = otrPrice - dpNominal;
    const totalBungaNominal = Math.round(pokokHutang * (leasing.ratePerYear / 100) * tenorYears);
    const totalHutang = pokokHutang + totalBungaNominal;
    const tenorMonths = tenorYears * 12;
    const cicilanPerBulan = Math.round(totalHutang / tenorMonths);

    // Total Bayar Pertama (TDP = DP Murni + Admin + Asuransi Thn 1)
    const asuransiThn1 = Math.round((otrPrice * leasing.insuranceRate) / 100);
    const totalDpPertama = dpNominal + leasing.adminFee + asuransiThn1;

    return {
      dpNominal,
      pokokHutang,
      totalBungaNominal,
      cicilanPerBulan,
      tenorMonths,
      totalDpPertama,
    };
  }, [otrPrice, dpPercent, tenorYears, leasing]);

  const handleCopySummary = () => {
    const summaryText = `[SIMULASI KREDIT AUTOMOBIL SHOWROOM]
Unit: ${lead?.interestedVehicle?.variant ? `${lead.interestedVehicle.variant.model?.brand?.name} ${lead.interestedVehicle.variant.name}` : 'Unit Pilihan'}
Harga OTR: Rp ${otrPrice.toLocaleString('id-ID')}
Lembaga Pembiayaan: ${leasing.name} (Bunga ${leasing.ratePerYear}%/thn)

Rincian Simulasi:
- Uang Muka (DP ${dpPercent}%): Rp ${calculations.dpNominal.toLocaleString('id-ID')}
- Tenor: ${tenorYears} Tahun (${calculations.tenorMonths} Bulan)
- Estimasi Cicilan: Rp ${calculations.cicilanPerBulan.toLocaleString('id-ID')} / bulan
- Total DP Pertama (TDP): Rp ${calculations.totalDpPertama.toLocaleString('id-ID')} (Termasuk Asuransi All-Risk & Admin)

Hubungi Tim Sales AutoMobil untuk verifikasi dan persetujuan pengajuan kredit.`;

    navigator.clipboard.writeText(summaryText);
    setCopied(true);
    toast.success(language === 'id' ? 'Simulasi cicilan berhasil disalin!' : 'Loan simulation copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-xl rounded-[24px] p-6 border-border/80 shadow-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-[12px] bg-primary/10 text-primary flex items-center justify-center">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                {t('crm.enablement.loanCalculatorTitle') || 'Kalkulator Kredit Instan di Tempat'}
              </DialogTitle>
              <p className="text-xs text-muted-foreground">
                {t('crm.enablement.loanCalculatorSubtitle') || 'Hitung simulasi DP & cicilan bulanan multi-leasing di hadapan calon pembeli'}
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Input OTR Price */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Harga OTR Kendaraan (IDR):</label>
            <Input
              type="number"
              value={otrPrice}
              onChange={(e) => setOtrPrice(Number(e.target.value) || 0)}
              className="rounded-[12px] font-mono text-sm font-semibold"
            />
          </div>

          {/* Partner Leasing Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
              Pilih Rekanan Lembaga Pembiayaan:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {LEASING_PARTNERS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLeasing(l.id)}
                  className={`p-2.5 rounded-[12px] text-left border transition-all text-xs ${
                    selectedLeasing === l.id
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-border/70 bg-card hover:bg-muted/40'
                  }`}
                >
                  <p className="font-semibold text-foreground truncate">{l.name}</p>
                  <p className="text-[10px] text-muted-foreground font-mono mt-0.5">Bunga {l.ratePerYear}%/thn</p>
                </button>
              ))}
            </div>
          </div>

          {/* DP Slider & Tenor Buttons */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">Uang Muka (DP):</span>
                <Badge variant="outline" className="font-mono rounded-[6px] text-xs">
                  {dpPercent}% (Rp {(calculations.dpNominal / 1_000_000).toLocaleString('id-ID')} Jt)
                </Badge>
              </div>
              <input
                type="range"
                min={20}
                max={50}
                step={5}
                value={dpPercent}
                onChange={(e) => setDpPercent(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
                <span>20%</span>
                <span>30%</span>
                <span>40%</span>
                <span>50%</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3 text-muted-foreground" /> Tenor Pembiayaan:
              </label>
              <div className="grid grid-cols-5 gap-1">
                {[1, 2, 3, 4, 5].map((y) => (
                  <Button
                    key={y}
                    type="button"
                    size="sm"
                    variant={tenorYears === y ? 'default' : 'outline'}
                    onClick={() => setTenorYears(y)}
                    className="h-8 rounded-[8px] text-xs font-mono p-0"
                  >
                    {y} Th
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Results Box */}
          <div className="rounded-[16px] bg-card border border-border/80 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-border/50 pb-2">
              <span className="text-xs text-muted-foreground">Estimasi Cicilan Bulanan:</span>
              <div className="text-right">
                <span className="text-lg font-black text-primary font-mono">
                  Rp {calculations.cicilanPerBulan.toLocaleString('id-ID')}
                </span>
                <span className="text-[10px] text-muted-foreground block font-mono">/ bulan ({calculations.tenorMonths}x)</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1">
              <div>
                <span className="block text-[11px]">Total DP Pertama (TDP):</span>
                <span className="font-semibold text-foreground font-mono">
                  Rp {calculations.totalDpPertama.toLocaleString('id-ID')}
                </span>
              </div>
              <div>
                <span className="block text-[11px]">Pokok Hutang Leasing:</span>
                <span className="font-semibold text-foreground font-mono">
                  Rp {calculations.pokokHutang.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="flex items-center justify-between gap-2 pt-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopySummary}
            className="rounded-[12px] text-xs flex items-center gap-1.5"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Tersalin' : 'Salin Simulasi WhatsApp'}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={onClose}
            className="rounded-[12px] text-xs"
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
