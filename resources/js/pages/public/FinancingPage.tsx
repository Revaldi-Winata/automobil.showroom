import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { NumericInput } from '../../components/ui/numeric-input';

export const FinancingPage: React.FC = () => {
  const [price, setPrice] = useState('400000000');
  const [dp, setDp] = useState('80000000');
  const [tenor, setTenor] = useState(36);

  const monthly = useMemo(() => {
    const p = Math.max(Number(price) || 0, 0);
    const d = Math.min(Math.max(Number(dp) || 0, 0), p);
    const principal = Math.max(p - d, 0);
    const total = principal + principal * 0.065 * (tenor / 12);
    return Math.round(total / tenor);
  }, [price, dp, tenor]);

  return (
    <div className="bg-[#FAFAF9] pb-20">
      <section className="relative h-[50vh] min-h-[420px] pt-28 pb-12 px-4 sm:px-6 flex items-end bg-[#141210] text-white overflow-hidden">
        <img
          src="/images/showroom/toyota-avanza.jpg"
          alt="Simulasi Kredit"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#141210] via-[#141210]/70 to-[#141210]/40"
        />
        <div className="relative z-10 mx-auto max-w-6xl w-full space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-flush-orange-400">
            Layanan · Pembiayaan
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-white leading-[1.08]">
            Simulasi Kredit <span className="text-flush-orange-500">Fleksibel.</span>
          </h1>
          <p className="text-sm text-stone-300 max-w-xl leading-relaxed">
            Hitung estimasi cicilan bulanan dengan bunga kompetitif, DP mulai 15%, dan
            rekanan leasing resmi terdaftar OJK.
          </p>
        </div>
      </section>

      <div className="relative pt-14 px-4 sm:px-6 overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div
            className="absolute inset-0 opacity-55"
            style={{
              backgroundImage: 'radial-gradient(#d6d3d1 1.25px, transparent 1.25px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="absolute top-16 -right-16 h-64 w-64 rounded-full border-[16px] border-flush-orange-500/15" />
          <div className="absolute bottom-16 -left-16 h-52 w-52 rounded-full bg-flush-orange-400/12" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Kalkulator */}
            <div className="lg:col-span-7 rounded-3xl bg-white border border-stone-200 p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-2 text-base font-semibold text-stone-900">
                <Calculator className="h-5 w-5 text-flush-orange-600" />
                Kalkulator Simulasi Kredit
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-stone-700">Harga Mobil (Rp)</label>
                  <NumericInput value={price} onValueChange={setPrice} />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-stone-700">Uang Muka / DP (Rp)</label>
                    <div className="flex items-center gap-1">
                      {[15, 20, 30, 40].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setDp(String(Math.round(((Number(price) || 0) * pct) / 100)))}
                          className="px-2 py-0.5 rounded-full bg-stone-50 border border-stone-200 text-[10px] font-medium text-stone-700 hover:border-flush-orange-400 hover:text-flush-orange-600 tabular-nums"
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <NumericInput value={dp} onValueChange={setDp} />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-stone-700">Tenor (Bulan)</label>
                <div className="grid grid-cols-5 gap-2">
                  {[12, 24, 36, 48, 60].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTenor(t)}
                      className={`py-2.5 rounded-xl text-xs font-semibold tabular-nums ${
                        tenor === t
                          ? 'bg-[#141210] text-white'
                          : 'bg-stone-50 border border-stone-200 text-stone-700'
                      }`}
                    >
                      {t}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200 flex items-center justify-between">
                <span className="text-sm text-stone-500">Estimasi Cicilan / Bulan</span>
                <span className="text-2xl font-semibold text-flush-orange-600 tabular-nums">
                  {new Intl.NumberFormat('id-ID', {
                    style: 'currency',
                    currency: 'IDR',
                    maximumFractionDigits: 0,
                  }).format(monthly)}
                </span>
              </div>
            </div>

            {/* Syarat Administrasi Kredit */}
            <div className="lg:col-span-5 rounded-3xl bg-[#141210] text-white p-7 sm:p-8 space-y-5">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-flush-orange-400" />
                <h2 className="text-lg font-semibold">Syarat Pengajuan Kredit</h2>
              </div>
              <ul className="space-y-3 text-xs sm:text-sm text-stone-300">
                {[
                  'KTP Pemohon & Pasangan (jika sudah menikah)',
                  'Kartu Keluarga (KK) & NPWP',
                  'Slip Gaji 3 bulan terakhir / Rekening Koran',
                  'Bukti Kepemilikan Rumah (PBB / Rek. Listrik)',
                ].map((doc) => (
                  <li key={doc} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-flush-orange-500 shrink-0 mt-0.5" />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-stone-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-flush-orange-400" />
                  9 Rekanan Leasing OJK
                </span>
                <Link to="/partner" className="text-flush-orange-400 hover:underline inline-flex items-center gap-1">
                  Lihat Partner
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
