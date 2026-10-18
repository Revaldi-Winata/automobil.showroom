# SYSTEM DESIGN SPECIFICATION
## AutoMobil – Integrated Dealer Management System (IMS)

---

## 1. Executive Summary & System Objectives

AutoMobil adalah **Integrated Dealer Management System (IMS)** berbasis web yang dirancang untuk mengintegrasikan seluruh siklus operasional dealer otomotif modern dalam satu platform terpusat. Sistem ini menggabungkan:
1. **Customer Engagement & Public Discovery:** Katalog publik, simulasi kredit interaktif, pengajuan test drive, inquiry, serta **AI Vehicle Assistant** berbasis Google Gemini.
2. **Commercial & Sales Operations:** Pengelolaan Lead/CRM, penerbitan Quotation bertingkat, Booking unit kendaraan, negosiasi tukar tambah (*Trade-In*), aplikasi pembiayaan (*Financing*), dan penerbitan *Sales Order* (SO).
3. **Financial & Transactional Governance:** Pencatatan dan verifikasi pembayaran multimetode (booking fee, down payment, pelunasan), pelacakan outstanding balance, serta penanganan refund terkontrol.
4. **After-Sales & Workshop Lifecycle:** Serah terima unit (*Vehicle Handover*) dengan inspeksi 10-titik, aktivasi garansi, penjadwalan servis berkala, penerbitan *Work Order* mekanik, serta pemotongan inventaris suku cadang (*Spare Parts*) secara otomatis dan konsisten.
5. **Executive Governance & Analytics:** Dasbor operasional berbasis 8 hak akses peran (*Role-Based Access Control*) dan agregasi metrik performa dealer.

### 1.1 Tim Pengembang & Batasan Kepemilikan (WBS)
Sesuai kesepakatan tata kelola proyek (*Project Governance* pada Proposal PT. SolusiWeb Teknologi):
* **Faiz Rizqi Hanafi (Frontend Public & Customer Portal):** Bertanggung jawab penuh atas portal publik pelanggan (Landing page, Katalog mobil, Form test drive & inquiry publik, Widget kalkulator kredit, Floating drawer chat AI, dan Tracker status profil pelanggan). Faiz **tidak** menangani dasbor backoffice internal staf.
* **Revaldi Winata (Backend Core, Architect & Full Backoffice Dashboards):** Bertanggung jawab atas seluruh arsitektur sistem, skema basis data Prisma ORM, REST API NestJS, RBAC & keamanan, integrasi AI, serta **seluruh UI Dasbor Backoffice untuk 7 peran internal** (Sales, Sales Manager, Inventory Staff, Finance Staff, Workshop Staff, Admin, dan Management).
* **Rendy Wijaya (Quality Assurance, Testing & Dokumentasi):** Bertanggung jawab atas pengujian fungsional dan integrasi (Postman / Thunder Client suites), validasi business rules, pelacakan defect/bug, penyusunan User Manual, serta materi presentasi final.

### 1.2 Batasan Ruang Lingkup Proyek (Scope of Work & Boundaries)
Berdasarkan Dokumen Proposal Resmi (*Kelompok 1 - AutoMobil.pdf* Bab 2.3, 2.4, 2.5, dan 2.6):

#### A. In Scope (11 Functional Modules)
1. Identity and Access Management (8 Roles, JWT, RBAC)
2. Vehicle and Inventory Management (Katalog, Stok, Alokasi, Mutasi)
3. Customer Relationship Management (Customer, Lead, Inquiry, Follow-Up, Sales Pipeline)
4. Sales Management (Opportunity, Quotation bertingkat, Negosiasi, Booking, Sales Order)
5. Test Drive Management (Request, Jadwal, Eksekusi, Feedback, Resolusi Konflik)
6. Financing and Trade-in (Simulasi Kredit assistive, Inspeksi & Appraisal Mobil Lama)
7. Transaction and Financial Management (Pencatatan Pembayaran, Booking Fee, Verifikasi Kasir, Refund)
8. After-Sales Management (Serah Terima 10-Titik, Garansi 3 Tahun/100.000 KM, Pengingat Servis)
9. Workshop and Spare Parts (Work Order, Mekanik, Pemotongan Suku Cadang, Ambang Batas Minimum)
10. Dashboard and Reporting (Dasbor Peran Spesifik, Laporan Penjualan/Servis/Inventaris)
11. AI Vehicle Assistant (Google Gemini Flash LLM untuk pencarian & rekomendasi bahasa natural)

#### B. Out of Scope (10 Batasan Absolut Proposal Bab 2.4)
Fitur dan pekerjaan berikut **eksplisit tidak termasuk** dalam Scope of Work 16 minggu:
1. **Payroll Management:** Pengelolaan gaji, tunjangan, potongan, dan administrasi payroll karyawan.
2. **Full Accounting System:** General ledger, chart of accounts, journal, financial statement, tax accounting, dan bank reconciliation.
3. **Payment Gateway:** Pemrosesan pembayaran otomatis langsung melalui payment provider (transaksi menggunakan pencatatan manual & verifikasi slip bukti transfer).
4. **Mobile Application:** Aplikasi native Android atau iOS (aplikasi berbasis web responsif).
5. **Multi-Branch Management:** Pengelolaan beberapa cabang dealer dalam satu sistem database terdistribusi.
6. **LLM Development:** Training, pre-training, fine-tuning, dan pengembangan model bahasa mandiri (menggunakan API LLM yang sudah tersedia).
7. **Hardware Integration:** Integrasi langsung dengan perangkat keras dealer atau perangkat IoT bengkel.
8. **Advanced AI:** Predictive analytics, autonomous agent, computer vision, dan voice-based AI.
9. **Unspecified Third-Party Integration:** Integrasi dengan layanan pihak ketiga yang belum ditentukan dalam SOW.
10. **Enterprise System Integration:** Integrasi dengan ERP eksternal, HRIS, atau enterprise system pihak ketiga.

#### C. Future Enhancement (Proposal Bab 2.5)
12 Fitur dan integrasi berikut dapat dikembangkan pasca periode delivery 16 minggu melalui mekanisme *Change Request* atau *Project Extension*:
1. **WhatsApp Business API Integration:** Pengiriman notifikasi otomatis untuk reminder servis, status booking, dan update approval kredit langsung ke WhatsApp pelanggan.
2. **External Financing Provider Integration:** Integrasi langsung (API handshake) dengan core system perbankan dan leasing mitra (BCA Finance, MTF, ACC, Adira).
3. **External Vehicle Data Integration:** Sinkronisasi katalog spesifikasi teknis dan valuasi harga pasar mobil bekas dari basis data otomotif pihak ketiga.
4. **Payment Gateway Integration:** Pembayaran instan via Virtual Account otomatis, QRIS, dan kartu kredit.
5. **Mobile Application:** Pembuatan aplikasi mobile native iOS dan Android untuk portal pelanggan dan inspektur lapangan.
6. **Multi-Branch Management:** Pengelolaan jaringan showroom multi-cabang, perpindahan inventaris antar-cabang, dan konsolidasi finansial holding.
7. **Full Accounting System:** Buku besar umum (General Ledger), jurnal otomatis, laporan laba rugi, dan rekonsiliasi mutasi rekening bank otomatis.
8. **Payroll Management:** Sistem penggajian komprehensif, komisi penjualan berjenjang, dan pajak penghasilan staf.
9. **Advanced AI:** Agen pemeliharaan otonom dan pengenalan pelat nomor otomatis via kamera bengkel (*Computer Vision*).
10. **Advanced Business Intelligence:** OLAP data warehousing dan analisis tren pasar makro otomotif.
11. **Predictive Sales Analytics:** Prediksi peluang closing dan rekomendasi diskon optimal berbasis pembelajaran mesin.
12. **Voice-based AI Assistant:** Asisten suara cerdas untuk reservasi servis dan konsultasi kendaraan secara interaktif.

#### D. Project Assumptions (Proposal Bab 2.6)
* Durasi proyek: 4 bulan (16 minggu).
* Tim pengembang: 3 orang mahasiswa / engineer PT. SolusiWeb Teknologi.
* Aplikasi berbasis web Single Page Application (React) dan RESTful API (NestJS).
* Lingkungan eksekusi: Localhost development environment dengan MySQL 8.x.

---

## 2. Requirement Gap Analysis & Corrections (Perbaikan Kesalahan Requirement)

Berdasarkan audit komparatif antara Proposal Proyek (`Kelompok 1 - AutoMobil.pdf`), dokumen teknis awal (`docs/`), dan implementasi basis data, ditemukan sejumlah celah, inkonsistensi relasional, dan risiko konkurensi. Berikut adalah **8 Perbaikan Requirement Kritis** yang ditetapkan dalam System Design ini:

| No | Komponen Requirement | Kondisi Awal (Dokumen / Skema Lama) | Masalah / Risiko Arsitektural | Perbaikan & Keputusan Desain Baru |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Trade-In Lifecycle & Relasi Sales Order** | `TradeInRecord` memiliki relasi `salesOrderId Int @unique` mandatory (Cascade delete). | Data penilaian appraisal mobil lama pelanggan tidak dapat dibuat sebelum `SalesOrder` diterbitkan. Padahal inspeksi dan appraisal terjadi di tahap negosiasi/quotation. Jika transaksi batal sebelum SO dibuat, riwayat appraisal tidak bisa disimpan. | `salesOrderId` diubah menjadi **opsional (`Int? @unique`)** dan ditambahkan relasi ke `Customer`/`Lead`. Siklus hidup Trade-In diperjelas: `PENDING_INSPECTION` $\rightarrow$ `APPRAISED` $\rightarrow$ `OFFERED` $\rightarrow$ `ACCEPTED` (ditautkan ke SO saat diterbitkan) atau `REJECTED`. Tambahkan atribut `vin` dan `engineNumber` opsional untuk kebutuhan onboarding stok mobil bekas. |
| **2** | **Relasi Pembayaran Booking Fee pada Payment** | `Payment` hanya memiliki foreign key `salesOrderId Int?` dan `workOrderId Int?`. | Pembayaran *Booking Fee* terjadi sebelum `SalesOrder` dibuat. Tanpa foreign key `bookingId`, pembayaran booking fee tidak dapat dikaitkan langsung ke entitas `Booking`, bukti transfer tidak terlacak di tahap booking, dan rekonsiliasi saat konversi ke SO rawan inkonsistensi. | Tambahkan field **`bookingId Int?`** pada entitas `Payment` dengan relasi opsional ke model `Booking`. Saat `SalesOrder` diterbitkan, sistem memvalidasi rekonsiliasi pembayaran booking fee sebagai `bookingFeeCredit`. |
| **3** | **Konkurensi & Locking Unit Kendaraan (Booking Window)** | Booking langsung mengunci status kendaraan dari `AVAILABLE` ke `RESERVED` selama 7 hari. | Jika booking berstatus `PENDING` langsung mengunci mobil selama 7 hari sebelum pembayaran diverifikasi, satu customer dapat melakukan spam booking tanpa membayar dan membekukan seluruh stok showroom (*Denial of Inventory*). | Diterapkan **Two-Phase Reservation (Soft Lock vs Hard Lock)**:<br>1. *Soft Lock (Pending):* Diberikan *Payment Grace Period* 24 jam (`expiresAt` = $T+24$ jam). Unit ditandai `HOLD_PENDING_PAYMENT` (atau tetap available bersyarat).<br>2. *Hard Lock (Confirmed):* Setelah pembayaran booking fee diverifikasi oleh Finance, status kendaraan resmi menjadi `RESERVED` selama 7 hari.<br>3. *TTL Cleanup Cron:* Jika grace period habis tanpa pembayaran terverifikasi, booking menjadi `EXPIRED` dan status unit kembali sepenuhnya `AVAILABLE`. |
| **4** | **Resolusi Identitas Customer (Online vs Walk-in)** | `Customer.identityNumber` bersifat `@unique`. `Customer` dibuat terpisah oleh Sales (walk-in) dan Register online. | Ketika pelanggan walk-in yang sudah didaftarkan oleh Sales di showroom kemudian melakukan registrasi mandiri di web dengan NIK atau email yang sama, terjadi pelanggaran *Unique Constraint* (`P2002`) yang menggagalkan registrasi. | Diimplementasikan logika **Customer Identity Resolution**: Saat registrasi online (`POST /api/auth/register`), backend memeriksa apakah ada profil `Customer` tanpa `userId` yang memiliki kecocokan `identityNumber`, `email`, atau `phone`. Jika ditemukan, record `Customer` tersebut ditautkan ke akun `User` yang baru dibuat tanpa duplikasi data. |
| **5** | **Timing Pemotongan Stok Suku Cadang Workshop** | Suku cadang dideplesi dari stok hanya saat `WorkOrder` beralih ke status `COMPLETED`. | Jika servis memakan waktu beberapa hari dan mekanik sudah mengambil komponen fisik dari gudang, sistem masih mencatat stok tersedia. Hal ini menimbulkan *Phantom Stock* dan risiko mekanik lain mengalokasikan komponen yang sama, memicu kegagalan stok saat WO diselesaikan. | Siklus stok suku cadang dibagi menjadi tahap **Alokasi & Konsumsi**:<br>Komponen langsung dipotong/dialokasikan saat Work Order berstatus `IN_PROGRESS` (komponen diambil dari gudang). Jika WO dibatalkan (`CANCELLED`), sistem menjalankan mutasi pengembalian otomatis (*restock reversal*) via `SparePartStockHistory`. |
| **6** | **Aturan Kelayakan Unit untuk Test Drive** | Dokumen menyatakan Test Drive hanya berlaku untuk kendaraan berstatus `AVAILABLE`. | Pelanggan yang telah membayar booking fee dan mobilnya berstatus `RESERVED` tidak dapat melakukan final test drive sebelum pelunasan. Selain itu, belum ada mitigasi jika mobil yang dijadwalkan test drive di-booking pihak lain. | 1. Pelanggan yang memegang booking aktif untuk suatu unit diizinkan mengajukan test drive pada unit tersebut.<br>2. Jika unit `AVAILABLE` di-booking pihak ketiga, sistem secara otomatis memberi notifikasi kepada Sales PIC untuk menawarkan penjadwalan ulang (*reschedule*) ke unit sejenis. |
| **7** | **Ketertelusuran Garansi Purna Jual & Handover** | Model `Warranty` hanya berelasi dengan `Vehicle`, tanpa referensi ke faktur penjualan atau serah terima. | Garansi resmi dealer dimulai pada saat serah terima fisik unit kepada pemilik terdaftar. Tanpa referensi order, tidak ada jejak apakah garansi tersebut milik pembeli pertama atau pemilik kedua pasca trade-in. | Model `Warranty` ditautkan ke **`salesOrderId`** dan tanggal mulai garansi (`startDate`) dikunci tepat pada tanggal aktual serah terima (`VehicleHandover.actualHandoverDate`). |
| **8** | **Guardrail Data & Keamanan AI Vehicle Assistant** | AI Assistant menerima query bebas dan mengakses konteks basis data. | Risiko *Prompt Injection*, halusinasi harga diskon yang belum disetujui, serta kebocoran margin finansial internal dealer ke publik. | AI Assistant diisolasi dalam arsitektur **Assistive Read-Only Guardrail**: Sistem backend melakukan sanitasi input, hanya menyuntikkan *public whitelist attributes* (Merk, Model, Varian, Transmisi, Bahan Bakar, Kapasitas Kursi, Harga Resmi OTR), dan melarang akses terhadap data margin biaya, data pelanggan lain, maupun mutasi data transaksi. |

---

## 3. High-Level System Architecture

Sistem mengadopsi pola **Modular Monolith** pada backend dan **Single Page Application (SPA)** modern pada frontend, diorganisasikan dalam satu monorepo yang terpisah rapi (*Decoupled Monorepo Structure*).

### 3.1 C4 Level 1 – System Context Diagram

```mermaid
flowchart TB
    CustomerUser["Pelanggan (Customer)\n[Web Browser]"]
    StaffUser["Staf Dealer & Manajemen\n(Sales, Workshop, Finance, Admin)\n[Web Browser]"]

    subgraph AutoMobil_System ["AutoMobil Platform (Integrated Dealer Management System)"]
        PublicApp["Customer Portal & Public Web\n(React 19 + Vite - Faiz)"]
        BackofficeApp["Backoffice ERP & Dashboards\n(React 19 + shadcn/ui - Revaldi)"]
        BackendCore["Backend Core API Server\n(NestJS Modular Monolith - Revaldi)"]
        DB[(MySQL 8.x Database\nPrisma ORM)]
    end

    GeminiAI["Google Gemini API\n(Flash 2.5 LLM Service)"]
    LocalDisk["Persistent File Storage\n(Uploads: Foto Kendaraan & Dokumen)"]

    CustomerUser -->|Katalog, Simulasi Kredit, Test Drive, AI Chat| PublicApp
    StaffUser -->|CRM, Quotation, Booking, Kasir, Servis, Inventaris| BackofficeApp

    PublicApp -->|HTTPS REST API / JSON| BackendCore
    BackofficeApp -->|HTTPS REST API / JSON (JWT RBAC)| BackendCore

    BackendCore -->|Query & ACID Transactions| DB
    BackendCore -->|Prompts & Inventory Context| GeminiAI
    BackendCore -->|Simpan/Baca Berkas Fisik| LocalDisk
```

### 3.2 C4 Level 2 – Container & Tier Layering

```mermaid
flowchart TD
    subgraph PresentationTier ["1. Presentation Tier (Frontend Client - React 19 + Vite 6)"]
        subgraph CustomerPortal ["Customer-Facing Portal (Faiz Rizqi Hanafi)"]
            P_Home["Landing Page & Showcase"]
            P_Catalog["Vehicle Catalog & Filters"]
            P_Detail["Vehicle Detail & Specs"]
            P_TestDrive["Test Drive Booking Modal"]
            P_Credit["Interactive Financing Simulator"]
            P_AIChat["Floating AI Assistant Drawer"]
            P_Profile["Customer Order Tracker"]
        end
        subgraph BackofficeERP ["Role-Guarded Backoffice (Revaldi Winata)"]
            B_Auth["Staff Authentication Page"]
            B_CRM["CRM Pipeline & Lead Kanban"]
            B_Sales["Quotation & Sales Order Manager"]
            B_Inventory["Inventory & Vehicle Stock CRUD"]
            B_Finance["Payment Verification & Ledger"]
            B_Workshop["Work Orders & Mechanic Dispatch"]
            B_SpareParts["Parts Catalog & Stock Adjuster"]
            B_Analytics["Executive Analytics (Recharts)"]
        end
    end

    subgraph GatewayTier ["2. API Gateway & Security Interceptors Tier"]
        CORS_Guard["CORS Protection & Rate Limiter"]
        Auth_Guard["JWT Auth Guard & RolesGuard (@Roles)"]
        Validation_Pipe["ValidationPipe (class-validator & DTOs)"]
        Transform_Interceptor["Response Envelope & Logging Interceptor"]
        Swagger_Doc["OpenAPI / Swagger Engine (/api/docs)"]
    end

    subgraph ApplicationTier ["3. Application Tier (NestJS Modular Monolith Core)"]
        AuthModule["AuthModule"]
        UserModule["UserModule"]
        VehicleModule["VehicleModule"]
        CRMModule["CRMModule"]
        TestDriveModule["TestDriveModule"]
        SalesModule["SalesModule"]
        FinanceModule["FinanceModule"]
        TransactionModule["TransactionModule"]
        AfterSalesModule["AfterSalesModule"]
        WorkshopModule["WorkshopModule"]
        SparePartsModule["SparePartsModule"]
        ReportingModule["ReportingModule"]
        AIModule["AIAssistantModule"]
    end

    subgraph PersistenceTier ["4. Persistence & External Services Tier"]
        PrismaService["Prisma ORM Data Access Engine"]
        MySQL_DB[("MySQL 8.x Database\n(InnoDB Engine, Foreign Keys, Indexes)")]
        External_LLM["Google Gemini API Service"]
        Media_Storage["Local Storage (/uploads)"]
    end

    PresentationTier --> GatewayTier
    GatewayTier --> ApplicationTier
    ApplicationTier --> PrismaService
    PrismaService --> MySQL_DB
    AIModule --> External_LLM
    VehicleModule --> Media_Storage
    TransactionModule --> Media_Storage
    AfterSalesModule --> Media_Storage
```

---

## 4. Security, Identity & RBAC Matrix

### 4.1 Mekanisme Otentikasi Stateless JWT
1. **Penerbitan Token:** Setiap permintaan otentikasi yang berhasil (`POST /api/auth/login`) menghasilkan `accessToken` berbasis HMAC-SHA256 (masa aktif 1 jam) dan `refreshToken` (masa aktif 7 hari).
2. **Klaim Token (JWT Payload):**
   ```json
   {
     "sub": 14,
     "email": "revaldi@automobil.local",
     "role": "ADMIN",
     "fullName": "Revaldi Winata",
     "customerId": null,
     "iat": 1775640000,
     "exp": 1775643600
   }
   ```
3. **Pipeline Otorisasi:**
   * `JwtAuthGuard`: Memverifikasi integritas signature dan tanggal kedaluwarsa token dari header `Authorization: Bearer <token>`.
   * `RolesGuard`: Mengevaluasi metadata peran yang dideklarasikan melalui decorator `@Roles(...)` pada controller/endpoint terhadap properti `req.user.role`.

### 4.2 Matriks Hak Akses Peran (RBAC Permission Matrix)

| Domain Fungsional | Customer | Sales | Sales Manager | Inventory Staff | Finance Staff | Workshop Staff | Admin | Management |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Katalog & AI Assistant** | Read/Use | Read/Use | Read/Use | Read/Use | Read/Use | Read/Use | Read/Use | Read/Use |
| **Profil Sendiri** | CRUD | CRUD | CRUD | CRUD | CRUD | CRUD | CRUD | CRUD |
| **Manajemen Pengguna Staf** | - | - | - | - | - | - | **Full CRUD** | Read |
| **Master Kendaraan & Stok** | View Public | View | View | **Full CRUD** | View | View | **Full CRUD** | View |
| **CRM & Lead Pipeline** | Submit Inq | Kelola Milik | **Kelola Tim** | - | - | - | **Full** | View Stats |
| **Test Drive** | Request Milik | Eksekusi | Supervisi | Read | - | - | **Full** | View Stats |
| **Quotation** | View Milik | Buat/Ubah | **Approve Diskon**| View | View | - | **Full** | View Stats |
| **Booking Kendaraan** | Submit Form | Buat/Followup| Batal/Override | Read | Read Verif | - | **Full** | View Stats |
| **Sales Order & Kontrak** | View Milik | Buat Draft | **Approve/Kunci** | Read | Read Fin | - | **Full** | View Stats |
| **Trade-In Appraisal** | Ajukan Form | Buat Draft | **Approve Nilai** | - | Verifikasi | - | **Full** | View Stats |
| **Pembayaran & Kasir** | Unggah Bukti | View Draft | Read | - | **Verifikasi/CRUD**| - | **Full** | View Stats |
| **Refund Transaksi** | Ajukan | Read | Read | - | **Proses/Approve**| - | **Full** | View Stats |
| **Handover & Garansi** | Konfirmasi | Eksekusi Serah| Audit Dokumen | - | - | - | **Full** | Read |
| **Work Order Servis** | Booking Milik| - | - | - | - | **Full CRUD** | **Full** | View Stats |
| **Inventaris Spare Parts** | - | - | - | Read Stok | - | **Konsumsi/Pakai**| **Full CRUD** | View Stats |
| **Dasbor & Laporan Eksekutif**| - | Dasbor Pribadi| Dasbor Tim | Dasbor Stok | Dasbor Finansial | Dasbor Bengkel | **Audit Penuh**| **Dasbor Bisnis**|

---

## 5. Domain Modules & Business Invariants

Sistem terdiri dari 12 modul fungsional terintegrasi:

### 5.1 Modul 1: Identity & Access Management (IAM)
* **Kewenangan & Registrasi:**
  * Pendaftaran publik otomatis memperoleh peran `CUSTOMER`.
  * Akun staf internal hanya dapat dibuat dan dinonaktifkan oleh `ADMIN`.
* **Invarian Password:** Minimal 8 karakter, wajib kombinasi huruf besar, kecil, angka, dan karakter khusus, di-hash menggunakan algoritma `bcrypt` (salt rounds: 10).
* **Customer Identity Resolution:** Mencegah tabrakan akun jika customer yang sebelumnya terdaftar secara manual oleh staf melakukan registrasi web mandiri.

### 5.2 Modul 2: Vehicle & Inventory Management
* **Hierarki Data Kendaraan:** `Brand` (Merk) $\rightarrow$ `VehicleModel` (Model) $\rightarrow$ `VehicleVariant` (Varian & Spek Mesin) $\rightarrow$ `Vehicle` (Unit Fisik dengan VIN unik).
* **Invarian Unik:** Nomor Rangka (`vin`) dan Nomor Mesin (`engineNumber`) unik secara global.
* **Audit Status:** Setiap pergantian status kendaraan wajib mencatat baris riwayat di `VehicleStatusHistory`.

### 5.3 Modul 3: Customer Relationship Management (CRM)
* **Sumber Lead:** `WALK_IN`, `WEBSITE_CATALOG`, `AI_ASSISTANT`, `PHONE_INQUIRY`, `SOCIAL_MEDIA`, `REFERRAL`.
* **Penugasan:** Lead yang masuk via website atau AI awalnya berstatus belum ditugaskan (`assignedSalesId: null`). Sales Manager mendistribusikan lead kepada sales representatif.
* **Riwayat Follow-Up:** Setiap interaksi (panggilan telepon, WhatsApp, pertemuan tatap muka) dicatat dalam riwayat `FollowUp`.

### 5.4 Modul 4: Test Drive Management
* **Prasyarat Unit:** Unit harus berstatus `AVAILABLE` atau merupakan unit yang sedang di-booking oleh pemohon yang sama.
* **Pencegahan Konflik Jadwal:** Sistem menolak konfirmasi test drive jika unit yang sama telah dijadwalkan pada jendela waktu yang tumpang tindih (selisih minimal 2 jam).
* **Validasi Legalitas:** Nomor SIM A wajib diisi sebelum status diubah menjadi `CONFIRMED`.

### 5.5 Modul 5: Sales, Quotation & Booking Management
* **Rumus Perhitungan Harga Penawaran:**
  $$\text{Net Quotation} = \text{Harga Resmi OTR} - \text{Diskon} - \text{Nilai Trade-In} + \text{Biaya Tambahan}$$
* **Threshold Otoritas Diskon:**
  * Diskon $\le$ Rp 5.000.000 dapat langsung disetujui oleh `SALES`.
  * Diskon $>$ Rp 5.000.000 berstatus `DRAFT` dan wajib mendapatkan persetujuan `SALES_MANAGER`.
* **Masa Berlaku Quotation:** Default 14 hari kalender. Jika melewati batas, status otomatis menjadi `EXPIRED`.
* **Reservasi Booking:** Menggunakan pendekatan Two-Phase Lock (24 jam grace period pembayaran, 7 hari penguncian unit setelah verifikasi).

### 5.6 Modul 6: Financing & Trade-In Management
* **Mesin Simulasi Kredit (Assistive):**
  $$\text{Pokok Pinjaman} = \text{Harga Kendaraan} - \text{Down Payment (DP)}$$
  $$\text{Total Bunga} = \text{Pokok Pinjaman} \times \left(\frac{\text{Suku Bunga Tahunan \%}}{100}\right) \times \left(\frac{\text{Tenor (Bulan)}}{12}\right)$$
  $$\text{Estimasi Cicilan Bulanan} = \frac{\text{Pokok Pinjaman} + \text{Total Bunga}}{\text{Tenor (Bulan)}}$$
* **Siklus Appraisal Trade-In:**
  * Inspeksi mencakup: Fisik Bodi, Kondisi Mesin, Interior, Kelistrikan, dan Odometer.
  * Nilai taksiran (`appraisedValue`) disetujui oleh Sales Manager dan langsung menjadi pengurang pembayaran pada Quotation / Sales Order.

### 5.7 Modul 7: Transactions, Payments & Refunds
* **Alur Pembayaran:**
  1. Pelanggan atau staf mengunggah transaksi pembayaran $\rightarrow$ status `PENDING_VERIFICATION`.
  2. Finance Staff memvalidasi kesesuaian mutasi bank $\rightarrow$ status `VERIFIED`.
  3. Sistem mengakumulasi pembayaran ke `SalesOrder.totalPaidAmount` dan mengurangi `SalesOrder.outstandingBalance`.
  4. Jika `outstandingBalance <= 0`, status Sales Order otomatis menjadi `PAID`.
* **Aturan Refund:** Hanya berlaku untuk pembatalan Booking Fee yang memenuhi syarat klausul dealer. Memerlukan persetujuan Finance Staff dan memicu pembebasan kembali status kendaraan ke `AVAILABLE`.

### 5.8 Modul 8: After-Sales, Handover & Warranty
* **Protokol Serah Terima 10-Titik:**
  1. Kebersihan eksterior dan interior.
  2. Kelengkapan toolkit, dongkrak, dan ban cadangan.
  3. Dokumen resmi registrasi kendaraan (STNK & BASTK).
  4. Verifikasi dua kunci kontak asli (key fobs).
  5. Buku manual dan buku servis berkala.
  6. Kotak P3K dan segitiga pengaman standar.
  7. Bahan bakar minimal 1/4 tangki.
  8. Edukasi fitur kendaraan & sistem infotainment.
  9. Tanda tangan serah terima pelanggan.
  10. Pemicu sistem: Mengubah status kendaraan ke `SOLD`, menerbitkan `Warranty` (36 bulan / 100.000 KM), serta menjadwalkan `ServiceReminder` pertama (1 bulan / 1.000 KM).

### 5.9 Modul 9 & 10: Workshop & Spare Parts Management
* **Alokasi Komponen:** Komponen suku cadang dikurangkan dari inventaris secara atomik saat Work Order mulai dikerjakan (`IN_PROGRESS`).
* **Rumus Biaya Servis:**
  $$\text{Total Biaya Servis} = \text{Ongkos Jasa (Labor Cost)} + \sum (\text{Jumlah Komponen} \times \text{Harga Satuan})$$
* **Batas Kritis Stok (Safety Stock):** Jika `stockQuantity <= minStockThreshold`, komponen otomatis berstatus `LOW_STOCK` dan memicu alert pada dasbor Workshop.

### 5.10 Modul 11: Executive Dashboard & Operational Reporting
* **Dasbor Berbasis Peran (Role-Based Dashboards):** Visualisasi KPI personal dan operasional real-time untuk 8 peran pengguna (Sales, Sales Manager, Inventory Staff, Finance Staff, Workshop Staff, Admin, dan Management).
* **15 Laporan Operasional Terintegrasi (Proposal Bab 2.3.10 & 3.10b):**
  1. *Sales Report:* Omzet kotor/bersih, unit terjual per brand/model.
  2. *Sales Performance Report:* Evaluasi produktivitas dan win-rate per sales rep.
  3. *Sales Pipeline Report:* Analisis konversi funnel dari New hingga Won/Lost.
  4. *Vehicle Inventory Report:* Rekap status unit (Available, Reserved, Sold) & Days in Inventory.
  5. *Customer Report:* Segmentasi pelanggan (Prospect, Active, Inactive) dan riwayat transaksi.
  6. *Inquiry Report:* Rekapitulasi inquiry masuk, model favorit, dan SLA respon sales.
  7. *Test Drive Report:* Tingkat pelaksanaan dan rasio konversi test drive ke booking.
  8. *Booking Report:* Akumulasi booking fee, pesanan aktif, rasio pembatalan/expired.
  9. *Financing Report:* Sebaran aplikasi kredit leasing, approval rate leasing provider.
  10. *Trade-in Report:* Valuasi appraisal mobil bekas dan kontribusi terhadap penjualan unit baru.
  11. *Payment Report:* Rekapitulasi mutasi kas/transfer masuk dan audit refund.
  12. *Revenue Report:* Agregat konsolidasi pendapatan penjualan mobil vs bengkel & suku cadang.
  13. *After-Sales Report:* Rekapitulasi BASTK, status garansi aktif, dan efektivitas reminder servis.
  14. *Workshop Report:* Produktivitas bengkel, penyelesaian Work Order, utilitas mekanik.
  15. *Spare Parts Report:* Perputaran suku cadang (*turnover*), pemakaian WO, dan alert suku cadang menipis.
* **Filter Dinamis:** Mendukung filter berbasis periode waktu, status, model kendaraan, customer, dan tenaga penjual dengan opsi ekspor data (JSON/CSV).

### 5.11 Modul 12: AI Vehicle Assistant
* **Model:** Google Gemini Flash API (`@google/genai`).
* **Arsitektur:** Menggunakan teknik *Context-Grounding / RAG sederhana*. Backend mengkueri seluruh unit dengan status `AVAILABLE`, menyusunnya menjadi konteks JSON terstruktur, dan mengirimkannya bersama instruksi sistem ketat kepada Gemini.
* **Batasan Operasional:** AI strictly read-only. AI tidak dapat mengubah status database, tidak mengetahui margin diskon rahasia dealer, dan selalu menyertakan ajakan aksi (*CTA*) menuju Test Drive atau kontak Sales.

---

## 6. Revised Entity Relationship Diagram (ERD)

Berikut adalah arsitektur ERD yang telah disempurnakan dengan seluruh perbaikan relasi:

```mermaid
erDiagram
    USER ||--o{ CUSTOMER : "links_to"
    USER ||--o{ LEAD : "assigned_sales"
    USER ||--o{ TEST_DRIVE : "assigned_sales"
    USER ||--o{ SALES_ORDER : "handles_sales"
    USER ||--o{ WORK_ORDER : "assigned_mechanic"
    USER ||--o{ VEHICLE_STATUS_HISTORY : "changed_by"
    USER ||--o{ AUDIT_LOG : "triggers"

    CUSTOMER ||--o{ LEAD : "creates"
    CUSTOMER ||--o{ TEST_DRIVE : "requests"
    CUSTOMER ||--o{ BOOKING : "submits"
    CUSTOMER ||--o{ SALES_ORDER : "contracts"
    CUSTOMER ||--o{ WORK_ORDER : "submits"
    CUSTOMER ||--o{ SERVICE_REMINDER : "receives"
    CUSTOMER ||--o{ TRADE_IN_RECORD : "offers"

    BRAND ||--o{ VEHICLE_MODEL : "contains"
    VEHICLE_MODEL ||--o{ VEHICLE_VARIANT : "contains"
    VEHICLE_VARIANT ||--o{ VEHICLE : "instantiates"

    VEHICLE ||--o{ VEHICLE_PHOTO : "has"
    VEHICLE ||--o{ VEHICLE_STATUS_HISTORY : "tracks"
    VEHICLE ||--o{ TEST_DRIVE : "used_in"
    VEHICLE ||--o{ BOOKING : "reserved_in"
    VEHICLE ||--o{ SALES_ORDER : "sold_in"
    VEHICLE ||--o{ VEHICLE_HANDOVER : "handed_over"
    VEHICLE ||--o{ WARRANTY : "covered_by"
    VEHICLE ||--o{ WORK_ORDER : "serviced_in"

    LEAD ||--o{ INQUIRY : "has"
    LEAD ||--o{ FOLLOW_UP : "logs"
    LEAD ||--o{ QUOTATION : "requests"

    QUOTATION ||--o{ BOOKING : "originates"

    BOOKING ||--o| SALES_ORDER : "converts_to"
    BOOKING ||--o{ PAYMENT : "receives_booking_fee"

    SALES_ORDER ||--o{ PAYMENT : "receives_payments"
    SALES_ORDER ||--o| FINANCING_APPLICATION : "financed_through"
    SALES_ORDER ||--o| TRADE_IN_RECORD : "deducts_via"
    SALES_ORDER ||--o| VEHICLE_HANDOVER : "fulfills_with"
    SALES_ORDER ||--o{ WARRANTY : "binds_warranty"

    PAYMENT ||--o| REFUND : "refunded_by"

    WORK_ORDER ||--o{ WORK_ORDER_PART : "requires"
    WORK_ORDER ||--o{ PAYMENT : "receives_service_fee"

    SPARE_PART_CATEGORY ||--o{ SPARE_PART : "classifies"
    SPARE_PART ||--o{ WORK_ORDER_PART : "supplied_to"
    SPARE_PART ||--o{ SPARE_PART_STOCK_HISTORY : "logs_mutation"

    AI_CHAT_SESSION ||--o{ AI_CHAT_MESSAGE : "contains"
```

---

## 7. State Machine Architectures

### 7.1 State Machine Siklus Kendaraan (Dengan Two-Phase Locking)

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE: Unit Baru Masuk / Trade-In Onboarded
    AVAILABLE --> HOLD_PENDING_PAYMENT: Form Booking Diajukan (Grace Period 24 Jam)
    HOLD_PENDING_PAYMENT --> AVAILABLE: Pembayaran Gagal / Grace Period Habis
    HOLD_PENDING_PAYMENT --> RESERVED: Pembayaran Booking Fee Diverifikasi Finance
    RESERVED --> AVAILABLE: Booking Expired (7 Hari) / Refund Disetujui
    RESERVED --> SOLD: Serah Terima Kendaraan (Handover Selesai)
    AVAILABLE --> INACTIVE: Dinonaktifkan Staf Inventaris
    INACTIVE --> AVAILABLE: Diaktifkan Kembali
    SOLD --> [*]
```

### 7.2 State Machine Sales Pipeline & CRM

```mermaid
stateDiagram-v2
    [*] --> LEAD: Kontak Pertama Masuk (Katalog / AI / Walk-In)
    LEAD --> INQUIRY: Customer Mengajukan Pertanyaan Tertentu
    INQUIRY --> CONTACTED: Staf Sales Menghubungi Customer
    CONTACTED --> INTERESTED: Test Drive Dilakukan / Varian Dipilih
    INTERESTED --> NEGOTIATION: Penawaran Harga (Quotation) Diterbitkan
    NEGOTIATION --> BOOKING: Booking Fee Diterima
    BOOKING --> SALES_ORDER: Kontrak SO & Skema Bayar Divalidasi
    SALES_ORDER --> COMPLETED: Pembayaran Lunas & Unit Diserahterimakan
    CONTACTED --> LOST: Tidak Merespons / Batal Minat
    NEGOTIATION --> LOST: Negosiasi Gagal
    BOOKING --> LOST: Booking Batal & Di-refund
    LOST --> [*]
    COMPLETED --> [*]
```

### 7.3 State Machine Work Order Bengkel & Suku Cadang

```mermaid
stateDiagram-v2
    [*] --> REQUESTED: Pengajuan Servis Pelanggan
    REQUESTED --> IN_PROGRESS: Mekanik Ditugaskan & Komponen Dialokasikan
    IN_PROGRESS --> WAITING_PARTS: Stok Suku Cadang Habis
    WAITING_PARTS --> IN_PROGRESS: Suku Cadang Masuk (Restock)
    IN_PROGRESS --> COMPLETED: Servis & Inspeksi Selesai
    COMPLETED --> PAID: Tagihan Servis Dilunasi
    REQUESTED --> CANCELLED: Pelanggan Batal Datang
    IN_PROGRESS --> CANCELLED: Servis Dibatalkan (Restock Reversal)
    PAID --> [*]
```

---

## 8. End-to-End Interaction Sequence Diagrams

### 8.1 Sequence 1: Booking Kendaraan & Verifikasi Pembayaran

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Pelanggan (Faiz UI)
    participant FE as React Public Portal
    participant API as NestJS Gateway & SalesModule
    participant DB as MySQL (Prisma Transaction)
    actor Finance as Staf Keuangan (Revaldi UI)

    Customer->>FE: Pilih Mobil (status: AVAILABLE) & Klik "Booking Sekarang"
    FE->>API: POST /api/bookings { vehicleId, quotationId, notes }
    API->>DB: prisma.$transaction (Cek status == AVAILABLE, Buat Booking status: PENDING, Kunci 24 Jam)
    DB-->>API: Booking #BK-202610-001 Dibuat
    API-->>FE: HTTP 201 Created { bookingNumber, expiresAt: T+24h, bankAccount }
    FE->>Customer: Tampilkan Instruksi Transfer Booking Fee Rp 5.000.000

    Customer->>FE: Unggah Bukti Transfer
    FE->>API: POST /api/payments { bookingId, amount: 5000000, referenceProof }
    API->>DB: Buat Payment status: PENDING_VERIFICATION
    API-->>FE: HTTP 201 Created (Menunggu Verifikasi)

    Finance->>API: GET /api/payments?status=PENDING_VERIFICATION
    API-->>Finance: Daftar Bukti Pembayaran Masuk
    Finance->>API: PATCH /api/payments/:id/verify
    API->>DB: prisma.$transaction:
    Note over DB: 1. Payment status = VERIFIED<br/>2. Booking status = CONFIRMED (expiresAt: T+7d)<br/>3. Vehicle status = RESERVED<br/>4. Catat VehicleStatusHistory
    DB-->>API: Transaksi Berhasil
    API-->>Finance: HTTP 200 OK
```

### 8.2 Sequence 2: Trade-In Appraisal & Penyusunan Quotation

```mermaid
sequenceDiagram
    autonumber
    actor Sales as Staf Sales (Revaldi UI)
    participant API as NestJS Backend Core
    participant DB as MySQL Database
    actor Manager as Sales Manager (Revaldi UI)

    Sales->>API: POST /api/trade-in/appraise { customerId, vehicleBrand, year, condition, odometer }
    API->>DB: Buat TradeInRecord (status: PENDING_INSPECTION)
    DB-->>API: TradeIn ID #TR-089 Dibuat

    Sales->>API: PATCH /api/trade-in/:id/appraise { appraisedValue: 185000000 }
    API->>DB: Update status: APPRAISED

    Manager->>API: PATCH /api/trade-in/:id/approve
    API->>DB: Update status: ACCEPTED

    Sales->>API: POST /api/quotations { leadId, vehicleId, discountAmount: 7000000, tradeInId: 89 }
    Note over API: Cek discountAmount > 5.000.000: Quotation diset status: DRAFT
    API->>DB: Simpan Quotation
    API-->>Sales: HTTP 201 Created (Memerlukan Approval Manager)

    Manager->>API: PATCH /api/quotations/:id/approve
    API->>DB: Update Quotation status: ISSUED
    API-->>Manager: HTTP 200 OK (Quotation Siap Dikirim ke Customer)
```

### 8.3 Sequence 3: AI Vehicle Assistant Grounded Recommendation

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Pelanggan (Faiz UI)
    participant FE as React AIChatDrawer
    participant API as AIAssistantModule
    participant DB as MySQL (Prisma)
    participant Gemini as Google Gemini Flash API

    Customer->>FE: Ketik: "Saya cari mobil keluarga muat 7 orang, transmisi matic, budget under 400 jt"
    FE->>API: POST /api/ai/recommend { prompt: "...", sessionId: "..." }
    API->>DB: Query Unit Kendaraan (status == AVAILABLE, join Model & Variant)
    DB-->>API: Daftar Stok Tersedia (Model, Harga OTR, Kursi, Transmisi, Bahan Bakar)
    API->>API: Susun System Prompt + Suntikkan Whitelist Stok (Grounding Context)
    API->>Gemini: POST /v1beta/models/gemini-2.5-flash:generateContent
    Gemini-->>API: Balasan Rekomendasi Terstruktur + Daftar ID Rekomendasi [101, 105]
    API->>DB: Simpan Riwayat Pesan ke AIChatMessage
    API-->>FE: HTTP 200 OK { responseText: "...", recommendedVehicleIds: [101, 105] }
    FE->>Customer: Tampilkan Percakapan + Kartu Mobil Interaktif + Tombol "Test Drive"
```

---

## 9. API Architecture, Uniform Envelopes & Transaction Strategy

### 9.1 Standar Format Respons API (Standard Response Envelope)

Semua endpoint REST API mematuhi kontrak JSON seragam yang ditransformasi melalui `TransformResponseInterceptor` dan ditangani kesalahan oleh `HttpExceptionFilter`.

#### 1. Kontrak Respons Sukses (`200 OK`, `201 Created`):
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Operasi berhasil diselesaikan",
  "data": {
    "id": 101,
    "vin": "MH1JF1234567890",
    "brand": "Toyota",
    "model": "Innova Zenix",
    "status": "AVAILABLE"
  },
  "timestamp": "2026-10-09T14:15:00.000Z"
}
```

#### 2. Kontrak Respons Error (`400`, `401`, `403`, `404`, `422`):
```json
{
  "success": false,
  "statusCode": 422,
  "error": "Unprocessable Entity",
  "message": [
    "harga tidak boleh bernilai negatif",
    "odometer wajib berupa bilangan bulat positif"
  ],
  "timestamp": "2026-10-09T14:15:00.000Z",
  "path": "/api/vehicles"
}
```

### 9.2 Strategi Transaksi Atomik Multi-Tabel (ACID Compliance)
Setiap mutasi bisnis yang memengaruhi lebih dari satu tabel wajib dibungkus dalam blok `prisma.$transaction(async (tx) => { ... })`.

Contoh implementasi wajib pada transisi Work Order ke IN_PROGRESS (Alokasi Komponen):
```typescript
await this.prisma.$transaction(async (tx) => {
  // 1. Validasi kecukupan stok seluruh suku cadang yang akan dialokasikan
  for (const item of workOrder.partsUsed) {
    const part = await tx.sparePart.findUnique({ where: { id: item.sparePartId } });
    if (!part || part.stockQuantity < item.quantity) {
      throw new BadRequestException(`Stok suku cadang '${part?.name || item.sparePartId}' tidak mencukupi untuk dialokasikan.`);
    }
  }

  // 2. Potong stok suku cadang dari gudang fisik dan catat audit riwayat mutasi
  for (const item of workOrder.partsUsed) {
    const updatedPart = await tx.sparePart.update({
      where: { id: item.sparePartId },
      data: { stockQuantity: { decrement: item.quantity } }
    });

    await tx.sparePartStockHistory.create({
      data: {
        sparePartId: item.sparePartId,
        type: 'CONSUMPTION_WORK_ORDER', // Alokasi komponen pada Work Order
        quantityDelta: -item.quantity,
        balanceAfter: updatedPart.stockQuantity,
        referenceNote: `Alokasi pengerjaan Work Order #${workOrder.orderNumber}`
      }
    });
  }

  // 3. Perbarui status Work Order ke IN_PROGRESS
  await tx.workOrder.update({
    where: { id: workOrderId },
    data: {
      status: 'IN_PROGRESS',
      updatedAt: new Date()
    }
  });
});
```

*Catatan Mekanisme Reversal (Pembatalan Work Order):*
Jika Work Order yang berstatus `IN_PROGRESS` dibatalkan (`CANCELLED`), sistem menjalankan mutasi pengembalian suku cadang otomatis (*restock reversal*) via `prisma.$transaction`: stok suku cadang dikembalikan (`increment: item.quantity`) dan dicatat riwayat mutasi dengan tipe `'RESTOCK_REVERSAL'`.

---

## 10. Non-Functional Requirements, Verification & Deployment Standards

1. **Performa & Latensi:**
   * Response time endpoint kueri data operasional lokal $\le 100\text{ ms}$ pada MySQL dengan indexing kolom relasi (`variantId`, `customerId`, `status`, `assignedSalesId`).
   * Waktu pembacaan katalog publik responsif dengan dukungan pagination (`page`, `limit`).
2. **Kesesuaian Antarmuka Responsif:**
   * Halaman Publik (Customer Portal - Faiz) wajib adaptif hingga lebar layar smartphone $375\text{ px}$.
   * Dasbor Backoffice (Revaldi) dioptimalkan untuk tata letak desktop/tablet staf showroom ($\ge 1024\text{ px}$).
3. **Pemberian Hak Akses & Integritas Data:**
   * Referential integrity diperkuat dengan konstrain `onDelete: Restrict` pada data transaksi aktif untuk mencegah penghapusan data master yang memiliki relasi historis.
4. **Lingkungan Eksekusi Lokal (Windows Development Environment):**
   * Backend dijalankan menggunakan Node.js LTS v24 dan NestJS via `npm run start:dev`.
   * Frontend dijalankan menggunakan Vite 6 via `npm run dev`.
   * Skema database dan seeder dijalankan via `npx prisma migrate dev` dan `npx prisma db seed`.

---
*Dokumen ini merupakan System Design resmi dan sumber kebenaran tunggal (*Single Source of Truth*) perancangan sistem AutoMobil IMS untuk tim pengembang PT. SolusiWeb Teknologi.*
