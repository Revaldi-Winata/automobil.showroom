import React from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Separator } from '../../components/ui/separator';
import {
  ShieldCheck,
  Scale,
  ArrowLeft,
  Calendar,
} from 'lucide-react';

export const TermsPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16 space-y-10">
      {/* Top Breadcrumb Navigation */}
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group mb-6"
        >
          <div className="h-7 w-7 rounded-[8px] border border-border flex items-center justify-center group-hover:bg-muted transition-colors">
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          </div>
          <span>Kembali ke Beranda</span>
        </Link>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="px-3 py-1 text-xs font-mono rounded-[8px]">
              <Scale className="h-3.5 w-3.5 mr-1.5 text-primary inline" />
              LEGAL DOCUMENT &bull; KLAUSUL HUKUM RESMI
            </Badge>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Syarat &amp; Ketentuan Layanan
          </h1>
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
            <Calendar className="h-3.5 w-3.5" />
            <span>Terakhir diperbarui: Oktober 2026 &bull; Versi 1.2 (Showroom SCBD Jakarta)</span>
          </div>
        </div>
      </div>

      <Separator />

      {/* Ringkasan Regulasi */}
      <Card className="rounded-[20px] border-border/80 bg-muted/30">
        <CardContent className="p-5 sm:p-6 flex items-start gap-3.5">
          <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-muted-foreground leading-relaxed">
            <strong className="text-foreground font-semibold">Pernyataan Hukum Resmi:</strong> Dokumen Syarat &amp;
            Ketentuan ini mengatur hak, kewajiban, dan tata cara transaksi pengguna pada platform{' '}
            <span className="font-semibold text-foreground">AutoMobil IMS (Integrated Dealership Operating System)</span>,
            yang beroperasi sebagai mega-showroom tunggal dan pusat layanan terpadu otomotif berlokasi di Kawasan SCBD,
            Jakarta Selatan, Republik Indonesia.
          </div>
        </CardContent>
      </Card>

      {/* Konten Pasal-Pasal */}
      <div className="space-y-8 text-sm leading-relaxed text-foreground/90">
        {/* Pasal 1 */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
              1
            </span>
            Definisi &amp; Ketentuan Umum
          </h2>
          <div className="space-y-2 text-muted-foreground text-xs sm:text-sm pl-8">
            <p>
              1.1. <strong className="text-foreground">"AutoMobil IMS"</strong> adalah sistem piranti lunak terintegrasi
              yang mencakup katalog online, manajemen inventaris fisik, penjadwalan uji kendara (Test Drive), penerbitan
              surat penawaran harga (Quotation), surat pesanan kendaraan (SPK), simulasi kredit, dan layanan purna jual bengkel.
            </p>
            <p>
              1.2. <strong className="text-foreground">"Pengguna / Pelanggan"</strong> adalah perorangan atau badan hukum
              yang mengakses portal web, melakukan reservasi unit, mengajukan jadwal uji kendara, atau membeli kendaraan
              maupun suku cadang di Showroom AutoMobil IMS.
            </p>
            <p>
              1.3. <strong className="text-foreground">"Unit Kendaraan"</strong> adalah mobil baru atau mobil pra-miliki
              bersertifikat (Certified Pre-Owned) yang terdaftar sah dengan Nomor Rangka (VIN) unik dan telah lolos inspeksi 150+ titik.
            </p>
          </div>
        </section>

        {/* Pasal 2 */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
              2
            </span>
            Reservasi Unit Mobil (Booking Fee) &amp; Transaksi Atomik
          </h2>
          <div className="space-y-2 text-muted-foreground text-xs sm:text-sm pl-8">
            <p>
              2.1. Pelanggan dapat melakukan penguncian sementara atas 1 (satu) unit mobil fisik dengan membayarkan uang muka
              pemesanan (<span className="text-foreground font-medium">Booking Fee</span>) minimal sebesar{' '}
              <span className="text-foreground font-mono font-semibold">Rp 5.000.000</span> (lima juta rupiah).
            </p>
            <p>
              2.2. Sistem memproses penguncian unit secara atomik di dalam basis data (Invariant TC-INV-01), di mana status
              kendaraan langsung berubah dari <span className="font-mono text-xs font-bold text-foreground">AVAILABLE</span> menjadi{' '}
              <span className="font-mono text-xs font-bold text-foreground">RESERVED</span> untuk mencegah reservasi ganda.
            </p>
            <p>
              2.3. Reservasi berlaku selama <span className="text-foreground font-semibold">3 x 24 jam</span> kalender sejak status
              pembayaran diverifikasi oleh Staf Keuangan. Jika dalam tenggat waktu tersebut pelunasan atau persetujuan leasing
              belum diterbitkan, unit berhak dirilis kembali ke status <span className="font-mono text-xs">AVAILABLE</span> sesuai
              kebijakan pembatalan yang berlaku.
            </p>
          </div>
        </section>

        {/* Pasal 3 */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
              3
            </span>
            Ketentuan Uji Kendara (Test Drive Protocols)
          </h2>
          <div className="space-y-2 text-muted-foreground text-xs sm:text-sm pl-8">
            <p>
              3.1. Pengajuan jadwal test drive hanya berlaku untuk unit kendaraan dengan status{' '}
              <span className="font-mono text-xs font-bold text-foreground">AVAILABLE</span>.
            </p>
            <p>
              3.2. Calon pengemudi wajib melampirkan identitas Surat Izin Mengemudi (SIM A) asli yang sah dan masih berlaku
              pada saat registrasi serta wajib menunjukkannya kepada Concierge Showroom sebelum sesi dimulai.
            </p>
            <p>
              3.3. Untuk menjamin keselamatan, kebersihan, dan kesiapan armada, sistem menerapkan aturan jeda wajib minimal{' '}
              <span className="text-foreground font-semibold">2 (dua) jam buffer</span> di antara dua sesi uji kendara pada
              unit fisik yang sama (Invariant TC-DRV-01).
            </p>
          </div>
        </section>

        {/* Pasal 4 */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
              4
            </span>
            Kewenangan Diskon &amp; Simulasi Pembiayaan
          </h2>
          <div className="space-y-2 text-muted-foreground text-xs sm:text-sm pl-8">
            <p>
              4.1. Staf Penjualan (Sales Consultant) berwenang memberikan diskon penawaran harga maksimal sebesar{' '}
              <span className="text-foreground font-mono font-semibold">Rp 5.000.000</span> (Invariant TC-FIN-01).
            </p>
            <p>
              4.2. Pengajuan diskon di atas batas tersebut wajib diajukan dalam status Draft dan memerlukan persetujuan
              eksplisit tertulis di dalam sistem dari <span className="text-foreground font-semibold">Sales Manager</span>{' '}
              sebelum Surat Pesanan Kendaraan (SPK) dapat diterbitkan secara sah.
            </p>
            <p>
              4.3. Simulasi angsuran kredit yang ditampilkan di portal bersifat estimasi indikatif berdasarkan suku bunga pasar
              mitra leasing perbankan resmi dan dapat disesuaikan pada saat persetujuan kredit definitif.
            </p>
          </div>
        </section>

        {/* Pasal 5 */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
              5
            </span>
            Layanan Bengkel, Suku Cadang &amp; Jaminan Kualitas
          </h2>
          <div className="space-y-2 text-muted-foreground text-xs sm:text-sm pl-8">
            <p>
              5.1. Setiap pekerjaan servis kendaraan dicatat secara transparan dalam Surat Perintah Kerja (Work Order).
            </p>
            <p>
              5.2. Penggunaan suku cadang (Spare Parts) diverifikasi secara real-time dan terpotong secara atomik dari inventaris
              bengkel. Kami menjamin keaslian 100% seluruh suku cadang resmi pabrikan (OEM).
            </p>
            <p>
              5.3. Garansi pengerjaan bengkel berlaku selama 30 hari atau 1.000 km kalender (mana yang tercapai lebih dulu)
              sejak serah terima kendaraan setelah perbaikan.
            </p>
          </div>
        </section>

        {/* Pasal 6 */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
              6
            </span>
            Hukum yang Berlaku &amp; Domisili Hukum
          </h2>
          <div className="space-y-2 text-muted-foreground text-xs sm:text-sm pl-8">
            <p>
              6.1. Syarat dan Ketentuan ini tunduk, ditafsirkan, dan diatur berdasarkan hukum dan perundang-undangan Negara
              Kesatuan Republik Indonesia.
            </p>
            <p>
              6.2. Segala perselisihan atau sengketa yang timbul akan diutamakan diselesaikan melalui musyawarah mufakat.
              Apabila kata sepakat tidak tercapai dalam waktu 30 hari kalender, para pihak sepakat memilih domisili hukum
              tetap dan tidak berubah di Kantor Kepaniteraan Pengadilan Negeri Jakarta Selatan.
            </p>
          </div>
        </section>
      </div>

      <Separator />

      {/* Footer Info Kontak Legal */}
      <div className="p-6 rounded-[20px] border border-border bg-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-foreground">Sekretariat Hukum &amp; Kepatuhan AutoMobil IMS</h4>
          <p className="text-xs text-muted-foreground">
            Gedung Showroom AutoMobil IMS, Sudirman Central Business District (SCBD) Lot 28, Jakarta Selatan 12190
          </p>
          <p className="text-xs font-mono text-muted-foreground mt-1">
            Email: <span className="text-foreground">legal@automobil.com</span> &bull; Telepon: +62 21 5150 8888
          </p>
        </div>
        <Link
          to="/privacy"
          className="text-xs font-semibold text-primary underline underline-offset-4 hover:opacity-80 shrink-0"
        >
          Lihat Kebijakan Privasi &rarr;
        </Link>
      </div>
    </div>
  );
};
