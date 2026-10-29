# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 04: TRANSAKSI PENJUALAN, SURAT PESANAN KENDARAAN (SPK) & BOOKING MANAGEMENT
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/04_SALES_ORDER_SPK_AND_BOOKING.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Tanggal Rilis:** Oktober 2026 – Versi 1.0 (Integrasi Kunci Stok Atomik, Alur Kredit Leasing, & Matriks Diskon)  
> **Aktor & Peran:** Tim Sales Executive (`SALES_COUNTER` & `SALES_FIELD_EXECUTIVE`), Admin Digital (`CRM_DIGITAL_ADMIN`), Supervisor Penjualan (`SALES_SUPERVISOR`), Manajer Penjualan (`SALES_MANAGER`), Kasir / Bagian Keuangan (`FINANCE`), Bagian Pengiriman Logistik (`DELIVERY_OFFICER`), dan Pembeli (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Dari Minat Konsumen Menjadi Dokumen Legal Transaksi](#1-filosofi-bisnis-dari-minat-konsumen-menjadi-dokumen-legal-transaksi)
2. [Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)](#2-hierarki-struktur-menu-sederhana--wajar-anti-over-engineering)
3. [Siklus Hidup 6 Tahapan Transaksi Penjualan (SPK State Machine)](#3-siklus-hidup-6-tahapan-transaksi-penjualan-spk-state-machine)
4. [Mekanisme Atomik Penguncian Stok Mobil (Invariants TC-INV-01 & TC-INV-02)](#4-mekanisme-atomik-penguncian-stok-mobil-invariants-tc-inv-01--tc-inv-02)
5. [Skema Pembayaran: Pembelian Tunai vs Kredit Multi-Leasing](#5-skema-pembayaran-pembelian-tunai-vs-kredit-multi-leasing)
6. [Tata Kelola Ambang Batas Diskon & Approval Manajer (Invariant TC-FIN-01)](#6-tata-kelola-ambang-batas-diskon--approval-manajer-invariant-tc-fin-01)
7. [Arsitektur Basis Data Relasional Transaksi SPK (MySQL / Prisma Schema)](#7-arsitektur-basis-data-relasional-transaksi-spk-mysql--prisma-schema)
8. [Standar Berkas & Dokumen Cetak Showroom (PDF Paperwork Engine)](#8-standar-berkas--dokumen-cetak-showroom-pdf-paperwork-engine)
9. [Proses Serah Terima Kendaraan & Penerbitan BASTK](#9-proses-serah-terima-kendaraan--penerbitan-bastk)
10. [Katalog Lengkap Endpoint REST API Backend Modul Penjualan](#10-katalog-lengkap-endpoint-rest-api-backend-modul-penjualan)
11. [Matriks Pemisahan Wewenang (Segregation of Duties: Sales vs Kasir vs Manajer)](#11-matriks-pemisahan-wewenang-segregation-of-duties-sales-vs-kasir-vs-manajer)
12. [Keterhubungan Lintas Modul (Cross-Module Linkage to 01, 02, 03, & 05)](#12-keterhubungan-lintas-modul-cross-module-linkage-to-01-02-03--05)
13. [Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)](#13-audit-keselarasan-terhadap-dokumen-acuan-proposal-pdf-vs-rekayasa-sistem)

---

## 1. Filosofi Bisnis: Dari Minat Konsumen Menjadi Dokumen Legal Transaksi

Di **Modul 01 (Inventaris)** kita memiliki stok unit mobil fisik yang `AVAILABLE`, dan di **Modul 02 (CRM)** kita berhasil mengonversi pertanyaan konsumen menjadi minat kuat di tahapan `NEGOTIATION`.

Namun, dalam industri otomotif, **kesepakatan lisan bukanlah sebuah penjualan**. Penjualan mobil adalah perikatan perdata resmi bernilai ratusan juta rupiah yang melibatkan hak milik, perpajakan, kepolisian, dan pihak ketiga (lembaga pembiayaan / leasing).

Modul **Transaksi Penjualan & SPK** bertindak sebagai benteng legalitas dan finansial yang memastikan:
1. **Kepastian Hak Unit (*Inventory Locking*):** Tidak boleh ada dua konsumen berbeda yang membayar tanda jadi untuk mobil fisik yang sama (*double-booking prevention*).
2. **Kepatuhan Margin Dealer (*Discount Governance*):** Diskon harga tidak boleh diobral sepihak oleh sales tanpa kendali keuntungan showroom.
3. **Keteraturan Arus Kas (*Cashflow Certainty*):** Unit mobil dilarang keluar dari showroom sebelum dana pelunasan tunai masuk ke rekening dealer atau *Purchase Order (PO)* pencairan dari pihak leasing telah terbit dan diverifikasi bagian kasir.

---

## 2. Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)

Navigasi modul penjualan dirancang singkat, padat, dan mencerminkan istilah bisnis transaksi dealer di Indonesia:

```
[📂 PENJUALAN & SPK] (Menu Navigasi Sidebar)
 │
 ├── 📝 1. Daftar SPK           (/dashboard/sales/orders)
 │         ↳ Monitoring seluruh berkas Surat Pesanan Kendaraan (SPK): aktif, menunggu akad leasing,
 │           lunas, hingga siap dijadwalkan pengiriman unit.
 │
 ├── 📑 2. Surat Penawaran      (/dashboard/sales/quotations)
 │         ↳ Draf estimasi harga OTR, simulasi angsuran kredit leasing, dan kalkulasi promo diskon
 │           yang dapat dicetak atau dikirim via WhatsApp ke calon pembeli.
 │
 ├── 🔒 3. Tanda Jadi & Booking (/dashboard/sales/bookings)
 │         ↳ Penguncian unit mobil inventaris dengan setoran booking fee, pemantauan batas masa berlaku
 │           booking (countdown timer), dan mekanisme pembatalan / pelepasan unit.
 │
 ├── ⚖️ 4. Persetujuan Diskon   (/dashboard/sales/discount-approvals)
 │         ↳ Meja kerja Manajer Penjualan: Menyetujui atau menolak dispensasi potongan harga
 │           di atas batas wewenang sales (> Rp 5.000.000).
 │
 └── 🚚 5. Serah Terima Unit    (/dashboard/sales/deliveries)
           ↳ Logistik pengantaran mobil ke alamat konsumen (via driving/towing), pemeriksaan kelengkapan
           dokumen (STNK/BPKB/Buku Servis), dan penandatanganan BASTK resmi.
```

---

## 3. Siklus Hidup 6 Tahapan Transaksi Penjualan (SPK State Machine)

Setiap pesanan mobil bergerak melalui mesin status (*state machine*) yang ketat:

```mermaid
stateDiagram-v2
    [*] --> DRAFT_QUOTATION : Sales Terbitkan Estimasi Penawaran OTR
    
    DRAFT_QUOTATION --> BOOKED : Konsumen Setor Booking Fee (Kunci Unit RESERVED)
    
    BOOKED --> FINANCING_PROCESS : Pilih Jalur Pembayaran (Tunai Bertahap / Leasing)
    
    state FINANCING_PROCESS {
        [*] --> SURVEY_LEASING : Ajukan Aplikasi ke Lembaga Pembiayaan
        SURVEY_LEASING --> PO_ISSUED : Leasing Terbitkan PO / SPK Disetujui
        SURVEY_LEASING --> LEASING_REJECTED : Analisis Kredit Ditolak
    }
    
    FINANCING_PROCESS --> FULLY_PAID : Pelunasan Sisa Dana / PO Leasing Diverifikasi Kasir
    
    FULLY_PAID --> READY_FOR_DELIVERY : Mobil Disalon Detailing & PDI Terakhir Selesai
    
    READY_FOR_DELIVERY --> COMPLETED : Serah Terima Mobil & Tanda Tangan BASTK (Status: SOLD)
    
    BOOKED --> CANCELLED : Konsumen Mundur / Masa Booking Kadaluwarsa
    LEASING_REJECTED --> CANCELLED : Pengajuan Kredit Gagal & Konsumen Batal
    
    CANCELLED --> [*] : Unit Mobil Kembali ke AVAILABLE
    COMPLETED --> [*]
```

### Rincian Kriteria Perpindahan Status:
1. **`DRAFT_QUOTATION` (Surat Penawaran):** Draf rincian harga OTR mobil, pilihan paket aksesoris, dan simulasi cicilan pembiayaan. Belum mengunci stok mobil.
2. **`BOOKED` (Terkunci Tanda Jadi):** Konsumen membayar tanda jadi (*Booking Fee*, misal Rp 5.000.000 – Rp 10.000.000). **Mobil di Modul 01 otomatis terkunci berstatus `RESERVED`**. Masa booking berlaku selama 7 hari kalender.
3. **`FINANCING_PROCESS` (Proses Pembayaran / Leasing):**
   - *Jalur Tunai:* Konsumen menunggu transfer sisa pelunasan.
   - *Jalur Kredit:* Berkas KTP, KK, NPWP, dan rekening koran dikirim ke rekanan leasing (BCA Finance, Mandiri Utama Finance, dll). Status berubah ke `PO_ISSUED` jika leasing menyetujui pembiayaan.
4. **`FULLY_PAID` (Lunas Terverifikasi):** Bagian kasir/keuangan (`FINANCE`) mengonfirmasi bahwa seluruh dana pelunasan (uang muka tunai + PO leasing) telah masuk ke rekening showroom.
5. **`READY_FOR_DELIVERY` (Siap Kirim):** Unit mobil masuk salon detailing untuk poles bodi terakhir, pengecekan bensin, dan kelengkapan kunci serep/dokumen jalan (*Pre-Delivery Inspection / PDI*).
6. **`COMPLETED` (Selesai):** Mobil diserahkan di showroom atau dikirim via truk towing ke rumah pembeli. Konsumen menandatangani **Berita Acara Serah Terima Kendaraan (BASTK)**. Unit mobil fisik berstatus permanen **`SOLD`**.
7. **`CANCELLED` (Batal & Unit Dilepas):** Jika booking dibatalkan atau pengajuan kredit leasing ditolak tanpa ada pengganti, status transaksi menjadi `CANCELLED`. **Unit mobil di Modul 01 otomatis dilepas kembali berstatus `AVAILABLE`**.

---

## 4. Mekanisme Atomik Penguncian Stok Mobil (Invariants TC-INV-01 & TC-INV-02)

Penguncian mobil saat transaksi booking adalah batas transaksi (*isolation boundary*) paling kritis dalam sistem:

```mermaid
sequenceDiagram
    autonumber
    actor S as Sales Penanggung Jawab
    participant API as Backend Controller (/sales/bookings)
    participant TX as Prisma Database Transaction
    participant INV as Tabel Vehicle (Modul 01)
    participant BOK as Tabel Booking
    participant HST as Tabel VehicleStatusHistory
    
    S->>API: POST /api/sales/bookings { customerId, vehicleId, bookingFee: 10.000.000 }
    API->>TX: Buka prisma.$transaction (ACID Boundary)
    
    TX->>INV: SELECT * FROM Vehicle WHERE id = vehicleId FOR UPDATE (Row Lock)
    
    alt Status Mobil BUKAN 'AVAILABLE'
        INV-->>TX: Status = RESERVED / SOLD
        TX-->>API: Throw ConflictException ("VEHICLE_NOT_AVAILABLE")
        API-->>S: Tampilkan Toast Merah: "Unit mobil sudah ter-booking atau terjual!"
    else Status Mobil 'AVAILABLE'
        TX->>INV: UPDATE Vehicle SET status = 'RESERVED' WHERE id = vehicleId
        TX->>HST: INSERT VehicleStatusHistory (AVAILABLE ➔ RESERVED, Notes: "Booking SPK #...")
        TX->>BOK: INSERT Booking (status = 'CONFIRMED', expiresAt = NOW() + 7 Days)
        TX-->>API: Transaksi Berhasil Commit 100%
        API-->>S: Tampilkan Toast Hijau: "Booking Berhasil! Unit Terkunci 7 Hari."
    end
```

### Aturan Batas Waktu Booking (Booking Expiry Worker):
- Sistem menjalankan cron job otomatis setiap jam (`@Cron('0 * * * *')`).
- Jika sebuah entitas `Booking` telah melewati `expiresAt` (lebih dari 7 hari) dan belum naik status menjadi SPK Pelunasan, sistem secara otomatis:
  1. Mengubah status booking menjadi `EXPIRED`.
  2. Mengembalikan status mobil di Modul 01 dari `RESERVED` kembali ke `AVAILABLE`.
  3. Mencatat riwayat mutasi status mobil (*Status History*) dengan catatan: *"Batas waktu booking habis tanpa pembayaran SPK"*.
  4. Menerbitkan alert ke Sales PIC dan Manajer Penjualan.

---

## 5. Skema Pembayaran: Pembelian Tunai vs Kredit Multi-Leasing

Sistem menerapkan kebijakan pembayaran yang realistis dan hemat biaya operasional bagi showroom:

> [!IMPORTANT]
> **Kebijakan 1 Rekening Bank Utama (Tanpa Payment Gateway Pihak Ketiga):**  
> Mengingat transaksi jual-beli mobil bernilai ratusan juta hingga miliaran rupiah, showroom **TIDAK MENGGUNAKAN PAYMENT GATEWAY** (seperti Midtrans/Xendit) untuk menghindari beban komisi transaksi persentase (MDR fee) yang sangat besar. Seluruh setoran tanda jadi, uang muka (DP), dan pelunasan tunai ditransfer langsung ke **Satu Rekening Bank Utama Resmi Showroom (Rekening Giro Bank BCA a/n PT Showroom)**. Bagian Kasir (`FINANCE`) bertugas memverifikasi mutasi bank harian dan mengunggah konfirmasi tanda terima pembayaran ke sistem.

Sistem mengakomodasi dua skema penyelesaian pembayaran di pasar otomotif Indonesia:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        SKEMA PEMBAYARAN TRANSAKSI KENDARAAN                            │
├──────────────────────────────────────────┬─────────────────────────────────────────────┤
│ 1. PEMBELIAN TUNAI (CASH PAYMENT)        │ 2. PEMBELIAN KREDIT (LEASING / MULTIFINANCE)│
├──────────────────────────────────────────┼─────────────────────────────────────────────┤
│ • Komponen Biaya:                        │ • Komponen Biaya:                           │
│   a. Booking Fee (Tanda Jadi)            │   a. Booking Fee (Memotong Total DP)        │
│   b. Uang Muka Bertahap (Opsional)       │   b. Total Down Payment / TDP Konsumen      │
│   c. Pelunasan Sisa Dana (Full Payment)  │   c. Pokok Pembiayaan dari Lembaga Leasing  │
│                                          │                                             │
│ • Rekening Tujuan: 1 REKENING RESMI      │ • Rekanan Leasing Terintegrasi:             │
│   TUNGGAL SHOWROOM (Bank BCA Giro a/n PT)│   BCA Finance, Mandiri Utama Finance (MUF), │
│   *Tanpa Payment Gateway / Biaya MDR*    │   Adira Finance, Maybank Finance, OTO Multi.│
│                                          │                                             │
│ • Syarat BASTK Kirim Unit:               │ • Syarat BASTK Kirim Unit:                  │
│   Dana 100% telah masuk dan kliring di   │   TDP Konsumen lunas di kasir DAN lembar    │
│   mutasi bank dealer (Verified by Kasir).│   Purchase Order (PO) Leasing resmi terbit. │
└──────────────────────────────────────────┴─────────────────────────────────────────────┘
```

---

## 6. Tata Kelola Ambang Batas Diskon & Approval Manajer (Invariant TC-FIN-01)

Untuk menjaga profitabilitas dealer dan mencegah praktik perang diskon yang merugikan, diberlakukan **3 Tingkat Otoritas Diskon (Three-Tier Discount Hierarchy)**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                      AMBANG BATAS WEWENANG DISKON HARGA OTR                            │
├────┬─────────────────────────────┬───────────────────────────┬────────────────────────┤
│ TIER│ JANGKAUAN DISKON (IDR)      │ TINGKAT OTORITAS          │ ALUR PERSETUJUAN SISTEM│
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 1  │ Rp 0 – Rp 2.500.000         │ Staf Sales                │ Otomatis Disetujui     │
│    │                             │ (`SALES_COUNTER` / `BDC`) │ (*Auto-Approved*)      │
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 2  │ Rp 2.500.001 – Rp 5.000.000 │ Supervisor Penjualan      │ Wajib Approval         │
│    │                             │ (`SALES_SUPERVISOR`)      │ Supervisor Regu        │
├────┼─────────────────────────────┼───────────────────────────┼────────────────────────┤
│ 3  │ > Rp 5.000.000              │ Kepala Cabang             │ Wajib Approval Eksplisit│
│    │ (Diskon Khusus / Cuci Gudang│ (`SALES_MANAGER`)         │ Manajer Penjualan      │
└────┴─────────────────────────────┴───────────────────────────┴────────────────────────┘
```

### Logika Sistem:
- Jika Sales menginput diskon penawaran sebesar **Rp 7.500.000** pada SPK, sistem **TIDAK MENGGAGALKAN INPUT**, melainkan mengubah status diskon menjadi **`PENDING_APPROVAL`**.
- SPK tersebut terkunci dalam status `DRAFT_PENDING_DISCOUNT` dan secara otomatis masuk ke meja kerja Submenu **Persetujuan Diskon (`/dashboard/sales/discount-approvals`)** milik Manajer Penjualan.
- Selama Manajer belum menekan tombol **`[ Setujui Diskon ]`**, SPK belum dapat dicetak resmi dan kasir belum dapat menerima pembayaran pelunasan.

---

## 7. Arsitektur Basis Data Relasional Transaksi SPK (MySQL / Prisma Schema)

Berikut adalah skema tabel modul penjualan dalam Prisma ORM yang mengikat data konsumen, unit mobil, pencatatan kasir, dan BASTK:

```prisma
// ==========================================
// MODUL 04: TRANSAKSI PENJUALAN, SPK & BOOKING
// ==========================================

enum OrderStatus {
  DRAFT_QUOTATION         // Draf surat penawaran harga
  BOOKED                  // Unit terkunci tanda jadi
  FINANCING_PROCESS       // Menunggu pelunasan tunai / survei leasing
  FULLY_PAID              // Dana lunas diverifikasi kasir
  READY_FOR_DELIVERY      // Unit selesai poles PDI & siap kirim
  COMPLETED               // Mobil diserahterimakan (BASTK sah)
  CANCELLED               // Batal transaksi
}

enum PaymentScheme {
  HARD_CASH               // Tunai lunas 1x
  GRADUAL_CASH            // Tunai bertahap (Termin)
  CREDIT_LEASING          // Pembiayaan kredit leasing
}

enum LeasingProvider {
  BCA_FINANCE
  MANDIRI_UTAMA_FINANCE
  ADIRA_FINANCE
  MAYBANK_FINANCE
  OTO_MULTIFINANCE
  OTHER_LEASING
}

enum DiscountStatus {
  AUTO_APPROVED           // Diskon <= 2.5 Juta (Hak Sales)
  SUPERVISOR_APPROVED     // Diskon <= 5 Juta (Disetujui Spv)
  PENDING_MANAGER         // Diskon > 5 Juta (Menunggu Manajer)
  MANAGER_APPROVED        // Disetujui Manajer Penjualan
  REJECTED                // Ditolak Manajer
}

enum BookingPaymentStatus {
  PENDING                 // Menunggu pembayaran tanda jadi
  VERIFIED_PAID           // Pembayaran tanda jadi diverifikasi kasir
  REFUNDED                // Dana tanda jadi dikembalikan
  FORFEITED               // Dana tanda jadi hangus (konsumen mangkir)
}

// 1. Catatan Tanda Jadi & Penguncian Unit Mobil
model Booking {
  id                  Int                   @id @default(autoincrement())
  bookingCode         String                @unique @db.VarChar(50) // e.g. "BOK-202610-0012"
  customerId          Int
  customer            Customer              @relation(fields: [customerId], references: [id])
  vehicleId           Int                   @unique // 1 Mobil hanya boleh punya 1 Booking aktif
  vehicle             Vehicle               @relation(fields: [vehicleId], references: [id])
  salesStaffId        Int
  salesStaff          User                  @relation(fields: [salesStaffId], references: [id])
  
  bookingFee          Decimal               @db.Decimal(15, 2) // Nominal tanda jadi (e.g. Rp 10.000.000)
  paymentStatus       BookingPaymentStatus  @default(PENDING)
  paymentProofUrl     String?               @db.VarChar(255) // Bukti transfer bank
  verifiedByCashierId Int?
  verifiedByCashier   User?                 @relation("CashierBookingVerification", fields: [verifiedByCashierId], references: [id])
  
  expiresAt           DateTime              // Batas waktu booking (7 hari kalender)
  isExpired           Boolean               @default(false)
  cancelledAt         DateTime?
  cancellationNotes   String?               @db.VarChar(255)
  
  salesOrder          SalesOrder?           // Berlanjut ke SPK resmi jika deal
  
  createdAt           DateTime              @default(now())
  updatedAt           DateTime              @updatedAt

  @@index([customerId])
  @@index([salesStaffId])
}

// 2. Berkas Surat Pesanan Kendaraan (SPK Resmi)
model SalesOrder {
  id                  Int                   @id @default(autoincrement())
  orderNumber         String                @unique @db.VarChar(50) // e.g. "SPK-202610-0088"
  bookingId           Int?                  @unique
  booking             Booking?              @relation(fields: [bookingId], references: [id])
  customerId          Int
  customer            Customer              @relation(fields: [customerId], references: [id])
  vehicleId           Int
  vehicle             Vehicle               @relation(fields: [vehicleId], references: [id])
  salesStaffId        Int
  salesStaff          User                  @relation("SalesOrderCreator", fields: [salesStaffId], references: [id])
  
  // Rincian Nilai Finansial
  vehiclePriceOTR     Decimal               @db.Decimal(15, 2) // Harga OTR dasar mobil
  discountAmount      Decimal               @default(0) @db.Decimal(15, 2) // Diskon diajukan
  discountStatus      DiscountStatus        @default(AUTO_APPROVED)
  discountApprovedById Int?
  discountApprovedBy  User?                 @relation("DiscountApprover", fields: [discountApprovedById], references: [id])
  discountNotes       String?               @db.VarChar(255)
  
  netVehiclePrice     Decimal               @db.Decimal(15, 2) // Harga OTR Bersih setelah diskon
  
  // Pilihan Skema Pembayaran
  paymentScheme       PaymentScheme         @default(HARD_CASH)
  leasingProvider     LeasingProvider?
  leasingTenorMonths  Int?                  // Tenor angsuran (12, 24, 36, 48, 60 bulan)
  leasingDownPayment  Decimal?              @db.Decimal(15, 2) // Total DP yang dibayar konsumen
  leasingPoNumber     String?               @db.VarChar(100) // Nomor PO pencairan dari pihak leasing
  leasingPoDocumentUrl String?              @db.VarChar(255) // File scan PDF surat PO leasing
  
  orderStatus         OrderStatus           @default(DRAFT_QUOTATION)
  notes               String?               @db.Text
  
  // Berkas Hilir
  payments            PaymentRecord[]
  deliveryOrder       DeliveryOrder?
  
  createdAt           DateTime              @default(now())
  updatedAt           DateTime              @updatedAt

  @@index([customerId])
  @@index([salesStaffId])
  @@index([orderStatus])
}

// 3. Catatan Penerimaan Pembayaran Kasir (Payment Record)
model PaymentRecord {
  id                  Int                   @id @default(autoincrement())
  receiptNumber       String                @unique @db.VarChar(50) // e.g. "KW-202610-045"
  salesOrderId        Int
  salesOrder          SalesOrder            @relation(fields: [salesOrderId], references: [id], onDelete: Cascade)
  cashierId           Int
  cashier             User                  @relation(fields: [cashierId], references: [id])
  
  amountPaid          Decimal               @db.Decimal(15, 2)
  paymentType         String                @db.VarChar(50) // "BOOKING_FEE", "DOWN_PAYMENT", "SETTLEMENT", "LEASING_DISBURSEMENT"
  paymentMethod       String                @db.VarChar(50) // "BANK_TRANSFER", "VIRTUAL_ACCOUNT", "EDC_DEBIT"
  bankReferenceNumber String?               @db.VarChar(100)
  proofFileUrl        String?               @db.VarChar(255)
  isVerified          Boolean               @default(true)
  paymentDate         DateTime              @default(now())

  @@index([salesOrderId])
  @@index([cashierId])
}

// 4. Berita Acara Serah Terima Kendaraan (BASTK & Pengiriman)
model DeliveryOrder {
  id                  Int                   @id @default(autoincrement())
  bastkNumber         String                @unique @db.VarChar(50) // e.g. "BASTK-202610-0019"
  salesOrderId        Int                   @unique
  salesOrder          SalesOrder            @relation(fields: [salesOrderId], references: [id])
  deliveryOfficerId   Int
  deliveryOfficer     User                  @relation(fields: [deliveryOfficerId], references: [id])
  
  deliveryMethod      String                @db.VarChar(50) // "SELF_PICKUP_SHOWROOM", "TOWING_DELIVERY"
  destinationAddress  String                @db.Text
  scheduledDate       DateTime
  actualDeliveryDate  DateTime?
  
  // Cek Fisik Akhir saat Penyerahan
  odometerAtDelivery  Int                   // KM akhir saat mobil diserahkan
  fuelLevel           String                @db.VarChar(20) // e.g. "HALF", "FULL"
  spareKeyGiven       Boolean               @default(true)
  manualBookGiven     Boolean               @default(true)
  stnkGiven           Boolean               @default(true)
  bpkbStatusGiven     String                @db.VarChar(50) // "ORIGINAL_READY", "LEASING_COLLATERAL"
  
  customerSignatureUrl String?              @db.VarChar(255) // Tanda tangan digital konsumen
  handoverPhotoUrl    String?               @db.VarChar(255) // Foto dokumentasi serah terima unit
  notes               String?               @db.Text
  isDelivered         Boolean               @default(false)
  
  createdAt           DateTime              @default(now())
  updatedAt           DateTime              @updatedAt

  @@index([salesOrderId])
}
```

---

## 8. Standar Berkas & Dokumen Cetak Showroom (PDF Paperwork Engine)

Sistem AutoMobil memiliki generator berkas PDF otomatis standar dealer mewah:

```
┌────────────────────────────────────────────────────────────────────────┐
│               KATALOG BERKAS CETAK RESMI PENJUALAN                     │
├────┬─────────────────────────────┬────────────────────────────────────┤
│ NO │ NAMA DOKUMEN CETAK          │ FUNGSI & ISI INFORMASI RESMI       │
├────┼─────────────────────────────┼────────────────────────────────────┤
│ 1  │ Surat Penawaran Resmi       │ Kop dealer, spesifikasi mobil,     │
│    │ (*Official Quotation*)      │ rincian harga OTR, opsi diskon,    │
│    │                             │ dan tabel simulasi angsuran kredit │
├────┼─────────────────────────────┼────────────────────────────────────┤
│ 2  │ Surat Pesanan Kendaraan     │ Dokumen perikatan hukum bermaterai:│
│    │ (*SPK Resmi*)               │ data pembeli (KTP), VIN, no mesin, │
│    │                             │ rincian bea balik nama, syarat deal│
├────┼─────────────────────────────┼────────────────────────────────────┤
│ 3  │ Kwitansi Tanda Jadi         │ Tanda bukti sah pembayaran uang    │
│    │ (*Official Receipt*)        │ booking fee yang diterbitkan kasir │
├────┼─────────────────────────────┼────────────────────────────────────┤
│ 4  │ Berita Acara Serah Terima   │ Surat bukti perpindahan penguasaan │
│    │ Kendaraan (*BASTK*)         │ fisik mobil beserta cek kelengkapan│
│    │                             │ surat jalan, kunci serep, & toolkit│
└────┴─────────────────────────────┴────────────────────────────────────┘
```

---

## 9. Proses Serah Terima Kendaraan & Penerbitan BASTK

Penyerahan mobil ke tangan konsumen adalah momen puncak (*the golden moment*) dalam transaksi otomotif:

```mermaid
flowchart TD
    A["Kasir Konfirmasi Status: FULLY_PAID\n(Dana Masuk / PO Leasing Valid)"] --> B["Unit Masuk Final PDI & Salon Detailing\n(Poles Bodi, Cuci Mesin, Cek Bensin)"]
    B --> C["Jadwalkan Pengiriman:\nSubmenu Serah Terima Unit (/dashboard/sales/deliveries)"]
    C --> D{"Pilihan Pengambilan"}
    D -->|Ambil di Showroom| E1["Konsumen Datang ke Delivery Bay Showroom\nSeremoni Penyerahan Kunci & Bunga"]
    D -->|Kirim ke Rumah| E2["Mobil Diangkut Truk Towing Khusus\nDikawal Delivery Officer ke Rumah Pembeli"]
    E1 --> F["Inspeksi Fisik Bersama Konsumen\n(Cek Odometer, Bodi, STNK, Kunci Cadangan)"]
    E2 --> F
    F --> G["Tanda Tangan Digital BASTK & Foto Dokumentasi"]
    G --> H["Unit Resmi SOLD Permanen\nSistem Otomatis Mengaktifkan Polis Garansi 3 Tahun!"]
```

---

## 10. Katalog Lengkap Endpoint REST API Backend Modul Penjualan

Seluruh endpoint pada backend NestJS dikelompokkan di bawah basis path `/api/sales`:

| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/quotations` | Tim Sales, `ADMIN` | Membuat surat penawaran harga OTR & simulasi cicilan baru. |
| `POST` | `/bookings` | Tim Sales, `ADMIN` | Mendaftarkan tanda jadi booking & mengunci mobil secara atomik ke `RESERVED`. |
| `GET` | `/bookings` | Tim Sales, `FINANCE`, `ADMIN` | Memantau daftar booking aktif dan masa countdown kadaluwarsa. |
| `POST` | `/bookings/:id/cancel` | `SALES_MANAGER`, `ADMIN` | Membatalkan booking dan melepas unit mobil kembali ke `AVAILABLE`. |
| `POST` | `/orders` | Tim Sales, `ADMIN` | Menerbitkan berkas SPK resmi dari booking yang sudah terverifikasi tanda jadi. |
| `GET` | `/orders` | Tim Sales, `FINANCE`, `ADMIN` | Daftar transaksi SPK dengan filter status (`BOOKED`, `FULLY_PAID`, dll). |
| `PATCH`| `/orders/:id/discount` | `SALES_SUPERVISOR`, `SALES_MGR` | Persetujuan atau penolakan pengajuan diskon di atas batas wewenang. |
| `POST` | `/orders/:id/payments` | `FINANCE` (Kasir), `ADMIN` | Kasir mencatat bukti pembayaran transfer bank / pelunasan PO leasing. |
| `POST` | `/orders/:id/deliveries` | `DELIVERY_OFFICER`, `ADMIN` | Menjadwalkan pengiriman unit dan mencatat dokumen serah terima BASTK. |
| `PATCH`| `/orders/:id/deliveries/complete`| `DELIVERY_OFFICER`, `ADMIN` | Menyelesaikan serah terima mobil, unggah tanda tangan BASTK, & kunci `SOLD`. |

---

## 11. Hak Komisi Penjualan & Matriks Pemisahan Wewenang

### 11.1 Alokasi Komisi Penjualan (100% Hak Sales Executive)
Sesuai dengan struktur organisasi dealer yang efisien:
- **Admin Digital / CRM (`CRM_DIGITAL_ADMIN`):** Bertugas mengelola pesan masuk online di Modul 02 dengan sistem gaji bulanan tetap + KPI respon cepat. Admin CRM tidak mengambil komisi unit.
- **Sales Executive / Sales Showroom (`SALES_COUNTER` / `SALES_FIELD`):** Menjadi penanggung jawab tunggal (*assignedSalesId*) dari penyambutan tamu fisik, pemanduan uji kendara, negosiasi harga, hingga tanda tangan SPK. **Hak komisi unit 100% penuh menjadi milik Sales Executive yang berhasil closing!** Tidak ada skema *split commission* yang rumit, sehingga mencegah perselisihan atau kecemburuan antar-karyawan.

### 11.2 Matriks Pemisahan Wewenang (Segregation of Duties)

Untuk mencegah kebocoran kas dealer dan mematuhi prinsip tata kelola keuangan (*financial integrity*), sistem memberlakukan pemisahan wewenang mutlak:

| Tindakan Operasional Bisnis | Tenaga Penjual (Sales) | Supervisor Penjualan | Manajer Penjualan | Kasir / Keuangan (Finance) | Petugas Pengiriman (Delivery) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Buat Draf Penawaran (Quotation)** | **Eksekutor** | ✓ | ✓ | - | - |
| **Input Setoran Tanda Jadi Booking** | **Eksekutor** | ✓ | ✓ | - | - |
| **Verifikasi Dana Booking Masuk Kas**| Dilarang | Dilarang | Dilarang | **Otoritas Kasir** | - |
| **Ajukan Diskon Standar ($\le$ 2.5 Jt)** | **Eksekutor** | ✓ | ✓ | - | - |
| **Approve Diskon Menengah ($\le$ 5 Jt)**| Dilarang | **Otoritas Spv**| ✓ | - | - |
| **Approve Diskon Khusus (> 5 Jt)** | Dilarang | Dilarang | **Otoritas Manajer**| - | - |
| **Input & Validasi PO Leasing** | Input Berkas | - | Supervisi | **Verifikasi Sah** | - |
| **Konfirmasi Pelunasan (FULLY_PAID)**| Dilarang | Dilarang | Dilarang | **Otoritas Tunggal**| - |
| **Eksekusi Penyerahan Mobil & BASTK**| Dampingi | - | - | - | **Eksekutor BASTK** |

---

## 12. Keterhubungan Lintas Modul (Cross-Module Linkage to 01, 02, 03, & 05)

Modul Transaksi SPK ini beroperasi secara terintegrasi dengan modul-modul lainnya:

1. **Terikat ke Modul 01 (Inventaris):**  
   Ketika booking berhasil, status unit di Modul 01 berubah seketika menjadi `RESERVED` dalam `prisma.$transaction`. Setelah BASTK selesai ditandatangani, status unit mobil berubah permanen menjadi `SOLD`.
2. **Terikat ke Modul 02 (CRM & Prospek):**  
   Saat SPK diterbitkan, kartu prospek calon pembeli di Papan Kanban CRM otomatis berpindah dari kolom `NEGOTIATION` ke kolom `BOOKING`, dan akhirnya ke kolom `SOLD (Won)`.
3. **Terikat ke Modul 03 (Test Drive):**  
   Seringkali konsumen yang mengajukan SPK telah menyelesaikan sesi uji kendara di Modul 03. Rekam jejak test drive konsumen tersebut tercantum sebagai lampiran referensi pada berkas penawaran SPK.
4. **Terikat ke Modul 05 (Kasir & Rekonsiliasi Finansial):**  
   Setiap transaksi SPK yang lunas otomatis menerbitkan laporan laba kotor (*Gross Margin*) per unit mobil ke Modul Finansial.

---

## 13. Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)

1. **Selaras Penuh dengan Proposal PDF (`Kelompok 1 - AutoMobil.pdf`):**
   - Bab 2.3.4 & 3.4 proposal PDF menetapkan adanya modul *Sales Management* yang mencakup fungsi: *Quotation, sales order / SPK, booking / DP, payment status, delivery / BASTK, and commission calculation*.
   - Bab 1.5 proposal PDF menetapkan peran pengguna *Sales*, *Sales Manager*, dan *Finance*.
2. **Ekstraksi Rekayasa Sistem Nyata Kita:**
   - Proposal PDF hanya memuat daftar istilah teks umum. Dokumen rekayasa ini mewujudkannya ke dalam **Mekanisme Penguncian Atomik (*ACID Boundary*)**, **Tata Kelola 3 Tingkat Ambang Batas Diskon (Invariant `TC-FIN-01`)**, **Integrasi Multi-Leasing dengan Verifikasi PO**, serta **Alur Serah Terima BASTK Digital** yang menjamin keamanan aset showroom.

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 04 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), dan Surya (Security Architect).*

