import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileText, ShieldAlert } from 'lucide-react';
import { Button } from '../../components/ui/button';

const procedures = [
  {
    num: '01',
    title: 'Pengajuan Data Awal',
    desc: 'Informasikan merek, tipe, tahun, odometer, dan foto kondisi kendaraan Anda melalui showroom atau chat sales.',
  },
  {
    num: '02',
    title: 'Inspeksi Fisik & Mesin',
    desc: 'Tim inspektor kami memeriksa bodi, rangka, mesin, serta kelistrikan kendaraan di showroom.',
  },
  {
    num: '03',
    title: 'Penawaran Harga Transparan',
    desc: 'Anda menerima rincian nilai taksiran objektif sesuai kondisi riil dan harga pasar terkini.',
  },
  {
    num: '04',
    title: 'Serah Terima & Potong Harga',
    desc: 'Nilai trade-in langsung memotong harga unit baru pilihan Anda (tunai maupun DP kredit).',
  },
];

const userObligations = [
  'Kendaraan merupakan milik sah atau memiliki surat kuasa resmi dari pemilik sesuai BPKB.',
  'Kendaraan bebas dari sengketa hukum, blokir pajak, atau tunggakan tilang elektronik (ETLE).',
  'Memberikan informasi riwayat pemakaian, kecelakaan, atau perbaikan besar secara jujur.',
  'Membawa unit langsung ke showroom untuk proses inspeksi fisik dan verifikasi nomor rangka/mesin.',
];

const minAdminDocs = [
  { name: 'KTP Pemilik', note: 'Sesuai nama pada STNK/BPKB atau disertai surat kuasa' },
  { name: 'STNK Asli & Aktif', note: 'Pajak kendaraan hidup (atau diselesaikan saat transaksi)' },
  { name: 'BPKB Asli', note: 'Atau surat keterangan lunas/take-over jika masih leasing' },
  { name: 'Faktur & Kwitansi', note: 'Faktur pembelian awal dan kwitansi bermaterai' },
  { name: 'Kunci Cadangan & Buku Servis', note: 'Nilai tambah untuk taksiran harga lebih optimal' },
];

export const TradeInPage: React.FC = () => (
  <div className="bg-[#FAFAF9] pb-20">
    <section className="relative h-[50vh] min-h-[420px] pt-28 pb-12 px-4 sm:px-6 flex items-end bg-[#141210] text-white overflow-hidden">
      <img
        src="/images/showroom/toyota-innova-zenix.jpg"
        alt="Trade-In Mobil Lama"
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
          Layanan · Tukar Tambah
        </p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-white leading-[1.08]">
          Trade-In <span className="text-flush-orange-500">Mobil Lama.</span>
        </h1>
        <p className="text-sm text-stone-300 max-w-xl leading-relaxed">
          Tukar tambah kendaraan lama Anda dengan unit showroom pilihan secara transparan,
          terukur, dan selesai dalam satu hari.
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
        {/* Prosedur & Langkah-Langkah */}
        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flush-orange-600">
              Alur Resmi
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900 mt-1">
              Prosedur &amp; Langkah-Langkah Trade-In
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {procedures.map((p) => (
              <div key={p.num} className="rounded-3xl bg-white border border-stone-200 p-6 space-y-3">
                <span className="text-sm font-bold tracking-widest text-flush-orange-600 tabular-nums">
                  {p.num}
                </span>
                <h3 className="text-base font-semibold text-stone-900">{p.title}</h3>
                <p className="text-xs text-stone-500 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Kewajiban User & Minimum Administrasi */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-3xl bg-white border border-stone-200 p-7 space-y-5">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="h-5 w-5 text-flush-orange-600" />
              <h2 className="text-lg font-semibold text-stone-900">
                Kewajiban Pemilik (User)
              </h2>
            </div>
            <ul className="space-y-3">
              {userObligations.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs sm:text-sm text-stone-600 leading-relaxed">
                  <CheckCircle2 className="h-4 w-4 text-flush-orange-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 rounded-3xl bg-[#141210] text-white p-7 space-y-5">
            <div className="flex items-center gap-2.5">
              <FileText className="h-5 w-5 text-flush-orange-400" />
              <h2 className="text-lg font-semibold text-white">
                Minimum Administrasi Wajib
              </h2>
            </div>
            <div className="divide-y divide-white/10 border-t border-white/10">
              {minAdminDocs.map((doc) => (
                <div key={doc.name} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="text-xs sm:text-sm font-semibold text-white">{doc.name}</span>
                  <span className="text-[11px] text-stone-400">{doc.note}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="rounded-3xl bg-flush-orange-600 text-white p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="text-xl font-semibold">Siap Tukar Tambah Unit Anda?</h3>
            <p className="text-xs sm:text-sm text-white/90">
              Pilih unit pengganti di katalog kami atau masuk ke portal untuk mengajukan trade-in.
            </p>
          </div>
          <Button
            asChild
            className="rounded-full bg-[#141210] hover:bg-stone-900 text-white px-6 shrink-0"
          >
            <Link to="/catalog">
              Pilih Unit Pengganti
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  </div>
);
