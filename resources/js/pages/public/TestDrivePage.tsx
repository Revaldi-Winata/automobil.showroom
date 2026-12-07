import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  MapPin,
  FileText,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import { Button } from '../../components/ui/button';

const procedures = [
  {
    num: '01',
    title: 'Pilih Unit di Katalog',
    desc: 'Tentukan 1–2 unit pilihan Anda melalui katalog online atau konsultasikan dengan tim sales.',
  },
  {
    num: '02',
    title: 'Datang ke Showroom',
    desc: 'Kunjungi AutoMobil Showroom sesuai jam operasional. Tim kami menyiapkan unit dalam kondisi prima.',
  },
  {
    num: '03',
    title: 'Verifikasi SIM & Formulir',
    desc: 'Tunjukkan SIM A aktif dan KTP asli untuk verifikasi singkat serta tanda tangan formulir test drive.',
  },
  {
    num: '04',
    title: 'Uji Berkendara',
    desc: 'Nikmati sesi test drive di rute sekitar showroom dengan pendampingan sales konsultan kami.',
  },
];

const adminDocs = [
  { name: 'SIM A Asli & Aktif', note: 'Wajib dibawa dan masih berlaku saat sesi test drive' },
  { name: 'KTP Asli', note: 'Untuk verifikasi identitas pengunjung di resepsionis' },
  { name: 'Formulir Test Drive', note: 'Diisi dan ditandatangani di showroom sebelum berangkat' },
];

const rules = [
  'Sesi test drive dilaksanakan langsung di showroom (tidak diantar ke rumah).',
  'Wajib didampingi oleh sales konsultan AutoMobil selama sesi berlangsung.',
  'Mematuhi batas kecepatan, rambu lalu lintas, dan rute yang telah ditentukan.',
  'Tidak diperkenankan mengemudi di bawah pengaruh alkohol atau obat-obatan.',
];

export const TestDrivePage: React.FC = () => (
  <div className="bg-[#FAFAF9] pb-20">
    <section className="relative h-[50vh] min-h-[420px] pt-28 pb-12 px-4 sm:px-6 flex items-end bg-[#141210] text-white overflow-hidden">
      <img
        src="/images/showroom/honda-hrv.jpg"
        alt="Test Drive di Showroom"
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
          Layanan · Test Drive
        </p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-white leading-[1.08]">
          Test Drive <span className="text-flush-orange-500">di Showroom.</span>
        </h1>
        <p className="text-sm text-stone-300 max-w-xl leading-relaxed">
          Rasakan langsung kenyamanan, performa, dan kondisi unit pilihan Anda bersama tim sales kami.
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
        {/* Tata Cara & Prosedur */}
        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flush-orange-600">
              Tata Cara
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900 mt-1">
              Prosedur Test Drive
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

        {/* Administrasi & Ketentuan + Lokasi */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl bg-white border border-stone-200 p-7 space-y-4">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-flush-orange-600" />
                <h2 className="text-lg font-semibold text-stone-900">
                  Syarat Administrasi Wajib
                </h2>
              </div>
              <div className="divide-y divide-stone-100 border-t border-stone-100">
                {adminDocs.map((doc) => (
                  <div key={doc.name} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span className="text-xs sm:text-sm font-semibold text-stone-900">{doc.name}</span>
                    <span className="text-xs text-stone-500">{doc.note}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-white border border-stone-200 p-7 space-y-4">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-5 w-5 text-flush-orange-600" />
                <h2 className="text-lg font-semibold text-stone-900">
                  Ketentuan Selama Test Drive
                </h2>
              </div>
              <ul className="space-y-2.5">
                {rules.map((r) => (
                  <li key={r} className="flex items-start gap-2.5 text-xs sm:text-sm text-stone-600">
                    <CheckCircle2 className="h-4 w-4 text-flush-orange-600 shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl bg-[#141210] text-white p-8 space-y-5">
            <CalendarCheck className="h-7 w-7 text-flush-orange-500" />
            <h2 className="text-2xl font-semibold">Lokasi &amp; Jam Kunjungan</h2>
            <div className="space-y-2.5 text-xs text-stone-300">
              <p className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-flush-orange-400 shrink-0 mt-0.5" />
                Jl. Raya Puspitek, Buaran, Kec. Pamulang, Kota Tangerang Selatan, Banten 15310
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-flush-orange-400 shrink-0" />
                Senin – Minggu · 09.00 – 18.00 WIB
              </p>
            </div>
            <Button asChild className="w-full rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white h-11">
              <Link to="/catalog">
                Pilih Unit untuk Test Drive
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  </div>
);
