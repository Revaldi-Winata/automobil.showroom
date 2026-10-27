# BUKU PANDUAN PENGGUNA RESMI (OFFICIAL USER MANUAL)
## AutoMobil – Integrated Dealer Management System (IMS)

> **Dokumen Versi:** 1.0.0 – Final Release  
> **Target Pengguna:** Seluruh 8 Peran Sistem (Publik & Staf Internal Dealer)  
> **Teknologi:** React 19, Tailwind CSS, Skymetrics Dealership OS, NestJS 11, Prisma ORM, MySQL  
> **Estetika Desain:** Luxury Monochrome (Off-white / Deep charcoal, WCAG AAA Compliance)

---

## 1. Pendahuluan & Gambaran Umum Sistem

**AutoMobil IMS** adalah platform manajemen dealer otomotif terpadu (*Integrated Dealer Management System*) yang mengintegrasikan seluruh siklus hidup komersial dan operasional showroom mobil modern:
1. **Portal Publik Pelanggan (*Customer-Facing Portal*):** Menjelajah katalog mobil, simulasi pembiayaan kredit, pemesanan sesi uji jalan (*Test Drive*), pengajuan tukar tambah (*Trade-In*), dan konsultasi cerdas via AI Vehicle Assistant Google Gemini Flash.
2. **Dasbor Backoffice ERP (*Dealer Operating System*):** Ruang kerja terpadu untuk 7 peran staf internal yang mencakup CRM sales pipeline, manajemen unit showroom, verifikasi transaksi kasir, serah terima BASTK 10-titik, bengkel & suku cadang, hingga analitik eksekutif 15 laporan.

---

## 2. Kredensial Akun Pengujian (Demo Accounts - 8 Peran)

Sistem menyediakan fitur **Quick 8-Role Switcher** pada halaman login (`/login`) untuk memudahkan perpindahan peran dalam satu klik, atau menggunakan kredensial berikut:

| Peran Sistem | Alamat Email | Kata Sandi Bawaan | Wewenang & Tanggung Jawab Utama |
| :--- | :--- | :--- | :--- |
| **CUSTOMER** | `customer@automobil.com` | `Password123!` | Calon pembeli / pemilik mobil: eksplorasi unit, simulasi kredit, booking test drive, chat AI. |
| **SALES** | `sales@automobil.com` | `Password123!` | Tenaga penjual: mengelola leads CRM, jadwal test drive, penawaran harga (diskon $\le$ Rp 5 jt), booking unit. |
| **SALES_MANAGER**| `salesmanager@automobil.com` | `Password123!` | Manajer penjualan: persetujuan diskon besar ($>$ Rp 5 jt), approval taksiran trade-in, monitoring tim sales. |
| **INVENTORY_STAFF**| `inventory@automobil.com` | `Password123!` | Staf gudang/showroom: pendaftaran unit baru, mutasi status fisik mobil, upload foto, jadwal BASTK. |
| **FINANCE_STAFF**| `finance@automobil.com` | `Password123!` | Kasir & keuangan: verifikasi slip transfer bank, pencatatan kas masuk, rekonsiliasi SO lunas, refund. |
| **WORKSHOP_STAFF**| `workshop@automobil.com` | `Password123!` | Staf bengkel: SPK servis (*Work Order*), penugasan mekanik, alokasi spare parts, monitor stok kritis. |
| **ADMIN** | `admin@automobil.com` | `Password123!` | Administrator sistem: manajemen akun staf/karyawan, hak akses RBAC, konfigurasi master data. |
| **MANAGEMENT** | `management@automobil.com` | `Password123!` | Direksi & eksekutif: telemetri KPI dealer, visualisasi tren omset, akses 15 pusat laporan, ekspor CSV. |

---

## 3. Panduan Portal Publik Pelanggan (Customer-Facing Portal)

### 3.1 Beranda & Katalog Kendaraan (`/` & `/vehicles`)
1. **Navigasi Showroom:** Akses menu navigasi atas untuk menjelajah unit mobil unggulan (*Featured Vehicles*).
2. **Filter Multi-Kriteria:** Gunakan bilah filter di halaman katalog:
   - Pilih Merek (*Brand*): Toyota, Honda, Hyundai, BMW, Mercedes-Benz.
   - Pilih Transmisi: Otomatis (AT/CVT) atau Manual (MT).
   - Filter Tipe Bahan Bakar: Bensin, Hybrid, atau Listrik (EV).
   - Slider Rentang Harga: Menyesuaikan batas anggaran OTR.
3. **Pencarian Cepat:** Masukkan kata kunci nama model atau varian pada kotak pencarian reaktif.

### 3.2 Halaman Detail Kendaraan (`/vehicles/:id`)
- **Lembar Spesifikasi Teknis:** Melihat detail mesin, kapasitas silinder, tenaga kuda (HP), torsi, dimensi, dan fitur keselamatan.
- **Galeri Foto:** Melihat visual mobil resolusi tinggi dari berbagai sudut interior dan eksterior.
- **Kalkulator Simulasi Kredit Interaktif:**
  1. Geser persentase Uang Muka (DP 20% s/d 80%).
  2. Pilih tenor pembiayaan (12, 24, 36, 48, atau 60 bulan).
  3. Sistem otomatis menghitung estimasi angsuran per bulan secara presisi.
- **Formulir Pengajuan Trade-In (Tukar Tambah):** Masukkan data mobil lama (merek, model, tahun, kilometer, plat nomor) untuk mendapatkan estimasi nilai taksiran.
- **Pemesanan Jadwal Test Drive:**
  1. Klik tombol **\"Jadwalkan Test Drive\"**.
  2. Pilih tanggal dan jam sesi pengujian kendara.
  3. Masukkan nomor Surat Izin Mengemudi (SIM A) yang masih berlaku (wajib).
  4. Klik simpan untuk mengirim permohonan ke tim sales dealer.

### 3.3 Konsultasi AI Vehicle Assistant (Google Gemini Flash)
- Klik tombol mengambang (*floating button*) **\"Tanya AI Konsultan Mobil\"** di pojok kanan bawah layar.
- Ajukan pertanyaan menggunakan bahasa percakapan natural (contoh: *\"Rekomendasikan mobil keluarga budget 500 juta yang irit bensin\"* atau *\"Bandingkan Toyota Zenix Hybrid dengan Honda CR-V RS\"*).
- AI akan menyajikan ringkasan spesifikasi, komparasi fitur, dan menyertakan tombol aksi cepat untuk booking test drive.

---

## 4. Panduan Ruang Kerja Backoffice Staf Dealer (`/dashboard/*`)

### 4.1 Peran SALES (Tenaga Penjual)
- **CRM Kanban Pipeline (`/dashboard/crm`):**
  - Memantau prospek dalam 8 tahapan siklus hidup: `LEAD` $\rightarrow$ `INQUIRY` $\rightarrow$ `CONTACTED` $\rightarrow$ `INTERESTED` $\rightarrow$ `NEGOTIATION` $\rightarrow$ `BOOKING` $\rightarrow$ `SOLD`.
  - Buka drawer aktivitas untuk menambahkan catatan interaksi (*Follow-Up Notes*).
  - Tambah prospek walk-in langsung menggunakan tombol **\"Tambah Prospek Baru\"**.
- **Jadwal Test Drive (`/dashboard/test-drives`):**
  - Melihat antrian sesi uji coba unit pelanggan.
  - Selesaikan sesi dengan mengisi skor kepuasan pelanggan dan catatan kelanjutan penawaran.
- **Penawaran Harga & Pemesanan Unit (`/dashboard/sales`):**
  - **Buat Quotation:** Pilih unit kendaraan dan input nominal diskon. Jika diskon $\le$ Rp 5.000.000, penawaran langsung terbit (`ISSUED`). Jika $>$ Rp 5.000.000, penawaran otomatis berstatus `DRAFT` menunggu persetujuan manajer.
  - **Booking Unit:** Kunci status mobil secara atomik menjadi `RESERVED` dengan memasukkan nominal booking fee (Rp 5.000.000).
  - **Penerbitan Sales Order:** Terbitkan dokumen pesanan resmi setelah kesepakatan final dicapai.

### 4.2 Peran SALES_MANAGER (Manajer Penjualan)
- **Otorisasi Diskon Penawaran:** Buka tab Quotations di `/dashboard/sales` untuk meninjau penawaran berstatus `DRAFT`, periksa justifikasi sales, dan klik **\"Setujui Penawaran\"**.
- **Persetujuan Appraisal Trade-In:** Buka tab Trade-In di `/dashboard/finance` untuk menyetujui nilai taksiran inspeksi mobil bekas dan secara atomik mengkreditkan `tradeInAllowance` pada Sales Order pelanggan.

### 4.3 Peran INVENTORY_STAFF (Staf Inventaris & Showroom)
- **Manajemen Armada Showroom (`/dashboard/vehicles`):**
  - Tambah unit fisik baru dengan menginput nomor rangka (VIN), nomor mesin, warna, tahun perakitan, dan jarak tempuh.
  - Mutasikan status kendaraan (`AVAILABLE`, `MAINTENANCE`, `INACTIVE`).
  - Unggah foto unit fisik showroom.
- **Serah Terima Kendaraan BASTK (`/dashboard/after-sales`):**
  - Jadwalkan serah terima untuk Sales Order yang telah berstatus `PAID` lunas.
  - Buka modal **\"Checklist Digital BASTK 10-Titik\"** saat penyerahan unit fisik ke tangan konsumen:
    1. Kebersihan Interior & Eksterior
    2. Kelengkapan Tool Kit & Dongkrak
    3. STNK Asli & Dokumen BASTK
    4. Kunci Kontak Utama & Serep
    5. Buku Manual Servis
    6. Kotak P3K & Segitiga Pengaman
    7. Bahan Bakar Minimum 1/4 Tangki
    8. Edukasi Fitur Kendaraan
    9. Pemeriksaan Fisik Bebas Cacat
    10. Tanda Tangan Serah Terima
  - Menyelesaikan checklist secara otomatis menerbitkan **Sertifikat Garansi Resmi 3 Tahun / 100.000 KM** dan menjadwalkan **Pengingat Servis Berkala Pertama (1.000 KM)**.

### 4.4 Peran FINANCE_STAFF (Kasir & Finansial)
- **Verifikasi Slip Pembayaran (`/dashboard/finance`):**
  - Tinjau bukti transfer bank pelanggan (`referenceProof`).
  - Klik **\"Verifikasi Pembayaran\"** untuk memotong sisa piutang (`outstandingBalance`) secara atomik. Jika saldo mencapai Rp 0, Sales Order otomatis berganti status menjadi `PAID`.
  - **Pencatatan Refund:** Jika pelanggan membatalkan booking fee, proses refund di modal pencatatan untuk membebaskan kembali unit fisik mobil ke status `AVAILABLE`.
- **Pembiayaan Kredit Leasing:** Pantau dan perbarui status aplikasi leasing perbankan mitra (BCA Finance, Mandiri Tunas Finance, dll.).

### 4.5 Peran WORKSHOP_STAFF (Bengkel & Suku Cadang)
- **Surat Perintah Kerja (SPK Servis) di `/dashboard/workshop`:**
  - Buat Work Order baru dengan mencatat keluhan pelanggan, jarak tempuh saat ini, dan teknisi/mekanik yang ditugaskan.
  - Alokasikan suku cadang yang dibutuhkan dari katalog bengkel.
  - Klik **\"Mulai Pengerjaan Servis\"** (`IN_PROGRESS`): Sistem secara atomik memotong kuantitas stok suku cadang dari gudang. Jika stok tidak cukup, sistem otomatis menolak transisi.
  - Klik **\"Selesaikan Servis\"** (`COMPLETED`): Masukkan biaya jasa kerja mekanik (*labor cost*), sistem menghitung total tagihan servis.
  - Jika servis dibatalkan (`CANCELLED`), seluruh kuantitas suku cadang otomatis dipulihkan (*restock reversal*).
- **Inventaris Suku Cadang & Peringatan Stok Kritis:**
  - Pantau banner **Safety Stock Alert** jika terdapat suku cadang dengan stok $\le$ ambang batas minimum.
  - Lakukan restock cepat melalui modal **\"Penyesuaian Stok\"**.

### 4.6 Peran ADMIN (Administrator Sistem)
- **Manajemen Staf Internal (`/dashboard/users`):**
  - Mendaftarkan akun karyawan baru dan menetapkan salah satu dari 7 peran internal.
  - Melakukan penonaktifan (*soft-deactivation*) akun staf yang dimutasi.
  - Sistem memiliki proteksi *self-deactivation lockout* yang melarang admin menonaktifkan akunnya sendiri.

### 4.7 Peran MANAGEMENT (Direksi & Eksekutif)
- **Cockpit Telemetri Eksekutif (`/dashboard/overview`):**
  - Memantau metrik performa utama (*KPIs*): Total Omset Penjualan, Margin Laba Kotor, Unit Showroom Siap Jual, Rasio Konversi Prospek, dan Utilisasi Teknisi Bengkel.
  - Grafik tren pendapatan bulanan dan distribusi nilai inventaris berbasis Recharts monokrom.
- **Pusat 15 Laporan Operasional (`/dashboard/reports`):**
  - Mengakses 15 kategori laporan terpadu: Penjualan, Kinerja Sales, Pipeline Funnel, Stok Inventaris, Data Pelanggan, Inquiries, Test Drive, Booking Fee, Leasing, Tukar Tambah, Mutasi Kas, Konsolidasi Pendapatan, Serah Terima BASTK, Produktivitas Bengkel, dan Pemakaian Suku Cadang.
  - Menerapkan filter rentang tanggal dinamis (`startDate` & `endDate`).
  - Ekspor data tabel laporan ke berkas **CSV terstruktur** atau JSON hanya dalam satu klik.

---

## 5. Prosedur Pemecahan Masalah (Troubleshooting)

1. **Gagal Login / Token Kedaluwarsa:**  
   Jika sesi berakhir, sistem secara otomatis mengarahkan pengguna kembali ke halaman `/login`. Gunakan fitur quick switcher untuk masuk kembali.
2. **Penolakan Booking Ganda (HTTP 409 Conflict):**  
   Jika unit telah dipesan oleh sales lain sepersekian detik sebelumnya, status unit telah beralih ke `RESERVED`. Pilih unit kendaraan alternatif pada katalog.
3. **Peringatan Benturan Jadwal Test Drive:**  
   Sistem mewajibkan jeda buffer minimal 2 jam antar-sesi pada armada yang sama. Geser jam sesi uji kendara minimal 2 jam dari jadwal terdekat.
4. **Peringatan Stok Suku Cadang Habis:**  
   Work order tidak dapat dimulai jika kuantitas part tidak mencukupi di gudang bengkel. Lakukan penerimaan barang restock terlebih dahulu di menu Spare Parts.

---

*Buku Panduan Pengguna ini disahkan oleh Tim Pengembang AutoMobil IMS untuk operasional dealer dan presentasi sidang akademik.*
