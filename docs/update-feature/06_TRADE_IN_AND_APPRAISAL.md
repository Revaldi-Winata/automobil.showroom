# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 06: TUKAR TAMBAH & PENILAIAN MOBIL BEKAS (TRADE-IN & APPRAISAL)
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/06_TRADE_IN_AND_APPRAISAL.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Tanggal Rilis:** Oktober 2026 – Versi 1.0 (Penilaian Lapangan, Penebusan Leasing Lama, Potong DP SPK, & Intake ke Stok Modul 01)  
> **Aktor & Peran:** Sales Executive (`SALES_COUNTER`), Tim Inspektor / Appraiser Lapangan (`INVENTORY_STAFF - Inspector`), Manajer Penjualan (`SALES_MANAGER`), Kasir (`FINANCE`), dan Konsumen (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Tukar Tambah Sebagai Akselerator Penjualan Mobil Showroom](#1-filosofi-bisnis-tukar-tambah-sebagai-akselerator-penjualan-mobil-showroom)
2. [Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)](#2-hierarki-struktur-menu-sederhana--wajar-anti-over-engineering)
3. [Alur Kerja Lengkap Tukar Tambah (Trade-In Lifecycle Sequence)](#3-alur-kerja-lengkap-tukar-tambah-trade-in-lifecycle-sequence)
4. [Lembar Penilaian Fisik & Mesin Taksiran Harga (Appraisal Valuation Sheet)](#4-lembar-penilaian-fisik--mesin-taksiran-harga-appraisal-valuation-sheet)
5. [Penanganan Mobil Eks-Leasing: Penebusan Sisa Hutang BPKB (Leasing Payoff)](#5-penanganan-mobil-eks-leasing-penebusan-sisa-hutang-bpkb-leasing-payoff)
6. [Mekanisme Pemotongan Nilai DP SPK Mobil Baru (Integration to Module 04)](#6-mekanisme-pemotongan-nilai-dp-spk-mobil-baru-integration-to-module-04)
7. [Transisi Unit Lama Menjadi Stok Inventaris Showroom (Handoff to Module 01)](#7-transisi-unit-lama-menjadi-stok-inventaris-showroom-handoff-to-module-01)
8. [Arsitektur Basis Data Relasional Tukar Tambah (MySQL / Prisma Schema)](#8-arsitektur-basis-data-relasional-tukar-tambah-mysql--prisma-schema)
9. [Katalog Dokumen Cetak Resmi Tukar Tambah](#9-katalog-dokumen-cetak-resmi-tukar-tambah)
10. [Katalog Lengkap Endpoint REST API Backend Modul Tukar Tambah](#10-katalog-lengkap-endpoint-rest-api-backend-modul-tukar-tambah)
11. [Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran)](#11-matriks-pemisahan-wewenang-segregation-of-duties-lintas-peran)
12. [Keterhubungan Lintas Modul (Jembatan dari Modul 02, 04 ke Modul 01 & 05)](#12-keterhubungan-lintas-modul-jembatan-dari-modul-02-04-ke-modul-01--05)
13. [Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)](#13-audit-keselarasan-terhadap-dokumen-acuan-proposal-pdf-vs-rekayasa-sistem)

---

## 1. Filosofi Bisnis: Tukar Tambah Sebagai Akselerator Penjualan Mobil Showroom

Di pasar otomotif Indonesia, **lebih dari 35% – 40% pembelian mobil di showroom melibatkan transaksi Tukar Tambah (*Trade-In*)**.

Konsumen seringkali menghadapi kendala klasik: *"Saya ingin beli mobil baru di showroom ini, tetapi mobil lama saya belum laku terjual dan saya tidak punya cukup uang tunai untuk membayar DP jika mobil lama belum menjadi uang."*

Layanan **Tukar Tambah (*Trade-In*)** bertindak sebagai solusi instan bagi konsumen sekaligus **jalur pasokan stok mobil bekas berkualitas (*sourcing pipeline*) bagi showroom**:
1. **Solusi Satu Pintu (*One-Stop Hassle-Free*):** Konsumen datang membawa mobil lama, mobil langsung diinspeksi dan dihargai saat itu juga, lalu pulang membawa mobil impian yang baru dibeli.
2. **Penciptaan Laba Ganda bagi Showroom (*Dual-Profit Opportunity*):**  
   - Dealer mendapatkan laba kotor dari penjualan unit mobil baru (Modul 04).
   - Dealer mendapatkan unit mobil bekas titipan konsumen dengan harga modal beli yang kompetitif untuk kemudian direkondisi dan dijual kembali dengan margin keuntungan baru (Modul 01).
3. **Standarisasi Penilaian Obyektif (*Transparent Appraisal*):**  
   Menghilangkan praktik taksiran asal-asalan (*tebak harga*). Sistem menyediakan lembar appraisal digital 150 titik yang menghitung harga pasar riil dikurangi estimasi biaya perbaikan secara terbuka di hadapan konsumen.

---

## 2. Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)

Navigasi menu utama dirancang ringkas dengan nama **Tukar Tambah** dan memuat **4 Submenu Terstruktur**:

```
[📂 TUKAR TAMBAH] (Menu Navigasi Sidebar)
 │
 ├── 🔄 1. Daftar Tukar Tambah   (/dashboard/trade-in/list)
 │         ↳ Monitoring seluruh berkas pengajuan trade-in aktif, pencocokan dengan SPK mobil baru,
 │           dan pelacakan status penawaran harga taksiran.
 │
 ├── 📋 2. Penilaian Unit       (/dashboard/trade-in/appraisals)
 │         ↳ Meja kerja Inspektor / Appraiser: Formulir taksiran kondisi fisik mobil lama konsumen,
 │           riwayat ketokan nomor rangka/mesin, dan kalkulasi nilai penawaran dealer.
 │
 ├── 🏦 3. Penebusan Leasing     (/dashboard/trade-in/leasing-payoff)
 │         ↳ Penanganan khusus mobil konsumen yang BPKB-nya masih tersandera di leasing lama:
 │           perhitungan sisa pokok hutang, denda penalti pelunasan dipercepat, & surat kuasa tarik BPKB.
 │
 └── ⚖️ 4. Persetujuan Taksiran  (/dashboard/trade-in/approvals)
           ↳ Meja kerja Manajer Penjualan: Menyetujui atau merevisi harga beli final unit mobil lama
           sebelum ditawarkan secara resmi kepada konsumen.
```

---

## 3. Alur Kerja Lengkap Tukar Tambah (Trade-In Lifecycle Sequence)

```mermaid
flowchart TD
    A["Konsumen Deal Minat Beli Mobil Showroom (Modul 04)\n& Mengajukan Tukar Tambah Mobil Lamanya"] --> B["Sales Daftarkan Tiket Trade-In di Sistem\n(Lampirkan Foto STNK Mobil Lama)"]
    
    B --> C["Inspektor Lapangan Eksekusi Cek Fisik 150 Titik\n(Uji Mesin, Cek Bodi Bebas Tabrak/Banjir, & Odometer)"]
    
    C --> D["Sistem Hitung Estimasi Nilai Taksiran:\nHarga Pasaran OTR - Biaya Perbaikan - Margin Dealer"]
    
    D --> E["Manajer Penjualan Setujui Nilai Taksiran Final\n(Submenu Persetujuan Taksiran)"]
    
    E --> F{"Kondisi Kepemilikan BPKB Mobil Lama?"}
    
    F -->|BPKB di Tangan Konsumen (Lunas)| G["Nilai Taksiran Bersih Langsung\nMEMOTONG TOTAL DP SPK MOBIL BARU!"]
    
    F -->|BPKB Tersandera di Leasing Lama| H["Dealer Lunasi Sisa Pokok Hutang ke Leasing Lama\nSisa Kelebihan Nilai Taksiran Memotong DP SPK Mobil Baru"]
    
    G --> I["Konsumen Tanda Tangan SPK & Serah Terima Kunci Mobil Lama"]
    H --> I
    
    I --> J["Unit Mobil Lama Otomatis Terbit Tiket Staging di Modul 01:\nMasuk Antrean Pengadaan Unit Bekas Showroom!"]
```

---

## 4. Lembar Penilaian Fisik & Mesin Taksiran Harga (Appraisal Valuation Sheet)

Sistem menggunakan formula kalkulasi harga beli transparan:

$$\text{Nilai Penawaran Dealer (Trade-in Offer)} = \text{Harga Pasaran Normal} - \left( \text{Biaya Rekondisi Fisik} + \text{Tunggakan Pajak PKB} + \text{Target Margin Dealer} \right)$$

### Format Lembar Taksiran Digital di Tablet Appraiser:
1. **Identitas Kendaraan:** Merek, Model, Tahun Perakitan, Transmisi, dan Odometer riil.
2. **Kondisi Legalitas Dokumen:**
   - Masa berlaku Pajak PKB tahunan & kaleng 5 tahunan (Denda dihitung otomatis).
   - Status BPKB: `ON_HAND (Lunas)` vs `LEASING_COLLATERAL (Masih Kredit)`.
   - Faktur asli dan kelengkapan kunci serep.
3. **Pengurangan Nilai Cacat Fisik (*Deduction Items*):**
   - Baret bodi / cat ulang per panel (contoh: -Rp 400.000 / panel).
   - Ketebalan ban di bawah 40% (contoh: -Rp 1.000.000 / ban).
   - Bekas tabrakan apron sasis depan atau karat bekas banjir: **STATUS REJECT (Ditolak Showroom)**.

---

## 5. Penanganan Mobil Eks-Leasing: Penebusan Sisa Hutang BPKB (Leasing Payoff)

Seringkali konsumen menukarkan mobil yang **angsuran kreditnya masih berjalan di leasing lama** (*Over Kredit Resmi / Pelunasan Dipercepat*).

Sistem menangani skenario ini secara aman:
1. **Pengecekan Sisa Pokok Hutang (*Outstanding Principal*):**  
   Sales meminta surat keterangan pelunasan dipercepat (*Payoff Quote*) dari leasing lama konsumen.
2. **Kalkulasi Nilai Bersih Trade-In (*Net Trade-in Equity*):**
   $$\text{Ekuitas Bersih Konsumen} = \text{Nilai Taksiran Mobil Lama} - \text{Sisa Hutang ke Leasing Lama}$$
3. **Pelunasan oleh Kasir Dealer (Modul 05):**  
   Kasir showroom mentransfer dana penebusan langsung ke rekening leasing lama untuk mengambil BPKB asli. Sisa ekuitas bersih konsumen dialihkan menjadi pengurang DP mobil baru di Modul 04.

---

## 6. Mekanisme Pemotongan Nilai DP SPK Mobil Baru (Integration to Module 04)

Begitu konsumen menyetujui harga taksiran:
- Sistem Modul 06 secara otomatis mengirimkan sinyal pemotongan ke berkas **SPK Mobil Baru di Modul 04**.
- Rincian pada SPK konsumen otomatis terbarui:
  ```text
  Total Uang Muka (DP) Mobil Baru   : Rp 120.000.000
  Potongan Nilai Tukar Tambah (Net) : -Rp  85.000.000 (Mobil Lama: Avanza Veloz 2020)
  ---------------------------------------------------
  SISA DP YANG HARUS DIBAYAR KONSUMEN: Rp  35.000.000 (Konsumen Cukup Bayar Sisanya Saja!)
  ```

---

## 7. Transisi Unit Lama Menjadi Stok Inventaris Showroom (Handoff to Module 01)

Mobil lama yang diserahkan konsumen tidak hilang di catatan internal, melainkan **langsung menjadi stok dagangan baru showroom**:
- Sistem menerbitkan tiket antrean pengadaan unit bekas di **Modul 01 Submenu Pengadaan Unit** (`/dashboard/inventory/procurement`) dengan kode: `PROC-TRADEIN-202610-0012`.
- Seluruh riwayat checklist inspeksi yang dibuat oleh tim appraiser di Modul 06 langsung ditransfer menjadi data awal inspeksi Modul 01.
- Unit mobil masuk salon rekondisi (Modul 07) dan setelah selesai siap dipajang di lantai pameran dengan status `AVAILABLE`.

---

## 8. Arsitektur Basis Data Relasional Tukar Tambah (MySQL / Prisma Schema)

Berikut adalah skema tabel modul tukar tambah dalam Prisma ORM:

```prisma
// ==========================================
// MODUL 06: TUKAR TAMBAH & APPRAISAL MOBIL BEKAS
// ==========================================

enum TradeInStatus {
  SUBMITTED               // Pengajuan masuk dari sales/konsumen
  INSPECTING              // Sedang dicek fisik oleh appraiser
  VALUATION_PROPOSED      // Nilai taksiran diajukan appraiser
  MANAGER_APPROVED        // Disetujui manajer penjualan
  OFFER_ACCEPTED          // Konsumen sepakat dengan harga penawaran
  PAYOFF_IN_PROGRESS      // Proses pelunasan sisa leasing lama
  COMPLETED_INVENTORY     // Unit lama resmi masuk stok Modul 01
  REJECTED                // Konsumen menolak harga / mobil bekas tabrak
}

enum BpkbLocationStatus {
  ON_HAND_CLEAR           // BPKB ada di tangan konsumen (Lunas)
  LEASING_COLLATERAL      // BPKB dijaminkan di leasing lama (Masih Kredit)
}

// 1. Berkas Pengajuan Tukar Tambah
model TradeInTransaction {
  id                      Int                 @id @default(autoincrement())
  tradeInCode             String              @unique @db.VarChar(50) // e.g. "TRD-202610-0031"
  
  // Tautan ke SPK Mobil Baru yang Dibeli Konsumen (Modul 04)
  salesOrderId            Int                 @unique
  salesOrder              SalesOrder          @relation(fields: [salesOrderId], references: [id])
  customerId              Int
  customer                Customer            @relation(fields: [customerId], references: [id])
  salesStaffId            Int
  salesStaff              User                @relation("SalesTradeInHandler", fields: [salesStaffId], references: [id])
  
  // Data Mobil Lama yang Ditukarkan Konsumen
  vehicleBrandName        String              @db.VarChar(100) // e.g. "Toyota"
  vehicleModelName        String              @db.VarChar(100) // e.g. "Avanza Veloz 1.5 AT"
  manufacturingYear       Int                 // e.g. 2020
  color                   String              @db.VarChar(50)
  licensePlate            String              @db.VarChar(20)  // e.g. "B 1234 ABC"
  odometerReading         Int                 // KM saat ini
  
  // Penilaian & Finansial
  marketPriceEstimate     Decimal             @db.Decimal(15, 2) // Harga pasaran OTR
  repairCostDeduction     Decimal             @default(0) @db.Decimal(15, 2) // Potongan cacat fisik
  taxArrearsDeduction     Decimal             @default(0) @db.Decimal(15, 2) // Potongan denda pajak mati
  finalAgreedAppraisal    Decimal             @db.Decimal(15, 2) // Nilai taksiran deal akhir
  
  // Penanganan BPKB & Leasing Lama
  bpkbStatus              BpkbLocationStatus  @default(ON_HAND_CLEAR)
  oldLeasingName          String?             @db.VarChar(100) // Nama leasing lama konsumen
  outstandingLoanBalance  Decimal             @default(0) @db.Decimal(15, 2) // Sisa hutang ke leasing lama
  netDownPaymentCredit    Decimal             @db.Decimal(15, 2) // Nilai bersih pemotong DP SPK baru
  
  status                  TradeInStatus       @default(SUBMITTED)
  
  // Hubungan ke Stok Masuk Modul 01
  procurementBatchId      Int?                // ID tiket pengadaan staging saat unit diterima
  
  appraisalDetails        TradeInAppraisal?
  
  createdAt               DateTime            @default(now())
  updatedAt               DateTime            @updatedAt

  @@index([salesOrderId])
  @@index([customerId])
  @@index([status])
}

// 2. Lembar Rincian Penilaian Fisik 150 Titik Appraiser
model TradeInAppraisal {
  id                      Int                 @id @default(autoincrement())
  tradeInTransactionId    Int                 @unique
  tradeInTransaction      TradeInTransaction  @relation(fields: [tradeInTransactionId], references: [id], onDelete: Cascade)
  appraiserStaffId        Int
  appraiserStaff          User                @relation(fields: [appraiserStaffId], references: [id])
  
  // Hasil Cek Kritis Integritas Struktur Mobil
  isFreeOfFloodDamage     Boolean             @default(true)  // Bebas banjir
  isFreeOfMajorAccident   Boolean             @default(true)  // Bebas tabrakan sasis
  engineConditionScore    Int                 @default(5)     // 1 - 5 Bintang
  transmissionScore       Int                 @default(5)
  suspensionScore         Int                 @default(5)
  tireThicknessPercentage Int                 @default(80)    // % sisa ketebalan ban
  
  damagePhotosUrl         String?             @db.Text        // JSON Array foto cacat bodi
  stnkPhotoUrl            String              @db.VarChar(255)
  appraisalNotes          String?             @db.Text
  
  approvedByManagerId     Int?
  approvedByManager       User?               @relation("ManagerTradeInApproval", fields: [approvedByManagerId], references: [id])
  
  createdAt               DateTime            @default(now())
}
```

---

## 9. Katalog Dokumen Cetak Resmi Tukar Tambah

```
┌────────────────────────────────────────────────────────────────────────┐
│                   DOKUMEN RESMI TUKAR TAMBAH DEALER                    │
├────┬─────────────────────────────┬────────────────────────────────────┤
│ NO │ NAMA DOKUMEN CETAK          │ FUNGSI & KEABSAHAN HUKUM           │
├────┼─────────────────────────────┼────────────────────────────────────┤
│ 1  │ Lembar Hasil Penilaian      │ Transparansi rincian harga pasar,  │
│    │ (*Official Appraisal Sheet*)│ potongan rekondisi, & nilai deal   │
├────┼─────────────────────────────┼────────────────────────────────────┤
│ 2  │ Perjanjian Tukar Tambah     │ Perikatan hukum serah terima mobil │
│    │ (*Trade-In Agreement*)      │ lama sebagai pemotong DP SPK baru  │
├────┼─────────────────────────────┼────────────────────────────────────┤
│ 3  │ Surat Kuasa Penebusan BPKB  │ Surat kuasa resmi dari konsumen ke │
│    │ (*Leasing Payoff Power*)    │ dealer untuk melunasi sisa leasing │
└────┴─────────────────────────────┴────────────────────────────────────┘
```

---

## 10. Katalog Lengkap Endpoint REST API Backend Modul Tukar Tambah

Seluruh endpoint pada backend NestJS dikelompokkan di bawah basis path `/api/trade-in`:

| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/submissions` | Tim Sales, `ADMIN` | Mendaftarkan pengajuan tukar tambah baru yang terikat ke nomor SPK. |
| `GET` | `/submissions` | Tim Sales, Appraiser, `ADMIN` | Daftar pengajuan tukar tambah aktif & antrean inspeksi. |
| `POST` | `/appraisals/:id` | Appraiser Lapangan, `ADMIN` | Menyimpan hasil penilaian cek fisik 150 titik & estimasi biaya perbaikan. |
| `PATCH`| `/appraisals/:id/approve` | `SALES_MANAGER`, `ADMIN` | Menyetujui nilai penawaran taksiran akhir yang diajukan appraiser. |
| `PATCH`| `/submissions/:id/accept` | Tim Sales, `ADMIN` | Konsumen menerima harga taksiran & sistem otomatis memotong DP pada SPK. |
| `POST` | `/submissions/:id/payoff` | `FINANCE` (Kasir), `ADMIN` | Kasir mencatat pelunasan sisa hutang BPKB ke pihak leasing lama. |
| `POST` | `/submissions/:id/intake` | `INVENTORY_STAFF`, `ADMIN` | Menerbitkan tiket pengadaan stok baru di Modul 01 saat mobil lama diserahkan. |

---

## 11. Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran)

| Tindakan Operasional | Sales Executive | Appraiser / Inspektor | Manajer Penjualan | Kasir (`FINANCE`) | Konsumen |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Input Registrasi Mobil Lama Konsumen** | **Eksekutor** | - | - | - | Sediakan Data |
| **Eksekusi Penilaian Fisik 150 Titik** | - | **Eksekutor Tunggal** | Supervisi | - | Dampingi |
| **Approval Nilai Taksiran Beli Showroom**| Dilarang | Usulkan Nilai | **Otoritas Tunggal** | - | - |
| **Persetujuan Harga Deal Pemotong DP** | Negosiasi | - | - | - | **Persetujuan Sah** |
| **Pelunasan Sisa Hutang BPKB ke Leasing**| - | - | Supervisi | **Eksekutor Bayar** | Surat Kuasa |
| **Penerbitan Tiket Stok Masuk Modul 01** | - | **Eksekutor Intake** | - | - | Serahkan Kunci |

---

## 12. Keterhubungan Lintas Modul (Jembatan dari Modul 02, 04 ke Modul 01 & 05)

```mermaid
flowchart LR
    M2["MODUL 02: CRM PROSPEK\n(Konsumen Minat Trade-In)"] --> M6["MODUL 06: TUKAR TAMBAH\n• Penilaian Fisik 150 Titik\n• Hitung Nilai Taksiran Obyektif\n• Penebusan BPKB Leasing Lama"]
    
    M6 <==|Memotong Total DP Mobil Baru| M4["MODUL 04: PENJUALAN SPK\n(Rincian Bersih Pembayaran DP)"]
    
    M6 ==>|Keluarkan Kas Tebus BPKB Lama| M5["MODUL 05: KASIR & KEUANGAN\n(Pencairan Dana Kas Keluar)"]
    
    M6 ==>|Mobil Lama Resmi Menjadi Stok Baru| M1["MODUL 01: INVENTARIS MOBIL\n(Tiket Pengadaan Unit Bekas Showroom)"]
```

---

## 13. Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)

1. **Selaras Penuh dengan Proposal PDF (`Kelompok 1 - AutoMobil.pdf`):**
   - Bab 2.3.2 & 3.2 proposal PDF menetapkan fungsi *Trade-in valuation and inventory allocation*.
   - Bab 1.5 proposal PDF menetapkan peran pengguna *Sales*, *Inventory Staff*, dan *Management*.
2. **Ekstraksi Rekayasa Sistem Nyata Kita:**
   - Proposal PDF hanya memuat kata "Trade-in". Dokumen rekayasa sistem kita menjabarkannya secara terperinci menjadi **Siklus Bisnis Tukar Tambah Indonesia**: **Lembar Penilaian Transparan 150 Titik**, **Alur Penebusan BPKB Leasing Lama (*Leasing Payoff*)**, **Pemotongan Otomatis Nilai DP pada SPK Modul 04**, serta **Transisi Otomatis Mobil Lama Menjadi Aset Inventaris Baru di Modul 01**.

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 06 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), dan Deden (Database Architect).*

