# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 03: MANAJEMEN UJI KENDARA (TEST DRIVE MANAGEMENT)
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/03_TEST_DRIVE_MANAGEMENT.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Tanggal Rilis:** Oktober 2026 – Versi 1.0 (Penjadwalan Kalender, Validasi SIM A, Buffer 2 Jam, & Konversi ke SPK)  
> **Aktor & Peran:** Sales Executive (`SALES_COUNTER` & `SALES_FIELD_EXECUTIVE`), Admin Digital / CRM (`CRM_DIGITAL_ADMIN`), Petugas Armada / Parkir (`INVENTORY_YARD_CONTROLLER`), Manajer Operasional Dealer (`MANAGEMENT` / `ADMIN`), dan Konsumen (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Pengalaman Kemudi Nyata Sebagai Pemicu Closing Penjualan](#1-filosofi-bisnis-pengalaman-kemudi-nyata-sebagai-pemicu-closing-penjualan)
2. [Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)](#2-hierarki-struktur-menu-sederhana--wajar-anti-over-engineering)
3. [Aturan Invariant Kritis & Keselamatan Operasional (Invariant TC-DRV-01)](#3-aturan-invariant-kritis--keselamatan-operasional-invariant-tc-drv-01)
4. [Dua Metode Uji Kendara: Di Showroom vs Antar ke Rumah Konsumen](#4-dua-metode-uji-kendara-di-showroom-vs-antar-ke-rumah-konsumen)
5. [Siklus Hidup 5 Tahapan Sesi Uji Kendara (State Machine Test Drive)](#5-siklus-hidup-5-tahapan-sesi-uji-kendara-state-machine-test-drive)
6. [Arsitektur Basis Data Relasional Uji Kendara (MySQL / Prisma Schema)](#6-arsitektur-basis-data-relasional-uji-kendara-mysql--prisma-schema)
7. [Protokol Keberangkatan & Kepulangan Unit (Check-in/Check-out Telemetri)](#7-protokol-keberangkatan--kepulangan-unit-check-incheck-out-telemetri)
8. [Formulir Ulasan & Penilaian Rasa Berkendara (Post-Drive Feedback)](#8-formulir-ulasan--penilaian-rasa-berkendara-post-drive-feedback)
9. [Katalog Lengkap Endpoint REST API Backend Modul Test Drive](#9-katalog-lengkap-endpoint-rest-api-backend-modul-test-drive)
10. [Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran)](#10-matriks-pemisahan-wewenang-segregation-of-duties-lintas-peran)
11. [Keterhubungan Lintas Modul (Jembatan dari Modul 01, 02 menuju Modul 04)](#11-keterhubungan-lintas-modul-jembatan-dari-modul-01-02-menuju-modul-04)
12. [Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)](#12-audit-keselarasan-terhadap-dokumen-acuan-proposal-pdf-vs-rekayasa-sistem)

---

## 1. Filosofi Bisnis: Pengalaman Kemudi Nyata Sebagai Pemicu Closing Penjualan

Membeli mobil adalah keputusan bernilai tinggi yang melibatkan evaluasi sensorik mendalam. Konsumen tidak dapat mengambil keputusan hanya berdasarkan lembar brosur spesifikasi atau foto katalog di website. 

Konsumen ingin merasakan secara nyata:
- **Respon & Akselerasi:** Performa tarikan mesin dan perpindahan transmisi matik.
- **Kenyamanan Suspensi & Kabin:** Keheningan kabin (*NVH - Noise, Vibration, Harshness*) saat melewati jalan bergelombang.
- **Rasa Berkendara (*Driving Ergonomics*):** Posisi visibilitas duduk, bobot putaran kemudi (*power steering*), dan kemudahan manuver putar balik (*turning radius*).

Dalam sales pipeline showroom, **Test Drive adalah Titik Penentu (*The Tipping Point*)**. Calon pembeli yang sudah mencoba mobil memiliki rasio konversi closing hingga **$3\times$ lipat lebih tinggi** untuk langsung masuk ke tahap negosiasi harga dan booking SPK di Modul 04.

---

## 2. Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)

Navigasi menu utama dirancang ringkas dengan nama **Uji Kendara** dan memuat **4 Submenu Terstruktur**:

```
[📂 UJI KENDARA] (Menu Navigasi Sidebar)
 │
 ├── 📅 1. Jadwal Uji Kendara   (/dashboard/test-drives/calendar)
 │         ↳ Kalender visual interaktif pemesanan sesi uji kendara. Memantau alokasi jam,
 │           mencegah bentrok jadwal antar-sales, dan memastikan buffer istirahat unit mobil.
 │
 ├── 🏎️ 2. Antrean Sesi         (/dashboard/test-drives/queue)
 │         ↳ Meja kerja operasional hari ini: daftar tamu yang akan test drive, status mobil
 │           sedang di jalan (On the Road), dan verifikasi kepulangan mobil ke showroom.
 │
 ├── 🚗 3. Armada Mobil Uji     (/dashboard/test-drives/fleet)
 │         ↳ Daftar fisik mobil inventaris (Modul 01) yang berstatus AVAILABLE dan dialokasikan
 │           untuk sesi uji kendara beserta indikator sisa bensin dan catatan odometernya.
 │
 └── ⭐ 4. Ulasan & Minat       (/dashboard/test-drives/reviews)
           ↳ Rekapitulasi hasil ulasan rasa berkendara konsumen, tingkat ketertarikan beli,
           dan catatan tindak lanjut Sales untuk langsung menerbitkan SPK.
```

---

## 3. Aturan Invariant Kritis & Keselamatan Operasional (Invariant TC-DRV-01)

Sebagai aset showroom yang dibawa berkendara di jalan raya umum, sistem menerapkan **4 Invariant Mutlak** demi keselamatan dan perlindungan aset dealer:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                      4 INVARIANT MUTLAK UJI KENDARA (TC-DRV-01)                        │
├────┬─────────────────────────────┬─────────────────────────────────────────────────────┤
│ NO │ INVARIANT KEAMANAN          │ ATURAN VALIDASI SISTEM                              │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 1  │ Status Unit Wajib AVAILABLE │ Mobil fisik yang dijadwalkan wajib berstatus        │
│    │                             │ `AVAILABLE` di Modul 01. Mobil yang sudah ter-booking│
│    │                             │ (`RESERVED`) atau masuk bengkel (`IN_WORKSHOP`)     │
│    │                             │ DILARANG KERAS dijadwalkan test drive.              │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 2  │ Buffer Minimal 2 Jam        │ Pada armada fisik mobil yang sama, sistem secara    │
│    │ Antar-Sesi                  │ otomatis menolak jadwal baru jika jaraknya kurang   │
│    │                             │ dari 2 jam dari sesi sebelumnya (untuk pendinginan  │
│    │                             │ mesin, cuci bodi kilat, & cek bensin).              │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 3  │ Verifikasi Wajib SIM A Aktif│ Konsumen wajib mengunggah foto kartu SIM A asli yang│
│    │                             │ masih berlaku. Tanpa SIM A valid, tombol keberangkatan│
│    │                             │ mobil (*Check-out*) terkunci oleh sistem.           │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 4  │ Surat Pernyataan Tanggung   │ Konsumen wajib menandatangani formulir digital surat│
│    │ Jawab (*Waiver of Liability*)│ pernyataan taat aturan lalu lintas dan pertanggungan│
│    │                             │ asuransi dealer sebelum mobil keluar dari gerbang.  │
└────┴─────────────────────────────┴─────────────────────────────────────────────────────┘
```

---

## 4. Dua Metode Uji Kendara: Di Showroom vs Antar ke Rumah Konsumen

Sistem mengakomodasi dua preferensi layanan pelanggan:

```mermaid
flowchart TD
    A["Permintaan Uji Kendara Masuk\n(Dari Form Web / Sales Executive)"] --> B{"Pilih Metode Uji Kendara"}
    
    B -->|Tipe 1: Di Gedung Showroom| C["SHOWROOM LOOP DRIVE"]
    C --> C1["Konsumen datang ke gedung dealer"]
    C1 --> C2["Rute Resmi Dealer (5 - 10 KM):\nMencakup jalan aspal mulus & jalan bergelombang"]
    
    B -->|Tipe 2: Antar ke Lokasi Konsumen| D["HOME / OFFICE VISIT DRIVE (VIP)"]
    D --> D1["Sales membawa unit mobil ke rumah/kantor calon pembeli"]
    D1 --> D2["Konsumen mencoba mobil di lingkungan kompleknya sendiri\n(Memastikan mobil muat di garasi rumah)"]
    
    C2 --> E["Pemeriksaan Kepulangan Mobil & Formulir Ulasan Rasa Berkendara"]
    D2 --> E
```

1. **Showroom Loop Drive (Uji Kendara di Dealer):**  
   Pilihan paling umum. Tamu datang ke showroom, didampingi oleh Sales Executive menempuh rute standar dealer yang telah dirancang untuk mengevaluasi suspensi, pengereman ABS, dan akselerasi mobil.
2. **Home / Office Visit Drive (Layanan VIP Antar Unit):**  
   Layanan premium untuk konsumen sibuk atau pembeli mobil mewah. Sales Executive mengemudikan unit ke rumah atau kantor konsumen. Keunggulan layanan ini adalah konsumen dapat langsung **mencoba memasukkan mobil ke garasi rumahnya** untuk memastikan dimensi mobil sesuai dengan area parkir rumah mereka.

---

## 5. Siklus Hidup 5 Tahapan Sesi Uji Kendara (State Machine Test Drive)

Setiap sesi uji kendara dikelola melalui tahapan yang terpantau secara *real-time*:

```mermaid
stateDiagram-v2
    [*] --> SCHEDULED : Terjadwal (Validasi Slot & Buffer 2 Jam Lolos)
    
    SCHEDULED --> IN_PROGRESS : Check-Out Keberangkatan (Catat KM Awal & Foto SIM A)
    
    IN_PROGRESS --> RETURNED : Check-In Mobil Kembali (Catat KM Akhir & Cek Bodi)
    
    RETURNED --> FEEDBACK_SUBMITTED : Konsumen & Sales Isi Ulasan Rasa Berkendara
    
    FEEDBACK_SUBMITTED --> CONVERTED_TO_SPK : Lanjut! Konsumen Puas ➔ Booking SPK (Modul 04)
    FEEDBACK_SUBMITTED --> COMPLETED_NO_BUY : Konsumen Kurang Cocok / Pikir-pikir Dulu
    
    SCHEDULED --> CANCELLED : Konsumen Reschedule / Batal Hadir
    
    CANCELLED --> [*]
    CONVERTED_TO_SPK --> [*]
    COMPLETED_NO_BUY --> [*]
```

### Rincian Kriteria Tahapan:
1. **`SCHEDULED` (Terjadwal):** Sesi didaftarkan oleh Sales atau Admin CRM. Sistem memverifikasi ketersediaan armada, memeriksa jeda buffer 2 jam, dan mengunci kalender.
2. **`IN_PROGRESS` (Sedang di Jalan):** Unit mobil keluar dari gerbang showroom. Petugas mencatat odometer awal, level bensin, dan memverifikasi fisik SIM A konsumen. Status operasional mobil di Modul 01 tercatat sementara sebagai `ON_TEST_DRIVE`.
3. **`RETURNED` (Mobil Kembali):** Mobil tiba kembali di bay showroom. Petugas mencatat odometer akhir, memastikan bodi mobil mulus tanpa insiden, dan memeriksa sisa bensin.
4. **`FEEDBACK_SUBMITTED` (Evaluasi Selesai):** Konsumen mengisi survei impresi berkendara (rating suspensi, keheningan, kenyamanan) di tablet sales.
5. **`CONVERTED_TO_SPK` (Konversi Penjualan Berhasil):** Konsumen menyatakan puas dan mantap membeli. Sales langsung menekan tombol **`[ Lanjut ke Booking SPK ]`**, yang seketika membuka formulir Modul 04 dengan data konsumen dan unit mobil yang sudah terisi otomatis.

---

## 6. Arsitektur Basis Data Relasional Uji Kendara (MySQL / Prisma Schema)

Berikut adalah skema tabel modul uji kendara dalam Prisma ORM yang mengikat data prospek CRM, stok mobil inventaris, dan hasil evaluasi:

```prisma
// ==========================================
// MODUL 03: MANAJEMEN UJI KENDARA (TEST DRIVE)
// ==========================================

enum TestDriveStatus {
  SCHEDULED             // Jadwal terbit, menunggu jam pelaksanaan
  IN_PROGRESS           // Mobil sedang keluar / sedang diuji di jalan
  RETURNED              // Mobil sudah kembali ke bay showroom
  FEEDBACK_SUBMITTED    // Form ulasan & evaluasi telah terisi
  CONVERTED_TO_SPK      // Berhasil deal berlanjut ke SPK Penjualan
  CANCELLED             // Jadwal batal / konsumen berhalangan
}

enum TestDriveType {
  SHOWROOM_LOOP         // Rute standar seputar gedung showroom
  HOME_DELIVERY_TEST    // Diantar ke rumah / kantor konsumen (Layanan VIP)
}

enum FuelLevelStatus {
  QUARTER               // 1/4 Tangki
  HALF                  // 1/2 Tangki
  THREE_QUARTERS        // 3/4 Tangki
  FULL                  // Tangki Penuh
}

enum DrivingImpressionRating {
  EXCELLENT             // Sangat Puas / Melebihi Ekspektasi
  GOOD                  // Puas / Sesuai Harapan
  FAIR                  // Cukup / Standar
  POOR                  // Kurang Nyaman / Tidak Sesuai
}

// 1. Entitas Induk Sesi Uji Kendara
model TestDrive {
  id                    Int                     @id @default(autoincrement())
  sessionCode           String                  @unique @db.VarChar(50) // e.g. "DRV-202610-0042"
  
  // Hubungan ke Modul 02: CRM Prospek & Konsumen
  customerId            Int
  customer              Customer                @relation(fields: [customerId], references: [id])
  leadId                Int?
  lead                  Lead?                   @relation(fields: [leadId], references: [id])
  
  // Hubungan ke Modul 01: Stok Mobil Fisik
  vehicleId             Int
  vehicle               Vehicle                 @relation(fields: [vehicleId], references: [id])
  
  // Sales Executive Pendamping
  salesStaffId          Int
  salesStaff            User                    @relation("SalesAccompanyingTestDrive", fields: [salesStaffId], references: [id])
  
  testDriveType         TestDriveType           @default(SHOWROOM_LOOP)
  destinationAddress    String?                 @db.Text // Terisi jika Home Visit Drive
  
  // Waktu Pelaksanaan & Buffer Validasi
  scheduledDate         DateTime                // Tanggal dan jam rencana
  durationMinutes       Int                     @default(45) // Estimasi durasi (standar 45 menit)
  status                TestDriveStatus         @default(SCHEDULED)
  
  // Verifikasi Dokumen Legal Pengemudi
  driverLicenseNumber   String                  @db.VarChar(50) // Nomor SIM A Konsumen
  driverLicensePhotoUrl String                  @db.VarChar(255) // Foto SIM A
  liabilityWaiverSigned Boolean                 @default(false) // Persetujuan surat pernyataan tanggung jawab
  
  // Catatan Telemetri Keberangkatan & Kepulangan
  odometerStart         Int?                    // KM saat mobil keluar
  odometerEnd           Int?                    // KM saat mobil kembali
  fuelStart             FuelLevelStatus?
  fuelEnd               FuelLevelStatus?
  
  checkOutAt            DateTime?               // Jam riil mobil keluar gerbang
  checkInAt             DateTime?               // Jam riil mobil kembali parkir
  cancelledAt           DateTime?
  cancellationReason    String?                 @db.VarChar(255)
  
  // Hasil Evaluasi
  feedback              TestDriveFeedback?
  
  createdAt             DateTime                @default(now())
  updatedAt             DateTime                @updatedAt

  @@index([customerId])
  @@index([vehicleId])
  @@index([salesStaffId])
  @@index([status])
  @@index([scheduledDate])
}

// 2. Lembar Evaluasi & Ulasan Konsumen (Feedback Sheet)
model TestDriveFeedback {
  id                    Int                     @id @default(autoincrement())
  testDriveId           Int                     @unique
  testDrive             TestDrive               @relation(fields: [testDriveId], references: [id], onDelete: Cascade)
  
  // Penilaian Sensorik Konsumen (1 - 5 Bintang)
  comfortRating         Int                     @default(5) // Kenyamanan suspensi & kabin
  performanceRating     Int                     @default(5) // Respon mesin & transmisi
  handlingRating        Int                     @default(5) // Kemudahan setir & kemudi
  overallImpression     DrivingImpressionRating @default(EXCELLENT)
  
  customerComments      String?                 @db.Text // Komentar langsung konsumen
  
  // Analisis Tindak Lanjut Sales (Buying Temperature)
  buyingInterestScore   Int                     @default(3) // 1: Dingin, 2: Ragu, 3: Sangat Minat Beli
  primaryHesitation     String?                 @db.VarChar(255) // Hambatan (e.g. "Ingin diskon lebih besar", "Warna kurang cocok")
  salesNotes            String?                 @db.Text // Rencana tindak lanjut sales
  
  isConvertedToSPK      Boolean                 @default(false)
  convertedSalesOrderId Int?                    // ID berkas SPK di Modul 04 jika langsung closing
  
  createdAt             DateTime                @default(now())
}
```

---

## 7. Protokol Keberangkatan & Kepulangan Unit (Check-in/Check-out Telemetri)

Untuk menjaga akuntabilitas aset showroom dan mencegah mobil disalahgunakan untuk keperluan pribadi:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                    PROTOKOL LOGISTIK KEBERANGKATAN & KEPULANGAN                        │
├──────────────────────────────────────────┬─────────────────────────────────────────────┤
│ 1. CHECK-OUT KEBERANGKATAN               │ 2. CHECK-IN KEPULANGAN                      │
├──────────────────────────────────────────┼─────────────────────────────────────────────┤
│ • Waktu: Sesaat sebelum kunci diserahkan │ • Waktu: Sesaat mobil tiba kembali di bay   │
│   ke Sales pendamping di lobi.           │   parkir showroom.                          │
│                                          │                                             │
│ • Prosedur Petugas Gerbang / Yard:       │ • Prosedur Petugas Gerbang / Yard:          │
│   a. Memindai QR Code tiket sesi di tablet│   a. Mencatat Odometer akhir (KM).          │
│   b. Memverifikasi keaslian fisik SIM A. │   b. Memastikan selisih KM masuk akal       │
│   c. Memastikan bensin minimal 1/4.      │      (Rute standar showroom: 5 – 15 KM).    │
│   d. Mencatat Odometer awal (KM).        │   c. Memeriksa kebersihan kabin & bodi      │
│   e. Status mobil di Modul 01 otomatis   │      bebas dari goresan/insiden baru.       │
│      berubah menjadi `ON_TEST_DRIVE`.    │   d. Status mobil di Modul 01 kembali aktif │
│                                          │      menjadi `AVAILABLE` (Siap Jual).       │
└──────────────────────────────────────────┴─────────────────────────────────────────────┘
```

---

## 8. Formulir Ulasan & Penilaian Rasa Berkendara (Post-Drive Feedback)

Sesaat setelah mobil kembali ke showroom, Sales mendampingi konsumen ke ruang konsultasi yang nyaman untuk mengisi formulir ulasan di tablet:
1. **Pertanyaan Rasa Berkendara:**
   - *"Bagaimana keheningan kabin dan kelembutan suspensi saat melewati jalan bergelombang?"*
   - *"Apakah akselerasi dan respon transmisi mobil ini sesuai dengan gaya mengemudi Anda?"*
   - *"Bagaimana kenyamanan posisi duduk baris pertama dan baris kedua untuk keluarga?"*
2. **Tombol Konversi Instan ke SPK (*Direct-to-SPK Button*):**
   - Jika konsumen memberi nilai $5/5$ dan menyatakan tertarik, di sudut kanan bawah formulir terdapat tombol hijau elegan: **`[ 📝 Lanjutkan ke Pembuatan SPK & Kunci Unit ]`**.
   - Ketika tombol diklik, sistem seketika membuka **Modul 04 (Penjualan & SPK)** dengan Nama Konsumen, NIK KTP, dan Unit Mobil yang baru saja diuji kendara terisi secara otomatis tanpa perlu mengetik ulang!

---

## 9. Katalog Lengkap Endpoint REST API Backend Modul Test Drive

Seluruh endpoint pada backend NestJS dikelompokkan di bawah basis path `/api/test-drives`:

| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/calendar` | Tim Sales, `ADMIN` | Mengambil data jadwal sesi kalender bulanan/harian & visualisasi slot buffer. |
| `GET` | `/available-slots` | Tim Sales, Public | Memeriksa ketersediaan jam kosong unit mobil tertentu (memastikan buffer 2 jam). |
| `POST` | `/sessions` | Tim Sales, `ADMIN` | Mendaftarkan pemesanan sesi uji kendara baru & validasi berkas SIM A. |
| `GET` | `/sessions` | Tim Sales, `ADMIN` | Antrean sesi hari ini (`SCHEDULED`, `IN_PROGRESS`, `RETURNED`). |
| `GET` | `/sessions/:id` | Tim Sales, `ADMIN` | Detail lengkap sesi uji kendara, rute, telemetri, dan ulasan. |
| `PATCH`| `/sessions/:id/check-out` | Tim Sales, `YARD` | Mencatat keberangkatan mobil, KM awal, dan kunci status `ON_TEST_DRIVE`. |
| `PATCH`| `/sessions/:id/check-in` | Tim Sales, `YARD` | Mencatat kepulangan mobil, KM akhir, dan mengembalikan status `AVAILABLE`. |
| `POST` | `/sessions/:id/feedback` | Tim Sales, `ADMIN` | Menyimpan evaluasi rating rasa berkendara konsumen & catatan minat beli. |
| `POST` | `/sessions/:id/convert-spk`| Tim Sales, `ADMIN` | Memicu penerbitan berkas SPK di Modul 04 dari hasil test drive yang sukses. |
| `PATCH`| `/sessions/:id/cancel` | Tim Sales, `ADMIN` | Membatalkan sesi uji kendara dan membuka kembali slot kalender mobil. |

---

## 10. Matriks Pemisahan Wewenang (Segregation of Duties Lintas Peran)

| Tindakan Operasional | Admin Digital / CRM | Sales Executive | Petugas Parkir (Yard) | Manajer Operasional | Konsumen |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Input Jadwal Sesi dari Pesan Online** | **Eksekutor** | - | - | Supervisi | - |
| **Input Jadwal Tamu Walk-in Showroom** | - | **Eksekutor** | - | Supervisi | - |
| **Unggah Foto SIM A & Tanda Tangan** | Input Berkas | **Verifikasi** | - | - | **Tanda Tangan** |
| **Validasi Check-out KM Awal Mobil** | - | Dampingi | **Eksekutor Gerbang** | Supervisi | - |
| **Validasi Check-in KM Akhir & Bensin** | - | Dampingi | **Eksekutor Gerbang** | Supervisi | - |
| **Pengisian Formulir Ulasan Impresi** | - | Dampingi | - | Evaluasi | **Pengisi Rating** |
| **Konversi Hasil Uji Kendara ke SPK** | - | **Eksekutor SPK**| - | Supervisi | Deal Setuju |

---

## 11. Keterhubungan Lintas Modul (Jembatan dari Modul 01, 02 menuju Modul 04)

Modul Uji Kendara ini menjadi jembatan operasional nyata yang merekatkan ketiga modul lainnya:

```
┌─────────────────────────────────┐       ┌─────────────────────────────────┐
│     MODUL 01: INVENTARIS MOBIL  │       │       MODUL 02: PROSPEK & CRM   │
│  • Menyediakan unit AVAILABLE   │       │  • Konsumen di tahap INTERESTED │
│  • Mencatat penambahan Odometer │       │  • Verifikasi kontak & nomor WA │
└────────────────┬────────────────┘       └────────────────┬────────────────┘
                 │                                         │
                 └───────────────────┬─────────────────────┘
                                     │
                                     ▼
                  ┌─────────────────────────────────────┐
                  │    MODUL 03: MANAJEMEN UJI KENDARA  │
                  │  • Kalender Penjadwalan & Buffer    │
                  │  • Verifikasi Legalitas SIM A Aktif │
                  │  • Impresi Rasa Berkendara (Sensory)│
                  └──────────────────┬──────────────────┘
                                     │
                                     │ Konsumen Puas ➔ Klik "Lanjut ke SPK"
                                     ▼
                  ┌─────────────────────────────────────┐
                  │     MODUL 04: TRANSAKSI & SPK       │
                  │  • Pembayaran Booking Fee Tanda Jadi│
                  │  • Kunci Unit Fisik ke RESERVED     │
                  │  • Terbitkan Surat Pesanan Mobil    │
                  └─────────────────────────────────────┘
```

---

## 12. Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)

1. **Selaras Penuh dengan Proposal PDF (`Kelompok 1 - AutoMobil.pdf`):**
   - Bab 2.3.2 & 3.2 proposal PDF menetapkan adanya fungsi pemesanan uji kendara (*Test drive booking, scheduling, feedback rating, customer driving license verification*).
   - Bab 1.5 proposal PDF menetapkan keterlibatan peran *Sales* dalam mendampingi calon pembeli.
2. **Ekstraksi Rekayasa Sistem Nyata Kita:**
   - Proposal PDF hanya memuat penyebutan istilah dasar. Rekayasa sistem kita menjabarkannya ke dalam **Aturan Penjadwalan Aman (Buffer Wajib 2 Jam `TC-DRV-01`)**, **Protokol Logistik Gerbang (Pencatatan Odometer KM Awal/Akhir)**, **Dua Metode Layanan (Showroom vs Antar ke Rumah Konsumen)**, serta **Jalur Pintas Konversi Instan ke SPK Modul 04**.

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 03 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), dan Surya (Security Architect).*

