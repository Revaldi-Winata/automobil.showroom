import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Calculator, ArrowRight } from 'lucide-react';

interface FinancingCalculatorWidgetProps {
  vehiclePrice: number;
  onApplyFinancing?: () => void;
}

export const FinancingCalculatorWidget: React.FC<FinancingCalculatorWidgetProps> = ({
  vehiclePrice,
  onApplyFinancing,
}) => {
  const { t } = useLanguage();

  const [dpPercentage, setDpPercentage] = useState<number>(20);
  const [tenorMonths, setTenorMonths] = useState<number>(36);
  const [interestRate, setInterestRate] = useState<number>(4.5);

  // Perhitungan matematis presisi (TC-FIN-02)
  const downPaymentAmount = Math.round(vehiclePrice * (dpPercentage / 100));
  const financedPrincipal = Math.max(0, vehiclePrice - downPaymentAmount);
  const totalInterest = Math.round(
    financedPrincipal * (interestRate / 100) * (tenorMonths / 12),
  );
  const totalFinancedCost = financedPrincipal + totalInterest;
  const monthlyInstallment = Math.round(totalFinancedCost / tenorMonths);

  const formatRupiah = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;

  const tenorOptions = [
    { months: 12, label: '12 Bulan (1 Thn)' },
    { months: 24, label: '24 Bulan (2 Thn)' },
    { months: 36, label: '36 Bulan (3 Thn)' },
    { months: 48, label: '48 Bulan (4 Thn)' },
    { months: 60, label: '60 Bulan (5 Thn)' },
  ];

  return (
    <Card className="rounded-[24px] border-border bg-card shadow-sm overflow-hidden">
      <CardHeader className="p-6 pb-4 border-b border-border/60 bg-muted/20">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-[10px] bg-primary/10 flex items-center justify-center text-primary">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-base font-bold">
              {t('financing.calculatorTitle')}
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              {t('financing.calculatorSubtitle')}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Kontrol Input DP % */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="font-medium text-foreground">
              {t('financing.downPaymentPercent')}
            </span>
            <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-[6px] bg-primary/10">
              {dpPercentage}% ({formatRupiah(downPaymentAmount)})
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={80}
            step={5}
            value={dpPercentage}
            onChange={(e) => setDpPercentage(Number(e.target.value))}
            className="w-full accent-primary h-2 bg-muted rounded-[8px] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
            <span>10%</span>
            <span>20%</span>
            <span>30%</span>
            <span>50%</span>
            <span>80%</span>
          </div>
        </div>

        {/* Pilihan Tenor */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-foreground block">
            {t('financing.tenor')}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {tenorOptions.map((opt) => (
              <button
                key={opt.months}
                type="button"
                onClick={() => setTenorMonths(opt.months)}
                className={`py-2 px-2 text-center rounded-[10px] text-xs font-mono font-bold transition-all border ${
                  tenorMonths === opt.months
                    ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                    : 'border-border bg-muted/30 text-foreground hover:bg-muted/70'
                }`}
              >
                {opt.months} Bln
              </button>
            ))}
          </div>
        </div>

        {/* Input Suku Bunga Flat */}
        <div className="flex items-center justify-between p-3 rounded-[12px] bg-muted/40 border border-border/80">
          <div className="space-y-0.5">
            <span className="text-xs font-medium text-foreground block">
              {t('financing.annualInterest')}
            </span>
            <span className="text-[11px] text-muted-foreground block">
              Estimasi suku bunga kredit flat dealer resmi
            </span>
          </div>
          <div className="flex items-center gap-1">
            <input
              type="number"
              step="0.1"
              min="1"
              max="15"
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="w-16 h-8 text-right px-2 font-mono text-xs font-bold rounded-[8px] bg-background border border-border"
            />
            <span className="text-xs font-mono font-bold">%</span>
          </div>
        </div>

        {/* Kotak Hasil Estimasi Cicilan Bulanan */}
        <div className="p-5 rounded-[18px] bg-zinc-900 text-zinc-100 dark:bg-zinc-950 dark:border dark:border-zinc-800 space-y-4">
          <div>
            <span className="text-[11px] font-mono tracking-wider text-zinc-400 uppercase block mb-1">
              {t('financing.monthlyInstallment')}
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-emerald-400 block">
              {formatRupiah(monthlyInstallment)}
              <span className="text-xs font-normal text-zinc-400 font-sans ml-1">/bulan</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-zinc-800 text-xs font-mono">
            <div>
              <span className="text-zinc-400 text-[10px] block">{t('financing.dpAmount')}</span>
              <span className="font-bold text-zinc-200">{formatRupiah(downPaymentAmount)}</span>
            </div>
            <div>
              <span className="text-zinc-400 text-[10px] block">{t('financing.principal')}</span>
              <span className="font-bold text-zinc-200">{formatRupiah(financedPrincipal)}</span>
            </div>
            <div>
              <span className="text-zinc-400 text-[10px] block">{t('financing.totalInterest')}</span>
              <span className="font-bold text-zinc-200">{formatRupiah(totalInterest)}</span>
            </div>
            <div>
              <span className="text-zinc-400 text-[10px] block">{t('financing.totalFinanced')}</span>
              <span className="font-bold text-zinc-200">{formatRupiah(totalFinancedCost)}</span>
            </div>
          </div>
        </div>

        {onApplyFinancing && (
          <Button
            onClick={onApplyFinancing}
            className="w-full rounded-[14px] h-11 font-bold text-xs gap-2"
          >
            <span>{t('financing.applyBtn')}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </CardContent>
    </Card>
  );
};
