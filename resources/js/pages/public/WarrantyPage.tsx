import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Wrench,
  FileCheck2,
  PhoneCall,
  CheckCircle2,
  Award,
} from 'lucide-react';
import { Button } from '../../components/ui/button';

const warrantyPillars = [
  {
    icon: ShieldCheck,
    title: 'Garansi Mesin & Transmisi 1 Tahun',
    desc: 'Perlindungan komponen utama mesin, transmisi (AT/MT/CVT), dan sistem pendingin hingga 1 tahun atau 20.000 km.',
  },
  {
    icon: Award,
    title: 'Jaminan Bebas Tabrak & Banjir',
    desc: 'Setiap unit lolos inspeksi 150+ titik. Jaminan pengembalian jika terbukti bekas tabrak struktur atau banjir.',
  },
  {
    icon: Wrench,
    title: 'Garansi Pengerjaan Bengkel 14 Hari',
    desc: 'Setiap servis dan penggantian suku cadang di AutoMobil Workshop dilindungi garansi 14 hari atau 1.000 km.',
  },
  {
    icon: FileCheck2,
    title: 'Pengurusan Dokumen & STNK',
    desc: 'Bantuan balik nama BPKB, perpanjangan STNK tahunan/5 tahunan, cek fisik, hingga mutasi kendaraan.',
  },
  {
    icon: PhoneCall,
    title: 'Dukungan Darurat & Towing',
    desc: 'Koordinasi bantuan derek ke bengkel rekanan serta konsultasi teknis langsung dengan kepala mekanik.',
  },
  {
    icon: CheckCircle2,
    title: 'Prioritas Antrean Servis',
    desc: 'Pemegang kartu pelanggan AutoMobil mendapatkan jalur prioritas saat servis berkala di workshop kami.',
  },
];

const warrantyTerms = [
  'Melakukan servis berkala tepat waktu sesuai jadwal di AutoMobil Workshop atau bengkel resmi.',
  'Tidak melakukan modifikasi ekstrem pada mesin, ECU, maupun sistem kelistrikan utama.',
  'Kerusakan bukan disebabkan oleh kelalaian pemakaian, balapan, atau bencana alam.',
  'Menunjukkan dokumen serah terima dan riwayat servis saat mengajukan klaim garansi.',
];

export const WarrantyPage: React.FC = () => (
  <div className="bg-[#FAFAF9] pb-20">
    <section className="relative h-[50vh] min-h-[420px] pt-28 pb-12 px-4 sm:px-6 flex items-end bg-[#141210] text-white overflow-hidden">
      <img
        src="/images/showroom/mitsubishi-xpander.jpg"
        alt="Garansi & After-Sales"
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
          Layanan · Proteksi Menyeluruh
        </p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-white leading-[1.08]">
          Garansi &amp; <span className="text-flush-orange-500">After-Sales.</span>
        </h1>
        <p className="text-sm text-stone-300 max-w-xl leading-relaxed">
          Perlindungan menyeluruh pasca-pembelian mulai dari garansi mesin, jaminan inspeksi,
          pengurusan dokumen, hingga dukungan bengkel resmi.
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
        <div className="absolute top-1/2 left-[8%] h-24 w-24 rounded-2xl border-2 border-dashed border-stone-400/45 rotate-12" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl space-y-12">
        {/* 6 Pilar Garansi & After-Sales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {warrantyPillars.map((item) => (
            <div key={item.title} className="rounded-3xl bg-white border border-stone-200 p-7 space-y-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-flush-orange-50 text-flush-orange-600">
                <item.icon className="h-5 w-5" />
              </span>
              <h2 className="text-base font-semibold text-stone-900">{item.title}</h2>
              <p className="text-xs text-stone-500 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Syarat & Ketentuan Klaim */}
        <div className="rounded-3xl bg-[#141210] text-white p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flush-orange-400">
              Ketentuan Klaim
            </p>
            <h2 className="text-2xl font-semibold">Syarat Berlaku Garansi</h2>
            <p className="text-xs text-stone-300 leading-relaxed">
              Pastikan ketentuan berikut terpenuhi agar hak garansi Anda tetap aktif sepanjang masa perlindungan.
            </p>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {warrantyTerms.map((term) => (
              <div key={term} className="flex items-start gap-2.5 text-xs sm:text-sm text-stone-200">
                <CheckCircle2 className="h-4 w-4 text-flush-orange-500 shrink-0 mt-0.5" />
                <span>{term}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl bg-white border border-stone-200 p-6 sm:p-8">
          <div>
            <h3 className="text-lg font-semibold text-stone-900">Butuh Jadwal Servis Berkala?</h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Kunjungi AutoMobil Workshop untuk menjaga garansi tetap aktif.
            </p>
          </div>
          <Button asChild className="rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white px-6">
            <Link to="/workshop">
              Ke Halaman Workshop
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  </div>
);
