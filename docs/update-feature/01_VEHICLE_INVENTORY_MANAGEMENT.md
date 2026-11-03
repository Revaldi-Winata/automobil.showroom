# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 01: MANAJEMEN INVENTARIS FISIK MOBIL SHOWROOM & SIKLUS PENERIMAAN UNIT (INBOUND PROCUREMENT & INSPECTION PIPELINE)
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/01_VEHICLE_INVENTORY_MANAGEMENT.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Revisi Terakhir:** November 2026 – Versi 3.1 (Fullstack Laravel 11/12 Monolith Migration, Complete 11-Table Eloquent Schema & Multi-Module Cross-Cutting Synthesis)  
> **Target Environment:** Localhost Windows Development (MySQL `autodealer_laravel_db`, Laravel 11/12, PHP 8.5, Vite + React 19, Tailwind CSS, shadcn UI)  
> **Cakupan Bisnis:** Showroom Multi-Brand (Unit Baru ATPM, Mobil Bekas / Used Buy-In, Tukar Tambah / Trade-In, & Konsinyasi)  
> **Aktor & Peran Terlibat:** Staf Administrasi Logistik Kantor (`INVENTORY_STAFF - Office`), Tim Inspektor Lapangan (`INVENTORY_STAFF - Inspector`), Pengendali Armada Parkir (`INVENTORY_STAFF - Yard`), Manajer Operasional & Sales (`ADMIN`, `SALES_MANAGER`, `MANAGEMENT`), Tim Penjualan (`SALES`), dan Konsumen (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis Showroom Nyata: "Strict Staging Gate & Separation of Duty"](#1-filosofi-bisnis-showroom-nyata-strict-staging-gate--separation-of-duty)
2. [Struktur Navigasi Menu & 5 Submenu Dashboard (Laravel Monolith Architecture)](#2-struktur-navigasi-menu--5-submenu-dashboard-laravel-monolith-architecture)
3. [Diferensiasi Tiga Jalur Pengadaan Unit (Procurement Sourcing Channels)](#3-diferensiasi-tiga-jalur-pengadaan-unit-procurement-sourcing-channels)
4. [Tata Kelola Verifikasi Administrasi Ganda (Two-Stage Administrative Verification)](#4-tata-kelola-verifikasi-administrasi-ganda-two-stage-administrative-verification)
5. [Alur Kolaborasi Lapangan vs Kantor (Two-Man Rule Operational Sequence)](#5-alur-kolaborasi-lapangan-vs-kantor-two-man-rule-operational-sequence)
6. [Mesin Status Siklus Hidup (11-Stage Staging & 4-Stage Vehicle State Machine)](#6-mesin-status-siklus-hidup-11-stage-staging--4-stage-vehicle-state-machine)
7. [Skema Basis Data Relasional Terintegrasi (11 Tabel MySQL & Arsitektur Eloquent)](#7-skema-basis-data-relasional-terintegrasi-11-tabel-mysql--arsitektur-eloquent)
8. [Katalog Lengkap Endpoint REST API Backend Modul Inventaris (Laravel Routes)](#8-katalog-lengkap-endpoint-rest-api-backend-modul-inventaris-laravel-routes)
9. [Spesifikasi Antarmuka: Full-Page Multi-Step Intake Wizard & Inspection Console](#9-spesifikasi-antarmuka-full-page-multi-step-intake-wizard--inspection-console)
10. [Standar Unggah Berkas & Bukti Fisik Lapangan (8 Sudut Foto, Lembar Kertas & Cacat)](#10-standar-unggah-berkas--bukti-fisik-lapangan-8-sudut-foto-lembar-kertas--cacat)
11. [Atribut Data Kritis Pasar Otomotif Indonesia (PKB, Ganjil-Genap, BPKB, Odometer)](#11-atribut-data-kritis-pasar-otomotif-indonesia-pkb-ganjil-genap-bpkb-odometer)
12. [Matriks Invariant Bisnis Kritis & Integritas Transaksi Atomik](#12-matriks-invariant-bisnis-kritis--integritas-transaksi-atomik)
13. [Rekonstruksi Arsitektur Peran & Matriks Pemisahan Wewenang (RBAC Governance)](#13-rekonstruksi-arsitektur-peran--matriks-pemisahan-wewenang-rbac-governance)
14. [Operasional Lanjutan Showroom (Yard Movement, Aging Stock Policy & QR Spec Sheet)](#14-operasional-lanjutan-showroom-yard-movement-aging-stock-policy--qr-spec-sheet)
15. [Peran & Interaksi Tim Sales terhadap Data Inventaris (Sales Touchpoints & State Mutation)](#15-peran--interaksi-tim-sales-terhadap-data-inventaris-sales-touchpoints--state-mutation)
16. [Peta Integrasi Komprehensif Lintas Modul (Sintesis Lengkap Modul 01 dengan Modul 02 s/d 10)](#16-peta-integrasi-komprehensif-lintas-modul-sintesis-lengkap-modul-01-dengan-modul-02-sd-10)
17. [Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)](#17-audit-keselarasan-terhadap-dokumen-acuan-proposal-akademik-vs-implementasi-nyata)
18. [Catatan Kualitas Rekayasa & Verifikasi Pengujian Otomatis (Quality Gate)](#18-catatan-kualitas-rekayasa--verifikasi-pengujian-otomatis-quality-gate)

---

## 1. Filosofi Bisnis Showroom Nyata: "Strict Staging Gate & Separation of Duty"

Pada operasional showroom mobil profesional di Indonesia (baik dealer mobil baru resmi ATPM maupun bursa mobil bekas premium), **menambahkan unit mobil bukanlah sekadar aksi entri data sederhana: klik modal popup $\rightarrow$ ketik nama mobil $\rightarrow$ langsung tayang di katalog siap jual**.

Kendaraan bermotor adalah aset modal likuid bernilai tinggi (Rp 150.000.000 hingga miliaran rupiah per unit) yang sarat dengan **risiko legalitas hukum perdata dan pidana, risiko penipuan (fraud), serta risiko depresiasi aset fisik**:
- **Cacat Logistik Towing:** Mobil baru yang diangkut menggunakan truk towing antar-kota seringkali mengalami baret pada apron bawah, penyok di bumper saat bongkar muat (*unloading*), atau kekurangan kelengkapan kunci serep dan dongkrak.
- **Masalah Hukum Mobil Bekas (*Used Car Sourcing*):** Pembelian unit langsung dari masyarakat (*direct buy-in*) atau hasil tukar tambah berisiko berstatus unit blokir tilang elektronik (ETLE), tunggakan pajak progresif tahunan (PKB) bernilai puluhan juta rupiah, sengketa fidusia leasing, hingga indikasi pemalsuan nomor rangka (VIN) atau nomor mesin tempelan (*ketokan palsu / mobil bodong*).
- **Konflik Internal Penjualan (*Sales Chaos*):** Membiarkan tenaga penjualan sembarangan mengedit data fisik atau status unit membuka peluang manipulasi harga modal beli (*purchase cost*), diskon liar, atau penawaran unit yang sebenarnya belum laik jalan.

### Prinsip Solusi Sistem: "Strict Staging Gate & Two-Man Rule"
Sistem AutoMobil IMS menerapkan gerbang isolasi bertingkat yang ketat. **Dilarang keras memasukkan data langsung ke tabel master aktif (`Vehicle` berstatus `AVAILABLE`) tanpa melalui gerbang staging antrean pengadaan (`VehicleInboundProcurement`)**:

$$\text{Pra-Administrasi Kantor (DO/BPKB)} \longrightarrow \text{Penjadwalan Logistik Towing} \longrightarrow \text{Inspeksi Fisik Lapangan 150 Titik} \longrightarrow \text{Pasca-Administrasi (Fisik vs Berkas)} \longrightarrow \text{Approval Gate Manajer} \longrightarrow \text{Stok Aktif Showroom (AVAILABLE)}$$

Setiap langkah tercatat dalam buku audit transaksi (*AuditLog* & *VehicleStatusHistory*) yang tidak dapat dihapus (*tamper-proof*).

---

## 2. Struktur Navigasi Menu & 5 Submenu Dashboard (Laravel Monolith Architecture)

Mengadopsi pola arsitektur **Laravel Monolith Modern** yang menyatukan backend API Laravel 11/12 (`app/Http/Controllers/Api/`) dengan Single Page Application (SPA) React 19 (`resources/js/`), navigasi modul inventaris disusun dalam **5 Submenu Terstruktur** dengan penamaan yang lugas, profesional, dan bebas dari istilah berbelit (*anti over-engineering*):

```
[📂 INVENTARIS MOBIL] (Menu Utama Sidebar - DashboardLayout.tsx)
 │
 ├── 📊 1. Stok Mobil           (/dashboard/inventory/stock)
 │         ↳ Controller : VehiclesController@index, show, updateStatus
 │         ↳ Komponen UI: resources/js/pages/dashboard/inventory/StockPage.tsx -> FleetTab.tsx
 │         ↳ Fungsi     : Monitoring armada aktif showroom (AVAILABLE, RESERVED, SOLD, INACTIVE),
 │                        telemetri umur stok (Aging Days), filter Ganjil/Genap, dan pencarian VIN/Nopol.
 │
 ├── 📋 2. Pengadaan Unit       (/dashboard/inventory/procurement)
 │         ↳ Controller : ProcurementsController@index, store, show
 │         ↳ Komponen UI: resources/js/pages/dashboard/inventory/ProcurementPage.tsx -> ProcurementsTab.tsx
 │                        + NewProcurementPage.tsx (Full-Page 4-Step Intake Wizard)
 │         ↳ Fungsi     : Ruang kerja Staf Administrasi Kantor. Mendaftarkan DO baru, intake used buy-in,
 │                        pencatatan ekspedisi towing, dan verifikasi berkas awal (Stage 1 Pre-Arrival).
 │
 ├── 🔍 3. Inspeksi Fisik       (/dashboard/inventory/inspections)
 │         ↳ Controller : ProcurementsController@submitInspection, addPhoto, inspectionTemplate
 │         ↳ Komponen UI: resources/js/pages/dashboard/inventory/InspectionsPage.tsx
 │                        + VehicleInspectionPage.tsx (Console Checklist 150 Titik & Multi-Photo Upload)
 │         ↳ Fungsi     : Ruang kerja Inspektor Lapangan di bay inspeksi. Checklist 6 kategori fisik,
 │                        verifikasi ketokan nomor sasis/mesin, unggah 8 sudut foto, dan sertifikasi bebas banjir/tabrak.
 │
 ├── ⚖️ 4. Persetujuan Masuk     (/dashboard/inventory/approvals)
 │         ↳ Controller : ProcurementsController@approve, reject, submitAdminAudit
 │         ↳ Komponen UI: resources/js/pages/dashboard/inventory/ApprovalsPage.tsx
 │                        + GateApprovalModal.tsx & AdminAuditModal.tsx
 │         ↳ Fungsi     : Meja kerja Manajer Operasional Dealer / Owner. Rekonsiliasi fisik vs surat (Stage 2),
 │                        penentuan harga jual OTR final, alokasi slot parkir (yard slot), dan keputusan Approve/Reject.
 │
 └── 🏷️ 5. Master Mobil         (/dashboard/inventory/master-data)
           ↳ Controller : MasterDataController@getBrands, createBrand, getModels, createModel, getVariants, createVariant
           ↳ Komponen UI: resources/js/pages/dashboard/inventory/MasterDataPage.tsx -> MasterDataTab.tsx
           ↳ Fungsi     : Bank data hierarki teknis otomotif standar ATPM: Brand (Merek) -> Model Seri -> Varian Trim/Tahun.
```

---

## 3. Diferensiasi Tiga Jalur Pengadaan Unit (Procurement Sourcing Channels)

Sistem mengakomodasi 3 saluran pengadaan mobil utama di pasar Indonesia yang seluruhnya bermuara pada gerbang inspeksi fisik dan persetujuan manajerial yang terstandarisasi:

```mermaid
flowchart TD
    subgraph JALUR_1["1. MOBIL BARU PABRIKAN (BRAND_NEW_FACTORY)"]
        A1["Orang Kantor terima Purchase Order (PO) ATPM & Delivery Order (DO)"]
        A2["Input Manifes Pre-Arrival, NIK Faktur, & Estimasi Towing Tiba"]
        A3["Verifikasi Pra-Administrasi: Cek Alokasi ATPM & Asuransi Pengiriman"]
        A1 --> A2 --> A3
    end

    subgraph JALUR_2["2. MOBIL BEKAS BELI LANGSUNG (USED_DIRECT_BUY)"]
        B1["Konsumen datang ke showroom membawa mobil bekas untuk dijual tunai"]
        B2["Input Identitas Penjual (KTP/NPWP), Nopol, STNK, & Keberadaan BPKB"]
        B3["Verifikasi Pra-Administrasi: Cek Blokir ETLE Polda & Samsat Online"]
        B1 --> B2 --> B3
    end

    subgraph JALUR_3["3. TUKAR TAMBAH (USED_TRADE_IN - Bridge Modul 06)"]
        C1["Konsumen SPK Mobil Baru mengajukan tukar tambah mobil lama"]
        C2["Data Mobil Lama dialirkan dari Modul 06 Trade-In ke Modul 01"]
        C3["Verifikasi Pra-Administrasi: Penebusan Leasing Lama (Leasing Payoff)"]
        C1 --> C2 --> C3
    end

    A3 --> D["TIKET PENGADAAN INBOUND DITERBITKAN\n(Ticket: PROC-YYYY-MM-XXX | Stage: SCHEDULED_TOWING)"]
    B3 --> D
    C3 --> D

    D --> E["NOTIFIKASI KALENDER KERJA TIM INSPEKSI LAPANGAN\n(Truk Towing Tiba -> Mark Arrived -> Unit Masuk Bay Inspeksi)"]
    E --> F["EKSEKUSI CHECKLIST FISIK 6 KATEGORI (150+ TITIK) DI LAPANGAN\n(Ketokan Sasis/Mesin, Apron, Cek Karpet Bebas Banjir, Odometer Riil, 8 Sudut Foto)"]
    F --> G["INSPEKSI FISIK SUBMITTED\n(Stage: INSPECTION_COMPLETE)"]
    G --> H["ORANG KANTOR CEK PASCA-ADMINISTRASI (STAGE 2)\n(Pencocokan Foto Ketokan vs BPKB Asli Brankas & Hitung Biaya Salon)"]
    H --> I["MASUK MEJA APPROVAL GATE MANAJER\n(Stage: PENDING_APPROVAL)"]
    
    I -->|Setuju / APPROVE| J["RESMI TERBIT KE TABEL MASTER VEHICLE (Status: AVAILABLE)\nNotifikasi Broadcast ke Seluruh Sales Showroom & AI Context Active"]
    I -->|Tolak / REJECT| K["REJECTED / RETUR\nUnit Dikembalikan ke Vendor / Pembelian Dibatalkan"]
```

---

## 4. Tata Kelola Verifikasi Administrasi Ganda (Two-Stage Administrative Verification)

> **ATURAN MUTLAK SISTEM:**  
> **Verifikasi dokumen legalitas mobil DILARANG KERAS hanya dilakukan 1 kali!**  
> Mengikuti standar industri dealer profesional, sistem menerapkan mekanisme verifikasi dua tahap:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│               TATA KELOLA VERIFIKASI DUA TAHAP (TWO-STAGE ADMINISTRATIVE AUDIT)        │
├──────────────────────────────────────────┬─────────────────────────────────────────────┤
│ TAHAP 1: PRE-ARRIVAL CLEARANCE           │ TAHAP 2: POST-INSPECTION CROSS-MATCHING     │
│ (PRA-KEDATANGAN SEBELUM TOWING TIBA)     │ (PASCA-INSPEKSI FISIK DI BAY SHOWROOM)      │
├──────────────────────────────────────────┼─────────────────────────────────────────────┤
│ • Aktor: Staf Kantor Logistik            │ • Aktor: Staf Kantor Logistik + Manajer     │
│ • Waktu: Saat Manifes DO/SPK Diterbitkan │ • Waktu: Sesaat setelah inspeksi fisik usai │
│                                          │                                             │
│ • Butir Validasi Legalitas:              │ • Butir Validasi Legalitas:                 │
│   1. Unit Baru: Validasi kesesuaian nomor│   1. Rekonsiliasi Nomor Rangka & Mesin:     │
│      PO dealer dengan faktur NIK ATPM.   │      Mencocokkan foto close-up ketokan fisik│
│   2. Unit Bekas: Cek status Samsat/Polda │      lapangan dengan huruf BPKB & STNK asli.│
│      online (bebas blokir tilang ETLE,   │   2. Verifikasi Fisik Surat Asli di Brankas:│
│      bebas sengketa pidana perdata).     │      Faktur pabrik asli, Blangko Kwitansi   │
│   3. Pengecekan Posisi BPKB:             │      bermaterai, SPH (Surat Pelepasan Hak   │
│      BPKB on-hand vs agunan leasing lama.│      jika mobil eks-perusahaan / PT).       │
│   4. Riwayat Pajak Tahunan (PKB):        │   3. Perhitungan Definitif Denda & Biaya:   │
│      Masa berlaku STNK & tanggal jatuh   │      Denda tunggakan pajak PKB dimasukkan ke│
│      tempo pajak tahunan.                │      pengurang harga beli atau modal HPP.   │
│                                          │   4. Verifikasi Fisik Kunci Cadangan:       │
│                                          │      Kepastian remote alarm & anak kunci 2. │
│ • Hasil Audit: PASSED / CONDITIONAL_HOLD │ • Hasil Audit: PASSED / FAILED_REJECTED     │
│ • State: PRE_ADMIN_VERIFIED              │ • State: PENDING_APPROVAL                   │
└──────────────────────────────────────────┴─────────────────────────────────────────────┘
```

---

## 5. Alur Kolaborasi Lapangan vs Kantor (Two-Man Rule Operational Sequence)

Sistem dirancang untuk mencegah kolusi (*internal fraud*) dengan menerapkan prinsip **Two-Man Rule** (Pemisahan tegas antara orang yang memegang uang/surat dengan orang yang memegang fisik mobil):

1. **Kantor Menginput Manifes & Jadwal Towing (Planning):**  
   Staf kantor logistik mengisi formulir multi-langkah (`NewProcurementPage.tsx`). Sistem otomatis menjadwalkan kedatangan truk towing pada kalender inspeksi lapangan.
2. **Orang Lapangan Menyambut Unit (Mark Arrived in Bay):**  
   Saat truk towing tiba, inspektor membuka aplikasi di tablet/ponsel, menekan tombol **"Tandai Tiba"** (`actual_arrival_date = now()`), dan memandu mobil turun ke stall berlampu terang.
3. **Pemeriksaan Fisik Point-by-Point (Checklist 150 Titik):**  
   Inspektor memeriksa 6 kategori fisik kendaraan. Jika ditemukan baret, aus, atau cacat, inspektor mengambil foto langsung dari kamera tablet dan membubuhkan catatan temuan (*defect notes*).
4. **Submit Lembar Inspeksi & Notifikasi Balik ke Kantor:**  
   Inspektor mengunggah 8 sudut foto wajib dan foto lembar kerja fisik, lalu menekan submit. Status tiket bertransisi ke `INSPECTION_COMPLETE`.
5. **Kantor Mengeksekusi Pasca-Administrasi:**  
   Staf kantor menelaah foto ketokan fisik vs dokumen asli di brankas melalui dialog verifikasi (`AdminAuditModal.tsx`). Kantor menambahkan estimasi biaya salon poles bodi (misal: Rp 1.500.000) ke dalam struktur modal.
6. **Gerbang Persetujuan Akhir Manajer (Approval Gate):**  
   Manajer Operasional / Owner membuka antrean persetujuan (`ApprovalsPage.tsx` -> `GateApprovalModal.tsx`). Manajer meninjau kelengkapan berkas, foto fisik, dan margin keuntungan OTR. Manajer menekan **"Approve & Masukkan ke Showroom"**. Secara atomik, unit berpindah ke master inventaris `Vehicle` berstatus `AVAILABLE`, siap dijual oleh seluruh tenaga pemasar (*sales force*).

---

## 6. Mesin Status Siklus Hidup (11-Stage Staging & 4-Stage Vehicle State Machine)

Siklus hidup kendaraan di AutoMobil IMS dipecah menjadi dua mesin status:

### 6.1 State Machine Antrean Staging Pengadaan (`VehicleInboundProcurement.stage`)

```mermaid
stateDiagram-v2
    [*] --> PRE_ADMIN_DRAFT : Orang Kantor Input Manifes Awal
    
    PRE_ADMIN_DRAFT --> PRE_ADMIN_VERIFIED : Cek Administrasi Tahap 1 PASSED
    PRE_ADMIN_DRAFT --> CANCELLED : Batal Pra-Kedatangan
    
    PRE_ADMIN_VERIFIED --> SCHEDULED_TOWING : Jadwal Truk Towing Dikonfirmasi
    
    SCHEDULED_TOWING --> ARRIVED_IN_BAY : Mobil Turun di Area Showroom (Mark Arrived)
    
    ARRIVED_IN_BAY --> IN_INSPECTION : Inspektor Membuka Lembar Kerja Checklist
    
    IN_INSPECTION --> INSPECTION_COMPLETE : Submit 150 Titik & Upload Foto Fisik
    
    INSPECTION_COMPLETE --> POST_ADMIN_REVIEW : Kantor Rekonsiliasi Foto vs Dokumen Asli
    
    POST_ADMIN_REVIEW --> PENDING_APPROVAL : Cek Administrasi Tahap 2 PASSED
    POST_ADMIN_REVIEW --> REJECTED : Dokumen Palsu / Fisik Tidak Cocok
    
    PENDING_APPROVAL --> APPROVED : Manajer Operasional Klik Approve (Promosi ke Vehicle)
    PENDING_APPROVAL --> REJECTED : Manajer Menolak (Retur ke Vendor)
    
    APPROVED --> [*] : Unit Resmi Tayang di Showroom
    REJECTED --> [*]
    CANCELLED --> [*]
```

### 6.2 State Machine Master Kendaraan Showroom (`Vehicle.status`)

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE : Promosi Resmi dari Inbound Procurement / Direct Intake
    
    AVAILABLE --> RESERVED : Pelanggan Setor Booking Fee (Kunci Unit Atomik SPK)
    AVAILABLE --> INACTIVE : Unit Ditarik Sementara (Pameran Luar / Restorasi)
    
    RESERVED --> AVAILABLE : Booking Fee Kadaluwarsa / Konsumen Membatalkan Pesanan
    RESERVED --> SOLD : Pelunasan Tunai / PO Leasing Cair & BASTK Ditandatangani
    
    INACTIVE --> AVAILABLE : Unit Kembali dari Pameran / Servis Selesai
    
    SOLD --> [*] : Aset Diserahkan ke Konsumen (Polis Garansi Aktif)
```

---

## 7. Skema Basis Data Relasional Terintegrasi (11 Tabel MySQL & Arsitektur Eloquent)

Seluruh nama tabel, kolom, relasi, dan tipe enum menggunakan **100% Bahasa Inggris murni** sesuai standar arsitektur `AGENTS.md`.

```mermaid
erDiagram
    BRANDS ||--o{ VEHICLE_MODELS : "has_models"
    VEHICLE_MODELS ||--o{ VEHICLE_VARIANTS : "has_variants"
    VEHICLE_VARIANTS ||--o{ VEHICLES : "specifies"
    VEHICLE_VARIANTS ||--o{ VEHICLE_INBOUND_PROCUREMENTS : "references"
    
    USERS ||--o{ VEHICLE_INBOUND_PROCUREMENTS : "creates_as_office"
    USERS ||--o{ VEHICLE_INBOUND_PROCUREMENTS : "approves_as_manager"
    
    VEHICLE_INBOUND_PROCUREMENTS ||--o{ VEHICLE_ADMINISTRATIVE_AUDITS : "has_audits"
    VEHICLE_INBOUND_PROCUREMENTS ||--o| VEHICLE_INSPECTION_ORDERS : "triggers_inspection"
    VEHICLE_INSPECTION_ORDERS ||--o{ VEHICLE_INSPECTION_CHECKLIST_ITEMS : "contains_items"
    VEHICLE_INBOUND_PROCUREMENTS ||--o{ VEHICLE_INBOUND_PHOTOS : "stores_photos"
    VEHICLE_INBOUND_PROCUREMENTS ||--o| VEHICLES : "converts_to_active_asset"
    
    VEHICLES ||--o{ VEHICLE_PHOTOS : "has_showroom_photos"
    VEHICLES ||--o{ VEHICLE_STATUS_HISTORIES : "tracks_status_logs"
    VEHICLES ||--o{ TEST_DRIVES : "used_in_sessions"
    VEHICLES ||--o{ BOOKINGS : "reserved_by"
    VEHICLES ||--o{ SALES_ORDERS : "sold_in_spk"
    VEHICLES ||--o{ WORK_ORDERS : "reconditioned_in_workshop"
    VEHICLES ||--o{ WARRANTIES : "protected_by"
```

### 7.1 Definisi 11 Tabel Migration MySQL (`database/migrations/`)

#### 1. Tabel Merek Pabrikan Kendaraan (`brands`)
```php
Schema::create('brands', function (Blueprint $table) {
    $table->id();
    $table->string('name', 100)->unique();
    $table->string('country', 100)->nullable();
    $table->string('logo_url', 255)->nullable();
    $table->timestamps();
});
```

#### 2. Tabel Model Seri Kendaraan (`vehicle_models`)
```php
Schema::create('vehicle_models', function (Blueprint $table) {
    $table->id();
    $table->foreignId('brand_id')->constrained('brands')->cascadeOnDelete();
    $table->string('name', 100);
    $table->string('category', 50); // SUV, Sedan, MPV, Hatchback, EV
    $table->timestamps();

    $table->index('brand_id');
});
```

#### 3. Tabel Varian Trim & Spesifikasi Teknis (`vehicle_variants`)
```php
Schema::create('vehicle_variants', function (Blueprint $table) {
    $table->id();
    $table->foreignId('model_id')->constrained('vehicle_models')->cascadeOnDelete();
    $table->string('name', 100);
    $table->integer('year');
    $table->integer('engine_capacity'); // cc
    $table->enum('transmission', ['MANUAL', 'AUTOMATIC', 'CVT', 'DCT'])->default('AUTOMATIC');
    $table->enum('fuel_type', ['PETROL', 'DIESEL', 'HYBRID', 'EV'])->default('PETROL');
    $table->integer('seat_capacity')->default(5);
    $table->decimal('base_price', 15, 2);
    $table->timestamps();

    $table->index('model_id');
});
```

#### 4. Tabel Master Inventaris Aktif Showroom (`vehicles`)
```php
Schema::create('vehicles', function (Blueprint $table) {
    $table->id();
    $table->foreignId('variant_id')->constrained('vehicle_variants')->restrictOnDelete();
    $table->string('vin', 50)->unique();
    $table->string('engine_number', 50)->unique();
    $table->string('plate_number', 20)->nullable();
    $table->string('color', 50);
    $table->integer('odometer')->default(0);
    $table->integer('manufacture_year');
    $table->decimal('price', 15, 2);
    $table->enum('status', ['AVAILABLE', 'RESERVED', 'SOLD', 'INACTIVE'])->default('AVAILABLE')->index();
    $table->text('description')->nullable();
    $table->boolean('is_trade_in_stock')->default(false);
    $table->enum('condition_type', ['BRAND_NEW', 'USED_CERTIFIED'])->default('BRAND_NEW');
    $table->enum('bpkb_status', ['IN_HAND', 'LEASING_COLLATERAL', 'IN_PROCESS'])->default('IN_HAND');
    $table->enum('stnk_status', ['ACTIVE', 'EXPIRED', 'BLOCKED'])->default('ACTIVE');
    $table->dateTime('tax_annual_expiry_date')->nullable();
    $table->integer('tax_five_year_expiry_year')->nullable();
    $table->string('plate_policy', 10)->nullable(); // ODD atau EVEN
    $table->string('yard_slot_location', 50)->nullable();
    $table->decimal('purchase_cost', 15, 2)->nullable();
    $table->timestamps();

    $table->index('variant_id');
    $table->index('price');
});
```

#### 5. Tabel Galeri Foto Display Showroom (`vehicle_photos`)
```php
Schema::create('vehicle_photos', function (Blueprint $table) {
    $table->id();
    $table->foreignId('vehicle_id')->constrained('vehicles')->cascadeOnDelete();
    $table->longText('photo_url');
    $table->boolean('is_primary')->default(false);
    $table->string('caption', 100)->nullable();
    $table->timestamps();

    $table->index('vehicle_id');
});
```

#### 6. Tabel Buku Catatan Mutasi Status Kendaraan (`vehicle_status_histories`)
```php
Schema::create('vehicle_status_histories', function (Blueprint $table) {
    $table->id();
    $table->foreignId('vehicle_id')->constrained('vehicles')->cascadeOnDelete();
    $table->enum('old_status', ['AVAILABLE', 'RESERVED', 'SOLD', 'INACTIVE']);
    $table->enum('new_status', ['AVAILABLE', 'RESERVED', 'SOLD', 'INACTIVE']);
    $table->foreignId('changed_by_id')->constrained('users');
    $table->text('notes')->nullable();
    $table->timestamp('created_at')->useCurrent();

    $table->index('vehicle_id');
    $table->index('changed_by_id');
});
```

#### 7. Tabel Antrean Pengadaan Staging (`vehicle_inbound_procurements`)
```php
Schema::create('vehicle_inbound_procurements', function (Blueprint $table) {
    $table->id();
    $table->string('ticket_number', 50)->unique();
    $table->enum('procurement_type', [
        'BRAND_NEW_FACTORY',
        'USED_DIRECT_BUY',
        'USED_TRADE_IN',
        'CONSIGNMENT'
    ])->default('BRAND_NEW_FACTORY');
    $table->enum('stage', [
        'PRE_ADMIN_DRAFT',
        'PRE_ADMIN_VERIFIED',
        'SCHEDULED_TOWING',
        'ARRIVED_IN_BAY',
        'IN_INSPECTION',
        'INSPECTION_COMPLETE',
        'POST_ADMIN_REVIEW',
        'PENDING_APPROVAL',
        'APPROVED',
        'REJECTED',
        'CANCELLED'
    ])->default('PRE_ADMIN_DRAFT')->index();

    // Vendor & Ekspedisi Derek
    $table->string('vendor_name', 150);
    $table->string('vendor_contact_phone', 30)->nullable();
    $table->string('towing_expedition_name', 100)->nullable();
    $table->string('towing_plate_number', 20)->nullable();
    $table->string('towing_driver_name', 100)->nullable();
    $table->string('towing_driver_phone', 30)->nullable();
    $table->dateTime('scheduled_arrival_date');
    $table->dateTime('actual_arrival_date')->nullable();

    // Spesifikasi Teknis
    $table->foreignId('variant_id')->constrained('vehicle_variants')->restrictOnDelete();
    $table->string('vin', 50)->index();
    $table->string('engine_number', 50);
    $table->string('color', 50);
    $table->integer('manufacture_year');
    $table->string('plate_number', 20)->nullable();
    $table->enum('condition_type', ['BRAND_NEW', 'USED_CERTIFIED'])->default('BRAND_NEW');
    $table->integer('expected_odometer')->default(0);
    $table->integer('actual_odometer')->nullable();

    // Finansial Dealer (Internal)
    $table->decimal('purchase_cost', 15, 2);
    $table->decimal('estimated_repair_cost', 15, 2)->default(0);
    $table->decimal('target_selling_price', 15, 2);

    // Legalitas Berkas
    $table->enum('bpkb_status', ['IN_HAND', 'LEASING_COLLATERAL', 'IN_PROCESS'])->default('IN_HAND');
    $table->enum('stnk_status', ['ACTIVE', 'EXPIRED', 'BLOCKED'])->default('ACTIVE');
    $table->dateTime('tax_expiry_date')->nullable();
    $table->integer('plate_expiry_year')->nullable();
    $table->boolean('has_faktur_original')->default(true);
    $table->boolean('has_form_a')->default(false);
    $table->boolean('has_spare_key')->default(true);
    $table->boolean('has_service_book')->default(true);

    // Pelaku Kerja & Otoritas
    $table->foreignId('office_staff_id')->constrained('users');
    $table->foreignId('manager_approver_id')->nullable()->constrained('users')->nullOnDelete();
    $table->dateTime('manager_decision_date')->nullable();
    $table->text('manager_notes')->nullable();
    $table->text('rejection_reason')->nullable();

    // Link saat dipromosikan resmi ke tabel Vehicle
    $table->foreignId('created_vehicle_id')->nullable()->unique()->constrained('vehicles')->nullOnDelete();

    $table->timestamps();
    $table->index(['stage', 'created_at']);
    $table->index('office_staff_id');
});
```

#### 8. Tabel Verifikasi Administrasi 2 Tahap (`vehicle_administrative_audits`)
```php
Schema::create('vehicle_administrative_audits', function (Blueprint $table) {
    $table->id();
    $table->foreignId('procurement_id')->constrained('vehicle_inbound_procurements')->cascadeOnDelete();
    $table->enum('check_stage', ['STAGE_1_PRE_ARRIVAL', 'STAGE_2_POST_ARRIVE']);
    $table->enum('result', ['PASSED', 'CONDITIONAL_HOLD', 'FAILED_REJECTED'])->default('PASSED');
    $table->foreignId('verified_by_id')->constrained('users');
    $table->text('notes');
    $table->text('document_urls')->nullable();
    $table->timestamp('checked_at')->useCurrent();

    $table->index('procurement_id');
    $table->index('verified_by_id');
});
```

#### 9. Tabel Perintah Kerja Inspeksi Lapangan (`vehicle_inspection_orders`)
```php
Schema::create('vehicle_inspection_orders', function (Blueprint $table) {
    $table->id();
    $table->foreignId('procurement_id')->unique()->constrained('vehicle_inbound_procurements')->cascadeOnDelete();
    $table->foreignId('inspector_id')->constrained('users');
    $table->dateTime('started_at')->nullable();
    $table->dateTime('completed_at')->nullable();
    $table->string('overall_grade', 10)->nullable(); // GRADE_A, GRADE_B, GRADE_C
    $table->boolean('is_accident_free')->default(true);
    $table->boolean('is_flood_free')->default(true);
    $table->text('general_notes')->nullable();
    $table->timestamps();

    $table->index('inspector_id');
});
```

#### 10. Tabel Butir Checklist 150 Titik (`vehicle_inspection_checklist_items`)
```php
Schema::create('vehicle_inspection_checklist_items', function (Blueprint $table) {
    $table->id();
    $table->foreignId('order_id')->constrained('vehicle_inspection_orders')->cascadeOnDelete();
    $table->enum('category', [
        'CHASSIS_VIN_STAMP',
        'BODY_EXTERIOR',
        'INTERIOR_CABIN',
        'ENGINE_BAY',
        'SUSPENSION_BRAKE',
        'ELECTRICAL_KEYS'
    ]);
    $table->string('title', 150);
    $table->enum('result', ['PASS', 'ATTENTION_DEFECT', 'FAIL_CRITICAL'])->default('PASS');
    $table->string('defect_notes', 255)->nullable();
    $table->string('defect_photo_url', 255)->nullable();
    $table->timestamps();

    $table->index('order_id');
});
```

#### 11. Tabel Berkas Foto Pengadaan Fisik (`vehicle_inbound_photos`)
```php
Schema::create('vehicle_inbound_photos', function (Blueprint $table) {
    $table->id();
    $table->foreignId('procurement_id')->constrained('vehicle_inbound_procurements')->cascadeOnDelete();
    $table->longText('photo_url');
    $table->string('file_name', 150);
    $table->integer('file_size');
    $table->string('mime_type', 50);
    $table->boolean('is_primary')->default(false);
    $table->string('photo_angle', 50)->nullable(); // FRONT, REAR, INTERIOR, ENGINE, VIN_STAMP, DEFECT
    $table->foreignId('uploaded_by_id')->constrained('users');
    $table->timestamp('created_at')->useCurrent();

    $table->index('procurement_id');
    $table->index('uploaded_by_id');
});
```

### 7.2 Struktur Model Eloquent Laravel (`app/Models/`)

Model Eloquent mengkapsulasi relasi domain dan transformasi tipe data (*casting*):

| Nama Model | Lokasi File | Relasi Utama | Query Scope & Method Kunci |
| :--- | :--- | :--- | :--- |
| **`Brand`** | `app/Models/Brand.php` | `hasMany(VehicleModel)` | `withCount('models')` |
| **`VehicleModel`** | `app/Models/VehicleModel.php` | `belongsTo(Brand)`, `hasMany(VehicleVariant)` | `withCount('variants')` |
| **`VehicleVariant`** | `app/Models/VehicleVariant.php` | `belongsTo(VehicleModel)`, `hasMany(Vehicle)` | `orderBy('year', 'desc')` |
| **`Vehicle`** | `app/Models/Vehicle.php` | `belongsTo(Variant)`, `hasMany(Photos)`, `hasMany(StatusHistories)`, `hasOne(InboundProcurement)`, `hasMany(TestDrives)`, `hasMany(Bookings)`, `hasMany(SalesOrders)`, `hasMany(Warranties)`, `hasMany(WorkOrders)` | `scopeAvailable($query)` |
| **`VehiclePhoto`** | `app/Models/VehiclePhoto.php` | `belongsTo(Vehicle)` | `is_primary` cast boolean |
| **`VehicleStatusHistory`** | `app/Models/VehicleStatusHistory.php` | `belongsTo(Vehicle)`, `belongsTo(User, 'changed_by_id')` | `timestamps = false` |
| **`VehicleInboundProcurement`**| `app/Models/VehicleInboundProcurement.php` | `belongsTo(Variant)`, `belongsTo(User, 'office_staff_id')`, `belongsTo(User, 'manager_approver_id')`, `hasMany(AdminChecks)`, `hasOne(InspectionOrder)`, `hasMany(Photos)`, `belongsTo(Vehicle, 'created_vehicle_id')` | DateTime & Decimal casting |
| **`VehicleAdministrativeAudit`**| `app/Models/VehicleAdministrativeAudit.php` | `belongsTo(InboundProcurement)`, `belongsTo(User, 'verified_by_id')` | `timestamps = false` |
| **`VehicleInspectionOrder`** | `app/Models/VehicleInspectionOrder.php` | `belongsTo(InboundProcurement)`, `belongsTo(User, 'inspector_id')`, `hasMany(ChecklistItems)` | Boolean flags `is_accident_free`, `is_flood_free` |
| **`VehicleInspectionChecklistItem`**| `app/Models/VehicleInspectionChecklistItem.php`| `belongsTo(InspectionOrder)` | Checklist categorization |
| **`VehicleInboundPhoto`** | `app/Models/VehicleInboundPhoto.php` | `belongsTo(InboundProcurement)`, `belongsTo(User, 'uploaded_by_id')` | Angle tagging & size tracking |

---

## 8. Katalog Lengkap Endpoint REST API Backend Modul Inventaris (Laravel Routes)

Seluruh rute backend terdaftar di `routes/api.php` dan dikendalikan oleh controller Laravel:

### 8.1 Master Data Otomotif (`/api/brands`, `/api/models`, `/api/variants`)
| Metode | Endpoint URL | Akses Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/brands` | Publik / Internal | Mengambil daftar merek mobil dengan jumlah model (`withCount('models')`). |
| `POST` | `/api/brands` | `auth:sanctum` | Menambahkan merek mobil baru (`name`, `country`, `logoUrl`). |
| `GET` | `/api/models` | Publik / Internal | Mengambil model mobil berdasarkan parameter `brandId`. |
| `POST` | `/api/models` | `auth:sanctum` | Mendaftarkan model kendaraan (`brandId`, `name`, `category`). |
| `GET` | `/api/variants` | Publik / Internal | Mengambil varian trim dengan filter `modelId` (diurutkan tahun perakitan). |
| `POST` | `/api/variants` | `auth:sanctum` | Mendaftarkan varian trim baru (`transmission`, `fuelType`, `basePrice`). |

### 8.2 Antrean Pengadaan Unit & Inspeksi Lapangan (`/api/vehicles/procurements`)
| Metode | Endpoint URL | Akses Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/vehicles/procurements` | `auth:sanctum` | Mengambil seluruh antrean pengadaan dengan filter `stage`, `procurementType`, `conditionType`, dan pencarian teks. |
| `GET` | `/api/vehicles/procurements/{id}` | `auth:sanctum` | Detail lengkap manifes pengadaan: memuat relasi eager-load staf kantor, manajer approver, audit administrasi, hasil inspeksi, dan galeri foto. |
| `POST` | `/api/vehicles/procurements` | `auth:sanctum` | Mendaftarkan manifes pengadaan baru (menghasilkan nomor tiket unik `PROC-YYYY-MM-XXX` dan status `PRE_ADMIN_DRAFT`). |
| `GET` | `/api/vehicles/procurements/inspection-template` | `auth:sanctum` | Mengambil master daftar 6 kategori butir checklist inspeksi fisik standar showroom. |
| `POST` | `/api/vehicles/procurements/{id}/admin-audit` | `auth:sanctum` | Mencatat hasil Verifikasi Administrasi Tahap 1 (`STAGE_1_PRE_ARRIVAL`) atau Tahap 2 (`STAGE_2_POST_ARRIVE`). |
| `POST` | `/api/vehicles/procurements/{id}/inspection` | `auth:sanctum` | Submit lembar hasil uji kelayakan fisik 150 titik, grade keseluruhan (`GRADE_A/B/C`), jaminan bebas tabrak/banjir, dan odometer aktual. |
| `POST` | `/api/vehicles/procurements/{id}/photos` | `auth:sanctum` | Mengunggah foto bukti fisik inspeksi (8 sudut wajib, lembar kertas kerja, dan foto baret/cacat). |
| `PATCH`| `/api/vehicles/procurements/{id}/approve` | `role:ADMIN,SALES_MANAGER,MANAGEMENT` | **Approval Gate Manajer:** Menyetujui pengadaan, menetapkan harga OTR showroom, alokasi yard slot, menghitung plate policy, mentransfer tanggal pajak, dan secara atomik mempromosikan unit ke tabel `vehicles` (`status: AVAILABLE`). |
| `PATCH`| `/api/vehicles/procurements/{id}/reject` | `role:ADMIN,SALES_MANAGER,MANAGEMENT` | Menolak pengadaan unit dengan mencantumkan alasan formal penolakan (*rejection reason*). |

### 8.3 Pengelolaan Armada Fisik Aktif Showroom (`/api/vehicles`)
| Metode | Endpoint URL | Akses Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/vehicles` | Publik / Internal | Mengambil katalog mobil aktif dengan filter multi-kriteria: `brandId`, `modelId`, `transmission`, `fuelType`, `minPrice`, `maxPrice`, `status`, dan paginasi. Tamu publik otomatis dibatasi hanya pada status `AVAILABLE`. Menghasilkan flattened presentation fields untuk frontend (`brand`, `model`, `category`, `variant`, `transmission`, `fuelType`, `seatCapacity`, `primaryPhoto`). |
| `GET` | `/api/vehicles/{id}` | Publik / Internal | Detail spesifikasi fisik, foto galeri, riwayat mutasi status, dan polis garansi aktif. Field rahasia `purchaseCost` hanya dibuka untuk staf internal dealer. |
| `POST` | `/api/vehicles` | `auth:sanctum` | Entri langsung unit mobil fisik (dengan perhitungan otomatis `plate_policy` dari digit akhir plat dan pencatatan log otomatis `VehicleStatusHistory`). |
| `PATCH`| `/api/vehicles/{id}/status` | `role:ADMIN,SALES_MANAGER,MANAGEMENT,INVENTORY_STAFF` | Mengubah status operasional unit (`AVAILABLE`, `RESERVED`, `SOLD`, `INACTIVE`) dengan kewajiban mengisi catatan alasan mutasi. |

---

## 9. Spesifikasi Antarmuka: Full-Page Multi-Step Intake Wizard & Inspection Console

Mengikuti prinsip antarmuka modern yang lapang, efisien, dan **bebas distraksi visual**, alur kerja pendaftaran unit mobil **DILARANG MENGGUNAKAN MODAL POPUP SEMPIT**. Seluruh formulir berat disajikan dalam halaman penuh (*Full-Page Stepper*):

### 9.1 Alur Stepper Wizard Pendaftaran Manifes (`NewProcurementPage.tsx`)
Halaman diakses melalui `/dashboard/inventory/procurement/new`:
1. **Langkah 1: Asal Usul & Towing (Manifest & Logistics):**
   - Pemilihan Jenis Pengadaan: `Mobil Baru Pabrikan ATPM`, `Beli Bekas Langsung dari Konsumen`, `Tukar Tambah Sales SPK`, `Konsinyasi Titip Jual`.
   - Data Vendor / Konsumen: Nama vendor, nomor telepon kontak.
   - Ekspedisi Towing: Nama PT Derek, Plat nomor truk towing, nama pengemudi, nomor kontak pengemudi.
   - Jadwal Estimasi Kedatangan di Showroom (*DatePicker*).
2. **Langkah 2: Spesifikasi Teknis & Identitas Fisik:**
   - Dropdown Hierarkis: Memilih Varian Kendaraan dari master data.
   - **Nomor Rangka (VIN):** 17 digit karakter alfanumerik kapital.
   - **Nomor Mesin:** Validasi teks unik.
   - Warna Eksterior, Tahun Perakitan, Estimasi Odometer (KM).
3. **Langkah 3: Legalitas & Pajak (Pra-Administrasi Tahap 1):**
   - Status BPKB: `Ada di Brankas (IN_HAND)`, `Agunan Leasing (LEASING_COLLATERAL)`, `Dalam Pengurusan (IN_PROCESS)`.
   - Status STNK: `Aktif (ACTIVE)`, `Kadaluwarsa (EXPIRED)`, `Terblokir Tilang/Samsat (BLOCKED)`.
   - Tanggal Jatuh Tempo Pajak Tahunan (PKB) & Tahun Plat Kaleng 5 Tahunan.
   - Checklist Dokumen: Faktur Asli, Form A (CBU Impor), Kunci Serep, Buku Manual & Servis.
4. **Langkah 4: Struktur Finansial & Target OTR:**
   - Harga Beli Bersih Dealer (*Purchase Cost* - terproteksi hak akses).
   - Estimasi Biaya Perbaikan / Salon Bodi (*Estimated Repair Cost*).
   - Target Harga Jual OTR Showroom (*Target Selling Price*).
   - Tombol Final: **`[ Daftarkan Manifes & Jadwalkan Kedatangan ]`**.

### 9.2 Konsol Inspeksi Fisik Lapangan Touch-Friendly (`VehicleInspectionPage.tsx`)
Dirancang khusus untuk pengoperasian cepat di tablet touchscreen inspektor:
- **Header Telemetri Unit:** Nomor Tiket, VIN, Model, Odometer Ekspektasi vs Aktual, dan Pilihan Grade Fisik Keseluruhan (`GRADE_A`, `GRADE_B`, `GRADE_C`).
- **Sertifikasi Keamanan Kritis:** Dua tombol saklar jaminan:
  - `[x] Jaminan Bebas Tabrakan Berat (Apron & Sasis Utuh)`
  - `[x] Jaminan Bebas Terendam Banjir (Kabin & Komputer ECU Bersih)`
- **Checklist 6 Kategori Tabulasi:**
  1. `Rangka & Identitas` (Cek ketokan VIN & nomor mesin).
  2. `Bodi & Eksterior` (Cek pilar A/B/C, cat orisinil vs dempulan).
  3. `Interior & Kabin` (Cek bau apek banjir, fungsi AC, sabuk pengaman).
  4. `Ruang Mesin` (Cek rembesan oli, air radiator, suara klep/timing chain).
  5. `Kaki-kaki & Suspensi` (Ketebalan kampas rem, kebocoran shock absorber).
  6. `Kelistrikan & Kunci` (Remote alarm, lampu LED, tombol speedometer).
- **Hasil Cek 3 Pilihan Cepat per Titik:** `Lolos (PASS)`, `Perhatian/Baret (ATTENTION_DEFECT)`, `Gagal Kritis (FAIL_CRITICAL)`.

---

## 10. Standar Unggah Berkas & Bukti Fisik Lapangan (8 Sudut Foto, Lembar Kertas & Cacat)

Sistem melarang penggunaan URL string mentah tanpa bukti fisik. Seluruh berkas diunggah secara autentik melalui protokol `multipart/form-data`:

### 10.1 Delapan Sudut Foto Wajib Inspeksi Lapangan
Sebelum hasil inspeksi dapat disetujui, inspektor lapangan wajib mengunggah foto dari 8 sudut baku:
1. **Tampak Depan Tiga Perempat (*Front Three-Quarter Angle*)**
2. **Tampak Belakang Tiga Perempat (*Rear Three-Quarter Angle*)**
3. **Ketokan Fisik Nomor Rangka di Sasis (*VIN Stamp Close-Up*)**
4. **Ketokan Fisik Nomor Mesin di Blok Silinder (*Engine Stamp Close-Up*)**
5. **Odometer Spidometer Aktif (*Actual Mileage Gauge Proof*)**
6. **Ruang Mesin (*Engine Bay Overview*)**
7. **Interior Dashboard & Konsol Tengah (*Cabin Interior*)**
8. **Foto Temuan Baret / Cacat Fisik (*Defect Close-Up Photo*)**

### 10.2 Unggah Lembar Kertas Checklist Fisik Showroom (*Paper Sheet Scanning*)
Untuk mengakomodasi kebiasaan teknisi lapangan yang mencatat di atas papan jalan (*clipboard* fisik):
- Sistem menyediakan modul unggah khusus: **Lembar Kertas Checklist Fisik**.
- Dapat difoto menggunakan kamera ponsel/tablet berkali-kali (*multi-page scanning*) sebagai bukti audit legalitas tanda tangan basah inspektor.

---

## 11. Atribut Data Kritis Pasar Otomotif Indonesia (PKB, Ganjil-Genap, BPKB, Odometer)

Modul inventaris AutoMobil IMS dirancang secara presisi untuk menjawab kebutuhan pasar otomotif Indonesia:

| Atribut Data | Tipe / Enum | Deskripsi & Aturan Bisnis Lapangan di Indonesia |
| :--- | :--- | :--- |
| **`conditionType`** | `BRAND_NEW`, `USED_CERTIFIED` | Pembeda tegas unit baru 0 KM pabrikan vs mobil bekas tersertifikasi garansi dealer. |
| **`taxAnnualExpiryDate`**| `DateTime` | Tanggal jatuh tempo Pajak Kendaraan Bermotor (PKB) tahunan. Jika sisa masa aktif $< 30$ hari, kartu mobil memunculkan badge peringatan kuning di dashboard. Ditransfer otomatis dari `tax_expiry_date` pengadaan saat disetujui manager. |
| **`taxFiveYearExpiryYear`**| `Integer` | Tahun perpanjangan STNK & ganti kaleng plat nomor polisi 5 tahunan (contoh: 2029). Ditransfer otomatis dari `plate_expiry_year` pengadaan. |
| **`platePolicy`** | `ODD`, `EVEN` | Dihitung otomatis dari digit numerik terakhir nomor polisi kendaraan (`lastDigit % 2 === 0 ? 'EVEN' : 'ODD'`). Krusial untuk pembeli di wilayah aglomerasi DKI Jakarta yang terikat aturan Ganjil-Genap. |
| **`bpkbStatus`** | `IN_HAND`, `LEASING_COLLATERAL`, `IN_PROCESS` | Menjamin transparansi status dokumen: BPKB fisik ready di brankas dealer vs BPKB masih berstatus agunan kredit di leasing lama. |
| **`hasSpareKey`** | `Boolean` | Ketersediaan kunci serep orisinil beserta chip immobilizer. Di pasar mobil bekas, ketiadaan kunci serep memotong nilai pasar unit hingga Rp 3.000.000 – Rp 5.000.000. |
| **`yardSlotLocation`** | `String` | Alokasi posisi parkir fisik unit: `Showroom Lantai 1 (Slot A-01)`, `Pool Terbuka Gudang B`, `Salon Detailing & Poles Bodi`, `Bay Servis Bengkel`. |
| **`purchaseCost`** | `Decimal(15,2)` | Harga modal beli dealer (HPP). Wajib disembunyikan dari staf sales dan publik; hanya dapat dilihat oleh Staf Kantor Pengadaan, Kasir, dan Manajer. |

---

## 12. Matriks Invariant Bisnis Kritis & Integritas Transaksi Atomik

Seluruh mutasi data yang menyentuh inventaris mobil wajib tunduk pada aturan invarian sistem dan dieksekusi di dalam batas isolasi transaksi atomik ACID Laravel `DB::transaction()`:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        MATRIKS INVARIANT BISNIS MODUL 01 INVENTARIS                    │
├───────────┬─────────────────────────────┬───────────────────────────┬──────────────────┤
│ KODE INV  │ NAMA INVARIANT              │ KONDISI VALIDASI MUTLAK   │ KONSEKUENSI      │
├───────────┼─────────────────────────────┼───────────────────────────┼──────────────────┤
│ TC-INV-01 │ Penguncian Unit Booking     │ Unit hanya sah di-booking │ Melempar error   │
│           │ (Atomic Booking Lock)       │ jika status == AVAILABLE. │ ConflictHttp-    │
│           │                             │ Wajib lockForUpdate().    │ Exception (409)  │
├───────────┼─────────────────────────────┼───────────────────────────┼──────────────────┤
│ TC-INV-02 │ Anti-Double Reservation     │ Tidak boleh ada >1 booking│ Transaksi rollback│
│           │ pada Unit Fisik yang Sama   │ aktif untuk 1 unit mobil. │ seketika         │
├───────────┼─────────────────────────────┼───────────────────────────┼──────────────────┤
│ TC-STG-01 │ Gerbang Isolasi Staging     │ Dilarang entri mobil fisik│ Ditolak validator│
│           │ Penerimaan Unit             │ langsung ke tabel master  │ & diisolasi ke   │
│           │                             │ tanpa tiket pengadaan.    │ tiket staging    │
├───────────┼─────────────────────────────┼───────────────────────────┼──────────────────┤
│ TC-STG-02 │ Two-Stage Admin Check       │ Pengadaan wajib lolos Cek │ Tombol Approval  │
│           │ Verification Prerequisite   │ Administrasi Tahap 1 & 2  │ Gate terkunci    │
│           │                             │ sebelum tombol disetujui. │ (Disabled)       │
├───────────┼─────────────────────────────┼───────────────────────────┼──────────────────┤
│ TC-STG-03 │ Mandatory Physical Inspection│ Mobil wajib memiliki order│ Larangan promosi │
│           │ Order & Grade Certificate   │ inspeksi dengan hasil lolos│ ke status        │
│           │                             │ bebas banjir & tabrak.    │ AVAILABLE        │
├───────────┼─────────────────────────────┼───────────────────────────┼──────────────────┤
│ TC-STG-04 │ Otoritas Tunggal Approval   │ Hanya role SALES_MANAGER, │ Melempar error   │
│           │ Gate Promosi Showroom       │ ADMIN, atau MANAGEMENT    │ AccessDenied-    │
│           │                             │ yang berhak menyetujui.   │ HttpException(403)│
└───────────┴─────────────────────────────┴───────────────────────────┴──────────────────┘
```

### Implementasi Transaksi Atomik Promosi Unit (`VehicleProcurementService.php`):
```php
public function approveProcurement(int $id, array $data, User $manager): VehicleInboundProcurement
{
    if (! in_array($manager->role, ['SALES_MANAGER', 'ADMIN', 'MANAGEMENT'], true)) {
        throw new AccessDeniedHttpException('Hanya Manager atau Admin yang berhak menyetujui penerbitan unit pengadaan.');
    }

    return DB::transaction(function () use ($id, $data, $manager) {
        $procurement = VehicleInboundProcurement::lockForUpdate()->findOrFail($id);

        if ($procurement->stage === 'APPROVED') {
            throw new BadRequestHttpException('Tiket pengadaan ini sudah disetujui sebelumnya.');
        }

        $sellingPrice = isset($data['selling_price']) ? $data['selling_price'] : $procurement->target_selling_price;
        $yardSlotLocation = $data['yard_slot_location'] ?? 'Showroom Main Bay';

        // Hitung otomatis ganjil-genap dari plat nomor polisi
        $platePolicy = null;
        if (! empty($procurement->plate_number)) {
            if (preg_match('/\d+/', $procurement->plate_number, $matches)) {
                $lastDigit = (int) substr($matches[0], -1);
                $platePolicy = ($lastDigit % 2 === 0) ? 'EVEN' : 'ODD';
            }
        }

        // 1. Buat unit kendaraan fisik di tabel master Vehicle (Status: AVAILABLE)
        $vehicle = Vehicle::create([
            'variant_id' => $procurement->variant_id,
            'vin' => $procurement->vin,
            'engine_number' => $procurement->engine_number,
            'plate_number' => $procurement->plate_number,
            'color' => $procurement->color,
            'odometer' => $procurement->actual_odometer ?? $procurement->expected_odometer,
            'manufacture_year' => $procurement->manufacture_year,
            'price' => $sellingPrice,
            'status' => 'AVAILABLE',
            'description' => "Pengadaan {$procurement->procurement_type} via Tiket #{$procurement->ticket_number}",
            'is_trade_in_stock' => $procurement->procurement_type === 'USED_TRADE_IN',
            'condition_type' => $procurement->condition_type,
            'bpkb_status' => $procurement->bpkb_status,
            'stnk_status' => $procurement->stnk_status,
            'tax_annual_expiry_date' => $procurement->tax_expiry_date,
            'tax_five_year_expiry_year' => $procurement->plate_expiry_year,
            'plate_policy' => $platePolicy,
            'yard_slot_location' => $yardSlotLocation,
            'purchase_cost' => $procurement->purchase_cost,
        ]);

        // 2. Salin seluruh foto fisik pengadaan ke tabel vehicle_photos
        $inboundPhotos = VehicleInboundPhoto::where('procurement_id', $procurement->id)->get();
        foreach ($inboundPhotos as $p) {
            $vehicle->photos()->create([
                'photo_url' => $p->photo_url,
                'is_primary' => $p->is_primary,
                'caption' => "Foto Inbound ({$p->photo_angle})",
            ]);
        }

        // 3. Catat riwayat mutasi status pertama kali
        VehicleStatusHistory::create([
            'vehicle_id' => $vehicle->id,
            'old_status' => 'AVAILABLE',
            'new_status' => 'AVAILABLE',
            'changed_by_id' => $manager->id,
            'notes' => "Unit dipromosikan dari Pengadaan #{$procurement->ticket_number} ke Showroom",
        ]);

        // 4. Perbarui tiket pengadaan menjadi APPROVED
        $procurement->update([
            'stage' => 'APPROVED',
            'manager_approver_id' => $manager->id,
            'manager_decision_date' => now(),
            'manager_notes' => $data['approval_notes'] ?? 'Disetujui untuk dipajang di Showroom',
            'created_vehicle_id' => $vehicle->id,
        ]);

        // 5. Catat jejak audit finansial dan operasional
        AuditLog::create([
            'user_id' => $manager->id,
            'action' => 'APPROVE_INBOUND_PROCUREMENT',
            'module' => 'PROCUREMENT',
            'record_id' => $procurement->id,
            'payload' => json_encode([
                'ticketNumber' => $procurement->ticket_number,
                'vehicleId' => $vehicle->id,
                'sellingPrice' => $sellingPrice,
            ]),
            'ip_address' => request()->ip(),
        ]);

        return $procurement->load(['variant.model.brand', 'createdVehicle', 'managerApprover']);
    });
}
```

---

## 13. Rekonstruksi Arsitektur Peran & Matriks Pemisahan Wewenang (RBAC Governance)

Modul inventaris dikendalikan oleh hierarki peran modern yang saling mengawasi (*checks and balances*):

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   STRUKTUR PERAN TIM INVENTARIS & ASET DEALER                          │
├────┬─────────────────────────────┬─────────────────────────────────────────────────────┤
│ NO │ ROLE OPERASIONAL            │ DESKRIPSI & TANGGUNG JAWAB KHUSUS                   │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 1  │ INVENTORY_OFFICE_STAFF      │ Staf Kantor Logistik: Input DO pabrikan, intake     │
│    │ (Administrasi Pengadaan)    │ used buy-in, input modal beli, eksekusi Cek         │
│    │                             │ Administrasi Tahap 1 & Tahap 2, dan kontrol berkas. │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 2  │ INVENTORY_FIELD_INSPECTOR   │ Teknisi Inspeksi Lapangan: Bertugas di bay inspeksi,│
│    │ (Inspektor Kualitas Fisik)  │ cek ketokan fisik VIN & mesin, cek 150 titik fisik, │
│    │                             │ ambil 8 sudut foto bukti, dan submit grade kelayakan│
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 3  │ INVENTORY_YARD_CONTROLLER   │ Pengendali Armada Lapangan: Mengatur alokasi slot   │
│    │ (Staf Parkir & Rekondisi)   │ parkir display, membawa unit ke salon detailing poles│
│    │                             │ bodi, dan mencatat pergerakan fisik unit.           │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 4  │ SALES_MANAGER / MANAGEMENT  │ Manajer Operasional / Owner: Pemegang otoritas      │
│    │ (Pimpinan Cabang / Direksi) │ tunggal Approval Gate masuk stok, penentu harga OTR,│
│    │                             │ diskon aging stock, dan persetujuan retur unit.     │
└────┴─────────────────────────────┴─────────────────────────────────────────────────────┘
```

### Matriks Wewenang Hak Akses Fitur Inventaris:

| Fitur / Tindakan Operasional | Staf Kantor Logistik | Inspektor Lapangan | Pengatur Parkir (Yard) | Tim Sales (All) | Manajer Operasional |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Input DO & Manifes Pra-Kedatangan** | **Eksekutor** | - | - | - | Supervisi |
| **Verifikasi Administrasi Tahap 1** | **Eksekutor** | - | - | - | Supervisi |
| **Konfirmasi Mobil Tiba di Bay** | - | **Eksekutor** | ✓ Bantu | - | - |
| **Inspeksi Fisik 150 Titik & Foto** | - | **Eksekutor** | - | - | - |
| **Verifikasi Pasca-Administrasi Tahap 2**| **Eksekutor** | - | - | - | Supervisi |
| **Relokasi Slot Parkir (Yard)** | - | - | **Eksekutor** | - | ✓ |
| **Approval Gate Masuk Stok Showroom**| Dilarang | Dilarang | Dilarang | Dilarang | **Otoritas Tunggal**|
| **Kunci Unit / Booking Konsumen** | - | - | - | **Eksekutor** | ✓ Override |
| **Lihat Modal Beli Dealer (`purchaseCost`)**| **Lihat & Input**| **Rahasia (Hidden)**| **Rahasia** | **Rahasia** | **Lihat Penuh** |
| **Lihat Stok Siap Jual (`AVAILABLE`)** | ✓ | ✓ | ✓ | **Katalog Sales**| ✓ Penuh |

---

## 14. Operasional Lanjutan Showroom (Yard Movement, Aging Stock Policy & QR Spec Sheet)

### 14.1 Manajemen Relokasi Fisik & Slot Parkir (Yard Movement Tracking)
Mobil di showroom seringkali dipindahkan untuk kebutuhan pameran, rotasi display, atau pencucian:
- Format Slot Lokasi: `Showroom Lantai 1 (Slot A-01 s/d A-10)`, `Mezzanine VIP Lantai 2`, `Pool Terbuka Belakang`, `Salon Detailing Bodi`, `Bay Servis Bengkel`.
- Setiap mutasi slot dicatat oleh `INVENTORY_YARD_CONTROLLER` sehingga sales dan konsumen tidak kesulitan mencari posisi fisik mobil saat inspeksi langsung.

### 14.2 Pengelolaan Umur Stok & Kebijakan Diskon Cuci Gudang (Aging Stock Policy)
Showroom mobil menanggung biaya bunga modal tertahan (*holding cost*):
- **0 – 30 Hari (Fresh Arrival):** Dijual dengan harga OTR reguler standar.
- **31 – 60 Hari (Normal Stock):** Pemantauan penawaran intensif oleh tim sales.
- **> 60 Hari (Slow Moving Stock):** Sistem memunculkan **Warning Tag Kuning** di dashboard Manajer.
- **> 90 Hari (Dead Stock / Modal Macet):** Sistem mengeluarkan alert rekomendasi otomatis kepada Manajer untuk melakukan **Revisi Harga Jual OTR (Price Markdown)** atau menerbitkan kupon promo diskon cuci gudang dealer.

### 14.3 Cetak Lembar Spek Kaca Mobil & QR Code Interaktif (Showroom Window Spec Sheet)
Saat mobil berstatus `AVAILABLE`:
- Staf dapat mencetak **Lembar Spek Kaca Mobil (Format A4 Standar Showroom Mewah)** via `WindowSpecSheetModal.tsx`.
- Lembar kaca memuat: Logo Showroom, Nama Varian, Tahun, Odometer, Transmisi, Fitur Utama, Harga Jual OTR, dan **Kode QR Interaktif**.
- Pengunjung showroom yang sedang melihat-lihat unit dapat memindai QR code tersebut dengan kamera ponsel untuk langsung membuka katalog digital di website dealer, melihat galeri foto 360°, dan menghitung simulasi cicilan kredit secara mandiri.

---

## 15. Peran & Interaksi Tim Sales terhadap Data Inventaris (Sales Touchpoints & State Mutation)

Pertanyaan mendasar dalam tata kelola showroom: **Apakah Sales boleh mengedit data mobil?**

### 15.1 Batasan Wewenang Sales (Principle of Least Privilege)
1. **Sales DILARANG KERAS Mengedit Spesifikasi Fisik & Finansial Baku:**
   - Sales tidak boleh mengedit: VIN, Nomor Mesin, Warna, Odometer asli, maupun Harga Modal Beli Dealer (*Purchase Cost*).
2. **Sales DILARANG Mengubah Status Mobil Secara Sepihak:**
   - Status mobil tidak boleh diubah hanya dengan menggeser dropdown tanpa adanya dokumen transaksi resmi yang mendasari.

### 15.2 Perubahan Status Didorong oleh Transaksi Resmi (Event-Driven State Mutation)
Perubahan status mobil oleh Sales hanya terjadi secara otomatis melalui peristiwa transaksi resmi:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│             BAGAIMANA AKTIVITAS SALES MEMUTASI STATUS UNIT KENDARAAN                   │
├────┬─────────────────────────────┬───────────────────────────┬────────────────────────┤
│ NO │ AKTIVITAS BISNIS SALES      │ MODUL PEMICU              │ DAMPAK TERHADAP INVENTARIS │
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 1  │ Konsumen Setor Booking Fee  │ Modul 04 (Sales SPK)      │ Status unit otomatis mutasi│
│    │ Kunci Unit Tanda Jadi       │ (`POST /api/sales/bookings`) dari AVAILABLE ➔ RESERVED. │
│    │                             │                           │ Waktu & nama sales dicatat.│
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 2  │ Masa Booking Habis / Batal  │ Modul 04 / Kasir          │ Status unit otomatis lepas │
│    │ Uang Tanda Jadi Refund      │ (`POST /api/sales/cancel`)│ dari RESERVED ➔ AVAILABLE. │
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 3  │ Pelunasan SPK / PO Leasing  │ Modul 05 (Kasir & Finansial) Status unit otomatis mutasi│
│    │ Diverifikasi Bagian Keuangan│ (`PATCH /api/payments/.../│ dari RESERVED ➔ SOLD       │
│    │                             │ verify`)                  │ (Terkunci permanen).       │
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 4  │ Pelaksanaan Uji Kendara     │ Modul 03 (Test Drives)    │ Status operasional sementara│
│    │ Bersama Calon Konsumen      │ (`POST /api/test-drives`) │ TEST_DRIVE & saat kembali  │
│    │                             │                           │ Odometer unit bertambah KM.│
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 5  │ Konsumen Mengajukan Tukar   │ Modul 06 (Trade-In)       │ Menerbitkan Tiket Staging  │
│    │ Tambah (Mobil Bekas Masuk)  │ (`POST /api/trade-in/...`)│ Pengadaan USED_TRADE_IN    │
│    │                             │                           │ ke antrean Modul 01.       │
└────┴─────────────────────────────┴───────────────────────────┴────────────────────────┘
```

---

## 16. Peta Integrasi Komprehensif Lintas Modul (Sintesis Lengkap Modul 01 dengan Modul 02 s/d 10)

Modul 01 (Inventaris Mobil) bertindak sebagai **jantung aset fisik dealer**. Berikut sintesis keterhubungan menyeluruh dengan 9 modul pendukung lainnya dalam ekosistem AutoMobil:

```
                                  ┌───────────────────────────────┐
                                  │      MODUL 01: INVENTORY      │
                                  │   (Physical Asset Lifecycle)  │
                                  └───────────────┬───────────────┘
                                                  │
         ┌──────────────────┬─────────────────────┼─────────────────────┬──────────────────┐
         ▼                  ▼                     ▼                     ▼                  ▼
┌─────────────────┐┌─────────────────┐  ┌──────────────────┐  ┌──────────────────┐┌──────────────────┐
│ MODUL 02: CRM   ││ MODUL 03: TEST  │  │ MODUL 04: SPK &  │  │ MODUL 05: KASIR  ││ MODUL 06: TRADE-IN
│ Wishlist Auto-  ││ DRIVE           │  │ BOOKING          │  │ & FINANSIAL      ││ Appraisal Intake │
│ Match & Inquiry ││ Buffer 2 Jam &  │  │ Atomic Lock &    │  │ Modal Beli & Laba││ Bridge ke Tiket  │
│ Respon Unit     ││ Odometer Sync   │  │ Limit Diskon OTR │  │ Kotor Unit       ││ Pengadaan 01     │
└─────────────────┘└─────────────────┘  └──────────────────┘  └──────────────────┘└──────────────────┘
         │                  │                     │                     │                  │
         ├──────────────────┴─────────────────────┼─────────────────────┴──────────────────┤
         ▼                                        ▼                                        ▼
┌─────────────────┐                      ┌──────────────────┐                     ┌──────────────────┐
│ MODUL 07: BENGKEL                      │ MODUL 08: AFTERSALES                   │ MODUL 09: AI     │
│ Internal Work Order Rekondisi          │ BASTK Serah Terima,                    │ GOOGLE GEMINI    │
│ & Mutasi Onderdil (HPP Unit)           │ Garansi VIN, & Servis PKB              │ Zero-Hallucination Grounding
└─────────────────┘                      └──────────────────┘                     └──────────────────┘
                                                  │
                                                  ▼
                                         ┌──────────────────┐
                                         │ MODUL 10: REPORTS│
                                         │ Valuasi Inventaris &
                                         │ Analisis Aging Stock
                                         └──────────────────┘
```

### 16.1 Modul 01 x Modul 02 (CRM, Leads & Sales Pipeline)
- **Mesin Pencocokan Otomatis Stok ke Pembeli (Lead Wishlist Auto-Matching):**  
  Ketika sebuah mobil disetujui manajer dan berstatus `AVAILABLE`, sistem memicu kueri otomatis ke tabel `customer_wishlists` (mencocokkan merek, model seri, transmisi, dan rentang harga). Jika cocok, sistem mengirimkan notifikasi prioritas tinggi (*High-Priority Match Notification*) ke sales penanggung jawab prospek: *"Unit Honda HR-V 2023 baru saja ready di showroom! Segera hubungi prospek Budi Santoso."*
- **Penanganan Pesan Masuk (Inquiry Triage) & Walk-In Intake:**  
  Admin Digital CRM merespons pertanyaan calon pembeli yang masuk dari website atau WhatsApp dengan mengecek ketersediaan unit fisik real-time di Modul 01, lalu membagikan ringkasan spesifikasi mobil dan kartu inspeksi digital dalam satu klik via `WhatsAppShareModal.tsx` atau `WindowSpecSheetModal.tsx`. Registrasi prospek datang langsung di showroom ditangani instan via `POST /api/crm/leads/walk-in` dengan mengaitkan preferensi unit fisik aktif.

### 16.2 Modul 01 x Modul 03 (Test Drive Management)
- **Prasyarat Status Armada Uji (Invariant TC-DRV-01):**  
  Hanya mobil yang berstatus `AVAILABLE` di Modul 01 yang dapat dipilih dalam kalender sesi uji kendara. Mobil yang berstatus `RESERVED` atau sedang di bengkel poles `IN_WORKSHOP` terkunci secara sistem.
- **Buffer 2 Jam Antar-Sesi pada Armada yang Sama:**  
  Sistem secara otomatis menolak penjadwalan dua sesi uji kendara berurutan jika jeda istirahatnya kurang dari 2 jam (untuk pendinginan mesin, cuci kilat, dan pengecekan bensin).
- **Mutasi Odometer Otomatis Pasca Uji Kendara:**  
  Saat mobil kembali dari jalan raya umum dan sesi diselesaikan (`TestDrivesController@complete`), angka odometer kepulangan otomatis meng-update atribut `odometer` mobil fisik di Modul 01.

### 16.3 Modul 01 x Modul 04 (Sales Order / SPK & Booking Management)
- **Penguncian Atomik Unit (Invariants TC-INV-01 & TC-INV-02):**  
  Saat konsumen membayar uang tanda jadi booking (`POST /api/sales/bookings`), sistem mengunci row kendaraan dengan `Vehicle::lockForUpdate()` dan mengubah status unit dari `AVAILABLE` menjadi `RESERVED`.
- **Masa Kadaluwarsa Booking (Countdown Expiration):**  
  Booking fee memiliki batas masa aktif (contoh: 7 hari kalender). Jika hingga batas waktu tersebut kasir belum memverifikasi bukti pelunasan DP atau PO leasing, status mobil secara otomatis lepas kembali menjadi `AVAILABLE`.
- **Pengendalian Batas Diskon OTR (Invariant TC-FIN-01):**  
  Sales hanya dapat memberikan diskon harga mobil hingga batas maksimal **Rp 5.000.000**. Diskon di atas batas tersebut wajib diverifikasi oleh `SALES_MANAGER` sebelum SPK dapat diproses.

### 16.4 Modul 01 x Modul 05 (Kasir, Pembayaran & Rekonsiliasi Finansial)
- **Voucher Pengeluaran Kas Modal (Cash Outflow Disbursement):**  
  Persetujuan tiket pengadaan unit (beli mobil baru ke ATPM atau beli mobil bekas dari konsumen) otomatis menerbitkan draf permohonan pengeluaran kas modal (*Purchase Cost Voucher*) ke meja kasir keuangan dealer.
- **Kalkulasi Laba Kotor Per Unit Kendaraan (Unit Gross Margin Engine):**  
  Saat mobil terjual lunas, sistem menghitung otomatis keuntungan bersih per unit:
  $$\text{Unit Gross Profit} = \text{Harga Jual Final (OTR)} - \text{Harga Modal Beli (Purchase Cost)} - \text{Biaya Rekondisi Salon Bengkel} - \text{Diskon}$$

### 16.5 Modul 01 x Modul 06 (Tukar Tambah / Trade-In & Penilaian)
- **Jembatan Tiket Staging Pengadaan Trade-In:**  
  Saat konsumen mengajukan tukar tambah di Modul 06, sistem otomatis menerbitkan tiket antrean pengadaan baru di Modul 01 dengan kategori `USED_TRADE_IN`.
- **Penilaian Kondisi & Penebusan Leasing Lama:**  
  Inspektor lapangan menguji fisik mobil lama konsumen di bay inspeksi Modul 01. Nilai taksiran bersih (*net appraisal price*—setelah dipotong sisa pokok hutang leasing lama jika BPKB masih tersandera) langsung memotong nilai DP pembelian mobil baru pada SPK Modul 04.
- **Transisi Menjadi Stok Showroom:**  
  Setelah unit lama diserahkan dan disetujui manajer, mobil bekas tersebut resmi menjadi stok aktif Modul 01 dengan flag `is_trade_in_stock = true`.

### 16.6 Modul 01 x Modul 07 (Bengkel, Rekondisi Showroom & Suku Cadang)
- **Penerbitan Internal Work Order (SPK Rekondisi Salon):**  
  Jika hasil checklist inspeksi lapangan di Modul 01 menemukan baret bodi, oli kotor, atau kampas rem aus, sistem otomatis menerbitkan **Internal Work Order** ke Modul 07 Bengkel.
- **Pemotongan Stok Suku Cadang Atomik (Invariants TC-WKS-01 & TC-WKS-02):**  
  Penggantian oli, filter, atau kampas rem secara atomik memotong stok gudang suku cadang. Biaya onderdil dan jasa mekanik otomatis diakumulasikan ke dalam atribut `estimated_repair_cost` mobil fisik sebagai penambah biaya modal HPP.
- **Isolasi Status Display:**  
  Selama perbaikan berlangsung, slot parkir unit berstatus `Salon Detailing / Bengkel` sebelum diizinkan dipajang di showroom lantai utama.

### 16.7 Modul 01 x Modul 08 (Layanan Purna Jual, Serah Terima & Garansi Resmi)
- **Dokumen Berita Acara Serah Terima Kendaraan (BASTK):**  
  Saat mobil diserahkan ke alamat konsumen, sistem mencetak dokumen legal BASTK yang memuat nomor rangka (VIN), nomor mesin, dan catatan odometer akhir dari Modul 01.
- **Aktivasi Polis Garansi Dealer Otomatis:**  
  Penandatanganan BASTK otomatis mengaktifkan polis garansi resmi dealer (36 bulan atau 100.000 KM) yang mengikat nomor VIN tersebut di tabel `warranties`.
- **Pengingat Servis Rutin & Pajak PKB Tahunan:**  
  Modul purna jual memantau tanggal jatuh tempo pajak tahunan (`tax_annual_expiry_date`) yang diinput di Modul 01 untuk mengirimkan pesan WhatsApp pengingat otomatis kepada pemilik kendaraan.

### 16.8 Modul 01 x Modul 09 (Asisten Cerdas AI Google Gemini 1.5 Flash)
- **Zero-Hallucination Grounding (RAG Context Stok Riil):**  
  Asisten AI yang melayani pengunjung di website publik mengambil konteks pengetahuan dinamis langsung dari tabel `vehicles` yang berstatus `AVAILABLE`.
- **Guardrails Ketat (Invariants TC-AI-01 s/d TC-AI-03):**  
  AI beroperasi dalam mode **strictly read-only**. AI dilarang keras mengubah status mobil di basis data, menyetujui diskon sepihak, atau membocorkan harga modal beli dealer (`purchase_cost`).
- **Pencarian Cerdas Bahasa Alami:**  
  Konsumen dapat bertanya dalam bahasa Indonesia sehari-hari: *"Tolong carikan mobil matik 7-penumpang plat genap budget di bawah Rp 400 juta"*, dan AI menyaring secara akurat armada yang tersedia di Modul 01.

### 16.9 Modul 01 x Modul 10 (Dashboard Telemetri Eksekutif & 15 Laporan Operasional)
- **Telemetri Valuasi Modal Inventaris:**  
  Total nilai modal yang terparkir di showroom dihitung dari agregasi `SUM(purchase_cost)` untuk seluruh armada berstatus `AVAILABLE` dan `RESERVED`.
- **Peringatan Umur Parkir Mobil (Aging Stock Telemetry):**  
  Mengisi Laporan #3 (Laporan Stok & Perputaran Unit Showroom) serta kartu telemetri *Holding Cost & Dead Stock* pada dashboard Direksi untuk mendeteksi unit yang parkir $>60$ hari (peringatan kuning) dan $>90$ hari (peringatan merah modal macet).

---

## 17. Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)

1. **Selaras Penuh dengan Ruang Lingkup Proposal PDF (`Kelompok 1 - AutoMobil.pdf`):**
   - Bab 2.3.2 & 3.2 PDF menetapkan kewajiban modul *Vehicle and Inventory Management* dengan fitur: *Vehicle catalog, listing, specification, photos, status, availability, history, allocation, trade-in*.
   - Bab 1.5 PDF menetapkan adanya peran pengguna *Inventory Staff* dan *Management*.
2. **Kesesuaian Implementasi Fullstack Laravel Monolith:**
   - Seluruh 11 tabel staging dan master aktif terpetakan secara presisi di migration Laravel (`database/migrations/`) dan model Eloquent (`app/Models/`).
   - Seluruh transaksi bisnis kritikal dibungkus dalam boundary transaksi ACID `DB::transaction()` dan row locking `lockForUpdate()`.
   - Antarmuka frontend React 19 (`resources/js/pages/dashboard/inventory/`) menerapkan standar desain monokrom mewah, dukungan dwibahasa terpusat, dan responsif tablet.
3. **Penyempurnaan Rekayasa Profesional:**
   - Menghapus asumsi naif "modal popup sederhana" dan menggantikannya dengan arsitektur industri showroom nyata: **Two-Stage Administrative Audit**, **Kalender Perencanaan Towing**, **150-Point Physical Inspection Checklist**, dan **Managerial Approval Gate**.

---

## 18. Catatan Kualitas Rekayasa & Verifikasi Pengujian Otomatis (Quality Gate)

Untuk menjamin reliabilitas operasional sistem di lingkungan produksi, Modul 01 telah melewati verifikasi kualitas bertingkat:

1. **Pengujian Unit & Fitur PHPUnit (`php artisan test`):**
   - Sebanyak **19 skenario pengujian fitur** (`tests/Feature/BusinessInvariantsTest.php`) telah dieksekusi dengan **101 assertions** lulus bersih (100% pass).
   - Menguji secara mendalam:
     - Siklus hidup antrean staging pengadaan unit dari tiket `PRE_ADMIN_DRAFT`, verifikasi berkas `PRE_ADMIN_VERIFIED`, inspeksi fisik lapangan `INSPECTION_COMPLETE`, hingga persetujuan pasca-inspeksi `PENDING_APPROVAL`.
     - Promosi atomik unit ke tabel `vehicles` dengan pemetaan lengkap atribut: nomor plat polisi, kalkulasi ganjil-genap `plate_policy`, sinkronisasi tanggal pajak PKB `tax_annual_expiry_date`, tahun kaleng plat `tax_five_year_expiry_year`, penyalinan galeri foto, pencatatan status history, dan buku audit log.
     - Penegakan otorisasi peran (RBAC): staf biasa ditolak saat mencoba menyetujui promosi unit (`AccessDeniedHttpException` 403).
     - Pencegahan *double approval* (penolakan dengan `BadRequestHttpException` 400).
2. **Verifikasi Kompilasi Frontend TypeScript & Vite (`npm run build`):**
   - Seluruh modul antarmuka React 19 (`resources/js/pages/dashboard/inventory/`) terkompilasi bersih tanpa peringatan tipe data (`0 TypeScript compilation errors`).
3. **Pemberantasan Cacat Kode Kritis (Bug Clearance):**
   - Menghilangkan bug impor kelas palsu `ForbiddenHttpException` dan menggantikannya dengan standar resmi Symfony `AccessDeniedHttpException`.
   - Menambahkan kalkulasi otomatis `plate_policy` dan pemetaan tanggal jatuh tempo pajak pada saat unit disetujui manajer.

---

*Dokumen ini merupakan cetak biru rekayasa resmi Modul 01 AutoMobil IMS pada arsitektur Fullstack Laravel Monolith.*  
*Disahkan oleh Tim Pengembang AutoMobil IMS (Tino, Budi, Farhan, Deden, Surya, Tama, Putra).*
