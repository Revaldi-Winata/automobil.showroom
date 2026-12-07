<div align="center">

# 🚗 AutoMobil

**Satu platform open-source untuk menjalankan seluruh operasional dealer otomotif — dari Showroom Publik & Live Web Chat hingga Kasir, Bengkel, dan After-Sales.**

[![Tests](https://img.shields.io/badge/Tests-204%20Passed-22C55E?style=for-the-badge&logo=phpunit&logoColor=white)](#5--struktur--pengujian)
[![RBAC](https://img.shields.io/badge/RBAC-9%20Roles-0EA5E9?style=for-the-badge)](#3--cara-pakai)
[![PHP](https://img.shields.io/badge/PHP-%5E8.3-777BB4?style=for-the-badge&logo=php&logoColor=white)](https://www.php.net/)
[![Laravel](https://img.shields.io/badge/Laravel-13.x-FF2D20?style=for-the-badge&logo=laravel&logoColor=white)](https://laravel.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Status: Archived](https://img.shields.io/badge/Status-Archived-64748B?style=for-the-badge)](#6--status-arsip-keamanan--lisensi)

🌐 **Bahasa:** **Indonesia (Utama)** · [English Version](README.en.md)

[Highlights](#1--highlights) · [Overview](#2-%EF%B8%8F-overview) · [Cara Pakai](#3--cara-pakai) · [Instalasi](#4-%EF%B8%8F-instalasi) · [Struktur & Test](#5--struktur--pengujian)

</div>

---

## [1] 🌟 Highlights

- 🚘 **Satu aplikasi untuk seluruh alur dealer:** Katalog showroom publik, live web chat, CRM sales, kasir showroom & bengkel, stok spare part, hingga after-sales dalam satu codebase.
- 🔄 **Sinkronisasi stok otomatis:** Unit yang lolos *inbound procurement* dan inspeksi langsung tayang di katalog publik, terkunci saat booking/SPK, dan otomatis `SOLD` saat serah terima.
- 🔐 **9 Role RBAC siap pakai:** Setiap staf (`ADMIN`, `MANAGEMENT`, `SALES_MANAGER`, `SALES`, `INVENTORY_STAFF`, `FINANCE_STAFF`, `WORKSHOP_STAFF`, `SPARE_PART_STAFF`) dan `CUSTOMER` punya dashboard & hak akses masing-masing.
- ✅ **Teruji otomatis:** **204 automated tests** (1.598 assertions) menjaga aturan bisnis penting—seperti isolasi kasir showroom vs bengkel dan anti-double-booking—tetap konsisten.
- ⚡ **Langsung jalan dalam hitungan menit:** Clone, jalankan `php artisan migrate --seed`, lalu login dengan 9 akun demo yang sudah tersedia.

---

## [2] ℹ️ Overview

**AutoMobil** adalah platform **Dealer Management System (DMS)** dan **Portal Showroom Publik** berbasis full-stack monolith (**Laravel 13** + **React 19** + **TypeScript**). Proyek ini dibuat untuk menggantikan cara kerja dealer yang masih terpecah—stok di spreadsheet, prospek di chat pribadi, dan tagihan bengkel di aplikasi terpisah—menjadi satu sistem terpadu yang rapi dan mudah diaudit.

Di sisi luar, pengunjung bisa menjelajahi katalog mobil, membandingkan spesifikasi, menghitung simulasi kredit, mengajukan test drive/trade-in, hingga chatting langsung dengan tim dealer. Di sisi dalam, tim sales, inventory, kasir, mekanik, dan manajemen bekerja di atas data yang sama secara *real-time*.

| Aspek | AutoMobil (Monolith DMS) | Spreadsheet / Sistem Terpisah |
| :--- | :--- | :--- |
| **Sinkronisasi Stok & Harga** | Otomatis dari Procurement → Showroom → SPK | Input ulang manual antar divisi |
| **Audit Keuangan** | Terpusat dengan bukti bayar & verifikasi kasir | Tersebar di banyak file, rawan selisih |
| **Portal Pelanggan & Chat** | Langsung terhubung ke pipeline Lead CRM | Memakai aplikasi pihak ketiga terpisah |

### 🗺️ Alur Sistem

```mermaid
flowchart LR
    subgraph Client["Frontend SPA (React 19 + TypeScript + Vite)"]
        PUB["Public Showroom\n(Katalog, Simulasi, Web Chat)"]
        CUST["Customer Portal\n(Pembayaran, Test Drive, Trade-In)"]
        ADMIN["Backoffice DMS\n(8 Role Staf & Manajemen)"]
    end

    subgraph API["Backend Monolith (Laravel 13 + Sanctum)"]
        AUTH["Sanctum Auth & RBAC"]
        CTRL["REST API (/api/*)"]
        SVC["Domain Services"]
    end

    subgraph Data["Storage & Cache"]
        DB[("MySQL / MariaDB")]
        CACHE[("Cache / Session")]
    end

    PUB -->|"Axios + TanStack Query"| CTRL
    CUST -->|"Bearer Token"| AUTH
    ADMIN -->|"Bearer Token"| AUTH
    AUTH --> CTRL
    CTRL --> SVC
    SVC --> DB
    SVC --> CACHE
```

---

## [3] 🚀 Cara Pakai

Setelah server berjalan di `http://localhost:8000`, Anda bisa langsung mengakses:
- **Portal Publik:** `http://localhost:8000` (katalog mobil, simulasi kredit, test drive, web chat)
- **Login Staf & Customer:** `http://localhost:8000/login`

Contoh cepat memanggil API dari terminal:

```bash
# 1. Login untuk mendapatkan Sanctum Bearer Token
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@automobil.com","password":"password123"}'

# 2. Ambil daftar kendaraan publik
curl -X GET http://localhost:8000/api/vehicles
```

<details>
<summary><strong>🔑 Daftar 9 Akun Demo Hasil Seeder (Password: <code>password123</code>)</strong></summary>

| Role | Email | Cakupan Utama |
| :--- | :--- | :--- |
| `ADMIN` | `admin@automobil.com` | Akses penuh sistem, user management, web chat |
| `MANAGEMENT` | `management@automobil.com` | Dashboard eksekutif & laporan lintas modul |
| `SALES_MANAGER` | `sales.manager@automobil.com` | Approval pengadaan, pipeline CRM, performa sales |
| `SALES` | `sales@automobil.com` | Leads, follow-up, test drive, quotation, booking, SPK |
| `INVENTORY_STAFF` | `inventory@automobil.com` | Stok unit showroom, inbound procurement, inspeksi |
| `FINANCE_STAFF` | `finance@automobil.com` | Kasir showroom, kasir bengkel, leasing, refund, log |
| `WORKSHOP_STAFF` | `workshop@automobil.com` | Work order, reservasi servis, mekanik & KPI |
| `SPARE_PART_STAFF` | `sparepart@automobil.com` | Stok suku cadang, kategori, mutasi, penjualan OTC |
| `CUSTOMER` | `customer@automobil.com` | Customer portal (pembayaran, test drive, trade-in, chat) |

</details>

<details>
<summary><strong>📡 Ringkasan Endpoint Inti</strong></summary>

| Modul | Endpoint | Akses | Fungsi |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/login` | Publik | Login & generate Sanctum token |
| **Showroom** | `GET /api/vehicles` | Publik | Daftar unit tersedia & filter |
| **Web Chat** | `POST /api/public/web-chat/init` | Publik | Inisiasi sesi chat pengunjung |
| **Web Chat** | `GET /api/public/web-chat/messages` | Publik | Polling pesan via `sessionToken` |
| **Dashboard** | `GET /api/reports/dashboard` | Staf (RBAC) | KPI & daftar kerja sesuai role |
| **Customer** | `GET /api/customer/overview` | `CUSTOMER` | Ringkasan transaksi & jadwal |
| **Workshop** | `GET /api/workshop/analytics` | `WORKSHOP_STAFF` | Analitik work order & bengkel |

</details>

---

## [4] ⬇️ Instalasi

### Prasyarat Minimum
- **PHP >= 8.3** (ekstensi `pdo_mysql`, `mbstring`, `openssl`, `fileinfo` aktif)
- **Composer >= 2.x**
- **Node.js >= 20.x** & **npm**
- **MySQL / MariaDB** (XAMPP, Laragon, atau Docker)

### Langkah Setup

```bash
# 1. Clone repository & install dependensi
git clone https://github.com/Revaldi-Winata/automobil.showroom.git
cd automobil.showroom
composer install && npm install

# 2. Siapkan konfigurasi .env & encryption key
cp .env.example .env && php artisan key:generate
```

> [!IMPORTANT]
> Buat database kosong bernama `autodealer_laravel_db` di MySQL/phpMyAdmin terlebih dahulu sebelum menjalankan perintah migrasi.

```bash
# 3. Migrasi database & isi data demo (atau import database/autodealer_laravel_db.sql)
php artisan migrate --seed

# 4. Build asset & jalankan aplikasi
npm run build && php artisan serve
```

> [!TIP]
> Untuk pengembangan UI dengan *hot-reload*, jalankan `npm run dev` dan `php artisan serve` di dua terminal terpisah.

<details>
<summary><strong>⚙️ Referensi Parameter <code>.env</code></strong></summary>

| Variabel | Default | Wajib | Keterangan |
| :--- | :--- | :---: | :--- |
| `APP_KEY` | *(generated)* | Ya | Kunci enkripsi Laravel (`php artisan key:generate`) |
| `APP_URL` | `http://localhost:8000` | Ya | URL aplikasi lokal |
| `DB_CONNECTION` | `mysql` | Ya | Driver database (`mysql` atau `sqlite`) |
| `DB_HOST` | `127.0.0.1` | Ya | Host database |
| `DB_PORT` | `3306` | Ya | Port MySQL/MariaDB |
| `DB_DATABASE` | `autodealer_laravel_db` | Ya | Nama database target |
| `DB_USERNAME` | `root` | Ya | Username database |
| `DB_PASSWORD` | *(kosong)* | Opsional | Password database lokal |

</details>

---

## [5] 🏗️ Struktur & Pengujian

```text
├── app/
│   ├── Http/Controllers/Api/   # Controller REST API per modul
│   ├── Models/                 # Model Eloquent & relasi
│   ├── Requests/               # Validasi Form Request
│   ├── Resources/              # API JSON resources
│   └── Services/               # Business logic layer
├── database/
│   ├── migrations/             # Skema migrasi MySQL/MariaDB
│   ├── seeders/                # Seeder modular + DatabaseSeeder
│   └── autodealer_laravel_db.sql
├── resources/js/
│   ├── components/             # Komponen UI per domain
│   ├── hooks/                  # Custom React hooks
│   ├── layouts/                # Layout Public & Dashboard
│   ├── pages/                  # Halaman Public, Customer, dan Backoffice
│   └── services/api.ts         # Klien HTTP Axios terpusat
├── routes/                     # web.php & api.php
└── tests/                      # 204 PHPUnit unit & feature tests
```

Untuk menjalankan seluruh test suite:

```bash
php artisan migrate:fresh --seed
php artisan test
```

> [!NOTE]
> Jika muncul error `No query results for model [App\Models\User]` saat test, artinya tabel database masih kosong—jalankan `php artisan migrate:fresh --seed` terlebih dahulu.

---

## [6] 📄 Status Arsip, Keamanan & Lisensi

- **Status Proyek:** Repository ini berstatus **Archived** (pengembangan aktif telah selesai). Kode sumber tersedia terbuka untuk dipelajari, di-*fork*, atau dikembangkan lebih lanjut secara mandiri.
- **Catatan Keamanan:** Sebelum men-deploy *fork* dari repository ini ke lingkungan publik, pastikan untuk mengganti `APP_KEY`, mengubah seluruh kredensial akun demo hasil seeder, dan menyetel `APP_DEBUG=false`.
- **Dokumen Pendukung:** [DESIGN.md](DESIGN.md), `AUTOMOBIL - PROPOSAL.docx`, `AUTOMOBIL - PROJECT CLOSURE REPORT.docx`, dan `AUTOMOBIL - PROJECT CLOSURE PRESENTATION.pptx`.
- **Lisensi:** Dirilis di bawah lisensi terbuka [MIT License](https://opensource.org/licenses/MIT).
