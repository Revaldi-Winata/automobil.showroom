import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Cog,
  BatteryCharging,
  Disc,
  Droplets,
  ArrowRight,
  Clock,
  CheckCircle2,
  Search,
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { NumericInput } from '../../components/ui/numeric-input';
import { DatePicker } from '../../components/ui/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../../components/ui/dialog';
import { useAuth } from '../../context/AuthContext';

const workshopServices = [
  {
    num: '01',
    title: 'Servis Berkala & Tune-Up',
    duration: '60 – 90 Menit',
    price: 'Mulai Rp 450.000',
    desc: 'Penggantian oli, filter, pembersihan ruang bakar, dan penyetelan mesin sesuai standar pabrikan.',
    includes: [
      'Ganti oli mesin & filter oli',
      'Pembersihan throttle body & injektor',
      'Pengecekan busi & filter udara',
      'Reset indikator servis ECU',
    ],
  },
  {
    num: '02',
    title: 'General Check-Up & Diagnostik',
    duration: '30 – 45 Menit',
    price: 'Mulai Rp 250.000',
    desc: 'Pemeriksaan komputerisasi (OBD-II) untuk mendeteksi kondisi mesin, transmisi, dan sensor.',
    includes: [
      'Scanning OBD-II seluruh modul',
      'Pengecekan kesehatan aki & pengisian',
      'Inspeksi kebocoran cairan & oli',
      'Laporan kondisi tertulis',
    ],
  },
  {
    num: '03',
    title: 'Kaki-Kaki, Suspensi & Rem',
    duration: '60 – 120 Menit',
    price: 'Mulai Rp 350.000',
    desc: 'Pengecekan shockbreaker, ball joint, spooring-balancing, serta penggantian kampas dan cakram rem.',
    includes: [
      'Pengecekan ketebalan kampas & cakram',
      'Inspeksi shockbreaker, tie rod & ball joint',
      'Kuras & ganti minyak rem DOT 4',
      'Uji jalan pasca-pengerjaan',
    ],
  },
  {
    num: '04',
    title: 'AC & Kelistrikan',
    duration: '45 – 90 Menit',
    price: 'Mulai Rp 300.000',
    desc: 'Perawatan sistem pendingin kabin, pengisian freon, pengecekan aki, alternator, dan sistem kelistrikan.',
    includes: [
      'Flushing & isi ulang freon R134a',
      'Pembersihan evaporator & blower',
      'Ganti filter kabin anti-bakteri',
      'Uji beban alternator & sekring',
    ],
  },
];

const spareParts = [
  {
    icon: Droplets,
    name: 'Oli Mesin Full Synthetic',
    category: 'Pelumas',
    price: 'Mulai Rp 450.000',
    stock: 'Ready Stock',
    note: 'Tersedia 0W-20, 5W-30, & Diesel',
  },
  {
    icon: Disc,
    name: 'Kampas Rem Depan / Belakang',
    category: 'Pengereman',
    price: 'Mulai Rp 520.000',
    stock: 'Ready Stock',
    note: 'Orisinal OEM bergaransi',
  },
  {
    icon: BatteryCharging,
    name: 'Aki Kering / Maintenance Free',
    category: 'Kelistrikan',
    price: 'Mulai Rp 950.000',
    stock: 'Terbatas',
    note: 'Gratis pasang & cek alternator',
  },
  {
    icon: Cog,
    name: 'Filter Oli, Udara & Kabin',
    category: 'Filter',
    price: 'Mulai Rp 120.000',
    stock: 'Ready Stock',
    note: 'Paket hemat servis berkala',
  },
];

const partCategories = ['Semua', 'Pelumas', 'Pengereman', 'Kelistrikan', 'Filter'] as const;

export const WorkshopPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeServiceIdx, setActiveServiceIdx] = useState(0);
  const [partCat, setPartCat] = useState<(typeof partCategories)[number]>('Semua');
  const [partSearch, setPartSearch] = useState('');
  const [servicePhone, setServicePhone] = useState('');
  const [serviceDate, setServiceDate] = useState<Date | undefined>(undefined);
  const [servicePackage, setServicePackage] = useState('');
  const [serviceNote, setServiceNote] = useState('');
  const [modalStep, setModalStep] = useState<'closed' | 'prompt' | 'register'>('closed');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!servicePhone.trim()) return;
    if (isAuthenticated) {
      navigate('/dashboard/my-services');
      return;
    }
    setModalStep('prompt');
  };

  const handleQuickRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!servicePhone.trim()) return;
    setModalStep('closed');
    navigate('/dashboard/my-services');
  };
  const activeService = workshopServices[activeServiceIdx];
  const filteredParts = spareParts.filter((p) => {
    const matchCat = partCat === 'Semua' || p.category === partCat;
    const q = partSearch.trim().toLowerCase();
    const matchSearch =
      !q || p.name.toLowerCase().includes(q) || p.note.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div className="bg-[#FAFAF9] pb-16">
      {/* HALF-SCREEN HERO (identik dengan CatalogPage) */}
      <section className="relative h-[50vh] min-h-[420px] pt-28 pb-12 px-4 sm:px-6 flex items-end bg-[#141210] text-white overflow-hidden">
        <img
          src="/images/showroom/toyota-fortuner.jpg"
          alt="AutoMobil Workshop & Sparepart"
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
              AutoMobil Workshop
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-white leading-[1.08]">
              Servis Bengkel &amp;{' '}
              <span className="text-flush-orange-500">Sparepart Resmi.</span>
            </h1>
            <p className="text-sm text-stone-300 leading-relaxed">
              Perawatan berkala, diagnostik komputerisasi, hingga suku cadang orisinal
              untuk menjaga performa kendaraan Anda tetap prima.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-stone-300">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5">
              <Clock className="h-3.5 w-3.5 text-flush-orange-400" />
              Senin – Minggu · 09.00 – 17.00
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-flush-orange-400" />
              Garansi Pengerjaan
            </span>
          </div>
        </div>
      </section>

      <div className="relative overflow-hidden">
        {/* Geometric Background Decorations */}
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
          <div className="absolute top-1/2 right-[14%] h-24 w-24 rounded-2xl border-2 border-dashed border-stone-400/45 rotate-12" />
        </div>

      {/* LAYANAN BENGKEL */}
      <section className="relative z-10 px-4 sm:px-6 pt-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flush-orange-600">
              Perawatan &amp; Perbaikan
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900 mt-1">
              Layanan Bengkel
            </h2>
          </div>

          {/* Interactive Split-Panel Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-6 divide-y divide-stone-200 border-y border-stone-200 bg-white/75">
              {workshopServices.map((srv, idx) => {
                const active = idx === activeServiceIdx;
                return (
                  <button
                    key={srv.num}
                    type="button"
                    onClick={() => setActiveServiceIdx(idx)}
                    className={`w-full text-left py-5 px-4 flex items-center justify-between gap-4 transition-colors ${
                      active ? 'bg-flush-orange-50/80' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className={`text-sm font-bold tracking-widest tabular-nums ${
                          active ? 'text-flush-orange-600' : 'text-stone-400'
                        }`}
                      >
                        {srv.num}
                      </span>
                      <div>
                        <h3 className="text-base font-semibold text-stone-900">{srv.title}</h3>
                        <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                          {srv.duration} · {srv.price}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        active ? 'text-flush-orange-600 translate-x-1' : 'text-stone-400'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-6 rounded-3xl bg-[#141210] text-white p-7 sm:p-9 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold tracking-widest text-flush-orange-400 tabular-nums">
                    LAYANAN {activeService.num}
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-stone-200 tabular-nums">
                    {activeService.duration}
                  </span>
                </div>
                <h3 className="text-2xl font-semibold tracking-tight text-white">
                  {activeService.title}
                </h3>
                <p className="text-sm text-stone-300 leading-relaxed">{activeService.desc}</p>

                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  {activeService.includes.map((inc) => (
                    <div key={inc} className="flex items-center gap-2.5 text-xs text-stone-200">
                      <CheckCircle2 className="h-4 w-4 text-flush-orange-500 shrink-0" />
                      <span>{inc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-stone-400">Estimasi Biaya</p>
                  <p className="text-lg font-semibold text-flush-orange-400 tabular-nums">
                    {activeService.price}
                  </p>
                </div>
                <Button
                  asChild
                  className="rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white px-5"
                >
                  <Link to="/login">
                    Jadwalkan Servis
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KATALOG SPAREPART RESMI (BORDERLESS-SIDE TABLE + FILTER PILLS) */}
      <section className="relative z-10 px-4 sm:px-6 pt-16">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flush-orange-600">
                Suku Cadang Orisinal
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900 mt-1">
                Daftar Sparepart
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-48">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
                <Input
                  value={partSearch}
                  onChange={(e) => setPartSearch(e.target.value)}
                  placeholder="Cari sparepart..."
                  className="pl-8 h-8 rounded-full bg-white border-stone-200 text-xs"
                />
              </div>
              {partCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPartCat(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    partCat === cat
                      ? 'bg-[#141210] text-white'
                      : 'bg-white border border-stone-200 text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto bg-white/80">
            <table className="w-full text-left border-y border-stone-200">
              <thead>
                <tr className="border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  <th className="py-3.5 px-3">Nama Sparepart</th>
                  <th className="py-3.5 px-3">Kategori</th>
                  <th className="py-3.5 px-3">Keterangan</th>
                  <th className="py-3.5 px-3">Stok</th>
                  <th className="py-3.5 px-3 text-right">Estimasi Harga</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-sm">
                {filteredParts.map((part) => (
                  <tr key={part.name} className="hover:bg-stone-50/80 transition-colors">
                    <td className="py-4 px-3 font-semibold text-stone-900">{part.name}</td>
                    <td className="py-4 px-3 text-xs text-stone-500">{part.category}</td>
                    <td className="py-4 px-3 text-xs text-stone-600">{part.note}</td>
                    <td className="py-4 px-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          part.stock === 'Ready Stock'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {part.stock}
                      </span>
                    </td>
                    <td className="py-4 px-3 text-right font-semibold text-flush-orange-600 tabular-nums">
                      {part.price}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FORM JADWAL SERVIS (VALIDASI AKUN + MODAL BUAT AKUN CEPAT) */}
      <section className="relative z-10 px-4 sm:px-6 pt-16">
        <form
          onSubmit={handleBookingSubmit}
          className="mx-auto max-w-6xl rounded-3xl bg-white border border-stone-200 p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flush-orange-600">
              Booking Antrean Bengkel
            </p>
            <h2 className="text-xl sm:text-2xl font-semibold text-stone-900">
              Jadwalkan Servis Kendaraan Anda
            </h2>
            <p className="text-xs text-stone-500">
              Masukkan nomor HP Anda untuk mengecek akun dan melanjutkan penjadwalan servis.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-2">
              <NumericInput
                required
                value={servicePhone}
                onValueChange={setServicePhone}
                placeholder="No. HP / WhatsApp *"
                className="h-11 rounded-full bg-stone-50 border-stone-200 text-xs"
              />
            </div>
            <div className="lg:col-span-3">
              <DatePicker
                value={serviceDate}
                onChange={setServiceDate}
                placeholder="Pilih tanggal servis"
                minDate={new Date()}
                className="h-11 rounded-full bg-stone-50 border-stone-200 text-xs w-full"
              />
            </div>
            <div className="lg:col-span-3">
              <Select value={servicePackage} onValueChange={setServicePackage}>
                <SelectTrigger className="h-11 rounded-full bg-stone-50 border-stone-200 text-xs">
                  <SelectValue placeholder="Pilih paket layanan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Paket Servis Berkala & Tune-Up">Paket Servis Berkala & Tune-Up</SelectItem>
                  <SelectItem value="Paket Ganti Oli & Filter">Paket Ganti Oli & Filter</SelectItem>
                  <SelectItem value="Paket Inspeksi & Diagnostik">Paket Inspeksi & Diagnostik</SelectItem>
                  <SelectItem value="Paket Kaki-Kaki & Rem">Paket Kaki-Kaki & Rem</SelectItem>
                  <SelectItem value="Paket Servis AC & Kelistrikan">Paket Servis AC & Kelistrikan</SelectItem>
                  <SelectItem value="custom">Keluhan Khusus / Lainnya</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="lg:col-span-2">
              <Input
                value={serviceNote}
                onChange={(e) => setServiceNote(e.target.value)}
                placeholder="Catatan keluhan..."
                className="h-11 rounded-full bg-stone-50 border-stone-200 text-xs"
              />
            </div>
            <div className="lg:col-span-2">
              <Button
                type="submit"
                className="w-full rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white h-11"
              >
                Jadwalkan
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
            </div>
          </div>
        </form>
      </section>

      {/* MODAL KONFIRMASI & BUAT AKUN CEPAT */}
      <Dialog open={modalStep !== 'closed'} onOpenChange={(open) => !open && setModalStep('closed')}>
        <DialogContent className="sm:max-w-md rounded-3xl">
          {modalStep === 'prompt' ? (
            <div className="space-y-5">
              <DialogHeader>
                <DialogTitle>Akun Belum Terdaftar</DialogTitle>
                <DialogDescription>
                  Nomor <strong className="text-stone-900">{servicePhone}</strong> belum memiliki
                  akun. Buat akun cepat sekarang untuk menjadwalkan &amp; memantau progres servis?
                </DialogDescription>
              </DialogHeader>
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalStep('closed')}
                  className="rounded-full"
                >
                  Nanti Saja
                </Button>
                <Button
                  type="button"
                  onClick={() => setModalStep('register')}
                  className="rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white"
                >
                  Ya, Buat Akun
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleQuickRegister} className="space-y-4">
              <DialogHeader>
                <DialogTitle>Lengkapi Akun Cepat</DialogTitle>
                <DialogDescription>
                  Cukup nomor HP yang wajib diisi; nama dan email bersifat opsional.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-stone-700">
                    No. HP / WhatsApp <span className="text-flush-orange-600">*</span>
                  </label>
                  <NumericInput
                    required
                    value={servicePhone}
                    onValueChange={setServicePhone}
                    placeholder="081234567890"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-stone-700">
                    Nama Lengkap <span className="text-stone-400">(Opsional)</span>
                  </label>
                  <Input
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Nama Anda"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-stone-700">
                    Email <span className="text-stone-400">(Opsional)</span>
                  </label>
                  <Input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="email@contoh.com"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalStep('prompt')}
                  className="rounded-full"
                >
                  Kembali
                </Button>
                <Button
                  type="submit"
                  className="rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white"
                >
                  Buat Akun &amp; Lanjutkan
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ALUR SERVIS & GARANSI PENGERJAAN */}
      <section className="relative z-10 px-4 sm:px-6 pt-16">
        <div className="mx-auto max-w-6xl grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: 'Langkah 01',
              title: 'Datang atau Jadwalkan',
              desc: 'Kunjungi bengkel langsung atau buat jadwal servis agar antrean lebih cepat.',
            },
            {
              step: 'Langkah 02',
              title: 'Diagnosa & Estimasi Jelas',
              desc: 'Teknisi memeriksa kendaraan dan memberi rincian biaya sebelum pengerjaan.',
            },
            {
              step: 'Langkah 03',
              title: 'Garansi Pengerjaan 14 Hari',
              desc: 'Setiap pengerjaan dilindungi garansi 14 hari / 1.000 km serta ruang tunggu nyaman.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-3xl bg-white border border-stone-200 p-6 space-y-2"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-flush-orange-600">
                {item.step}
              </span>
              <h3 className="text-base font-semibold text-stone-900">{item.title}</h3>
              <p className="text-xs text-stone-500 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
      </div>
    </div>
  );
};
