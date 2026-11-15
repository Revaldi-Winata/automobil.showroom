import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import {
  Calculator,
  ShieldCheck,
  CheckCircle2,
  Car,
  ChevronRight,
  Percent,
  Calendar,
  Building2,
  ArrowRight,
  FileText,
} from 'lucide-react';
import { CreditFinancingCalculator } from '../../components/public/CreditFinancingCalculator';

export const FinancingCalculatorPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
      {/* Page Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 text-xs font-bold border border-orange-200 dark:border-orange-800">
          <Calculator className="h-3.5 w-3.5 text-orange-600" />
          <span>Kalkulator Pembiayaan Mandiri OTR</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white font-heading">
          Simulasi Pinjaman &amp; Komparasi Angsuran
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Rencanakan pembiayaan kendaraan impian Anda secara transparan dengan simulasi Total Pembayaran Pertama (TDP), skema ADDM/ADDB, dan suku bunga kompetitif resmi terdaftar OJK.
        </p>
      </div>

      {/* Main Credit Financing Calculator Engine */}
      <CreditFinancingCalculator standalonePage initialPrice={380000000} />

      {/* Bottom Guidance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-[20px] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="h-10 w-10 rounded-[12px] bg-orange-50 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center font-bold">
            <Percent className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Bunga Flat Transparan</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Perhitungan cicilan menggunakan bunga flat per tahun dari lembaga pembiayaan rekanan resmi tanpa biaya tersembunyi.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-[20px] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="h-10 w-10 rounded-[12px] bg-orange-50 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center font-bold">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Asuransi Komprehensif</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Pilihan perlindungan All Risk atau TLO dari asuransi terakreditasi menjaga aset kendaraan Anda selama masa tenor.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-[20px] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="h-10 w-10 rounded-[12px] bg-orange-50 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center font-bold">
            <Building2 className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">11 Mitra Resmi OJK</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Persetujuan kilat 1x24 jam dari leasing ternama seperti BCA Finance, Mandiri Utama Finance, Maybank, Adira, dan BSI OTO.
          </p>
        </div>
      </div>
    </div>
  );
};
