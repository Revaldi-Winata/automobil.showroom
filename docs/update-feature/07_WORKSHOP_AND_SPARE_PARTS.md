# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 07: BENGKEL, SERVIS & MANAJEMEN SUKU CADANG (WORKSHOP & SPARE PARTS)
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/07_WORKSHOP_AND_SPARE_PARTS.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Tanggal Rilis:** Oktober 2026 – Versi 1.0 (Work Order Atomik, Mutasi Suku Cadang, Rekondisi Internal Showroom, & Servis Rutin Konsumen)  
> **Aktor & Peran:** Service Advisor (`SERVICE_ADVISOR`), Kepala Mekanik / Teknisi (`MECHANIC`), Staf Gudang Suku Cadang (`PARTS_STAFF`), Kasir Bengkel (`FINANCE`), dan Pelanggan Servis (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Dua Sayap Bengkel Showroom (Internal Rekondisi vs Layanan Konsumen)](#1-filosofi-bisnis-dua-sayap-bengkel-showroom-internal-rekondisi-vs-layanan-konsumen)
2. [Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)](#2-hierarki-struktur-menu-sederhana--wajar-anti-over-engineering)
3. [Dua Jalur Perintah Kerja (Internal Showroom Work Order vs Eksternal Customer Service)](#3-dua-jalur-perintah-kerja-internal-showroom-work-order-vs-eksternal-customer-service)
4. [Siklus Hidup Perintah Kerja Bengkel (Work Order State Machine)](#4-siklus-hidup-perintah-kerja-bengkel-work-order-state-machine)
5. [Integritas Transaksi Atomik Suku Cadang (Invariants TC-WKS-01 & TC-WKS-02)](#5-integritas-transaksi-atomik-suku-cadang-invariants-tc-wks-01--tc-wks-02)
6. [Arsitektur Basis Data Relasional Bengkel & Spare Parts (MySQL / Prisma Schema)](#6-arsitektur-basis-data-relasional-bengkel--spare-parts-mysql--prisma-schema)
7. [Penjadwalan Servis Berkala & Alokasi Stall Servis (Service Bay Allocation)](#7-penjadwalan-servis-berkala--alokasi-stall-servis-service-bay-allocation)
8. [Struktur Faktur Biaya: Jasa Mekanik + Biaya Onderdil (Workshop Billing)](#8-struktur-faktur-biaya-jasa-mekanik--biaya-onderdil-workshop-billing)
9. [Katalog Lengkap Endpoint REST API Backend Modul Bengkel](#9-katalog-lengkap-endpoint-rest-api-backend-modul-bengkel)
10. [Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran Bengkel)](#10-matriks-pemisahan-wewenang-segregation-of-duties-lintas-peran-bengkel)
11. [Keterhubungan Lintas Modul (Linkage to 01, 04, 05, & 08)](#11-keterhubungan-lintas-modul-linkage-to-01-04-05--08)
12. [Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)](#12-audit-keselarasan-terhadap-dokumen-acuan-proposal-pdf-vs-rekayasa-sistem)

---

## 1. Filosofi Bisnis: Dua Sayap Bengkel Showroom (Internal Rekondisi vs Layanan Konsumen)

Pada ekosistem dealer terpadu, fasilitas bengkel (*workshop*) bukan sekadar tempat reparasi mobil rusak, melainkan memiliki **Dua Fungsi Strategis**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        DUA FUNGSI UTAMA BENGKEL SHOWROOM                               │
├──────────────────────────────────────────┬─────────────────────────────────────────────┤
│ 1. SAYAP INTERNAL (SALON & REKONDISI)    │ 2. SAYAP EKSTERNAL (LAYANAN PURNA JUAL)     │
├──────────────────────────────────────────┼─────────────────────────────────────────────┤
│ • Fokus: Mempersiapkan mobil dagangan     │ • Fokus: Melayani mobil konsumen yang telah │
│   showroom sebelum dipajang ke konsumen. │   dibeli di showroom (Modul 04).            │
│                                          │                                             │
│ • Pekerjaan:                             │ • Pekerjaan:                                │
│   - Poles bodi nano ceramic & salon debu │   - Servis berkala (1.000 KM, 10.000 KM)    │
│   - Perbaikan baret minor hasil inspeksi │   - Klaim servis gratis garansi resmi dealer│
│   - Ganti oli mesin & spooring/balancing │   - Penggantian suku cadang fast-moving     │
│                                          │                                             │
│ • Pembebanan Biaya:                      │ • Pembebanan Biaya:                         │
│   Beban biaya otomatis menambah HPP Modal│   Ditagihkan ke kasir konsumen tunai / klaim│
│   Beli mobil dagangan di Modul 01 & 05.  │   garansi subsidi purna jual dealer.        │
└──────────────────────────────────────────┴─────────────────────────────────────────────┘
```

---

## 2. Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)

Navigasi menu utama dirancang ringkas dengan nama **Bengkel & Servis** dan memuat **4 Submenu Terstruktur**:

```
[📂 BENGKEL & SERVIS] (Menu Navigasi Sidebar)
 │
 ├── 🛠️ 1. Perintah Kerja (WO)    (/dashboard/workshop/work-orders)
 │         ↳ Antrean Surat Perintah Kerja (SPK Bengkel): rekondisi internal mobil showroom
 │           maupun servis mobil konsumen, penugasan mekanik, dan monitoring durasi pengerjaan.
 │
 ├── 📅 2. Jadwal Servis          (/dashboard/workshop/appointments)
 │         ↳ Kalender booking servis berkala konsumen, pemilihan jam kedatangan, dan alokasi
 │           stall/bay mekanik agar tidak terjadi antrean menumpuk di bengkel.
 │
 ├── ⚙️ 3. Suku Cadang & Stok     (/dashboard/workshop/spare-parts)
 │         ↳ Manajemen inventaris onderdil (oli, filter, kampas rem, busi), pemotongan kuantitas
 │           stok otomatis saat WO selesai, dan peringatan batas minimum restock (*Safety Stock*).
 │
 └── 🧾 4. Faktur & Kasir Servis  (/dashboard/workshop/invoices)
           ↳ Rincian tagihan jasa montir + suku cadang yang digunakan, verifikasi pembayaran kasir,
           dan penerbitan riwayat servis digital (*Digital Service Record*).
```

---

## 3. Dua Jalur Perintah Kerja (Internal Showroom Work Order vs Eksternal Customer Service)

Sistem membedakan jenis Surat Perintah Kerja (*Work Order / WO*) berdasarkan tujuannya:

```mermaid
flowchart TD
    subgraph JALUR_1 ["JALUR 1: REKONDISI INTERNAL SHOWROOM"]
        A1["Hasil Inspeksi Fisik Modul 01:\nMobil Bekas Butuh Poles / Ganti Oli"] --> A2["Penerbitan WO Internal Otomatis\n(Status: INTERNAL_RECONDITIONING)"]
        A2 --> A3["Teknisi Kerjakan Poles & Ganti Part"]
        A3 --> A4["Biaya Jasa & Part Otomatis Menambah\nNilai Modal Beli Unit Mobil (HPP) di Modul 05!"]
    end

    subgraph JALUR_2 ["JALUR 2: SERVIS BERKALA KONSUMEN"]
        B1["Konsumen Datang Bawa Mobil / Booking Online"] --> B2["Service Advisor (SA) Terbitkan WO Servis\n(Status: CUSTOMER_REPAIR)"]
        B2 --> B3["Teknisi Eksekusi Servis Sesuai Keluhan"]
        B3 --> B4["Kasir Cetak Faktur Tagihan ke Konsumen\n(Atau Klaim Garansi Gratis Servis)"]
    end
```

---

## 4. Siklus Hidup Perintah Kerja Bengkel (Work Order State Machine)

Setiap pengerjaan bengkel dipantau melalui 5 tahapan transisi:

```mermaid
stateDiagram-v2
    [*] --> DRAFT_ESTIMATE : Service Advisor Input Keluhan & Estimasi Biaya
    
    DRAFT_ESTIMATE --> APPROVED : Pelanggan / Manajer Setuju Estimasi Pengerjaan
    
    APPROVED --> IN_PROGRESS : Mekanik Mulai Bekerja di Bay Servis (Stall)
    
    IN_PROGRESS --> QUALITY_CHECK : Pengerjaan Selesai, Kepala Bengkel Test Drive Akhir
    
    QUALITY_CHECK --> COMPLETED : QC Lolos! Kuantitas Suku Cadang Terpotong Atomik
    
    COMPLETED --> INVOICED : Faktur Terbit & Lunas di Kasir
    
    DRAFT_ESTIMATE --> CANCELLED : Pelanggan Batal Servis
    CANCELLED --> [*]
    INVOICED --> [*]
```

---

## 5. Integritas Transaksi Atomik Suku Cadang (Invariants TC-WKS-01 & TC-WKS-02)

Sebagai proteksi integritas inventaris fisik onderdil di gudang, sistem memberlakukan **Transaksi Atomik Wajib (`prisma.$transaction`)**:

```mermaid
sequenceDiagram
    autonumber
    actor M as Teknisi / Service Advisor
    participant API as Backend Controller (/workshop/work-orders/:id/complete)
    participant TX as Prisma Database Transaction
    participant PRT as Tabel SparePart
    participant WO as Tabel WorkOrder
    participant LOG as Tabel SparePartMutation
    
    M->>API: PATCH /work-orders/WO-045/complete
    API->>TX: Buka prisma.$transaction (ACID Isolation Boundary)
    
    loop Untuk Setiap Suku Cadang yang Dipakai (e.g. 4 Liter Oli Shell 5W-30)
        TX->>PRT: SELECT stockQuantity, minStockThreshold FROM SparePart WHERE id = partId FOR UPDATE
        
        alt Stok Gudang < Kuantitas yang Dibutuhkan
            PRT-->>TX: Stok Tersedia = 2 (Dibutuhkan 4)
            TX-->>API: ROLLBACK TRANSAKSI! Throw ConflictException ("INSUFFICIENT_SPARE_PART_STOCK")
            API-->>M: Tampilkan Toast Merah: "Gagal Selesai! Stok Oli di Gudang Tidak Cukup."
        else Stok Gudang Cukup
            TX->>PRT: UPDATE SparePart SET stockQuantity = stockQuantity - 4
            TX->>LOG: INSERT SparePartMutation (Type: USAGE_WORK_ORDER, Qty: -4)
            
            opt Jika Sisa Stok <= minStockThreshold
                TX-->>TX: Trigger Event: spare_part.low_stock_warning (Alert Restock Gudang)
            end
        end
    end
    
    TX->>WO: UPDATE WorkOrder SET status = 'COMPLETED', completedAt = NOW()
    TX-->>API: Transaksi Commit Berhasil 100%
    API-->>M: Tampilkan Toast Hijau: "Work Order Selesai! Stok Terpotong Akurat."
```

---

## 6. Arsitektur Basis Data Relasional Bengkel & Spare Parts (MySQL / Prisma Schema)

Berikut adalah skema tabel modul bengkel dalam Prisma ORM:

```prisma
// ==========================================
// MODUL 07: BENGKEL, SERVIS & SUKU CADANG
// ==========================================

enum WorkOrderType {
  INTERNAL_RECONDITIONING // Rekondisi unit dagangan showroom (Modul 01)
  CUSTOMER_REGULAR_SERVICE // Servis berkala konsumen (Ganti oli, tune up)
  CUSTOMER_HEAVY_REPAIR   // Turun mesin, perbaikan transmisi, cat bodi
  WARRANTY_CLAIM          // Klaim garansi gratis purna jual (Modul 08)
}

enum WorkOrderStatus {
  DRAFT_ESTIMATE          // Draf estimasi biaya awal
  APPROVED                // Disetujui untuk dikerjakan
  IN_PROGRESS             // Sedang dikerjakan teknisi di stall bay
  QUALITY_CHECK           // Uji jalan & inspeksi akhir kepala bengkel
  COMPLETED               // Pekerjaan tuntas & part terpotong atomik
  INVOICED                // Faktur kasir terbit & lunas
  CANCELLED               // Batal dikerjakan
}

enum SparePartCategory {
  LUBRICANT_OIL           // Oli mesin, oli gardan, minyak rem
  FAST_MOVING_FILTER      // Filter oli, filter udara, filter AC
  BRAKE_SYSTEM            // Kampas rem depan/belakang, piringan cakram
  IGNITION_ELECTRICAL     // Busi, aki, sekring, bohlam lampu
  SUSPENSION_TIRES        // Shockbreaker, ban, tie rod, bushing
  BODY_ACCESSORIES        // Wiper, kaca spion, detailing coating
}

enum PartMutationType {
  INITIAL_STOCK           // Stok awal migrasi
  PURCHASE_RECEIPT        // Kulakan pengadaan onderdil baru masuk
  USAGE_WORK_ORDER        // Terpakai pada pengerjaan Work Order
  RETURN_DAMAGE           // Retur rusak ke supplier
  AUDIT_CORRECTION        // Penyesuaian selisih stok opname
}

// 1. Data Induk Suku Cadang Gudang
model SparePart {
  id                      Int                 @id @default(autoincrement())
  partNumber              String              @unique @db.VarChar(50) // e.g. "PART-OIL-5W30-01"
  partName                String              @db.VarChar(150) // e.g. "Toyota Motor Oil Synthetic 5W-30 (1L)"
  category                SparePartCategory   @default(LUBRICANT_OIL)
  unitOfMeasure           String              @db.VarChar(20) // "LITER", "PCS", "SET", "BOTOL"
  
  // Nilai Finansial
  costPrice               Decimal             @db.Decimal(15, 2) // Modal beli kulakan gudang
  sellingPrice            Decimal             @db.Decimal(15, 2) // Harga jual ke konsumen
  
  // Kuantitas & Batas Restock (TC-WKS-02)
  stockQuantity           Int                 @default(0) // Kuantitas fisik di rak
  minStockThreshold       Int                 @default(5) // Batas minimum peringatan restock
  rackLocation            String?             @db.VarChar(50) // e.g. "RAK-B-04"
  
  // Relasi Riwayat
  workOrderItems          WorkOrderItem[]
  mutations               SparePartMutation[]
  
  createdAt               DateTime            @default(now())
  updatedAt               DateTime            @updatedAt

  @@index([partNumber])
  @@index([category])
}

// 2. Berkas Surat Perintah Kerja Bengkel (Work Order)
model WorkOrder {
  id                      Int                 @id @default(autoincrement())
  workOrderNumber         String              @unique @db.VarChar(50) // e.g. "WO-202610-0082"
  orderType               WorkOrderType       @default(CUSTOMER_REGULAR_SERVICE)
  status                  WorkOrderStatus     @default(DRAFT_ESTIMATE)
  
  // Tautan Mobil (Bisa Mobil Inventaris 01 atau Mobil Konsumen)
  vehicleId               Int?                // Terisi jika unit dagangan showroom (Internal Reconditioning)
  vehicle                 Vehicle?            @relation(fields: [vehicleId], references: [id])
  customerId              Int?                // Terisi jika mobil milik konsumen
  customer                Customer?           @relation(fields: [customerId], references: [id])
  customerVehiclePlate    String?             @db.VarChar(20) // Plat nomor mobil konsumen (e.g. "B 1982 KZZ")
  odometerReading         Int                 // KM saat mobil masuk bengkel
  
  // Penugasan Staf Bengkel
  serviceAdvisorId        Int
  serviceAdvisor          User                @relation("ServiceAdvisorOrders", fields: [serviceAdvisorId], references: [id])
  leadMechanicId          Int?
  leadMechanic            User?               @relation("LeadMechanicAssignments", fields: [leadMechanicId], references: [id])
  serviceBayNumber        String?             @db.VarChar(20) // e.g. "STALL-03"
  
  // Keluhan & Diagnosa
  customerComplaints      String              @db.Text // Keluhan konsumen (e.g. "Rem berdecit, AC kurang dingin")
  technicianDiagnosis     String?             @db.Text // Hasil cek teknisi
  
  // Komponen Biaya Finansial
  laborCostEstimate       Decimal             @default(0) @db.Decimal(15, 2) // Biaya jasa mekanik
  partsCostEstimate       Decimal             @default(0) @db.Decimal(15, 2) // Total biaya suku cadang
  totalInvoiceAmount      Decimal             @default(0) @db.Decimal(15, 2) // Total tagihan
  
  items                   WorkOrderItem[]
  
  startedAt               DateTime?
  completedAt             DateTime?
  createdAt               DateTime            @default(now())
  updatedAt               DateTime            @updatedAt

  @@index([workOrderNumber])
  @@index([status])
  @@index([serviceAdvisorId])
}

// 3. Rincian Suku Cadang yang Digunakan pada WO
model WorkOrderItem {
  id                      Int                 @id @default(autoincrement())
  workOrderId             Int
  workOrder               WorkOrder           @relation(fields: [workOrderId], references: [id], onDelete: Cascade)
  sparePartId             Int
  sparePart               SparePart           @relation(fields: [sparePartId], references: [id])
  
  quantityUsed            Int                 @default(1)
  unitPriceAtTime         Decimal             @db.Decimal(15, 2) // Harga part saat WO dibuat
  subtotal                Decimal             @db.Decimal(15, 2)

  @@index([workOrderId])
  @@index([sparePartId])
}

// 4. Riwayat Mutasi Suku Cadang (Audit Trail Logistik)
model SparePartMutation {
  id                      Int                 @id @default(autoincrement())
  sparePartId             Int
  sparePart               SparePart           @relation(fields: [sparePartId], references: [id])
  mutationType            PartMutationType
  quantityChange          Int                 // Nilai minus jika terpakai, plus jika kulakan
  resultingStock          Int                 // Sisa stok akhir setelah mutasi
  notes                   String?             @db.VarChar(255) // e.g. "Dipakai pada WO-202610-0082"
  performedByUserId       Int
  performedByUser         User                @relation(fields: [performedByUserId], references: [id])
  createdAt               DateTime            @default(now())

  @@index([sparePartId])
}
```

---

## 7. Penjadwalan Servis Berkala & Alokasi Stall Servis (Service Bay Allocation)

Bengkel dealer AutoMobil memiliki 6 fasilitas stall kerja fisik:
- `STALL-01 s/d STALL-03`: Stall Servis Cepat (*Express Maintenance* $\le 60$ menit: ganti oli, filter, rotasi ban).
- `STALL-04 & STALL-05`: Stall Perbaikan Berat (*Heavy Repair*: turun mesin, servis transmisi matik, perbaikan rem).
- `STALL-06`: Stall Salon & Detailing (*Poles Bodi Nano Ceramic, Interior Detailing*).

Sistem penjadwalan secara otomatis mencocokkan jenis keluhan konsumen dengan ketersediaan stall dan jam kosong mekanik, sehingga tidak terjadi penumpukan mobil di halaman parkir bengkel.

---

## 8. Struktur Faktur Biaya: Jasa Mekanik + Biaya Onderdil (Workshop Billing)

Faktur bengkel diterbitkan transparan dan memisahkan dengan jelas antara komponen jasa dan onderdil:

```text
================================================================================
FAKTUR BENGKEL RESMI AUTOMOBIL: INV-WKS-202610-0091
Pelanggan : Bpk. Hendra Gunawan | Mobil: Honda HR-V 2022 (Plat: B 1822 KZZ)
================================================================================
A. RINCIAN PENGGANTIAN SUKU CADANG (SPARE PARTS)
   1. Toyota Motor Oil Synthetic 5W-30 (4 Liter @ Rp 125.000) : Rp 500.000
   2. Filter Oli Asli Honda (1 Pcs)                           : Rp  55.000
   3. Filter Udara Kabin / AC (1 Pcs)                         : Rp 120.000
   -----------------------------------------------------------------------------
   SUBTOTAL SUKU CADANG                                       : Rp 675.000

B. BIAYA JASA MEKANIK (LABOR CHARGES)
   1. Jasa Servis Berkala Paket 20.000 KM                     : Rp 250.000
   2. Jasa Pembersihan Rem 4 Roda & Engine Degreaser          : Rp 150.000
   -----------------------------------------------------------------------------
   SUBTOTAL JASA MEKANIK                                      : Rp 400.000

TOTAL TAGIHAN BENGKEL                                         : Rp 1.075.000
(Status: LUNAS DI KASIR - PEMBAYARAN TRANSFER BCA GIRO DEALER)
================================================================================
```

---

## 9. Katalog Lengkap Endpoint REST API Backend Modul Bengkel

Seluruh endpoint pada backend NestJS dikelompokkan di bawah basis path `/api/workshop`:

| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/work-orders` | `SERVICE_ADVISOR`, `ADMIN` | Membuat Surat Perintah Kerja (WO) baru (Internal Showroom / Konsumen). |
| `GET` | `/work-orders` | Staf Bengkel, `ADMIN` | Daftar antrean WO dengan filter status (`IN_PROGRESS`, `QUALITY_CHECK`, dll). |
| `PATCH`| `/work-orders/:id/assign` | `SERVICE_ADVISOR`, `ADMIN` | Menugaskan mekanik dan nomor stall bay pengerjaan. |
| `POST` | `/work-orders/:id/parts` | `MECHANIC`, `PARTS_STAFF` | Menambahkan pemakaian suku cadang ke dalam rincian WO. |
| `PATCH`| `/work-orders/:id/complete`| `MECHANIC`, `ADMIN` | **Eksekusi Atomik:** Menyelesaikan WO, memotong stok gudang, & trigger alert restock. |
| `GET` | `/spare-parts` | Staf Bengkel, `ADMIN` | Katalog daftar onderdil, lokasi rak, sisa kuantitas, dan alert stok menipis. |
| `POST` | `/spare-parts` | `PARTS_STAFF`, `ADMIN` | Menambahkan master suku cadang baru atau kulakan barang masuk gudang. |
| `GET` | `/service-appointments` | Staf Bengkel, `ADMIN` | Jadwal kalender booking servis berkala konsumen showroom. |
| `POST` | `/service-appointments` | `CRM_ADMIN`, `SERVICE_ADVISOR`| Mendaftarkan janji temu servis berkala baru dari konsumen. |

---

## 10. Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran Bengkel)

| Tindakan Operasional Bengkel | Service Advisor (SA) | Teknisi / Mekanik | Staf Gudang Part | Kasir Bengkel (`FINANCE`) |
| :--- | :---: | :---: | :---: | :---: |
| **Penerimaan Mobil & Input Keluhan** | **Eksekutor Tunggal** | - | - | - |
| **Diagnosa & Eksekusi Pengerjaan** | Dampingi | **Eksekutor Utama** | - | - |
| **Pengambilan Suku Cadang di Gudang** | Input Permintaan | Ambil Fisik | **Validasi & Serah Part**| - |
| **Selesaikan WO & Mutasi Stok Atomik** | Supervisi | **Eksekutor Sistem** | Verifikasi Sisa | - |
| **Pengadaan & Kulakan Suku Cadang** | - | - | **Eksekutor Gudang** | Approval Biaya |
| **Penerimaan Pembayaran Faktur Servis**| Dilarang | Dilarang | Dilarang | **Otoritas Kasir** |

---

## 11. Keterhubungan Lintas Modul (Linkage to 01, 04, 05, & 08)

```mermaid
flowchart LR
    M1["MODUL 01: INVENTARIS\n(Mobil Bekas Butuh Poles/Servis)"] ==>|Terbitkan Internal WO| M7["MODUL 07: BENGKEL & SERVIS\n• Pengerjaan Rekondisi Bodi\n• Potong Stok Spare Part Atomik\n• Servis Rutin Konsumen Showroom"]
    
    M7 ==>|Biaya Rekondisi Menambah HPP Modal| M5["MODUL 05: KASIR & KEUANGAN\n(Pencatatan Biaya Modal & Kasir Servis)"]
    
    M4["MODUL 04: PENJUALAN SPK\n(Konsumen Beli Mobil)"] -.->|Dapat Kupon Servis Berkala| M7
    
    M7 ==>|Mencatat Riwayat Servis Digital| M8["MODUL 08: PURNA JUAL & GARANSI\n(Klaim Servis Garansi Resmi 3 Tahun)"]
```

---

## 12. Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)

1. **Selaras Penuh dengan Proposal PDF (`Kelompok 1 - AutoMobil.pdf`):**
   - Bab 2.3.5 & 3.5 proposal PDF menetapkan adanya modul *After-sales Service and Maintenance* dengan fungsi: *Workshop, work orders, mechanic assignment, spare parts inventory, and service booking*.
   - Bab 1.5 proposal PDF menetapkan keberadaan peran *Service Advisor*, *Mechanic*, dan *Parts Staff*.
2. **Ekstraksi Rekayasa Sistem Nyata Kita:**
   - Proposal PDF hanya memuat penyebutan teks umum. Rekayasa sistem kita menjabarkannya menjadi **Arsitektur Bengkel Modern Terintegrasi**: **Dua Sayap Pengerjaan (Rekondisi Internal Showroom vs Servis Konsumen)**, **Transaksi Atomik Pemotongan Stok Suku Cadang (Invariant `TC-WKS-01 & TC-WKS-02`)**, **Alokasi 6 Stall Servis Spesifik**, serta **Riwayat Servis Digital (*Digital Service Book*)** yang mengikat nomor rangka VIN mobil.

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 07 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), dan Surya (Security Architect).*

