# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 01: MANAJEMEN INVENTARIS FISIK MOBIL SHOWROOM & SIKLUS PENERIMAAN UNIT (INBOUND PROCUREMENT & INSPECTION PIPELINE)
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/01_VEHICLE_INVENTORY_MANAGEMENT.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Revisi Terakhir:** Oktober 2026 – Versi 2.0 (Full Inbound Workflow & Multi-Role Governance)  
> **Cakupan Bisnis:** Showroom Multi-Brand (Unit Baru Pabrikan, Mobil Bekas / Second-Hand, & Tukar Tambah / Trade-In)  
> **Aktor & Peran:** Staf Administrasi Logistik Kantor (`INVENTORY_STAFF - Office`), Tim Inspektor Lapangan (`INVENTORY_STAFF - Inspector`), Manajer Operasional Dealer (`ADMIN` / `MANAGEMENT`), Tim Penjualan (`SALES`), dan Konsumen (`CUSTOMER`).

---

## DAFTAR ISI
1. [Prinsip Operasional Showroom Nyata & Latar Belakang Masalah](#1-prinsip-operasional-showroom-nyata--latar-belakang-masalah)
2. [Struktur Navigasi Menu & 5 Submenu Dashboard](#2-struktur-navigasi-menu--5-submenu-dashboard)
3. [Diferensiasi Alur Pengadaan: Mobil Baru vs Mobil Bekas vs Trade-In](#3-diferensiasi-alur-pengadaan-mobil-baru-vs-mobil-bekas-vs-trade-in)
4. [Tata Kelola Verifikasi Administrasi Ganda: Berapa Kali & Kapan?](#4-tata-kelola-verifikasi-administrasi-ganda-berapa-kali--kapan)
5. [Arsitektur Alur Kerja Lapangan vs Kantor (Two-Man Rule Sequence)](#5-arsitektur-alur-kerja-lapangan-vs-kantor-two-man-rule-sequence)
6. [Skema Basis Data Relasional Terintegrasi (MySQL / Prisma Schema)](#6-skema-basis-data-relasional-terintegrasi-mysql--prisma-schema)
7. [Spesifikasi Antarmuka: Full-Page Multi-Step Intake Wizard (Tanpa Modal)](#7-spesifikasi-antarmuka-full-page-multi-step-intake-wizard-tanpa-modal)
8. [Standar Unggah Foto & Dokumen Fisik (Multipart Form-Data)](#8-standar-unggah-foto--dokumen-fisik-multipart-form-data)
9. [Atribut Data Kritis Pasar Otomotif Indonesia (Baru & Bekas)](#9-atribut-data-kritis-pasar-otomotif-indonesia-baru--bekas)
10. [Katalog Lengkap Endpoint REST API Backend Modul Inventaris](#10-katalog-lengkap-endpoint-rest-api-backend-modul-inventaris)
11. [Matriks Pemisahan Wewenang Antar-Peran (Segregation of Duties)](#11-matriks-pemisahan-wewenang-antar-peran-segregation-of-duties)
12. [Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)](#12-audit-keselarasan-terhadap-dokumen-acuan-proposal-pdf-vs-rekayasa-sistem)

---

## 1. Prinsip Operasional Showroom Nyata & Latar Belakang Masalah

Pada dealer showroom multi-brand di Indonesia, **menambahkan kendaraan bukanlah tindakan sederhana: klik tombol modal $\rightarrow$ isi formulir $\rightarrow$ mobil langsung muncul di katalog siap jual**. 

Mobil adalah aset modal bernilai ratusan juta hingga miliaran rupiah yang membawa risiko legalitas hukum, keaslian dokumen kepolisian (Samsat/Polda), kondisi mesin, serta potensi cacat fisik dalam perjalanan towing.
- **Kelemahan Sistem Lama / Konvensional:**
  - Siapapun yang memegang akun staf gudang bisa memasukkan mobil fiktif atau salah ketik nomor rangka.
  - Mobil baru yang penyok saat diturunkan dari truk towing langsung tayang di website dan dibeli konsumen, memicu komplain fatal.
  - Mobil bekas hasil pembelian langsung (*direct buy-in*) yang pajaknya mati 3 tahun atau BPKB-nya masih tersandera di leasing langsung masuk stok tanpa audit denda.

### Prinsip Solusi Sistem: "Strict Staging Gate & Separation of Duty"
Tidak ada data unit mobil yang dapat langsung masuk ke tabel master aktif (`Vehicle Status: AVAILABLE`) tanpa melalui alur bertahap:
$$\text{Pra-Administrasi Kantor} \longrightarrow \text{Perencanaan Jadwal Kedatangan} \longrightarrow \text{Inspeksi Fisik Lapangan} \longrightarrow \text{Pasca-Administrasi} \longrightarrow \text{Waiting List Approval Manajer} \longrightarrow \text{Stok Aktif Showroom}$$

---

## 2. Struktur Navigasi Menu & 5 Submenu Dashboard (Sederhana & Ringkas)

Mengikuti prinsip antarmuka yang bersih, mudah dipahami, dan **bebas dari istilah berbelit (over-engineer)**, menu inventaris disusun dengan penamaan yang lugas dan singkat:

```
[📂 INVENTARIS MOBIL] (Menu Utama Sidebar)
 │
 ├── 📊 1. Stok Mobil           (/dashboard/inventory/stock)
 │         ↳ Monitoring seluruh mobil: siap jual, ter-booking, terjual, dan status umur parkir.
 │
 ├── 📋 2. Pengadaan Unit       (/dashboard/inventory/procurement)
 │         ↳ Ruang kerja Orang Kantor: Pendaftaran DO mobil baru, intake mobil bekas, dan cek surat awal.
 │
 ├── 🔍 3. Inspeksi Fisik       (/dashboard/inventory/inspections)
 │         ↳ Ruang kerja Orang Lapangan: Jadwal towing tiba, checklist fisik 150 titik, dan foto bukti.
 │
 ├── ⚖️ 4. Persetujuan Masuk     (/dashboard/inventory/approvals)
 │         ↳ Meja Manajer / Owner: Meninjau hasil cek fisik vs surat sebelum mobil resmi masuk stok showroom.
 │
 └── 🏷️ 5. Master Mobil         (/dashboard/inventory/master-data)
           ↳ Data acuan dasar: Merk, Model Seri, dan Varian spesifikasi mesin/transmisi.
```

---

## 3. Diferensiasi Alur Pengadaan: Mobil Baru vs Mobil Bekas vs Trade-In

Sistem membedakan alur pengadaan berdasarkan asal unit (*procurement source*), namun seluruhnya bermuara pada gerbang inspeksi fisik dan persetujuan manajerial yang sama:

```mermaid
flowchart TD
    subgraph A["JALUR 1: MOBIL BARU PABRIKAN (BRAND NEW)"]
        A1["Orang Kantor terima Purchase Order (PO) & Surat Jalan / DO"] --> A2["Input Manifes Pre-Arrival & Estimasi Towing Tiba"]
        A2 --> A3["Cek Pra-Administrasi: Cek NIK, Alokasi ATPM, Faktur Pabrik"]
    end

    subgraph B["JALUR 2: MOBIL BEKAS DARI KONSUMEN (USED CAR BUY-IN)"]
        B1["Konsumen datang bawa mobil bekas ingin dijual"] --> B2["Input Identitas Mobil & Pemilik di Meja Kantor"]
        B2 --> B3["Cek Pra-Administrasi: Cek Blokir Samsat, Tilang ETLE, Keabsahan BPKB"]
    end

    subgraph C["JALUR 3: TUKAR TAMBAH (TRADE-IN)"]
        C1["Konsumen ingin beli mobil showroom dengan tukar tambah"] --> C2["Registrasi Data Mobil Lama Konsumen di Modul Sales"]
        C2 --> C3["Cek Pra-Administrasi: Verifikasi Sisa Leasing / BPKB On-Hand"]
    end

    A3 --> D["TIKET PENGADAAN (STAGING INBOUND) DITERBITKAN\n(Status: SCHEDULED / IN_BAY)"]
    B3 --> D
    C3 --> D

    D --> E["ORANG LAPANGAN MENERIMA NOTIFIKASI INSPEKSI\n(Memiliki Planning Jadwal & Data Ekspektasi)"]
    E --> F["EKSEKUSI INSPEKSI FISIK 150+ TITIK DI LAPANGAN\n(Cek Ketokan No Rangka/Mesin, Bodi Bebas Tabrak, Interior Bebas Banjir, Foto)"]
    F --> G["ORANG LAPANGAN SUBMIT DATA KE ORANG KANTOR\n(Status: INSPECTION_SUBMITTED)"]
    G --> H["ORANG KANTOR CEK PASCA-ADMINISTRASI\n(Rekonsiliasi Fisik vs Surat Asli & Hitung Biaya Denda Pajak/Poles)"]
    H --> I["MASUK MEJA WAITING LIST APPROVAL MANAJER\n(Status: PENDING_APPROVAL)"]
    I -->|Setuju| J["RESMI TERBIT KE TABEL VEHICLE (Status: AVAILABLE)\nNotifikasi Broadcast ke Seluruh Sales Showroom"]
    I -->|Tolak| K["REJECTED / DITOLAK\nRetur ke Vendor / Batalkan Pembelian / Investigasi"]
```

---

## 4. Tata Kelola Verifikasi Administrasi Ganda: Berapa Kali & Kapan?

> **ATURAN WAJIB SISTEM:**  
> **Verifikasi administrasi TIDAK BOLEH HANYA 1 KALI!**  
> Dalam perdagangan otomotif profesional, sistem memberlakukan **2 Tahap Verifikasi Administrasi (Two-Stage Administrative Verification)**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│               TATA KELOLA DUA TAHAP VERIFIKASI ADMINISTRASI (TWO-STAGE CHECK)          │
├──────────────────────────────────────────┬─────────────────────────────────────────────┤
│ 1. CEK ADMINISTRASI TAHAP 1              │ 2. CEK ADMINISTRASI TAHAP 2                 │
│    (PRE-CLEARANCE / PRA-KEDATANGAN)      │    (POST-INSPECTION CROSS-MATCHING)         │
├──────────────────────────────────────────┼─────────────────────────────────────────────┤
│ • Waktu: Sesaat sebelum unit dikirim     │ • Waktu: Sesaat setelah unit selesai        │
│   atau sebelum SPK pembelian disepakati. │   diinspeksi fisik di bay lapangan.         │
│                                          │                                             │
│ • Yang Diperiksa:                        │ • Yang Diperiksa:                           │
│   a. Unit Baru: Validasi DO pabrikan,     │   a. Menyelaraskan foto ketokan nomor       │
│      kesesuaian nomor PO, faktur NIK.    │      rangka & mesin di fisik mobil dengan   │
│   b. Unit Bekas: Cek status Samsat/Polda │      dokumen BPKB asli (Mencegah mobil bodong│
│      online (bebas blokir pidana, bebas  │      atau nomor mesin tempelan).            │
│      tilang ETLE yang tertunggak).       │   b. Verifikasi fisik surat-surat asli:     │
│   c. Pengecekan status kepemilikan BPKB  │      Faktur asli, blangko kwitansi materai, │
│      (di tangan konsumen vs di leasing). │      surat pelepasan hak (jika eks-PT).     │
│                                          │   c. Perhitungan riil denda pajak jika mati │
│                                          │      untuk penyesuaian modal beli dealer.   │
│                                          │   d. Kepastian kunci cadangan (serep).      │
│ • Status Dokumen: PRE_ADMIN_PASSED       │ • Status Dokumen: POST_ADMIN_PASSED         │
└──────────────────────────────────────────┴─────────────────────────────────────────────┘
```

---

## 5. Arsitektur Alur Kerja Lapangan vs Kantor (Two-Man Rule Sequence)

Alur komunikasi antar-peran berjalan terkoordinasi secara otomatis melalui sistem:

1. **Kantor Menginput Manifes & Jadwal (Planning):**  
   Orang kantor mengisi form pra-kedatangan. Sistem otomatis memunculkan jadwal di kalender kerja tim lapangan: *"Besok, Kamis 30 Okt pukul 14:00: Truk Towing B 9812 SS membawa 1 unit Toyota Zenix Hybrid (VIN: ...124)"*.
2. **Orang Lapangan Bersiap & Menyambut Unit:**  
   Ketika truk towing tiba, inspektor lapangan membuka antrean di aplikasi via tablet/ponsel, menekan tombol **"Tandai Tiba (Arrived in Bay)"**, lalu mobil diturunkan ke area inspeksi berlampu terang.
3. **Pemeriksaan Fisik Point-by-Point:**  
   Orang lapangan memeriksa 6 kategori (Identitas ketokan mesin/sasis, bodi, interior, mesin, kaki-kaki, kelengkapan kunci). Bila ada goresan atau komponen rusak, inspektor **mengambil foto langsung dari kamera tablet** dan melampirkan catatan.
4. **Submit & Notifikasi Balik ke Kantor:**  
   Orang lapangan mengirim hasil inspeksi. Orang kantor seketika menerima notifikasi: *"Inspeksi unit Zenix selesai. Hasil: ATTENTION (Ada baret 3cm di bumper depan, kunci serep lengkap)"*.
5. **Orang Kantor Melakukan Pasca-Administrasi:**  
   Orang kantor mengecek hasil foto nomor rangka fisik vs dokumen asli di brankas. Orang kantor memasukkan estimasi biaya perbaikan poles salon Rp 300.000 ke perhitungan modal.
6. **Gerbang Persetujuan Manajer (Approval Gate):**  
   Manajer Operasional / Owner membuka menu *Approval Gate*. Manajer meninjau: dokumen administrasi lengkap, fisik lolos inspeksi, margin laba aman. Manajer menekan **"Approve & Masukkan ke Showroom"**. Seketika unit berpindah ke katalog aktif `AVAILABLE` dan seluruh sales mendapatkan notifikasi mobil siap ditawarkan ke konsumen.

---

## 6. Skema Basis Data Relasional Terintegrasi (MySQL / Prisma Schema)

Untuk menjamin data staging penerimaan tidak mencemari tabel master sebelum disetujui, skema database memisahkan antrean pengadaan ke dalam tabel terisolasi:

```mermaid
erDiagram
    VEHICLE_INBOUND_PROCUREMENT ||--o{ VEHICLE_ADMINISTRATIVE_AUDIT : "has_admin_checks"
    VEHICLE_INBOUND_PROCUREMENT ||--o| VEHICLE_INSPECTION_ORDER : "triggers_inspection"
    VEHICLE_INSPECTION_ORDER ||--o{ VEHICLE_INSPECTION_CHECKLIST_ITEM : "contains_items"
    VEHICLE_INBOUND_PROCUREMENT ||--o{ VEHICLE_INBOUND_PHOTO : "stores_photos"
    VEHICLE_INBOUND_PROCUREMENT ||--o| VEHICLE : "converts_to_active_asset"
    
    USER ||--o{ VEHICLE_INBOUND_PROCUREMENT : "office_created_by"
    USER ||--o{ VEHICLE_INSPECTION_ORDER : "field_inspected_by"
    USER ||--o{ VEHICLE_INBOUND_PROCUREMENT : "manager_approved_by"
```

### 6.1 Definisi Model Prisma Baru

```prisma
// ==========================================
// MODUL INVENTARIS: SIKLUS PENGADAAN & INSPEKSI
// ==========================================

enum ProcurementType {
  BRAND_NEW_FACTORY   // Mobil baru dari ATPM / Pabrikan resmi
  USED_DIRECT_BUY     // Pembelian langsung mobil bekas dari konsumen
  USED_TRADE_IN       // Mobil bekas dari transaksi tukar tambah
  CONSIGNMENT         // Mobil bekas titip jual
}

enum ProcurementStage {
  PRE_ADMIN_DRAFT     // Kantor sedang input data manifes & cek surat awal
  PRE_ADMIN_VERIFIED  // Lolos Cek Administrasi Tahap 1, menunggu kedatangan
  SCHEDULED_TOWING    // Jadwal towing aktif, armada lapangan bersiap
  ARRIVED_IN_BAY      // Mobil tiba di showroom, turun dari towing
  IN_INSPECTION       // Sedang diperiksa tim lapangan
  INSPECTION_COMPLETE // Cek fisik selesai, menunggu review pasca-administrasi
  POST_ADMIN_REVIEW   // Cek Administrasi Tahap 2 sedang berlangsung
  PENDING_APPROVAL    // Masuk meja persetujuan Manajer (Waiting List)
  APPROVED            // Disetujui resmi: Terbit ke tabel master Vehicle (AVAILABLE)
  REJECTED            // Ditolak resmi: Retur / Batalkan pembelian
  CANCELLED           // Batal pra-kedatangan
}

enum AdminCheckStage {
  STAGE_1_PRE_ARRIVAL // Verifikasi sebelum kedatangan fisik
  STAGE_2_POST_ARRIVE // Verifikasi setelah fisik tiba & diinspeksi
}

enum AdminCheckResult {
  PASSED
  CONDITIONAL_HOLD   // Ada berkas kurang (misal BPKB menyusul 2 hari)
  FAILED_REJECTED    // Berkas palsu / nopol terblokir kejahatan
}

model VehicleInboundProcurement {
  id                    Int                 @id @default(autoincrement())
  ticketNumber          String              @unique @db.VarChar(50) // e.g. "PROC-2026-10-001"
  procurementType       ProcurementType     @default(BRAND_NEW_FACTORY)
  stage                 ProcurementStage    @default(PRE_ADMIN_DRAFT)
  
  // Data Sumber / Vendor Pengirim
  vendorName            String              @db.VarChar(150) // Pabrikan atau Nama Konsumen Penjual
  vendorContactPhone    String?             @db.VarChar(30)
  towingExpeditionName  String?             @db.VarChar(100) // Nama Ekspedisi Derek
  towingPlateNumber     String?             @db.VarChar(20)  // Plat Nomor Truk Towing
  towingDriverName      String?             @db.VarChar(100)
  towingDriverPhone     String?             @db.VarChar(30)
  scheduledArrivalDate  DateTime            // Jadwal estimasi tiba untuk planning lapangan
  actualArrivalDate     DateTime?           // Jam aktual saat mobil turun di bay
  
  // Spesifikasi Acuan Unit
  variantId             Int
  variant               VehicleVariant      @relation(fields: [variantId], references: [id], onDelete: Restrict)
  vin                   String              @db.VarChar(50)  // Nomor Rangka
  engineNumber          String              @db.VarChar(50)  // Nomor Mesin
  color                 String              @db.VarChar(50)
  manufactureYear       Int
  plateNumber           String?             @db.VarChar(20)
  conditionType         VehicleConditionType @default(BRAND_NEW)
  expectedOdometer      Int                 @default(0)
  actualOdometer        Int?                // Diisi orang lapangan
  
  // Data Finansial Dealer (Internal)
  purchaseCost          Decimal             @db.Decimal(15, 2) // Modal beli bersih
  estimatedRepairCost   Decimal             @default(0) @db.Decimal(15, 2) // Estimasi poles/perbaikan
  targetSellingPrice    Decimal             @db.Decimal(15, 2) // Target OTR Showroom
  
  // Dokumen Legalitas Fisik
  bpkbStatus            BpkbLegalStatus     @default(IN_HAND)
  stnkStatus            StnkStatus          @default(ACTIVE)
  taxExpiryDate         DateTime?
  plateExpiryYear       Int?
  hasFakturOriginal     Boolean             @default(true)
  hasFormA              Boolean             @default(false) // Untuk mobil CBU impor
  hasSpareKey           Boolean             @default(true)
  hasServiceBook        Boolean             @default(true)
  
  // Audit Pelaku Kerja (Segregation of Duties)
  officeStaffId         Int                 // Staf Kantor penginput manifes
  officeStaff           User                @relation("ProcurementOfficeStaff", fields: [officeStaffId], references: [id])
  managerApproverId     Int?                // Manajer pemutus persetujuan akhir
  managerApprover       User?               @relation("ProcurementManagerApprover", fields: [managerApproverId], references: [id])
  managerDecisionDate   DateTime?
  managerNotes          String?             @db.Text
  rejectionReason       String?             @db.Text
  
  // Relasi Sub-Aktivitas
  adminChecks           VehicleAdministrativeAudit[]
  inspectionOrder       VehicleInspectionOrder?
  photos                VehicleInboundPhoto[]
  
  // Tautan saat sudah disetujui resmi menjadi Vehicle aktif
  createdVehicleId      Int?                @unique
  createdVehicle        Vehicle?            @relation(fields: [createdVehicleId], references: [id])
  
  createdAt             DateTime            @default(now())
  updatedAt             DateTime            @updatedAt

  @@index([stage])
  @@index([vin])
}

// Rekam Audit Verifikasi Administrasi 2 Tahap
model VehicleAdministrativeAudit {
  id              Int                        @id @default(autoincrement())
  procurementId   Int
  procurement     VehicleInboundProcurement  @relation(fields: [procurementId], references: [id], onDelete: Cascade)
  checkStage      AdminCheckStage
  result          AdminCheckResult           @default(PASSED)
  verifiedById    Int                        // Staf kantor yang memeriksa
  verifiedBy      User                       @relation(fields: [verifiedById], references: [id])
  notes           String                     @db.Text // Rincian pengecekan berkas
  documentUrls    String?                    @db.Text // JSON string link berkas scan surat
  checkedAt       DateTime                   @default(now())

  @@index([procurementId])
}

// Surat Perintah Kerja Inspeksi Lapangan
model VehicleInspectionOrder {
  id              Int                        @id @default(autoincrement())
  procurementId   Int                        @unique
  procurement     VehicleInboundProcurement  @relation(fields: [procurementId], references: [id], onDelete: Cascade)
  inspectorId     Int                        // Petugas Inspeksi Lapangan
  inspector       User                       @relation(fields: [inspectorId], references: [id])
  startedAt       DateTime?
  completedAt     DateTime?
  overallGrade    String?                    @db.VarChar(10) // "GRADE_A", "GRADE_B", "GRADE_C"
  isAccidentFree  Boolean                    @default(true)
  isFloodFree     Boolean                    @default(true)
  generalNotes    String?                    @db.Text
  
  items           VehicleInspectionChecklistItem[]
}

// Butir-Butir Checklist Inspeksi Fisik Lapangan
model VehicleInspectionChecklistItem {
  id              Int                        @id @default(autoincrement())
  orderId         Int
  order           VehicleInspectionOrder     @relation(fields: [orderId], references: [id], onDelete: Cascade)
  category        InspectionCategory
  title           String                     @db.VarChar(150)
  result          CheckResult                @default(PASS)
  defectNotes     String?                    @db.VarChar(255)
  defectPhotoUrl  String?                    @db.VarChar(255) // Foto fisik cacat jika ada
}

// Berkas Unggahan Foto Fisik Nyata (Multipart Upload)
model VehicleInboundPhoto {
  id              Int                        @id @default(autoincrement())
  procurementId   Int
  procurement     VehicleInboundProcurement  @relation(fields: [procurementId], references: [id], onDelete: Cascade)
  photoUrl        String                     @db.VarChar(255) // Path lokal server
  fileName        String                     @db.VarChar(150)
  fileSize        Int                        // dalam Bytes
  mimeType        String                     @db.VarChar(50)
  isPrimary       Boolean                    @default(false)
  photoAngle      String?                    @db.VarChar(50) // "FRONT", "REAR", "INTERIOR", "ENGINE", "VIN_STAMP"
  uploadedById    Int
  uploadedBy      User                       @relation(fields: [uploadedById], references: [id])
  createdAt       DateTime                   @default(now())

  @@index([procurementId])
}
```

---

## 7. Spesifikasi Antarmuka: Full-Page Multi-Step Intake Wizard (Tanpa Modal)

> **ATURAN MUTLAK UI/UX:**  
> **DILARANG MENGGUNAKAN MODAL POP-UP.**  
> Form pengadaan dan penerimaan unit mobil menggunakan **Halaman Khusus Full-Page Stepper (`/dashboard/inventory/procurement/new`)** dengan visual lapang, fokus, dan bebas distraksi:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│  PENGADAAN & PENERIMAAN ARMADA BARU SHOWROOM (FULL-PAGE INTAKE WIZARD)                 │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  [1. Manifest & Vendor] ──> [2. Identitas & Spek] ──> [3. Pra-Administrasi] ──>        │
│  [4. Finansial & OTR] ──> [5. Unggah Berkas & Jadwalkan Towing]                       │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### Rincian 5 Tahapan Stepper Form:
1. **Langkah 1: Sumber Pengadaan & Manifest Towing:**
   - Asal Unit: Dropdown (`Mobil Baru Pabrikan ATPM`, `Beli Bekas Langsung dari Konsumen`, `Tukar Tambah Sales SPK`, `Konsinyasi`).
   - Identitas Vendor / Penjual: Nama perusahaan/perorangan, NIK/NPWP, nomor telepon.
   - Ekspedisi Towing: Nama PT Derek, Plat Truk Derek, Nama Sopir, Nomor HP Sopir.
   - Estimasi Waktu Kedatangan di Showroom (Tanggal & Jam).
2. **Langkah 2: Spesifikasi Teknis & Identitas Fisik:**
   - Hierarki Otomotif: Dropdown Brand $\rightarrow$ Dropdown Model Seri $\rightarrow$ Dropdown Varian Trim.
   - **Nomor Rangka (VIN):** Input 17 karakter dengan validasi format otomatis dan proteksi duplikasi realtime.
   - **Nomor Mesin:** Input wajib & validasi keunikan.
   - Warna Eksterior, Tahun Perakitan, Odometer Ekspektasi (KM).
3. **Langkah 3: Administrasi Legalitas & Cek Samsat (Pra-Administrasi Tahap 1):**
   - Status Pajak Tahunan (PKB) & Tanggal Jatuh Tempo.
   - Tahun Plat Kaleng 5 Tahunan.
   - Plat Nomor Polisi (otomatis mendeteksi Ganjil / Genap).
   - Status BPKB: `Ada di Tangan` vs `Masih di Leasing`.
   - Unggah scan bukti cek blokir Samsat / faktur pembelian.
4. **Langkah 4: Struktur Biaya & Penetapan Harga Jual OTR:**
   - Harga Beli Bersih Dealer (*Purchase Cost Price* - **Khusus Orang Kantor**).
   - Estimasi Biaya Salon / Rekondisi (jika mobil second).
   - Target Harga Jual OTR Showroom (*Target Selling Price*).
5. **Langkah 5: Unggah Dokumen Awal & Submit Jadwal Kedatangan:**
   - Unggah berkas Surat Jalan / DO / BPKB scan.
   - Tombol Aksi: **`Jadwalkan Kedatangan & Notifikasi Tim Inspeksi Lapangan`**.

---

## 8. Standar Unggah Foto & Dokumen Fisik (Multipart Form-Data)

Untuk menjamin keaslian bukti fisik dan foto mobil:
1. **Dilarang keras menggunakan input string link URL mentah.**
2. **Protokol:** HTTP POST dengan `Content-Type: multipart/form-data`.
3. **Penyimpanan Lokal Terstruktur:**  
   Berkas fisik disimpan di direktori server lokal:  
   `backend/uploads/inventory/:year/:month/:ticketNumber/`
4. **Validasi & Standar Gambar:**
   - Format: `image/jpeg`, `image/png`, `image/webp`.
   - Ukuran: Maksimal **5 MB** per foto.
   - Sudut Foto Wajib Saat Inspeksi:
     1. Tampak Depan Tiga Perempat (*Front Three-Quarter*)
     2. Tampak Belakang Tiga Perempat (*Rear Three-Quarter*)
     3. Foto Detail Ketokan Fisik Nomor Rangka di Bodi (*VIN Stamp Close-Up*)
     4. Foto Detail Ketokan Fisik Nomor Mesin (*Engine Stamp Close-Up*)
     5. Odometer Spidometer Aktif (*Mileage Proof*)
     6. Ruang Mesin (*Engine Bay*)
     7. Interior Dashboard & Baris Kursi Penumpang
     8. Foto Cacat Fisik / Baret (Wajib dilampirkan jika ada temuan cacat).

---

## 9. Atribut Data Kritis Pasar Otomotif Indonesia (Baru & Bekas)

Saat unit telah disetujui resmi menjadi aset aktif di tabel `Vehicle`, atribut pasar Indonesia berikut wajib terisi:

| Atribut Data | Tipe / Enum | Deskripsi & Nilai Lapangan di Indonesia |
| :--- | :--- | :--- |
| **`conditionType`** | Enum: `BRAND_NEW`, `USED`, `CONSIGNMENT` | Pembeda tegas mobil baru 0 KM vs second pemakaian. |
| **`taxExpiryDate`** | `DateTime` | Tanggal jatuh tempo pajak tahunan (PKB). Sistem memberi warning merah jika $<30$ hari. |
| **`plateExpiryYear`** | `Int` | Tahun ganti kaleng plat 5 tahunan (e.g. 2029). |
| **`oddEven`** | Enum: `ODD`, `EVEN` | Dihitung otomatis dari digit angka terakhir plat nopol (krusial untuk pembeli DKI Jakarta). |
| **`plateRegion`** | `String` | Asal Samsat nopol (e.g. "Plat B DKI Selatan", "Plat D Bandung"). |
| **`bpkbStatus`** | Enum: `IN_HAND`, `LEASING_HOLD` | BPKB ready di brankas dealer vs BPKB "sekolah" di leasing. |
| **`hasSpareKey`** | `Boolean` | Keberadaan kunci serep cadangan (mobil bekas tanpa kunci serep menurunkan harga). |
| **`isAccidentFree`** | `Boolean` | Jaminan sasis & apron bebas tabrakan parah (Sertifikasi inspeksi). |
| **`isFloodFree`** | `Boolean` | Jaminan interior & kabel bebas terendam banjir 100%. |
| **`qualityGrade`** | `String` | Grade fisik keseluruhan showroom: `GRADE_A`, `GRADE_B`. |
| **`agingDays`** | Computed: `Today - createdAt` | Jumlah hari mobil parkir di showroom. Jika $>60$ hari diberi flag merah **Slow Moving**. |
| **`showroomLocation`**| `String` | Posisi unit fisik: "Lantai 1 Showroom Utama", "Pool Cengkareng", "Salon Poles Bodi". |

---

## 10. Katalog Lengkap Endpoint REST API Backend Modul Inventaris

Berikut daftar endpoint controller terintegrasi pada backend NestJS (`/api/inventory`):

### 10.1 Submenu 2: Perencanaan & Pengadaan Unit (`/api/inventory/procurement`)
| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/schedule` | `INVENTORY_STAFF`, `ADMIN` | Membuat manifes pra-kedatangan (DO baru, Beli bekas, Trade-In). |
| `GET` | `/list` | `INVENTORY_STAFF`, `ADMIN`, `MGMT` | Mengambil seluruh antrean pengadaan dengan filter status. |
| `GET` | `/:id` | `INVENTORY_STAFF`, `ADMIN`, `MGMT` | Detail manifes pengadaan, data vendor, dan jadwal tiba. |
| `POST` | `/:id/admin-check/stage-1` | `INVENTORY_STAFF`, `ADMIN` | Mencatat hasil **Verifikasi Pra-Administrasi Tahap 1**. |
| `PATCH`| `/:id/reschedule` | `INVENTORY_STAFF`, `ADMIN` | Mengubah jadwal kedatangan truk towing jika terjadi kendala jalan. |

### 10.2 Submenu 3: Antrean & Eksekusi Inspeksi Lapangan (`/api/inventory/inspections`)
| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/planning-queue` | `INVENTORY_STAFF`, `ADMIN` | Antrean jadwal inspeksi yang harus disiapkan orang lapangan hari ini. |
| `PATCH`| `/:id/mark-arrived` | `INVENTORY_STAFF` (Lapangan), `ADMIN` | Menandai mobil telah turun dari towing ke bay inspeksi (`ARRIVED_IN_BAY`). |
| `POST` | `/:id/submit-inspection`| `INVENTORY_STAFF` (Lapangan), `ADMIN` | Submit hasil checklist 150 titik + upload foto fisik (`multipart/form-data`). |

### 10.3 Submenu 4: Meja Verifikasi & Approval Gate (`/api/inventory/approvals`)
| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/waiting-list` | `ADMIN`, `MANAGEMENT` | Mengambil daftar mobil yang selesai diinspeksi & menunggu keputusan akhir. |
| `POST` | `/:id/admin-check/stage-2` | `INVENTORY_STAFF`, `ADMIN` | Mencatat hasil **Verifikasi Pasca-Administrasi Tahap 2** (Fisik vs Berkas). |
| `POST` | `/:id/decision` | `ADMIN`, `MANAGEMENT` | Keputusan Manajer: `APPROVE` (Resmi masuk stok) atau `REJECT` (Tolak/Retur). |

### 10.4 Submenu 1: Stok Unit Aktif Showroom (`/api/vehicles`)
| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Publik / Internal | Katalog stok aktif dengan filter multi-brand, ganjil-genap, status pajak, aging stock. |
| `GET` | `/:id` | Publik / Internal | Detail spesifikasi unit, status legalitas, dan riwayat mutasi status lengkap. |
| `PATCH`| `/:id/status` | `INVENTORY_STAFF`, `ADMIN` | Mutasi status internal (`AVAILABLE`, `RESERVED`, `SOLD`, `INACTIVE`). |

---

## 11. Rekonstruksi Arsitektur Peran (Modern RBAC Governance)

Berdasarkan keputusan strategis rekayasa sistem, **AutoMobil tidak lagi terikat pada batasan formalitas 8 role generik proposal PDF**. Kita merekonstruksi seluruh struktur peran (*User Role & Sub-Role Hierarchy*) agar mencerminkan pembagian kerja profesional showroom modern di Indonesia:

### 11.1 Rekonstruksi Tim Inventaris & Pengendalian Aset (Inventory Squad)
Modul Inventaris dikelola oleh 4 spesialisasi peran yang saling mengawasi (*Checks and Balances*):

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   STRUKTUR PERAN TIM INVENTARIS & ASET DEALER                          │
├────┬─────────────────────────────┬─────────────────────────────────────────────────────┤
│ NO │ ROLE REKONSILIASI           │ DESKRIPSI & TANGGUNG JAWAB KHUSUS                   │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 1  │ INVENTORY_OFFICE_STAFF      │ Staf Kantor Logistik: Input DO pabrikan, intake     │
│    │ (Administrasi Pengadaan)    │ beli mobil bekas konsumen, input modal beli dealer, │
│    │                             │ dan eksekusi Cek Administrasi Tahap 1 & Tahap 2.    │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 2  │ INVENTORY_FIELD_INSPECTOR   │ Teknisi Inspeksi Lapangan: Bertugas di bay inspeksi,│
│    │ (Inspektor Kualitas Fisik)  │ cek ketokan fisik VIN & mesin, cek 150 titik fisik, │
│    │                             │ foto bukti bodi/mesin, dan submit grade fisik.      │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 3  │ INVENTORY_YARD_CONTROLLER   │ Pengendali Armada Lapangan: Mengatur slot parkir    │
│    │ (Staf Parkir & Rekondisi)   │ (Lantai 1, Pool Gudang B), membawa unit ke salon    │
│    │                             │ detailing poles bodi, dan mencatat pergerakan unit. │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 4  │ OPERATIONS_MANAGER          │ Manajer Operasional Dealer / Owner: Pemegang wewenang│
│    │ (Kepala Gudang / Manajer)   │ Approval Gate masuk stok, revisi harga jual OTR,    │
│    │                             │ diskon unit aging >60 hari, dan perjanjian konsinyasi│
└────┴─────────────────────────────┴─────────────────────────────────────────────────────┘
```

---

### 11.2 Rekonstruksi Tim Penjualan & Komersial (Sales Squad Multi-Role)
Tim Sales tidak lagi dipukul rata sebagai satu akun "Sales", melainkan memiliki spesialisasi peran:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        STRUKTUR MULTI SUB-ROLE TIM SALES SHOWROOM                      │
├────┬─────────────────────────────┬─────────────────────────────────────────────────────┤
│ NO │ SUB-ROLE SALES              │ FUNGSI & INTERAKSI TERHADAP INVENTARIS              │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 1  │ SALES_COUNTER               │ Sales Lantai Showroom: Melayani walk-in customer di │
│    │ (Showroom Floor Sales)      │ showroom, memilih mobil pameran yang AVAILABLE, dan │
│    │                             │ mengunci booking unit saat konsumen deal tanda jadi.│
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 2  │ SALES_FIELD_EXECUTIVE       │ Sales Lapangan & Fleet Korporat: Menangani penjualan│
│    │ (Direct & Corporate Sales)  │ borongan armada ke perusahaan, pameran mall, dan    │
│    │                             │ mengunci beberapa unit alokasi sekaligus.           │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 3  │ DIGITAL_LEAD_SPECIALIST     │ Sales Digital / BDC: Khusus merespons inquiry masuk │
│    │ (Inquiry & Tele-Marketing)  │ dari website, WhatsApp, dan medsos. Cek stok online │
│    │                             │ untuk menjadwalkan test drive dan visit konsumen.   │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 4  │ SALES_SUPERVISOR            │ Pemimpin Regu Sales: Membantu negosiasi closing,    │
│    │ (Team Leader)               │ wewenang diskon hingga Rp 2.500.000, supervisi sales│
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 5  │ SALES_MANAGER               │ Pimpinan Cabang Komersial: Wewenang persetujuan     │
│    │ (Head of Sales)             │ diskon penuh (> Rp 5.000.000), penentuan target OTR,│
│    │                             │ dan approval pengadaan mobil tukar-tambah (Trade-In)│
└────┴─────────────────────────────┴─────────────────────────────────────────────────────┘
```

---

### 11.3 Matriks Matang Hak Akses Operasional Lintas Peran

| Hak Akses / Tindakan Operasional | Staf Kantor Logistik | Inspektor Lapangan | Pengatur Parkir (Yard) | Tim Sales (All) | Sales Manager | Manajer Operasional |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Input DO & Manifes Pra-Kedatangan** | **Eksekutor** | - | - | - | - | Supervisi |
| **Verifikasi Administrasi Tahap 1** | **Eksekutor** | - | - | - | - | Supervisi |
| **Konfirmasi Mobil Tiba di Bay** | - | **Eksekutor** | ✓ Bantu | - | - | - |
| **Inspeksi Fisik 150 Titik & Foto** | - | **Eksekutor** | - | - | - | - |
| **Verifikasi Pasca-Administrasi Tahap 2**| **Eksekutor** | - | - | - | - | Supervisi |
| **Relokasi Slot Parkir Showroom** | - | - | **Eksekutor** | - | - | ✓ |
| **Approval Gate Masuk Stok Showroom**| Dilarang | Dilarang | Dilarang | Dilarang | - | **Otoritas Tunggal**|
| **Kunci Unit / Booking Konsumen** | - | - | - | **Eksekutor** | ✓ Override | - |
| **Revisi Harga Jual OTR / Promo Aging**| - | - | - | Dilarang | Usulkan | **Otoritas Tunggal**|
| **Lihat Modal Beli Dealer (Purchase Cost)**| **Lihat & Input**| **Rahasia (Hidden)**| **Rahasia** | **Rahasia** | **Rahasia** | **Lihat Penuh** |
| **Lihat Stok Siap Jual (AVAILABLE)** | ✓ | ✓ | ✓ | **Katalog Sales**| **Katalog Sales**| ✓ |

---

## 12. Proses Bisnis Pelengkap Inventaris Showroom (Advanced Operations)

Selain alur masuk dan keluar, modul inventaris showroom modern dilengkapi dengan 4 proses bisnis krusial:

### 12.1 Manajemen Relokasi Fisik & Slot Parkir (Yard Movement Tracking)
Mobil fisik di dealer sering berpindah tempat. Sistem menyediakan fitur pemindahan slot parkir:
- Pilihan Lokasi Fisik: `Lantai 1 Showroom Utama (Slot A-01 s/d A-10)`, `Lantai 2 Mezzanine`, `Pool Terbuka Belakang`, `Salon Detailing & Poles Bodi`, `Bay Servis Bengkel`.
- Setiap perpindahan dicatat oleh `INVENTORY_YARD_CONTROLLER` sehingga sales dan konsumen tidak bingung mencari fisik mobil saat inspeksi langsung.

### 12.2 Pengelolaan Umur Stok & Kebijakan Diskon Cuci Gudang (Aging Stock Policy)
Showroom mobil menanggung biaya modal tertahan (*holding cost*). Sistem memberlakukan otomatisasi telemetri umur stok:
- **0 – 30 Hari (Fresh Arrival):** Dijual dengan harga OTR reguler standar.
- **31 – 60 Hari (Normal Stock):** Pemantauan penawaran sales.
- **> 60 Hari (Slow Moving Stock):** Sistem memunculkan **Warning Tag Kuning** di dashboard Manajer.
- **> 90 Hari (Dead Stock / Modal Macet):** Sistem memberi rekomendasi otomatis kepada Manajer Operasional untuk melakukan **Revisi Harga Jual OTR (Price Markdown)** atau menerbitkan kupon diskon promo cuci gudang showroom.

### 12.3 Penanganan Khusus Unit Konsinyasi (Titip Jual Konsumen)
Bagi mobil titip jual milik konsumen perorangan:
- Sistem mencatat nomor Perjanjian Konsinyasi, batas masa titip (misal: 30 atau 60 hari kerja), dan komisi dealer (persentase atau nominal tetap, misal Rp 5.000.000 per unit terjual).
- Jika batas waktu habis dan mobil belum laku, sistem mengeluarkan alert kepada staf kantor untuk menghubungi pemilik guna perpanjangan atau penarikan unit.

### 12.4 Cetak QR Code & Lembar Kaca Mobil Showroom (Showroom Window Spec Sheet)
Saat mobil resmi berstatus `AVAILABLE`:
- Sistem menyediakan tombol **`[ Cetak Lembar Spek Kaca (PDF / Print) ]`** berformat A4 standar showroom mewah.
- Lembar kaca memuat: Logo Showroom, Nama Varian, Tahun, Kilometer Odometer, Status Pajak, Kelengkapan Surat, Transmisi, Harga Jual OTR, dan **Kode QR Interaktif**.
- Pengunjung showroom yang berjalan-jalan di antara mobil dapat memindai QR Code tersebut dengan kamera ponsel untuk langsung membuka katalog digital, melihat galeri foto interior, dan menghitung simulasi cicilan kredit secara mandiri.

---

## 13. Peran & Interaksi Tim Sales terhadap Data Inventaris (Sales Touchpoints & State Mutation)

Pertanyaan mendasar dalam tata kelola showroom: **Apakah Sales masuk ke dalam Modul Inventaris dan apakah Sales boleh mengubah data mobil?**

### 13.1 Batasan Wewenang Sales (Principle of Least Privilege)
Dalam standar kontrol internal dealer profesional:
1. **Sales DILARANG KERAS Mengedit Spesifikasi Fisik & Finansial Baku:**
   - Sales **tidak boleh** mengedit: Nomor Rangka (VIN), Nomor Mesin, Warna, Odometer asli, maupun Harga Modal Beli Dealer (*Purchase Cost*).
   - Membuka akses edit fisik/harga modal kepada Sales adalah celah manipulasi (*fraud*) terbesar di bisnis showroom.
2. **Sales DILARANG Mengubah Status Mobil Secara Manual / Sepihak:**
   - Sales tidak memiliki tombol *"Ubah Status"* bebas. Status mobil tidak boleh diubah hanya dengan menggeser dropdown status tanpa ada dokumen transaksi pendukung.

### 13.2 Bagaimana Sales Mengubah Status Mobil? (Event-Driven State Mutation)
Perubahan data atau status unit mobil oleh Sales **HANYA DAPAT TERJADI SECARA OTOMATIS MELALUI PERISTIWA TRANSAKSI RESMI**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│             BAGAIMANA AKTIVITAS SALES MEMUTASI STATUS UNIT KENDARAAN                   │
├────┬─────────────────────────────┬───────────────────────────┬────────────────────────┤
│ NO │ AKTIVITAS BISNIS SALES      │ MODUL PEMICU              │ DAMPAK TERHADAP INVENTARIS │
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 1  │ Pelanggan Setor Booking Fee │ Modul Sales               │ Status unit otomatis mutasi│
│    │ Tanda Jadi Kunci Unit       │ (`POST /api/sales/booking`)│ dari AVAILABLE ➔ RESERVED. │
│    │                             │                           │ Tercatat nama sales & jam. │
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 2  │ Booking Batal / Kadaluwarsa │ Modul Sales / Kasir       │ Status unit otomatis balik │
│    │ / Refund Dana Tanda Jadi    │ (`POST /api/sales/cancel`)│ dari RESERVED ➔ AVAILABLE. │
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 3  │ Pelunasan SPK / DP Lunas    │ Modul Payments (Kasir)    │ Status unit otomatis mutasi│
│    │ Diverifikasi Bagian Keuangan│ (`PATCH /api/payments/...`│ dari RESERVED ➔ SOLD       │
│    │                             │ verify)                   │ (Terkunci permanen).       │
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 4  │ Pelaksanaan Uji Kendara     │ Modul Test Drives         │ Status operasional sementara│
│    │ Bersama Calon Konsumen      │ (`POST /api/test-drives`) │ TEST_DRIVE & saat selesai  │
│    │                             │                           │ Odometer unit bertambah KM.│
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 5  │ Konsumen Mengajukan Tukar   │ Modul Trade-In / Sales    │ Menerbitkan Tiket Staging  │
│    │ Tambah (Mobil Bekas Masuk)  │ (`POST /api/trade-in/...`)│ Pengadaan Mobil Bekas baru │
│    │                             │                           │ ke Tim Inspeksi Lapangan.  │
└────┴─────────────────────────────┴───────────────────────────┴────────────────────────┘
```

### 13.3 Tampilan Antarmuka Modul Inventaris untuk Akun Sales
Di dashboard, Sales **TETAP MEMILIKI AKSES KE SUBMENU 1: KATALOG STOK UNIT AKTIF (`/dashboard/inventory/stock`)**, namun disajikan dalam antarmuka interaktif khusus penjualan (*Sales Showroom Floor*):
- **Tampilan Interaktif Sales:**
  - Sales melihat unit mana saja yang berstatus **`AVAILABLE (Siap Jual)`**.
  - Sales dapat memfilter cepat: Merek, Transmisi, Rentang Harga, dan Plat Ganjil/Genap (untuk menjawab pertanyaan instan calon pembeli).
  - Di setiap kartu mobil, Sales memiliki tombol aksi cepat:
    - 📄 `[ Buat Surat Penawaran / Quotation ]`
    - 🔒 `[ Kunci Unit / Booking Konsumen ]`
    - 🏎️ `[ Jadwalkan Uji Kendara / Test Drive ]`
- **Tampilan Terproteksi:**
  - Submenu 2 (Perencanaan Pengadaan), Submenu 3 (Antrean Inspeksi Lapangan), dan Submenu 4 (Approval Gate Manajer) **disembunyikan dari navigasi Sales**.
  - Kolom modal beli dealer (*purchase cost*) disembunyikan; Sales hanya melihat Harga Jual OTR Showroom dan batas diskon maksimal wewenangnya (Maksimal Rp 5.000.000).

---

## 14. Peta Integrasi Lintas Modul & Titik Temu Masa Depan (Cross-Module Future Handoffs)

Modul 01 Inventaris Mobil ini tidak berdiri sendiri di ruang hampa. Data unit fisik yang dikelolanya menjadi muara input dan pemicu bagi seluruh modul lain di dalam ekosistem AutoMobil:

```
                                  ┌───────────────────────────────┐
                                  │      MODUL 01: INVENTORY      │
                                  │   (Physical Asset Lifecycle)  │
                                  └───────────────┬───────────────┘
                                                  │
         ┌──────────────────┬─────────────────────┼─────────────────────┬──────────────────┐
         ▼                  ▼                     ▼                     ▼                  ▼
┌─────────────────┐┌─────────────────┐  ┌──────────────────┐  ┌──────────────────┐┌──────────────────┐
│ MODUL 02: CRM   ││ MODUL 03: TEST DRV│ │ MODUL 04: SPK    │  │ MODUL 05: KASIR  ││ MODUL 07: BENGKEL│
│ Auto-Match Wish-││ Kunci Unit SPK  │  │ Kas Masuk Beli & │  │ Internal Work    ││ BASTK Serah     │
│ list Calon Buyer││ Booking (RESERV)│  │ Laba Kotor Unit  │  │ Order Poles Body ││ Terima & Garansi│
└─────────────────┘└─────────────────┘  └──────────────────┘  └──────────────────┘└──────────────────┘
```

### 14.1 Hubungan ke Modul 02: CRM & Prospek Sales (Automated Lead-Inventory Matching)
- **Titik Temu:** Saat sebuah unit mobil bekas atau unit baru selesai di-*approve* masuk status `AVAILABLE` di showroom, sistem secara cerdas memeriksa basis data *Customer Wishlist* pada modul CRM.
- **Dampak Otomatis:** Jika ada konsumen yang sebelumnya mencatat: *"Mencari Honda HR-V Putih tahun 2022-2023 budget Rp 350-380 Juta"*, sistem seketika memicu notifikasi prioritas (*High-Priority Lead Notification*) ke Sales yang memegang prospek tersebut: *"Armada baru cocok dengan prospek Pak Budi! Segera hubungi untuk penawaran."*

### 14.2 Hubungan ke Modul 03: Manajemen Uji Kendara / Test Drive (Fleet Availability & Schedule Buffer)
- **Titik Temu:** Calon pembeli yang berminat ingin mencoba langsung performa unit di jalan raya sebelum memutuskan membeli.
- **Dampak Otomatis:** Modul Test Drive memeriksa status unit di Modul 01. Mobil yang boleh digunakan untuk sesi uji kendara **wajib berstatus AVAILABLE**. Sistem secara otomatis menerapkan buffer minimal 2 jam antar-sesi pada armada yang sama (Invariant TC-DRV-01) dan mencatat mutasi odometer setelah sesi selesai.

### 14.3 Hubungan ke Modul 04: Transaksi Penjualan, SPK & Booking (Atomic Reservation Lock)
- **Titik Temu:** Saat Surat Pesanan Kendaraan (SPK) atau pemesanan booking diterbitkan, sistem memicu penguncian atomik `prisma.$transaction`.
- **Dampak Otomatis:** Unit berpindah ke `RESERVED`. Tanggal jatuh tempo booking (misal: 7 hari kerja) mulai dihitung mundur. Jika masa berlaku habis dan kasir belum memverifikasi uang muka (DP), status mobil otomatis lepas kembali ke `AVAILABLE`.

### 14.4 Hubungan ke Modul 05: Kasir, Pembayaran & Rekonsiliasi Finansial
- **Titik Temu:** 
  1. *Arus Kas Keluar (Cash Outflow):* Saat pengadaan mobil baru (bayar ke ATPM) atau beli mobil bekas dari konsumen disetujui, modul Kasir otomatis menerima draf voucher pengeluaran kas modal (*Purchase Cost Disbursement*).
  2. *Rekonsiliasi Laba Kotor Unit:* Saat mobil terjual lunas, sistem menghitung otomatis laba kotor per unit:
     $$\text{Gross Profit} = \text{Harga Jual OTR} - \text{Modal Beli (Purchase Cost)} - \text{Biaya Poles/Perbaikan (Repair Cost)}$$

### 14.5 Hubungan ke Modul 06: Tukar Tambah / Trade-In (Appraisal Intake Bridge)
- **Titik Temu:** Konsumen yang membeli mobil baru dapat menukarkan mobil lamanya.
- **Dampak Otomatis:** Modul Trade-In otomatis menerbitkan tiket antrean pengadaan baru (`PROC-TRADE-IN-XXX`) ke Modul 01 Inventaris. Tim inspeksi lapangan menguji fisik mobil lama tersebut, mengeluarkan skor penilaian (*appraisal result*), dan nilai taksiran final langsung memotong nilai DP pada SPK penjualan mobil baru.

### 14.6 Hubungan ke Modul 07: Bengkel & Detailing Showroom (Internal Reconditioning Work Order)
- **Titik Temu:** Hasil inspeksi fisik lapangan menunjukkan mobil bekas memiliki baret minor atau butuh ganti oli.
- **Dampak Otomatis:** Modul Inventaris secara otomatis menerbitkan **Internal Work Order (SPK Bengkel Rekondisi)** ke Modul Bengkel (*Workshop*). Status operasional mobil tercatat `IN_WORKSHOP` (Di Salon Poles / Servis) sebelum unit diizinkan dipajang di showroom lantai utama. Biaya pengerjaan bengkel otomatis tercatat sebagai penambah biaya modal (*reconditioning cost*).

### 14.7 Hubungan ke Modul 08: Purna Jual, BASTK Serah Terima & Garansi Resmi
- **Titik Temu:** Mobil yang telah lunas dan siap diserahkan ke alamat konsumen.
- **Dampak Otomatis:** Modul After-Sales menarik data nomor VIN, nomor mesin, dan nomor polisi dari Modul Inventaris untuk dicetak pada dokumen **Berita Acara Serah Terima Kendaraan (BASTK)**. Sesaat setelah dokumen ditandatangani konsumen, modul After-Sales otomatis mengaktifkan polis garansi resmi (`Warranty`) selama 36 bulan atau 100.000 KM yang mengikat nomor VIN tersebut.

### 14.8 Hubungan ke Modul 09: Asisten Cerdas AI (Google Gemini 1.5 Flash Feed)
- **Titik Temu:** Katalog mobil yang berstatus `AVAILABLE` disajikan sebagai *dynamic knowledge context* bagi asisten AI di website showroom.
- **Dampak Otomatis:** Pengunjung website yang bertanya: *"Tolong carikan mobil keluarga 7 penumpang transmisi matik harga di bawah Rp 400 juta yang platnya genap"* akan dijawab oleh AI menggunakan data stok inventaris yang benar-benar ada di showroom saat itu.

### 14.9 Hubungan ke Modul 10: Eksekutif Telemetri & 15 Laporan Operasional
- **Titik Temu:** Seluruh mutasi pergerakan unit, waktu menginap di showroom, dan valuasi aset mengalir ke Modul Laporan.
- **Dampak Otomatis:** Mengisi Laporan #4 (Laporan Stok & Perputaran Unit Showroom), Laporan #12 (Laporan Konsolidasi Pendapatan), serta kartu telemetri *Holding Cost & Dead Stock* pada dashboard jajaran Direksi.

---

## 15. Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)

1. **Selaras Penuh dengan Scope Proposal PDF (`Kelompok 1 - AutoMobil.pdf`):**
   - Bab 2.3.2 & 3.2 PDF menetapkan adanya modul *Vehicle and Inventory Management* dengan fungsi *Vehicle catalog, listing, specification, photos, status, availability, history, allocation, trade-in*.
   - Bab 1.5 PDF menetapkan adanya peran *Inventory Staff* dan *Management*.
2. **Pengayaan Lapangan (Engineering Extraction):**
   - Proposal PDF tidak menjelaskan detail teknis operasional penerimaan unit. Rekayasa sistem kita menjabarkan bagaimana data mobil masuk secara aman menggunakan **alur dua tahap verifikasi administrasi (Two-Stage Admin Check)**, **planning kedatangan towing**, **checklist inspeksi lapangan**, dan **meja persetujuan manajer (Approval Gate)**.
3. **Kesiapan Eksekusi:**
   - Skema database di atas siap dimigrasikan ke Prisma, dan rancangan UI siap diimplementasikan ke antarmuka frontend dashboard.

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 01 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), dan Deden (Database Architect).*
