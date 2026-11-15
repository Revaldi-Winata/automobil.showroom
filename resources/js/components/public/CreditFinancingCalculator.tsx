import React, { useState, useMemo } from 'react';
import {
  Calculator,
  Percent,
  Building2,
  CreditCard,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  FileText,
  MessageCircle,
  HelpCircle,
  ArrowRight
} from 'lucide-react';

export interface LoanCalculationResult {
  otrPrice: number;
  dpPercent: number;
  dpNominal: number;
  pokokHutang: number;
  annualInterestRate: number;
  totalInterestNominal: number;
  totalHutang: number;
  monthlyInstallment: number;
  adminFee: number;
  insuranceFeeYear1: number;
  provisionFee: number;
  totalDownPayment: number; // TDP
  remainingTenorInstallments: number;
}

export interface CreditFinancingCalculatorProps {
  initialPrice?: number;
  vehicleTitle?: string;
  vehicleId?: number;
  standalonePage?: boolean;
}

const LEASING_PARTNERS = [
  { id: 'bca', name: 'BCA Finance', rate: 3.48, minDp: 20 },
  { id: 'muf', name: 'Mandiri Utama Finance', rate: 3.65, minDp: 20 },
  { id: 'maybank', name: 'Maybank Finance', rate: 3.55, minDp: 20 },
  { id: 'adira', name: 'Adira Finance', rate: 3.88, minDp: 20 },
  { id: 'bsi', name: 'BSI OTO (Syariah)', rate: 3.75, minDp: 20 },
];

export const CreditFinancingCalculator: React.FC<CreditFinancingCalculatorProps> = ({
  initialPrice = 350000000,
  vehicleTitle = 'Unit Kendaraan Pilihan',
  vehicleId,
  standalonePage = false,
}) => {
  const [otrPrice, setOtrPrice] = useState<number>(initialPrice > 0 ? initialPrice : 350000000);
  const [dpPercent, setDpPercent] = useState<number>(20);
  const [tenorMonths, setTenorMonths] = useState<12 | 24 | 36 | 48 | 60>(36);
  const [scheme, setScheme] = useState<'ADDM' | 'ADDB'>('ADDM');
  const [insuranceType, setInsuranceType] = useState<'ALL_RISK' | 'TLO'>('ALL_RISK');
  const [partnerId, setPartnerId] = useState<string>('bca');

  const selectedPartner = useMemo(() => {
    return LEASING_PARTNERS.find((p) => p.id === partnerId) || LEASING_PARTNERS[0];
  }, [partnerId]);

  const calculation = useMemo<LoanCalculationResult>(() => {
    const validOtr = Math.max(10000000, Number(otrPrice) || 0);
    const validDpPercent = Math.min(60, Math.max(20, Number(dpPercent) || 20));
    const dpNominal = Math.round((validOtr * validDpPercent) / 100);
    const pokokHutang = Math.max(0, validOtr - dpNominal);

    const tenorYears = tenorMonths / 12;
    const ratePerYear = selectedPartner.rate / 100;
    const totalInterestNominal = Math.round(pokokHutang * ratePerYear * tenorYears);
    const totalHutang = pokokHutang + totalInterestNominal;
    const monthlyInstallment = Math.round(totalHutang / tenorMonths);

    // Standard Indonesian Admin Fee Schedule
    const adminFeeMap: Record<number, number> = {
      12: 1500000,
      24: 2000000,
      36: 2500000,
      48: 3000000,
      60: 3500000,
    };
    const adminFee = adminFeeMap[tenorMonths] || 2500000;

    // Insurance Year 1: All Risk ~2.5%, TLO ~0.9%
    const insuranceRate = insuranceType === 'ALL_RISK' ? 0.025 : 0.009;
    const insuranceFeeYear1 = Math.round(validOtr * insuranceRate);

    // Provision and Policy: 0.5% Pokok Hutang + 50.000
    const provisionFee = Math.round(pokokHutang * 0.005) + 50000;

    // Total Down Payment (TDP)
    // ADDM includes 1st month installment in TDP; ADDB does not
    const totalDownPayment = scheme === 'ADDM'
      ? dpNominal + monthlyInstallment + adminFee + insuranceFeeYear1 + provisionFee
      : dpNominal + adminFee + insuranceFeeYear1 + provisionFee;

    const remainingTenorInstallments = scheme === 'ADDM' ? tenorMonths - 1 : tenorMonths;

    return {
      otrPrice: validOtr,
      dpPercent: validDpPercent,
      dpNominal,
      pokokHutang,
      annualInterestRate: selectedPartner.rate,
      totalInterestNominal,
      totalHutang,
      monthlyInstallment,
      adminFee,
      insuranceFeeYear1,
      provisionFee,
      totalDownPayment,
      remainingTenorInstallments,
    };
  }, [otrPrice, dpPercent, tenorMonths, scheme, insuranceType, selectedPartner]);

  const formatIdr = (num: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  const handleDpNominalChange = (valStr: string) => {
    const numeric = Number(valStr.replace(/\D/g, '')) || 0;
    if (otrPrice > 0) {
      const calculatedPct = Math.round((numeric / otrPrice) * 100);
      setDpPercent(Math.min(60, Math.max(20, calculatedPct)));
    }
  };

  const generateWhatsAppMessage = () => {
    const text = `Halo AutoMobil, saya tertarik dengan simulasi pembiayaan untuk:
- Unit: ${vehicleTitle}
- Harga OTR: ${formatIdr(calculation.otrPrice)}
- DP (${calculation.dpPercent}%): ${formatIdr(calculation.dpNominal)}
- Tenor: ${tenorMonths} Bulan (${tenorMonths / 12} Tahun)
- Skema: ${scheme}
- Asuransi: ${insuranceType === 'ALL_RISK' ? 'All Risk' : 'TLO'}
- Estimasi TDP: ${formatIdr(calculation.totalDownPayment)}
- Estimasi Cicilan: ${formatIdr(calculation.monthlyInstallment)} / bulan (${calculation.remainingTenorInstallments}x)
- Mitra: ${selectedPartner.name}

Mohon informasi ketersediaan unit dan persyaratan pengajuan kredit resminya. Terima kasih!`;
    return encodeURIComponent(text);
  };

  return (
    <div className={`w-full rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm ${standalonePage ? 'p-6 sm:p-8' : 'p-6'}`}>
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Calculator className="h-4 w-4 text-orange-600" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600 font-mono">
              Simulasi Kredit OTR Resmi
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            Kalkulator Finansial &amp; Angsuran Kendaraan
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Perhitungan transparan mencakup Pokok Hutang, Biaya Admin, Asuransi Th.1, dan Total Pembayaran Pertama (TDP).
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="text-slate-600 dark:text-slate-300 font-medium text-[11px]">
            Sesuai Regulasi OJK RI
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
        {/* Left: Input Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* OTR Price Input */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="otr-price-input" className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Harga Tunai On-The-Road (OTR)
              </label>
              <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                {formatIdr(otrPrice)}
              </span>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 font-mono text-xs">
                Rp
              </div>
              <input
                id="otr-price-input"
                type="text"
                value={new Intl.NumberFormat('id-ID').format(otrPrice)}
                onChange={(e) => {
                  const raw = Number(e.target.value.replace(/\D/g, '')) || 0;
                  setOtrPrice(raw);
                }}
                className="w-full pl-10 pr-4 py-2.5 rounded-[12px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div className="flex gap-2 mt-2">
              {[200000000, 350000000, 500000000, 750000000].map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => setOtrPrice(quick)}
                  className="px-2.5 py-1 rounded-[8px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-mono text-slate-600 dark:text-slate-300"
                >
                  {quick / 1000000} Jt
                </button>
              ))}
            </div>
          </div>

          {/* Down Payment (DP) Slider & Nominal Input */}
          <div className="p-4 rounded-[14px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label htmlFor="dp-percent-slider" className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Uang Muka (Down Payment)
                </label>
                <p className="text-[11px] text-slate-500">Minimal 20% sesuai kebijakan OJK</p>
              </div>
              <div className="text-right">
                <span className="text-sm font-black font-mono text-orange-600 dark:text-orange-500">
                  {dpPercent}%
                </span>
                <span className="text-xs text-slate-500 font-mono block">
                  {formatIdr(calculation.dpNominal)}
                </span>
              </div>
            </div>

            <input
              id="dp-percent-slider"
              type="range"
              min={20}
              max={60}
              step={5}
              value={dpPercent}
              onChange={(e) => setDpPercent(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-600"
            />

            <div className="flex justify-between text-[11px] text-slate-400 font-mono">
              <span>20% (Min)</span>
              <span>30%</span>
              <span>40%</span>
              <span>50%</span>
              <span>60% (Max)</span>
            </div>
          </div>

          {/* Tenor Options */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
              Jangka Waktu Pembiayaan (Tenor)
            </label>
            <div className="grid grid-cols-5 gap-2">
              {([12, 24, 36, 48, 60] as const).map((months) => {
                const isActive = tenorMonths === months;
                return (
                  <button
                    key={months}
                    type="button"
                    onClick={() => setTenorMonths(months)}
                    className={`py-2.5 px-2 rounded-[12px] text-center border transition-all ${
                      isActive
                        ? 'bg-orange-600 text-white border-orange-600 font-bold shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="block text-xs font-bold">{months / 12} Thn</span>
                    <span className="block text-[10px] opacity-80 font-mono">{months} Bln</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scheme & Insurance Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Payment Scheme: ADDM vs ADDB */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                Skema Angsuran
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setScheme('ADDM')}
                  className={`py-2 px-3 rounded-[10px] text-xs font-bold border transition-colors ${
                    scheme === 'ADDM'
                      ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  ADDM (Di Muka)
                </button>
                <button
                  type="button"
                  onClick={() => setScheme('ADDB')}
                  className={`py-2 px-3 rounded-[10px] text-xs font-bold border transition-colors ${
                    scheme === 'ADDB'
                      ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  ADDB (Di Belakang)
                </button>
              </div>
              <p className="text-[10px] text-slate-500 mt-1.5 leading-tight">
                {scheme === 'ADDM'
                  ? 'Cicilan pertama dibayar bersama TDP. Sisa angsuran = N-1 kali.'
                  : 'Cicilan pertama jatuh tempo bulan ke-1. Sisa angsuran = N kali.'}
              </p>
            </div>

            {/* Insurance: All Risk vs TLO */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                Jenis Perlindungan Asuransi
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setInsuranceType('ALL_RISK')}
                  className={`py-2 px-3 rounded-[10px] text-xs font-bold border transition-colors ${
                    insuranceType === 'ALL_RISK'
                      ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  All Risk (2.5%)
                </button>
                <button
                  type="button"
                  onClick={() => setInsuranceType('TLO')}
                  className={`py-2 px-3 rounded-[10px] text-xs font-bold border transition-colors ${
                    insuranceType === 'TLO'
                      ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  TLO (0.9%)
                </button>
              </div>
              <p className="text-[10px] text-slate-500 mt-1.5 leading-tight">
                {insuranceType === 'ALL_RISK'
                  ? 'Perlindungan komprehensif termasuk tabrakan, baret, dan bencana.'
                  : 'Ganti rugi khusus kehilangan total atau kerusakan di atas 75%.'}
              </p>
            </div>
          </div>

          {/* Partner Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
              Lembaga Pembiayaan / Leasing Rekanan
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {LEASING_PARTNERS.map((p) => {
                const isSelected = partnerId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPartnerId(p.id)}
                    className={`p-2.5 rounded-[12px] text-left border transition-all ${
                      isSelected
                        ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-500 text-slate-900 dark:text-white'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <p className="text-xs font-bold leading-tight truncate">{p.name}</p>
                    <p className="text-[10px] text-orange-600 dark:text-orange-400 font-mono mt-0.5">
                      Bunga {p.rate}% p.a.
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Results & Summary Card (5 cols) */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="rounded-[18px] bg-slate-900 dark:bg-slate-950 text-white p-6 border border-slate-800 space-y-5">
            {/* Top Stat Highlight: Monthly Installment */}
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                Estimasi Angsuran Bulanan
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-black font-mono text-white tracking-tight">
                  {formatIdr(calculation.monthlyInstallment)}
                </span>
                <span className="text-xs text-slate-400 font-medium">/ bulan</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Tenor {tenorMonths} bulan ({calculation.remainingTenorInstallments}x sisa angsuran via {scheme})
              </p>
            </div>

            {/* TDP Highlight Box */}
            <div className="p-4 rounded-[14px] bg-orange-600/15 border border-orange-500/30">
              <span className="text-[11px] font-bold uppercase tracking-wider text-orange-400 font-mono">
                Total Pembayaran Pertama (TDP)
              </span>
              <p className="text-2xl font-black font-mono text-orange-500 mt-1">
                {formatIdr(calculation.totalDownPayment)}
              </p>
              <p className="text-[11px] text-slate-300 mt-1">
                Sudah termasuk DP murni, premi asuransi Th.1, biaya administrasi, dan provisi resmi.
              </p>
            </div>

            {/* Breakdown Table */}
            <div className="border-t border-slate-800 pt-4 space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Uang Muka Murni ({calculation.dpPercent}%)</span>
                <span className="font-mono text-white">{formatIdr(calculation.dpNominal)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Pokok Hutang Bersih</span>
                <span className="font-mono text-white">{formatIdr(calculation.pokokHutang)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Total Estimasi Bunga ({selectedPartner.rate}% p.a.)</span>
                <span className="font-mono text-white">{formatIdr(calculation.totalInterestNominal)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Biaya Administrasi Kredit</span>
                <span className="font-mono text-white">{formatIdr(calculation.adminFee)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Asuransi Th. 1 ({insuranceType})</span>
                <span className="font-mono text-white">{formatIdr(calculation.insuranceFeeYear1)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Biaya Provisi &amp; Polis</span>
                <span className="font-mono text-white">{formatIdr(calculation.provisionFee)}</span>
              </div>
              {scheme === 'ADDM' && (
                <div className="flex justify-between text-orange-400 font-semibold pt-1 border-t border-slate-800">
                  <span>Angsuran Bulan ke-1 (ADDM)</span>
                  <span className="font-mono">{formatIdr(calculation.monthlyInstallment)}</span>
                </div>
              )}
            </div>

            {/* WhatsApp CTA */}
            <a
              href={`https://wa.me/6281234567890?text=${generateWhatsAppMessage()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 rounded-[12px] bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Konsultasikan via WhatsApp Sales</span>
            </a>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center leading-relaxed">
            *Simulasi ini merupakan estimasi indikatif resmi AutoMobil. Persetujuan dan nilai riil dapat disesuaikan saat verifikasi dokumen calon debitur oleh leasing rekanan.
          </p>
        </div>
      </div>
    </div>
  );
};
