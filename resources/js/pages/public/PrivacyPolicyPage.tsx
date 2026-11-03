import React from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Separator } from '../../components/ui/separator';
import {
  ShieldCheck,
  Lock,
  Eye,
  Database,
  UserCheck,
  FileCheck,
  ArrowLeft,
  Calendar,
} from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => {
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
              <Lock className="h-3.5 w-3.5 mr-1.5 text-emerald-600 inline" />
              KEPATUHAN UU PDP NO. 27 TAHUN 2022
            </Badge>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Kebijakan Privasi &amp; Perlindungan Data Pribadi
          </h1>
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
            <Calendar className="h-3.5 w-3.5" />
            <span>Terakhir diperbarui: Oktober 2026 &bull; Standar Enkripsi AES-256 / TLS 1.3</span>
          </div>
        </div>
      </div>

      <Separator />

      {/* Komitmen Perlindungan Privasi UU PDP */}
      <Card className="rounded-[20px] border-border/80 bg-muted/30">
        <CardContent className="p-5 sm:p-6 flex items-start gap-3.5">
          <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-muted-foreground leading-relaxed">
            <strong className="text-foreground font-semibold">Komitmen Privasi AutoMobil IMS:</strong> Kami menghormati
            dan berkomitmen melindungi keamanan data pribadi setiap calon pembeli, pelanggan showroom, dan mitra dealer
            sesuai mandat <span className="font-semibold text-foreground">Undang-Undang Nomor 27 Tahun 2022 tentang Perlindungan Data Pribadi (UU PDP)</span>.
            Kebijakan ini menguraikan bagaimana data Anda dikumpulkan, disimpan, diproses, dan diamankan secara ketat.
          </div>
        </CardContent>
      </Card>

      {/* Konten Pasal Privasi */}
      <div className="space-y-8 text-sm leading-relaxed text-foreground/90">
        {/* Bagian 1 */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
              1
            </span>
            Kategori Data Pribadi yang Kami Kumpulkan
          </h2>
          <div className="space-y-3 text-muted-foreground text-xs sm:text-sm pl-8">
            <p>
              Kami hanya mengumpulkan data pribadi yang relevan, proporsional, dan diperlukan untuk menyediakan layanan dealer:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-[14px] border border-border/70 bg-card">
                <p className="font-bold text-foreground text-xs mb-1 flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-primary" /> Data Identitas Resmi
                </p>
                <p className="text-xs text-muted-foreground">
                  Nama lengkap sesuai KTP, Nomor Induk Kependudukan (NIK), foto/nomor Surat Izin Mengemudi (SIM A) untuk verifikasi uji kendara.
                </p>
              </div>

              <div className="p-3.5 rounded-[14px] border border-border/70 bg-card">
                <p className="font-bold text-foreground text-xs mb-1 flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5 text-primary" /> Data Kontak &amp; Domisili
                </p>
                <p className="text-xs text-muted-foreground">
                  Alamat surat elektronik (email), nomor telepon / WhatsApp aktif, kota domisili, dan alamat pengiriman unit kendaraan.
                </p>
              </div>

              <div className="p-3.5 rounded-[14px] border border-border/70 bg-card">
                <p className="font-bold text-foreground text-xs mb-1 flex items-center gap-1.5">
                  <FileCheck className="h-3.5 w-3.5 text-primary" /> Data Finansial &amp; Transaksi
                </p>
                <p className="text-xs text-muted-foreground">
                  Bukti transfer booking fee, rincian pembayaran bertahap, data pembiayaan kredit leasing, dan histori faktur SPK.
                </p>
              </div>

              <div className="p-3.5 rounded-[14px] border border-border/70 bg-card">
                <p className="font-bold text-foreground text-xs mb-1 flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 text-primary" /> Data Log &amp; Telemetri Sistem
                </p>
                <p className="text-xs text-muted-foreground">
                  Waktu login, alamat IP, preferensi bahasa (ID/EN), riwayat peninjauan katalog, dan catatan interaksi dengan AI Assistant.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Bagian 2 */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
              2
            </span>
            Tujuan Pemrosesan Data Pribadi
          </h2>
          <div className="space-y-2 text-muted-foreground text-xs sm:text-sm pl-8">
            <p>2.1. Memproses verifikasi akun pelanggan dan otentikasi login berbasis token JWT aman.</p>
            <p>
              2.2. Menjalankan kontrak pemesanan unit mobil (Booking Fee), penerbitan Surat Pesanan Kendaraan (SPK), dan faktur STNK/BPKB resmi Samsat Polda Metro Jaya.
            </p>
            <p>2.3. Memvalidasi kelaikan pengemudi dan menjadwalkan sesi uji kendara (Test Drive) di armada showroom SCBD.</p>
            <p>2.4. Menyediakan riwayat servis berkala, estimasi suku cadang, dan garansi resmi purna jual di bengkel.</p>
            <p>
              2.5. <strong className="text-foreground">Tanpa Spam &amp; Tanpa Penjualan Data:</strong> AutoMobil IMS tidak pernah menjual, menyewakan, atau memperdagangkan data pribadi Anda kepada pihak ketiga manapun untuk tujuan periklanan tanpa izin tertulis eksplisit.
            </p>
          </div>
        </section>

        {/* Bagian 3 */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
              3
            </span>
            Keamanan Data &amp; Pengendalian Akses Peran (RBAC)
          </h2>
          <div className="space-y-2 text-muted-foreground text-xs sm:text-sm pl-8">
            <p>
              3.1. Seluruh lalu lintas transmisi data dilindungi protokol enkripsi modern Transport Layer Security (TLS 1.3)
              dan kata sandi di-hash menggunakan algoritma komputasi kuat Salted Hash (bcrypt).
            </p>
            <p>
              3.2. Akses internal terhadap data pelanggan dibatasi secara ketat berdasarkan prinsip hak akses terkecil
              (Principle of Least Privilege) melalui sistem Role-Based Access Control (RBAC) dengan 8 peran sistem tersertifikasi.
            </p>
            <p>
              3.3. Asisten Cerdas AI (Google Gemini Flash) bekerja dalam mode pembacaan terbatas (Read-Only) dan dilarang
              mengakses atau mengungkap data pribadi pelanggan lain maupun margin harga rahasia dealer (Invariant TC-AI-01).
            </p>
          </div>
        </section>

        {/* Bagian 4 */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
              4
            </span>
            Hak-Hak Subjek Data Pribadi (UU PDP Pasal 5 - 13)
          </h2>
          <div className="space-y-2 text-muted-foreground text-xs sm:text-sm pl-8">
            <p>Sesuai dengan ketentuan UU PDP Republik Indonesia, Anda sebagai pemilik data pribadi berhak untuk:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Mendapatkan kejelasan identitas dan akuntabilitas pihak yang meminta data pribadi Anda.</li>
              <li>Mengakses dan memperoleh salinan data pribadi yang tersimpan dalam sistem kami.</li>
              <li>Memperbarui atau memperbaiki ketidakakuratan data pribadi profil Anda.</li>
              <li>Menarik kembali persetujuan pemrosesan data pribadi (Consent Revocation).</li>
              <li>
                Mengajukan permohonan penghapusan atau pemusnahan data pribadi Anda setelah kewajiban hukum perpajakan dan arsip STNK/BPKB terpenuhi.
              </li>
            </ul>
          </div>
        </section>

        {/* Bagian 5 */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
              5
            </span>
            Masa Retensi &amp; Penyimpanan Data
          </h2>
          <div className="space-y-2 text-muted-foreground text-xs sm:text-sm pl-8">
            <p>
              Data transaksi finansial, faktur SPK, dan nomor rangka kendaraan disimpan selama minimal 10 (sepuluh) tahun sesuai
              ketentuan Undang-Undang Dokumen Perusahaan dan regulasi perpajakan yang berlaku di Indonesia.
            </p>
            <p>
              Data rekaman uji kendara dan dokumen identitas SIM disimpan selama durasi garansi kendaraan berjalan dan dapat
              dimusnahkan secara aman setelah masa berlaku berakhir atas permintaan tertulis pemilik data.
            </p>
          </div>
        </section>
      </div>

      <Separator />

      {/* Kontak DPO */}
      <div className="p-6 rounded-[20px] border border-border bg-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-foreground">Petugas Perlindungan Data Pribadi (Data Protection Officer)</h4>
          <p className="text-xs text-muted-foreground">
            Biro Tata Kelola Privasi AutoMobil IMS, Sudirman Central Business District (SCBD) Lot 28, Jakarta Selatan 12190
          </p>
          <p className="text-xs font-mono text-muted-foreground mt-1">
            Email DPO: <span className="text-foreground">dpo@automobil.com</span> &bull; Pengaduan: +62 21 5150 8899
          </p>
        </div>
        <Link
          to="/terms"
          className="text-xs font-semibold text-primary underline underline-offset-4 hover:opacity-80 shrink-0"
        >
          Lihat Syarat &amp; Ketentuan &rarr;
        </Link>
      </div>
    </div>
  );
};
