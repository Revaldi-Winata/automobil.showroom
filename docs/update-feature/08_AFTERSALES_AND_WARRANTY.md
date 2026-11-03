# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 08: LAYANAN PURNA JUAL, GARANSI RESMI & SERAH TERIMA KENDARAAN (AFTER-SALES & WARRANTY)
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/08_AFTERSALES_AND_WARRANTY.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Revisi Terakhir:** November 2026 – Versi 3.1 (Fullstack Laravel 11/12 Monolith Migration, Eloquent Schema, 10-Point Handover BASTK Protocol & Service Reminder Engine)  
> **Target Environment:** Localhost Windows Development (MySQL `autodealer_laravel_db`, Laravel 11/12, PHP 8.5, Vite + React 19, Tailwind CSS, shadcn UI)  
> **Cakupan Bisnis:** Penjadwalan & Eksekusi Serah Terima Kendaraan (BASTK 10-Titik Checklist & Tanda Tangan Digital), Aktivasi Polis Garansi Otomatis (Mesin & Transmisi), Pengingat Servis Berkala & Pajak Kendaraan (Service Reminders), serta Peningkatan Nilai Seumur Hidup Pelanggan (*Customer Lifetime Value*).  
> **Aktor & Peran Terlibat:** Customer Care Officer (`CUSTOMER_CARE`), Petugas Pengiriman & Serah Terima (`DELIVERY_OFFICER`), Service Advisor (`SERVICE_ADVISOR`), Manajer Purna Jual (`AFTER_SALES_MANAGER`), dan Pelanggan Showroom (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Ketenangan Pikiran Konsumen (*Peace of Mind*) & Nilai Seumur Hidup Pelanggan](#1-filosofi-bisnis-ketenangan-pikiran-konsumen-peace-of-mind--nilai-seumur-hidup-pelanggan)
2. [Hierarki Struktur Menu & Antarmuka Dashboard Purna Jual (Laravel Monolith Architecture)](#2-hierarki-struktur-menu--antarmuka-dashboard-purna-jual-laravel-monolith-architecture)
3. [Protokol Serah Terima Kendaraan (BASTK 10-Titik Checklist & Tanda Tangan Digital)](#3-protokol-serah-terima-kendaraan-bastk-10-titik-checklist--tanda-tangan-digital)
4. [Siklus Hidup Polis Garansi Dealer (Warranty Lifecycle Sequence)](#4-siklus-hidup-polis-garansi-dealer-warranty-lifecycle-sequence)
5. [Otomatisasi Pengingat Servis Berkala & Pajak Kendaraan (Service Reminders Engine)](#5-otomatisasi-pengingat-servis-berkala--pajak-kendaraan-service-reminders-engine)
6. [Skema Basis Data Relasional Purna Jual (3 Tabel MySQL & Arsitektur Eloquent)](#6-skema-basis-data-relasional-purna-jual-3-tabel-mysql--arsitektur-eloquent)
7. [Implementasi Controller & Business Logic (AfterSalesController)](#7-implementasi-controller--business-logic-aftersalescontroller)
8. [Katalog Lengkap Endpoint REST API Backend Modul Purna Jual (Laravel Routes)](#8-katalog-lengkap-endpoint-rest-api-backend-modul-purna-jual-laravel-routes)
9. [Spesifikasi Tampilan Antarmuka Pengguna (React 19, Handover Modal & Checklist Console)](#9-spesifikasi-tampilan-antarmuka-pengguna-react-19-handover-modal--checklist-console)
10. [Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran Purna Jual)](#10-matriks-pemisahan-wewenang-segregation-of-duties-lintas-peran-purna-jual)
11. [Keterhubungan Lintas Modul (Jembatan dari Modul 04, 07 menuju Modul 02 & 05)](#11-keterhubungan-lintas-modul-jembatan-dari-modul-04-07-menuju-modul-02--05)
12. [Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)](#12-audit-keselarasan-terhadap-dokumen-acuan-proposal-akademik-vs-implementasi-nyata)

---

## 1. Filosofi Bisnis: Ketenangan Pikiran Konsumen (*Peace of Mind*) & Nilai Seumur Hidup Pelanggan

Hubungan antara showroom dan konsumen **tidak berakhir saat mobil keluar dari gerbang dealer**. Di industri otomotif modern, kelangsungan bisnis jangka panjang showroom bertumpu pada **Nilai Seumur Hidup Pelanggan (*Customer Lifetime Value / CLV*)**:
1. **Menghilangkan Keraguan Pasca-Beli (*Post-Purchase Anxiety Mitigation*):**  
   Kekhawatiran terbesar konsumen—terutama pembeli mobil bekas—adalah risiko kerusakan mesin atau malfungsi transmisi mendadak sesaat setelah unit dibawa pulang. Penyediaan **Polis Garansi Dealer Resmi (Mesin & Transmisi)** memberikan perlindungan nyata dan rasa aman (*peace of mind*).
2. **Prosesi Serah Terima Sakral (*Memorable Handover Experience*):**  
   Momen penyerahan unit adalah puncak kepuasan emosional konsumen. Melalui protokol *Berita Acara Serah Terima Kendaraan (BASTK)* dengan verifikasi 10 butir kelengkapan (kunci cadangan, toolkit, STNK/BPKB, manual book, demonstrasi fitur), dealer memastikan tidak ada sengketa atau kekurangan fisik di kemudian hari.
3. **Keterikatan Berkelanjutan (*Retention & Loyalty*):**  
   Pengingat servis berkala (1.000 KM, 10.000 KM) dan pengingat jatuh tempo pajak PKB tahunan menjaga interaksi dealer dengan pemilik mobil. Ketika konsumen berniat mengganti unit mobil 3–5 tahun mendatang, mereka akan memprioritaskan showroom AutoMobil (*Repeat Order & Referral*).

---

## 2. Hierarki Struktur Menu & Antarmuka Dashboard Purna Jual (Laravel Monolith Architecture)

Navigasi modul purna jual dipusatkan pada URL `/dashboard/after-sales` melalui komponen `AfterSalesManagementPage.tsx` dengan sistem 3 tab terintegrasi:

```
[📂 PURNA JUAL & GARANSI] (Menu Sidebar Utama - DashboardLayout.tsx)
 │
 └── 🛡️ Manajemen Layanan Purna Jual (/dashboard/after-sales)
           ↳ Controller : AfterSalesController@summary, getHandovers, scheduleHandover, completeHandover,
                          getWarranties, getWarrantyById, getReminders, createReminder, markReminderSent
           ↳ Komponen UI: resources/js/pages/dashboard/AfterSalesManagementPage.tsx
           │
           ├── 🚚 Tab 1: Serah Terima Unit (BASTK) (?tab=handovers)
           │         ↳ Penjadwalan serah terima armada pesanan SPK lunas (SCHEDULED vs COMPLETED),
           │           eksekusi checklist 10-titik inspeksi pra-serah-terima, dan tanda tangan digital konsumen.
           │
           ├── 🛡️ Tab 2: Polis Garansi Aktif       (?tab=warranties)
           │         ↳ Pemantauan masa garansi aktif dealer (durasi bulan & batas kilometer),
           │           nomor kode garansi resmi, dan klausul syarat perlindungan mesin/transmisi.
           │
           └── ⏰ Tab 3: Pengingat Servis & Pajak   (?tab=reminders)
                     ↳ Kalender notifikasi pengingat servis rutin berkala (1.000 KM s/d 20.000 KM),
                       status pengiriman reminder WhatsApp (is_sent), dan catatan tindak lanjut CRM.
```

---

## 3. Protokol Serah Terima Kendaraan (BASTK 10-Titik Checklist & Tanda Tangan Digital)

Pada saat kendaraan diserahkan ke tangan konsumen (baik di gedung showroom maupun diantar ke alamat rumah via towing):
Petugas serah terima (`DELIVERY_OFFICER` / `SALES`) membuka dialog verifikasi serah terima (`completeHandover`) dan memvalidasi **10 Butir Kelengkapan Fisik & Legalitas**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│             PROTOKOL 10-TITIK CHECKLIST SERAH TERIMA KENDARAAN (BASTK)                 │
├────┬─────────────────────────────┬─────────────────────────────────────────────────────┤
│ NO │ BUTIR VERIFIKASI FISIK      │ DESKRIPSI PEMERIKSAAN                               │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 1  │ Kebersihan Unit (Cleanliness)│ Bodi eksterior telah dipoles bersih & interior bebas│
│    │                             │ debu dan bau rokok.                                 │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 2  │ Kelengkapan Toolkit (Tools) │ Dongkrak ulir/buaya, kunci roda, & segitiga pengaman│
│    │                             │ tersedia lengkap di bagasi belakang.                │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 3  │ Dokumen Kendaraan (Reg Doc) │ STNK asli, Surat Tanda Coba Kendaraan (STCK/Plat    │
│    │                             │ sementara), dan lembar bukti pajak tahunan sah.     │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 4  │ Kunci Cadangan (Duplicate)  │ Kunci remote alarm utama dan anak kunci cadangan ke-2│
│    │                             │ diserahkan dan diuji fungsi buka-kunci pintunya.    │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 5  │ Buku Manual & Servis (Books)│ Buku pedoman pemilik asli dan buku panduan garansi/ │
│    │                             │ servis berkala tersedia di laci dashboard.          │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 6  │ Kotak P3K (First Aid Kit)   │ Kotak pertolongan pertama pada kecelakaan tersegel. │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 7  │ Bahan Bakar Cukup (Fuel)    │ Indikator bensin minimal 1/4 tangki saat serah terima│
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 8  │ Demonstrasi Fitur (Demo)    │ Petugas memandu konsumen cara pengoperasian head unit│
│    │                             │ layar sentuh, fitur keselamatan ADAS, & tombol transmisi.
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 9  │ Inspeksi Fisik Bodi Keliling│ Konsumen bersama petugas memeriksa seluruh sudut bodi│
│    │ (Physical Inspection)       │ dan memastikan mobil mulus tanpa baret baru.        │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 10 │ Tanda Tangan Sah Konsumen   │ Konsumen membubuhkan tanda tangan persetujuan BASTK │
│    │ (Customer Signature)        │ digital di layar tablet/ponsel petugas.             │
└────┴─────────────────────────────┴─────────────────────────────────────────────────────┘
```

---

## 4. Siklus Hidup Polis Garansi Dealer (Warranty Lifecycle Sequence)

```mermaid
flowchart TD
    A["Serah Terima Mobil Selesai di Modul 08 (BASTK Ditandatangani)"] --> B["SISTEM OTOMATIS AKTIFKAN POLIS GARANSI DEALER:\n• Kode Garansi Unik: WAR-YYYYMMDD-XXXX\n• Durasi: 12 Bulan ATAU 20.000 KM (Mana Tercapai Lebih Dulu)"]
    
    B --> C["Sertifikat Garansi Digital Diterbitkan\nTercatat di Tabel warranties (Status: ACTIVE)"]
    
    C --> D{"Pemilik Mobil Rutin Servis Berkala di Bengkel AutoMobil (Modul 07)?"}
    
    D -->|Tertib Servis Rutin| E["Garansi Tetap Berlaku Penuh (ACTIVE)\nJika Terjadi Malfungsi Mesin/Transmisi ➔ Klaim Servis Gratis!"]
    D -->|Mangkir Servis > 6 Bulan / Modifikasi Liar| F["Status Garansi Dialihkan Menjadi VOID (Gugur)"]
    
    E --> G["Masa Waktu 12 Bulan / 20.000 KM Terlampaui"]
    G --> H["Status Garansi Berakhir (EXPIRED) Secara Tertib"]
```

---

## 5. Otomatisasi Pengingat Servis Berkala & Pajak Kendaraan (Service Reminders Engine)

Untuk menjaga retensi konsumen dan memastikan syarat polis garansi tetap terjaga:
1. **Pengingat Servis Berkala (Periodic Maintenance Reminders):**  
   Diterbitkan otomatis berdasarkan proyeksi tanggal servis berkala:
   - Servis 1.000 KM (1 bulan pasca-penyerahan unit) – Pemeriksaan baut sasis & cek fluida awal.
   - Servis 10.000 KM (6 bulan pasca-penyerahan unit) – Ganti oli mesin & filter.
   - Servis 20.000 KM (12 bulan pasca-penyerahan unit) – Tune-up & rotasi ban.
2. **Pengiriman Notifikasi Cepat:**  
   Staf customer care dapat menekan tombol `[ Kirim Pengingat WhatsApp ]` (`AfterSalesController@markReminderSent`) yang mengirimkan pesan sapaan resmi dan menandai `is_sent = true`.

---

## 6. Skema Basis Data Relasional Purna Jual (3 Tabel MySQL & Arsitektur Eloquent)

Seluruh nama tabel, kolom, indeks, dan relasi menggunakan **100% Bahasa Inggris murni** sesuai pedoman `AGENTS.md`.

### 6.1 Definisi Tabel MySQL (DDL)

```sql
-- 1. Tabel Serah Terima Kendaraan (Vehicle Handovers / BASTK)
CREATE TABLE `vehicle_handovers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sales_order_id` BIGINT UNSIGNED NOT NULL UNIQUE,
  `vehicle_id` BIGINT UNSIGNED NOT NULL,
  `scheduled_date` DATETIME NOT NULL,
  `actual_handover_date` DATETIME NULL,
  `status` ENUM('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
  `checklist_document` LONGTEXT NULL,          -- JSON 10-titik butir pemeriksaan
  `customer_sign_url` VARCHAR(255) NULL,        -- Tanda tangan digital konsumen
  `notes` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_handovers_scheduled` (`scheduled_date`),
  INDEX `idx_handovers_status` (`status`),
  CONSTRAINT `fk_handovers_sales_order` FOREIGN KEY (`sales_order_id`) REFERENCES `sales_orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_handovers_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Polis Garansi Resmi (Warranties)
CREATE TABLE `warranties` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `vehicle_id` BIGINT UNSIGNED NOT NULL,
  `warranty_code` VARCHAR(50) NOT NULL UNIQUE, -- WAR-YYYYMMDD-XXXX
  `duration_months` INT NOT NULL DEFAULT 12,   -- 12 bulan
  `max_mileage` INT NOT NULL DEFAULT 20000,    -- 20.000 KM
  `start_date` DATETIME NOT NULL,
  `end_date` DATETIME NOT NULL,
  `status` ENUM('ACTIVE', 'EXPIRED', 'VOID') NOT NULL DEFAULT 'ACTIVE',
  `terms` TEXT NULL,                           -- Syarat & ketentuan cakupan garansi
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_warranties_vehicle` (`vehicle_id`),
  INDEX `idx_warranties_status` (`status`),
  CONSTRAINT `fk_warranties_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Pengingat Servis Rutin & Pajak (Service Reminders)
CREATE TABLE `service_reminders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `reminder_date` DATETIME NOT NULL,
  `service_mileage` INT NOT NULL DEFAULT 10000,
  `reminder_notes` TEXT NOT NULL,
  `is_sent` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_reminders_customer` (`customer_id`),
  INDEX `idx_reminders_date` (`reminder_date`),
  CONSTRAINT `fk_reminders_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 7. Implementasi Controller & Business Logic (AfterSalesController)

Backend controller `App\Http\Controllers\Api\AfterSalesController` mengelola seluruh alur kerja operasional:
- `summary()`: Menyediakan ringkasan telemetri purna jual (jumlah jadwal penyerahan mobil `SCHEDULED`, total garansi aktif `ACTIVE`, dan antrean pengingat servis yang belum terkirim).
- `getHandovers(Request $request)` & `getHandoverById(int $id)`: Mengambil antrean serah terima unit beserta relasi ke pesanan SPK, profil konsumen, dan data mobil fisik.
- `scheduleHandover(Request $request)`: Mendaftarkan jadwal serah terima baru terkait nomor SPK lunas.
- `completeHandover(Request $request, int $id)`: Menyimpan hasil 10-titik checklist BASTK dalam format JSON, menyimpan tanda tangan digital konsumen, dan mentransisikan status menjadi `COMPLETED`.
- `getWarranties(Request $request)` & `getWarrantyById(int $id)`: Menampilkan data polis garansi aktif yang melindungi armada konsumen.
- `getReminders(Request $request)`, `createReminder(Request $request)`, & `markReminderSent(int $id)`: Mengelola siklus pengingat servis rutin berkala dan pembaruan status `is_sent`.

---

## 8. Katalog Lengkap Endpoint REST API Backend Modul Purna Jual (Laravel Routes)

Seluruh rute didefinisikan dalam `routes/api.php` di bawah pengawasan autentikasi Sanctum:

| Metode | URL Endpoint | Autentikasi / Guard | Deskripsi & Fungsi Operasional |
| :--- | :--- | :--- | :--- |
| `GET`  | `/api/after-sales/summary` | Sanctum Auth | Ringkasan telemetri purna jual (total penyerahan terjadwal, garansi aktif, reminder). |
| `GET`  | `/api/after-sales/handovers` | Sanctum Auth | Mengambil daftar jadwal serah terima unit kendaraan (BASTK). |
| `GET`  | `/api/after-sales/handovers/{id}` | Sanctum Auth | Mengambil detail serah terima, rincian checklist BASTK, & tanda tangan. |
| `POST` | `/api/after-sales/handovers` | Sanctum Auth | Menjadwalkan tanggal serah terima mobil baru/bekas pesanan SPK. |
| `PATCH`| `/api/after-sales/handovers/{id}/complete` | Sanctum Auth | Menyelesaikan serah terima, verifikasi checklist 10-titik, & simpan BASTK. |
| `GET`  | `/api/after-sales/warranties` | Sanctum Auth | Mengambil daftar polis garansi aktif showroom (filter status). |
| `GET`  | `/api/after-sales/warranties/{id}` | Sanctum Auth | Mengambil rincian polis garansi resmi, masa berlaku bulan, & kilometer. |
| `GET`  | `/api/after-sales/reminders` | Sanctum Auth | Mengambil daftar antrean pengingat jadwal servis rutin berkala. |
| `POST` | `/api/after-sales/reminders` | Sanctum Auth | Menjadwalkan pengingat servis baru untuk pelanggan showroom. |
| `PATCH`| `/api/after-sales/reminders/{id}/send` | Sanctum Auth | Menandai pengingat servis telah terkirim via pesan WhatsApp/SMS. |

---

## 9. Spesifikasi Tampilan Antarmuka Pengguna (React 19, Handover Modal & Checklist Console)

Antarmuka dibangun dengan **React 19**, **TanStack Query**, dan **shadcn UI** pada komponen `resources/js/pages/dashboard/AfterSalesManagementPage.tsx`:

### 9.1 Ringkasan KPI Purna Jual (Metric Cards)
- **Serah Terima Terjadwal:** Total unit mobil yang siap diserahkan minggu ini.
- **Polis Garansi Aktif:** Total unit mobil konsumen yang berada dalam masa perlindungan dealer.
- **Pengingat Servis Tertunda:** Jumlah konsumen yang mendekati interval ganti oli / jatuh tempo pajak.

### 9.2 Manajemen Tab Operasional
1. **Tab Serah Terima BASTK (`handovers`):**  
   Menampilkan tabel serah terima unit, tombol `[ + Jadwalkan BASTK ]`, dan tombol aksi `[ Lengkapi Checklist BASTK ]`.
2. **Dialog Checklist 10-Titik BASTK:**  
   Modal interaktif yang memuat checkbox interaktif untuk 10 butir pemeriksaan kelengkapan fisik, input catatan penyerahan, dan tombol konfirmasi serah terima.
3. **Tab Polis Garansi (`warranties`):**  
   Menampilkan kode sertifikat garansi resmi, tanggal aktivasi, sisa hari aktif, batas kilometer, dan badge status (`ACTIVE`, `EXPIRED`, `VOID`).
4. **Tab Pengingat Servis (`reminders`):**  
   Daftar nama konsumen, estimasi odometer servis berikutnya, catatan keluhan awal, dan tombol hijau `[ Kirim Notifikasi WhatsApp ]`.

---

## 10. Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran Purna Jual)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   MATRIKS PEMISAHAN WEWENANG LAYANAN PURNA JUAL                        │
├──────────────────────────────┬──────────┬──────────┬──────────┬──────────┬─────────────┤
│ TINDAKAN OPERASIONAL         │DELIVERY  │ CUST_CARE│SERV_ADV  │AFTERSALE_M│ ADMIN/MGMT │
├──────────────────────────────┼──────────┼──────────┼──────────┼──────────┼─────────────┤
│ Jadwalkan Tanggal Serah Terim│    ✅    │    ✅    │    ❌    │    ✅    │     ✅      │
│ Submit 10-Titik Checklist BAST│   ✅    │    ❌    │    ❌    │    ✅    │     ✅      │
│ Tanda Tangan BASTK Digital   │    ✅    │    ❌    │    ❌    │    ❌    │ ✅(CUSTOMER)│
│ Pantau Polis Garansi Aktif   │    ❌    │    ✅    │    ✅    │    ✅    │     ✅      │
│ Terbitkan Pengingat Servis   │    ❌    │    ✅    │    ✅    │    ✅    │     ✅      │
│ Tandai Reminder Terkirim (WA)│    ❌    │    ✅    │    ❌    │    ✅    │     ✅      │
│ Pembatalan Polis Garansi (VOID│   ❌    │    ❌    │    ❌    │    ✅    │     ✅      │
└──────────────────────────────┴──────────┴──────────┴──────────┴──────────┴─────────────┘
```

---

## 11. Keterhubungan Lintas Modul (Jembatan dari Modul 04, 07 menuju Modul 02 & 05)

1. **Dari Modul 04 (Sales Order / SPK):** Menjadi pemicu otomatis penerbitan antrean jadwal serah terima kendaraan saat status pesanan mencapai `PAID` atau `READY_FOR_DELIVERY`.
2. **Menuju Modul 01 (Inventaris):** Penandatanganan BASTK mengakhiri status siklus hidup unit mobil fisik menjadi **`SOLD`**.
3. **Terikat dengan Modul 07 (Workshop & Bengkel):** Pelanggan yang menerima pengingat servis diarahkan untuk memesan *Work Order* di bengkel resmi dealer guna menjaga keabsahan garansi mesin.
4. **Menyuburkan Modul 02 (CRM):** Kepuasan purna jual menjaga relasi hangat antara showroom dengan pemilik mobil untuk peluang *repeat purchase* di masa depan.

---

## 12. Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)

| Butir Spesifikasi Proposal Akademik (`docs/Kelompok 1 - AutoMobil.pdf`) | Status Implementasi Nyata (AutoMobil IMS Fullstack Laravel) |
| :--- | :--- |
| **Bab 2.3.2 & 3.2:** Modul serah terima kendaraan, garansi purna jual, dan layanan konsumen dealer. | **TERPENUHI LENGKAP & DIEKSPANSI:** Diterapkan melalui `AfterSalesController`, model `VehicleHandover`, `Warranty`, `ServiceReminder`, tabel MySQL, dan antarmuka `AfterSalesManagementPage.tsx`. |
| **Bab 1.5:** Wewenang peran *Customer Care* dan *Delivery Officer*. | **TERPENUHI LENGKAP:** Pemisahan tegas antara tugas lapangan eksekusi penyerahan fisik mobil dengan pemantauan kepuasan purna jual & pengingat servis berkala. |
| **Peningkatan Rekayasa Bisnis Nyata:** Protokol 10-Titik Checklist BASTK & Pengingat Servis Digital. | **TERIMPLEMENTASI PENUH:** Verifikasi komprehensif kelengkapan berkas dan fisik mobil saat serah terima untuk mencegah perselisihan klaim pasca-pembelian. |

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 08 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), Deden (Database Lead), dan Tama (QA Engineer).*
