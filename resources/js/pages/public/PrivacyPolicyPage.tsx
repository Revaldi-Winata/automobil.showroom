import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => (
  <div className="bg-[#FAFAF9] pt-28 pb-20 px-4 sm:px-6">
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="border-b border-stone-200 pb-6 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-flush-orange-600">
          Legal · AutoMobil
        </p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-stone-900">
          Kebijakan Privasi
        </h1>
        <p className="text-xs text-stone-500">Terakhir diperbarui: Desember 2026</p>
      </div>

      <div className="rounded-3xl bg-white border border-stone-200 p-6 sm:p-8 space-y-6 text-sm text-stone-600 leading-relaxed">
        <div className="flex items-center gap-2 text-stone-900 font-semibold">
          <ShieldCheck className="h-5 w-5 text-flush-orange-600" />
          Perlindungan Data Pengunjung &amp; Pelanggan
        </div>
        <p>
          AutoMobil menghormati privasi setiap pengunjung portal publik maupun pelanggan terdaftar.
          Informasi yang Anda berikan melalui formulir chat sales (nomor telepon/WhatsApp, nama,
          dan pesan) hanya digunakan untuk keperluan konsultasi unit, penjadwalan test drive,
          simulasi pembiayaan, serta layanan bengkel.
        </p>
        <p>
          Kami tidak menjual atau membagikan data pribadi Anda kepada pihak ketiga di luar rekanan
          leasing resmi dan proses administrasi kendaraan yang Anda setujui.
        </p>
      </div>
    </div>
  </div>
);
