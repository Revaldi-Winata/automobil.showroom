import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Button } from '../../components/ui/button';

interface PartnerInfo {
  name: string;
  file: string;
  role: string;
  about: string;
  tenor: string;
  ojk: string;
}

const partners: PartnerInfo[] = [
  {
    name: 'PT BCA Finance',
    file: 'bca.png',
    role: 'Rekanan Pembiayaan Utama · Kredit Mobil Pilihan',
    about: 'Perusahaan pembiayaan kendaraan roda empat terkemuka di bawah grup BCA dengan proses persetujuan cepat dan suku bunga kompetitif.',
    tenor: 'Tenor 1 – 5 Tahun',
    ojk: 'Terdaftar & Diawasi OJK',
  },
  {
    name: 'PT Mandiri Tunas Finance',
    file: 'Mandiri.png',
    role: 'Rekanan Pembiayaan Resmi · Kredit & Fleet',
    about: 'Anak perusahaan Bank Mandiri yang menyediakan solusi kredit kendaraan dengan jaringan layanan luas di seluruh Indonesia.',
    tenor: 'Tenor 1 – 5 Tahun',
    ojk: 'Terdaftar & Diawasi OJK',
  },
  {
    name: 'PT Adira Dinamika Multi Finance',
    file: 'Adira Dinamika Multi.png',
    role: 'Rekanan Pembiayaan Nasional · Tunai & Kredit',
    about: 'Lembaga pembiayaan otomotif berpengalaman yang mendukung skema DP ringan dan proses survei fleksibel.',
    tenor: 'Tenor 1 – 5 Tahun',
    ojk: 'Terdaftar & Diawasi OJK',
  },
  {
    name: 'PT CIMB Niaga Auto Finance',
    file: 'CIMB Niaga.jpg',
    role: 'Rekanan Pembiayaan · Kredit Syariah & Konvensional',
    about: 'Menawarkan fasilitas pembiayaan mobil bekas tersertifikasi dengan pilihan akad syariah maupun konvensional.',
    tenor: 'Tenor 1 – 5 Tahun',
    ojk: 'Terdaftar & Diawasi OJK',
  },
  {
    name: 'PT Clipan Finance Indonesia',
    file: 'Clipan.png',
    role: 'Rekanan Pembiayaan · Kredit Mobil Bekas',
    about: 'Perusahaan pembiayaan publik yang berfokus pada kredit kendaraan bermotor dengan skema angsuran transparan.',
    tenor: 'Tenor 1 – 4 Tahun',
    ojk: 'Terdaftar & Diawasi OJK',
  },
  {
    name: 'PT Maybank Indonesia Finance',
    file: 'Maybank Indonesia.png',
    role: 'Rekanan Pembiayaan · Segmen Premium & MPV',
    about: 'Bagian dari Maybank Group yang melayani pembiayaan kendaraan keluarga hingga segmen premium.',
    tenor: 'Tenor 1 – 5 Tahun',
    ojk: 'Terdaftar & Diawasi OJK',
  },
  {
    name: 'PT Oto Multiartha',
    file: 'Oto Multiartha.jpg',
    role: 'Rekanan Pembiayaan · Proses Cepat',
    about: 'Spesialis pembiayaan mobil dengan persetujuan dokumen ringkas dan jaringan cabang yang responsif.',
    tenor: 'Tenor 1 – 5 Tahun',
    ojk: 'Terdaftar & Diawasi OJK',
  },
  {
    name: 'PT Federal International Finance',
    file: 'Federal International.png',
    role: 'Rekanan Pembiayaan · Astra Group',
    about: 'Perusahaan pembiayaan di bawah ekosistem Astra yang mendukung kemudahan transaksi di showroom.',
    tenor: 'Tenor 1 – 4 Tahun',
    ojk: 'Terdaftar & Diawasi OJK',
  },
  {
    name: 'PT Astra Credit Companies',
    file: 'Astra Credit Companies.jpg',
    role: 'Rekanan Pembiayaan · Kredit & Trade-In',
    about: 'Penyedia layanan pembiayaan otomotif terintegrasi yang mendukung pembelian unit maupun tukar tambah.',
    tenor: 'Tenor 1 – 5 Tahun',
    ojk: 'Terdaftar & Diawasi OJK',
  },
];

export const PartnerPage: React.FC = () => (
  <div className="bg-[#FAFAF9] pb-20">
    {/* HALF-SCREEN HERO */}
    <section className="relative h-[50vh] min-h-[420px] pt-28 pb-12 px-4 sm:px-6 flex items-end bg-[#141210] text-white overflow-hidden">
      <img
        src="/images/showroom/toyota-innova-zenix.jpg"
        alt="Partner Leasing AutoMobil"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#141210] via-[#141210]/70 to-[#141210]/40"
      />
      <div className="relative z-10 mx-auto max-w-6xl w-full flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-flush-orange-400">
            Rekanan Resmi
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-white leading-[1.08]">
            Partner Leasing <span className="text-flush-orange-500">Terpercaya.</span>
          </h1>
          <p className="text-sm text-stone-300 leading-relaxed">
            AutoMobil bekerja sama dengan 9 lembaga pembiayaan resmi terdaftar OJK untuk
            memastikan proses kredit aman, transparan, dan cepat.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-xs text-stone-200 self-start lg:self-auto">
          <ShieldCheck className="h-3.5 w-3.5 text-flush-orange-400" />
          100% Terdaftar &amp; Diawasi OJK
        </span>
      </div>
    </section>

    <div className="relative pt-14 px-4 sm:px-6 overflow-hidden">
      {/* Geometric Background Decorations */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-55"
          style={{
            backgroundImage: 'radial-gradient(#d6d3d1 1.25px, transparent 1.25px)',
            backgroundSize: '24px 24px',
          }}
        />
        <div className="absolute top-20 -right-16 h-64 w-64 rounded-full border-[16px] border-flush-orange-500/15" />
        <div className="absolute bottom-20 -left-16 h-52 w-52 rounded-full bg-flush-orange-400/12" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {partners.map((p) => (
            <div
              key={p.name}
              className="rounded-3xl bg-white border border-stone-200 p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-stone-50 border border-stone-200 p-2 overflow-hidden">
                    <img
                      src={`/storage/logo-partner/${p.file}`}
                      alt={p.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-stone-900">{p.name}</h2>
                    <p className="text-[11px] font-medium text-flush-orange-600 mt-0.5">
                      {p.role}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-stone-500 leading-relaxed">{p.about}</p>
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-600">
                <span className="font-medium tabular-nums">{p.tenor}</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {p.ojk}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="rounded-3xl bg-[#141210] text-white p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="text-xl font-semibold">Ingin Cek Estimasi Cicilan?</h3>
            <p className="text-xs text-stone-300">
              Gunakan kalkulator simulasi kredit kami untuk menghitung DP dan tenor yang sesuai.
            </p>
          </div>
          <Button
            asChild
            className="rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white px-6 shrink-0"
          >
            <Link to="/financing">
              Buka Simulasi Kredit
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  </div>
);
