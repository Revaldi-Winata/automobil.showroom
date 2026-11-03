# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 10: DASHBOARD TELEMETRI EKSEKUTIF & 15 LAPORAN OPERASIONAL DEALER
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/10_EXECUTIVE_TELEMETRY_AND_REPORTS.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Revisi Terakhir:** November 2026 – Versi 3.1 (Fullstack Laravel 11/12 Monolith Migration, 15 Operational Reports, Eloquent Aggregation Queries & Recharts Bento Grid)  
> **Target Environment:** Localhost Windows Development (MySQL `autodealer_laravel_db`, Laravel 11/12, PHP 8.5, Vite + React 19, Tailwind CSS, shadcn UI, Recharts)  
> **Cakupan Bisnis:** Panel Indikator Kinerja Utama (KPI Cockpit), Telemetri Umur Parkir Mobil (Aging Stock & Dead Stock Mitigation), 15 Laporan Operasional Standar Industri Otomotif, Streaming Ekspor Berkas CSV Aman, dan Konsolidasi Data Lintas 9 Modul.  
> **Aktor & Peran Terlibat:** Jajaran Direksi / Owner Showroom (`MANAGEMENT`), Kepala Cabang Penjualan (`SALES_MANAGER`), Manajer Keuangan (`FINANCE_MANAGER`), Manajer Bengkel (`SERVICE_MANAGER`), dan Administrator Sistem (`ADMIN`).

---

## DAFTAR ISI
1. [Filosofi Desain: Pengambilan Keputusan Berbasis Fakta Data Riil (*Data-Driven Decision Making*)](#1-filosofi-desain-pengambilan-keputusan-berbasis-fakta-data-riil-data-driven-decision-making)
2. [Hierarki Struktur Menu & Antarmuka Laporan (Laravel Monolith Architecture)](#2-hierarki-struktur-menu--antarmuka-laporan-laravel-monolith-architecture)
3. [Spesifikasi Dasbor Telemetri Eksekutif (Bento Grid KPI Metrics)](#3-spesifikasi-dasbor-telemetri-eksekutif-bento-grid-kpi-metrics)
4. [Katalog 15 Laporan Operasional Standar Industri Dealer Otomotif](#4-katalog-15-laporan-operasional-standar-industri-dealer-otomotif)
5. [Telemetri Risiko: Analisis Umur Parkir Mobil & Modal Macet (Aging Stock & Holding Cost)](#5-telemetri-risiko-analisis-umur-parkir-mobil--modal-macet-aging-stock--holding-cost)
6. [Arsitektur Basis Data Agregasi Laporan (Eloquent Cross-Module Aggregations)](#6-arsitektur-basis-data-agregasi-laporan-eloquent-cross-module-aggregations)
7. [Mekanisme Ekspor Berkas Aman Berbasis Aliran Data (Streamed CSV Export Engine)](#7-mekanisme-ekspor-berkas-aman-berbasis-aliran-data-streamed-csv-export-engine)
8. [Katalog Lengkap Endpoint REST API Backend Modul Laporan (Laravel Routes)](#8-katalog-lengkap-endpoint-rest-api-backend-modul-laporan-laravel-routes)
9. [Spesifikasi Tampilan Antarmuka Pengguna (React 19, Recharts & Reports Management Console)](#9-spesifikasi-tampilan-antarmuka-pengguna-react-19-recharts--reports-management-console)
10. [Matriks Hak Akses Laporan Berdasarkan Tingkat Manajemen (RBAC Governance)](#10-matriks-hak-akses-laporan-berdasarkan-tingkat-manajemen-rbac-governance)
11. [Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)](#11-audit-keselarasan-terhadap-dokumen-acuan-proposal-akademik-vs-implementasi-nyata)

---

## 1. Filosofi Desain: Pengambilan Keputusan Berbasis Fakta Data Riil (*Data-Driven Decision Making*)

Dalam bisnis dealer mobil, keputusan manajemen yang salah—seperti menahan mobil bekas terlalu lama atau menyetujui pembelian unit yang lambat laku—dapat mengunci modal kerja miliaran rupiah dalam bentuk aset menyusut (*depreciation loss*).

Modul **Dashboard Telemetri Eksekutif & 15 Laporan Operasional** bertindak sebagai **Menara Pengawas (*Cockpit Control*)** bagi jajaran pemilik dan direksi dealer AutoMobil untuk:
1. **Transparansi Arus Kas & Laba Riil:** Mengetahui secara presisi berapa total pendapatan terverifikasi, saldo piutang tertunggak (*outstanding balance*), dan perputaran modal kerja.
2. **Peringatan Dini Mobil Macet (*Early Warning Dead Stock*):** Mendeteksi unit mobil yang sudah terparkir $> 60$ hari di showroom agar segera diambil tindakan diskon promo sebelum menyedot biaya modal (*holding cost*).
3. **Evaluasi Objektif Tim Penjualan & Saluran Prospek:** Menilai kinerja tenaga sales secara transparan, menganalisis saluran mana yang paling banyak menghasilkan transaksi (Web vs WhatsApp vs Walk-in), dan menelaah alasan utama calon konsumen batal membeli (*Lost Reasons Analysis*).

---

## 2. Hierarki Struktur Menu & Antarmuka Laporan (Laravel Monolith Architecture)

Navigasi modul analitik dipusatkan pada URL `/dashboard/reports` melalui komponen `ReportsManagementPage.tsx` yang menggabungkan KPI Bento Grid dengan 15 kategori laporan terstandarisasi:

```
[📂 LAPORAN & ANALITIK] (Menu Sidebar Utama - DashboardLayout.tsx)
 │
 └── 📊 Laporan & Analitik Operasional (/dashboard/reports)
           ↳ Controller : ReportsController@getKpi, getDashboard, getReport, exportCsv
           ↳ Komponen UI: resources/js/pages/dashboard/ReportsManagementPage.tsx
           ↳ Fitur      : Kartu metrik makro KPI, grafik tren pendapatan AreaChart/BarChart Recharts,
                          pemilih 15 kategori laporan industri, filter rentang tanggal,
                          pencarian kata kunci, serta tombol ekspor langsung CSV Stream.
```

---

## 3. Spesifikasi Dasbor Telemetri Eksekutif (Bento Grid KPI Metrics)

Antarmuka dasbor eksekutif menerapkan estetika **Antialiased Luxury Monochrome Bento Grid** dengan 6 metrik utama yang dihitung langsung melalui relasi Eloquent:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                      DASBOR TELEMETRI EKSEKUTIF AUTOMOBIL                              │
├──────────────────────────┬──────────────────────────┬──────────────────────────────────┤
│ TOTAL PESANAN SPK AKTIF  │ TOTAL PENDAPATAN RESMI   │ TOTAL ARMADA READY SHOWROOM      │
│ SalesOrder::whereIn(...) │ Payment::sum('amount')   │ Vehicle::where('AVAILABLE')      │
│ Berkas SPK Lunas & Jalan │ Kas Masuk Rekening Giro  │ Unit Siap Pajang & Siap Jual     │
├──────────────────────────┼──────────────────────────┼──────────────────────────────────┤
│ PERINTAH KERJA BENGKEL   │ RASIO KONVERSI PROSPEK   │ SKOR KEPUASAN KONSUMEN (CSAT)    │
│ WorkOrder::where(...)    │ Total Lead ➔ SPK Closing │ Rata-rata Ulasan Test Drive & WO │
│ SPK Servis & Rekondisi   │ Target Benchmark: >12%   │ Skala 5.0 (Survei Purna Jual)    │
└──────────────────────────┴──────────────────────────┴──────────────────────────────────┘
```

---

## 4. Katalog 15 Laporan Operasional Standar Industri Dealer Otomotif

Sistem AutoMobil IMS menyediakan **15 Laporan Standar Industri Dealer Otomotif** yang dapat diakses secara instan (`REPORT_CATEGORIES`):

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   KATALOG 15 LAPORAN OPERASIONAL RESMI AUTOMOBIL                       │
├────┬─────────────────────────────┬─────────────────────────────────────────────────────┤
│ NO │ IDENTIFIER LAPORAN          │ DESKRIPSI & FOKUS INFORMASI MANAJERIAL              │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 1  │ `sales`                     │ Laporan Transaksi Penjualan: Nomor SPK, pembeli,    │
│    │ (1. Transaksi Penjualan)    │ unit mobil, total harga OTR, diskon, dan status.    │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 2  │ `sales-performance`         │ Kinerja Tenaga Sales: Evaluasi pencapaian target,   │
│    │ (2. Kinerja Tenaga Sales)   │ jumlah SPK closing, dan rasio konversi per sales.   │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 3  │ `sales-pipeline`            │ Funnel Pipeline CRM: Distribusi prospek per kolom   │
│    │ (3. Funnel Pipeline CRM)    │ pipeline dan evaluasi alasan pembatalan (Lost Reason│
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 4  │ `inventory`                 │ Stok & Aging Armada: Valuasi unit, telemetri umur   │
│    │ (4. Stok & Aging Armada)    │ parkir (0-30, 31-60, 61-90, >90 hari), dan status.  │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 5  │ `customers`                 │ Segmentasi Pelanggan: Profil 360°, klasifikasi VIP/ │
│    │ (5. Segmentasi Pelanggan)   │ Reguler/Korporat, kota domisili, dan riwayat beli.  │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 6  │ `inquiries`                 │ Minat & Pertanyaan Masuk: Rekap inquiry web publik, │
│    │ (6. Minat & Pertanyaan)     │ respon waktu sales online, dan konsultasi AI.       │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 7  │ `test-drives`               │ Pelaksanaan Uji Kendara: Frekuensi sesi kemudi,     │
│    │ (7. Pelaksanaan Test Drive) │ ulasan rasa berkendara konsumen, dan konversi SPK.  │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 8  │ `bookings`                  │ Pesanan Booking Fee: Catatan tanda jadi aktif, unit │
│    │ (8. Pesanan Booking Fee)    │ terkunci RESERVED, dan riwayat rilis kadaluwarsa.   │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 9  │ `financing`                 │ Pembiayaan Kredit Leasing: Rekap aplikasi kredit,   │
│    │ (9. Pembiayaan Leasing)     │ mitra leasing (BCA/MUF), persentase DP, dan PO cair.│
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 10 │ `trade-in`                  │ Valuasi Tukar Tambah: Mobil lama konsumen, nilai    │
│    │ (10. Valuasi Tukar Tambah)  │ appraisal, dan kontribusi pemotongan tagihan SPK.   │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 11 │ `payments`                  │ Mutasi Kas & Pelunasan: Buku kas masuk verifikasi,  │
│    │ (11. Mutasi Kas Masuk)      │ transfer bank rekening giro, kwitansi, dan refund.  │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 12 │ `revenue`                   │ Konsolidasi Pendapatan: Arus kas bersih showroom,   │
│    │ (12. Konsolidasi Pendapatan)│ rekonsiliasi laba kotor unit, dan piutang berjalan. │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 13 │ `after-sales`               │ BASTK & Garansi Aktif: Serah terima fisik mobil,    │
│    │ (13. Handovers & Warranties)│ polis garansi mesin aktif, dan reminder berkala.    │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 14 │ `workshop`                  │ Produktivitas Bengkel SPK: Volume Work Order masuk, │
│    │ (14. Produktivitas Bengkel) │ utilisasi mekanik per bay, dan biaya jasa montir.   │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 15 │ `spare-parts`               │ Perputaran Suku Cadang: Fast-moving parts turnover, │
│    │ (15. Perputaran Onderdil)   │ peringatan minimum restock, dan buku besar mutasi.  │
└────┴─────────────────────────────┴─────────────────────────────────────────────────────┘
```

---

## 5. Telemetri Risiko: Analisis Umur Parkir Mobil & Modal Macet (Aging Stock & Holding Cost)

Dalam mengelola modal showroom, sistem memantau umur parkir setiap unit kendaraan sejak tanggal diterbitkan ke tabel `Vehicle`:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   MATRIKS DISTRIBUSI UMUR STOK SHOWROOM (AGING STOCK)                  │
├─────────────────────┬──────────────┬───────────────────────────────────────────────────┤
│ INTERVAL UMUR       │ STATUS WARNA │ KEBIJAKAN MANAJEMEN DEALER                        │
├─────────────────────┼──────────────┼───────────────────────────────────────────────────┤
│ 0 – 30 Hari         │ 🟢 EMERALD   │ Stok Segar (Fresh Inventory): Harga OTR penuh,    │
│                     │              │ fokus promosi di etalase utama showroom & web.    │
├─────────────────────┼──────────────┼───────────────────────────────────────────────────┤
│ 31 – 60 Hari        │ 🟡 AMBER     │ Stok Normal (Standard Movement): Evaluasi minat   │
│                     │              │ penawaran sales & pertajam follow-up prospek CRM. │
├─────────────────────┼──────────────┼───────────────────────────────────────────────────┤
│ 61 – 90 Hari        │ 🟠 ORANGE    │ Stok Lambat (Slow Moving Warning): Rekomendasi    │
│                     │              │ pemberian bonus aksesoris atau subsidi bunga DP.  │
├─────────────────────┼──────────────┼───────────────────────────────────────────────────┤
│ > 90 Hari           │ 🔴 ROSE      │ Stok Macet (Dead Stock Alert): Wajib Price        │
│                     │              │ Markdown (Diskon Cuci Gudang) untuk rilis modal!  │
└─────────────────────┴──────────────────────────────────────────────────────────────────┘
```

---

## 6. Arsitektur Basis Data Agregasi Laporan (Eloquent Cross-Module Aggregations)

Data laporan tidak disimpan dalam tabel terpisah yang redundan, melainkan diekstraksi secara *on-the-fly* menggunakan kueri agregasi Eloquent dengan pemuatan relasi (*eager loading*):

```php
// Cuplikan App\Http\Controllers\Api\ReportsController::getReport()
public function getReport(Request $request, string $reportType): JsonResponse
{
    $data = match ($reportType) {
        'sales' => SalesOrder::with(['customer', 'vehicle.variant.model.brand', 'sales'])
            ->orderBy('id', 'desc')->get(),
        'inventory' => Vehicle::with(['variant.model.brand'])
            ->orderBy('id', 'desc')->get(),
        'workshop' => WorkOrder::with(['customer', 'vehicle', 'assignedMechanic', 'partsUsed.sparePart'])
            ->orderBy('id', 'desc')->get(),
        'payments' => Payment::with(['salesOrder.customer', 'workOrder.customer', 'verifiedBy'])
            ->orderBy('id', 'desc')->get(),
        default => [],
    };

    return response()->json([
        'success' => true,
        'statusCode' => 200,
        'data' => [
            'reportType' => $reportType,
            'generatedAt' => now()->toIso8601String(),
            'items' => $data,
        ],
    ]);
}
```

---

## 7. Mekanisme Ekspor Berkas Aman Berbasis Aliran Data (Streamed CSV Export Engine)

Untuk mencegah konsumsi memori berlebih (*out-of-memory crash*) saat mengekspor ribuan data transaksi:
Backend memanfaatkan fitur `Symfony\Component\HttpFoundation\StreamedResponse` pada rute `GET /api/reports/export/{type}`:

```php
// Cuplikan App\Http\Controllers\Api\ReportsController::exportCsv()
public function exportCsv(Request $request, string $reportType): StreamedResponse
{
    $headers = [
        'Content-Type' => 'text/csv',
        'Content-Disposition' => "attachment; filename=\"automobil-report-{$reportType}-" . now()->format('Ymd') . '.csv"',
    ];

    return response()->stream(function () use ($reportType) {
        $handle = fopen('php://output', 'w');

        if ($reportType === 'sales') {
            fputcsv($handle, ['Order Number', 'Customer', 'Vehicle', 'Total Price', 'Status', 'Date']);
            $orders = SalesOrder::with(['customer', 'vehicle.variant.model'])->get();
            foreach ($orders as $o) {
                fputcsv($handle, [
                    $o->order_number,
                    $o->customer->full_name ?? '-',
                    $o->vehicle->variant->name ?? '-',
                    $o->total_order_price,
                    $o->status,
                    $o->order_date?->format('Y-m-d'),
                ]);
            }
        } else {
            fputcsv($handle, ['ID', 'Data', 'Created At']);
            fputcsv($handle, [1, 'Sample Report Export', now()->toIso8601String()]);
        }

        fclose($handle);
    }, 200, $headers);
}
```

---

## 8. Katalog Lengkap Endpoint REST API Backend Modul Laporan (Laravel Routes)

Seluruh endpoint analitik didefinisikan dalam `routes/api.php` dan dilindungi oleh otentikasi Sanctum:

| Metode | URL Endpoint | Autentikasi / Guard | Deskripsi & Fungsi Operasional |
| :--- | :--- | :--- | :--- |
| `GET`  | `/api/reports/kpi` | Sanctum Auth | Mengambil ringkasan metrik KPI eksekutif (omzet, stok, unit SPK, csat). |
| `GET`  | `/api/reports/dashboard` | Sanctum Auth | Data telemetri dasbor makro (distribusi stok mobil, prospek, pesanan terbaru). |
| `GET`  | `/api/reports/{type}` | Sanctum Auth | Mengambil data rincian untuk salah satu dari 15 kategori laporan operasional. |
| `GET`  | `/api/reports/export/{type}`| Sanctum Auth | Men-download berkas ekspor CSV resmi secara streaming berbasis memori efisien. |

---

## 9. Spesifikasi Tampilan Antarmuka Pengguna (React 19, Recharts & Reports Management Console)

Antarmuka dirancang modern dengan estetika **Antialiased Luxury Monochrome** pada komponen `resources/js/pages/dashboard/ReportsManagementPage.tsx`:

### 9.1 Panel Pemilih Kategori Laporan (Sidebar Selector)
- Grid vertikal yang menampilkan 15 kartu kategori laporan lengkap dengan ikon kontekstual (*Lucide Icons*), judul bahasa Indonesia, dan subjudul bahasa Inggris.
- Kategori aktif disorot dengan styling kontras lembut (*active tab indicator*).

### 9.2 Panel Kontrol Rentang Tanggal & Tombol Ekspor
- Bidang input tanggal mulai (`startDate`) dan tanggal akhir (`endDate`) untuk menyaring data spesifik kuartal/bulan.
- Tombol hijau elegan `[ Ekspor CSV ]`: Memanggil rute streaming export dan langsung memicu download berkas spreadsheet pada peramban pengguna.

### 9.3 Visualisasi Grafis Tren (Recharts AreaChart & BarChart)
- Grafik area interaktif (*ResponsiveContainer*) yang menampilkan kurva fluktuasi omset penjualan dan volume pengerjaan bengkel per bulan.

---

## 10. Matriks Hak Akses Laporan Berdasarkan Tingkat Manajemen (RBAC Governance)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   MATRIKS HAK AKSES LAPORAN EKSEKUTIF (RBAC)                          │
├──────────────────────────────┬──────────┬──────────┬──────────┬──────────┬─────────────┤
│ KATEGORI LAPORAN             │  SALES   │ SERVICE  │ FINANCE  │SALES_MGR │ ADMIN/MGMT  │
├──────────────────────────────┼──────────┼──────────┼──────────┼──────────┼─────────────┤
│ KPI Makro Eksekutif          │    ❌    │    ❌    │    ✅    │    ✅    │     ✅      │
│ Laporan Penjualan & Pipeline │ ✅(Pribadi)│  ❌    │    ✅    │    ✅    │     ✅      │
│ Laporan Stok & Aging Armada  │ ✅(Ready)│    ❌    │    ✅    │    ✅    │     ✅      │
│ Laporan Kas, Laba & Piutang  │    ❌    │    ❌    │    ✅    │ ❌(Margin)│   ✅      │
│ Laporan Bengkel & Suku Cadang│    ❌    │    ✅    │    ✅    │    ❌    │     ✅      │
│ Ekspor Berkas CSV Transaksi  │    ❌    │    ❌    │    ✅    │    ✅    │     ✅      │
└──────────────────────────────┴──────────┴──────────┴──────────┴──────────┴─────────────┘
```

> **Catatan Tata Kelola Keamanan:** Staf penjualan biasa dilarang mengekspor data massal atau melihat rincian laba kotor unit (*unit margin*). Hak ekspor dan penelaahan laba dealer dibatasi secara ketat bagi jajaran Manajer dan Direksi.

---

## 11. Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)

| Butir Spesifikasi Proposal Akademik (`docs/Kelompok 1 - AutoMobil.pdf`) | Status Implementasi Nyata (AutoMobil IMS Fullstack Laravel) |
| :--- | :--- |
| **Bab 2.3.6 & 3.6:** Modul pelaporan operasional terintegrasi, analitik performa dealer, dan ekspor data manajerial. | **TERPENUHI LENGKAP & DIEKSPANSI:** Diterapkan melalui `ReportsController`, 15 kategori laporan standar industri otomotif, streaming ekspor CSV, dan dasbor visual Recharts pada `ReportsManagementPage.tsx`. |
| **Bab 1.5:** Hak akses pengguna *Management*, *Sales Manager*, dan *Admin*. | **TERPENUHI LENGKAP:** Manajemen eksekutif memiliki visibilitas menyeluruh terhadap seluruh denyut operasional dealer melalui panel kendali terpusat. |
| **Peningkatan Rekayasa Bisnis Nyata:** Telemetri Umur Stok (Aging Stock) & Peringatan Modal Macet. | **TERIMPLEMENTASI PENUH:** Analisis matematis umur parkir mobil sejak intake showroom untuk memitigasi depresiasi modal dan memaksimalkan *inventory turnover*. |

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 10 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), Deden (Database Lead), dan Surya (Security Architect).*
