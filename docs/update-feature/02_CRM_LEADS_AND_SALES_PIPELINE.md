# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 02: CUSTOMER RELATIONSHIP MANAGEMENT (CRM), PROSPEK & SALES PIPELINE
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/02_CRM_LEADS_AND_SALES_PIPELINE.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Revisi Terakhir:** November 2026 – Versi 3.1 (Fullstack Laravel 11/12 Monolith Migration, Complete 5-Table Eloquent Schema & UU PDP Compliance Audit Engine)  
> **Target Environment:** Localhost Windows Development (MySQL `autodealer_laravel_db`, Laravel 11/12, PHP 8.5, Vite + React 19, Tailwind CSS, shadcn UI)  
> **Cakupan Bisnis:** Manajemen Prospek Multikanal (Online Web, Chat WhatsApp, Asisten AI Gemini, & Walk-In Showroom), Pipeline Penjualan 8 Tahap, Otomasi Round-Robin, Wishlist Matching ke Master Inventaris, serta Kepatuhan Privasi Data Pribadi (UU PDP No. 27/2022).  
> **Aktor & Peran Terlibat:** Sales Admin Digital (`CRM_DIGITAL_ADMIN`), Sales Lantai Showroom (`SALES`), Sales Lapangan / Fleet (`SALES_FIELD`), Supervisor Penjualan (`SALES_SUPERVISOR`), Manajer Penjualan (`SALES_MANAGER`), Administrator Sistem (`ADMIN`), dan Konsumen (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Sales sebagai Jembatan Showroom & Kepercayaan Konsumen](#1-filosofi-bisnis-sales-sebagai-jembatan-showroom--kepercayaan-konsumen)
2. [Struktur Navigasi Menu & 4 Submenu CRM (Laravel Monolith Architecture)](#2-struktur-navigasi-menu--4-submenu-crm-laravel-monolith-architecture)
3. [Dua Saluran Masuk Utama: Saluran Digital vs Tamu Showroom (Walk-In)](#3-dua-saluran-masuk-utama-saluran-digital-vs-tamu-showroom-walk-in)
4. [Fitur Sales Enablement: Mempermudah Sales Berbagi Info & Menumbuhkan Trust](#4-fitur-sales-enablement-mempermudah-sales-berbagi-info--menumbuhkan-trust)
5. [Mesin Pencocokan Otomatis Mobil Idaman (Wishlist-to-Inventory Auto-Matching)](#5-mesin-pencocokan-otomatis-mobil-idaman-wishlist-to-inventory-auto-matching)
6. [Siklus Hidup 8 Tahapan Pipeline Penjualan (State Machine & Lost Reasons)](#6-siklus-hidup-8-tahapan-pipeline-penjualan-state-machine--lost-reasons)
7. [Skema Basis Data Relasional CRM (5 Tabel MySQL & Arsitektur Eloquent)](#7-skema-basis-data-relasional-crm-5-tabel-mysql--arsitektur-eloquent)
8. [Tata Kelola Distribusi Prospek (Round-Robin & Anti Lead Snatching)](#8-tata-kelola-distribusi-prospek-round-robin--anti-lead-snatching)
9. [Katalog Lengkap Endpoint REST API Backend Modul CRM (Laravel Routes)](#9-katalog-lengkap-endpoint-rest-api-backend-modul-crm-laravel-routes)
10. [Spesifikasi Tampilan Antarmuka CRM (React 19, Kanban & Profil 360°)](#10-spesifikasi-tampilan-antarmuka-crm-react-19-kanban--profil-360)
11. [Keamanan Data, Kontrol Akses & Kepatuhan Privasi (UU PDP & Audit Logging)](#11-keamanan-data-kontrol-akses--kepatuhan-privasi-uu-pdp--audit-logging)
12. [Titik Temu ke Modul Berikutnya (Handoff to Test Drive & SPK Booking)](#12-titik-temu-ke-modul-berikutnya-handoff-to-test-drive--spk-booking)
13. [Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)](#13-audit-keselarasan-terhadap-dokumen-acuan-proposal-akademik-vs-implementasi-nyata)

---

## 1. Filosofi Bisnis: Sales sebagai Jembatan Showroom & Kepercayaan Konsumen

Pada **Modul 01 (Inventaris Fisik Mobil Showroom & Siklus Penerimaan Unit)**, sistem menjamin unit mobil yang masuk ke showroom telah teruji legalitasnya melalui audit berkas BPKB/STNK, diinspeksi secara ketat pada 150+ titik fisik lapangan, dan disetujui secara resmi oleh Manajer hingga berstatus **`AVAILABLE` (Siap Jual)**.

Namun, aset berharga ratusan juta rupiah yang dipajang di showroom tidak akan menjadi perputaran modal cair tanpa kerja profesional **Tim Sales**. Sales adalah ujung tombak dan duta kepercayaan showroom:
1. **Sales adalah Duta Kepercayaan (*Trust Ambassador*):** Membeli mobil (baru maupun bekas) adalah salah satu keputusan finansial terbesar bagi keluarga atau korporasi di Indonesia. Konsumen membutuhkan rasa aman, kejelasan sertifikasi inspeksi, riwayat servis, dan transparansi status pajak tahunan (PKB).
2. **Desain Berpusat pada Sales (*Sales-First Design*):** Sistem informasi dealer AutoMobil IMS membebaskan tenaga penjualan dari rutinitas birokrasi manual. Staf sales dapat membagikan spesifikasi unit, kalkulasi simulasi kredit, foto fisik baret/mulus, hingga konfirmasi jadwal uji kendara hanya dalam hitungan detik.
3. **Tertarik Bertanya Adalah Keuntungan Nyata Dealer:** Minat calon konsumen yang bertanya via situs web atau berkunjung langsung ke showroom merupakan aset prospek yang sangat bernilai tinggi. Sistem mencatat setiap riwayat pertanyaan agar tidak ada prospek potensial yang terbengkalai.

---

## 2. Struktur Navigasi Menu & 4 Submenu CRM (Laravel Monolith Architecture)

Mengadopsi pola arsitektur **Laravel Monolith Modern** yang menyatukan backend API Laravel 11/12 (`app/Http/Controllers/Api/CrmController.php`) dengan Single Page Application (SPA) React 19 (`resources/js/pages/dashboard/CrmPipelinePage.tsx`), navigasi modul CRM dikelompokkan ke dalam **4 Submenu Terintegrasi**:

```
[📂 PROSPEK & CRM] (Menu Sidebar Utama - DashboardLayout.tsx)
 │
 ├── 📊 1. Pipeline Prospek     (/dashboard/crm/pipeline)
 │         ↳ Controller : CrmController@getLeads, updatePipelineStatus, getPipelineSummary
 │         ↳ Komponen UI: resources/js/pages/dashboard/crm/PipelineTab.tsx
 │         ↳ Fungsi     : Papan Kanban interaktif 8 tahapan (LEAD s/d SOLD/LOST),
 │                        drag-and-drop status, filter cepat [Semua / Online / Walk-in],
 │                        dan tombol pendaftaran kilat tamu showroom (+ Tamu Showroom).
 │
 ├── 📥 2. Pesan Masuk          (/dashboard/crm/inquiries)
 │         ↳ Controller : CrmController@getInquiries, answerInquiry
 │         ↳ Komponen UI: resources/js/pages/dashboard/crm/InquiriesTab.tsx
 │         ↳ Fungsi     : Antrean pertanyaan calon konsumen yang masuk dari formulir web publik,
 │                        WhatsApp gateway, serta konsultasi Asisten AI Gemini Flash.
 │
 ├── 👥 3. Data Pelanggan       (/dashboard/crm/customers)
 │         ↳ Controller : CrmController@getCustomers, getCustomerById, createCustomer, createWishlist
 │         ↳ Komponen UI: resources/js/pages/dashboard/crm/CustomersTab.tsx
 │         ↳ Fungsi     : Direktori profil 360° konsumen, verifikasi NIK KTP, riwayat transaksi,
 │                        serta registrasi kriteria mobil idaman (Customer Wishlist).
 │
 └── 📅 4. Jadwal Kontak        (/dashboard/crm/activities)
           ↳ Controller : CrmController@getActivities, createFollowUp, completeFollowUp
           ↳ Komponen UI: resources/js/pages/dashboard/crm/ActivitiesTab.tsx
           ↳ Fungsi     : Kalender agenda kerja harian sales, reminder panggilan telepon (callback),
                          jadwal kunjungan showroom, dan komitmen penawaran harga.
```

---

## 3. Dua Saluran Masuk Utama: Saluran Digital vs Tamu Showroom (Walk-In)

Sistem AutoMobil IMS menyatukan dua kanal interaksi konsumen tanpa memecah database penjualan:

```mermaid
flowchart TD
    subgraph KANAL_DIGITAL["1. KANAL PROSPEK DIGITAL (ONLINE)"]
        D1["Pengunjung Website Publik / Iklan Digital"] --> D2["Kirim Formulir Inquiry Mobil Tertentu"]
        D3["Chatting dengan Asisten AI Gemini Flash"] --> D4["AI Mengarahkan ke Booking / Tanya Sales"]
        D5["Tombol WhatsApp Widget pada Katalog Mobil"] --> D6["Pesan Masuk ke Kotak Inquiries Dealer"]
        D2 --> D7["Tercatat di Tabel Inquiries (Source: ONLINE)"]
        D4 --> D7
        D6 --> D7
    end

    subgraph KANAL_OFFLINE["2. KANAL TAMU SHOWROOM (OFFLINE / WALK-IN)"]
        W1["Tamu Datang Langsung ke Showroom Fisik"] --> W2["Sales Lantai Menyapa & Buka Menu CRM"]
        W3["Klik Tombol '+ Tamu Showroom' (Quick Walk-In Modal)"] --> W4["Input Nama, Nomor WhatsApp, & Mobil yang Dilihat"]
        W4 --> W5["Tercatat Langsung di Leads (Source: WALK_IN, Status: CONTACTED)"]
    end

    D7 --> DISP["DISPOSISI PROSPEK (CRM Lead Service)"]
    W5 --> DISP

    DISP -->|Penugasan Otomatis| RR["Algoritma Round-Robin (Beban Kerja Sales Paling Sedikit)"]
    DISP -->|Penugasan Manual| SPV["Disposisi oleh Supervisor / Admin CRM"]
    
    RR --> KANBAN["PAPAN KANBAN PIPELINE PENJUALAN (Modul 02 CRM)"]
    SPV --> KANBAN
```

---

## 4. Fitur Sales Enablement: Mempermudah Sales Berbagi Info & Menumbuhkan Trust

Sistem melengkapi tenaga pemasar (*Sales Force*) dengan kemampuan berbagi informasi berintegritas tinggi secara instan:
1. **Lembar Spek Digital (One-Click Spec Sheet):** Sales dapat membangkitkan ringkasan spesifikasi mobil lengkap dengan foto beresolusi tinggi, hasil skor inspeksi fisik 150 titik, dan QR Code verifikasi legalitas unit untuk dikirim ke WhatsApp calon pembeli.
2. **Kalkulator Simulasi Kredit Terintegrasi:** Sales dapat menghitung estimasi uang muka (DP), tenor 12–60 bulan, dan cicilan bulanan secara riil menggunakan parameter suku bunga aktual sebelum mengajukan penawaran harga (*Quotation*).
3. **Penyembunyian Nomor Telepon (Phone Number Masking):** Demi mematuhi UU PDP, nomor kontak ditampilkan dengan format sensor (contoh: `0812****5678`) pada daftar tabel umum. Sales dapat mengklik tombol "Tampilkan Kontak Asli" yang secara otomatis dicatat ke dalam buku log audit (`AuditLog`).

---

## 5. Mesin Pencocokan Otomatis Mobil Idaman (Wishlist-to-Inventory Auto-Matching)

Ketika calon pembeli mencari unit mobil dengan kriteria tertentu (misal: *Toyota Innova Zenix Hybrid warna Putih tahun >= 2023 dengan anggaran maksimal Rp 450.000.000*), namun unit tersebut belum tersedia di showroom:
1. Staf sales mencatat preferensi tersebut ke tabel `customer_wishlists`.
2. Service `CrmLeadService::matchWishlistVehicles()` secara otomatis mengevaluasi unit inventaris baru yang berstatus `AVAILABLE` (hasil persetujuan Modul 01).
3. Bila ditemukan unit yang cocok (*match*), sistem menandai `is_matched = true`, mengaitkan `matched_vehicle_id`, dan mengirimkan sinyal notifikasi kepada sales penanggung jawab untuk segera menghubungi konsumen.

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Calon Konsumen
    actor Sales as Staf Sales
    participant CRM as CrmLeadService (Laravel)
    participant DB as MySQL Database
    participant Inv as Modul 01 Inventaris

    Customer->>Sales: Mencari mobil spesifik yang belum tersedia
    Sales->>CRM: Simpan data kriteria ke CustomerWishlist
    CRM->>DB: INSERT customer_wishlists (desired_brand, max_budget, is_matched=false)
    Note over Inv,DB: Beberapa hari kemudian: Unit baru di-approve di Modul 01 (Status AVAILABLE)
    Inv->>CRM: Event / Batch Trigger matchWishlistVehicles()
    CRM->>DB: Query Vehicle WHERE status='AVAILABLE' AND brand=desired_brand AND price<=max_budget
    DB-->>CRM: Unit cocok ditemukan (Vehicle #42)
    CRM->>DB: UPDATE customer_wishlists SET is_matched=true, matched_vehicle_id=42
    CRM-->>Sales: Notifikasi: "Unit idaman Customer Budi telah tiba di showroom!"
    Sales->>Customer: Hubungi via WhatsApp untuk jadwalkan Test Drive
```

---

## 6. Siklus Hidup 8 Tahapan Pipeline Penjualan (State Machine & Lost Reasons)

Pipeline CRM AutoMobil IMS mengadopsi 8 tahapan terstruktur yang menjaga akuntabilitas setiap calon konsumen:

```mermaid
stateDiagram-v2
    [*] --> LEAD : Prospek Baru Masuk (Web / AI / Kontak Awal)
    
    LEAD --> INQUIRY : Konsumen Menanyakan Unit Spesifik
    LEAD --> CONTACTED : Sales Melakukan Kontak Pertama (Chat WA / Telepon)
    
    INQUIRY --> CONTACTED : Pertanyaan Dijawab oleh Sales / Admin
    
    CONTACTED --> INTERESTED : Konsumen Merespons Positif (Ingin Cek Unit / Test Drive)
    CONTACTED --> LOST : Tidak Ada Respon / Tidak Minat
    
    INTERESTED --> NEGOTIATION : Pembahasan Harga Final, Simulasi Kredit & Trade-In
    INTERESTED --> LOST : Batal Datang / Menunda Pembelian
    
    NEGOTIATION --> BOOKING : Konsumen Membayar Booking Fee (Unit Mobil Terkunci RESERVED)
    NEGOTIATION --> LOST : Harga Tidak Sepakat / Kredit Ditolak
    
    BOOKING --> SOLD : Pelunasan Selesai (Unit Mobil Berstatus SOLD)
    BOOKING --> LOST : Pembatalan Booking (Unit Kembali AVAILABLE)
    
    SOLD --> [*]
    LOST --> [*]
```

### 6.1 Daftar Alasan Pembatalan Wajib (*Lead Lost Reasons*)
Jika status prospek dialihkan ke tahapan `LOST`, staf sales diwajibkan memilih salah satu alasan terstandarisasi untuk analitik manajemen:
- `PRICE_TOO_HIGH` : Harga penawaran dirasa terlalu mahal / negosiasi diskon tidak mencapai titik temu.
- `BOUGHT_OTHER_DEALER` : Konsumen memutuskan membeli unit di showroom atau dealer kompetitor.
- `LEASING_REJECTED` : Pengajuan fasilitas pembiayaan kredit ditolak oleh pihak leasing mitra.
- `UNRESPONSIVE_COLD` : Konsumen tidak merespons setelah dihubungi minimal 3 kali melalui berbagai kanal.
- `POSTPONED_PURCHASE` : Konsumen menunda rencana pembelian kendaraan bermotor.
- `DESIRED_UNIT_SOLD_OUT` : Unit kendaraan yang diincar telah terjual ke pembeli lain terlebih dahulu.

---

## 7. Skema Basis Data Relasional CRM (5 Tabel MySQL & Arsitektur Eloquent)

Seluruh tabel, kolom, indeks, dan relasi menggunakan **100% Bahasa Inggris murni** sesuai standar konstitusi `AGENTS.md`.

### 7.1 Definisi Tabel MySQL (DDL)

```sql
-- 1. Tabel Profil Induk Pelanggan
CREATE TABLE `customers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NULL,
  `identity_number` VARCHAR(50) NULL UNIQUE, -- NIK KTP / NPWP
  `full_name` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(30) NOT NULL,              -- Nomor WhatsApp Utama
  `email` VARCHAR(191) NULL,
  `address` TEXT NULL,
  `city` VARCHAR(100) NULL,
  `occupation` VARCHAR(100) NULL,            -- Pekerjaan (data kelayakan leasing)
  `classification` ENUM('INDIVIDUAL_REGULAR', 'INDIVIDUAL_VIP', 'CORPORATE') NOT NULL DEFAULT 'INDIVIDUAL_REGULAR',
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_customers_phone` (`phone`),
  INDEX `idx_customers_identity` (`identity_number`),
  CONSTRAINT `fk_customers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Prospek & Pipeline Penjualan
CREATE TABLE `leads` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `lead_code` VARCHAR(50) NOT NULL UNIQUE,   -- Contoh: LD-20261103-1234
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `assigned_sales_id` BIGINT UNSIGNED NULL,
  `interested_vehicle_id` BIGINT UNSIGNED NULL,
  `source` ENUM('WALK_IN', 'WEBSITE_CATALOG', 'AI_GEMINI_CHAT', 'WHATSAPP_INQUIRY', 'EXHIBITION', 'REFERRAL') NOT NULL DEFAULT 'WEBSITE_CATALOG',
  `status` ENUM('LEAD', 'INQUIRY', 'CONTACTED', 'INTERESTED', 'NEGOTIATION', 'BOOKING', 'SOLD', 'LOST') NOT NULL DEFAULT 'LEAD',
  `priority_score` TINYINT NOT NULL DEFAULT 1, -- 1: Cold, 2: Warm, 3: Hot Deal
  `budget_range` DECIMAL(15, 2) NULL,
  `notes` TEXT NULL,
  `lost_reason` VARCHAR(50) NULL,
  `lost_reason_details` VARCHAR(255) NULL,
  `lost_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_leads_status` (`status`),
  INDEX `idx_leads_source` (`source`),
  INDEX `idx_leads_sales` (`assigned_sales_id`),
  INDEX `idx_leads_customer` (`customer_id`),
  CONSTRAINT `fk_leads_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_leads_sales` FOREIGN KEY (`assigned_sales_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_leads_vehicle` FOREIGN KEY (`interested_vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Catatan Pertanyaan Konsumen Masuk (Inquiries)
CREATE TABLE `inquiries` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `lead_id` BIGINT UNSIGNED NOT NULL,
  `subject` VARCHAR(150) NOT NULL,
  `inquiry_notes` TEXT NOT NULL,
  `source` VARCHAR(50) NOT NULL DEFAULT 'WEBSITE',
  `is_answered` TINYINT(1) NOT NULL DEFAULT 0,
  `answered_at` TIMESTAMP NULL,
  `answered_by_id` BIGINT UNSIGNED NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_inquiries_lead` (`lead_id`),
  CONSTRAINT `fk_inquiries_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_inquiries_answered_by` FOREIGN KEY (`answered_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel Agenda Tindak Lanjut & Log Kontak Sales (Follow-Ups)
CREATE TABLE `follow_ups` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `lead_id` BIGINT UNSIGNED NOT NULL,
  `sales_staff_id` BIGINT UNSIGNED NOT NULL,
  `method` ENUM('WHATSAPP_CHAT', 'PHONE_CALL', 'SHOWROOM_VISIT', 'TEST_DRIVE_SESSION', 'EMAIL') NOT NULL DEFAULT 'WHATSAPP_CHAT',
  `scheduled_date` TIMESTAMP NOT NULL,
  `actual_date` TIMESTAMP NULL,
  `notes` TEXT NOT NULL,
  `outcome_status` VARCHAR(50) NULL,
  `is_completed` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_followups_lead` (`lead_id`),
  INDEX `idx_followups_sales` (`sales_staff_id`),
  CONSTRAINT `fk_followups_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_followups_sales` FOREIGN KEY (`sales_staff_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel Preferensi Mobil Idaman Konsumen (Wishlist)
CREATE TABLE `customer_wishlists` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `desired_brand_id` BIGINT UNSIGNED NULL,
  `desired_model_id` BIGINT UNSIGNED NULL,
  `desired_year_min` INT NULL,
  `desired_year_max` INT NULL,
  `desired_color` VARCHAR(50) NULL,
  `desired_transmission` VARCHAR(30) NULL,
  `max_budget` DECIMAL(15, 2) NULL,
  `is_matched` TINYINT(1) NOT NULL DEFAULT 0,
  `matched_vehicle_id` BIGINT UNSIGNED NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_wishlists_customer` (`customer_id`),
  CONSTRAINT `fk_wishlists_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_wishlists_brand` FOREIGN KEY (`desired_brand_id`) REFERENCES `brands` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_wishlists_model` FOREIGN KEY (`desired_model_id`) REFERENCES `vehicle_models` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_wishlists_vehicle` FOREIGN KEY (`matched_vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 7.2 Implementasi Eloquent Models (`app/Models/`)

```php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Model Induk Pelanggan (Customer Profile 360).
 */
class Customer extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'identity_number',
        'full_name',
        'phone',
        'email',
        'address',
        'city',
        'occupation',
        'classification',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class, 'customer_id');
    }

    public function testDrives(): HasMany
    {
        return $this->hasMany(TestDrive::class, 'customer_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'customer_id');
    }

    public function salesOrders(): HasMany
    {
        return $this->hasMany(SalesOrder::class, 'customer_id');
    }

    public function wishlists(): HasMany
    {
        return $this->hasMany(CustomerWishlist::class, 'customer_id');
    }
}
```

```php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Model Prospek & Pipeline Penjualan (Lead Pipeline).
 */
class Lead extends Model
{
    use HasFactory;

    protected $fillable = [
        'lead_code',
        'customer_id',
        'assigned_sales_id',
        'interested_vehicle_id',
        'source',
        'status',
        'priority_score',
        'budget_range',
        'notes',
        'lost_reason',
        'lost_reason_details',
        'lost_at',
    ];

    protected $casts = [
        'priority_score' => 'integer',
        'budget_range' => 'decimal:2',
        'lost_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function assignedSales(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_sales_id');
    }

    public function interestedVehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'interested_vehicle_id');
    }

    public function inquiries(): HasMany
    {
        return $this->hasMany(Inquiry::class, 'lead_id');
    }

    public function followUps(): HasMany
    {
        return $this->hasMany(FollowUp::class, 'lead_id');
    }

    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class, 'lead_id');
    }
}
```

---

## 8. Tata Kelola Distribusi Prospek (Round-Robin & Anti Lead Snatching)

Untuk mencegah konflik perebutan komisi di internal tenaga pemasar (*lead poaching / snatching*), sistem menerapkan aturan distribusi ketat melalui service `CrmLeadService`:
1. **Penugasan Adil Bergilir (Round-Robin Assignment):**  
   Ketika prospek online baru masuk tanpa referensi sales tertentu, fungsi `roundRobinAssign(int $leadId)` secara otomatis memilih staf Sales aktif yang memiliki jumlah prospek berjalan paling sedikit (`min(assigned_leads_count)`).
2. **Isolasi Kepemilikan Data Prospek (Object-Level Authorization):**  
   Pada controller `CrmController@getLeads`:
   ```php
   $user = $request->user();
   if ($user && $user->role === 'SALES') {
       $query->where('assigned_sales_id', $user->id);
   }
   ```
   Staf sales hanya dapat melihat dan menindaklanjuti calon konsumen yang didelegasikan secara resmi kepadanya. Supervisor dan Manajer berwenang memantau seluruh prospek tim.

---

## 9. Katalog Lengkap Endpoint REST API Backend Modul CRM (Laravel Routes)

Seluruh rute API didefinisikan dalam file `routes/api.php` dan ditangani secara penuh oleh `App\Http\Controllers\Api\CrmController`:

| Metode | URL Endpoint | Autentikasi / Guard | Deskripsi & Fungsi Operasional |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/crm/inquiries` | Public (Tanpa Login) | Pendaftaran formulir pesan minat dari katalog website atau AI Gemini. |
| `GET`  | `/api/crm/pipeline-summary` | Sanctum Auth | Mengambil agregasi statistik total prospek per kolom status pipeline. |
| `GET`  | `/api/crm/leads` | Sanctum Auth | Daftar prospek terfilter (status, sumber, sales penanggung jawab, pencarian). |
| `GET`  | `/api/crm/leads/{id}` | Sanctum Auth | Mengambil rincian profil prospek, riwayat interaksi, follow-up, & penawaran harga. |
| `POST` | `/api/crm/leads` | Sanctum Auth | Pendaftaran prospek baru secara manual oleh staf kantor. |
| `POST` | `/api/crm/leads/walk-in` | Sanctum Auth | Registrasi kilat tamu showroom langsung (+ Tamu Showroom modal 30 detik). |
| `PATCH`| `/api/crm/leads/{id}/pipeline-status` | Sanctum Auth | Memindahkan tahapan prospek pada Kanban (LEAD s/d SOLD/LOST). |
| `PATCH`| `/api/crm/leads/{id}/assign` | Supervisor, Admin | Menugaskan prospek secara manual ke tenaga penjualan terpilih. |
| `POST` | `/api/crm/leads/{id}/round-robin` | Supervisor, Admin | Menjalankan algoritma penugasan otomatis bergilir ke sales dengan beban terendah. |
| `POST` | `/api/crm/leads/{id}/reveal-contact` | Sanctum Auth | Mengungkap nomor kontak asli dan mencatat log audit sesuai mandat UU PDP. |
| `POST` | `/api/crm/leads/{id}/follow-ups` | Sanctum Auth | Mencatat rencana atau hasil interaksi kontak (WA, telepon, kunjungan). |
| `PATCH`| `/api/crm/follow-ups/{id}/complete` | Sanctum Auth | Menandai agenda aktivitas follow-up telah berhasil dilaksanakan. |
| `GET`  | `/api/crm/inquiries` | Sanctum Auth | Mengambil daftar pertanyaan digital yang masuk dari publik. |
| `PATCH`| `/api/crm/inquiries/{id}/answer` | Sanctum Auth | Menandai pesan masuk telah dijawab oleh sales dan mendisposisikan ke lead. |
| `GET`  | `/api/crm/activities` | Sanctum Auth | Kalender agenda kerja harian sales untuk panggilan telepon dan temu janji. |
| `GET`  | `/api/crm/customers` | Sanctum Auth | Direktori daftar seluruh konsumen terdaftar dengan pencarian NIK & telepon. |
| `GET`  | `/api/crm/customers/{id}` | Sanctum Auth | Mengambil riwayat profil 360° konsumen beserta mobil yang dimiliki. |
| `POST` | `/api/crm/customers` | Sanctum Auth | Menambahkan profil data induk pelanggan baru. |
| `PATCH`| `/api/crm/customers/{id}` | Sanctum Auth | Memperbarui data identitas domisili atau nomor telepon pelanggan. |
| `POST` | `/api/crm/customers/{id}/wishlist` | Sanctum Auth | Mendaftarkan kriteria mobil idaman konsumen ke tabel `customer_wishlists`. |
| `GET`  | `/api/crm/wishlists/matches` | Sanctum Auth | Mengambil daftar mobil idaman konsumen yang cocok dengan stok inventaris aktif. |

---

## 10. Spesifikasi Tampilan Antarmuka CRM (React 19, Kanban & Profil 360°)

Komponen frontend dibangun menggunakan **React 19**, **Tailwind CSS**, dan antarmuka komponen **shadcn UI** yang terpusat pada path:  
`resources/js/pages/dashboard/CrmPipelinePage.tsx` dan subkomponen di direktori `resources/js/pages/dashboard/crm/`:

### 10.1 Papan Kanban Pipeline Prospek (`PipelineTab.tsx`)
- **Header & Filter:** Tab filter cepat `[Semua]`, `[Online]`, `[Walk-in]` dan tombol hijau `[+ Tamu Showroom]`.
- **Kanban Columns (8 Kolom):** Tiap kolom memuat ringkasan jumlah prospek dan total nilai estimasi peluang penjualan.
- **Lead Card Component:**
  - Menampilkan nama konsumen, klasifikasi (`VIP` / `Regular`), dan label sumber kanal.
  - Kartu thumbnail mobil idaman (foto fisik riil dari Modul 01, Merek, Model, Tahun).
  - Skor prioritas (ikon bintang / badge warna) dan tanggal janji temu berikutnya.
  - Tombol WhatsApp instan dengan pesan sapaan otomatis.
  - Dukungan drag-and-drop antar-kolom; saat digeser ke `LOST`, muncul modal wajib pengisian alasan pembatalan.

### 10.2 Antrean Pesan Masuk Digital (`InquiriesTab.tsx`)
- Menampilkan pesan masuk belum terjawab dari website publik dan AI Gemini Flash.
- Tombol satu-klik `[Jawab via WhatsApp]` yang membuka obrolan langsung dan memindahkan status pesan menjadi `is_answered = true`.

### 10.3 Direktori Profil 360° Konsumen (`CustomersTab.tsx`)
- Menampilkan data identitas lengkap, histori kepemilikan mobil yang dibeli dari showroom, riwayat servis bengkel, dan tombol `[+ Tambah Wishlist Mobil]`.

### 10.4 Kalender Agenda & Aktivitas Sales (`ActivitiesTab.tsx`)
- Kalender harian/mingguan yang mengelompokkan rencana kontak (*scheduled follow-ups*) berdasarkan jam dan prioritas prospek.

---

## 11. Keamanan Data, Kontrol Akses & Kepatuhan Privasi (UU PDP & Audit Logging)

Sebagai respons terhadap mandat **Undang-Undang Perlindungan Data Pribadi (UU No. 27 Tahun 2022)** di Indonesia:
1. **Audit Logging Buka Kontak Pribadi (`AuditLog`):**  
   Setiap kali staf sales mengklik tombol *Reveal Phone Number* pada rute `/api/crm/leads/{id}/reveal-contact`, backend mengeksekusi:
   ```php
   AuditLog::create([
       'user_id' => $currentUser->id,
       'action' => 'VIEW_CUSTOMER_PHONE',
       'module' => 'CRM_PDP',
       'record_id' => $leadId,
       'payload' => json_encode([
           'customerId' => $lead->customer_id,
           'customerName' => $lead->customer?->full_name,
       ]),
       'ip_address' => request()->ip(),
   ]);
   ```
   Tindakan ini memastikan seluruh akses ke data pribadi terekam permanen (*tamper-evident*).
2. **Pencegahan Kebocoran Data Massal:**  
   Pencabutan hak ekspor data (CSV/Excel) bagi staf penjualan biasa. Ekspor data hanya dapat dieksekusi oleh Administrator atau Sales Manager melalui controller `ReportsController@exportCsv`.

---

## 12. Titik Temu ke Modul Berikutnya (Handoff to Test Drive & SPK Booking)

Saat prospek menunjukkan minat serius pada unit inventaris showroom:
1. **Handoff ke Modul 03 (Test Drive Management):**  
   Staf sales dapat menjadwalkan uji kendara langsung dari kartu prospek. Sistem memvalidasi ketersediaan armada mobil di Modul 01 dan menegakkan jeda buffer minimal 2 jam (Invariant `TC-DRV-01`).
2. **Handoff ke Modul 04 (Sales Order, SPK & Booking):**  
   Ketika tercapai kesepakatan harga di tahapan `NEGOTIATION`, sales menekan tombol *Booking Unit*. Konsumen menyetorkan tanda jadi, dan secara atomik unit mobil di Modul 01 terkunci menjadi `RESERVED` dengan Pessimistic Locking `lockForUpdate()` (Invariant `TC-INV-01 & TC-INV-02`).

---

## 13. Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)

| Butir Spesifikasi Proposal Akademik (`docs/Kelompok 1 - AutoMobil.pdf`) | Status Implementasi Nyata (AutoMobil IMS Fullstack Laravel) |
| :--- | :--- |
| **Bab 2.3.3 & 3.3:** Modul CRM dengan fungsi customer profile, lead registration, inquiry, follow-up, & pipeline tracking. | **TERPENUHI LENGKAP & DIEKSPANSI:** Diterapkan melalui controller `CrmController`, service `CrmLeadService`, tabel Eloquent `customers`, `leads`, `inquiries`, `follow_ups`, serta Papan Kanban React 19 interaktif. |
| **Bab 1.5:** Hak akses pengguna *Sales* dan *Sales Manager*. | **TERPENUHI LENGKAP:** Dibatasi ketat dengan Middleware `role:SALES,SALES_MANAGER,ADMIN` dan isolasi data per staf penjualan guna mencegah perebutan prospek. |
| **Ekspansi Kebutuhan Showroom Nyata:** Pendaftaran kilat tamu langsung showroom (*Quick Walk-In*), Wishlist Auto-Matching, dan Kepatuhan UU PDP 2022. | **TERIMPLEMENTASI PENUH:** Fitur modal 30 detik untuk tamu lantai showroom, pencocokan stok mobil otomatis, serta pencatatan audit log pembukaan nomor kontak pribadi. |

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 02 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), Deden (Database Lead), dan Surya (Security Architect).*
