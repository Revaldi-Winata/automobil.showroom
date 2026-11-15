# 🚗 AutoMobil - Enterprise Automotive Dealership & Workshop Management System

Sistem Manajemen Dealer Otomotif dan Bengkel Terpadu (*Enterprise Automotive DMS & ERP*) berbasis **Laravel 11**, **React 19 + TypeScript**, **Tailwind CSS**, dan **MySQL**. Dirancang untuk menangani seluruh siklus operasional bisnis otomotif: mulai dari *Public Digital Showroom*, *CRM & Sales Pipeline*, *Manajemen Inventaris & Inspeksi Kendaraan*, *Test Drive*, *Finance & Kasir*, *Trade-In & Konsinyasi*, hingga *Aftersales, Bengkel (Workshop), & Suku Cadang*.

---

## 🚀 Fitur Utama & Modul Sistem

### 1. 🌐 Public Digital Showroom
* **Katalog Kendaraan Interaktif**: Filter dinamis berdasarkan merek, model, transmisi, bahan bakar, dan rentang harga.
* **Detail Mobil & Galeri Foto**: Tampilan spesifikasi teknis lengkap, foto multi-sudut, dan ringkasan skor inspeksi.
* **Komparasi Mobil (*Vehicle Compare*)**: Fitur perbandingan hingga beberapa unit mobil secara berdampingan (*side-by-side spec comparison*).
* **Simulasi Kredit & Pembiayaan**: Kalkulator simulasi kredit terintegrasi dengan estimasi DP, bunga, tenor, dan rekanan leasing/fintech berizin OJK.
* **Booking & Reservasi Online**:
  * Pengajuan reservasi *Test Drive*.
  * Permohonan estimasi tukar tambah (*Trade-In Valuation*).
  * Pelacakan status pemesanan (*Order Tracking SPK*).
  * Booking servis bengkel online (*Service Reservation*).
* **AI Showroom Assistant**: Chatbot asisten pintar untuk menjawab pertanyaan pelanggan seputar unit mobil dan promo.

### 2. 👥 CRM & Sales Pipeline
* **Kanban Board Pipeline**: Visualisasi prospek (*Leads*) dari tahap *New Lead*, *Contacted*, *Test Drive*, *Quotation*, *Negotiation*, hingga *Won / Lost*.
* **Manajemen Prospek & Pelanggan**: Pencatatan data prospek lengkap dengan riwayat kontak, jadwal *follow-up*, dan estimasi nilai transaksi.
* **AI/ML Predictive Lead Scoring**: Skor probabilitas konversi otomatis untuk memprioritaskan prospek berpotensi tinggi.

### 3. 🚘 Inventaris, Pengadaan & Inspeksi Kendaraan
* **Manajemen Armada Stok**: Status unit transparan (*Available*, *Reserved*, *In Inspection*, *Sold*).
* **Multi-Channel Procurement**: Pengadaan unit via beli langsung (*Direct Inbound*), konsinyasi (*Consignment*), maupun tukar tambah (*Trade-In*).
* **Digital Inspection Checklist**: Formulir inspeksi teknis mencakup mesin, transmisi, bodi, interior, dan kelistrikan.
* **Audit & Gate Approval**: Verifikasi administratif dokumen kepemilikan (BPKB, STNK, Faktur).

### 4. 📝 Operasional Penjualan & Test Drive
* **Penerbitan Surat Penawaran (Quotation) & SPK (Surat Pemesanan Kendaraan)**: Dilengkapi format cetak resmi dan konversi angka ke terbilang otomatis.
* **Manajemen Komisi Sales**: Perhitungan komisi sales eksekutif per transaksi penjualan.
* **Test Drive Management**: Monitoring jadwal, verifikasi SIM, pencatatan rute, hingga klaim risiko atau insiden.

### 5. 💳 Keuangan, Kasir & Pembiayaan (Finance)
* **Pencatatan Pembayaran Multi-Metode**: Tunai, transfer bank, dan QRIS/Virtual Account.
* **Manajemen Leasing/Kredit**: Tracking persetujuan pembiayaan dari mitra lembaga keuangan.
* **Proses Refund & Settlement Trade-In**: Pencairan dana atau penyesuaian nilai appraisal tukar tambah ke SPK baru.
* **Laporan Arus Kas & Kasir**: Analitik transaksi dan rekapitulasi penerimaan kasir harian.

### 6. 🔧 Aftersales, Bengkel (Workshop) & Suku Cadang
* **Surat Perintah Kerja (Work Order - SPK Bengkel)**: Alur kerja servis (*Pending*, *Diagnosing*, *In Progress*, *Quality Control*, *Completed*).
* **Penugasan Mekanik & KPI**: Distribusi pekerjaan ke mekanik bersertifikasi dan tracking durasi pengerjaan.
* **Manajemen Gudang Suku Cadang (*Spare Parts*)**: Stok opname, kartu riwayat stok (*stock history*), penyesuaian stok minimum, dan penjualan langsung part kasir bengkel.
* **Pengingat Servis Berkala & Garansi**: *Automated service reminders* dan tracking garansi kendaraan.

---

## 🛠️ Tech Stack

* **Backend**: Laravel 11.x, PHP 8.3+, Laravel Sanctum (Token Auth)
* **Frontend**: React 19, TypeScript, React Router 7, TanStack Query v5, Tailwind CSS, Lucide Icons, Radix UI Primitives, Recharts
* **Build Tool**: Vite 6, Laravel Vite Plugin
* **Database**: MySQL 8.0+ / MariaDB 10.4+ (support SQLite untuk pengujian)

---

## 📦 Panduan Instalasi untuk Developer

Ikuti langkah-langkah berikut untuk menjalankan project ini di komputer lokal:

### 1. Prasyarat Sistem
* **PHP** `>= 8.2` atau `8.3` (ekstensi: `pdo_mysql`, `mbstring`, `openssl`, `curl`, `fileinfo`)
* **Composer** `>= 2.x`
* **Node.js** `>= 18.x` & **npm**
* **MySQL** / **MariaDB** (bisa menggunakan XAMPP, Laragon, Docker, atau standalone MySQL)

---

### 2. Clone Repository
```bash
git clone https://github.com/Revaldi-Winata/automobil-dealer.git
cd automobil-dealer
```

---

### 3. Install Dependensi
```bash
# Install dependensi PHP
composer install

# Install dependensi JavaScript/Frontend
npm install
```

---

### 4. Konfigurasi Environment (`.env`)
Salin file `.env.example` menjadi `.env`:
```bash
cp .env.example .env
# Atau di Windows Command Prompt / PowerShell:
copy .env.example .env
```

Buka file `.env` dan pastikan konfigurasi database sesuai dengan server MySQL lokal Anda:
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=autodealer_laravel_db
DB_USERNAME=root
DB_PASSWORD=
```

Generate application key Laravel:
```bash
php artisan key:generate
```

---

### 5. Setup Database

Developer lain dapat memilih **salah satu dari 2 opsi** berikut:

#### 👉 Opsi A: Menggunakan Laravel Migration & Seeder (Direkomendasikan)
Buat database kosong bernama `autodealer_laravel_db` di MySQL, lalu jalankan:
```bash
php artisan migrate:fresh --seed
```
*Perintah ini akan membuat seluruh tabel secara otomatis dan mengisinya dengan data master, katalog mobil demo, mekanik, suku cadang, dan akun pengguna multi-role.*

#### 👉 Opsi B: Import Langsung File SQL Dump
File dump database MySQL lengkap sudah disediakan di dalam repositori: [`database/autodealer_laravel_db.sql`](database/autodealer_laravel_db.sql).

* **Via Command Line / Terminal:**
  ```bash
  mysql -u root -p < database/autodealer_laravel_db.sql
  ```
* **Via phpMyAdmin / DBeaver / Navicat:**
  Buka phpMyAdmin, buat/pilih database `autodealer_laravel_db`, lalu pilih menu **Import** dan unggah file `database/autodealer_laravel_db.sql`.

---

### 6. Storage Symlink
Buat symlink folder storage agar aset dan foto kendaraan dapat diakses oleh browser:
```bash
php artisan storage:link
```

---

### 7. Menjalankan Aplikasi

Buka dua terminal terpisah:

**Terminal 1 (Backend Laravel API):**
```bash
php artisan serve
```
*Server API berjalan di `http://127.0.0.1:8000`.*

**Terminal 2 (Frontend React Vite):**
```bash
npm run dev
```
*Aplikasi frontend dapat diakses di `http://localhost:5173` atau sesuai port yang dimunculkan Vite.*

---

## 🔑 Akun Demo Pengguna (Default Credentials)

Semua akun demo di bawah ini menggunakan **password yang sama**:
> **Password:** `password123`

| Role | Email Login | Nama Akun | Akses Fitur Utama |
|---|---|---|---|
| **Super Administrator** | `admin@automobil.com` | System Administrator | Akses penuh seluruh sistem, manajemen pengguna, konfigurasi modul |
| **Direksi / Management** | `management@automobil.com` | Bambang Soedirgo | Dashboard analitik eksekutif, KPI performa dealer & bengkel |
| **Sales Manager** | `sales.manager@automobil.com` | Hendrawan Wijaya | Pipeline CRM, approval diskon & penawaran, penugasan prospek |
| **Sales Executive** | `sales@automobil.com` | Rian Pratama | Follow-up lead, SPK, simulasi kredit, booking test drive |
| **Inventory Officer** | `inventory@automobil.com` | Bagus Prasetyo | Manajemen stok mobil, pengadaan (procurement), inspeksi teknis |
| **Finance & Cashier** | `finance@automobil.com` | Siti Nurhaliza | Pencatatan pembayaran, verifikasi kasir, settlement leasing |
| **Service Advisor / Bengkel** | `workshop@automobil.com` | Agus Santoso | Surat Perintah Kerja (WO), reservasi servis, alokasi mekanik |
| **Gudang Suku Cadang** | `sparepart@automobil.com` | Dedi Kurniawan | Stok opname sparepart, kartu stok, penjualan part langsung |
| **Customer Demo** | `customer@automobil.com` | Ahmad Zulkarnain | Portal pelanggan, riwayat servis, wishlist & pemesanan |

> **Catatan Praktis:** Pada halaman login (`/login`), terdapat tombol **"Quick Demo Login"** untuk beralih antar role akun secara instan tanpa perlu mengetik kredensial secara manual.

---

## 📁 Struktur Direktori Penting

```plaintext
autodealer-apps/
├── app/
│   ├── Http/Controllers/Api/   # Controller endpoint REST API
│   ├── Models/                 # Eloquent Models (Vehicle, Lead, WorkOrder, dll.)
│   └── Services/               # Domain business logic & services
├── config/                     # Konfigurasi aplikasi & database
├── database/
│   ├── autodealer_laravel_db.sql # MySQL Database Dump lengkap
│   ├── migrations/             # Migration skema database Laravel
│   └── seeders/                # Seeder data master, katalog & akun demo
├── public/                     # Public web assets
├── resources/
│   ├── css/                    # Tailwind stylesheet
│   └── js/
│       ├── components/         # Komponen UI modular (CRM, Finance, Workshop, UI kit)
│       ├── context/            # React Context (Auth, Theme, Notification, Compare)
│       ├── layouts/            # Layout dashboard & public showroom
│       ├── pages/
│       │   ├── auth/           # Login & Register
│       │   ├── dashboard/      # Backoffice (CRM, Sales, Bengkel, Kasir, Inventory)
│       │   └── public/         # Digital Showroom pelanggan
│       └── App.tsx             # Root router & layout orchestration
├── routes/
│   ├── api.php                 # Rute REST API
│   └── web.php                 # Rute web fallback
└── vite.config.ts              # Konfigurasi bundling Vite
```

---

## 📄 Lisensi
Dikembangkan untuk keperluan akademik dan demonstrasi Enterprise Automotive Solution.
Hak cipta dilindungi undang-undang.
