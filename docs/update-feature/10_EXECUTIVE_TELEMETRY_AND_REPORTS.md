# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 10: DASHBOARD TELEMETRI EKSEKUTIF & 15 LAPORAN OPERASIONAL DEALER
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/10_EXECUTIVE_TELEMETRY_AND_REPORTS.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Tanggal Rilis:** Oktober 2026 – Versi 1.0 (Bento Grid Telemetri Real-time, 15 Laporan Standar Industri Otomotif, Analisis Umur Stok, & Ekspor Ber-Watermark)  
> **Aktor & Peran:** Jajaran Direksi / Owner Showroom (`MANAGEMENT`), Kepala Cabang Penjualan (`SALES_MANAGER`), Manajer Keuangan (`FINANCE_MANAGER`), Manajer Bengkel (`SERVICE_MANAGER`), dan Administrator Sistem (`ADMIN`).

---

## DAFTAR ISI
1. [Filosofi Desain: Pengambilan Keputusan Berbasis Fakta Data Riil (*Data-Driven Decision Making*)](#1-filosofi-desain-pengambilan-keputusan-berbasis-fakta-data-riil-data-driven-decision-making)
2. [Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)](#2-hierarki-struktur-menu-sederhana--wajar-anti-over-engineering)
3. [Spesifikasi Dasbor Telemetri Eksekutif (Executive Bento Grid Telemetry)](#3-spesifikasi-dasbor-telemetri-eksekutif-executive-bento-grid-telemetry)
4. [Katalog 15 Laporan Operasional Standar Industri Dealer Otomotif](#4-katalog-15-laporan-operasional-standar-industri-dealer-otomotif)
5. [Telemetri Risiko: Analisis Umur Parkir Mobil & Modal Macet (Aging Stock & Holding Cost)](#5-telemetri-risiko-analisis-umur-parkir-mobil--modal-macet-aging-stock--holding-cost)
6. [Arsitektur Basis Data Agregasi Laporan (MySQL / Prisma Schema Views)](#6-arsitektur-basis-data-agregasi-laporan-mysql--prisma-schema-views)
7. [Keamanan Ekspor Berkas & Jejak Audit (Audit Trail & Secure Watermarked Export)](#7-keamanan-ekspor-berkas--jejak-audit-audit-trail--secure-watermarked-export)
8. [Katalog Lengkap Endpoint REST API Backend Modul Laporan](#8-katalog-lengkap-endpoint-rest-api-backend-modul-laporan)
9. [Matriks Hak Akses Laporan Berdasarkan Tingkat Manajemen](#9-matriks-hak-akses-laporan-berdasarkan-tingkat-manajemen)
10. [Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)](#10-audit-keselarasan-terhadap-dokumen-acuan-proposal-pdf-vs-rekayasa-sistem)

---

## 1. Filosofi Desain: Pengambilan Keputusan Berbasis Fakta Data Riil (*Data-Driven Decision Making*)

Dalam bisnis dealer mobil, keputusan manajemen yang salah—seperti menahan mobil bekas terlalu lama atau menyetujui pembelian unit yang lambat laku—dapat mengunci modal kerja miliaran rupiah dalam bentuk besi tua yang menyusut nilainya (*depreciation loss*).

Modul **Dashboard Telemetri Eksekutif & 15 Laporan Operasional** bertindak sebagai **Menara Pengawas (*Cockpit Control*)** bagi jajaran pemilik dan direksi dealer AutoMobil untuk:
1. **Transparansi Arus Kas & Laba Riil:** Mengetahui secara presisi berapa laba kotor bersih dealer hari ini, berapa piutang leasing yang belum cair, dan berapa beban komisi yang harus dibayarkan.
2. **Peringatan Dini Mobil Macet (*Early Warning Dead Stock*):** Mendeteksi unit mobil yang sudah terparkir $> 60$ hari agar segera diambil tindakan diskon cuci gudang sebelum menyedot biaya modal (*holding cost*).
3. **Efektivitas Tim Penjualan & Saluran Prospek:** Menilai secara adil siapa sales yang paling produktif, saluran mana yang paling banyak menghasilkan penjualan (Web vs WhatsApp vs Walk-in), dan apa alasan utama konsumen batal membeli mobil (*Lost Reasons Analysis*).

---

## 2. Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)

Navigasi menu utama dirancang ringkas dengan nama **Laporan & Analitik**, memuat **5 Submenu Terstruktur**:

```
[📂 LAPORAN & ANALITIK] (Menu Navigasi Sidebar)
 │
 ├── 📊 1. Dasbor Eksekutif       (/dashboard/reports/executive)
 │         ↳ Panel indikator metrik makro: Total Omzet, Unit Terjual Bulan Ini, Total Nilai Valuasi
 │           Stok Mobil di Showroom, Kas Masuk Bersih, dan Rasio Konversi Prospek.
 │
 ├── 🚗 2. Laporan Penjualan SPK  (/dashboard/reports/sales)
 │         ↳ Laporan rincian Surat Pesanan Kendaraan (SPK) lunas, evaluasi target sales individual,
 │           analisis saluran pemasaran terbaik, dan rekap alasan pembatalan konsumen.
 │
 ├── 📦 3. Laporan Stok & Aset    (/dashboard/reports/inventory)
 │         ↳ Laporan valuasi modal inventaris, perputaran unit (Turnover Ratio), telemetri umur parkir
 │           mobil (Aging Stock), dan riwayat pengadaan unit baru vs mobil bekas masuk.
 │
 ├── 💰 4. Laporan Keuangan & Kas (/dashboard/reports/finance)
 │         ↳ Rekonsiliasi arus kas masuk/keluar rekening bank giro, laporan laba kotor per unit,
 │           daftar piutang pencairan leasing, dan rekapitulasi pembayaran komisi sales.
 │
 └── 🛠️ 5. Laporan Bengkel        (/dashboard/reports/workshop)
           ↳ Laporan volume servis berkala konsumen, perputaran suku cadang fast-moving,
           rasio klaim garansi gratis, dan produktivitas pengerjaan mekanik per stall bay.
```

---

## 3. Spesifikasi Dasbor Telemetri Eksekutif (Executive Bento Grid Telemetry)

Antarmuka dasbor eksekutif menerapkan estetika **Antialiased Luxury Monochrome Bento Grid** dengan 6 kartu metrik utama:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                      DASBOR TELEMETRI EKSEKUTIF AUTOMOBIL                              │
├──────────────────────────┬──────────────────────────┬──────────────────────────────────┤
│ TOTAL OMZET PENJUALAN    │ TOTAL UNIT TERJUAL       │ ESTIMASI LABA KOTOR BERSIH       │
│ Rp 14.850.000.000        │ 38 Unit                  │ Rp 1.185.000.000                 │
│ ▲ +12.4% vs Bulan Lalu   │ Target: 40 Unit (95%)    │ Margin Rata-rata: 7.98%          │
├──────────────────────────┴──────────────────────────┴──────────────────────────────────┤
│ VALUASI ASET STOK DI SHOWROOM                        │ PERINGATAN MODAL MACET (>60 HARI)│
│ Rp 28.400.000.000 (Total 62 Mobil Ready)             │ 4 Unit Mobil Perlu Diskon Promo  │
│ • Unit Baru Pabrikan  : Rp 16.200.000.000 (30 Unit)  │ Total Modal Tertahan: Rp 1.45 M  │
│ • Mobil Bekas Kurasi  : Rp 12.200.000.000 (32 Unit)  │ Rekomendasi: Price Markdown 3-5% │
├──────────────────────────────────────────────────────┴──────────────────────────────────┤
│ RASIO KONVERSI PROSPEK CRM (FUNNEL CONVERSION RATE)                                    │
│ 240 Kontak Masuk ➔ 110 Visit Showroom / Test Drive ➔ 38 SPK Lunas (Conversion: 15.83%)  │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Katalog 15 Laporan Operasional Standar Industri Dealer Otomotif

Sistem AutoMobil menyediakan **15 Laporan Standar Industri Otomotif** yang lengkap dan dapat disaring berdasarkan rentang tanggal:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                      KATALOG 15 LAPORAN OPERASIONAL AUTOMOBIL                          │
├────┬─────────────────────────────┬─────────────────────────────────────────────────────┤
│ NO │ NAMA LAPORAN RESMI          │ DESKRIPSI & FOKUS INFORMASI MANAJERIAL              │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│    │ KELOMPOK A: LAPORAN PENJUALAN & PEMASARAN (SALES & CRM)                          │
│ 1  │ Laporan Penjualan SPK       │ Daftar seluruh transaksi SPK lunas & tipe mobilnya. │
│ 2  │ Laporan Kinerja Tim Sales   │ Peringkat penjualan unit & pencapaian target sales. │
│ 3  │ Laporan Efektivitas Saluran │ Analisis asal prospek: Web vs WA vs Tamu Walk-in.   │
│ 4  │ Laporan Alasan Batal (Lost) │ Evaluasi penyebab gagal closing (Harga, Leasing).   │
│ 5  │ Laporan Konversi Uji Kendara│ Rasio peserta test drive yang berlanjut beli SPK.   │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│    │ KELOMPOK B: LAPORAN INVENTARIS & PENGADAAN (ASSET & STOCK)                       │
│ 6  │ Laporan Stok Unit Aktif     │ Rincian seluruh mobil yang siap jual di showroom.   │
│ 7  │ Laporan Umur Stok (Aging)   │ Klasifikasi mobil: 0-30 hr, 31-60 hr, & >90 hari.   │
│ 8  │ Laporan Valuasi Modal Aset  │ Total nilai modal beli yang tersimpan di showroom.  │
│ 9  │ Laporan Pengadaan Unit Masuk│ Rekap unit baru dari ATPM & mobil bekas dari user.  │
│ 10 │ Laporan Penilaian Trade-In  │ Evaluasi harga taksiran vs harga realisasi jual.    │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│    │ KELOMPOK C: LAPORAN KEUANGAN & LABA RUGI (FINANCIAL)                             │
│ 11 │ Laporan Laba Kotor Unit     │ True Gross Profit per mobil (Harga Jual - Biaya).   │
│ 12 │ Laporan Arus Kas Masuk/Keluar│ Rekonsiliasi mutasi rekening bank giro dealer BCA. │
│ 13 │ Laporan Piutang Leasing     │ Daftar klaim pencairan PO leasing yang belum cair.  │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│    │ KELOMPOK D: LAPORAN BENGKEL & PURNA JUAL (AFTER-SALES)                           │
│ 14 │ Laporan Produktivitas Bengkel│ Jumlah Work Order selesai & pendapatan jasa servis. │
│ 15 │ Laporan Mutasi Suku Cadang  │ Perputaran onderdil gudang & alert batas minimum.   │
└────┴─────────────────────────────┴─────────────────────────────────────────────────────┘
```

---

## 5. Telemetri Risiko: Analisis Umur Parkir Mobil & Modal Macet (Aging Stock & Holding Cost)

Showroom menanggung beban bunga modal (*holding cost*) untuk setiap hari mobil tidak terjual:
- **Kategori Hijau (0 – 30 Hari):** *Fresh Arrival*. Mobil dijual dengan harga OTR reguler penuh.
- **Kategori Biru (31 – 60 Hari):** *Normal Rotation*. Mobil aktif dipromosikan tim sales.
- **Kategori Kuning (61 – 90 Hari):** *Slow Moving*. Peringatan kuning menyala di dasbor Direksi.
- **Kategori Merah (> 90 Hari):** *Dead Stock / Modal Macet*. Sistem menyajikan rekomendasi otomatis:
  1. *Opsi A:* Memberikan insentif bonus ekstra kepada sales yang berhasil menjual unit tersebut minggu ini.
  2. *Opsi B:* Menurunkan harga jual OTR (*Price Markdown*) sebesar 3% – 5% untuk menarik pembeli cuci gudang.

---

## 6. Arsitektur Basis Data Agregasi Laporan (MySQL / Prisma Schema Views)

Untuk menjaga performa sistem tetap kencang (*high performance*) saat memuat laporan ribuan data, sistem menggunakan kueri agregasi terindeks dan tabel ringkasan harian:

```prisma
// ==========================================
// MODUL 10: AGREGASI LAPORAN & TELEMETRI
// ==========================================

// 1. Ringkasan Harian Performa Showroom (Daily Performance Snapshot)
model DailyShowroomSnapshot {
  id                    Int       @id @default(autoincrement())
  snapshotDate          DateTime  @unique @db.Date // Tanggal rekapitulasi
  
  // Metrik Penjualan
  unitsSoldToday        Int       @default(0)
  totalGrossRevenue     Decimal   @default(0) @db.Decimal(15, 2)
  totalGrossProfit      Decimal   @default(0) @db.Decimal(15, 2)
  
  // Metrik Inventaris
  totalAvailableUnits   Int       @default(0)
  totalInventoryValue   Decimal   @default(0) @db.Decimal(15, 2)
  slowMovingUnitsCount  Int       @default(0) // Mobil > 60 hari
  
  // Metrik Prospek & Layanan
  newLeadsCount         Int       @default(0)
  testDrivesCount       Int       @default(0)
  workOrdersClosedCount Int       @default(0)
  
  createdAt             DateTime  @default(now())

  @@index([snapshotDate])
}

// 2. Log Ekspor Berkas Laporan (Security Audit Trail)
model ReportExportAuditLog {
  id                    Int       @id @default(autoincrement())
  reportName            String    @db.VarChar(100) // e.g. "Laporan Penjualan SPK"
  fileFormat            String    @db.VarChar(20)  // "PDF", "EXCEL_XLSX"
  dateRangeFilter       String    @db.VarChar(100) // e.g. "2026-10-01 s/d 2026-10-31"
  totalRowsExported     Int
  
  exportedByUserId      Int
  exportedByUser        User      @relation(fields: [exportedByUserId], references: [id])
  exportedAtIpAddress   String    @db.VarChar(50)
  
  exportedAt            DateTime  @default(now())

  @@index([exportedByUserId])
  @@index([reportName])
}
```

---

## 7. Keamanan Ekspor Berkas & Jejak Audit (Audit Trail & Secure Watermarked Export)

Mengingat data laporan keuangan, modal beli mobil, dan daftar nomor kontak pelanggan adalah data sensitif:
1. **Watermark Digital Dinamis:**  
   Setiap berkas PDF atau Excel yang diunduh secara otomatis disematkan watermark transparan:
   ```text
   CONFIDENTIAL - DILINDUNGI UU PDP
   Diunduh oleh: [Nama Pengguna] ([Email]) - Tanggal: [Tanggal & Jam Riil] - IP: [Alamat IP]
   ```
2. **Audit Trail Mutlak:**  
   Setiap tindakan mengunduh laporan dicatat secara permanen di tabel `ReportExportAuditLog`. Direksi dapat melihat siapa saja yang pernah mengekstrak data showroom.

---

## 8. Katalog Lengkap Endpoint REST API Backend Modul Laporan

Seluruh endpoint pada backend NestJS dikelompokkan di bawah basis path `/api/reports`:

| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/executive-summary` | `MANAGEMENT`, `ADMIN` | Metrik makro dashboard telemetri eksekutif (Omzet, Unit, Margin, Stok). |
| `GET` | `/sales-performance` | `SALES_MGR`, `MANAGEMENT` | Laporan performa penjualan per sales individual vs target bulanan. |
| `GET` | `/channel-roi` | `SALES_MGR`, `MANAGEMENT` | Laporan efektivitas saluran prospek (Web, WA, AI, Walk-in). |
| `GET` | `/lost-reasons` | `SALES_MGR`, `MANAGEMENT` | Analisis grafik penyebab calon konsumen batal membeli mobil. |
| `GET` | `/inventory-aging` | `MANAGEMENT`, `ADMIN` | Klasifikasi umur parkir mobil (Fresh, Normal, Slow, Dead Stock). |
| `GET` | `/unit-gross-profits` | `FINANCE_MGR`, `MANAGEMENT`| Rincian True Gross Profit per unit mobil yang telah diserahterimakan. |
| `GET` | `/leasing-receivables`| `FINANCE_MGR`, `MANAGEMENT`| Laporan piutang pencairan PO pembiayaan leasing. |
| `GET` | `/workshop-performance`| `SERVICE_MGR`, `MANAGEMENT`| Laporan produktivitas stall servis dan perputaran suku cadang. |
| `POST` | `/export` | `MANAGEMENT`, `ADMIN` | Mengekspor berkas laporan resmi (PDF / Excel) ber-watermark aman. |

---

## 9. Matriks Hak Akses Laporan Berdasarkan Tingkat Manajemen

| Jenis Laporan Operasional | Sales Staff | Kepala Cabang Sales | Manajer Keuangan | Manajer Bengkel | Jajaran Direksi / Owner |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Laporan Penjualan SPK Pribadi** | **Lihat Milik Sendiri**| Lihat Tim | Lihat Keuangan | - | **Lihat Seluruhnya** |
| **Laporan Alasan Batal (Lost Reasons)**| - | **Lihat Tim** | - | - | **Lihat Seluruhnya** |
| **Laporan Modal Aset Stok (Purchase Cost)**| **Rahasia** | **Rahasia** | **Lihat Penuh** | **Rahasia** | **Lihat Seluruhnya** |
| **Laporan Umur Stok & Rekomendasi Diskon**| - | **Lihat Penuh** | - | - | **Lihat Seluruhnya** |
| **Laporan Laba Kotor Bersih Dealer** | **Rahasia** | **Rahasia** | **Lihat Penuh** | **Rahasia** | **Lihat Seluruhnya** |
| **Laporan Arus Kas Rekening Giro BCA** | **Rahasia** | **Rahasia** | **Lihat Penuh** | **Rahasia** | **Lihat Seluruhnya** |
| **Laporan Produktivitas Bengkel & Part** | - | - | - | **Lihat Penuh** | **Lihat Seluruhnya** |
| **Otoritas Ekspor Data ke Excel/PDF** | Dilarang | Izin Terbatas | Izin Terbatas | Izin Terbatas | **Bebas Ekspor Penuh** |

---

## 10. Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)

1. **Selaras Penuh dengan Proposal PDF (`Kelompok 1 - AutoMobil.pdf`):**
   - Bab 2.3.7 & 3.7 proposal PDF menetapkan adanya modul *Executive Dashboard, Telemetry, and Operational Reports* yang memuat 15 laporan operasional komprehensif.
   - Bab 1.5 proposal PDF menetapkan peran pengguna *Management* sebagai pengawas laporan utama.
2. **Ekstraksi Rekayasa Sistem Nyata Kita:**
   - Proposal PDF mencantumkan daftar nama 15 laporan secara teoritis. Dokumen rekayasa sistem kita merealisasikannya ke dalam **Dasbor Bento Grid Mewah**, **Telemetri Peringatan Dini Modal Macet (*Aging Stock Policy*)**, **Formula Perhitungan Laba Kotor Riil (*True Gross Profit*)**, serta **Sistem Keamanan Ekspor Ber-Watermark Otomatis Berstandar UU PDP**.

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 10 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), Deden (Database Architect), dan Surya (Security Architect).*

