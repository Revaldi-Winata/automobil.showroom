# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 04: TRANSAKSI PENJUALAN, SURAT PESANAN KENDARAAN (SPK) & BOOKING MANAGEMENT
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/04_SALES_ORDER_SPK_AND_BOOKING.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Revisi Terakhir:** November 2026 – Versi 3.1 (Fullstack Laravel 11/12 Monolith Migration, Eloquent Schema, Invariants TC-INV-01/02 Pessimistic Locking & TC-FIN-01 Discount Governance)  
> **Target Environment:** Localhost Windows Development (MySQL `autodealer_laravel_db`, Laravel 11/12, PHP 8.5, Vite + React 19, Tailwind CSS, shadcn UI)  
> **Cakupan Bisnis:** Penerbitan Surat Penawaran Harga (Quotation), Penguncian Stok Unit Atomik dengan Setoran Tanda Jadi (Booking Fee), Penerbitan Surat Pesanan Kendaraan (SPK / Sales Order), Rekonsiliasi Uang Muka, Potongan Tukar Tambah, dan Kredit Leasing.  
> **Aktor & Peran Terlibat:** Sales Executive Showroom (`SALES`), Supervisor Penjualan (`SALES_SUPERVISOR`), Manajer Penjualan (`SALES_MANAGER`), Kasir & Keuangan (`FINANCE`), Administrator Sistem (`ADMIN`), dan Pembeli Kendaraan (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Dari Minat Konsumen Menjadi Dokumen Legal Transaksi](#1-filosofi-bisnis-dari-minat-konsumen-menjadi-dokumen-legal-transaksi)
2. [Hierarki Struktur Menu & Antarmuka Dashboard Penjualan (Laravel Monolith Architecture)](#2-hierarki-struktur-menu--antarmuka-dashboard-penjualan-laravel-monolith-architecture)
3. [Siklus Hidup 6 Tahapan Transaksi Penjualan (SPK State Machine)](#3-siklus-hidup-6-tahapan-transaksi-penjualan-spk-state-machine)
4. [Mekanisme Atomik Penguncian Stok Mobil (Invariants TC-INV-01 & TC-INV-02)](#4-mekanisme-atomik-penguncian-stok-mobil-invariants-tc-inv-01--tc-inv-02)
5. [Skema Pembayaran Komprehensif: Tunai Keras, Bertahap, & Kredit Leasing](#5-skema-pembayaran-komprehensif-tunai-keras-bertahap--kredit-leasing)
6. [Tata Kelola Ambang Batas Diskon & Approval Manajer (Invariant TC-FIN-01)](#6-tata-kelola-ambang-batas-diskon--approval-manajer-invariant-tc-fin-01)
7. [Skema Basis Data Relasional Transaksi SPK (3 Tabel MySQL & Arsitektur Eloquent)](#7-skema-basis-data-relasional-transaksi-spk-3-tabel-mysql--arsitektur-eloquent)
8. [Implementasi Service Domain (VehicleBookingService & FinancingAndDiscountService)](#8-implementasi-service-domain-vehiclebookingservice--financinganddiscountservice)
9. [Katalog Lengkap Endpoint REST API Backend Modul Penjualan (Laravel Routes)](#9-katalog-lengkap-endpoint-rest-api-backend-modul-penjualan-laravel-routes)
10. [Spesifikasi Tampilan Antarmuka Pengguna (React 19, Tabs & Modal Wizards)](#10-spesifikasi-tampilan-antarmuka-pengguna-react-19-tabs--modal-wizards)
11. [Matriks Pemisahan Wewenang (Segregation of Duties: Sales vs Kasir vs Manajer)](#11-matriks-pemisahan-wewenang-segregation-of-duties-sales-vs-kasir-vs-manajer)
12. [Keterhubungan Lintas Modul (Cross-Module Linkage to 01, 02, 03, 05, & 06)](#12-keterhubungan-lintas-modul-cross-module-linkage-to-01-02-03-05--06)
13. [Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)](#13-audit-keselarasan-terhadap-dokumen-acuan-proposal-akademik-vs-implementasi-nyata)

---

## 1. Filosofi Bisnis: Dari Minat Konsumen Menjadi Dokumen Legal Transaksi

Di **Modul 01 (Inventaris)**, dealer memiliki armada fisik mobil berstatus `AVAILABLE`, dan di **Modul 02 (CRM)** serta **Modul 03 (Test Drive)**, calon konsumen telah menyatakan minat kuat pada mobil tertentu.

Namun, dalam industri otomotif, **kesepakatan lisan bukanlah sebuah penjualan**. Penjualan mobil adalah perikatan perdata resmi bernilai ratusan juta rupiah yang mengikat perpajakan, kepolisian, dan pihak ketiga (lembaga pembiayaan leasing / bank).

Modul **Transaksi Penjualan, SPK & Booking Management** bertindak sebagai benteng legalitas dan finansial:
1. **Kepastian Hak Unit (*Atomic Inventory Locking*):** Tidak boleh ada dua konsumen berbeda yang membayar tanda jadi untuk unit fisik yang sama (*double-booking prevention*). Penguncian unit wajib dilindungi oleh transaksi database dengan Pessimistic Locking `lockForUpdate()`.
2. **Kepatuhan Margin Dealer (*Discount Governance*):** Potongan harga tidak boleh diobral sepihak oleh tenaga penjual tanpa persetujuan manajerial berjenjang.
3. **Keteraturan Arus Kas (*Cashflow Certainty*):** Unit mobil dilarang diserahterimakan sebelum dana pelunasan tunai terverifikasi masuk rekening dealer atau *Purchase Order (PO)* pencairan dari pihak leasing telah terbit resmi.

---

## 2. Hierarki Struktur Menu & Antarmuka Dashboard Penjualan (Laravel Monolith Architecture)

Navigasi modul penjualan diintegrasikan pada satu halaman sentral multifungsi `/dashboard/sales` dengan navigasi tab terstruktur:

```
[📂 PENJUALAN & SPK] (Menu Sidebar Utama - DashboardLayout.tsx)
 │
 └── 📑 Manajemen Penjualan & SPK (/dashboard/sales)
           ↳ Controller : SalesController@getQuotations, createQuotation, approveQuotation,
                          getBookings, createBooking, getSalesOrders, createSalesOrder
           ↳ Komponen UI: resources/js/pages/dashboard/SalesManagementPage.tsx
           │
           ├── 📑 Tab 1: Surat Penawaran  (?tab=quotations)
           │         ↳ Mengelola draf penawaran harga (Quotation), simulasi kredit,
           │           dan persetujuan diskon berjenjang > Rp 5.000.000 (TC-FIN-01).
           │
           ├── 🔒 Tab 2: Booking Fee      (?tab=bookings)
           │         ↳ Mengelola setoran tanda jadi, countdown masa berlaku booking (7 hari),
           │           dan penguncian atomik unit inventaris menjadi RESERVED (TC-INV-01/02).
           │
           └── 📝 Tab 3: Berkas SPK       (?tab=orders)
                     ↳ Meja kerja penerbitan Surat Pesanan Kendaraan (Sales Order),
                       perhitungan harga OTR bersih setelah subsidi trade-in, uang muka,
                       dan pemantauan status pelunasan (DRAFT, CONFIRMED, PAID, DELIVERED).
```

---

## 3. Siklus Hidup 6 Tahapan Transaksi Penjualan (SPK State Machine)

Setiap pesanan kendaraan bermotor dikelola melalui mesin status terpadu:

```mermaid
stateDiagram-v2
    [*] --> DRAFT_QUOTATION : Sales Terbitkan Estimasi Penawaran OTR
    
    DRAFT_QUOTATION --> BOOKED : Konsumen Bayar Booking Fee (Kunci Unit Jadi RESERVED)
    
    BOOKED --> FINANCING_SURVEY : Pilih Jalur Pembayaran (Tunai / Kredit Leasing)
    
    state FINANCING_SURVEY {
        [*] --> SURVEY_APPRAISAL : Lembaga Pembiayaan Analisis Kredit
        SURVEY_APPRAISAL --> PO_ISSUED : Leasing Terbitkan PO / SPK Disetujui
        SURVEY_APPRAISAL --> REJECTED : Analisis Kredit Ditolak
    }
    
    FINANCING_SURVEY --> FULLY_PAID : Pelunasan Tunai / PO Leasing Diverifikasi Kasir (Status: PAID)
    
    FULLY_PAID --> READY_FOR_DELIVERY : PDI Lapangan & Salon Poles Selesai
    
    READY_FOR_DELIVERY --> COMPLETED : Serah Terima Mobil & Tanda Tangan BASTK (Status: SOLD)
    
    BOOKED --> CANCELLED : Konsumen Mundur / Masa Booking Kadaluwarsa
    REJECTED --> CANCELLED : Kredit Ditolak & Pembelian Dibatalkan
    
    CANCELLED --> [*] : Unit Mobil Kembali ke Status AVAILABLE
    COMPLETED --> [*]
```

---

## 4. Mekanisme Atomik Penguncian Stok Mobil (Invariants TC-INV-01 & TC-INV-02)

Mekanisme ini mencegah *race condition* ketika dua sales berbeda secara bersamaan mencoba mem-booking mobil fisik yang sama:

### 4.1 Invariant TC-INV-01 & TC-INV-02
1. **Validasi Ketersediaan (TC-INV-01):** Unit kendaraan hanya sah dipesan jika kolom `status` bernilai murni `AVAILABLE`.
2. **Pessimistic Locking & Transaksi Atomik (TC-INV-02):** Eksekusi pemesanan unit wajib dibungkus dalam blok `DB::transaction()` dengan klausa `lockForUpdate()` pada baris kendaraan terkait.

```php
// Cuplikan App\Services\VehicleBookingService::createBooking()
return DB::transaction(function () use ($data, $currentUser) {
    // 1. Kunci baris kendaraan di level InnoDB row lock
    $vehicle = Vehicle::where('id', $data['vehicle_id'])
        ->lockForUpdate()
        ->firstOrFail();

    // 2. Evaluasi Invariant TC-INV-01
    if ($vehicle->status !== 'AVAILABLE') {
        throw new ConflictHttpException(
            "Unit kendaraan tidak tersedia untuk reservasi booking (Status: '{$vehicle->status}')."
        );
    }

    // 3. Mutasi status unit fisik menjadi RESERVED
    $vehicle->update(['status' => 'RESERVED']);

    // 4. Catat riwayat status audit trail
    VehicleStatusHistory::create([
        'vehicle_id' => $vehicle->id,
        'old_status' => 'AVAILABLE',
        'new_status' => 'RESERVED',
        'changed_by_id' => $currentUser->id,
        'notes' => "Unit dikunci melalui transaksi Booking oleh Customer #{$data['customer_id']}",
    ]);

    // 5. Terbitkan entitas Booking resmi
    return Booking::create([
        'booking_number' => $bookingNumber,
        'customer_id' => $data['customer_id'],
        'vehicle_id' => $vehicle->id,
        'quotation_id' => $data['quotation_id'] ?? null,
        'booking_fee' => $data['booking_fee'],
        'booking_date' => now(),
        'status' => 'CONFIRMED',
        'expires_at' => now()->addDays(7), // Batas waktu 7 hari
    ]);
});
```

### 4.2 Siklus Kadaluwarsa Booking (7-Day Release Mechanism)
Jika dalam 7 hari kalender konsumen tidak melanjutkan ke tahap penerbitan SPK atau pelunasan uang muka, status booking dialihkan ke `CANCELLED`, dan status unit kendaraan secara otomatis dipulihkan kembali ke `AVAILABLE` dengan catatan riwayat status tercatat di `VehicleStatusHistory`.

---

## 5. Skema Pembayaran Komprehensif: Tunai Keras, Bertahap, & Kredit Leasing

Sistem AutoMobil IMS mendukung 3 skema transaksi komersial:
1. **Tunai Keras (Cash keras):** Konsumen membayar *Booking Fee* $\rightarrow$ Pelunasan penuh $\rightarrow$ Terbit kwitansi pelunasan kasir $\rightarrow$ BASTK unit diserahkan.
2. **Tunai Bertahap (Cash bertahap):** Konsumen membayar *Booking Fee* $\rightarrow$ Uang Muka DP 30% $\rightarrow$ Pelunasan sisa 70% sebelum serah terima.
3. **Kredit Multi-Leasing (Financing):** Konsumen membayar *Booking Fee* $\rightarrow$ Mengajukan aplikasi kredit di Modul 05 $\rightarrow$ Leasing menerbitkan *Purchase Order (PO)* komitmen cair $\rightarrow$ Kasir memverifikasi PO $\rightarrow$ Mobil dikirim ke konsumen $\rightarrow$ Dana leasing ditransfer ke rekening dealer.

---

## 6. Tata Kelola Ambang Batas Diskon & Approval Manajer (Invariant TC-FIN-01)

Sistem mencegah diskon liar yang dapat merusak laba dealer dengan menegakkan **Invariant TC-FIN-01**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│               MATRIKS DISKON BERJENJANG TRANSAKSI PENJUALAN (TC-FIN-01)               │
├─────────────────────┬──────────────────────────┬───────────────────────────────────────┤
│ BESARAN DISKON (IDR)│ AKTOR PENGAJUAN          │ STATUS & WEWENANG SISTEM              │
├─────────────────────┼──────────────────────────┼───────────────────────────────────────┤
│ <= Rp 5.000.000     │ Staf Sales Biasa         │ Status langsung ISSUED (Sah / Terbit) │
├─────────────────────┼──────────────────────────┼───────────────────────────────────────┤
│ > Rp 5.000.000      │ Staf Sales Biasa         │ Status DRAFT (Wajib Persetujuan Mgr)  │
├─────────────────────┼──────────────────────────┼───────────────────────────────────────┤
│ > Rp 5.000.000      │ Sales Manager / Admin    │ Status langsung ISSUED (Otoritas Penuh)│
└─────────────────────┴──────────────────────────┴───────────────────────────────────────┘
```

Jika staf sales mengajukan diskon melebihi Rp 5.000.000, dokumen penawaran tertahan pada status `DRAFT`. Sales Manager meninjau margin unit melalui dialog persetujuan (`ApproveQuotationModal.tsx`) sebelum dokumen dapat diterbitkan ke konsumen.

---

## 7. Skema Basis Data Relasional Transaksi SPK (3 Tabel MySQL & Arsitektur Eloquent)

Seluruh nama tabel, kolom, indeks, dan tipe data menggunakan **100% Bahasa Inggris murni** sesuai amanat `AGENTS.md`.

### 7.1 Definisi Tabel MySQL (DDL)

```sql
-- 1. Tabel Surat Penawaran Harga (Quotations)
CREATE TABLE `quotations` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `quotation_number` VARCHAR(50) NOT NULL UNIQUE, -- QT-YYYYMMDD-XXXX
  `lead_id` BIGINT UNSIGNED NOT NULL,
  `vehicle_id` BIGINT UNSIGNED NOT NULL,
  `vehicle_price` DECIMAL(15, 2) NOT NULL,
  `discount_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `estimated_trade_in` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `net_quotation` DECIMAL(15, 2) NOT NULL,
  `status` ENUM('DRAFT', 'ISSUED', 'ACCEPTED', 'EXPIRED', 'REJECTED') NOT NULL DEFAULT 'DRAFT',
  `valid_until` TIMESTAMP NOT NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_quotations_lead` (`lead_id`),
  INDEX `idx_quotations_vehicle` (`vehicle_id`),
  INDEX `idx_quotations_status` (`status`),
  CONSTRAINT `fk_quotations_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_quotations_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Tanda Jadi & Penguncian Unit (Bookings)
CREATE TABLE `bookings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_number` VARCHAR(50) NOT NULL UNIQUE,   -- BK-YYYYMMDD-XXXX
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `vehicle_id` BIGINT UNSIGNED NOT NULL,
  `quotation_id` BIGINT UNSIGNED NULL,
  `booking_fee` DECIMAL(15, 2) NOT NULL,
  `booking_date` TIMESTAMP NOT NULL,
  `status` ENUM('CONFIRMED', 'CANCELLED', 'CONVERTED_TO_ORDER', 'EXPIRED') NOT NULL DEFAULT 'CONFIRMED',
  `notes` TEXT NULL,
  `expires_at` TIMESTAMP NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_bookings_customer` (`customer_id`),
  INDEX `idx_bookings_vehicle` (`vehicle_id`),
  INDEX `idx_bookings_status` (`status`),
  CONSTRAINT `fk_bookings_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_bookings_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_bookings_quotation` FOREIGN KEY (`quotation_id`) REFERENCES `quotations` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Surat Pesanan Kendaraan Resmi (Sales Orders / SPK)
CREATE TABLE `sales_orders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_number` VARCHAR(50) NOT NULL UNIQUE,     -- SO-YYYYMMDD-XXXX
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `vehicle_id` BIGINT UNSIGNED NOT NULL,
  `sales_id` BIGINT UNSIGNED NOT NULL,
  `booking_id` BIGINT UNSIGNED NULL,
  `vehicle_price` DECIMAL(15, 2) NOT NULL,
  `discount_applied` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `trade_in_allowance` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `booking_fee_credit` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `additional_costs` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `total_order_price` DECIMAL(15, 2) NOT NULL,
  `total_paid_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `outstanding_balance` DECIMAL(15, 2) NOT NULL,
  `status` ENUM('DRAFT', 'CONFIRMED', 'PAID', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `order_date` TIMESTAMP NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_sales_orders_customer` (`customer_id`),
  INDEX `idx_sales_orders_vehicle` (`vehicle_id`),
  INDEX `idx_sales_orders_sales` (`sales_id`),
  INDEX `idx_sales_orders_status` (`status`),
  CONSTRAINT `fk_sales_orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_sales_orders_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_sales_orders_sales` FOREIGN KEY (`sales_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_sales_orders_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 8. Implementasi Service Domain (VehicleBookingService & FinancingAndDiscountService)

### 8.1 VehicleBookingService (`app/Services/VehicleBookingService.php`)
Menangani pembuatan reservasi unit dengan transaksi atomik dan pessimistic locking `lockForUpdate()`, penulisan log riwayat kendaraan `VehicleStatusHistory`, serta rilis unit kadaluwarsa.

### 8.2 FinancingAndDiscountService (`app/Services/FinancingAndDiscountService.php`)
Menangani penerbitan surat penawaran harga (`createQuotation()`), kalkulasi harga penawaran bersih (`net_quotation`), evaluasi batas kewenangan diskon Rp 5.000.000 (`TC-FIN-01`), dan persetujuan diskon manajerial (`approveQuotation()`).

---

## 9. Katalog Lengkap Endpoint REST API Backend Modul Penjualan (Laravel Routes)

Seluruh rute API didefinisikan dalam `routes/api.php` dan ditangani secara penuh oleh `App\Http\Controllers\Api\SalesController`:

| Metode | URL Endpoint | Autentikasi / Guard | Deskripsi & Fungsi Operasional |
| :--- | :--- | :--- | :--- |
| `GET`  | `/api/sales/quotations` | Sanctum Auth | Mengambil daftar surat penawaran harga (terfilter status dan kepemilikan sales). |
| `GET`  | `/api/sales/quotations/{id}` | Sanctum Auth | Mengambil rincian penawaran harga, identitas calon konsumen, dan unit mobil. |
| `POST` | `/api/sales/quotations` | Sanctum Auth | Menerbitkan surat penawaran harga baru (menegakkan Invariant TC-FIN-01). |
| `PATCH`| `/api/sales/quotations/{id}/approve` | Sales Manager, Admin | Menyetujui dispensasi diskon penawaran harga > Rp 5.000.000 (TC-FIN-01). |
| `GET`  | `/api/sales/bookings` | Sanctum Auth | Mengambil daftar reservasi tanda jadi aktif dan riwayat kadaluwarsa booking. |
| `GET`  | `/api/sales/bookings/{id}` | Sanctum Auth | Mengambil rincian data booking, nilai booking fee, dan masa countdown berlaku. |
| `POST` | `/api/sales/bookings` | Sanctum Auth | Mengunci unit mobil secara atomik dengan status RESERVED (TC-INV-01 & TC-INV-02). |
| `GET`  | `/api/sales/orders` | Sanctum Auth | Mengambil daftar berkas Surat Pesanan Kendaraan resmi (SPK / Sales Orders). |
| `GET`  | `/api/sales/orders/{id}` | Sanctum Auth | Mengambil rincian SPK, histori pembayaran, aplikasi leasing, & trade-in. |
| `POST` | `/api/sales/orders` | Sanctum Auth | Menerbitkan berkas SPK baru yang mengonversi Booking dan menghitung harga OTR netto. |

---

## 10. Spesifikasi Tampilan Antarmuka Pengguna (React 19, Tabs & Modal Wizards)

Antarmuka dibangun dengan **React 19**, **Tailwind CSS**, dan **shadcn UI** pada komponen `resources/js/pages/dashboard/SalesManagementPage.tsx`:

### 10.1 Manajemen 3 Tab Operasional
1. **Tab Surat Penawaran (`QuotationsTab`):**  
   Menampilkan tabel penawaran harga, badge status (`DRAFT`, `ISSUED`, `ACCEPTED`), tombol `[+ Buat Penawaran]`, dan tombol `[Approve Diskon]` yang hanya muncul bagi Sales Manager jika diskon berstatus `DRAFT`.
2. **Tab Tanda Jadi & Booking (`BookingsTab`):**  
   Menampilkan daftar unit yang sedang dikunci, waktu kadaluwarsa booking, status konfirmasi pembayaran kasir, dan tombol `[Lanjut ke SPK]`.
3. **Tab Berkas SPK (`OrdersTab`):**  
   Menampilkan tabel berkas resmi Sales Order, rincian harga OTR, subsidi tukar tambah, total uang muka terbayar, dan sisa tagihan belum lunas (*outstanding balance*).

### 10.2 Modal Dialogs Interaktif
- **`CreateQuotationModal.tsx`:** Wizard perhitungan harga OTR, input diskon, dan kalkulasi estimasi tukar tambah.
- **`ApproveQuotationModal.tsx`:** Dialog manajerial untuk menyetujui dispensasi diskon khusus dengan pencatatan catatan manajer.
- **`CreateBookingModal.tsx`:** Formulir penguncian unit mobil dengan validasi real-time status kendaraan.
- **`CreateSalesOrderModal.tsx`:** Formulir penerbitan berkas SPK final yang mengaitkan ID booking dan merangkum seluruh struktur biaya.

---

## 11. Matriks Pemisahan Wewenang (Segregation of Duties: Sales vs Kasir vs Manajer)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   MATRIKS PEMISAHAN WEWENANG MODUL PENJUALAN & SPK                    │
├──────────────────────────────┬──────────┬──────────┬──────────┬──────────┬─────────────┤
│ TINDAKAN OPERASIONAL         │  SALES   │ FINANCE  │SALES_MGR │  ADMIN   │  CUSTOMER   │
├──────────────────────────────┼──────────┼──────────┼──────────┼──────────┼─────────────┤
│ Buat Quotation (Diskon <= 5M)│    ✅    │    ❌    │    ✅    │    ✅    │     ❌      │
│ Buat Quotation (Diskon > 5M) │ ✅(Draft)│    ❌    │ ✅(Issued)│ ✅(Issued)│    ❌      │
│ Setujui Diskon Penawaran     │    ❌    │    ❌    │    ✅    │    ✅    │     ❌      │
│ Menerbitkan Booking Unit     │    ✅    │    ❌    │    ✅    │    ✅    │ ✅(Portal)  │
│ Menerbitkan Berkas SPK Resmi │    ✅    │    ❌    │    ✅    │    ✅    │     ❌      │
│ Verifikasi Pembayaran / PO   │    ❌    │    ✅    │    ❌    │    ✅    │     ❌      │
│ Serah Terima Kendaraan (BASTK│    ✅    │    ❌    │    ✅    │    ✅    │ ✅(TTD Dok) │
└──────────────────────────────┴──────────┴──────────┴──────────┴──────────┴─────────────┘
```

---

## 12. Keterhubungan Lintas Modul (Cross-Module Linkage to 01, 02, 03, 05, & 06)

Modul Penjualan & SPK merupakan episentrum integrasi dari seluruh transaksi showroom:
1. **Modul 01 (Inventaris):** Mengunci unit menjadi `RESERVED` dan memutasi status menjadi `SOLD` saat SPK selesai diserahterimakan.
2. **Modul 02 (CRM):** Memindahkan status prospek pipeline dari `NEGOTIATION` menjadi `BOOKING`, lalu `SOLD` setelah closing.
3. **Modul 03 (Test Drive):** Mengonversi ulasan positif uji kendara langsung menjadi booking unit.
4. **Modul 05 (Keuangan & Kasir):** Menerima transaksi pencatatan pembayaran cicilan, pelunasan, verifikasi kwitansi, dan pengajuan leasing.
5. **Modul 06 (Tukar Tambah / Trade-In):** Memotong tagihan SPK secara otomatis melalui nilai taksiran mobil lama (`trade_in_allowance`).

---

## 13. Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)

| Butir Spesifikasi Proposal Akademik (`docs/Kelompok 1 - AutoMobil.pdf`) | Status Implementasi Nyata (AutoMobil IMS Fullstack Laravel) |
| :--- | :--- |
| **Bab 2.3.2 & 3.2:** Modul transaksi penjualan, SPK, booking, dan pembayaran. | **TERPENUHI LENGKAP & DIEKSPANSI:** Diimplementasikan melalui `SalesController`, `VehicleBookingService`, `FinancingAndDiscountService`, tabel `quotations`, `bookings`, `sales_orders`, dan antarmuka `SalesManagementPage.tsx`. |
| **Bab 1.5:** Wewenang peran *Sales*, *Sales Manager*, dan *Finance*. | **TERPENUHI LENGKAP:** Pemisahan wewenang mutlak antara pengajuan pesanan oleh sales, persetujuan diskon oleh manajer, dan verifikasi kasir oleh tim finance. |
| **Peningkatan Rekayasa Integritas Data:** Invariants TC-INV-01/02 & TC-FIN-01. | **TERIMPLEMENTASI PENUH:** Perlindungan race condition dengan Pessimistic Locking `lockForUpdate()` di level database MySQL InnoDB dan audit trail lengkap. |

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 04 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), Deden (Database Lead), dan Surya (Security Architect).*
