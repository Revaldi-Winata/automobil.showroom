import React from 'react';
import { FileText } from 'lucide-react';

export const TermsPage: React.FC = () => (
  <div className="bg-[#FAFAF9] pt-28 pb-20 px-4 sm:px-6">
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="border-b border-stone-200 pb-6 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-flush-orange-600">
          Legal · AutoMobil
        </p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-stone-900">
          Syarat &amp; Ketentuan
        </h1>
        <p className="text-xs text-stone-500">Terakhir diperbarui: Desember 2026</p>
      </div>

      <div className="rounded-3xl bg-white border border-stone-200 p-6 sm:p-8 space-y-6 text-sm text-stone-600 leading-relaxed">
        <div className="flex items-center gap-2 text-stone-900 font-semibold">
          <FileText className="h-5 w-5 text-flush-orange-600" />
          Ketentuan Penggunaan Portal &amp; Transaksi
        </div>
        <p>
          Seluruh informasi harga, spesifikasi, dan simulasi cicilan pada portal publik AutoMobil
          bersifat informatif dan dapat berubah sewaktu-waktu sesuai ketersediaan unit serta
          ketentuan rekanan leasing.
        </p>
        <p>
          Sesi test drive dilaksanakan langsung di area showroom AutoMobil dengan syarat membawa
          SIM A yang masih berlaku. Garansi mesin 1 tahun dan garansi pengerjaan bengkel berlaku
          sesuai ketentuan servis berkala yang tercantum pada dokumen serah terima.
        </p>
      </div>
    </div>
  </div>
);
