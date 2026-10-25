# SPESIFIKASI PROYEK: AUTOMOBIL
## Integrated Dealer Management System
**Dokumen Ekstraksi Proposal Proyek Perangkat Lunak**  
*Mata Kuliah: Pemrograman Web II (Semester 7)*  
*Pengembang: PT. SolusiWeb Teknologi (2026)*

---

## 1. Project Overview (Gambaran Umum Proyek)

### 1.1 Project Summary
**AutoMobil** adalah aplikasi berbasis web yang dirancang sebagai *Integrated Dealer Management System* (IDMS) untuk mendukung seluruh aktivitas operasional dealer kendaraan roda empat secara terintegrasi dalam satu platform tunggal. 

Sistem ini mencakup seluruh siklus bisnis otomotif:
* Pengelolaan inventaris kendaraan (*Vehicle & Inventory Management*).
* Manajemen relasi pelanggan (*Customer Relationship Management*).
* Operasional penjualan (*Sales Management, Quotation, Booking*).
* Pengujian kendaraan (*Test Drive Management*).
* Simulasi pembiayaan (*Financing*) dan tukar tambah (*Trade-in*).
* Pencatatan transaksi finansial (*Financial & Payment Management*).
* Layanan purna jual (*After-Sales Handover & Warranty*).
* Bengkel dan suku cadang (*Workshop & Spare Parts Management*).
* Dasbor analitik operasional dan pelaporan (*Dashboard & Operational Reporting*).
* Asisten virtual berbasis AI (*AI Vehicle Assistant*) untuk membantu penemuan kendaraan via bahasa natural.

Proyek ini diajukan oleh **PT. SolusiWeb Teknologi** sebagai vendor pengembang kepada pihak manajemen **AutoMobil** sebagai klien, dengan masa pengerjaan terencana selama **4 bulan (16 minggu)**.

### 1.2 Background (Latar Belakang)
Operasional dealer modern menghadapi tantangan integrasi data antar-divisi. Tanpa platform terpusat, operasional sering kali terfragmentasi:
* Data ketersediaan kendaraan di showroom tidak tersinkronisasi secara *real-time* dengan tim sales.
* Riwayat interaksi pelanggan (*leads/inquiries*) tercecer di berbagai media (spreadsheet/pesan singkat).
* Penjadwalan *test drive* rawan terjadi bentrok unit atau bentrok jadwal tenaga penjual.
* Informasi persetujuan diskon, pembiayaan, dan tukar tambah lambat divalidasi.
* Riwayat servis purna jual dan penggunaan stok suku cadang di bengkel tidak terhubung dengan profil kendaraan customer.
* Manajemen kesulitan mendapatkan laporan operasional holistik secara cepat dan akurat.

AutoMobil hadir untuk menyatukan seluruh proses ini dalam satu platform berbasis web dengan batasan hak akses ketat (*Role-Based Access Control*).

### 1.3 Business Problem (Masalah Bisnis)
1. **Inventory Tersebar:** Sulit memantau unit fisik, varian, alokasi status (*Available*, *Reserved*, *Sold*, *Inactive*).
2. **CRM Tidak Terstruktur:** Belum ada sistem pencatatan terpadu untuk riwayat interaksi, follow-up, dan progres konversi prospek.
3. **Inquiry, Test Drive, & Booking:** Membutuhkan alur otomatis mulai dari pengajuan pelanggan hingga penugasan sales dan pencatatan uang muka (*booking fee*).
4. **Keterhubungan Transaksi & Pembiayaan:** Kebutuhan kalkulasi dinamis harga bersih kendaraan (memperhitungkan diskon, nilai trade-in, simulasi angsuran, dan sisa tagihan).
5. **Workshop & Spare Parts Decoupled:** Belum adanya sinkronisasi otomatis antara pembuatan Surat Perintah Kerja (*Work Order*) bengkel dengan pengurangan inventaris suku cadang.
6. **Pelaporan Operasional Terlambat:** Manajemen membutuhkan metrik terpusat untuk monitoring performa penjualan, status kas transaksi, serta utilisasi bengkel.
7. **Eksplorasi Katalog Interaktif:** Pelanggan membutuhkan asisten pencarian cerdas yang memahami kebutuhan spesifik keluarga/anggaran melalui bahasa natural.

### 1.4 Project Objectives (Tujuan Proyek)
1. Menyediakan platform berbasis web komprehensif untuk mengelola operasional dealer otomotif secara terpusat.
2. Mengintegrasikan master data dan status ketersediaan inventaris kendaraan secara *real-time* dengan transaksi penjualan.
3. Menyediakan alur CRM lengkap dari tahap *lead generation*, *inquiry*, *follow-up*, hingga *sales pipeline*.
4. Mengotomatisasi alur *test drive*, reservasi booking unit, order penjualan (*sales order*), estimasi kredit, dan inspeksi tukar tambah.
5. Mencatat transaksi pembayaran, pembayaran uang muka, pelunasan bertahap, dan pengajuan *refund*.
6. Menyediakan modul purna jual (*vehicle handover*, checklist serah terima, registrasi garansi) dan operasional bengkel (*work order* mekanik terhubung stok suku cadang).
7. Menyajikan dasbor berbasis peran (*role-based dashboard*) serta 15 laporan operasional.
8. Mengintegrasikan asisten pencarian kendaraan berbasis AI (*LLM API*) yang ramah pengguna.
9. Menghasilkan aplikasi web yang stabil, tervalidasi, teruji, dan siap didemonstrasikan dalam waktu 16 minggu.

### 1.5 Target Users & Role Responsibility Matrix (Pengguna Sasaran)
Sistem AutoMobil dirancang untuk melayani **8 peran pengguna (*User Roles*)**:

| No | Peran (*Role*) | Tanggung Jawab Utama (*Core Responsibilities*) |
|:--:|:---|:---|
| 1 | **Customer** | Registrasi/login, eksplorasi katalog & detail spesifikasi, konsultasi via AI Vehicle Assistant, mengajukan *inquiry*, memesan jadwal *test drive*, melakukan reservasi unit (*booking*), memantau riwayat transaksi, servis, dan garansi. |
| 2 | **Sales** | Mengelola prospek (*leads*) & *inquiry* yang ditugaskan, mencatat aktivitas *follow-up*, mengawal proses *test drive*, membuat penawaran harga (*quotation*), memproses *booking*, dan memantau status pesanan pelanggan. |
| 3 | **Sales Manager** | Memantau seluruh *sales pipeline* tim, menugaskan prospek/sales lead, menyetujui penyesuaian diskon khusus (> Rp 5.000.000), memantau KPI performa sales, dan mengevaluasi laporan penjualan. |
| 4 | **Inventory Staff** | Mengelola master data merek (*brand*), model, varian, dan unit kendaraan fisik; memperbarui status unit (*Available, Reserved, Sold, Inactive*); alokasi unit; dan audit log riwayat mutasi kendaraan. |
| 5 | **Finance Staff** | Memverifikasi pembayaran uang tanda jadi (*booking fee*), mencatat pembayaran uang muka (*down payment*) dan pelunasan, memvalidasi data pengajuan pembiayaan (*financing*), memproses pengembalian dana (*refund*), dan menyusun ringkasan pendapatan. |
| 6 | **Workshop Staff** | Mengelola permohonan servis kendaraan, membuat dan mengelola Surat Perintah Kerja (*Work Order*), menetapkan mekanik, mencatat checklist inspeksi servis, mencatat pemakaian suku cadang, dan mengelola stok inventaris *spare parts*. |
| 7 | **Admin** | Mengelola akun pengguna (*user management*), konfigurasi peran (*role & permissions*), master data sistem, audit sistem, dan konfigurasi aplikasi secara umum. |
| 8 | **Management** | Mengakses dasbor eksekutif terpusat, memantau metrik performa bisnis, rasio konversi penjualan, ringkasan finansial, kesehatan stok kendaraan & suku cadang, serta laporan purna jual. |

### 1.6 Project Duration (Durasi Proyek)
* **Durasi Total:** 4 Bulan / 16 Minggu.
* **Metodologi:** Agile Iterative Development (analisis bertahap, perancangan, pengembangan modul berurutan berdasarkan dependensi, pengujian integrasi berkala, hingga finalisasi).

### 1.7 Project Team Structure (Struktur Tim Proyek PT. SolusiWeb Teknologi)
| No | Nama | Peran Utama | Tanggung Jawab Pendukung |
|:--:|:---|:---|:---|
| 1 | **Revaldi Winata** | **Project Manager & Backend Lead** | Analisis kebutuhan, perancangan arsitektur sistem, logika bisnis backend & database, integrasi sistem, koordinasi proyek. |
| 2 | **Faiz Rizqi Hanafi** | **Frontend Lead** | Perancangan UI/UX, implementasi antarmuka web responsif, integrasi API client-side, interaktivitas katalog & formulir. |
| 3 | **Rendy Wijaya** | **Quality Assurance & Tester** | Penyusunan skenario pengujian (*test cases*), *bug tracking*, pengujian fungsional & integrasi, validasi *acceptance criteria*, dokumentasi sistem. |

---

## 2. Product Scope (Ruang Lingkup Produk)

### 2.1 Product Description
AutoMobil adalah aplikasi web monolitik/terpadu (*single integrated web application*) yang menghubungkan seluruh siklus operasional dealer otomotif dari hulu ke hilir (pengadaan kendaraan hingga perawatan purna jual) dengan basis hak akses peran (*Role-Based Access Control* - RBAC).

### 2.2 Scope of Work (Ruang Lingkup Pekerjaan)
1. Analisis Kebutuhan Bisnis (*Requirement Analysis & Business Process Modeling*).
2. Perancangan Sistem (*System Architecture, Database Schema, API Specification*).
3. Desain Antarmuka Pengguna (*UI/UX Design & Responsive Layouts*).
4. Pengembangan Frontend (*Client-side Application*).
5. Pengembangan Backend (*Server-side API & Business Rules Engine*).
6. Implementasi Basis Data (*Relational Database & Migrations*).
7. Pengembangan 11 Modul Fungsional Utama.
8. Integrasi Antar-Modul & Integrasi Layanan Eksternal AI (*LLM API*).
9. Pengujian Sistem (*Functional Testing, Integration Testing, QA Validation*).
10. Perbaikan Bug & Penyempurnaan (*Bug Fixing & Performance Refinement*).
11. Penyusunan Dokumentasi Teknis dan Panduan Pengguna (*User Manual*).
12. Presentasi Akhir Sistem (*Final System Demonstration*).

### 2.3 In Scope (11 Modul Fungsional)
1. **Identity and Access Management (IAM):** Registrasi, Login/Logout (JWT), User Profile, Role Management (8 Roles), Password Management, Route & Resource Guard.
2. **Vehicle and Inventory Management:** Katalog kendaraan publik, manajemen brand/model/varian, detail spesifikasi teknis, galeri foto, status unit (*Available, Reserved, Sold, Inactive*), alokasi unit, pencarian & filter multi-kriteria.
3. **Customer Relationship Management (CRM):** Profil customer, registrasi data prospek, klasifikasi operasional (Hot/Warm/Cold), penugasan prospek (*lead assignment*), pencatatan *inquiry*, jadwal dan catatan *follow-up*, pelacakan tahapan *sales pipeline*.
4. **Sales Management:** Peluang penjualan (*sales opportunity*), pembuatan penawaran (*quotation*), negosiasi & penyesuaian harga, persetujuan diskon berjenjang, pemesanan unit (*booking*), penerbitan Surat Pesanan Kendaraan (*Sales Order*), pencatatan transaksi penjualan.
5. **Test Drive Management:** Pengajuan jadwal uji coba kendaraan oleh customer, konfirmasi dan penjadwalan oleh staf sales/admin, penugasan unit kendaraan dan sales pendamping, pencatatan hasil tes dan feedback pelanggan, pelacakan riwayat test drive.
6. **Financing and Trade-in:**
   * *Financing:* Permohonan kredit, pencatatan data lembaga pembiayaan/leasing partner, simulasi perhitungan angsuran (DP, suku bunga, tenor bulanan), status pengajuan.
   * *Trade-in:* Registrasi mobil lama customer, formulir inspeksi kondisi fisik/mesin/jarak tempuh (*mileage*), penaksiran harga (*appraisal result*), integrasi nilai taksiran sebagai pengurang harga transaksi kendaraan baru.
7. **Transaction and Financial Management:** Pencatatan pembayaran uang muka/angsuran/pelunasan, pilihan metode pembayaran, riwayat transaksi, perhitungan otomatis sisa tagihan (*outstanding balance*), permohonan dan pelacakan pengembalian dana (*refund*), ringkasan finansial operasional.
8. **After-Sales Management:** Penjadwalan serah terima unit (*handover*), formulir checklist serah terima, registrasi masa garansi kendaraan, pencatatan jadwal pengingat servis berkala (*service reminder*), riwayat purna jual terhubung profil kendaraan.
9. **Workshop and Spare Parts:**
   * *Workshop:* Permohonan servis, booking jadwal bengkel, alur kedatangan (*check-in*), pembuatan *Work Order* (keluhan, inspeksi, aksi servis), penugasan mekanik, checklist pengerjaan, kalkulasi biaya jasa dan suku cadang.
   * *Spare Parts:* Katalog suku cadang, klasifikasi kategori, penyesuaian kuantitas stok (*stock adjustment*), alokasi suku cadang ke *Work Order*, otomatisasi pemotongan stok fisik saat servis selesai, pemantauan batas stok minimum (*low stock alerts*).
10. **Dashboard and Reporting:** Dasbor metrik *real-time* per peran dan 15 modul pelaporan operasional (penjualan, stok inventaris, CRM leads, booking, transaksi kas, bengkel, spare parts) dengan filter rentang waktu.
11. **AI Vehicle Assistant:** Modul asisten virtual interaktif berbasis LLM API eksternal untuk melayani pencarian mobil via percakapan natural, rekomendasi tipe kendaraan sesuai preferensi/budget, penjelasan spesifikasi, dan panduan menuju booking/test drive (bersifat *read-only* pendukung konsultasi).

### 2.4 Out of Scope (Batasan yang Dikecualikan)
Berdasarkan dokumen proposal resmi (Sub-bab 2.4), fitur-fitur berikut **secara tegas berada di luar cakupan proyek**:
1. **Payroll Management:** Penggajian, kalkulasi tunjangan, potongan PPh/BPJS karyawan dealer.
2. **Full Accounting System:** Buku besar (*general ledger*), bagan akun (*chart of accounts*), pencatatan jurnal umum, neraca keuangan, rekonsiliasi bank otomatis, pelaporan pajak formal.
3. **Payment Gateway Integration:** Pemrosesan kartu kredit/debit instan via agregator pihak ketiga (transaksi dicatat secara manual/verifikasi kasir).
4. **Mobile Application:** Pembuatan aplikasi *native* Android (APK/Kotlin) atau iOS (Swift). Sistem dibangun *web-responsive*.
5. **Multi-Branch Management:** Pengelolaan multi-cabang terdistribusi atau jaringan dealer antar-kota (sistem fokus pada satu entitas operasional dealer).
6. **LLM Model Training/Fine-Tuning:** Melatih atau melatih ulang model kecerdasan buatan dari awal (*pre-training / fine-tuning*). Sistem memanfaatkan *pre-built API* siap pakai.
7. **Hardware / IoT Integration:** Integrasi langsung dengan perangkat keras dealer (mesin dyno, scanner OBD-II, barrier gate parkir showroom).
8. **Advanced AI:** *Predictive sales analytics*, *autonomous trading agents*, *computer vision* pengenal pelat nomor, asisten berbasis suara (*voice AI*).
9. **Unspecified Third-Party Integration:** Integrasi ke sistem eksternal yang tidak tertulis dalam *Scope of Work*.
10. **Enterprise System Integration:** Integrasi rumit dengan ERP eksternal (SAP, Oracle ERP, Microsoft Dynamics) atau sistem HRIS korporat.

### 2.5 Future Enhancement and Optional Integration (Rencana Pengembangan Masa Depan)
* Integrasi WhatsApp Business API untuk notifikasi otomatis *service reminder* dan *booking confirmation*.
* Integrasi *real-time* API dengan perusahaan leasing pembiayaan otomotif.
* Integrasi basis data kendaraan nasional / API samsat eksternal.
* Integrasi *Payment Gateway* (Midtrans/Xendit) untuk pembayaran instan booking fee.
* Pengembangan aplikasi *mobile* khusus pelanggan dan teknisi lapangan.
* Skalabilitas *multi-branch* (banyak cabang dealer).

### 2.6 Project Assumptions (Asumsi Proyek)
* Periode pengerjaan adalah 16 minggu kerja efektif oleh tim beranggotakan 3 orang.
* Aplikasi berjalan pada lingkungan *web application*.
* Kebutuhan database berjalan pada lingkungan pengembang lokal.
* Klien menyediakan data sampel (*mock data*) kendaraan, harga, dan suku cadang untuk pengujian.
* Konektivitas internet tersedia saat modul AI Vehicle Assistant memanggil API LLM publik.

---

## 3. Detail Modul Fungsional & Aturan Bisnis (Functional Modules & Invariants)

### 3.1 Modul 1: Identity and Access Management (IAM)
* **Entitas Pengguna:** `User`, `Role`, `Profile`.
* **Mekanisme Otentikasi:** JSON Web Token (JWT) dengan *stateless verification*, *password hashing* menggunakan algoritma kuat (bcrypt/argon2).
* **Hak Akses Berdasarkan Peran (8 Peran):**
  * `CUSTOMER`: Akses katalog, submit booking/test drive, lihat profil & transaksi pribadi.
  * `SALES`: Akses CRM leads sendiri, input quotation, booking, test drive client.
  * `SALES_MANAGER`: Akses seluruh leads sales, persetujuan diskon > Rp 5 juta, laporan sales.
  * `INVENTORY_STAFF`: Manajemen data mobil, status fisik unit, mutasi inventaris.
  * `FINANCE_STAFF`: Verifikasi bukti transfer, pencatatan uang muka, pelunasan, refund.
  * `WORKSHOP_STAFF`: Pembuatan SPK (Work Order), checklist servis, alokasi spare parts.
  * `ADMIN`: Manajemen akun, master data role, konfigurasi sistem.
  * `MANAGEMENT`: Pemantauan dasbor KPI, grafik analitik, seluruh 15 laporan.

### 3.2 Modul 2: Vehicle & Inventory Management
* **Hierarki Data:** `Brand` -> `VehicleModel` -> `VehicleVariant` -> `VehicleUnit` (identifikasi fisik nomor rangka/VIN).
* **Status Unit Kendaraan (*Vehicle Status Lifecycle*):**
  1. `AVAILABLE`: Unit berada di showroom/gudang dan siap ditawarkan.
  2. `RESERVED`: Unit telah diikat oleh pembayaran *booking fee* customer yang sah.
  3. `SOLD`: Unit telah dilunasi dan diterbitkan faktur/surat jalan.
  4. `INACTIVE`: Unit ditarik dari peredaran, rusak, atau dalam retur.
* **Aturan Bisnis (Invariants):**
  * Unit hanya dapat diajukan untuk transaksi (*quotation/booking*) jika berstatus `AVAILABLE`.
  * Unit yang berstatus `RESERVED` atau `SOLD` terkunci dari pembuatan booking baru.
  * Setiap perpindahan status unit wajib mencatat log riwayat (`VehicleStatusHistory`) mencakup waktu, pengubah, dan alasan.

### 3.3 Modul 3: Customer Relationship Management (CRM)
* **Tahapan Sales Pipeline:**
  $$\text{Lead} \longrightarrow \text{Inquiry} \longrightarrow \text{Contacted} \longrightarrow \text{Interested} \longrightarrow \text{Negotiation} \longrightarrow \text{Booking} \longrightarrow \text{Sold}$$
* **Fitur Utama:**
  * Manajemen Prospek (*Leads*): Sumber prospek (*Website, Walk-in, Referral, Event*), skor potensi (Hot, Warm, Cold).
  * Penugasan Prospek (*Lead Assignment*): Sales Manager menugaskan lead ke tenaga penjual spesifik.
  * Riwayat Interaksi (*Follow-up Log*): Mencatat tanggal, catatan pembicaraan, media kontak (Telepon, WhatsApp, Tatap Muka), dan tanggal tindak lanjut berikutnya.

### 3.4 Modul 4: Sales Management
* **Alur Penawaran & Transaksi:**
  1. Pembuatan Penawaran (*Quotation*): Memuat harga OTR kendaraan, paket aksesoris, estimasi diskon, dan nilai tukar tambah.
  2. Aturan Diskon (*Discount Approval Rule*):
     * Diskon $\le \text{Rp } 5.000.000$: Dapat disetujui langsung oleh Sales.
     * Diskon $> \text{Rp } 5.000.000$: Memerlukan persetujuan eksplisit (*Approval*) dari `SALES_MANAGER` sebelum dapat dikonversi ke *Booking*.
  3. Reservasi Pemesanan (*Booking*): Pembuatan nomor pesanan unik, batas waktu pembayaran tanda jadi, perubahan status unit menjadi `RESERVED`.
  4. Surat Pesanan Kendaraan (*Sales Order*): Penerbitan kontrak pesanan resmi setelah tanda jadi diverifikasi.

### 3.5 Modul 5: Test Drive Management
* **Alur Pengujian Kendaraan:**
  * Customer mengajukan permohonan melalui form (memilih model mobil, tanggal, dan slot jam).
  * Validasi Ketersediaan: Unit kendaraan uji harus berstatus `AVAILABLE` dan tidak memiliki jadwal bentrok (diterapkan jeda/buffer minimal 2 jam antar sesi).
  * Status Siklus Test Drive: `REQUESTED` $\rightarrow$ `CONFIRMED` $\rightarrow$ `RESCHEDULED` $\rightarrow$ `COMPLETED` / `CANCELLED`.
  * Pasca-pengujian: Sales mencatat kehadiran, evaluasi kepuasan customer, dan catatan prospek pembelian ke CRM.

### 3.6 Modul 6: Financing & Trade-in
* **Simulasi Pembiayaan (*Financing*):**
  * Perhitungan anuitas sederhana berdasarkan: Harga OTR, Uang Muka (*Down Payment* $\ge 20\%$), Tenor (12, 24, 36, 48, 60 bulan), dan Suku Bunga tahunan.
  * Menghasilkan estimasi cicilan per bulan dan total pembayaran pertama (TDP).
* **Tukar Tambah (*Trade-in*):**
  * Form inspeksi mobil bekas (Brand, Model, Tahun, Transmisi, Odometer, Kondisi Bodi, Mesin, Dokumen BPKB/STNK).
  * Penilaian taksiran nilai wajar (*Appraisal Value*) oleh staf appraisal.
  * Nilai taksiran disetujui dapat langsung dikreditkan sebagai pengurang uang muka atau pengurang harga beli mobil baru.

### 3.7 Modul 7: Transaction & Financial Management
* **Formula Perhitungan Transaksi Bersih:**
  $$\text{Total Transaksi} = (\text{Harga Unit OTR} - \text{Diskon Disetujui} - \text{Nilai Trade-in}) + \text{Biaya Tambahan}$$
  $$\text{Sisa Tagihan} = \text{Total Transaksi} - \text{Booking Fee} - \text{Down Payment} - \text{Pencairan Pembiayaan}$$
* **Pencatatan Pembayaran:**
  * Metode: Transfer Bank, Kas Showroom, Cek/Giro.
  * Status Pembayaran: `PENDING_VERIFICATION`, `PARTIAL_PAID`, `PAID_FULL`, `REFUNDED`.
  * Verifikasi dilakukan oleh `FINANCE_STAFF`.

### 3.8 Modul 8: After-Sales Management
* **Penyerahan Unit (*Vehicle Handover*):**
  * Penjadwalan tanggal serah terima fisik mobil ke pembeli.
  * Digital Handover Checklist: Pengecekan kelengkapan fisik, buku manual, kunci cadangan, toolkit, STNK/Plat sementara, dan tanda tangan bukti terima.
* **Manajemen Garansi & Pengingat Servis:**
  * Penerbitan kartu garansi digital (jangka waktu misal 3 tahun atau 100.000 KM).
  * Pembuatan otomatis jadwal pengingat servis pertama (1.000 KM / 1 bulan) dan servis berkala kelipatan 10.000 KM / 6 bulan.

### 3.9 Modul 9: Workshop & Spare Parts Management
* **Alur Perintah Kerja Bengkel (*Work Order Flow*):**
  $$\text{Service Booking / Walk-in} \longrightarrow \text{Check-in} \longrightarrow \text{Work Order Created} \longrightarrow \text{Mechanic Assigned} \longrightarrow \text{Parts Allocated} \longrightarrow \text{Work Completed} \longrightarrow \text{Invoice Paid}$$
* **Integrasi Suku Cadang (*Spare Parts Invariant*):**
  * Setiap penambahan spare part pada *Work Order* mengunci (*allocate*) jumlah stok fisik.
  * Ketika status *Work Order* berubah menjadi `COMPLETED`, sistem secara atomik memotong kuantitas stok di tabel `SparePart` dan mencatat mutasi riwayat di `SparePartUsageHistory`.
  * Peringatan stok kritis (*Low Stock Alert*) otomatis aktif jika sisa stok $\le \text{reorder level}$.

### 3.10 Modul 10: Dashboard & Operational Reporting
* **Dasbor Berbasis Peran:**
  * Ringkasan stok unit, total prospek aktif, transaksi pending verifikasi, antrean servis hari ini, dan total omzet bulan berjalan.
* **15 Laporan Operasional:**
  1. Laporan Penjualan (*Sales Report*)
  2. Laporan Performa Tenaga Penjual (*Sales Performance Report*)
  3. Laporan Jalur Prospek (*Sales Pipeline Report*)
  4. Laporan Inventaris Unit Mobil (*Vehicle Inventory Report*)
  5. Laporan Data Pelanggan (*Customer Report*)
  6. Laporan Permintaan Informasi (*Inquiry Report*)
  7. Laporan Uji Coba Kendaraan (*Test Drive Report*)
  8. Laporan Pemesanan Unit (*Booking Report*)
  9. Laporan Aplikasi Pembiayaan (*Financing Report*)
  10. Laporan Tukar Tambah (*Trade-in Report*)
  11. Laporan Arus Kas Pembayaran (*Payment Report*)
  12. Laporan Pendapatan Bersih (*Revenue Report*)
  13. Laporan Layanan Purna Jual & Garansi (*After-Sales Report*)
  14. Laporan Kinerja Bengkel (*Workshop Work Order Report*)
  15. Laporan Mutasi Stok Suku Cadang (*Spare Parts Inventory Report*)

### 3.11 Modul 11: AI Vehicle Assistant
* **Fungsi:** Asisten virtual interaktif pada antarmuka publik yang menerima *prompt* bahasa bebas dari calon pembeli (misal: *"Saya cari SUV keluarga 7-seater bensin transmisi otomatis dengan budget di bawah 400 juta"*).
* **Batasan Teknis:**
  * Memanfaatkan eksternal LLM API (Google Gemini / OpenAI).
  * Hanya memiliki hak baca (*read-only*) atas data katalog kendaraan publik.
  * Tidak diizinkan melakukan mutasi data, pembuatan booking, atau pembayaran secara otonom.

---

## 4. Prioritas Pengembangan & Kriteria Penerimaan

### 4.1 Tingkat Prioritas Fitur (*5-Tier Prioritization*)
1. **Priority 1 (Core Platform - Fondasi Utama):**
   * Modul IAM (Autentikasi, Profil, RBAC 8 Role).
   * Modul Vehicle & Inventory (Katalog, Brand, Model, Status Unit).
   * Modul CRM (Customer, Leads, Inquiries, Follow-up).
2. **Priority 2 (Sales Operations):**
   * Modul Sales (Peluang, Quotation, Booking Unit, Sales Order).
   * Modul Test Drive (Penjadwalan, Konfirmasi, Riwayat).
3. **Priority 3 (Financial & Supporting Transactions):**
   * Modul Transaksi & Pembayaran (Pencatatan kasir, verifikasi, sisa tagihan).
   * Modul Pembiayaan Kredit (Simulasi angsuran) & Tukar Tambah (Inspeksi trade-in).
4. **Priority 4 (After-Sales Operations):**
   * Modul Purna Jual (Serah terima unit, checklist, garansi).
   * Modul Workshop (Work order, penugasan mekanik, riwayat servis).
   * Modul Spare Parts (Katalog spare part, pemotongan stok otomatis).
5. **Priority 5 (Intelligence & Reporting):**
   * Dasbor Eksekutif & Dasbor Operasional Per Role.
   * 15 Laporan Operasional dengan filter data.
   * AI Vehicle Assistant (Integrasi LLM API).

### 4.2 Kriteria Penerimaan Utama (*Acceptance Criteria*)
* Aksesibilitas setiap modul dan rute terlindungi sesuai dengan matriks hak akses 8 role.
* Seluruh mutasi status kendaraan (`AVAILABLE` $\rightarrow$ `RESERVED` $\rightarrow$ `SOLD`) terisolasi dalam transaksi database atomik (*ACID transaction*).
* Pemotongan stok suku cadang tervalidasi secara akurat saat penyelesaian *Work Order*.
* Validasi formulir berjalan di sisi client dan server (*dual-layer validation*).
* Desain antarmuka responsif dan fungsional di peramban web modern (*Google Chrome, Microsoft Edge, Firefox, Safari*).

---

## 5. Rencana Proyek 16 Minggu (Project Plan & Milestones)

| Minggu | Fase Pengembangan | Fokus & Aktivitas Utama | Output / Deliverable | Penanggung Jawab |
|:---:|:---|:---|:---|:---:|
| **W1–2** | **Fase 1:** Requirement & Planning | Analisis proses bisnis, definisi fungsional, penetapan ruang lingkup, penyiapan dokumen teknis. | Requirement Specification & Project Plan | Revaldi, Rendy |
| **W3–4** | **Fase 2:** System & UI Design | Desain arsitektur sistem, skema basis data relasional, kontrak REST API, wireframe & desain UI/UX. | System Design, Database Schema, UI Prototypes | Revaldi, Faiz |
| **W5–6** | **Fase 3:** Core Platform Development | Implementasi modul IAM (JWT/RBAC), manajemen master data kendaraan & inventaris, katalog publik. | Core IAM API, Inventory Management, Public Catalog | Revaldi, Faiz |
| **W7–9** | **Fase 4:** CRM & Sales Development | Alur prospek (*leads*), pencatatan *inquiry*, jadwal *test drive*, pembuatan *quotation*, reservasi *booking*. | CRM Pipeline, Test Drive Booking, Sales Quotation | Revaldi, Faiz |
| **W10–11** | **Fase 5:** Transaction Development | Pencatatan transaksi kasir/pembayaran, verifikasi DP, simulasi kredit, penilaian mobil bekas *trade-in*. | Transaction Engine, Payment Ledger, Trade-in Module | Revaldi, Faiz |
| **W12–13** | **Fase 6:** After-Sales Development | Alur serah terima unit (*handover*), registrasi garansi, alur *Work Order* bengkel, inventaris suku cadang. | After-Sales Module, Workshop WO, Spare Parts System | Revaldi, Faiz |
| **W14** | **Fase 7:** Reporting & AI Development | Dasbor visual per peran, kompilasi 15 laporan operasional dengan filter, integrasi AI Vehicle Assistant. | Role Dashboards, 15 Operational Reports, AI Assistant | Revaldi, Faiz |
| **W15** | **Fase 8:** Integration & QA | Pengujian integrasi *end-to-end*, pengujian validasi bisnis, pengujian penetrasi keamanan dasar, perbaikan bug. | Test Execution Log, Bug Resolution, Integrated App | Rendy, Seluruh Tim |
| **W16** | **Fase 9:** Finalization & Deployment | Finalisasi lingkungan lokal, penyusunan dokumentasi teknis & panduan pengguna, gladi bersih presentasi. | Final Software Package, User Guide, Presentation Deck | Seluruh Tim |

---

## 6. Anggaran Biaya & Rencana Anggaran Biaya (RAB)

Perhitungan biaya proyek menggunakan pendekatan *Project-Based Costing* dengan rincian:

### 6.1 Biaya Pengembangan (*Development Cost*)
| No | Paket Pekerjaan (*Work Package*) | Estimasi Biaya |
|:--:|:---|:---|
| 1 | Requirement Analysis & Business Analysis | Rp 6.000.000 |
| 2 | System Design & UI/UX Design | Rp 8.000.000 |
| 3 | Frontend Development | Rp 18.000.000 |
| 4 | Backend Development & Business Logic | Rp 22.000.000 |
| 5 | Vehicle, Inventory, CRM, and Sales Module | Rp 15.000.000 |
| 6 | Test Drive, Financing, Trade-in, and Transaction Module | Rp 12.000.000 |
| 7 | After-Sales, Workshop, and Spare Parts Module | Rp 15.000.000 |
| 8 | Dashboard and Reporting | Rp 6.000.000 |
| 9 | AI Vehicle Assistant Integration | Rp 7.000.000 |
| 10 | Integration, Testing, and Quality Assurance | Rp 10.000.000 |
| 11 | Deployment and Documentation | Rp 5.000.000 |
| **Subtotal** | **Development Cost** | **Rp 124.000.000** |

### 6.2 Biaya Operasional & Cadangan (*Operational & Contingency*)
* **Biaya Operasional (Domain .com, Web Hosting 1 Tahun, SSL):** Rp 917.000
* **Biaya Cadangan Teknis (*Contingency 10%*):** Rp 12.400.000
* **Total Anggaran Pengajuan Proyek:** **Rp 137.317.000**

*(Catatan: Untuk implementasi akademik/lokal, biaya deployment hosting/domain dieliminasi, dan database diarahkan penuh ke lingkungan lokal MySQL via XAMPP).*

---

## 7. Manajemen Risiko & Tata Kelola Proyek (Project Governance)

### 7.1 Matriks Risiko dan Mitigasi
1. **Ruang Lingkup Terlalu Luas:** Mitigasi dengan menetapkan batasan *Scope of Work* yang jelas dan menerapkan *5-tier feature prioritization*.
2. **Keterlambatan Pengerjaan (*Development Delay*):** Mitigasi melalui *weekly standup review*, pemantauan progres berkala per modul, dan alokasi kerja proporsional.
3. **Ketergantungan Antar-Modul (*Module Dependency*):** Membangun modul fondasi (*IAM, Inventory, CRM*) terlebih dahulu sebelum modul turunan (*Sales, Transactions, After-Sales*).
4. **Isu Integrasi Alur Bisnis:** Melakukan *integration testing* bertahap pada setiap penambahan modul.
5. **Bug Kritis:** Memvalidasi *acceptance criteria* melalui pengujian mandiri oleh QA (Rendy) sebelum rilis mingguan.
6. **Keterbatasan Layanan AI Eksternal:** Menyediakan mekanisme *fallback* pencarian kata kunci berbasis SQL biasa apabila API LLM kehabisan kuota atau mengalami latensi tinggi.
7. **Kesiapan Demonstrasi Lokal:** Memastikan skema basis data dapat di-inisialisasi secara cepat melalui skrip *database seeding* pada MySQL XAMPP lokal.

---
*Dokumen ini merupakan ekstraksi lengkap dan acuan resmi untuk perancangan arsitektur dan pengembangan website AutoMobil.*
