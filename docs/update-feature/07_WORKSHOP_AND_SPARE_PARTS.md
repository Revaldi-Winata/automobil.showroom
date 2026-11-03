# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 07: BENGKEL, SERVIS & MANAJEMEN SUKU CADANG (WORKSHOP & SPARE PARTS)
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/07_WORKSHOP_AND_SPARE_PARTS.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Revisi Terakhir:** November 2026 – Versi 3.1 (Fullstack Laravel 11/12 Monolith Migration, Eloquent Schema, Invariants TC-WKS-01/02 Atomic Stock Deduction & Workshop Management Console)  
> **Target Environment:** Localhost Windows Development (MySQL `autodealer_laravel_db`, Laravel 11/12, PHP 8.5, Vite + React 19, Tailwind CSS, shadcn UI)  
> **Cakupan Bisnis:** Perintah Kerja Servis (Work Order), Alokasi Mekanik & Rekam Diagnostik Lapangan, Pemotongan Suku Cadang Atomik (Invariants TC-WKS-01 & TC-WKS-02), Peringatan Restock Otomatis (Low Stock Alerts), dan Pembagian Dua Jalur Kerja (Rekondisi Internal Mobil Showroom vs Servis Berkala Pelanggan).  
> **Aktor & Peran Terlibat:** Service Advisor (`SERVICE_ADVISOR`), Kepala Mekanik & Teknisi Bengkel (`MECHANIC`), Staf Gudang Onderdil (`PARTS_STAFF`), Kasir Pembayaran Servis (`FINANCE`), dan Pelanggan Pemilik Kendaraan (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Dua Sayap Bengkel Showroom (Internal Rekondisi vs Layanan Konsumen)](#1-filosofi-bisnis-dua-sayap-bengkel-showroom-internal-rekondisi-vs-layanan-konsumen)
2. [Hierarki Struktur Menu & Antarmuka Dashboard Bengkel (Laravel Monolith Architecture)](#2-hierarki-struktur-menu--antarmuka-dashboard-bengkel-laravel-monolith-architecture)
3. [Dua Jalur Perintah Kerja: Rekondisi Internal Showroom vs Servis Rutin Pelanggan](#3-dua-jalur-perintah-kerja-rekondisi-internal-showroom-vs-servis-rutin-pelanggan)
4. [Siklus Hidup Perintah Kerja Bengkel (Work Order State Machine)](#4-siklus-hidup-perintah-kerja-bengkel-work-order-state-machine)
5. [Integritas Transaksi Atomik Suku Cadang (Invariants TC-WKS-01 & TC-WKS-02)](#5-integritas-transaksi-atomik-suku-cadang-invariants-tc-wks-01--tc-wks-02)
6. [Sistem Peringatan Dini Stok Minimum & Riwayat Mutasi (Low Stock Alert & Stock Ledger)](#6-sistem-peringatan-dini-stok-minimum--riwayat-mutasi-low-stock-alert--stock-ledger)
7. [Skema Basis Data Relasional Bengkel & Spare Parts (5 Tabel MySQL & Arsitektur Eloquent)](#7-skema-basis-data-relasional-bengkel--spare-parts-5-tabel-mysql--arsitektur-eloquent)
8. [Implementasi Service Domain (WorkshopWorkOrderService)](#8-implementasi-service-domain-workshopworkorderservice)
9. [Katalog Lengkap Endpoint REST API Backend Modul Bengkel & Suku Cadang (Laravel Routes)](#9-katalog-lengkap-endpoint-rest-api-backend-modul-bengkel--suku-cadang-laravel-routes)
10. [Spesifikasi Tampilan Antarmuka Pengguna (React 19, Work Order Console & Parts Modal)](#10-spesifikasi-tampilan-antarmuka-pengguna-react-19-work-order-console--parts-modal)
11. [Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran Bengkel)](#11-matriks-pemisahan-wewenang-segregation-of-duties-lintas-peran-bengkel)
12. [Keterhubungan Lintas Modul (Cross-Module Linkage to 01, 04, 05 & 08)](#12-keterhubungan-lintas-modul-cross-module-linkage-to-01-04-05--08)
13. [Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)](#13-audit-keselarasan-terhadap-dokumen-acuan-proposal-akademik-vs-implementasi-nyata)

---

## 1. Filosofi Bisnis: Dua Sayap Bengkel Showroom (Internal Rekondisi vs Layanan Konsumen)

Pada ekosistem dealer modern AutoMobil IMS, fasilitas bengkel (*workshop*) bukan sekadar unit usaha reparasi mobil rusak, melainkan memegang **Dua Fungsi Vital**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        DUA SAYAP UTAMA BENGKEL SHOWROOM                                │
├──────────────────────────────────────────┬─────────────────────────────────────────────┤
│ SAYAP 1: INTERNAL RECONDITIONING (MODUL 01)│ SAYAP 2: AFTER-SALES SERVICE (MODUL 08)   │
├──────────────────────────────────────────┼─────────────────────────────────────────────┤
│ • Fokus: Mempersiapkan mobil dagangan     │ • Fokus: Merawat mobil konsumen yang telah  │
│   showroom sebelum siap tayang di katalog.│   dibeli di showroom (Garansi & Servis Rutin)│
│                                          │                                             │
│ • Jenis Pekerjaan:                       │ • Jenis Pekerjaan:                          │
│   - Poles bodi nano ceramic & salon interior│ - Servis berkala (1.000 KM, 10.000 KM, dll)│
│   - Perbaikan baret minor temuan inspeksi│   - Penggantian oli mesin & filter berkala  │
│   - Spooring, balancing, & penggantian aki│  - Klaim perbaikan garansi dealer          │
│                                          │                                             │
│ • Struktur Pembebanan Biaya:             │ • Struktur Pembebanan Biaya:                │
│   Biaya jasa mekanik & suku cadang otomatis│ Ditagihkan ke konsumen via kasir Modul 05  │
│   menambah struktur HPP modal beli unit. │ atau dibebankan ke pos biaya klaim garansi. │
└──────────────────────────────────────────┴─────────────────────────────────────────────┘
```

---

## 2. Hierarki Struktur Menu & Antarmuka Dashboard Bengkel (Laravel Monolith Architecture)

Navigasi modul bengkel dan suku cadang dipusatkan pada URL `/dashboard/workshop` melalui komponen `WorkshopManagementPage.tsx` dengan sistem 2 tab terpadu:

```
[📂 BENGKEL & SERVIS] (Menu Sidebar Utama - DashboardLayout.tsx)
 │
 └── 🛠️ Manajemen Bengkel & Servis (/dashboard/workshop)
           ↳ Controller : WorkshopController@summary, getMechanics, getWorkOrders, store, addPart, start, complete, cancel
                          SparePartsController@getCategories, index, show, store, adjustStock, getLowStockAlerts, getHistories
           ↳ Komponen UI: resources/js/pages/dashboard/WorkshopManagementPage.tsx
           │
           ├── 🛠️ Tab 1: Perintah Kerja Servis (?tab=workOrders)
           │         ↳ Monitoring antrean Surat Perintah Kerja (Work Order): status REQUESTED,
           │           IN_PROGRESS, COMPLETED, CANCELLED, penugasan teknisi mekanik, input rincian
           │           keluhan, pencatatan kilometer saat servis, dan rincian pemakaian onderdil.
           │
           └── ⚙️ Tab 2: Stok Suku Cadang      (?tab=spareParts)
                     ↳ Inventarisasi onderdil fast-moving & slow-moving, pemotongan stok atomik (TC-WKS-01),
                       peringatan batas minimum restock (TC-WKS-02), dan buku besar mutasi histori stok.
```

---

## 3. Dua Jalur Perintah Kerja: Rekondisi Internal Showroom vs Servis Rutin Pelanggan

```mermaid
flowchart TD
    subgraph JALUR_1["1. JALUR INTERNAL SHOWROOM (MODUL 01)"]
        A1["Hasil Inspeksi Fisik Modul 01: Unit Butuh Poles Bodi / Ganti Filter"]
        A2["Sistem Terbitkan Tiket WO Rekondisi Internal Showroom"]
        A3["Teknisi Kerjakan Poles & Pasang Suku Cadang"]
        A4["Biaya Jasa & Spare Part Otomatis Menambah Nilai HPP Modal Mobil di Modul 01/05!"]
        A1 --> A2 --> A3 --> A4
    end

    subgraph JALUR_2["2. JALUR SERVIS PELANGGAN (MODUL 08)"]
        B1["Konsumen Datang Bawa Mobil / Janji Servis Berkala"]
        B2["Service Advisor Input Keluhan & Terbitkan WO Servis"]
        B3["Teknisi Lakukan Diagnostik, Servis & Ganti Spare Part"]
        B4["Kasir Modul 05 Terbitkan Faktur Pembayaran Servis ke Pelanggan"]
        B1 --> B2 --> B3 --> B4
    end
```

---

## 4. Siklus Hidup Perintah Kerja Bengkel (Work Order State Machine)

Setiap pengerjaan bengkel dikelola melalui mesin status yang terpantau secara transparan:

```mermaid
stateDiagram-v2
    [*] --> REQUESTED : SA Terbitkan SPK Bengkel (Input Keluhan & Odometer)
    
    REQUESTED --> IN_PROGRESS : Mekanik Mulai Kerja (Stok Suku Cadang Terpotong Atomik)
    REQUESTED --> CANCELLED : Batal Servis Sebelum Dikerjakan
    
    IN_PROGRESS --> COMPLETED : Pekerjaan Beres (Catat Hasil Diagnostik & Biaya Jasa Mekanik)
    IN_PROGRESS --> CANCELLED : Pengerjaan Dibatalkan (Stok Suku Cadang Dipulihkan Otomatis / Reversal)
    
    COMPLETED --> [*] : Tagihan Masuk ke Kasir / HPP Showroom
    CANCELLED --> [*]
```

### Rincian Kriteria Tahapan:
1. **`REQUESTED` (Permintaan Servis):** Service Advisor menerima mobil, mencatat kilometer saat masuk (`current_mileage`), mencatat keluhan konsumen (`customer_complaint`), dan menugaskan teknisi mekanik.
2. **`IN_PROGRESS` (Pengerjaan Berlangsung):** Teknisi menekan tombol *Mulai Servis*. Pada detik ini, seluruh suku cadang yang telah ditambahkan ke dalam daftar WO **secara atomik dipotong dari gudang suku cadang** (menegakkan Invariant `TC-WKS-01`).
3. **`COMPLETED` (Pekerjaan Selesai):** Teknisi mencatat hasil diagnostik (`diagnostic_result`), tindakan yang dilakukan (`actions_taken`), dan biaya jasa montir (`labor_cost`). Total tagihan (`total_cost`) dihitung otomatis sebagai akumulasi jasa + suku cadang.
4. **`CANCELLED` (Pekerjaan Dibatalkan):** Bila terjadi pembatalan saat status sudah `IN_PROGRESS`, sistem **secara otomatis mengembalikan (*rollback / reversal*) kuantitas stok suku cadang** ke gudang dan mencatat riwayat pembatalan (menegakkan Invariant `TC-WKS-02`).

---

## 5. Integritas Transaksi Atomik Suku Cadang (Invariants TC-WKS-01 & TC-WKS-02)

Penggunaan suku cadang dilindungi oleh transaksi database dengan Pessimistic Locking `lockForUpdate()` di dalam `WorkshopWorkOrderService`:

### 5.1 Invariant TC-WKS-01 (Pemotongan Stok Atomik)
- Saat status WO dialihkan ke `IN_PROGRESS` atau saat part baru ditambahkan pada WO yang sedang berjalan:
  - Sistem mengunci baris suku cadang terkait (`SparePart::lockForUpdate()`).
  - Sistem memeriksa ketersediaan stok: Jika `stock_quantity < quantity`, sistem seketika melempar pengecualian `ConflictHttpException: INSUFFICIENT_SPARE_PART_STOCK`.
  - Jika stok cukup, kuantitas dikurangi secara atomik dan dicatat ke dalam buku besar mutasi `SparePartStockHistory` bertipe `CONSUMPTION_WORK_ORDER`.

### 5.2 Invariant TC-WKS-02 (Pemulihan Stok saat Pembatalan / Reversal)
- Jika WO yang sedang `IN_PROGRESS` dibatalkan (`WorkshopController@cancel`):
  - Sistem menelusuri seluruh suku cadang yang telah dipotong pada tabel `work_order_parts`.
  - Sistem mengembalikan kuantitas fisik ke master tabel `spare_parts`.
  - Sistem mencatat mutasi pengembalian ke `SparePartStockHistory` bertipe `RESTOCK` dengan referensi nota *"Reversal pembatalan Work Order"*.

---

## 6. Sistem Peringatan Dini Stok Minimum & Riwayat Mutasi (Low Stock Alert & Stock Ledger)

Gudang suku cadang dilengkapi sistem peringatan dini otomatis (*Safety Stock Warning*):
1. **Low Stock Scope (`SparePart::scopeLowStock`):**  
   Query otomatis menyaring seluruh onderdil yang memiliki sisa stok berada di bawah batas minimum:
   $$\text{stock\_quantity} \le \text{min\_stock\_threshold}$$
2. **Visual Alert Banner pada UI:**  
   Tab suku cadang menampilkan kotak peringatan berwarna kuning/amber yang merinci suku cadang mana saja yang wajib segera dipesan ulang (*re-order*) ke distributor.
3. **Audit Trail Mutasi (Buku Besar Stok):**  
   Setiap pertambahan atau pengurangan kuantitas onderdil (baik akibat pengerjaan WO, restock distributor, maupun koreksi stok opname fisik) wajib terekam pada tabel `spare_part_stock_histories` lengkap dengan delta jumlah dan saldo akhir.

---

## 7. Skema Basis Data Relasional Bengkel & Spare Parts (5 Tabel MySQL & Arsitektur Eloquent)

Seluruh nama tabel, kolom, indeks, dan relasi menggunakan **100% Bahasa Inggris murni** sesuai amanat `AGENTS.md`.

### 7.1 Definisi Tabel MySQL (DDL)

```sql
-- 1. Tabel Kategori Suku Cadang (Spare Part Categories)
CREATE TABLE `spare_part_categories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL UNIQUE, -- e.g. Oli & Pelumas, Filter, Pengereman, Mesin
  `description` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Master Suku Cadang (Spare Parts Master)
CREATE TABLE `spare_parts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `part_number` VARCHAR(50) NOT NULL UNIQUE,   -- e.g. OIL-5W30-SN, BRK-PAD-INNOVA
  `name` VARCHAR(150) NOT NULL,
  `category_id` BIGINT UNSIGNED NOT NULL,
  `stock_quantity` INT NOT NULL DEFAULT 0,
  `min_stock_threshold` INT NOT NULL DEFAULT 5, -- Ambang batas peringatan restock
  `unit_price` DECIMAL(15, 2) NOT NULL,
  `unit_of_measure` VARCHAR(20) NOT NULL DEFAULT 'PCS', -- PCS, LITER, SET
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_spare_parts_category` (`category_id`),
  CONSTRAINT `fk_spare_parts_category` FOREIGN KEY (`category_id`) REFERENCES `spare_part_categories` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Riwayat Mutasi Stok Gudang (Stock History Ledger)
CREATE TABLE `spare_part_stock_histories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `spare_part_id` BIGINT UNSIGNED NOT NULL,
  `type` ENUM('INITIAL', 'RESTOCK', 'CONSUMPTION_WORK_ORDER', 'ADJUSTMENT', 'SCRAP') NOT NULL,
  `quantity_delta` INT NOT NULL,               -- Positif (masuk) atau Negatif (keluar)
  `balance_after` INT NOT NULL,                -- Sisa saldo fisik setelah mutasi
  `reference_note` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_part_stock_histories_part` (`spare_part_id`),
  CONSTRAINT `fk_part_stock_histories_part` FOREIGN KEY (`spare_part_id`) REFERENCES `spare_parts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel Surat Perintah Kerja Servis (Work Orders / WO)
CREATE TABLE `work_orders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_number` VARCHAR(50) NOT NULL UNIQUE,  -- WO-YYYYMMDD-XXXX
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `vehicle_id` BIGINT UNSIGNED NOT NULL,
  `assigned_mechanic_id` BIGINT UNSIGNED NULL,
  `current_mileage` INT NOT NULL,              -- Odometer mobil saat masuk bengkel
  `customer_complaint` TEXT NOT NULL,          -- Keluhan awal konsumen / catatan salon
  `diagnostic_result` TEXT NULL,               -- Temuan mekanik
  `actions_taken` TEXT NULL,                   -- Penanganan yang dilakukan
  `labor_cost` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `parts_cost` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `total_cost` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `status` ENUM('REQUESTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'REQUESTED',
  `scheduled_date` DATETIME NOT NULL,
  `completed_at` DATETIME NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_work_orders_status` (`status`),
  INDEX `idx_work_orders_customer` (`customer_id`),
  INDEX `idx_work_orders_vehicle` (`vehicle_id`),
  INDEX `idx_work_orders_mechanic` (`assigned_mechanic_id`),
  CONSTRAINT `fk_work_orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_work_orders_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_work_orders_mechanic` FOREIGN KEY (`assigned_mechanic_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel Rincian Pemakaian Suku Cadang WO (Work Order Parts)
CREATE TABLE `work_order_parts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `work_order_id` BIGINT UNSIGNED NOT NULL,
  `spare_part_id` BIGINT UNSIGNED NOT NULL,
  `quantity` INT NOT NULL DEFAULT 1,
  `unit_price` DECIMAL(15, 2) NOT NULL,
  `subtotal` DECIMAL(15, 2) NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_wo_parts_order` (`work_order_id`),
  INDEX `idx_wo_parts_part` (`spare_part_id`),
  CONSTRAINT `fk_wo_parts_order` FOREIGN KEY (`work_order_id`) REFERENCES `work_orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_wo_parts_part` FOREIGN KEY (`spare_part_id`) REFERENCES `spare_parts` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 8. Implementasi Service Domain (WorkshopWorkOrderService)

Domain service `App\Services\WorkshopWorkOrderService.php` mengelola seluruh alur kerja atomik:
- `createWorkOrder(array $data, User $currentUser)`: Menerbitkan nomor WO terstandarisasi (`WO-YYYYMMDD-XXXX`) dengan status awal `REQUESTED`.
- `addPartToWorkOrder(int $workOrderId, array $data, User $currentUser)`: Memvalidasi kecukupan stok, mengurangi kuantitas secara atomik jika WO sudah berjalan, mencatat histori mutasi, serta memperbarui akumulasi `parts_cost` dan `total_cost`.
- `startWorkOrder(int $workOrderId, User $currentUser)`: Memulai pengerjaan mekanik, memotong seluruh stok onderdil yang terdaftar secara atomik (`TC-WKS-01`), dan mengubah status menjadi `IN_PROGRESS`.
- `completeWorkOrder(int $workOrderId, array $data, User $currentUser)`: Mencatat biaya jasa montir, diagnostik akhir, tindakan teknis, dan jam selesai `completed_at`.
- `cancelWorkOrder(int $workOrderId, User $currentUser)`: Mengembalikan seluruh stok onderdil yang sempat dipotong (*reversal stock*) dan mencatat alasan pembatalan (`TC-WKS-02`).

---

## 9. Katalog Lengkap Endpoint REST API Backend Modul Bengkel & Suku Cadang (Laravel Routes)

Seluruh rute didefinisikan dalam `routes/api.php` di bawah pengawasan otentikasi Sanctum:

| Metode | URL Endpoint | Autentikasi / Guard | Deskripsi & Fungsi Operasional |
| :--- | :--- | :--- | :--- |
| `GET`  | `/api/workshop/summary` | Sanctum Auth | Ringkasan telemetri bengkel (jumlah WO aktif, mekanik, selesai). |
| `GET`  | `/api/workshop/mechanics` | Sanctum Auth | Mengambil daftar staf mekanik yang aktif bertugas di bengkel. |
| `GET`  | `/api/workshop/work-orders` | Sanctum Auth | Mengambil daftar Surat Perintah Kerja (terfilter status dan tanggal). |
| `GET`  | `/api/workshop/work-orders/{id}`| Sanctum Auth | Mengambil detail WO, onderdil yang dipasang, keluhan, dan mekanik. |
| `POST` | `/api/workshop/work-orders` | Sanctum Auth | Mendaftarkan SPK Bengkel baru (rekondisi internal / servis konsumen). |
| `POST` | `/api/workshop/work-orders/{id}/parts` | Sanctum Auth | Menambahkan pemakaian suku cadang ke dalam WO secara atomik. |
| `PATCH`| `/api/workshop/work-orders/{id}/start` | Sanctum Auth | Memulai pengerjaan WO & memotong stok onderdil secara atomik (TC-WKS-01). |
| `PATCH`| `/api/workshop/work-orders/{id}/complete` | Sanctum Auth | Menyelesaikan pengerjaan WO & menghitung total biaya akhir. |
| `PATCH`| `/api/workshop/work-orders/{id}/cancel` | Sanctum Auth | Membatalkan WO & memulihkan stok onderdil ke gudang (TC-WKS-02). |
| `GET`  | `/api/spare-parts/categories` | Sanctum Auth | Daftar master kategori suku cadang. |
| `POST` | `/api/spare-parts/categories` | Sanctum Auth | Menambahkan kategori onderdil baru. |
| `GET`  | `/api/spare-parts/alerts/low-stock` | Sanctum Auth | Mengambil daftar onderdil yang sisa stoknya kritis (di bawah threshold). |
| `GET`  | `/api/spare-parts/histories` | Sanctum Auth | Buku besar riwayat mutasi keluar/masuk suku cadang (*audit ledger*). |
| `GET`  | `/api/spare-parts` | Sanctum Auth | Mengambil katalog inventaris suku cadang (pencarian kode/nama). |
| `GET`  | `/api/spare-parts/{id}` | Sanctum Auth | Detail spesifikasi suku cadang, stok fisik, & harga satuan. |
| `POST` | `/api/spare-parts` | Sanctum Auth | Mendaftarkan master suku cadang baru ke dalam gudang dealer. |
| `POST` | `/api/spare-parts/{id}/adjust-stock` | Sanctum Auth | Koreksi penyesuaian stok opname fisik gudang dengan catatan alasan. |

---

## 10. Spesifikasi Tampilan Antarmuka Pengguna (React 19, Work Order Console & Parts Modal)

Antarmuka dibangun dengan **React 19**, **TanStack Query**, dan **shadcn UI** pada komponen `resources/js/pages/dashboard/WorkshopManagementPage.tsx`:

### 10.1 Papan Konsol Perintah Kerja Servis (`workOrders` Tab)
- **Status Filter Chips:** Tombol filter cepat `[ SEMUA ]`, `[ MENUNGGU (REQUESTED) ]`, `[ DALAM PENGERJAAN (IN_PROGRESS) ]`, `[ SELESAI (COMPLETED) ]`, dan `[ BATAL (CANCELLED) ]`.
- **Aksi Cepat Kartu WO:**
  - Tombol `[ Mulai Kerja ]`: Memanggil rute `/start`, memicu Invariant `TC-WKS-01`.
  - Tombol `[ + Tambah Onderdil ]`: Membuka modal pemilihan suku cadang dengan input kuantitas.
  - Tombol `[ Selesaikan Servis ]`: Membuka modal input biaya jasa mekanik, ringkasan diagnostik, dan kilometer akhir.
  - Tombol `[ Batalkan ]`: Konfirmasi pembatalan yang memulihkan stok otomatis.

### 10.2 Manajemen Inventaris Suku Cadang (`spareParts` Tab)
- **Kotak Peringatan Stok Kritis (Low Stock Warning Banner):** Menampilkan daftar part yang stoknya $\le$ minimum threshold.
- **Tabel Suku Cadang:** Menampilkan kode part, nama part, kategori, sisa stok (dengan badge hijau jika aman, merah jika kritis), harga satuan rupiah, dan tombol `[ Koreksi Stok ]`.
- **Modal Mutasi Stok (`isAdjustStockOpen`):** Input jumlah delta (+/-) dan catatan keterangan opname fisik.
- **Dialog Riwayat Mutasi (`isHistoryOpen`):** Menampilkan buku besar jejak audit pemakaian part per nomor WO.

---

## 11. Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran Bengkel)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   MATRIKS PEMISAHAN WEWENANG BENGKEL & SUKU CADANG                     │
├──────────────────────────────┬──────────┬──────────┬──────────┬──────────┬─────────────┤
│ TINDAKAN OPERASIONAL         │MECHANIC  │PARTS_STF │SERVICE_ADV│ FINANCE │ ADMIN/MGMT  │
├──────────────────────────────┼──────────┼──────────┼──────────┼──────────┼─────────────┤
│ Terbitkan SPK Bengkel (WO)   │    ❌    │    ❌    │    ✅    │    ❌    │     ✅      │
│ Tambah Pemakaian Suku Cadang │    ✅    │    ✅    │    ✅    │    ❌    │     ✅      │
│ Mulai Servis & Potong Stok   │    ✅    │    ❌    │    ✅    │    ❌    │     ✅      │
│ Input Diagnostik & Selesai   │    ✅    │    ❌    │    ✅    │    ❌    │     ✅      │
│ Daftarkan Master Spare Part  │    ❌    │    ✅    │    ❌    │    ❌    │     ✅      │
│ Koreksi Stok Opname Gudang   │    ❌    │    ✅    │    ❌    │    ❌    │     ✅      │
│ Verifikasi Pembayaran Servis │    ❌    │    ❌    │    ❌    │    ✅    │     ✅      │
└──────────────────────────────┴──────────┴──────────┴──────────┴──────────┴─────────────┘
```

---

## 12. Keterhubungan Lintas Modul (Cross-Module Linkage to 01, 04, 05 & 08)

1. **Modul 01 (Inventaris Mobil):** Memproses rekondisi mobil dagangan sebelum dipromosikan berstatus `AVAILABLE`, dengan biaya perbaikan ditambahkan ke modal HPP.
2. **Modul 04 (Penjualan / SPK):** Menjamin kendaraan siap diserahkan dalam kondisi prima melalui inspeksi pra-pengiriman (*PDI - Pre-Delivery Inspection*).
3. **Modul 05 (Kasir & Finansial):** Menerima transaksi pembayaran faktur servis dan suku cadang melalui relasi `work_order_id` pada tabel `payments`.
4. **Modul 08 (Purna Jual & Garansi):** Melayani klaim perbaikan kendaraan dalam masa garansi aktif dan menyinkronkan pengingat servis rutin (*Service Reminders*).

---

## 13. Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)

| Butir Spesifikasi Proposal Akademik (`docs/Kelompok 1 - AutoMobil.pdf`) | Status Implementasi Nyata (AutoMobil IMS Fullstack Laravel) |
| :--- | :--- |
| **Bab 2.3.5 & 3.5:** Modul bengkel mencakup pengerjaan servis mobil, penugasan teknisi, dan pengelolaan persediaan suku cadang. | **TERPENUHI LENGKAP & DIEKSPANSI:** Diterapkan melalui `WorkshopController`, `SparePartsController`, `WorkshopWorkOrderService`, 5 tabel Eloquent, dan antarmuka `WorkshopManagementPage.tsx`. |
| **Bab 1.5:** Wewenang peran pengguna *Mechanic* dan *Service Advisor*. | **TERPENUHI LENGKAP:** Pemisahan tegas antara pendaftaran keluhan oleh Service Advisor, penanganan teknis oleh Mekanik, dan tata kelola onderdil oleh Parts Staff. |
| **Peningkatan Rekayasa Bisnis Nyata:** Invariants Atomik TC-WKS-01 & TC-WKS-02. | **TERIMPLEMENTASI PENUH:** Pemotongan stok otomatis saat pengerjaan dimulai dan pemulihan stok (*reversal*) otomatis bila dibatalkan dengan perlindungan InnoDB row-level locking. |

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 07 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), Deden (Database Lead), dan Surya (Security Architect).*
