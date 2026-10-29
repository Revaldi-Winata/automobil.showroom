# DOKUMEN AUDIT KAPABILITAS SISTEM, BACKEND LOGIC & REGISTER ENDPOINT/API
## AutoMobil – Integrated Dealer Management System (IMS)

> **Status Dokumen:** Master Reference & Source of Truth Logika Sistem, Backend, Database, dan API  
> **Versi Dokumen:** 1.0.0  
> **Tanggal Rilis:** Oktober 2026  
> **Tujuan Dokumen:** Konsolidasi komprehensif seluruh logika bisnis, skema entitas database, invariant transaksi ACID, otorisasi RBAC, dan katalog 55+ endpoint REST API backend NestJS untuk landasan evaluasi dan perancangan ulang arsitektur UI/UX Frontend.

---

## DAFTAR ISI
1. [Ringkasan Eksekutif & Cakupan Domain Dealer](#1-ringkasan-eksekutif--cakupan-domain-dealer)
2. [Matriks Peran Pengguna & Otorisasi Hak Akses (RBAC)](#2-matriks-peran-pengguna--otorisasi-hak-akses-rbac)
3. [Arsitektur Basis Data, Relasi & Entitas (MySQL via Prisma)](#3-arsitektur-basis-data-relasi--entitas-mysql-via-prisma)
4. [Logika Bisnis Kritis & Invariant Transaksional (ACID)](#4-logika-bisnis-kritis--invariant-transaksional-acid)
5. [Katalog Lengkap Endpoint & API Backend (15 Modul Controller)](#5-katalog-lengkap-endpoint--api-backend-15-modul-controller)
6. [15 Laporan Operasional Terpadu & Telemetri Eksekutif](#6-15-laporan-operasional-terpadu--telemetri-eksekutif)
7. [Logika Alur Notifikasi & Peristiwa Lintas Peran (Event-Driven Notification)](#7-logika-alur-notifikasi--peristiwa-lintas-peran-event-driven-notification)
8. [Matriks Komparasi & Analisis Kesenjangan (Backend Riil vs Antarmuka Frontend)](#8-matriks-komparasi--analisis-kesenjangan-backend-riil-vs-antarmuka-frontend)
9. [Rekomendasi Strategis Perancangan Antarmuka (Next Steps UI/UX)](#9-rekomendasi-strategis-perancangan-antarmuka-next-steps-uiux)

---

## 1. Ringkasan Eksekutif & Cakupan Domain Dealer

AutoMobil Integrated Dealer Management System (IMS) adalah ekosistem perangkat lunak terintegrasi yang dirancang untuk mengelola seluruh siklus operasional dealer otomotif modern, mulai dari etalase digital publik hingga administrasi purna jual di bengkel resmi. 

Sistem mengintegrasikan 11 domain operasional vertikal ke dalam arsitektur backend berbasis **NestJS** yang terhubung secara ACID ke basis data relasional **MySQL** via **Prisma ORM**, didukung oleh asisten cerdas **Google Gemini 1.5 Flash**:

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                                 AUTOMOBIL DEALER ECOSYSTEM                              │
├────────────────────────────┬───────────────────────────────┬────────────────────────────┤
│     SHOWROOM & SALES       │       COMMERCIAL & FINANCE    │    WORKSHOP & AFTERSALES   │
│  • Manajemen Inventaris    │  • Kasir & Multi-Pembayaran   │  • Work Order Servis       │
│  • Uji Kendara Test Drive  │  • Simulasi & Leasing Fin     │  • Stok Suku Cadang        │
│  • CRM Leads & Follow-up   │  • Trade-In (Tukar Tambah)    │  • BASTK & Serah Terima    │
│  • SPK & Booking Fee       │  • Persetujuan Diskon Manager │  • Garansi & Reminder Serv │
└────────────────────────────┴───────────────────────────────┴────────────────────────────┘
                               │                ▲
                               ▼                │
     ┌───────────────────────────────────────────────────────┐
     │          AI ASSISTANT (Gemini 1.5 Flash)              │
     │  Tanya-jawab unit, komparasi spesifikasi, read-only   │
     └───────────────────────────────────────────────────────┘
```

---

## 2. Matriks Peran Pengguna & Otorisasi Hak Akses (RBAC)

Sistem memberlakukan otentikasi berbasis **Stateless JWT Bearer Token** dengan pengamanan ganda via `JwtAuthGuard` dan `RolesGuard`. Terdapat 8 peran pengguna terdefinisi pada enum `UserRole`:

| Peran (`UserRole`) | Deskripsi Tanggung Jawab Operasional |
| :--- | :--- |
| **`CUSTOMER`** | Pelanggan showroom: melihat katalog publik, mengajukan booking, test drive, dan simulasi leasing. |
| **`SALES`** | Konsultan penjualan: menindaklanjuti leads CRM, mendampingi test drive, menerbitkan SPK/quotation. |
| **`SALES_MANAGER`** | Pimpinan penjualan: supervisi pipeline sales, persetujuan diskon > Rp 5.000.000, alokasi armada. |
| **`INVENTORY_STAFF`**| Staf logistik & gudang: input unit mobil masuk, master data brand/model/varian, audit fisik unit. |
| **`FINANCE_STAFF`** | Kasir & keuangan: verifikasi bukti transfer/kas masuk, penagihan invoice, pelunasan SPK, refund dana. |
| **`WORKSHOP_STAFF`**| Teknisi & mekanik servis: pembukaan Work Order servis berkala, pencatatan suku cadang, mutasi part. |
| **`MANAGEMENT`** | Direksi & pemilik dealer: akses read-only menyeluruh ke dashboard telemetri, KPI eksekutif, dan ekspor 15 laporan. |
| **`ADMIN`** | Administrator sistem: kontrol penuh atas manajemen akun karyawan, konfigurasi dealer, dan bypass audit. |

### Matriks Otorisasi Modul:
| Modul Domain | CUSTOMER | SALES | SALES_MGR | INVENTORY | FINANCE | WORKSHOP | MGMT | ADMIN |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Autentikasi & Profil Sendiri** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Manajemen Pengguna Internal** | - | - | Lihat Sales | - | - | - | - | ✓ Penuh |
| **Katalog Mobil (Read)** | ✓ Publik | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Mutasi Unit & Master Data Mobil** | - | - | - | ✓ Penuh | - | - | - | ✓ |
| **CRM Leads & Pipeline Sales** | - | ✓ Milik Sendiri | ✓ Tim Penuh | - | - | - | ✓ Read | ✓ |
| **Pemesanan Test Drive (Create)** | ✓ | ✓ | ✓ | - | - | - | - | ✓ |
| **Penyelesaian & Audit Test Drive** | - | ✓ | ✓ | - | - | - | ✓ Read | ✓ |
| **Booking Armada & Kunci Unit** | ✓ | ✓ | ✓ | - | - | - | ✓ Read | ✓ |
| **Penerbitan Quotation & SPK** | - | ✓ <=5jt | ✓ Approve | - | - | - | ✓ Read | ✓ |
| **Kasir, Pembayaran & Refund** | - | - | - | - | ✓ Penuh | - | ✓ Read | ✓ |
| **Simulasi Finansial & Leasing** | ✓ Hitung | ✓ Ajukan | ✓ Approve | - | ✓ Verifikasi | - | ✓ Read | ✓ |
| **Penilaian Trade-In (Tukar Tambah)**| - | ✓ Draft | ✓ Approve | - | ✓ Nilai Offset | - | ✓ Read | ✓ |
| **Work Order Servis & Mekanik** | - | Buat WO | Buat WO | - | - | ✓ Penuh | ✓ Read | ✓ |
| **Katalog Suku Cadang & Stok** | - | - | - | ✓ Stock Adj | - | ✓ Pakai Part | ✓ Read | ✓ |
| **Serah Terima Unit (BASTK) & Garansi**| - | ✓ | ✓ | ✓ | - | ✓ Servis Garansi| ✓ Read | ✓ |
| **15 Laporan Operasional & KPI** | - | Sebagian | ✓ | ✓ Stok | ✓ Keuangan | ✓ Servis | ✓ Penuh | ✓ Penuh |
| **AI Assistant (Gemini)** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

---

## 3. Arsitektur Basis Data, Relasi & Entitas (MySQL via Prisma)

Basis data mengusung struktur normalisasi tingkat tinggi (3NF) dengan integritas referensial kuat. Terdapat **27 model tabel entitas** dan **19 enum** terintegrasi:

```mermaid
erDiagram
    USER ||--o{ CUSTOMER : "has profile"
    USER ||--o{ LEAD : "assigned_sales"
    USER ||--o{ TEST_DRIVE : "handled_by"
    USER ||--o{ SALES_ORDER : "salesperson"
    USER ||--o{ WORK_ORDER : "assigned_mechanic"
    
    BRAND ||--o{ VEHICLE_MODEL : "makes"
    VEHICLE_MODEL ||--o{ VEHICLE_VARIANT : "has"
    VEHICLE_VARIANT ||--o{ VEHICLE : "instantiates"
    VEHICLE ||--o{ VEHICLE_PHOTO : "galleries"
    VEHICLE ||--o{ VEHICLE_STATUS_HISTORY : "tracks"
    
    CUSTOMER ||--o{ BOOKING : "places"
    CUSTOMER ||--o{ TEST_DRIVE : "books"
    CUSTOMER ||--o{ SALES_ORDER : "buys"
    CUSTOMER ||--o{ WORK_ORDER : "requests"
    
    VEHICLE ||--o{ BOOKING : "locked_in"
    VEHICLE ||--o{ SALES_ORDER : "sold_as"
    VEHICLE ||--o{ WORK_ORDER : "serviced"
    VEHICLE ||--o| VEHICLE_HANDOVER : "handed_over"
    VEHICLE ||--o{ WARRANTY : "covered_by"
    
    SALES_ORDER ||--o{ PAYMENT : "settled_via"
    SALES_ORDER ||--o| FINANCING_APPLICATION : "leased_through"
    SALES_ORDER ||--o| TRADE_IN_RECORD : "deducted_by"
    
    WORK_ORDER ||--o{ WORK_ORDER_PART : "consumes"
    SPARE_PART ||--o{ WORK_ORDER_PART : "supplied_to"
    SPARE_PART_CATEGORY ||--o{ SPARE_PART : "classifies"
    SPARE_PART ||--o{ SPARE_PART_STOCK_HISTORY : "audits"
```

### 3.1 Daftar Model Tabel Entitas:
1. **`User`**: Akun pengguna, kredensial password hash (bcrypt), role, dan status aktif.
2. **`Customer`**: Data induk pelanggan, NIK, alamat domisili, nomor HP, pekerjaan.
3. **`Brand`**: Master produsen mobil (Toyota, Honda, Mitsubishi, Hyundai, BMW, Mercedes-Benz, dll).
4. **`VehicleModel`**: Model seri (Avanza, Innova, CR-V, Pajero Sport, Ioniq 5).
5. **`VehicleVariant`**: Varian spesifikasi mesin, kapasitas CC, tipe transmisi, dan harga OTR acuan.
6. **`Vehicle`**: Unit fisik mobil di showroom beridentitas unik Nomor Rangka (VIN), Nomor Mesin, warna, tahun produksi, jarak tempuh (mileage), dan status fisik.
7. **`VehiclePhoto`**: Galeri visual unit mobil dengan status foto utama (`isPrimary`).
8. **`VehicleStatusHistory`**: Rekam jejak audit perubahan status unit fisik mobil.
9. **`Inquiry`**: Formulir pertanyaan atau minat masuk dari website showroom publik.
10. **`Lead`**: Prospek CRM dengan skor probabilitas, tahapan funnel, dan sales penanggung jawab.
11. **`LeadFollowUp`**: Log catatan interaksi sales (telepon, WhatsApp, visit showroom).
12. **`TestDrive`**: Reservasi jadwal uji kendara dengan verifikasi nomor SIM A dan slot waktu armada.
13. **`Quotation`**: Surat penawaran harga dengan kalkulasi diskon, PPN, dan opsi asuransi.
14. **`Booking`**: Reservasi penguncian unit mobil dengan setoran tanda jadi (*booking fee*).
15. **`SalesOrder`**: Surat Pesanan Kendaraan (SPK) sah berkekuatan hukum perdata penjualan.
16. **`Payment`**: Catatan transaksi kasir (Booking Fee, Uang Muka DP, Pelunasan Kas, Cicilan Leasing, Biaya Servis Bengkel).
17. **`FinancingApplication`**: Berkas pengajuan kredit pembiayaan ke lembaga leasing partner.
18. **`TradeInRecord`**: Berkas penilaian tukar tambah mobil bekas konsumen untuk pemotongan DP.
19. **`VehicleHandover`**: Berita Acara Serah Terima Kendaraan (BASTK) fisik dan surat-surat (STNK/BPKB).
20. **`Warranty`**: Polis garansi mesin, transmisi, atau baterai kendaraan.
21. **`ServiceReminder`**: Notifikasi jadwal servis berkala atau perpanjangan STNK.
22. **`WorkOrder`**: Surat Perintah Kerja (SPK) bengkel perbaikan/servis kendaraan.
23. **`WorkOrderPart`**: Alokasi konsumsi suku cadang pada suatu work order.
24. **`SparePartCategory`**: Klasifikasi kategori suku cadang (Fast Moving, Oli & Cairan, Busi, Pengereman, Mesin, Elektrikal).
25. **`SparePart`**: Master inventaris onderdil, kode SKU, harga jual, stok fisik, dan batas minimum stok aman.
26. **`SparePartStockHistory`**: Buku besar mutasi keluar-masuk suku cadang (Audit trail).
27. **`AiChatSession`**: Riwayat interaksi percakapan konsultasi mobil dengan Google Gemini AI.

### 3.2 Daftar Status Enum Kritis:
- **`VehicleStatus`**: `AVAILABLE` | `BOOKED` | `RESERVED` | `SOLD` | `SERVICE` | `TEST_DRIVE` | `ARCHIVED`
- **`LeadStatus`**: `NEW` | `CONTACTED` | `QUALIFIED` | `NEGOTIATION` | `WON` | `LOST`
- **`TestDriveStatus`**: `SCHEDULED` | `CONFIRMED` | `IN_PROGRESS` | `COMPLETED` | `CANCELLED` | `NO_SHOW`
- **`QuotationStatus`**: `DRAFT` | `PENDING_APPROVAL` | `APPROVED` | `SENT` | `REJECTED` | `EXPIRED`
- **`BookingStatus`**: `PENDING_PAYMENT` | `CONFIRMED` | `CONVERTED_TO_ORDER` | `CANCELLED` | `EXPIRED`
- **`SalesOrderStatus`**: `DRAFT` | `WAITING_DOWN_PAYMENT` | `DOWN_PAYMENT_PAID` | `WAITING_LEASING_APPROVAL` | `FULL_PAYMENT_SETTLED` | `READY_FOR_DELIVERY` | `DELIVERED` | `CANCELLED`
- **`PaymentType`**: `BOOKING_FEE` | `DOWN_PAYMENT` | `FULL_PAYMENT` | `INSTALLMENT` | `WORKSHOP_SERVICE` | `REFUND`
- **`PaymentStatus`**: `PENDING` | `VERIFIED` | `REJECTED` | `REFUNDED`
- **`FinancingStatus`**: `DRAFT` | `SUBMITTED` | `SURVEY_SCHEDULED` | `APPROVED` | `REJECTED` | `CANCELLED`
- **`TradeInStatus`**: `REQUESTED` | `INSPECTED` | `APPRAISED` | `APPROVED` | `REJECTED` | `APPLIED_TO_ORDER`
- **`WorkOrderStatus`**: `SCHEDULED` | `IN_BAY` | `WAITING_PARTS` | `TESTING` | `COMPLETED` | `INVOICED` | `CANCELLED`

---

## 4. Logika Bisnis Kritis & Invariant Transaksional (ACID)

Sistem memberlakukan aturan integritas mutlak (invariants) yang dijamin melalui transaksi database `prisma.$transaction`:

### Invariant 1: Penguncian Unit Mobil Saat Booking (TC-INV-01 & TC-INV-02)
- **Aturan:** Unit mobil hanya sah dipesan jika `vehicle.status === 'AVAILABLE'`.
- **Eksekusi Atomik:**
  1. Validasi status kendaraan `AVAILABLE`.
  2. Buat record `Booking` dengan status `CONFIRMED` dan pembayaran `PENDING`.
  3. Perbarui `vehicle.status` menjadi `RESERVED`.
  4. Catat riwayat audit ke tabel `VehicleStatusHistory`.
- **Konsekuensi:** Jika dua sales mencoba memesan unit yang sama pada milidetik yang sama, transaksi kedua dipastikan gagal dengan `ConflictException('VEHICLE_NOT_AVAILABLE')`.

### Invariant 2: Penjadwalan Armada Test Drive & Buffer Waktu (TC-DRV-01)
- **Aturan:** Armada test drive harus memiliki status `AVAILABLE`, konsumen wajib melampirkan nomor SIM A yang sah, dan wajib terdapat jeda operasional (*buffer*) minimal **2 jam** antara dua sesi pada armada yang sama.
- **Eksekusi:** Sistem memeriksa rentang `[startTime - 2h, endTime + 2h]` terhadap tabel `TestDrive`. Jika terjadi tumpang tindih (*overlap*), sistem melempar `BadRequestException('TEST_DRIVE_SLOT_CONFLICT')`.

### Invariant 3: Otoritas Ambang Batas Diskon SPK (TC-FIN-01)
- **Aturan:** Sales Representative hanya berhak memberikan diskon harga maksimal **Rp 5.000.000**.
- **Eksekusi:** Jika nominal diskon pada quotation atau SPK melebihi Rp 5.000.000, sistem secara otomatis memaksa status quotation menjadi `PENDING_APPROVAL`. Penjualan tidak dapat dikonversi menjadi SPK sebelum mendapatkan persetujuan eksplisit dari akun `SALES_MANAGER` via endpoint `/api/sales/quotations/:id/approve`.

### Invariant 4: Pengurangan Suku Cadang Bengkel Secara Atomik (TC-WKS-01 & TC-WKS-02)
- **Aturan:** Penyelesaian perbaikan mobil (*Work Order*) memotong stok fisik suku cadang secara otomatis.
- **Eksekusi Atomik:**
  1. Cek ketersediaan kuantitas stok di tabel `SparePart`.
  2. Jika kuantitas fisik `<` kebutuhan teknisi, transaksi di-rollback secara penuh dengan `ConflictException('INSUFFICIENT_SPARE_PART_STOCK')`.
  3. Potong stok `SparePart.stockQuantity`.
  4. Catat riwayat pengeluaran ke `SparePartStockHistory` (`movementType: 'OUT'`).
  5. Jika sisa stok berada pada atau di bawah `minStockThreshold`, sistem memicu flag peringatan stok menipis (*low stock alert*).

### Invariant 5: Pembayaran & Rekonsiliasi Kasir
- **Aturan:** Perubahan status transaksi SPK menjadi `DOWN_PAYMENT_PAID` atau `FULL_PAYMENT_SETTLED` hanya terjadi jika staf kasir (`FINANCE_STAFF` / `ADMIN`) telah memverifikasi bukti bayar via `/api/payments/:id/verify`.
- **Refund Invariant:** Dana yang berhak di-refund hanya transaksi yang telah terverifikasi, dan akan membatalkan status SPK serta mengembalikan status unit kendaraan dari `RESERVED` kembali menjadi `AVAILABLE`.

### Invariant 6: AI Assistant Gemini Read-Only (TC-AI-01 s/d TC-AI-03)
- **Aturan:** Asisten kecerdasan buatan Google Gemini 1.5 Flash beroperasi secara strictly **READ-ONLY**.
- **Batasan:** AI dilarang keras melakukan manipulasi data, dilarang menyetujui diskon, dilarang mengubah status inventaris, dan dilarang membocorkan margin laba/harga dasar dealer (*dealer invoice cost*).

---

## 5. Katalog Lengkap Endpoint & API Backend (15 Modul Controller)

Berikut adalah rekapitulasi 55+ endpoint REST API yang telah beroperasi di backend NestJS (`http://localhost:3000/api`):

### 5.1 Modul 1: Autentikasi (`/api/auth`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Registrasi akun pelanggan baru (`fullName`, `email`, `password`, `phone`, `identityNumber`). |
| `POST` | `/api/auth/login` | Public | Autentikasi user seluruh role, mengembalikan `accessToken` (JWT) dan profil dasar. |
| `GET` | `/api/auth/me` | Authenticated | Mengambil profil user aktif saat ini, role, dan link entitas profil. |

### 5.2 Modul 2: Manajemen Pengguna (`/api/users`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | `ADMIN`, `SALES_MANAGER` | Menampilkan seluruh akun internal dealer dengan filter role, status, dan pagination. |
| `GET` | `/api/users/:id` | `ADMIN` | Detail akun staf tertentu. |
| `POST` | `/api/users` | `ADMIN` | Membuat akun karyawan baru (`email`, `password`, `fullName`, `phone`, `role`). |
| `PATCH` | `/api/users/:id` | `ADMIN` | Memperbarui role, status aktif/nonaktif, nomor kontak staf. |

### 5.3 Modul 3: Master Data Kendaraan (`/api`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/brands` | Public | Mendapatkan daftar merk pabrikan mobil yang aktif. |
| `POST` | `/api/brands` | `INVENTORY_STAFF`, `ADMIN` | Menambahkan merk mobil baru (`name`, `countryOfOrigin`, `logoUrl`). |
| `GET` | `/api/models` | Public | Mendapatkan daftar model kendaraan (bisa difilter per `brandId`). |
| `POST` | `/api/models` | `INVENTORY_STAFF`, `ADMIN` | Menambahkan seri model mobil baru. |
| `GET` | `/api/variants` | Public | Mendapatkan varian mobil (tipe transmisi, kapasitas cc, tahun, base price). |
| `POST` | `/api/variants` | `INVENTORY_STAFF`, `ADMIN` | Menambahkan spesifikasi varian mobil baru. |

### 5.4 Modul 4: Inventaris Fisik Mobil (`/api/vehicles`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/vehicles` | Public | Mengambil katalog mobil. Publik hanya melihat unit `AVAILABLE`. Internal bisa memfilter seluruh status. |
| `GET` | `/api/vehicles/:id` | Public | Detail lengkap unit fisik mobil, galeri foto, spesifikasi mesin, dan histori status. |
| `POST` | `/api/vehicles` | `INVENTORY_STAFF`, `ADMIN` | Menambahkan unit fisik mobil baru ke showroom (`vin`, `engineNumber`, `variantId`, `color`, `price`, dll). |
| `PATCH` | `/api/vehicles/:id/status`| `INVENTORY_STAFF`, `ADMIN` | Memperbarui status fisik unit mobil (`status`, `notes`). |

### 5.5 Modul 5: CRM Leads & Pelanggan (`/api/crm`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/crm/inquiries` | Public | Mengirim formulir pertanyaan / minat dari website showroom. |
| `POST` | `/api/crm/leads` | `SALES`, `SALES_MGR`, `ADMIN` | Menambahkan prospek prospektif baru ke funnel penjualan. |
| `GET` | `/api/crm/leads` | `SALES`, `SALES_MGR`, `ADMIN` | Menampilkan daftar lead CRM. Sales hanya melihat miliknya; Manager melihat seluruh tim. |
| `GET` | `/api/crm/pipeline-summary`| `SALES`, `SALES_MGR`, `ADMIN`| Ringkasan metrik funnel penjualan (New, Contacted, Qualified, Negotiation, Won, Lost). |
| `GET` | `/api/crm/leads/:id` | `SALES`, `SALES_MGR`, `ADMIN` | Detail prospek, skor prospek, dan histori catatan follow-up. |
| `PATCH` | `/api/crm/leads/:id/assign`| `SALES_MANAGER`, `ADMIN` | Mendelegasikan atau mengalihkan lead ke sales tertentu. |
| `PATCH` | `/api/crm/leads/:id/pipeline-status`| `SALES`, `SALES_MGR`, `ADMIN`| Memindahkan status pipeline prospek. |
| `POST` | `/api/crm/leads/:id/follow-ups`| `SALES`, `SALES_MGR`, `ADMIN`| Menambahkan catatan interaksi follow-up (Call, WhatsApp, In-Person Visit). |

### 5.6 Modul 6: Jadwal Uji Kendara (`/api/test-drives`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/test-drives` | `CUSTOMER`, `SALES`, `ADMIN` | Mengajukan booking jadwal uji kendara dengan verifikasi SIM A dan armada mobil. |
| `GET` | `/api/test-drives` | Authenticated Internal | Menampilkan antrean dan kalender sesi test drive dealer. |
| `GET` | `/api/test-drives/:id` | Authenticated Internal | Detail jadwal uji kendara, data pengemudi, dan armada mobil. |
| `PATCH` | `/api/test-drives/:id/status`| `SALES`, `SALES_MGR`, `ADMIN` | Mengonfirmasi atau membatalkan sesi test drive (`CONFIRMED`, `CANCELLED`). |
| `POST` | `/api/test-drives/:id/complete`| `SALES`, `SALES_MGR`, `ADMIN`| Menyelesaikan uji kendara, menginput jarak tempuh akhir, dan feedback konsumen. |

### 5.7 Modul 7: Penjualan, SPK & Booking (`/api/sales`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/sales/quotations` | `SALES`, `SALES_MGR`, `ADMIN` | Membuat surat penawaran harga. Otomatis pending jika diskon > Rp 5.000.000. |
| `PATCH` | `/api/sales/quotations/:id/approve`| `SALES_MANAGER`, `ADMIN` | Persetujuan manajerial atas diskon di atas batas wewenang sales. |
| `GET` | `/api/sales/quotations` | `SALES`, `SALES_MGR`, `ADMIN`, `MGMT`| Daftar penawaran harga dengan filter status dan sales. |
| `GET` | `/api/sales/quotations/:id` | `SALES`, `SALES_MGR`, `ADMIN`, `MGMT`| Detail surat penawaran harga. |
| `POST` | `/api/sales/bookings` | `CUSTOMER`, `SALES`, `SALES_MGR`, `ADMIN`| Mengunci unit kendaraan berstatus `AVAILABLE` dengan setoran booking fee. |
| `GET` | `/api/sales/bookings` | Authenticated Internal | Menampilkan riwayat dan daftar booking armada showroom. |
| `GET` | `/api/sales/bookings/:id` | Authenticated Internal | Detail pemesanan booking dan status pembayaran tanda jadi. |
| `POST` | `/api/sales/orders` | `SALES`, `SALES_MGR`, `ADMIN` | Menerbitkan Surat Pesanan Kendaraan (SPK) resmi dari quotation atau booking. |
| `GET` | `/api/sales/orders` | Authenticated Internal | Menampilkan daftar SPK aktif, status DP, dan status pelunasan. |
| `GET` | `/api/sales/orders/:id` | Authenticated Internal | Detail berkas SPK lengkap beserta data pembayaran, leasing, dan handover. |

### 5.8 Modul 8: Kasir & Pembayaran (`/api/payments`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/payments` | `CUSTOMER`, `FINANCE_STAFF`, `ADMIN`| Mencatat penerimaan uang / unggah bukti transfer pembayaran. |
| `GET` | `/api/payments/summary` | `FINANCE_STAFF`, `ADMIN`, `MGMT`| Rekapitulasi kas masuk hari ini, pembayaran pending, dan total volume transaksi. |
| `GET` | `/api/payments` | `FINANCE_STAFF`, `ADMIN`, `MGMT`| Daftar seluruh mutasi pembayaran kasir dengan filter tanggal dan status. |
| `GET` | `/api/payments/:id` | `FINANCE_STAFF`, `ADMIN`, `MGMT`| Detail transaksi pembayaran dan berkas bukti transfer. |
| `PATCH` | `/api/payments/:id/verify` | `FINANCE_STAFF`, `ADMIN` | Verifikasi kas masuk. Mengubah status pembayaran menjadi `VERIFIED` dan mengupdate SPK. |
| `POST` | `/api/payments/:id/refund` | `FINANCE_STAFF`, `ADMIN` | Memproses pengembalian dana transaksi yang telah disetujui. |

### 5.9 Modul 9: Simulasi & Aplikasi Pembiayaan Leasing (`/api/financing`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/financing/calculate-simulation`| Public / Authenticated | Menghitung simulasi kredit (OTR, DP %, tenor bulan, bunga tahunan, angsuran per bulan). |
| `POST` | `/api/financing/applications` | `SALES`, `FINANCE`, `CUSTOMER`, `ADMIN`| Mengajukan berkas aplikasi pembiayaan leasing kredit konsumen. |
| `GET` | `/api/financing/applications` | `SALES`, `FINANCE`, `SALES_MGR`, `ADMIN`| Menampilkan daftar pengajuan kredit pembiayaan ke leasing partner. |
| `GET` | `/api/financing/applications/:id` | Authenticated Internal | Detail pengajuan kredit, data pemohon, dan status survey leasing. |
| `PATCH` | `/api/financing/applications/:id/status`| `SALES_MGR`, `FINANCE`, `ADMIN`| Memperbarui status keputusan leasing (`APPROVED`, `REJECTED`). |

### 5.10 Modul 10: Penilaian Tukar Tambah Trade-In (`/api/trade-in`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/trade-in/appraise` | `SALES`, `SALES_MGR`, `ADMIN` | Menginput formulir inspeksi dan taksiran awal nilai mobil bekas konsumen. |
| `PATCH` | `/api/trade-in/:id/approve` | `SALES_MANAGER`, `ADMIN` | Persetujuan nilai taksiran final appraisal untuk dialokasikan sebagai pemotong DP SPK. |
| `GET` | `/api/trade-in` | `SALES`, `SALES_MGR`, `FINANCE`, `ADMIN`| Daftar berkas trade-in dan rekam status taksirannya. |
| `GET` | `/api/trade-in/:id` | Authenticated Internal | Detail lembar inspeksi fisik kondisi kendaraan trade-in. |

### 5.11 Modul 11: Bengkel & Work Order Servis (`/api/workshop`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/workshop/summary` | `WORKSHOP_STAFF`, `ADMIN`, `MGMT`| Ringkasan antrean bengkel, unit sedang dikerjakan di bay servis, dan utilisasi mekanik. |
| `GET` | `/api/workshop/mechanics` | `WORKSHOP_STAFF`, `ADMIN` | Daftar nama teknisi mekanik beserta beban pekerjaan aktif masing-masing. |
| `POST` | `/api/workshop/work-orders` | `WORKSHOP_STAFF`, `SALES`, `ADMIN`| Membuka Surat Perintah Kerja (SPK Servis) baru untuk mobil konsumen. |
| `GET` | `/api/workshop/work-orders` | `WORKSHOP_STAFF`, `ADMIN`, `MGMT`| Daftar seluruh SPK servis bengkel aktif dan selesai. |
| `GET` | `/api/workshop/work-orders/:id`| `WORKSHOP_STAFF`, `ADMIN`, `MGMT`| Detail pekerjaan bengkel, diagnosa keluhan, dan rincian suku cadang. |
| `POST` | `/api/workshop/work-orders/:id/parts`| `WORKSHOP_STAFF`, `ADMIN`| Menambahkan alokasi suku cadang ke dalam pekerjaan servis. |
| `PATCH` | `/api/workshop/work-orders/:id/start`| `WORKSHOP_STAFF`, `ADMIN`| Mengubah status pengerjaan unit menjadi masuk bay servis (`IN_BAY`). |
| `PATCH` | `/api/workshop/work-orders/:id/complete`| `WORKSHOP_STAFF`, `ADMIN`| Menyelesaikan servis secara atomik: potong kuantitas stok part & terbitkan tagihan. |
| `PATCH` | `/api/workshop/work-orders/:id/cancel`| `WORKSHOP_STAFF`, `ADMIN`| Membatalkan work order servis bengkel. |

### 5.12 Modul 12: Manajemen Suku Cadang & Gudang (`/api/spare-parts`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/spare-parts/categories` | Authenticated Internal | Menampilkan kategori master onderdil. |
| `POST` | `/api/spare-parts/categories` | `WORKSHOP_STAFF`, `INVENTORY`, `ADMIN`| Menambahkan kategori onderdil baru. |
| `GET` | `/api/spare-parts/alerts/low-stock`| Authenticated Internal | Mengambil daftar part yang kuantitas stoknya berada pada/di bawah batas minimum aman. |
| `GET` | `/api/spare-parts/histories` | Authenticated Internal | Buku besar rekam mutasi keluar-masuk stok suku cadang. |
| `GET` | `/api/spare-parts` | Authenticated Internal | Katalog seluruh master suku cadang, harga jual, dan stok saat ini. |
| `GET` | `/api/spare-parts/:id` | Authenticated Internal | Detail spesifik suku cadang tertentu. |
| `POST` | `/api/spare-parts` | `WORKSHOP_STAFF`, `INVENTORY`, `ADMIN`| Mendaftarkan SKU suku cadang baru ke sistem dealer. |
| `POST` | `/api/spare-parts/:id/adjust-stock`| `WORKSHOP_STAFF`, `INVENTORY`, `ADMIN`| Penyesuaian stok opname manual (Restock atau Koreksi Fisik). |

### 5.13 Modul 13: Purna Jual, BASTK Serah Terima & Garansi (`/api/after-sales`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/after-sales/summary` | Authenticated Internal | Rekapitulasi serah terima mobil bulan ini, garansi aktif, dan reminder jatuh tempo. |
| `POST` | `/api/after-sales/handovers` | `SALES`, `INVENTORY`, `ADMIN` | Membuat dokumen BASTK pengiriman mobil baru ke alamat konsumen. |
| `GET` | `/api/after-sales/handovers` | Authenticated Internal | Daftar berkas serah terima unit kendaraan. |
| `GET` | `/api/after-sales/handovers/:id`| Authenticated Internal | Detail BASTK, checklist kelengkapan surat, plat sementara, dan buku servis. |
| `PATCH` | `/api/after-sales/handovers/:id/complete`| `SALES`, `INVENTORY`, `ADMIN`| Finalisasi serah terima unit: mobil berstatus `DELIVERED`, aktifkan polis garansi resmi. |
| `GET` | `/api/after-sales/warranties`| Authenticated Internal | Daftar polis garansi armada mobil konsumen yang aktif dan kedaluwarsa. |
| `GET` | `/api/after-sales/warranties/:id`| Authenticated Internal | Detail cakupan polis garansi kendaraan tertentu. |
| `GET` | `/api/after-sales/reminders` | Authenticated Internal | Daftar pengingat servis berkala (1.000 KM, 10.000 KM) atau perpanjangan STNK. |
| `POST` | `/api/after-sales/reminders` | `WORKSHOP_STAFF`, `SALES`, `ADMIN`| Menjadwalkan pengingat servis baru bagi konsumen. |
| `PATCH` | `/api/after-sales/reminders/:id/send`| `WORKSHOP_STAFF`, `SALES`, `ADMIN`| Menandai reminder telah terkirim ke WhatsApp/Email konsumen. |

### 5.14 Modul 14: Kecerdasan Buatan AI Dealer (`/api/ai`)
| Metode | Endpoint Path | Hak Akses (Role) | Deskripsi & Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/chat` | Public / Authenticated | Konsultasi interaktif seputar stok unit showroom dengan Google Gemini 1.5 Flash. |
| `POST` | `/api/ai/compare` | Public / Authenticated | Komparasi teknis head-to-head 2 atau lebih unit mobil showroom secara komprehensif. |
| `GET` | `/api/ai/sessions/:id` | Authenticated | Mengambil rekam jejak sesi percakapan konsultasi sebelumnya. |

---

## 6. 15 Laporan Operasional Terpadu & Telemetri Eksekutif

Modul Laporan (`/api/reports/*`) menyediakan 15 dataset analisis operasional terintegrasi yang dapat diekspor langsung ke berkas CSV:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        15 MASTER OPERATIONAL REPORTS REGISTRY                          │
├────┬─────────────────────────────┬───────────────────────────┬─────────────────────────┤
│ NO │ ENDPOINT PATH               │ NAMA LAPORAN              │ ROLE PENGGUNA RESMI     │
├────┼─────────────────────────────┼───────────────────────────┼─────────────────────────┤
│ 1  │ /api/reports/sales          │ Transaksi Penjualan Unit  │ Admin, Mgmt, Sales Mgr, │
│    │                             │                           │ Finance Staff           │
│ 2  │ /api/reports/sales-perform  │ Kinerja Tenaga Penjual    │ Admin, Mgmt, Sales Mgr  │
│ 3  │ /api/reports/sales-pipeline │ Funnel Pipeline CRM       │ Admin, Mgmt, Sales Mgr, │
│    │                             │                           │ Sales Rep               │
│ 4  │ /api/reports/inventory      │ Stok & Perputaran Unit    │ Admin, Mgmt, Inventory, │
│    │                             │                           │ Sales Mgr, Sales        │
│ 5  │ /api/reports/customers      │ Segmentasi Pelanggan      │ Admin, Mgmt, Sales Mgr, │
│    │                             │                           │ Sales                   │
│ 6  │ /api/reports/inquiries      │ Minat & Pertanyaan Masuk  │ Admin, Mgmt, Sales Mgr, │
│    │                             │                           │ Sales                   │
│ 7  │ /api/reports/test-drives    │ Pelaksanaan Uji Kendara   │ Admin, Mgmt, Sales Mgr, │
│    │                             │                           │ Sales                   │
│ 8  │ /api/reports/bookings       │ Pesanan & Booking Fee     │ Admin, Mgmt, Sales Mgr, │
│    │                             │                           │ Finance, Sales          │
│ 9  │ /api/reports/financing      │ Pembiayaan Leasing Kredit │ Admin, Mgmt, Finance,   │
│    │                             │                           │ Sales Mgr               │
│ 10 │ /api/reports/trade-in       │ Tukar Tambah & Penilaian  │ Admin, Mgmt, Sales Mgr, │
│    │                             │                           │ Sales                   │
│ 11 │ /api/reports/payments       │ Mutasi Pembayaran & Kas   │ Admin, Mgmt, Finance    │
│ 12 │ /api/reports/revenue        │ Konsolidasi Pendapatan    │ Admin, Mgmt, Finance    │
│    │                             │ (Showroom vs Bengkel)     │                         │
│ 13 │ /api/reports/after-sales    │ Purna Jual, BASTK & Polis │ Admin, Mgmt, Sales Mgr, │
│    │                             │                           │ Workshop, Inventory     │
│ 14 │ /api/reports/workshop       │ Produktivitas Servis      │ Admin, Mgmt, Workshop   │
│ 15 │ /api/reports/spare-parts    │ Perputaran Suku Cadang    │ Admin, Mgmt, Workshop,  │
│    │                             │                           │ Inventory Staff         │
├────┴─────────────────────────────┴───────────────────────────┴─────────────────────────┤
│ EKSPOR CSV: GET /api/reports/export/:reportType?startDate=...&endDate=...               │
│ TELEMETRI:  GET /api/reports/kpi (Ringkasan Real-time KPI Eksekutif Dealer)            │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. Logika Alur Notifikasi & Peristiwa Lintas Peran (Event-Driven Notification)

Sistem pesan & notifikasi di AutoMobil dirancang mengikuti pola *role-targeted business events*. Peristiwa yang terjadi di satu bagian dealer secara otomatis disalurkan ke peran yang relevan:

```mermaid
sequenceDiagram
    autonumber
    actor C as Pelanggan / Sales
    participant S as Backend Sistem
    actor K as Kasir (Finance)
    actor M as Sales Manager
    actor W as Bengkel (Workshop)
    
    Note over C,S: 1. Pelanggan Mengunggah Bukti Bayar DP
    C->>S: POST /api/payments (DP Rp 50 Juta)
    S-->>K: Notifikasi Kasir: "Verifikasi Kas Masuk DP Unit X"
    
    Note over K,S: 2. Kasir Memverifikasi Pembayaran
    K->>S: PATCH /api/payments/:id/verify
    S-->>C: Notifikasi Pelanggan/Sales: "Pembayaran DP Terverifikasi, SPK Aktif"
    
    Note over C,S: 3. Sales Mengajukan Diskon Khusus Rp 8 Juta
    C->>S: POST /api/sales/quotations (Diskon > Rp 5 Juta)
    S-->>M: Notifikasi Manager: "Persetujuan Diskon Diperlukan (#QUO-081)"
    
    Note over W,S: 4. Stok Filter Oli Kurang dari Batas Minimum
    W->>S: PATCH /api/workshop/work-orders/:id/complete
    S-->>W: Notifikasi Bengkel & Logistik: "Peringatan Stok Suku Cadang Minimum"
```

### Invariant Notifikasi:
1. **Tidak Ada Fitur Delete:** Pesan notifikasi berperan sebagai riwayat audit transaksi dealer. Tidak ada tombol hapus pesan baik bagi user biasa maupun role Admin; pesan hanya dapat berstatus dibaca (`read: true`).
2. **Metadata Transaksi Melekat:** Setiap notifikasi membawa referensi lengkap dokumen (`referenceNo`), identitas akun pemicu (`accountId`, `accountName`), modul sumber (`sourceModule`), serta tautan langsung ke detail dokumen transaksi.

---

## 8. Matriks Komparasi & Analisis Kesenjangan (Backend Riil vs Antarmuka Frontend)

Tabel berikut membandingkan ketersediaan fungsionalitas antara backend yang telah dibangun dengan implementasi menu/layar antarmuka pengguna pada frontend saat ini:

| Domain Fungsional | Ketersediaan Backend API | Kondisi Antarmuka Frontend Saat Ini | Analisis Kesenjangan (Gap) & Temuan |
| :--- | :---: | :---: | :--- |
| **Katalog Showroom & Unit** | **100% Lengkap** (CRUD, Varian, Foto, Status) | Terimplementasi sebagian | Halaman detail unit sudah ada, namun integrasi filter dinamis backend dan input varian baru masih minim. |
| **Pemesanan Test Drive** | **100% Lengkap** (Cek buffer 2 jam, SIM A) | Terimplementasi sebagian | Form booking uji kendara ada, tetapi visualisasi kalender antrean dan audit SIM A belum optimal. |
| **CRM Leads & Sales Pipeline** | **100% Lengkap** (Funnel Kanban, Follow-up) | Terimplementasi sebagian | Tampilan kanban board ada, namun aksi drag-and-drop dan riwayat log follow-up belum tersambung utuh ke API. |
| **Quotation & Ambang Diskon** | **100% Lengkap** (Logic diskon > 5jt) | Belum ada UI khusus | Pengajuan quotation dan tombol persetujuan diskon manager belum memiliki layar antarmuka khusus. |
| **Booking Fee & SPK Showroom** | **100% Lengkap** (ACID Transaction lock) | Terimplementasi sebagian | Modal dialog booking ada, tetapi halaman detail berkas SPK komprehensif belum tersedia. |
| **Kasir & Manajemen Pembayaran** | **100% Lengkap** (Verifikasi, Refund, Rekap) | Belum ada UI kasir lengkap | Kasir belum memiliki antarmuka verifikasi bukti transfer yang terdedikasi untuk rekonsiliasi kas. |
| **Simulasi & Pengajuan Leasing** | **100% Lengkap** (Kalkulasi bunga, aplikasi) | Kalkulator ada | Form kalkulator sederhana ada di publik, tetapi portal manajemen pengajuan berkas leasing staf belum ada. |
| **Penilaian Tukar Tambah (Trade-In)**| **100% Lengkap** (Form inspeksi & approval) | Belum ada UI khusus | Alur input taksiran mobil bekas dan persetujuan nilai tukar tambah belum memiliki layar tersendiri. |
| **Bengkel Servis & Work Order** | **100% Lengkap** (Alokasi part, mulai bay) | Belum ada UI bengkel lengkap| Antarmuka mekanik untuk melihat antrean bay servis dan input suku cadang yang terpakai belum tersedia. |
| **Gudang Suku Cadang & Stok** | **100% Lengkap** (Buku besar, restock alert) | Belum ada UI khusus | Belum ada layar monitoring stok minimum suku cadang dan formulir penyesuaian stok opname. |
| **Serah Terima BASTK & Garansi** | **100% Lengkap** (BASTK checklist, polis) | Belum ada UI khusus | Belum ada formulir serah terima kendaraan dan kartu pemantauan garansi pelanggan. |
| **15 Laporan Operasional & Ekspor** | **100% Lengkap** (15 API endpoints + CSV) | Halaman statis/dummy | Layar `Pusat Laporan & KPI` sudah memiliki kerangka tab, tetapi sebagian data tabel masih belum me-render endpoint API riil. |
| **Pusat Pesan & Notifikasi** | **100% Lengkap** (Navigasi full-page, audit) | **100% Selesai & Modern** | Telah dirapikan, bebas redundansi, dan memiliki indikator aktif. |
| **AI Assistant (Gemini Flash)** | **100% Lengkap** (Chat & Compare API) | Terimplementasi widget | Floating chat widget telah tersedia dan terhubung ke backend. |

---

## 9. Rekomendasi Strategis Perancangan Antarmuka (Next Steps UI/UX)

Berdasarkan inventarisasi kapabilitas backend di atas, tahap evaluasi dan perancangan UI/UX selanjutnya direkomendasikan berfokus pada:

1. **Rasionalisasi Struktur Menu Sidebar Berbasis Peran:**
   - Menyederhanakan hierarki menu agar staf hanya melihat menu yang relevan dengan tugas hariannya (misal: Kasir fokus pada Kasir & Pembayaran; Mekanik fokus pada Work Order Bengkel; Sales fokus pada Leads, Test Drive, dan SPK).
2. **Dashboard Overview yang Kontekstual & Fungsional:**
   - Mengganti cockpit dummy lama dengan summary widget yang langsung mengambil data dari endpoint ringkasan riil (`/api/reports/kpi`, `/api/payments/summary`, `/api/workshop/summary`, `/api/crm/pipeline-summary`).
3. **Pembangunan Layar Transaksi Kunci yang Masih Absen:**
   - **Antarmuka Kasir Dealer**: Meja verifikasi penerimaan pembayaran dan bukti transfer.
   - **Konsol Approval Manager**: Halaman persetujuan diskon penawaran SPK dan taksiran trade-in.
   - **Work Order & Suku Cadang**: Antarmuka bay servis teknisi mekanik.
   - **Layar Serah Terima BASTK**: Checklist serah terima fisik unit mobil ke konsumen.
4. **Penyambungan Penuh 15 Laporan Operasional:**
   - Menghubungkan seluruh tab pada menu `Pusat Laporan & KPI` langsung ke 15 endpoint controller backend serta tombol unduh ekspor CSV resmi.

---
*Dokumen ini disusun sebagai acuan kerja formal Tim Pengembang AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead) & Tim Arsitektur Sistem.*

