# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 05: KASIR, PEMBAYARAN & REKONSILIASI FINANSIAL
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/05_FINANCE_CASHIER_AND_PAYMENTS.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Revisi Terakhir:** November 2026 – Versi 3.1 (Fullstack Laravel 11/12 Monolith Migration, Eloquent Schema, Multi-Leasing Pipeline & Invariant TC-FIN-01 Reconciliation Engine)  
> **Target Environment:** Localhost Windows Development (MySQL `autodealer_laravel_db`, Laravel 11/12, PHP 8.5, Vite + React 19, Tailwind CSS, shadcn UI)  
> **Cakupan Bisnis:** Verifikasi Kas Masuk Kasir Independen (1 Rekening Giro Dealer), Penerbitan Kwitansi Pembayaran Sah, Pipeline Pengajuan & Pencairan Kredit Multi-Leasing, Manajemen Pengembalian Dana (Refund), dan Rekonsiliasi Otomatis Saldo Tagihan SPK/Bengkel.  
> **Aktor & Peran Terlibat:** Staf Kasir & Keuangan (`FINANCE`), Manajer Keuangan (`FINANCE_MANAGER`), Staf Penjualan (`SALES`), Manajer Penjualan (`SALES_MANAGER`), dan Administrator Sistem (`ADMIN`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Transparansi Arus Kas, Pencegahan Kebocoran & Integritas Finansial](#1-filosofi-bisnis-transparansi-arus-kas-pencegahan-kebocoran--integritas-finansial)
2. [Hierarki Struktur Menu & Antarmuka Dashboard Keuangan (Laravel Monolith Architecture)](#2-hierarki-struktur-menu--antarmuka-dashboard-keuangan-laravel-monolith-architecture)
3. [Alur Verifikasi Kas Masuk: 1 Rekening Giro Utama Showroom (Tanpa Payment Gateway)](#3-alur-verifikasi-kas-masuk-1-rekening-giro-utama-showroom-tanpa-payment-gateway)
4. [Tata Kelola Pencairan Kredit Leasing (PO to Cash Disbursement Pipeline)](#4-tata-kelola-pencairan-kredit-leasing-po-to-cash-disbursement-pipeline)
5. [Mekanisme Pembaruan Saldo Tagihan & Transisi Status Lunas (Atomic Settlement)](#5-mekanisme-pembaruan-saldo-tagihan--transisi-status-lunas-atomic-settlement)
6. [Tata Kelola Pengembalian Dana Transaksi (Refund Policy & Verification)](#6-tata-kelola-pengembalian-dana-transaksi-refund-policy--verification)
7. [Skema Basis Data Relasional Finansial (3 Tabel MySQL & Arsitektur Eloquent)](#7-skema-basis-data-relasional-finansial-3-tabel-mysql--arsitektur-eloquent)
8. [Implementasi Service Domain Finansial (PaymentTransactionService & FinancingService)](#8-implementasi-service-domain-finansial-paymenttransactionservice--financingservice)
9. [Katalog Lengkap Endpoint REST API Backend Modul Finansial (Laravel Routes)](#9-katalog-lengkap-endpoint-rest-api-backend-modul-finansial-laravel-routes)
10. [Spesifikasi Tampilan Antarmuka Pengguna (React 19 & Modal Wizards)](#10-spesifikasi-tampilan-antarmuka-pengguna-react-19--modal-wizards)
11. [Matriks Pemisahan Wewenang Finansial (Financial Internal Controls)](#11-matriks-pemisahan-wewenang-finansial-financial-internal-controls)
12. [Keterhubungan Lintas Modul (Linkage to 01, 04, 06, 07 & 10)](#12-keterhubungan-lintas-modul-linkage-to-01-04-06-07--10)
13. [Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)](#13-audit-keselarasan-terhadap-dokumen-acuan-proposal-akademik-vs-implementasi-nyata)

---

## 1. Filosofi Bisnis: Transparansi Arus Kas, Pencegahan Kebocoran & Integritas Finansial

Di **Modul 01**, showroom menyimpan aset armada mobil bernilai miliaran rupiah, dan di **Modul 04**, tim sales menerbitkan kesepakatan Surat Pesanan Kendaraan (SPK).

Namun, sebuah dealer mobil dapat mengalami risiko likuiditas fatal jika **arus kas (*cashflow*) tidak terkelola secara ketat dan transparan**:
1. **Pemisahan Wewenang Kasir (*Strict Cashier Separation*):**  
   Staf sales dilarang keras menerima atau menyimpan uang tunai/transfer langsung dari pembeli ke rekening pribadi. Seluruh dana wajib ditransfer ke rekening giro resmi showroom dan diverifikasi secara independen oleh kasir keuangan (*fraud prevention*).
2. **Jaminan Piutang Lembaga Leasing (*Leasing Receivables Assurance*):**  
   Pada transaksi kredit, dealer bermitra dengan lembaga pembiayaan terkemuka (*BCA Finance, Mandiri Utama Finance, Adira Finance, dll.*). Modul Finansial melacak penerbitan surat komitmen *Purchase Order (PO)* dari leasing hingga dana pencairan pokok benar-benar masuk dan kliring di rekening giro dealer.
3. **Rekonsiliasi Otomatis Saldo Tagihan SPK:**  
   Setiap kali kasir memverifikasi pembayaran (baik tanda jadi, uang muka DP, pelunasan sisa, maupun pencairan leasing), sistem secara atomik memperbarui total terbayar (`total_paid_amount`) dan sisa tagihan (`outstanding_balance`) pada berkas SPK.

---

## 2. Hierarki Struktur Menu & Antarmuka Dashboard Keuangan (Laravel Monolith Architecture)

Navigasi modul keuangan dipusatkan pada URL `/dashboard/finance` dengan komponen utama `FinanceManagementPage.tsx` yang memuat 3 tab operasional terpadu:

```
[📂 KASIR & KEUANGAN] (Menu Sidebar Utama - DashboardLayout.tsx)
 │
 └── 🏦 Manajemen Keuangan & Kasir (/dashboard/finance)
           ↳ Controller : PaymentsController@index, show, store, verify, refund
                          FinancingController@getApplications, store, updateStatus, calculateSimulation
                          TradeInController@index, show, recordAppraisal, approve
           ↳ Komponen UI: resources/js/pages/dashboard/FinanceManagementPage.tsx
           │
           ├── 📥 Tab 1: Pembayaran & Kwitansi (?tab=payments)
           │         ↳ Verifikasi transfer dana konsumen (Booking Fee, DP, Pelunasan, Jasa Servis),
           │           rekonsiliasi mutasi bank, dan proses refund pengembalian dana.
           │
           ├── 🏢 Tab 2: Aplikasi Leasing     (?tab=financing)
           │         ↳ Pelacakan aplikasi kredit pembiayaan ke mitra leasing, persentase DP,
           │           tenor cicilan (12-60 bulan), status survei, hingga terbit PO pencairan.
           │
           └── 🚗 Tab 3: Taksiran Tukar Tambah (?tab=tradeIn)
                     ↳ Meja kerja inspeksi taksiran nilai mobil lama (Trade-in Appraisal)
                       sebagai pengurang tagihan SPK dan saluran pengadaan unit bekas.
```

---

## 3. Alur Verifikasi Kas Masuk: 1 Rekening Giro Utama Showroom (Tanpa Payment Gateway)

Sesuai kebijakan efisiensi dan mitigasi biaya pemrosesan transaksi tinggi, transaksi jual beli mobil di AutoMobil IMS **TIDAK MENGGUNAKAN PAYMENT GATEWAY PIHAK KETIGA**:

```mermaid
flowchart TD
    A["Konsumen Transfer Dana via m-Banking / ATM / RTGS"] --> B["Rekening Tunggal Resmi Dealer:\nBANK BCA GIRO SHOWROOM\nNo. Rek: 888-091-2345 a/n PT AutoMobil Jaya Makmur"]
    B --> C["Sales Unggah Nomor Referensi / Bukti Transfer di Modul 04 SPK"]
    C --> D["Transaksi Tercatat di Antrean Kasir (Status: PENDING_VERIFICATION)"]
    D --> E["Kasir Buka Internet Banking BCA Dealer & Cek Rekening Koran"]
    E --> F{"Apakah Dana Kliring & Nominal Cocok?"}
    F -->|Cocok / Valid| G["Kasir Klik [ VERIFIKASI PEMBAYARAN ]\nStatus Berubah VERIFIED"]
    F -->|Tidak Cocok / Belum Masuk| H["Kasir Klik [ TOLAK / REJECT ]\nCatatan Penolakan Terkirim ke Sales"]
    G --> I["Sistem Atomik Update Saldo Tagihan SPK / Work Order:\n• Jika Booking Fee: Status Unit Tetap Terkunci RESERVED\n• Jika Saldo = 0: Status Berubah Menjadi PAID (Lunas)"]
```

---

## 4. Tata Kelola Pencairan Kredit Leasing (PO to Cash Disbursement Pipeline)

Pada transaksi kredit kendaraan, modul finansial mengelola siklus hidup aplikasi pembiayaan melalui tabel `financing_applications`:

```mermaid
stateDiagram-v2
    [*] --> SUBMITTED : Sales Input Aplikasi Kredit & Lembaga Leasing Pilihan
    
    SUBMITTED --> SURVEY_IN_PROGRESS : Tim Surveyor Leasing Menghubungi & Survei Lapangan
    
    SURVEY_IN_PROGRESS --> APPROVED : Analisis Kredit Disetujui (PO Leasing Terbit)
    SURVEY_IN_PROGRESS --> REJECTED : Analisis Kredit Ditolak (DP Kurang / BI Checking Buruk)
    
    APPROVED --> DISBURSED : Leasing Mentransfer Dana Pokok Pembiayaan ke Bank Dealer
    
    DISBURSED --> SETTLED : Kasir Verifikasi Penerimaan Dana ➔ Transaksi Finansial Lunas 100%
    
    REJECTED --> [*] : Pembeli Dapat Ganti Leasing atau Beralih ke Tunai
    SETTLED --> [*]
```

---

## 5. Mekanisme Pembaruan Saldo Tagihan & Transisi Status Lunas (Atomic Settlement)

Ketika kasir memverifikasi pembayaran (`PaymentsController@verify`), service `PaymentTransactionService::verifyPayment()` mengeksekusi perhitungan mutasi secara atomik di dalam database transaction:

```php
// Cuplikan App\Services\PaymentTransactionService::verifyPayment()
return DB::transaction(function () use ($id, $status, $verifier, $notes) {
    $payment = Payment::lockForUpdate()->findOrFail($id);

    $payment->update([
        'status' => $status,
        'verified_by_id' => $verifier->id,
    ]);

    // Jika pembayaran VERIFIED dan terhubung ke SalesOrder, hitung akumulasi
    if ($status === 'VERIFIED' && $payment->sales_order_id) {
        $order = SalesOrder::lockForUpdate()->find($payment->sales_order_id);
        if ($order) {
            $totalVerified = Payment::where('sales_order_id', $order->id)
                ->where('status', 'VERIFIED')
                ->sum('amount');

            $order->total_paid_amount = $totalVerified;
            $order->outstanding_balance = max(0, (float) $order->total_order_price - (float) $totalVerified);

            // Jika sisa saldo telah lunas 100%, transisikan status SPK ke PAID
            if ($order->outstanding_balance <= 0) {
                $order->status = 'PAID';
            }
            $order->save();
        }
    }

    // Catat log audit verifikasi finansial
    AuditLog::create([
        'user_id' => $verifier->id,
        'action' => 'VERIFY_PAYMENT',
        'module' => 'PAYMENTS',
        'record_id' => $payment->id,
        'payload' => json_encode(['status' => $status, 'notes' => $notes]),
        'ip_address' => request()->ip(),
    ]);

    return $payment->load(['salesOrder', 'workOrder', 'verifiedBy']);
});
```

---

## 6. Tata Kelola Pengembalian Dana Transaksi (Refund Policy & Verification)

Dalam kondisi tertentu di mana konsumen berhak menerima pengembalian dana (misal: pengajuan kredit ditolak oleh seluruh leasing rekanan dan perjanjian booking memuat klausul *refundable*):
1. Pengajuan refund dicatat melalui rute `POST /api/payments/{id}/refund`.
2. Pembayaran awal wajib berstatus `VERIFIED` untuk dapat direfund.
3. Kasir mengisi nominal refund (`refund_amount`), alasan pembatalan (`reason`), dan nomor rekening tujuan pengembalian.
4. Status pembayaran berubah menjadi `REFUNDED` dan tercatat dalam tabel audit trail `refunds`.

---

## 7. Skema Basis Data Relasional Finansial (3 Tabel MySQL & Arsitektur Eloquent)

Seluruh nama tabel, kolom, indeks, dan relasi menggunakan **100% Bahasa Inggris murni** sesuai pedoman `AGENTS.md`.

### 7.1 Definisi Tabel MySQL (DDL)

```sql
-- 1. Tabel Riwayat Transaksi Pembayaran (Payments)
CREATE TABLE `payments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `payment_number` VARCHAR(50) NOT NULL UNIQUE, -- PAY-YYYYMMDD-XXXX
  `sales_order_id` BIGINT UNSIGNED NULL,
  `work_order_id` BIGINT UNSIGNED NULL,
  `amount` DECIMAL(15, 2) NOT NULL,
  `payment_type` ENUM('BOOKING_FEE', 'DOWN_PAYMENT', 'SETTLEMENT', 'SERVICE_FEE') NOT NULL,
  `payment_method` ENUM('BANK_TRANSFER', 'CASH', 'DEBIT_CARD', 'CREDIT_CARD', 'LEASING_DISBURSEMENT') NOT NULL DEFAULT 'BANK_TRANSFER',
  `reference_proof` VARCHAR(255) NULL,         -- Nomor referensi / file bukti transfer
  `status` ENUM('PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'REFUNDED') NOT NULL DEFAULT 'PENDING_VERIFICATION',
  `paid_at` TIMESTAMP NOT NULL,
  `verified_by_id` BIGINT UNSIGNED NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_payments_sales_order` (`sales_order_id`),
  INDEX `idx_payments_work_order` (`work_order_id`),
  INDEX `idx_payments_status` (`status`),
  CONSTRAINT `fk_payments_sales_order` FOREIGN KEY (`sales_order_id`) REFERENCES `sales_orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_work_order` FOREIGN KEY (`work_order_id`) REFERENCES `work_orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_verified_by` FOREIGN KEY (`verified_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Catatan Pengembalian Dana (Refunds)
CREATE TABLE `refunds` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `payment_id` BIGINT UNSIGNED NOT NULL UNIQUE,
  `refund_amount` DECIMAL(15, 2) NOT NULL,
  `reason` TEXT NOT NULL,
  `processed_by_id` BIGINT UNSIGNED NOT NULL,
  `refunded_at` TIMESTAMP NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_refunds_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_refunds_processor` FOREIGN KEY (`processed_by_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Aplikasi Kredit Pembiayaan Leasing (Financing Applications)
CREATE TABLE `financing_applications` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sales_order_id` BIGINT UNSIGNED NOT NULL UNIQUE,
  `leasing_provider_name` VARCHAR(100) NOT NULL, -- e.g. BCA Finance, Mandiri Utama Finance
  `down_payment` DECIMAL(15, 2) NOT NULL,
  `financed_amount` DECIMAL(15, 2) NOT NULL,
  `tenor_months` INT NOT NULL,                   -- 12, 24, 36, 48, 60 bulan
  `annual_interest_rate` DECIMAL(5, 2) NOT NULL, -- Suku bunga tahunan (%)
  `estimated_monthly_cost` DECIMAL(15, 2) NOT NULL,
  `status` ENUM('SUBMITTED', 'SURVEY_IN_PROGRESS', 'APPROVED', 'REJECTED', 'DISBURSED') NOT NULL DEFAULT 'SUBMITTED',
  `approval_notes` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_financing_status` (`status`),
  CONSTRAINT `fk_financing_sales_order` FOREIGN KEY (`sales_order_id`) REFERENCES `sales_orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 8. Implementasi Service Domain Finansial (PaymentTransactionService & FinancingService)

### 8.1 PaymentTransactionService (`app/Services/PaymentTransactionService.php`)
- `recordPayment(array $data, User $currentUser)`: Menerbitkan pembayaran baru dengan status `PENDING_VERIFICATION` dan kode unik `PAY-YYYYMMDD-XXXX`.
- `verifyPayment(int $id, string $status, User $verifier, ?string $notes)`: Memverifikasi bukti transfer kas, menghitung akumulasi total bayar pada SPK/Work Order secara atomik, dan menyesuaikan saldo sisa tagihan.
- `refundPayment(int $paymentId, array $data, User $currentUser)`: Memproses pengembalian dana, memvalidasi status awal, dan mencatat entitas `Refund`.

### 8.2 FinancingAndDiscountService (`app/Services/FinancingAndDiscountService.php`)
- `calculateSimulation(array $params)`: Menghitung uang muka nominal, total pokok pinjaman, bunga flat/efektif, dan angsuran per bulan berdasarkan tenor 12 s/d 60 bulan.
- `createQuotation(array $data, User $currentUser)`: Menegakkan Invariant `TC-FIN-01` terkait batas diskon Rp 5.000.000.

---

## 9. Katalog Lengkap Endpoint REST API Backend Modul Finansial (Laravel Routes)

Seluruh rute API didefinisikan dalam `routes/api.php` dan ditangani oleh `PaymentsController` dan `FinancingController`:

| Metode | URL Endpoint | Autentikasi / Guard | Deskripsi & Fungsi Operasional |
| :--- | :--- | :--- | :--- |
| `GET`  | `/api/payments` | Sanctum Auth | Mengambil daftar transaksi pembayaran masuk (filter status, order ID, dll). |
| `GET`  | `/api/payments/summary` | Sanctum Auth | Ringkasan telemetri keuangan (total omset, kas masuk, piutang tertunggak). |
| `GET`  | `/api/payments/{id}` | Sanctum Auth | Mengambil rincian pembayaran, verifikator kasir, dan berkas SPK terkait. |
| `POST` | `/api/payments` | Sanctum Auth | Mendaftarkan setoran pembayaran baru (Booking Fee, DP, Pelunasan). |
| `PATCH`| `/api/payments/{id}/verify` | Finance, Admin | Memverifikasi pembayaran kasir dan memperbarui saldo tagihan SPK secara atomik. |
| `POST` | `/api/payments/{id}/refund` | Finance, Admin | Memproses pengembalian dana (refund) untuk pembayaran terverifikasi. |
| `POST` | `/api/financing/calculate-simulation` | Public (Tanpa Login) | Kalkulasi instan simulasi angsuran kredit leasing untuk portal web publik. |
| `GET`  | `/api/financing/applications` | Sanctum Auth | Mengambil daftar pengajuan kredit pembiayaan ke lembaga leasing. |
| `GET`  | `/api/financing/applications/{id}` | Sanctum Auth | Mengambil rincian pengajuan kredit leasing dan histori penagihan. |
| `POST` | `/api/financing/applications` | Sanctum Auth | Mendaftarkan aplikasi kredit pembiayaan baru yang terhubung ke SPK. |
| `PATCH`| `/api/financing/applications/{id}/status` | Finance, Admin | Memperbarui status aplikasi leasing (APPROVED, REJECTED, DISBURSED). |

---

## 10. Spesifikasi Tampilan Antarmuka Pengguna (React 19 & Modal Wizards)

Antarmuka dibangun dengan **React 19**, **TanStack Query**, dan **shadcn UI** pada komponen `resources/js/pages/dashboard/FinanceManagementPage.tsx`:

### 10.1 Ringkasan KPI Finansial Showroom (Top Metric Cards)
- **Total Volume Penjualan:** Akumulasi nilai bruto seluruh SPK aktif.
- **Kas Masuk Terverifikasi (*Total Received*):** Total dana riil yang telah kliring di rekening bank dealer.
- **Piutang Tertunggak (*Outstanding Balance*):** Sisa tagihan SPK yang menunggu pelunasan konsumen atau pencairan leasing.
- **Antrean Verifikasi Kasir:** Jumlah pembayaran berstatus `PENDING_VERIFICATION` yang menunggu tindakan kasir.

### 10.2 Manajemen Modal Dialog Kasir & Finansial
- **`RecordPaymentModal.tsx`:** Formulir input pembayaran oleh staf sales/kasir lengkap dengan pilihan tipe pembayaran dan nomor referensi transfer.
- **`VerifyPaymentModal.tsx`:** Dialog inspeksi kasir untuk mencocokkan mutasi bank, memberikan catatan, dan menyetujui transaksi.
- **`RefundModal.tsx`:** Dialog eksekusi pengembalian dana dengan konfirmasi alasan pembatalan.
- **`CreateFinancingModal.tsx`:** Formulir pengajuan kredit leasing yang mengaitkan SPK dengan bank pembiayaan pilihan.

---

## 11. Matriks Pemisahan Wewenang Finansial (Financial Internal Controls)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   MATRIKS PEMISAHAN WEWENANG MODUL KEUANGAN & KASIR                   │
├──────────────────────────────┬──────────┬──────────┬──────────┬──────────┬─────────────┤
│ TINDAKAN OPERASIONAL         │  SALES   │ FINANCE  │SALES_MGR │FINANCE_MGR│ ADMIN/MGMT │
├──────────────────────────────┼──────────┼──────────┼──────────┼──────────┼─────────────┤
│ Input Catatan Pembayaran Masuk│   ✅    │    ✅    │    ❌    │    ❌    │     ✅      │
│ Verifikasi Kas Masuk & Kwitans│   ❌    │    ✅    │    ❌    │    ✅    │     ✅      │
│ Ajukan Simulasi Kredit Leasing│   ✅    │    ✅    │    ✅    │    ✅    │     ✅      │
│ Update Status Pencairan PO    │   ❌    │    ✅    │    ❌    │    ✅    │     ✅      │
│ Eksekusi Pengembalian (Refund)│   ❌    │    ❌    │    ❌    │    ✅    │     ✅      │
│ Ubah Nomor Rekening Giro Dealer│  ❌    │    ❌    │    ❌    │ ❌ (DIREKSI)│ ✅(DIREKSI)│
└──────────────────────────────┴──────────┴──────────┴──────────┴──────────┴─────────────┘
```

---

## 12. Keterhubungan Lintas Modul (Linkage to 01, 04, 06, 07 & 10)

1. **Modul 01 (Inventaris):** Mencatat mutasi kas keluar saat unit dibeli dari pihak ketiga atau biaya rekondisi bengkel dibayarkan.
2. **Modul 04 (Sales Order / SPK):** Menyesuaikan `total_paid_amount` dan mentransisikan order menjadi `PAID` begitu saldo lunas.
3. **Modul 06 (Trade-In):** Mengintegrasikan taksiran harga tukar tambah mobil bekas sebagai pengurang tagihan uang muka.
4. **Modul 07 (Workshop):** Menerima pembayaran jasa pengerjaan dan suku cadang dari penyelesaian *Work Order*.
5. **Modul 10 (Laporan Eksekutif):** Menyuplai data realisasi pendapatan kas, piutang berjalan, dan rasio laba kotor unit (*unit gross profit margin*).

---

## 13. Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)

| Butir Spesifikasi Proposal Akademik (`docs/Kelompok 1 - AutoMobil.pdf`) | Status Implementasi Nyata (AutoMobil IMS Fullstack Laravel) |
| :--- | :--- |
| **Bab 2.3.4 & 3.4:** Modul keuangan mencakup manajemen pembayaran, verifikasi kasir, dan rekonsiliasi. | **TERPENUHI LENGKAP & DIEKSPANSI:** Diterapkan melalui `PaymentsController`, `FinancingController`, `PaymentTransactionService`, tabel `payments`, `refunds`, `financing_applications`, dan antarmuka `FinanceManagementPage.tsx`. |
| **Bab 1.5:** Wewenang peran pengguna *Finance*. | **TERPENUHI LENGKAP:** Kasir memiliki wewenang eksklusif dalam memverifikasi transfer bank, mencetak kwitansi sah, dan memvalidasi PO pencairan kredit leasing. |
| **Peningkatan Rekayasa Internal Control:** Penegakan Kebijakan 1 Rekening Giro Showroom & Transaksi Atomik. | **TERIMPLEMENTASI PENUH:** Perlindungan anti-fraud dengan isolasi mutasi rekening bank dealer dan penghitungan saldo tagihan SPK secara atomik (`lockForUpdate()`). |

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 05 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), Deden (Database Lead), dan Surya (Security Architect).*
