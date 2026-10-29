# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 05: KASIR, PEMBAYARAN & REKONSILIASI FINANSIAL
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/05_FINANCE_CASHIER_AND_PAYMENTS.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Tanggal Rilis:** Oktober 2026 – Versi 1.0 (Kebijakan 1 Rekening Utama, Verifikasi Kasir Independen, Pencairan PO Leasing, & Rekonsiliasi Laba Unit)  
> **Aktor & Peran:** Staf Kasir / Keuangan (`FINANCE` / `CASHIER`), Manajer Keuangan / Finance Controller (`FINANCE_MANAGER`), Tim Sales Executive (`SALES_COUNTER` & `SALES_FIELD_EXECUTIVE`), dan Manajer Operasional / Owner (`MANAGEMENT`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Transparansi Arus Kas, Pencegahan Kebocoran & Integritas Finansial](#1-filosofi-bisnis-transparansi-arus-kas-pencegahan-kebocoran--integritas-finansial)
2. [Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)](#2-hierarki-struktur-menu-sederhana--wajar-anti-over-engineering)
3. [Alur Verifikasi Kas Masuk: 1 Rekening Giro Utama Showroom (Tanpa Payment Gateway)](#3-alur-verifikasi-kas-masuk-1-rekening-giro-utama-showroom-tanpa-payment-gateway)
4. [Tata Kelola Pencairan Kredit Leasing (PO to Cash Disbursement Pipeline)](#4-tata-kelola-pencairan-kredit-leasing-po-to-cash-disbursement-pipeline)
5. [Pengeluaran Kas Modal Pengadaan Unit & Biaya Rekondisi (Cash Outflow)](#5-pengeluaran-kas-modal-pengadaan-unit--biaya-rekondisi-cash-outflow)
6. [Mesin Perhitungan Laba Kotor Per Unit Mobil (Unit Gross Profit Breakdown)](#6-mesin-perhitungan-laba-kotor-per-unit-mobil-unit-gross-profit-breakdown)
7. [Arsitektur Basis Data Relasional Kasir & Finansial (MySQL / Prisma Schema)](#7-arsitektur-basis-data-relasional-kasir--finansial-mysql--prisma-schema)
8. [Standar Kwitansi & Bukti Kas Masuk/Keluar Sah (PDF Receipts Engine)](#8-standar-kwitansi--bukti-kas-masukkeluar-sah-pdf-receipts-engine)
9. [Katalog Lengkap Endpoint REST API Backend Modul Finansial](#9-katalog-lengkap-endpoint-rest-api-backend-modul-finansial)
10. [Matriks Pemisahan Wewenang Finansial (Financial Internal Controls)](#10-matriks-pemisahan-wewenang-finansial-financial-internal-controls)
11. [Keterhubungan Lintas Modul (Linkage to 01, 04, 07 & 10)](#11-keterhubungan-lintas-modul-linkage-to-01-04-07--10)
12. [Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)](#12-audit-keselarasan-terhadap-dokumen-acuan-proposal-pdf-vs-rekayasa-sistem)

---

## 1. Filosofi Bisnis: Transparansi Arus Kas, Pencegahan Kebocoran & Integritas Finansial

Di **Modul 01**, dealer menyimpan aset fisik mobil bernilai miliaran rupiah, dan di **Modul 04**, tim sales menerbitkan kesepakatan Surat Pesanan Kendaraan (SPK).

Namun, sebuah dealer mobil dapat mengalami kebangkrutan mendadak jika **arus kas (*cashflow*) tidak terkelola secara ketat**:
1. **Kasir adalah Benteng Pemisah (*Segregation of Cash Control*):**  
   Tenaga penjual (Sales) dilarang menyentuh atau menerima uang tunai langsung dari konsumen tanpa tanda terima resmi kasir. Seluruh dana konsumen harus masuk langsung ke rekening bank dealer untuk mencegah penggelapan dana booking (*fraud prevention*).
2. **Kepatuhan Pencairan Lembaga Leasing (*Leasing Receivables Assurance*):**  
   Pada pembelian kredit, dealer seringkali menyerahkan unit mobil sebelum dana dari leasing cair sepenuhnya. Modul Finansial melacak dokumen *Purchase Order (PO)* leasing hingga dana pokok pembiayaan benar-benar masuk dan kliring di rekening showroom.
3. **Perhitungan Laba Bersih Transparan per Unit Mobil:**  
   Keuntungan penjualan mobil bukan sekadar `Harga Jual - Harga Beli`. Sistem harus secara otomatis memperhitungkan: modal beli, biaya balik nama/pajak Samsat, biaya poles salon/bengkel rekondisi, potongan diskon OTR, dan alokasi komisi sales.

---

## 2. Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)

Navigasi menu dirancang singkat dengan nama **Kasir & Keuangan**, memuat **4 Submenu Terstruktur**:

```
[📂 KASIR & KEUANGAN] (Menu Navigasi Sidebar)
 │
 ├── 📥 1. Kas Masuk & Kwitansi       (/dashboard/finance/inflow)
 │         ↳ Verifikasi transfer dana konsumen (tanda jadi booking, DP, pelunasan tunai),
 │           pencocokan mutasi bank harian, dan penerbitan kwitansi pembayaran resmi.
 │
 ├── 🏦 2. Pencairan Leasing          (/dashboard/finance/leasing-disbursements)
 │         ↳ Pelacakan piutang pembiayaan dari rekanan leasing (BCA Finance, Mandiri Utama Finance,
 │           Adira, dll). Memantau status terbit PO hingga dana pokok cair ke rekening dealer.
 │
 ├── 📤 3. Pengeluaran Modal          (/dashboard/finance/outflow)
 │         ↳ Pencatatan kas keluar: pelunasan pengadaan unit baru ke ATPM, pembayaran beli mobil bekas
 │           ke konsumen, biaya rekondisi poles bodi bengkel, dan biaya pengurusan STNK/BPKB.
 │
 └── ⚖️ 4. Rekonsiliasi & Laba Unit   (/dashboard/finance/reconciliation)
           ↳ Rekonsiliasi mutasi bank harian dan laporan otomatis laba kotor (*Gross Margin*)
           per unit mobil yang terjual secara terperinci.
```

---

## 3. Alur Verifikasi Kas Masuk: 1 Rekening Giro Utama Showroom (Tanpa Payment Gateway)

Sesuai kebijakan efisiensi dan keamanan modal dealer, transaksi mobil **TIDAK MENGGUNAKAN PAYMENT GATEWAY PIHAK KETIGA**:

```mermaid
flowchart TD
    A["Konsumen Transfer via m-Banking / ATM / Kliring RTGS"] --> B["Rekening Tujuan Tunggal:\nBANK BCA GIRO RESMI SHOWROOM\nNo. Rek: 888-091-2345 a/n PT AutoMobil Jaya Makmur"]
    B --> C["Sales Unggah Bukti Transfer di Modul 04 SPK"]
    C --> D["Muncul di Antrean Kasir:\nSubmenu Kas Masuk & Kwitansi (/dashboard/finance/inflow)"]
    D --> E["Kasir Buka Internet Banking BCA Dealer & Cek Mutasi"]
    E --> F{"Apakah Dana Sudah Masuk & Cocok?"}
    F -->|Cocok| G["Kasir Klik [ VERIFIKASI PEMBAYARAN ]\nSistem Terbitkan Kwitansi PDF Sah Bermaterai"]
    F -->|Tidak Cocok / Belum Masuk| H["Kasir Klik [ TOLAK / TAHAN ]\nNotifikasi Alert ke Sales Penanggung Jawab"]
    G --> I["Update Status Transaksi di Modul 04 SPK:\n• Booking Fee Terverifikasi ➔ Mobil Aman RESERVED\n• Pelunasan Terverifikasi ➔ Siap Kirim BASTK"]
```

---

## 4. Tata Kelola Pencairan Kredit Leasing (PO to Cash Disbursement Pipeline)

Pada transaksi kredit, dealer bermitra dengan lembaga pembiayaan terkemuka (*BCA Finance, Mandiri Utama Finance, Adira Finance, Maybank Finance, OTO Multi*). Modul Finansial memantau siklus pencairan dana pokok pembiayaan:

```mermaid
stateDiagram-v2
    [*] --> PO_RECEIVED : Sales Input Surat PO / SPK Disetujui dari Leasing
    
    PO_RECEIVED --> UNIT_DELIVERED : Konsumen Bayar Total DP & Mobil Diserahkan (BASTK Terbit)
    
    UNIT_DELIVERED --> INVOICED_TO_LEASING : Kasir Kirim Dokumen Penagihan ke Leasing (Faktur + BASTK + Kuitansi DP)
    
    INVOICED_TO_LEASING --> DISBURSED_TO_BANK : Leasing Transfer Dana Pokok Pembiayaan ke Rekening Showroom
    
    DISBURSED_TO_BANK --> SETTLED : Kasir Verifikasi Mutasi Bank ➔ Transaksi Finansial LUNAS 100%
    
    PO_RECEIVED --> CANCELLED : PO Dibatalkan Pihak Leasing
    CANCELLED --> [*]
    SETTLED --> [*]
```

### Keunggulan Sistem Kasir:
- Sistem mengelompokkan piutang leasing yang sudah jatuh tempo (*Aging Receivables*) agar bagian keuangan dapat proaktif menagih ke *Account Officer (AO)* leasing terkait.
- Begitu dana leasing masuk, kasir mencatat nomor referensi kliring bank, dan sistem seketika menandai transaksi SPK tersebut **`LUNAS PENUH (SETTLED)`**.

---

## 5. Pengeluaran Kas Modal Pengadaan Unit & Biaya Rekondisi (Cash Outflow)

Modul Kasir tidak hanya mencatat uang masuk, tetapi juga mengontrol seluruh arus kas keluar:
1. **Pembayaran Modal Pengadaan Unit Mobil (Modul 01):**
   - *Unit Baru:* Pelunasan *Purchase Order (PO)* pengadaan ke pabrikan / dealer rekanan.
   - *Unit Bekas:* Transfer dana pembelian mobil bekas ke rekening pribadi pemilik lama (setelah lolos verifikasi administrasi dan inspeksi fisik 150 titik).
2. **Biaya Rekondisi & Perbaikan Bengkel (Modul 07):**
   - Biaya salon poles bodi, ganti oli mesin, penggantian ban aus, atau perbaikan baret minor sebelum mobil dipajang di showroom lantai utama.
3. **Biaya Legalitas & Biro Jasa Samsat:**
   - Pembayaran perpanjangan pajak PKB tahunan yang mati atau pengurusan mutasi / balik nama STNK dan BPKB.

---

## 6. Mesin Perhitungan Laba Kotor Per Unit Mobil (Unit Gross Profit Breakdown)

Begitu sebuah unit mobil berstatus serah terima (`COMPLETED` / `SOLD`), sistem kasir secara otomatis mengagregasikan seluruh komponen biaya dan menghitung **Laba Kotor Nyata (*True Gross Profit*)**:

$$\text{Gross Profit} = \text{Harga Jual OTR} - \left( \text{Modal Beli} + \text{Biaya Rekondisi} + \text{Biaya Pajak/Samsat} + \text{Diskon OTR} + \text{Komisi Sales} \right)$$

### Contoh Lembar Kalkulasi Nyata di Sistem:
```text
================================================================================
KARTU REKONSILIASI LABA UNIT: TOYOTA INNOVA ZENIX 2.0 V HYBRID (VIN: ...1892)
================================================================================
A. PENDAPATAN PENJUALAN (REVENUE)
   • Harga Jual OTR Resmi             : Rp 535.000.000
   • Potongan Diskon SPK (Tier 1)     : -Rp   2.500.000
   -----------------------------------------------------
   TOTAL PENERIMAAN BERSIH            : Rp 532.500.000

B. BEBAN MODAL & PENGELUARAN (COST OF GOODS SOLD)
   • Harga Modal Beli Unit (Buy-in)   : Rp 480.000.000
   • Biaya Rekondisi & Poles Detailing: Rp   3.500.000
   • Biaya Perpanjangan Pajak PKB     : Rp   4.200.000
   • Alokasi Komisi Sales Executive   : Rp   3.000.000
   -----------------------------------------------------
   TOTAL HARGA POKOK PENJUALAN (HPP)  : Rp 490.700.000

C. LABA KOTOR DEALER (TRUE GROSS PROFIT):
   Rp 532.500.000 - Rp 490.700.000    : + Rp 41.800.000 (Margin: 7.85%)
================================================================================
```

---

## 7. Arsitektur Basis Data Relasional Kasir & Finansial (MySQL / Prisma Schema)

Berikut adalah skema tabel modul kasir dan rekonsiliasi finansial dalam Prisma ORM:

```prisma
// ==========================================
// MODUL 05: KASIR, PEMBAYARAN & REKONSILIASI FINANSIAL
// ==========================================

enum InflowCategory {
  BOOKING_FEE           // Tanda jadi penguncian unit
  DOWN_PAYMENT          // Uang muka SPK
  CASH_SETTLEMENT       // Pelunasan tunai konsumen
  LEASING_DISBURSEMENT  // Pencairan pokok pembiayaan dari leasing
}

enum OutflowCategory {
  VEHICLE_PURCHASE      // Modal beli mobil (ke pabrik / konsumen bekas)
  WORKSHOP_REPAIR       // Biaya perbaikan & rekondisi poles bodi
  TAX_SAMSAT_PAYMENT    // Biaya perpanjangan pajak PKB / balik nama
  SALES_COMMISSION      // Pencairan komisi sales executive
  SHOWROOM_OPERATIONAL  // Biaya operasional rutin dealer
}

enum PaymentProofStatus {
  SUBMITTED             // Diunggah sales, menunggu kasir
  VERIFIED_CLEARED      // Terverifikasi masuk di mutasi bank kasir
  REJECTED              // Ditolak kasir (bukti palsu / dana belum masuk)
}

enum LeasingClaimStatus {
  PO_SUBMITTED          // Surat PO leasing diinput ke sistem
  BILLING_SENT          // Berkas tagihan (BASTK + Faktur) dikirim ke leasing
  FUNDS_DISBURSED       // Dana telah ditransfer oleh leasing ke rekening showroom
  SETTLED_COMPLETE      // Kliring tuntas diverifikasi kasir
}

// 1. Transaksi Kas Masuk (Customer & Leasing Inflow)
model CashInflow {
  id                    Int                 @id @default(autoincrement())
  receiptNumber         String              @unique @db.VarChar(50) // e.g. "KW-202610-0089"
  salesOrderId          Int
  salesOrder            SalesOrder          @relation(fields: [salesOrderId], references: [id])
  cashierId             Int
  cashier               User                @relation(fields: [cashierId], references: [id])
  
  category              InflowCategory      @default(BOOKING_FEE)
  amount                Decimal             @db.Decimal(15, 2)
  bankName              String              @default("BANK_BCA") @db.VarChar(50)
  showroomAccountNumber String              @default("888-091-2345") @db.VarChar(50) // Rekening Giro Dealer
  senderAccountName     String              @db.VarChar(150) // Nama pemilik rekening pengirim
  bankReferenceNumber   String?             @db.VarChar(100) // Nomor referensi transfer bank
  transferProofUrl      String              @db.VarChar(255) // Foto bukti transfer
  
  status                PaymentProofStatus  @default(VERIFIED_CLEARED)
  verifiedAt            DateTime            @default(now())
  notes                 String?             @db.Text
  
  createdAt             DateTime            @default(now())

  @@index([salesOrderId])
  @@index([cashierId])
  @@index([status])
}

// 2. Piutang & Pencairan Pembiayaan Leasing
model LeasingDisbursement {
  id                    Int                 @id @default(autoincrement())
  salesOrderId          Int                 @unique
  salesOrder            SalesOrder          @relation(fields: [salesOrderId], references: [id])
  leasingProvider       LeasingProvider
  poNumber              String              @db.VarChar(100) // Nomor PO sah dari leasing
  approvedAmount        Decimal             @db.Decimal(15, 2) // Nilai pembiayaan disetujui
  
  status                LeasingClaimStatus  @default(PO_SUBMITTED)
  poDocumentUrl         String              @db.VarChar(255) // Scan PDF surat PO
  billingSentDate       DateTime?
  disbursedDate         DateTime?
  disbursedAmount       Decimal?            @db.Decimal(15, 2)
  bankReferenceNumber   String?             @db.VarChar(100) // Ref kliring transfer bank leasing
  
  verifiedByCashierId   Int?
  verifiedByCashier     User?               @relation("LeasingCashierVerification", fields: [verifiedByCashierId], references: [id])
  
  createdAt             DateTime            @default(now())
  updatedAt             DateTime            @updatedAt

  @@index([salesOrderId])
  @@index([status])
}

// 3. Transaksi Kas Keluar Modal & Operasional (Cash Outflow)
model CashOutflow {
  id                    Int                 @id @default(autoincrement())
  voucherNumber         String              @unique @db.VarChar(50) // e.g. "BKK-202610-0034"
  vehicleId             Int?                // Ditautkan jika pengeluaran spesifik untuk satu unit mobil
  vehicle               Vehicle?            @relation(fields: [vehicleId], references: [id])
  category              OutflowCategory
  amount                Decimal             @db.Decimal(15, 2)
  recipientName         String              @db.VarChar(150) // Pihak penerima dana
  sourceAccountNumber   String              @default("888-091-2345") @db.VarChar(50)
  
  description           String              @db.Text
  approvedByManagerId   Int
  approvedByManager     User                @relation(fields: [approvedByManagerId], references: [id])
  proofDocumentUrl      String?             @db.VarChar(255) // Bukti kwitansi eksternal / struk
  disbursedAt           DateTime            @default(now())

  @@index([vehicleId])
  @@index([category])
}

// 4. Analisis Rekonsiliasi Laba Kotor Per Unit (Unit Profit Margin)
model VehicleProfitSummary {
  id                    Int                 @id @default(autoincrement())
  vehicleId             Int                 @unique
  vehicle               Vehicle             @relation(fields: [vehicleId], references: [id])
  salesOrderId          Int                 @unique
  salesOrder            SalesOrder          @relation(fields: [salesOrderId], references: [id])
  
  finalSellingPriceOTR  Decimal             @db.Decimal(15, 2) // Harga OTR deal setelah diskon
  purchaseCost          Decimal             @db.Decimal(15, 2) // Modal beli unit fisik (Modul 01)
  reconditioningCost    Decimal             @default(0) @db.Decimal(15, 2) // Biaya bengkel/poles (Modul 07)
  taxSamsatCost         Decimal             @default(0) @db.Decimal(15, 2) // Biaya pajak/balik nama
  salesCommissionCost   Decimal             @default(0) @db.Decimal(15, 2) // Komisi sales closing
  
  grossProfitNominal    Decimal             @db.Decimal(15, 2) // Laba kotor bersih
  grossProfitPercentage Decimal             @db.Decimal(5, 2)  // Persentase margin keuntungan
  
  reconciledAt          DateTime            @default(now())
}
```

---

## 8. Standar Kwitansi & Bukti Kas Masuk/Keluar Sah (PDF Receipts Engine)

Setiap aksi persetujuan kasir di sistem secara otomatis mencetak dokumen hukum resmi:

```
┌────────────────────────────────────────────────────────────────────────┐
│                   DOKUMEN FINANSIAL RESMI DEALER                       │
├────┬─────────────────────────────┬────────────────────────────────────┤
│ NO │ NAMA DOKUMEN CETAK          │ FUNGSI & KEABSAHAN HUKUM           │
├────┼─────────────────────────────┼────────────────────────────────────┤
│ 1  │ Kwitansi Pembayaran Sah     │ Tanda terima resmi dengan nomor    │
│    │ (*Official Cash Receipt*)   │ seri unik, kop PT, barcode, dan    │
│    │                             │ tanda tangan kasir yang bertugas   │
├────┼─────────────────────────────┼────────────────────────────────────┤
│ 2  │ Bukti Kas Keluar (*BKK*)    │ Dokumen otorisasi pengeluaran dana │
│    │ (*Disbursement Voucher*)    │ kas untuk modal beli mobil / salon │
├────┼─────────────────────────────┼────────────────────────────────────┤
│ 3  │ Tanda Terima PO Leasing     │ Berkas verifikasi sah bahwa surat  │
│    │ (*Leasing Acknowledgment*)  │ persetujuan pembiayaan telah valid │
├────┼─────────────────────────────┼────────────────────────────────────┤
│ 4  │ Lembar Rekonsiliasi Laba    │ Rincian laba bersih per unit untuk │
│    │ (*Unit Gross Margin Sheet*) │ laporan internal Direksi / Owner   │
└────┴─────────────────────────────┴────────────────────────────────────┘
```

---

## 9. Katalog Lengkap Endpoint REST API Backend Modul Finansial

Seluruh endpoint pada backend NestJS dikelompokkan di bawah basis path `/api/finance`:

| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/inflow` | `FINANCE`, `MANAGEMENT` | Menampilkan antrean setoran transfer masuk konsumen yang butuh verifikasi. |
| `POST` | `/inflow/:orderId/verify`| `FINANCE` (Kasir) | Memverifikasi dana masuk dari mutasi bank & menerbitkan kwitansi sah bernomor. |
| `POST` | `/inflow/:orderId/reject`| `FINANCE` (Kasir) | Menolak bukti transfer yang tidak valid/belum masuk mutasi rekening. |
| `GET` | `/leasing-receivables` | `FINANCE`, `MANAGEMENT` | Daftar piutang leasing berdasarkan umur tagihan (*Aging Receivables*). |
| `POST` | `/leasing/:orderId/bill` | `FINANCE` (Kasir) | Mengunggah dokumen penagihan lengkap (Faktur + BASTK) ke pihak leasing. |
| `PATCH`| `/leasing/:orderId/settle`| `FINANCE` (Kasir) | Mengonfirmasi pencairan dana pokok pembiayaan dari pihak leasing ke rekening. |
| `POST` | `/outflow` | `FINANCE_MGR`, `MANAGEMENT` | Menerbitkan voucher kas keluar untuk pembelian unit mobil baru/bekas. |
| `GET` | `/unit-margins` | `FINANCE_MGR`, `MANAGEMENT` | Menampilkan laporan rincian laba kotor per unit mobil yang telah lunas. |
| `GET` | `/daily-reconciliation` | `FINANCE`, `MANAGEMENT` | Ringkasan rekonsiliasi kas harian (Total Masuk vs Total Keluar vs Saldo Giro). |

---

## 10. Matriks Pemisahan Wewenang Finansial (Financial Internal Controls)

| Tindakan Operasional Finansial | Tenaga Penjual (Sales) | Kasir Showroom (`FINANCE`) | Manajer Keuangan (`FINANCE_MGR`) | Manajer Operasional / Owner |
| :--- | :---: | :---: | :---: | :---: |
| **Unggah Bukti Transfer Konsumen** | **Eksekutor** | - | - | - |
| **Verifikasi Kas Masuk di Rekening Bank** | Dilarang | **Otoritas Tunggal** | Supervisi | Supervisi |
| **Penerbitan Kwitansi Sah Bermaterai** | Dilarang | **Otoritas Tunggal** | - | - |
| **Validasi & Penagihan PO Leasing** | Input Berkas | **Eksekutor Tagih** | Supervisi | - |
| **Approval Pengeluaran Kas Modal Beli Mobil**| Dilarang | Dilarang | **Otoritas Finansial**| **Otoritas Tertinggi** |
| **Pencairan Komisi Sales Executive** | Dilarang | Eksekusi Bayar | **Verifikasi Sah** | Approval Akhir |
| **Lihat Laba Kotor Per Unit Mobil** | **Rahasia** | Lihat Terbatas | **Lihat Penuh** | **Lihat Penuh** |

---

## 11. Keterhubungan Lintas Modul (Linkage to 01, 04, 07 & 10)

```mermaid
flowchart LR
    M1["MODUL 01: INVENTARIS\n(Modal Beli Unit Mobil)"] --> M5["MODUL 05: KASIR & FINANSIAL\n• Verifikasi Kas Masuk BCA Giro\n• Pencairan Piutang PO Leasing\n• Hitung True Gross Profit"]
    
    M4["MODUL 04: PENJUALAN SPK\n(Tagihan DP & Pelunasan)"] --> M5
    
    M7["MODUL 07: BENGKEL & DETAILING\n(Biaya Rekondisi / Poles Bodi)"] --> M5
    
    M5 -->|Menyuplai Data Laporan Keuangan| M10["MODUL 10: TELEMETRI & LAPORAN\n(Laporan Arus Kas, Neraca, & Omzet)"]
```

---

## 12. Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)

1. **Selaras Penuh dengan Proposal PDF (`Kelompok 1 - AutoMobil.pdf`):**
   - Bab 2.3.4 & 3.4 proposal PDF menetapkan adanya fungsi *Payment tracking, payment verification, invoicing, and commission calculation*.
   - Bab 1.5 proposal PDF menetapkan keberadaan peran *Finance*.
2. **Ekstraksi Rekayasa Sistem Nyata Kita:**
   - Proposal PDF hanya mencantumkan istilah "Payment". Dokumen rekayasa sistem kita menjabarkannya menjadi **Arsitektur Finansial Showroom Nyata**: **1 Rekening Giro Bank BCA Utama (Tanpa beban MDR payment gateway)**, **Alur Pencairan PO Leasing Multi-Finance**, **Sistem Kwitansi Sah Anti-Fraud**, dan **Perhitungan Otomatis Laba Kotor Bersih (*True Gross Profit*) per Unit Mobil**.

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 05 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), dan Deden (Database Architect).*

