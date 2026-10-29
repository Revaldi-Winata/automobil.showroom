# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 08: LAYANAN PURNA JUAL, GARANSI RESMI & BANTUAN DARURAT (AFTER-SALES & WARRANTY)
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/08_AFTERSALES_AND_WARRANTY.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Tanggal Rilis:** Oktober 2026 – Versi 1.0 (Aktivasi Garansi Otomatis Pasca-SPK, Klaim Perbaikan Mesin/Transmisi, Pengingat Pajak PKB, & Layanan Derek ERA 24 Jam)  
> **Aktor & Peran:** Customer Care Officer (`CUSTOMER_CARE`), Service Advisor (`SERVICE_ADVISOR`), Manajer Purna Jual (`AFTER_SALES_MANAGER`), Petugas Bantuan Darurat (`EMERGENCY_DISPATCHER`), dan Pelanggan Showroom (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Ketenangan Pikiran Konsumen (*Peace of Mind*) & Nilai Seumur Hidup Pelanggan](#1-filosofi-bisnis-ketenangan-pikiran-konsumen-peace-of-mind--nilai-seumur-hidup-pelanggan)
2. [Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)](#2-hierarki-struktur-menu-sederhana--wajar-anti-over-engineering)
3. [Siklus Hidup Polis Garansi Dealer (Warranty Lifecycle Sequence)](#3-siklus-hidup-polis-garansi-dealer-warranty-lifecycle-sequence)
4. [Tata Kelola Pengajuan & Investigasi Klaim Garansi (Warranty Claims Engine)](#4-tata-kelola-pengajuan--investigasi-klaim-garansi-warranty-claims-engine)
5. [Otomatisasi Pengingat Pajak PKB Tahunan & Servis Rutin (Automated WhatsApp Reminders)](#5-otomatisasi-pengingat-pajak-pkb-tahunan--servis-rutin-automated-whatsapp-reminders)
6. [Layanan Bantuan Darurat Jalan Raya 24 Jam (Emergency Roadside Assistance - ERA)](#6-layanan-bantuan-darurat-jalan-raya-24-jam-emergency-roadside-assistance---era)
7. [Arsitektur Basis Data Relasional Purna Jual & Garansi (MySQL / Prisma Schema)](#7-arsitektur-basis-data-relasional-purna-jual--garansi-mysql--prisma-schema)
8. [Standar Berkas & Sertifikat Garansi Resmi Showroom](#8-standar-berkas--sertifikat-garansi-resmi-showroom)
9. [Katalog Lengkap Endpoint REST API Backend Modul Purna Jual](#9-katalog-lengkap-endpoint-rest-api-backend-modul-purna-jual)
10. [Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran Purna Jual)](#10-matriks-pemisahan-wewenang-segregation-of-duties-lintas-peran-purna-jual)
11. [Keterhubungan Lintas Modul (Jembatan dari Modul 04, 07 menuju Modul 02 & 05)](#11-keterhubungan-lintas-modul-jembatan-dari-modul-04-07-menuju-modul-02--05)
12. [Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)](#12-audit-keselarasan-terhadap-dokumen-acuan-proposal-pdf-vs-rekayasa-sistem)

---

## 1. Filosofi Bisnis: Ketenangan Pikiran Konsumen (*Peace of Mind*) & Nilai Seumur Hidup Pelanggan

Hubungan antara showroom dan konsumen **tidak berakhir saat mobil diserahkan di pintu keluar dealer**. Di industri otomotif modern, keuntungan jangka panjang sebuah showroom bertumpu pada **Nilai Seumur Hidup Pelanggan (*Customer Lifetime Value / CLV*)**:
1. **Menghilangkan Keraguan Membeli Mobil (*Risk Reversal*):**  
   Kekhawatiran terbesar konsumen—khususnya saat membeli mobil bekas—adalah risiko mesin rusak atau transmisi jebol sesaat setelah mobil dibawa pulang. Penyediaan **Polis Garansi Dealer Resmi (Mesin & Transmisi)** memberikan rasa aman mutlak bagi pembeli.
2. **Keterikatan Berkelanjutan (*Ongoing Relationship*):**  
   Melalui sistem pengingat otomatis perpanjangan pajak PKB dan jadwal ganti oli, konsumen merasa diperhatikan secara personal. Hal ini membangun loyalitas tinggi sehingga ketika konsumen ingin ganti mobil baru 3–5 tahun mendatang, mereka akan kembali ke showroom AutoMobil (*Repeat Order & Referral*).
3. **Layanan Darurat Tanggap Cepat (*24/7 Hero Service*):**  
   Menyediakan bantuan derek towing darurat dan montir keliling saat mobil konsumen mogok di jalan raya kota.

---

## 2. Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)

Navigasi menu utama dirancang ringkas dengan nama **Purna Jual & Garansi** dan memuat **4 Submenu Terstruktur**:

```
[📂 PURNA JUAL & GARANSI] (Menu Navigasi Sidebar)
 │
 ├── 🛡️ 1. Polis Garansi Aktif    (/dashboard/aftersales/warranties)
 │         ↳ Monitoring seluruh mobil konsumen yang memiliki perlindungan garansi dealer aktif,
 │           pelacakan sisa masa berlaku (countdown bulan & KM), dan riwayat servis prasyarat.
 │
 ├── 📝 2. Klaim Garansi          (/dashboard/aftersales/claims)
 │         ↳ Penanganan pengajuan klaim perbaikan kerusakan komponen gratis: pemeriksaan kelayakan,
 │           investigasi teknis oleh Service Advisor, dan persetujuan klaim Manajer.
 │
 ├── ⏰ 3. Pengingat Servis & Pajak (/dashboard/aftersales/reminders)
 │         ↳ Jadwal otomatisasi pengiriman pesan WhatsApp pengingat jatuh tempo pajak PKB tahunan
 │           dan pengingat jadwal servis berkala 10.000 KM agar garansi tidak hangus.
 │
 └── 🚨 4. Bantuan Darurat (ERA)  (/dashboard/aftersales/emergency)
           ↳ Meja tanggap darurat 24 jam: penerimaan panggilan mobil mogok, penugasan armada
           truk towing rekanan, dan pemantauan posisi penjemputan unit konsumen.
```

---

## 3. Siklus Hidup Polis Garansi Dealer (Warranty Lifecycle Sequence)

Polis garansi diaktifkan secara otomatis tanpa perlu input manual yang berulang:

```mermaid
flowchart TD
    A["Serah Terima Mobil Lunas di Modul 04 SPK\n(Konsumen Tanda Tangan Dokumen BASTK)"] --> B["SISTEM OTOMATIS AKTIFKAN POLIS GARANSI RESMI:\n• Mengikat Nomor Rangka (VIN) & Konsumen\n• Durasi: 12 - 36 Bulan ATAU 20.000 - 100.000 KM"]
    
    B --> C["Sertifikat Garansi Digital Diterbitkan (PDF)\nDikirim Otomatis ke WhatsApp Konsumen"]
    
    C --> D{"Syarat Retensi Garansi:\nKonsumen Wajib Servis Rutin di Bengkel AutoMobil (Modul 07)"}
    
    D -->|Tertib Servis Rutin| E["Polis Tetap Aktif & Berlaku Penuh"]
    D -->|Mangkir Servis > 6 Bulan / Servis di Bengkel Liar| F["Status Garansi Berubah Menjadi VOID (Gugur)"]
    
    E --> G["Jika Terjadi Kerusakan Mesin/Transmisi ➔ Masuk Alur Klaim Garansi Gratis!"]
```

---

## 4. Tata Kelola Pengajuan & Investigasi Klaim Garansi (Warranty Claims Engine)

```mermaid
stateDiagram-v2
    [*] --> CLAIM_SUBMITTED : Konsumen Datang / Lapor Kerusakan Komponen
    
    CLAIM_SUBMITTED --> UNDER_INVESTIGATION : Service Advisor & Mekanik Uji Diagnosa
    
    UNDER_INVESTIGATION --> CLAIM_APPROVED : Kerusakan Murni Kesalahan Komponen (Bukan Kelalaian)
    UNDER_INVESTIGATION --> CLAIM_REJECTED : Kerusakan Akibat Kelalaian (Modifikasi Liar / Telat Oli)
    
    CLAIM_APPROVED --> REPAIR_IN_PROGRESS : Terbitkan Work Order Gratis di Modul 07 Bengkel
    
    REPAIR_IN_PROGRESS --> SETTLED : Perbaikan Selesai & Mobil Diserahkan Kembali
    
    CLAIM_REJECTED --> [*]
    SETTLED --> [*]
```

### Komponen yang Ditanggung Garansi (*Coverage Scope*):
- **Blok Mesin Utama:** Silinder mesin, ring piston, kruk as (*crankshaft*), noken as (*camshaft*), dan pompa oli.
- **Sistem Transmisi:** Gearbox transmisi matik (CVT / AT Konvensional), modul transmisi komputer (*TCU*), dan konverter torsi.
- **Sistem Pendingin Utama:** Radiator dan pompa air (*water pump*).
- **Pengecualian (*Exclusions*):** Komponen aus terpakai wajar (kampas rem, ban, wiper, bohlam) atau kerusakan akibat kecelakaan/banjir.

---

## 5. Otomatisasi Pengingat Pajak PKB Tahunan & Servis Rutin (Automated WhatsApp Reminders)

Salah satu masalah besar pemilik mobil di Indonesia adalah **lupa membayar pajak PKB tahunan Samsat sehingga terkena denda** atau **lupa ganti oli mesin sehingga mesin rusak**.

Sistem AutoMobil menjalankan **Background Cron Worker** setiap hari pukul 08:00 WIB:
1. **Pengingat Jatuh Tempo Pajak PKB (H-30 & H-7):**  
   Sistem memindai tanggal `taxExpirationDate` di Modul 01. Jika jatuh tempo tersisa 30 hari, sistem menyusun draf pesan WhatsApp resmi:
   ```text
   Halo Bapak/Ibu [Nama Pelanggan],
   Mobil kesayangan Anda [Toyota Innova Zenix Plat B 1892 KZZ] akan jatuh tempo Pajak PKB tahunan pada tanggal [15 November 2026].
   
   AutoMobil menyediakan Layanan Titip Perpanjangan Pajak STNK tanpa perlu antre di Samsat. 
   Balas chat ini jika Anda ingin tim kami yang menguruskan perpanjangannya ke rumah Anda.
   Salam hangat, Customer Care AutoMobil.
   ```
2. **Pengingat Servis Berkala (Setiap 6 Bulan / 10.000 KM):**  
   Mengingatkan konsumen untuk reservasi servis berkala di Modul 07 agar performa mesin tetap prima dan polis garansi tetap aktif.

---

## 6. Layanan Bantuan Darurat Jalan Raya 24 Jam (Emergency Roadside Assistance - ERA)

Untuk memberikan perlindungan menyeluruh bagi konsumen showroom:
- **Hotline Darurat 24 Jam:** Konsumen yang mobilnya mogok di jalan dapat menekan tombol **`[ Bantuan Darurat ]`** di portal web atau menghubungi nomor hotline resmi dealer.
- **Jenis Bantuan Cepat:**
  1. *Jumper Aki:* Mengirim montir motor untuk menyalakan aki yang tekor.
  2. *Ganti Ban Bocor:* Membantu memasangkan ban serep di tepi jalan raya atau jalan tol.
  3. *Towing Derek Gendong:* Mengangkut mobil mogok ke fasilitas bengkel resmi AutoMobil terdekat (Modul 07).

---

## 7. Arsitektur Basis Data Relasional Purna Jual & Garansi (MySQL / Prisma Schema)

Berikut adalah skema tabel modul purna jual dalam Prisma ORM:

```prisma
// ==========================================
// MODUL 08: LAYANAN PURNA JUAL & GARANSI
// ==========================================

enum WarrantyType {
  SHOWROOM_CERTIFIED_GOLD // Garansi komprehensif 3 tahun / 100.000 KM
  SHOWROOM_CERTIFIED_SILVER // Garansi mesin & transmisi 1 tahun / 20.000 KM
  BASIC_POWERTRAIN        // Garansi standar 6 bulan
}

enum WarrantyStatus {
  ACTIVE                  // Polis aktif dan berlaku
  EXPIRED_TIME            // Habis masa berlaku bulan kalender
  EXPIRED_MILEAGE         // Habis batas jarak tempuh KM
  VOID_REVOKED            // Gugur karena konsumen lalai / modifikasi liar
}

enum ClaimStatus {
  SUBMITTED               // Klaim diajukan konsumen
  INSPECTING              // Sedang diinvestigasi teknisi bengkel
  APPROVED                // Klaim disetujui, perbaikan ditanggung dealer
  REJECTED                // Klaim ditolak (tidak masuk klausul garansi)
  COMPLETED_REPAIRED      // Selesai diperbaiki di Modul 07
}

enum EmergencyAssistanceType {
  TOWING_TRUCK            // Mobil gendong towing darurat
  BATTERY_JUMP_START      // Jumper aki tekor
  TIRE_REPLACEMENT        // Bantuan pasang ban cadangan
  LOCKOUT_SERVICE         // Kunci tertinggal di dalam kabin
}

// 1. Data Induk Polis Garansi Kendaraan
model WarrantyPolicy {
  id                      Int                 @id @default(autoincrement())
  policyNumber            String              @unique @db.VarChar(50) // e.g. "WAR-202610-0091"
  
  // Tautan ke Transaksi SPK Penjualan (Modul 04)
  salesOrderId            Int                 @unique
  salesOrder              SalesOrder          @relation(fields: [salesOrderId], references: [id])
  vehicleId               Int
  vehicle                 Vehicle             @relation(fields: [vehicleId], references: [id])
  customerId              Int
  customer                Customer            @relation(fields: [customerId], references: [id])
  
  warrantyType            WarrantyType        @default(SHOWROOM_CERTIFIED_SILVER)
  status                  WarrantyStatus      @default(ACTIVE)
  
  startDate               DateTime            @default(now())
  expirationDate          DateTime            // Tanggal berakhirnya garansi
  startMileage            Int                 // KM awal saat mobil diserahkan
  maxMileageAllowed       Int                 // Batas KM maksimal garansi
  
  // Riwayat Klaim
  claims                  WarrantyClaim[]
  
  createdAt               DateTime            @default(now())
  updatedAt               DateTime            @updatedAt

  @@index([vehicleId])
  @@index([customerId])
  @@index([status])
}

// 2. Berkas Pengajuan Klaim Perbaikan Garansi
model WarrantyClaim {
  id                      Int                 @id @default(autoincrement())
  claimNumber             String              @unique @db.VarChar(50) // e.g. "CLM-202610-0014"
  warrantyPolicyId        Int
  warrantyPolicy          WarrantyPolicy      @relation(fields: [warrantyPolicyId], references: [id], onDelete: Cascade)
  
  reportedMileage         Int                 // KM saat mobil rusak
  damageDescription       String              @db.Text // Keluhan konsumen
  technicianFindingNotes  String?             @db.Text // Hasil uji Service Advisor
  
  status                  ClaimStatus         @default(SUBMITTED)
  rejectionReason         String?             @db.VarChar(255)
  
  // Tautan ke Perintah Kerja Bengkel (Modul 07)
  coveredWorkOrderId      Int?                // ID Work Order di Modul 07 jika disetujui
  totalRepairCostCovered  Decimal?            @db.Decimal(15, 2) // Biaya yang ditanggung subsidi dealer
  
  approvedByManagerId     Int?
  approvedByManager       User?               @relation("ManagerWarrantyApproval", fields: [approvedByManagerId], references: [id])
  
  submittedAt             DateTime            @default(now())
  resolvedAt              DateTime?

  @@index([warrantyPolicyId])
  @@index([status])
}

// 3. Catatan Layanan Bantuan Darurat Jalan Raya (ERA)
model EmergencyAssistanceRecord {
  id                      Int                     @id @default(autoincrement())
  dispatchCode            String                  @unique @db.VarChar(50) // e.g. "ERA-202610-0028"
  customerId              Int
  customer                Customer                @relation(fields: [customerId], references: [id])
  vehicleId               Int?
  vehicle                 Vehicle?                @relation(fields: [vehicleId], references: [id])
  
  assistanceType          EmergencyAssistanceType @default(TOWING_TRUCK)
  incidentLocation        String                  @db.Text // Lokasi jalan raya / tol
  destinationWorkshop     String                  @db.VarChar(150)
  towingPartnerName       String?                 @db.VarChar(100) // Nama vendor derek rekanan
  
  driverNotes             String?                 @db.Text
  isResolved              Boolean                 @default(false)
  dispatchedAt            DateTime                @default(now())
  resolvedAt              DateTime?

  @@index([customerId])
}
```

---

## 8. Standar Berkas & Sertifikat Garansi Resmi Showroom

Sistem AutoMobil mencetak dokumen garansi berstandar resmi:
1. **Sertifikat Garansi Resmi Dealer (Official Warranty Certificate PDF):**  
   Memuat: Kop Dealer, Nomor Rangka (VIN), Nomor Mesin, Nama Pemilik Sah, Tanggal Berakhir, Batas Kilometer, dan Rincian Komponen Mesin & Transmisi yang Dilindungi.
2. **Surat Persetujuan Klaim Perbaikan Garansi (Warranty Approval Slip):**  
   Dokumen otorisasi dari Manajer Purna Jual kepada bengkel Modul 07 untuk melakukan pergantian suku cadang dan perbaikan tanpa memungut biaya dari konsumen (*Zero Charge to Customer*).

---

## 9. Katalog Lengkap Endpoint REST API Backend Modul Purna Jual

Seluruh endpoint pada backend NestJS dikelompokkan di bawah basis path `/api/aftersales`:

| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/warranties` | Staf Purna Jual, `ADMIN` | Menampilkan seluruh polis garansi aktif dan memantau status kadaluwarsa. |
| `GET` | `/warranties/:id` | Staf Purna Jual, `ADMIN` | Detail lengkap cakupan polis, batas KM, dan riwayat klaim kendaraan. |
| `POST` | `/claims` | `CUSTOMER_CARE`, `ADMIN` | Mendaftarkan pengajuan klaim garansi baru dari konsumen. |
| `PATCH`| `/claims/:id/investigate` | `SERVICE_ADVISOR` | Menyimpan hasil diagnosa teknis kerusakan komponen. |
| `PATCH`| `/claims/:id/approve` | `AFTER_SALES_MANAGER` | Menyetujui klaim garansi & otomatis menerbitkan Work Order gratis di Modul 07. |
| `GET` | `/reminders/tax` | `CUSTOMER_CARE`, `ADMIN` | Menampilkan daftar konsumen yang pajaknya jatuh tempo dalam 30 hari ke depan. |
| `POST` | `/reminders/send-whatsapp`| `CUSTOMER_CARE` | Mengirim pesan pengingat pajak / servis terjadwal ke WhatsApp konsumen. |
| `POST` | `/emergency-dispatches` | `CUSTOMER_CARE`, `ADMIN` | Mendaftarkan panggilan darurat mogok dan menugaskan armada derek towing. |

---

## 10. Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran Purna Jual)

| Tindakan Operasional | Customer Care | Service Advisor (Bengkel) | Manajer Purna Jual | Teknisi Mekanik | Konsumen |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Penerimaan Laporan & Registrasi Klaim**| **Eksekutor Utama**| - | Supervisi | - | Ajukan Keluhan |
| **Investigasi Diagnosa Kerusakan Mesin** | - | **Eksekutor Uji** | - | Cek Komponen | - |
| **Approval Klaim Garansi Gratis Dealer** | Dilarang | Dilarang | **Otoritas Tunggal**| Dilarang | - |
| **Pelaksanaan Perbaikan Gratis di Bengkel**| - | Alokasikan WO | - | **Eksekutor Kerja**| - |
| **Kirim WhatsApp Pengingat Pajak/Servis** | **Eksekutor Pesan**| - | - | - | Terima Pesan |
| **Disposisi Truk Derek Towing Darurat** | **Eksekutor Cepat**| - | - | - | Terima Bantuan |

---

## 11. Keterhubungan Lintas Modul (Jembatan dari Modul 04, 07 menuju Modul 02 & 05)

```mermaid
flowchart LR
    M4["MODUL 04: PENJUALAN SPK\n(Mobil Diserahterimakan Lunas)"] ==>|Otomatis Aktifkan Polis| M8["MODUL 08: PURNA JUAL & GARANSI\n• Sertifikat Garansi Resmi 1-3 Thn\n• Investigasi Klaim Kerusakan Mesin\n• Pengingat Pajak PKB & Derek 24 Jam"]
    
    M8 ==>|Terbitkan Work Order Servis Gratis| M7["MODUL 07: BENGKEL & SERVIS\n(Eksekusi Perbaikan & Penggantian Part)"]
    
    M8 ==>|Biaya Subsidi Klaim Ditanggung Showroom| M5["MODUL 05: KASIR & KEUANGAN\n(Pencatatan Biaya Cadangan Garansi)"]
    
    M8 -.->|Konsumen Puas ➔ Retensi Loyalitas Beli Lagi| M2["MODUL 02: CRM PROSPEK\n(Repeat Order & Rekomendasi Pelanggan)"]
```

---

## 12. Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)

1. **Selaras Penuh dengan Proposal PDF (`Kelompok 1 - AutoMobil.pdf`):**
   - Bab 2.3.5 & 3.5 proposal PDF menetapkan adanya fungsi purna jual: *After-sales service, warranty management, customer satisfaction, and service reminders*.
   - Bab 1.5 proposal PDF menetapkan keberadaan peran *Customer Care*, *Service Advisor*, dan *Management*.
2. **Ekstraksi Rekayasa Sistem Nyata Kita:**
   - Proposal PDF hanya mencantumkan frasa "Warranty Management". Rekayasa sistem kita menjabarkannya menjadi **Infrastruktur Purna Jual Indonesia Nyata**: **Aktivasi Garansi Otomatis Pasca-SPK Tanpa Ketik Ulang**, **Investigasi Klaim Komponen Mesin/Transmisi Transparan**, **Otomatisasi WhatsApp Pengingat Pajak PKB Tahunan Samsat**, serta **Layanan Bantuan Darurat Jalan Raya 24 Jam (*Emergency Roadside Assistance*)**.

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 08 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), dan Surya (Security Architect).*

