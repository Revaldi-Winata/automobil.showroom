import React, { useState } from 'react';
import { Calculator, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { formatRupiah } from '@/lib/utils';

export const CreditSimulatorPage: React.FC = () => {
  const [vehiclePrice, setVehiclePrice] = useState<number>(300000000);
  const [dpPercentage, setDpPercentage] = useState<number>(20);
  const [tenorYears, setTenorYears] = useState<number>(3);
  const annualInterestRate = 4.5; // 4.5% flat per year

  const downPayment = (vehiclePrice * dpPercentage) / 100;
  const principal = vehiclePrice - downPayment;
  const tenorMonths = tenorYears * 12;
  const totalInterest = principal * (annualInterestRate / 100) * tenorYears;
  const totalFinanced = principal + totalInterest;
  const monthlyInstallment = Math.round(totalFinanced / tenorMonths);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Kalkulator Simulasi Kredit</h1>
        <p className="text-sm text-slate-500 mt-1">
          Rencanakan pembiayaan kendaraan impian Anda dengan perhitungan suku bunga transparan dan tenor fleksibel.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Input Parameters */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calculator className="w-5 h-5 text-blue-600" /> Parameter Simulasi
              </CardTitle>
              <CardDescription>
                Sesuaikan harga unit, persentase uang muka (DP), dan jangka waktu angsuran.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Vehicle Price */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold">
                  <label>Harga Mobil (OTR)</label>
                  <span className="text-blue-600 font-bold">{formatRupiah(vehiclePrice)}</span>
                </div>
                <input
                  type="range"
                  min={100000000}
                  max={1500000000}
                  step={5000000}
                  value={vehiclePrice}
                  onChange={(e) => setVehiclePrice(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Rp 100 Jt</span>
                  <span>Rp 1.5 M</span>
                </div>
              </div>

              {/* DP Percentage */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold">
                  <label>Uang Muka (DP {dpPercentage}%)</label>
                  <span className="text-blue-600 font-bold">{formatRupiah(downPayment)}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={50}
                  step={5}
                  value={dpPercentage}
                  onChange={(e) => setDpPercentage(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between text-xs text-slate-400">
                  <span>10% (Min)</span>
                  <span>50%</span>
                </div>
              </div>

              {/* Tenor */}
              <div className="space-y-2">
                <label className="text-sm font-semibold block">Jangka Waktu Tenor</label>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((year) => (
                    <button
                      key={year}
                      type="button"
                      onClick={() => setTenorYears(year)}
                      className={`py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                        tenorYears === year
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {year} Tahun ({year * 12} bln)
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Calculation Result */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="border-blue-200 bg-gradient-to-br from-blue-50/50 to-white shadow-md">
            <CardHeader className="border-b border-blue-100/60 pb-4">
              <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Hasil Estimasi Kredit</span>
              <div className="pt-2">
                <p className="text-xs text-slate-500">Estimasi Cicilan per Bulan</p>
                <p className="text-3xl font-black text-blue-600 tracking-tight mt-0.5">
                  {formatRupiah(monthlyInstallment)}
                  <span className="text-xs font-normal text-slate-400"> / bulan</span>
                </p>
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Total Uang Muka (DP)</span>
                <span className="font-semibold text-slate-900">{formatRupiah(downPayment)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Pokok Pembiayaan</span>
                <span className="font-semibold text-slate-900">{formatRupiah(principal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Suku Bunga Estimasi</span>
                <span className="font-semibold text-slate-900">{annualInterestRate}% / Tahun Flat</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total Bunga ({tenorYears} Thn)</span>
                <span className="font-semibold text-slate-900">{formatRupiah(totalInterest)}</span>
              </div>
              <div className="h-px bg-slate-200 my-2" />
              <div className="flex justify-between text-slate-900 font-bold">
                <span>Total Pelunasan Kredit</span>
                <span className="text-blue-600">{formatRupiah(totalFinanced)}</span>
              </div>

              <div className="pt-4">
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-2 font-semibold">
                  Konsultasikan Simulasi Ini <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800 space-y-1">
            <p className="font-bold">Catatan Penyangkalan (Disclaimer):</p>
            <p className="leading-relaxed">
              Hasil perhitungan simulasi bersifat estimasi untuk perencanaan awal dan belum termasuk biaya provisi, asuransi kendaraan, dan administrasi fidusia.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
