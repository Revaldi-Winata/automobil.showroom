# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 06: TUKAR TAMBAH & PENILAIAN MOBIL BEKAS (TRADE-IN & APPRAISAL)
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/06_TRADE_IN_AND_APPRAISAL.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Revisi Terakhir:** November 2026 – Versi 3.1 (Fullstack Laravel 11/12 Monolith Migration, Eloquent Schema, Atomic Sales Order Allowance Reconciliation & Inbound Sourcing Pipeline)  
> **Target Environment:** Localhost Windows Development (MySQL `autodealer_laravel_db`, Laravel 11/12, PHP 8.5, Vite + React 19, Tailwind CSS, shadcn UI)  
> **Cakupan Bisnis:** Taksiran Kondisi Fisik Lapangan (Appraisal 150 Titik), Penentuan Nilai Taksiran Beli, Pengurangan Nilai Tagihan Uang Muka SPK (Trade-In Allowance), dan Penyaluran Mobil Lama ke Antrean Staging Pengadaan Modul 01.  
> **Aktor & Peran Terlibat:** Sales Executive (`SALES`), Tim Inspektor / Appraiser Lapangan (`INVENTORY_STAFF`), Manajer Penjualan (`SALES_MANAGER`), Bagian Kasir / Keuangan (`FINANCE`), dan Konsumen Showroom (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Tukar Tambah Sebagai Akselerator Penjualan Mobil Showroom](#1-filosofi-bisnis-tukar-tambah-sebagai-akselerator-penjualan-mobil-showroom)
2. [Hierarki Struktur Antarmuka & Integrasi Tab Finansial (Laravel Monolith Architecture)](#2-hierarki-struktur-antarmuka--integrasi-tab-finansial-laravel-monolith-architecture)
3. [Alur Siklus Hidup Lengkap Tukar Tambah (Trade-In Lifecycle Sequence)](#3-alur-siklus-hidup-lengkap-tukar-tambah-trade-in-lifecycle-sequence)
4. [Lembar Penilaian Fisik & Mesin Taksiran Harga (Appraisal Valuation Sheet)](#4-lembar-penilaian-fisik--mesin-taksiran-harga-appraisal-valuation-sheet)
5. [Mekanisme Pemotongan Nilai DP SPK Secara Atomik (Atomic Order Allowance)](#5-mekanisme-pemotongan-nilai-dp-spk-secara-atomik-atomic-order-allowance)
6. [Penyaluran Unit Lama ke Saluran Pengadaan Modul 01 (Inbound Sourcing Bridge)](#6-penyaluran-unit-lama-ke-saluran-pengadaan-modul-01-inbound-sourcing-bridge)
7. [Skema Basis Data Relasional Tukar Tambah (MySQL Table & Model Eloquent)](#7-skema-basis-data-relasional-tukar-tambah-mysql-table--model-eloquent)
8. [Implementasi Controller & Mutasi Transaksi Atomik (TradeInController)](#8-implementasi-controller--mutasi-transaksi-atomik-tradeincontroller)
9. [Katalog Lengkap Endpoint REST API Backend Modul Tukar Tambah (Laravel Routes)](#9-katalog-lengkap-endpoint-rest-api-backend-modul-tukar-tambah-laravel-routes)
10. [Spesifikasi Tampilan Antarmuka Pengguna (React 19 & Modal Appraisals)](#10-spesifikasi-tampilan-antarmuka-pengguna-react-19--modal-appraisals)
11. [Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran)](#11-matriks-pemisahan-wewenang-segregation-of-duties-lintas-peran)
12. [Keterhubungan Lintas Modul (Jembatan dari Modul 02, 04 ke Modul 01 & 05)](#12-keterhubungan-lintas-modul-jembatan-dari-modul-02-04-ke-modul-01--05)
13. [Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)](#13-audit-keselarasan-terhadap-dokumen-acuan-proposal-akademik-vs-implementasi-nyata)

---

## 1. Filosofi Bisnis: Tukar Tambah Sebagai Akselerator Penjualan Mobil Showroom

Di pasar otomotif Indonesia, **lebih dari 35% – 40% transaksi pembelian mobil melibatkan skema Tukar Tambah (*Trade-In*)**.

Konsumen seringkali menghadapi hambatan klasik: *"Saya sangat berminat membeli mobil baru di showroom ini, tetapi mobil lama saya belum laku terjual dan saya tidak memiliki cukup uang tunai untuk membayar uang muka DP jika mobil lama belum dicairkan."*

Layanan **Tukar Tambah (*Trade-In*)** bertindak sebagai solusi instan bagi konsumen sekaligus **jalur pasokan stok mobil bekas bermutu (*sourcing pipeline*) bagi dealer**:
1. **Solusi Satu Pintu (*One-Stop Hassle-Free*):** Konsumen membawa mobil lama, mobil diinspeksi dan ditaksir di bay inspeksi dealer, disetujui manajer, lalu nilai taksiran langsung memotong tagihan SPK mobil baru yang dibeli.
2. **Peluang Laba Ganda bagi Showroom (*Dual-Profit Opportunity*):**  
   - Dealer memperoleh margin laba kotor dari penjualan unit mobil baru (Modul 04).
   - Dealer memperoleh stok mobil bekas dengan harga modal beli kompetitif yang selanjutnya direkondisi dan dijual kembali dengan margin keuntungan baru (Modul 01).
3. **Objektivitas Penilaian Lapangan (*Standardized Digital Appraisal*):**  
   Menghilangkan taksiran subjektif sepihak (*tebak harga liar*). Sistem menyediakan lembar appraisal digital terstandarisasi yang mencatat merek, model, tahun, kilometer odometer, plat nomor, kondisi bodi/mesin, dan laporan temuan teknis secara transparan.

---

## 2. Hierarki Struktur Antarmuka & Integrasi Tab Finansial (Laravel Monolith Architecture)

Mengadopsi pola arsitektur **Laravel Monolith Modern**, modul Tukar Tambah diintegrasikan secara terpadu di dalam halaman Kasir & Keuangan (`/dashboard/finance?tab=tradeIn`), menjamin keselarasan antara tim appraisal lapangan dengan bagian keuangan showroom:

```
[📂 KASIR & KEUANGAN] (Menu Sidebar Utama - DashboardLayout.tsx)
 │
 └── 🏦 Manajemen Keuangan & Kasir (/dashboard/finance)
           ↳ Submenu Tab 3: Taksiran Tukar Tambah (?tab=tradeIn)
                 ↳ Controller : TradeInController@index, show, recordAppraisal, approve
                 ↳ Komponen UI: resources/js/pages/dashboard/FinanceManagementPage.tsx
                 ↳ Modals     : CreateTradeInModal.tsx, ApproveTradeInModal.tsx
                 ↳ Fungsi     : Antrean taksiran mobil lama konsumen, input hasil inspeksi teknis,
                                persetujuan manajerial, dan rekonsiliasi pemotongan tagihan SPK.
```

---

## 3. Alur Siklus Hidup Lengkap Tukar Tambah (Trade-In Lifecycle Sequence)

```mermaid
flowchart TD
    A["Konsumen SPK Mobil Baru Mengajukan Tukar Tambah (Modul 04)"] --> B["Sales / Staf Input Berkas Awal Trade-In Terkait Sales Order"]
    
    B --> C["Inspektor Lapangan Eksekusi Cek Fisik Lapangan\n(Catat Merek, Tahun, Odometer, Nopol, Kondisi, & Laporan Cacat)"]
    
    C --> D["Submit Lembar Taksiran Harga:\nStatus Berubah Menjadi APPRAISED"]
    
    D --> E["Manajer Penjualan Buka Dialog Persetujuan (ApproveTradeInModal)\nMeninjau Kondisi Mobil vs Nilai Taksiran"]
    
    E --> F{"Keputusan Persetujuan Manajer?"}
    
    F -->|Setuju / APPROVED| G["Status Berubah Menjadi ACCEPTED\nNilai Taksiran Langsung Memotong Tagihan SPK Mobil Baru (trade_in_allowance)"]
    F -->|Tolak / REJECTED| H["Status Berubah Menjadi REJECTED\nNilai SPK Kembali Normal Tanpa Subsidi Tukar Tambah"]
    
    G --> I["Unit Mobil Lama Dialirkan ke Modul 01:\nTerbit Tiket Inbound Procurement (Channel: USED_TRADE_IN)\nMasuk Bay Salon Poles & Foto untuk Katalog Siap Jual!"]
```

---

## 4. Lembar Penilaian Fisik & Mesin Taksiran Harga (Appraisal Valuation Sheet)

Penilaian unit mobil bekas konsumen dilakukan dengan parameter terukur:
1. **Identitas Kendaraan:** Merek (`vehicle_brand`), Model seri (`vehicle_model`), Tahun pembuatan (`manufacture_year`), dan Nomor polisi (`license_plate`).
2. **Kondisi Penggunaan:** Jarak tempuh riil speedometer (`odometer_reading`) dan status kondisi umum (`overall_condition` - *Mulus, Terawat, Perlu Rekondisi*).
3. **Laporan Teknis Lapangan (`inspection_report`):** Dokumentasi kondisi ketokan nomor sasis, ketebalan ban, indikasi tabrakan apron, serta catatan keausan suku cadang.
4. **Nilai Taksiran Penawaran (`appraised_value`):** Nilai kompensasi yang disetujui dealer untuk memotong uang muka SPK mobil baru.

---

## 5. Mekanisme Pemotongan Nilai DP SPK Secara Atomik (Atomic Order Allowance)

Saat Manajer Penjualan menyetujui taksiran tukar tambah (`TradeInController@approve`), sistem secara atomik mengeksekusi penyesuaian nilai tagihan pada baris `SalesOrder` terkait di dalam blok transaksi database:

```php
// Cuplikan App\Http\Controllers\Api\TradeInController::approve()
return DB::transaction(function () use ($id, $validated) {
    $record = TradeInRecord::lockForUpdate()->findOrFail($id);
    $newStatus = $validated['approved'] ? 'ACCEPTED' : 'REJECTED';

    $record->update(['status' => $newStatus]);

    // Jika ACCEPTED, sesuaikan trade_in_allowance pada SalesOrder terkait
    if ($validated['approved']) {
        $order = SalesOrder::lockForUpdate()->find($record->sales_order_id);
        if ($order) {
            $order->trade_in_allowance = $record->appraised_value;
            
            // Rumus: Total Order = Harga Mobil - Diskon - Subsidi Trade-in + Biaya Tambahan
            $order->total_order_price = max(0, 
                (float) $order->vehicle_price 
                - (float) $order->discount_applied 
                - (float) $record->appraised_value 
                + (float) $order->additional_costs
            );
            
            $order->outstanding_balance = max(0, 
                (float) $order->total_order_price - (float) $order->total_paid_amount
            );
            $order->save();
        }
    }

    return response()->json([
        'success' => true,
        'statusCode' => 200,
        'message' => "Taksiran tukar tambah berhasil di-{$newStatus}.",
        'data' => $record->load('salesOrder'),
    ]);
});
```

---

## 6. Penyaluran Unit Lama ke Saluran Pengadaan Modul 01 (Inbound Sourcing Bridge)

Mobil lama konsumen yang telah diserahterimakan tidak dibiarkan terbengkalai di area parkir. Unit tersebut otomatis dialirkan ke **Modul 01 (Inventaris Mobil)**:
1. Sistem menerbitkan tiket pengadaan inbound (`VehicleInboundProcurement`) dengan saluran sumber **`USED_TRADE_IN`**.
2. Unit dijadwalkan masuk bay rekondisi bengkel (Modul 07) untuk perbaikan minor bodi dan salon detailing.
3. Setelah lolos verifikasi pasca-administrasi (BPKB/STNK asli diserahkan konsumen), Manajer meng-approve unit tersebut ke master inventaris `Vehicle` berstatus **`AVAILABLE`**, siap dijual kembali dengan margin keuntungan baru.

---

## 7. Skema Basis Data Relasional Tukar Tambah (MySQL Table & Model Eloquent)

Seluruh nama tabel, kolom, relasi, dan tipe enum menggunakan **100% Bahasa Inggris murni** sesuai pedoman `AGENTS.md`.

### 7.1 Definisi Tabel MySQL (DDL)

```sql
CREATE TABLE `trade_in_records` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sales_order_id` BIGINT UNSIGNED NOT NULL UNIQUE,
  `vehicle_brand` VARCHAR(100) NOT NULL,
  `vehicle_model` VARCHAR(100) NOT NULL,
  `manufacture_year` INT NOT NULL,
  `odometer_reading` INT NOT NULL,
  `license_plate` VARCHAR(20) NOT NULL,
  `overall_condition` VARCHAR(100) NOT NULL,
  `inspection_report` TEXT NULL,
  `appraised_value` DECIMAL(15, 2) NOT NULL,
  `status` ENUM('PENDING_INSPECTION', 'APPRAISED', 'ACCEPTED', 'REJECTED') NOT NULL DEFAULT 'PENDING_INSPECTION',
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_trade_in_sales_order` FOREIGN KEY (`sales_order_id`) REFERENCES `sales_orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 7.2 Model Eloquent (`app/Models/TradeInRecord.php`)

```php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Model Catatan Penilaian Tukar Tambah (Trade-In Record).
 */
class TradeInRecord extends Model
{
    use HasFactory;

    protected $table = 'trade_in_records';

    protected $fillable = [
        'sales_order_id',
        'vehicle_brand',
        'vehicle_model',
        'manufacture_year',
        'odometer_reading',
        'license_plate',
        'overall_condition',
        'inspection_report',
        'appraised_value',
        'status',
    ];

    protected $casts = [
        'manufacture_year' => 'integer',
        'odometer_reading' => 'integer',
        'appraised_value' => 'decimal:2',
    ];

    public function salesOrder(): BelongsTo
    {
        return $this->belongsTo(SalesOrder::class, 'sales_order_id');
    }
}
```

---

## 8. Implementasi Controller & Mutasi Transaksi Atomik (TradeInController)

Backend controller `App\Http\Controllers\Api\TradeInController` mengelola siklus operasional tukar tambah:
- `index(Request $request)`: Mengambil daftar berkas appraisal dengan relasi lengkap ke pesanan mobil baru (`salesOrder.customer`, `salesOrder.vehicle`).
- `show(int $id)`: Mengambil rincian lembar taksiran unit.
- `recordAppraisal(Request $request)`: Mendaftarkan hasil inspeksi lapangan mobil bekas dan mencatat status `APPRAISED`.
- `approve(Request $request, int $id)`: Mengeksekusi keputusan persetujuan manajer di dalam transaksi database atomik `DB::transaction()` dengan pessimistic locking `lockForUpdate()`.

---

## 9. Katalog Lengkap Endpoint REST API Backend Modul Tukar Tambah (Laravel Routes)

Seluruh rute API didefinisikan dalam `routes/api.php` dan dilindungi oleh autentikasi Sanctum:

| Metode | URL Endpoint | Autentikasi / Guard | Deskripsi & Fungsi Operasional |
| :--- | :--- | :--- | :--- |
| `GET`  | `/api/trade-in` | Sanctum Auth | Mengambil daftar pengajuan tukar tambah mobil bekas (filter status). |
| `GET`  | `/api/trade-in/{id}` | Sanctum Auth | Mengambil detail lembar penilaian appraisal, data mobil, dan SPK terkait. |
| `POST` | `/api/trade-in/appraise` | Sanctum Auth | Mendaftarkan hasil taksiran kondisi fisik & nilai penawaran mobil lama. |
| `PATCH`| `/api/trade-in/{id}/approve` | Sales Manager, Admin | Menyetujui/menolak taksiran harga dan memotong tagihan SPK secara atomik. |

---

## 10. Spesifikasi Tampilan Antarmuka Pengguna (React 19 & Modal Appraisals)

Antarmuka dibangun dengan **React 19**, **Tailwind CSS**, dan **shadcn UI** terintegrasi pada `resources/js/pages/dashboard/FinanceManagementPage.tsx` tab `tradeIn`:

### 10.1 Tabel Antrean Taksiran Tukar Tambah
- Menampilkan data SPK mobil baru, identitas mobil lama (Merek, Model, Tahun, Nopol, Odometer), nilai taksiran rupiah, dan lencana status (`PENDING_INSPECTION`, `APPRAISED`, `ACCEPTED`, `REJECTED`).
- Tombol aksi utama: `[ + Taksir Mobil Bekas ]` untuk mendaftarkan appraisal baru.

### 10.2 Modal Dialogs Interaktif
1. **`CreateTradeInModal.tsx`:**  
   Formulir input hasil inspeksi fisik lapangan. Staf memilih nomor SPK aktif yang belum memiliki trade-in, mengisi data teknis kendaraan lama, dan memasukkan nilai taksiran harga beli.
2. **`ApproveTradeInModal.tsx`:**  
   Dialog persetujuan Manajer Penjualan. Menampilkan ringkasan kondisi kendaraan dan kalkulasi dampak pengurangan tagihan SPK sebelum manajer memutuskan *Setuju (Approve)* atau *Tolak (Reject)*.

---

## 11. Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   MATRIKS PEMISAHAN WEWENANG TUKAR TAMBAH (RBAC)                      │
├──────────────────────────────┬──────────┬──────────┬──────────┬──────────┬─────────────┤
│ TINDAKAN OPERASIONAL         │  SALES   │INSPECTOR │SALES_MGR │ FINANCE  │ ADMIN/MGMT  │
├──────────────────────────────┼──────────┼──────────┼──────────┼──────────┼─────────────┤
│ Daftarkan Permintaan Trade-In│    ✅    │    ❌    │    ✅    │    ❌    │     ✅      │
│ Input Lembar Appraisal Fisik │    ❌    │    ✅    │    ✅    │    ❌    │     ✅      │
│ Setujui Nilai Taksiran Final │    ❌    │    ❌    │    ✅    │    ❌    │     ✅      │
│ Pemotongan Saldo Tagihan SPK │❌(Otomatis)│❌(Otomatis)│❌(Otomatis)│    ✅    │     ✅      │
│ Intake Mobil ke Stok Modul 01│    ❌    │    ✅    │    ✅    │    ❌    │     ✅      │
└──────────────────────────────┴──────────┴──────────┴──────────┴──────────┴─────────────┘
```

---

## 12. Keterhubungan Lintas Modul (Jembatan dari Modul 02, 04 ke Modul 01 & 05)

Modul Tukar Tambah merupakan jembatan pengikat antara transaksi penjualan mobil baru dengan pasokan inventaris mobil bekas:
1. **Dari Modul 02 (CRM):** Menampung prospek yang menyatakan ingin tukar tambah saat negosiasi awal.
2. **Terikat Kuat dengan Modul 04 (Sales Order / SPK):** Mengaitkan satu ID SPK unik (`sales_order_id`) dengan satu taksiran mobil lama, dan memotong total tagihan SPK secara otomatis (`trade_in_allowance`).
3. **Mengalir ke Modul 01 (Inventaris):** Mobil lama konsumen langsung diterbitkan tiket pengadaan inbound (`VehicleInboundProcurement` channel `USED_TRADE_IN`) untuk direkondisi dan dijual kembali.
4. **Terhubung dengan Modul 05 (Kasir & Finansial):** Memperbarui saldo sisa pelunasan kasir dan mencatat nilai perolehan aset modal showroom.

---

## 13. Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)

| Butir Spesifikasi Proposal Akademik (`docs/Kelompok 1 - AutoMobil.pdf`) | Status Implementasi Nyata (AutoMobil IMS Fullstack Laravel) |
| :--- | :--- |
| **Bab 2.3.2 & 3.2:** Fitur penjualan dan fasilitas tukar tambah armada mobil. | **TERPENUHI LENGKAP & DIEKSPANSI:** Diimplementasikan melalui `TradeInController`, model `TradeInRecord`, tabel MySQL `trade_in_records`, dan modal interaktif React 19. |
| **Bab 1.5:** Wewenang peran *Sales*, *Inspector*, dan *Sales Manager*. | **TERPENUHI LENGKAP:** Pemisahan tegas antara penginputan permintaan, inspeksi teknis lapangan, dan wewenang persetujuan nominal oleh Manajer. |
| **Peningkatan Rekayasa Bisnis Nyata:** Rekonsiliasi Otomatis Saldo SPK & Inbound Sourcing Modul 01. | **TERIMPLEMENTASI PENUH:** Nilai taksiran secara atomik memotong `total_order_price` pada SPK dan unit lama otomatis disalurkan ke pipeline pengadaan mobil bekas. |

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 06 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), Deden (Database Lead), dan Surya (Security Architect).*
