# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 02: CUSTOMER RELATIONSHIP MANAGEMENT (CRM), PROSPEK & SALES PIPELINE
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/02_CRM_LEADS_AND_SALES_PIPELINE.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Tanggal Rilis:** Oktober 2026 – Versi 1.1 (Revisi Komprehensif: Integrasi Sales Online-Offline, Sales Enablement & Kepercayaan Pelanggan)  
> **Aktor & Peran:** Sales Online (`DIGITAL_LEAD_SPECIALIST`), Sales Offline / Showroom (`SALES_COUNTER`), Sales Lapangan / Fleet (`SALES_FIELD_EXECUTIVE`), Sales Supervisor (`SALES_SUPERVISOR`), Sales Manager (`SALES_MANAGER`), dan Konsumen (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Sales sebagai Jembatan Showroom & Kepercayaan Konsumen](#1-filosofi-bisnis-sales-sebagai-jembatan-showroom--kepercayaan-konsumen)
2. [Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)](#2-hierarki-struktur-menu-sederhana--wajar-anti-over-engineering)
3. [Dua Saluran Masuk: Saluran Digital (Admin CRM) & Tamu Showroom (Sales Executive)](#3-dua-saluran-masuk-saluran-digital-admin-crm--tamu-showroom-sales-executive)
4. [Fitur Sales Enablement: Mempermudah Sales Berbagi Info & Menumbuhkan Trust](#4-fitur-sales-enablement-mempermudah-sales-berbagi-info--menumbuhkan-trust)
5. [Mesin Pencocokan Otomatis Stok ke Pembeli (Inventory-to-Lead Matching)](#5-mesin-pencocokan-otomatis-stok-ke-pembeli-inventory-to-lead-matching)
6. [Siklus Hidup 7 Tahapan Funnel Pipeline Penjualan (State Machine)](#6-siklus-hidup-7-tahapan-funnel-pipeline-penjualan-state-machine)
7. [Arsitektur Basis Data Relasional CRM (MySQL / Prisma Schema)](#7-arsitektur-basis-data-relasional-crm-mysql--prisma-schema)
8. [Tata Kelola Pembagian Prospek & Alur Kerja Multi Sub-Role Sales](#8-tata-kelola-pembagian-prospek--alur-kerja-multi-sub-role-sales)
9. [Spesifikasi Tampilan Antarmuka CRM (Papan Pipeline & Profil 360°)](#9-spesifikasi-tampilan-antarmuka-crm-papan-pipeline--profil-360)
10. [Katalog Lengkap Endpoint REST API Backend Modul CRM](#10-katalog-lengkap-endpoint-rest-api-backend-modul-crm)
11. [Keamanan Data, Kontrol Akses & Kepatuhan Privasi (UU PDP & Anti-Pencurian Data Lead)](#11-keamanan-data-kontrol-akses--kepatuhan-privasi-uu-pdp--anti-pencurian-data-lead)
12. [Titik Temu ke Modul Berikutnya (Handoff to Test Drive & SPK)](#12-titik-temu-ke-modul-berikutnya-handoff-to-test-drive--spk)
13. [Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)](#13-audit-keselarasan-terhadap-dokumen-acuan-proposal-pdf-vs-rekayasa-sistem)

---

## 1. Filosofi Bisnis: Sales sebagai Jembatan Showroom & Kepercayaan Konsumen

Di **Modul 01 (Inventaris & Pengadaan Mobil)**, kita telah menyempurnakan alur bagaimana mobil fisik masuk ke showroom: diperiksa kelengkapan administrasinya, diinspeksi secara mendalam di lapangan, dan disetujui hingga berstatus resmi **`AVAILABLE` (Siap Jual)**.

Namun, mobil yang terparkir mengkilap di showroom tidak akan menghasilkan perputaran modal tanpa peran krusial dari **Tim Sales**. Sales adalah ujung tombak dan jembatan utama yang menghubungkan showroom dengan konsumen nyata:
1. **Sales adalah Duta Kepercayaan (Trust Ambassador):** Pembelian mobil—baik baru maupun bekas—adalah keputusan bernilai ratusan juta rupiah yang sarat pertimbangan emosional dan rasional. Konsumen tidak sekadar membeli mobil; mereka membeli **rasa aman, transparansi kondisi unit, dan kepastian legalitas berkas**.
2. **Sistem Mengutamakan Kemudahan Kerja Sales (Sales-First Design):** Sistem informasi dealer harus meringankan beban administrasi Sales, bukan menambah birokrasi. Sales harus bisa dengan cepat membagikan lembar spesifikasi mobil, foto riil hasil inspeksi lapangan, status pajak PKB, hingga simulasi cicilan kredit hanya dengan satu ketukan tombol.
3. **Tertarik Bertanya Adalah Keuntungan Nyata Showroom:**
   > *“Tidak jadi atau jadi membeli adalah urusan nanti. Apabila calon konsumen merasa nyaman, mendapatkan informasi dengan cepat, jelas, dan transparan, hingga akhirnya tertarik bertanya lebih lanjut—hal itu sudah menjadi keuntungan dan nilai aset besar bagi showroom.”*
   Kepercayaan (*trust*) dan minat (*interest*) yang terbangun akan menjadi benih transaksi jangka panjang (*repeat order*, rekomendasi keluarga, atau konversi di kemudian hari).

---

## 2. Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)

Untuk menjaga kemudahan penggunaan sehari-hari, penamaan menu dan submenu dirancang **singkat, padat, alami, dan tidak berbelit-belit** sesuai terminologi bisnis dealer di Indonesia.

### 2.1 Perbandingan Penamaan Menu: Modul 01 vs Modul 02

| Modul | Nama Menu Sidebar | 4-5 Submenu Ringkas | Alamat URL (*Routing*) |
| :--- | :--- | :--- | :--- |
| **Modul 01** | **Inventaris Mobil** | 1. Stok Mobil<br>2. Pengadaan Unit<br>3. Inspeksi Fisik<br>4. Persetujuan Masuk<br>5. Master Mobil | `/dashboard/inventory/stock`<br>`/dashboard/inventory/procurement`<br>`/dashboard/inventory/inspections`<br>`/dashboard/inventory/approvals`<br>`/dashboard/inventory/master-data` |
| **Modul 02** | **Prospek & CRM** | 1. Pipeline Prospek<br>2. Pesan Masuk<br>3. Data Pelanggan<br>4. Jadwal Kontak | `/dashboard/crm/pipeline`<br>`/dashboard/crm/inquiries`<br>`/dashboard/crm/customers`<br>`/dashboard/crm/activities` |

### 2.2 Struktur Visual Menu Navigasi Modul 02

```
[📂 PROSPEK & CRM] (Menu Navigasi Sidebar)
 │
 ├── 📊 1. Pipeline Prospek     (/dashboard/crm/pipeline)
 │         ↳ Papan kanban visual interaktif memantau progres calon pembeli dari
 │           kontak baru, follow-up, jadwal temu, negosiasi, hingga tanda jadi booking.
 │           Dilengkapi filter cepat: [Semua], [Online (Web/WA)], [Offline (Walk-in)].
 │
 ├── 📥 2. Pesan Masuk          (/dashboard/crm/inquiries)
 │         ↳ Kotak penampung pertanyaan digital yang masuk dari website publik, chat WhatsApp, 
 │           dan rekomendasi asisten AI Gemini. Fokus utama Sales Online untuk respon instan.
 │
 ├── 👥 3. Data Pelanggan       (/dashboard/crm/customers)
 │         ↳ Buku profil 360° konsumen: data identitas KTP/NIK, nomor WhatsApp, riwayat
 │           mobil yang diminati/dibeli, dan preferensi daftar pencarian mobil (wishlist).
 │
 └── 📅 4. Jadwal Kontak        (/dashboard/crm/activities)
           ↳ Agenda harian Sales: daftar rencana telepon (callback), janji temu kunjungan
           ke showroom, jadwal test drive, dan catatan komitmen tindak lanjut.
```

---

## 3. Dua Saluran Masuk: Saluran Digital (Admin CRM) & Tamu Showroom (Sales Executive)

Dalam operasional showroom modern, terdapat perbedaan mendasar antara dinamika interaksi digital dan interaksi fisik. Namun, **menu tidak dipecah menjadi dua menu yang berbeda** agar tidak membingungkan pengguna dan tidak memecah data penjualan. 

Sistem mengintegrasikan keduanya ke dalam **satu pipeline terpadu** dengan filter saluran dan pintu masuk yang disesuaikan:

```mermaid
flowchart TD
    subgraph SALURAN_ONLINE ["1. SALURAN DIGITAL (Web, WhatsApp, & AI Gemini)"]
        A1["Landing Page Web Dealer
(Formulir 'Tanya Unit')"] --> A4["Pintu Masuk:
SUBMENU PESAN MASUK"]
        A2["Chat WhatsApp Showroom"] --> A4
        A3["Konsultasi Asisten AI Gemini"] --> A4
        A4 --> A5["Dikelola 1-2 Orang:
ADMIN DIGITAL / CRM ADMIN
Respon Cepat < 15 Menit
(Gaji Bulanan / Non-Komisi)"]
    end

    subgraph SALURAN_OFFLINE ["2. SALURAN SHOWROOM & LAPANGAN"]
        B1["Tamu Datang Langsung (Walk-in)"] --> B3["Pintu Masuk:
TOMBOL '+ TAMU SHOWROOM'
(Input Cepat di Papan Pipeline)"]
        B2["Pameran Mall / Event Luar"] --> B3
    end

    A5 -->|Disposisi Prospek: Rotasi Round-Robin| C["PIPELINE PROSPEK TERPADU
(/dashboard/crm/pipeline)"]
    B3 -->|Langsung Input Prospek| C
    C --> D["DITANGANI PENUH OLEH:
SALES EXECUTIVE (SALES ASLI)
• Dampingi Cek Fisik & Test Drive
• Negosiasi OTR & Terbitkan SPK
• HAK 100% KOMISI PENJUALAN UNIT"]
```

### 3.1 Karakteristik & Pembagian Tanggung Jawab: Admin Digital / CRM vs Sales Executive (Sales Asli)

Di dealer profesional, orang yang melayani chat di depan laptop **BUKANLAH tenaga penjual yang berburu komisi unit**, melainkan **Admin Digital / CRM Admin (cukup 1-2 orang front-desk)** yang bertindak sebagai penjaga gerbang informasi (*Lead Triage & Dispatcher*). Tenaga penjual asli yang mengawal transaksi adalah **Sales Executive (Sales Showroom & Lapangan)**.

#### A. Admin Digital / CRM Admin (`CRM_DIGITAL_ADMIN` - 1 s/d 2 Orang Kantor)
- **Tugas Utama:** Menjaga Submenu **Pesan Masuk** (`/dashboard/crm/inquiries`), menyaring spam, membalas chat pertanyaan awal dari katalog web, WhatsApp, dan asisten AI Gemini secara ramah dalam waktu $< 15$ menit, serta mengonfirmasi ketersediaan stok mobil.
- **Bukan Pemburu Komisi Unit:** Admin CRM menerima gaji pokok bulanan + insentif kecepatan respon (*SLA-based*). Admin CRM **tidak mengambil jatah komisi penjualan mobil**, sehingga tidak memicu kecemburuan atau ketimpangan dengan tim sales lapangan.
- **Fungsi Disposisi (*Lead Assignment*):** Begitu konsumen online menunjukkan minat nyata atau ingin berkunjung ke showroom, Admin CRM menugaskan prospek tersebut kepada salah satu **Sales Executive** secara adil (**Rotasi Otomatis / Round-Robin** atau arahan Supervisor).

#### B. Sales Executive / Sales Asli Showroom (`SALES_EXECUTIVE` / `SALES_COUNTER` & `SALES_FIELD`)
- **Tugas Utama:** Menjadi penanggung jawab tunggal (*Single Point of Contact*) bagi konsumen. Melayani tamu limpahan online dari Admin CRM maupun tamu *walk-in* langsung di showroom (menggunakan tombol cepat **`+ Tamu Showroom`**).
- **Aktivitas:** Mengundang & menyambut tamu di pintu, mendampingi inspeksi fisik unit, memandu uji kendara (*Test Drive*), memimpin negosiasi harga OTR, dan menerbitkan berkas SPK.
- **Hak Komisi 100% Penuh:** Komisi penjualan unit mobil yang berhasil closing **100% menjadi hak sah Sales Executive penanggung jawab**. Tidak ada pemotongan atau split komisi yang membingungkan.

---

## 4. Fitur Sales Enablement: Mempermudah Sales Berbagi Info & Menumbuhkan Trust

Sistem AutoMobil dilengkapi fitur-fitur **Sales Enablement** yang menjadikan Sales sangat mudah membagikan informasi resmi dealer kepada calon pembeli guna membangun kepercayaan (*trust-building*):

```
┌────────────────────────────────────────────────────────────────────────┐
│                   FITUR SALES ENABLEMENT AUTOMOBIL                     │
├───────────────────────────────┬────────────────────────────────────────┤
│ FITUR SISTEM                  │ NILAI UNTUK KONSUMEN & SHOWROOM        │
├───────────────────────────────┼────────────────────────────────────────┤
│ 1. 1-Klik Berbagi Info WA     │ Mengirimkan ringkasan spek resmi, foto │
│    (Instant WhatsApp Share)   │ asli unit, masa berlaku pajak, dan     │
│    ke nomor konsumen          │ link katalog interaktif dalam 1 klik.  │
├───────────────────────────────┼────────────────────────────────────────┤
│ 2. Transparansi Hasil         │ Membagikan bukti cek fisik Modul 01:   │
│    Inspeksi Fisik Lapangan    │ ketebalan ban, jaminan bebas banjir &  │
│    (Certified Inspection Card)│ tabrakan. Kejujuran menumbuhkan trust. │
├───────────────────────────────┼────────────────────────────────────────┤
│ 3. Kalkulator Kredit Instan   │ Sales dapat langsung menghitung opsi   │
│    (Instant Loan Calculator)  │ DP, tenor 1-5 tahun, dan estimasi cicilan│
│    multi-leasing              │ di depan konsumen tanpa buka excel.    │
├───────────────────────────────┼────────────────────────────────────────┤
│ 4. Lembar Spek Kaca Mobil     │ Mencetak lembar spek kaca resmi dengan │
│    (Window Spec Sheet & QR)   │ QR Code yang bisa di-scan konsumen     │
│                               │ langsung di lantai pameran showroom.   │
└───────────────────────────────┴────────────────────────────────────────┘
```

### 4.1 Rincian Fitur Pembangun Kepercayaan (Trust Building)
1. **Pesan WhatsApp Berformat Rapi (One-Click WA Generator):**  
   Pada kartu prospek dan detail mobil inventaris, terdapat tombol **`[ 📲 Bagikan via WhatsApp ]`**. Sistem otomatis menyusun draf pesan profesional:
   ```text
   Halo Bapak/Ibu [Nama Konsumen], terima kasih telah menghubungi AutoMobil. 
   Berikut kami kirimkan rincian mobil idaman yang Bapak/Ibu tanyakan:
   
   🚗 Unit: Toyota Kijang Innova Zenix 2.0 Q Hybrid TSS Modelista (2023)
   💰 Harga OTR: Rp 585.000.000 (Nego Ramah di Showroom)
   🔢 Plat Nomor: B (Ganjil) - Jakarta Selatan
   📅 Pajak PKB: Hidup s/d Oktober 2027
   ✅ Status Inspeksi: Lolos Sertifikasi 150 Titik (Bebas Banjir & Tabrakan)
   
   Foto lengkap & riwayat inspeksi unit dapat dilihat langsung di link resmi kami:
   https://automobil.id/catalog/innova-zenix-hybrid-2023-vin124
   
   Kapan Bapak/Ibu ada waktu luang untuk kami jadwalkan melihat unit dan test drive di showroom?
   Salam hangat, [Nama Sales] - AutoMobil
   ```
2. **Keterbukaan Catatan Kondisi Riil (Radical Transparency):**  
   Jika pada Modul 01 petugas inspeksi mencatat baret halus pada bumper belakang atau ban serep baru dipakai 10%, Sales dapat secara terbuka memperlihatkan lembar sertifikasi tersebut kepada konsumen. Sikap terbuka ini menghilangkan stigma negatif jual-beli mobil bekas dan membuktikan integritas showroom.
3. **Kalkulator Simulasi Pembiayaan di Tempat:**  
   Sales dapat menggeser slider DP (misal 20%, 25%, 30%) dan tenor (12, 24, 36, 48, 60 bulan) dengan suku bunga rekanan leasing (BCA Finance, Mandiri Utama Finance, Adira). Angka cicilan langsung terhitung secara transparan di hadapan konsumen.

---

## 5. Mesin Pencocokan Otomatis Stok ke Pembeli (Inventory-to-Lead Matching)

Seringkali calon pembeli yang datang atau bertanya memiliki kriteria mobil impian yang **stok fisiknya saat itu sedang kosong** di showroom. Modul CRM menyediakan fitur **Wishlist Konsumen** yang terhubung langsung ke **Modul 01 Inventaris**:

```mermaid
sequenceDiagram
    autonumber
    actor C as Calon Pembeli
    actor S as Sales Penanggung Jawab
    participant CRM as Modul 02: CRM (Tabel Wishlist)
    participant INV as Modul 01: Inventaris & Pengadaan
    actor M as Manajer Showroom
    
    C->>S: "Mas, saya cari Fortuner GR Sport 2023 Hitam, plat Genap, budget 520-540 Juta."
    S->>CRM: Simpan Kriteria di Wishlist Konsumen
    
    Note over INV,M: 3 HARI KEMUDIAN...
    Note over INV: Truk Towing Pengadaan Tiba Membawa Fortuner Hitam 2023
    INV->>M: Inspeksi Fisik Lapangan Lolos ➔ Manajer Tekan APPROVE
    
    INV->>CRM: Event Broadcast: "Unit Baru Terbit: Fortuner 2023 Hitam Plat Genap"
    CRM-->>CRM: Mesin Pencocokan Otomatis Memindai Tabel Wishlist
    CRM-->>S: POP-UP NOTIFIKASI PRIORITAS:<br/>"Unit Cocok Ditemukan! Fortuner Hitam baru masuk stok. Segera hubungi Pak Hendra!"
    S->>C: 1-Klik Kirim Info Mobil via WhatsApp ➔ Undang Visit Showroom Hari Ini!
```

---

## 6. Siklus Hidup 7 Tahapan Funnel Pipeline Penjualan (State Machine)

Perjalanan prospek dikelola melalui papan Kanban visual dengan 7 tahapan yang mencerminkan alur penjualan dealer profesional:

```mermaid
stateDiagram-v2
    [*] --> LEAD : Prospek Baru Masuk (Digital / Walk-in)
    
    LEAD --> INQUIRY : Konsumen Tertarik Varian / Unit Tertentu
    INQUIRY --> CONTACTED : Sales Merespons via Chat WA / Telepon
    
    CONTACTED --> INTERESTED : Konsumen Merespons Positif (Jadwal Temu / Test Drive)
    INTERESTED --> NEGOTIATION : Negosiasi Diskon, Simulasi Kredit, Trade-in
    
    NEGOTIATION --> BOOKING : Deal! Konsumen Bayar Booking Fee\n(Unit Mobil Terkunci Otomatis ke RESERVED)
    
    BOOKING --> SOLD : Pelunasan SPK Diverifikasi Kasir\n(Unit Mobil Berstatus SOLD)
    
    LEAD --> LOST : Batal / Tidak Merespons
    CONTACTED --> LOST : Budget Tidak Masuk / Beli di Tempat Lain
    NEGOTIATION --> LOST : Diskon Ditolak / Pengajuan Kredit Ditolak
    
    LOST --> [*]
    SOLD --> [*]
```

### Rincian Kriteria Perpindahan Kolom:
1. **`LEAD` (Prospek Baru):** Kontak baru masuk ke sistem; identitas dasar tersimpan, belum dihubungi secara mendalam.
2. **`INQUIRY` (Minat Spesifik):** Konsumen menanyakan stok mobil spesifik (dari katalog web atau display showroom).
3. **`CONTACTED` (Sudah Dihubungi):** Sales telah melakukan kontak pertama (chat WhatsApp terkirim atau sambungan telepon terhubung).
4. **`INTERESTED` (Berminat Serius):** Konsumen merespons positif, menyatakan ingin melihat langsung unit di showroom atau menjadwalkan uji kendara (*Test Drive*).
5. **`NEGOTIATION` (Negosiasi Komersial):** Konsumen mendiskusikan harga final OTR, nominal diskon yang diajukan, skema cicilan kredit, atau nilai taksiran mobil lama (*trade-in appraisal*).
6. **`BOOKING` (Tanda Jadi / Booking SPK):** Konsumen membayar *Booking Fee* (tanda jadi). **Pada detik ini, mobil fisik di Modul 01 Inventaris otomatis terkunci berstatus `RESERVED` melalui transaksi atomik.**
7. **`SOLD` (Penjualan Sah / Closing Won):** Pelunasan SPK terverifikasi bagian kasir/keuangan. Mobil berstatus `SOLD` dan siap serah terima (*delivery*).
8. **`LOST` (Batal / Closing Lost):** Jika prospek batal membeli, Sales **wajib memilih Alasan Pembatalan (*Lost Reason*)** untuk bahan evaluasi manajerial.

---

## 7. Arsitektur Basis Data Relasional CRM (MySQL / Prisma Schema)

Berikut adalah skema tabel modul CRM dalam Prisma ORM yang terhubung dengan modul inventaris dan autentikasi pengguna:

```prisma
// ==========================================
// MODUL 02: CUSTOMER RELATIONSHIP MANAGEMENT (CRM)
// ==========================================

enum CustomerClassification {
  INDIVIDUAL_REGULAR   // Pembeli perorangan standar
  INDIVIDUAL_VIP       // Pembeli loyal / repeat buyer mobil premium
  CORPORATE            // Perusahaan pengadaan armada fleet kantor
}

enum LeadSourceChannel {
  WALK_IN_SHOWROOM     // Saluran Offline: Tamu datang langsung ke showroom
  WEBSITE_CATALOG      // Saluran Online: Formulir katalog website
  AI_GEMINI_CHAT       // Saluran Online: Rekomendasi asisten virtual AI
  WHATSAPP_INQUIRY     // Saluran Online: Pesan WhatsApp langsung dari web
  EXHIBITION_EVENT     // Saluran Offline: Pameran mall / open booth
  CORPORATE_OUTBOUND   // Penjualan fleet langsung oleh sales
  REFERRAL_CUSTOMER    // Rekomendasi kenalan atau pelanggan lama
}

enum PipelineStage {
  LEAD                 // Kontak baru masuk
  INQUIRY              // Menanyakan unit mobil tertentu
  CONTACTED            // Sudah dihubungi pertama kali
  INTERESTED           // Berminat (jadwal temu / uji kendara)
  NEGOTIATION          // Negosiasi diskon / skema kredit
  BOOKING              // Deal tanda jadi (Mobil terkunci RESERVED)
  SOLD                 // Pelunasan SPK sah (Closing Won)
  LOST                 // Batal / lepas (Closing Lost)
}

enum FollowUpMethod {
  WHATSAPP_CHAT
  PHONE_CALL
  SHOWROOM_VISIT
  TEST_DRIVE_SESSION
  EMAIL_OFFER
}

enum LeadLostReason {
  PRICE_TOO_HIGH          // Harga kemahalan / negosiasi diskon mentok
  BOUGHT_OTHER_DEALER     // Membeli di showroom / dealer lain
  LEASING_REJECTED        // Pengajuan kredit leasing ditolak
  UNRESPONSIVE_COLD       // Dihubungi berkali-kali tidak membalas
  POSTPONED_PURCHASE      // Menunda pembelian mobil
  DESIRED_UNIT_SOLD_OUT   // Unit mobil yang diincar keburu dibeli orang lain
}

// 1. Profil Data Induk Konsumen
model Customer {
  id                  Int                     @id @default(autoincrement())
  userId              Int?                    @unique // Terisi jika konsumen membuat akun login portal
  user                User?                   @relation(fields: [userId], references: [id], onDelete: SetNull)
  identityNumber      String?                 @unique @db.VarChar(50) // NIK KTP / NPWP
  fullName            String                  @db.VarChar(150)
  phone               String                  @db.VarChar(30) // Nomor WhatsApp Utama
  email               String?                 @db.VarChar(191)
  address             String?                 @db.Text
  city                String?                 @db.VarChar(100)
  occupation          String?                 @db.VarChar(100) // Pekerjaan (krusial untuk approval leasing)
  classification      CustomerClassification  @default(INDIVIDUAL_REGULAR)
  
  // Relasi Data 360 Derajat
  leads               Lead[]
  wishlists           CustomerWishlist[]
  testDrives          TestDrive[]
  bookings            Booking[]
  salesOrders         SalesOrder[]
  workOrders          WorkOrder[]
  
  createdAt           DateTime                @default(now())
  updatedAt           DateTime                @updatedAt

  @@index([phone])
  @@index([identityNumber])
}

// 2. Entitas Prospek & Pipeline Penjualan
model Lead {
  id                  Int                     @id @default(autoincrement())
  leadCode            String                  @unique @db.VarChar(50) // Contoh: "LEAD-2026-10-001"
  customerId          Int
  customer            Customer                @relation(fields: [customerId], references: [id], onDelete: Cascade)
  
  // Penugasan Tim Sales (PIC)
  assignedSalesId     Int?
  assignedSales       User?                   @relation("SalesAssignedLeads", fields: [assignedSalesId], references: [id], onDelete: SetNull)
  
  // Relasi ke Unit Mobil Inventaris (Modul 01)
  interestedVehicleId Int?
  interestedVehicle   Vehicle?                @relation(fields: [interestedVehicleId], references: [id], onDelete: SetNull)
  
  sourceChannel       LeadSourceChannel       @default(WEBSITE_CATALOG)
  stage               PipelineStage           @default(LEAD)
  priorityScore       Int                     @default(1) // 1: Biasa (Cold), 2: Prospektif (Warm), 3: Sangat Minat (Hot Deal)
  budgetEstimate      Decimal?                @db.Decimal(15, 2)
  notes               String?                 @db.Text
  
  // Evaluasi Kegagalan Closing
  lostReason          LeadLostReason?
  lostReasonDetails   String?                 @db.VarChar(255)
  lostAt              DateTime?
  
  // Riwayat Interaksi
  inquiries           Inquiry[]
  followUps           LeadFollowUp[]
  
  createdAt           DateTime                @default(now())
  updatedAt           DateTime                @updatedAt

  @@index([stage])
  @@index([sourceChannel])
  @@index([assignedSalesId])
  @@index([customerId])
}

// 3. Catatan Pertanyaan Masuk (Inquiry Online)
model Inquiry {
  id                  Int                     @id @default(autoincrement())
  leadId              Int
  lead                Lead                    @relation(fields: [leadId], references: [id], onDelete: Cascade)
  subject             String                  @db.VarChar(150) // Contoh: "Tanya Simulasi Kredit DP 20% Zenix"
  message             String                  @db.Text
  isAnswered          Boolean                 @default(false)
  answeredAt          DateTime?
  createdAt           DateTime                @default(now())

  @@index([leadId])
}

// 4. Log Aktivitas Kontak & Follow-Up Sales
model LeadFollowUp {
  id                  Int                     @id @default(autoincrement())
  leadId              Int
  lead                Lead                    @relation(fields: [leadId], references: [id], onDelete: Cascade)
  salesStaffId        Int                     // Sales yang melakukan kontak
  salesStaff          User                    @relation(fields: [salesStaffId], references: [id])
  method              FollowUpMethod          @default(WHATSAPP_CHAT)
  scheduledDate       DateTime                // Tanggal rencana follow-up
  actualDate          DateTime?               // Tanggal riil saat kontak terjadi
  conversationNotes   String                  @db.Text // Rangkuman percakapan
  nextActionPlan      String?                 @db.VarChar(255) // Rencana langkah berikutnya
  isCompleted         Boolean                 @default(false)
  createdAt           DateTime                @default(now())

  @@index([leadId])
  @@index([salesStaffId])
}

// 5. Preferensi Mobil Idaman Konsumen (Wishlist Matching)
model CustomerWishlist {
  id                  Int                     @id @default(autoincrement())
  customerId          Int
  customer            Customer                @relation(fields: [customerId], references: [id], onDelete: Cascade)
  desiredBrandId      Int?
  desiredModelId      Int?
  desiredYearMin      Int?
  desiredYearMax      Int?
  desiredColor        String?                 @db.VarChar(50)
  desiredTransmission TransmissionType?
  maxBudget           Decimal?                @db.Decimal(15, 2)
  isMatched           Boolean                 @default(false)
  matchedVehicleId    Int?                    // ID unit fisik Modul 01 saat stok tiba
  createdAt           DateTime                @default(now())

  @@index([customerId])
}
```

---

## 8. Tata Kelola Pembagian Prospek & Alur Kerja Multi Sub-Role Sales

Pemisahan peran tim penjualan beroperasi selaras sesuai keahlian masing-masing sub-role:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        TATA KELOLA PEMBAGIAN TUGAS TIM SALES                           │
├────┬─────────────────────────────┬─────────────────────────────────────────────────────┤
│ NO │ SUB-ROLE SALES              │ WEWENANG & ALUR TUGAS DI MODUL CRM                  │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 1  │ CRM_DIGITAL_ADMIN           │ Admin Digital / CRM (1-2 orang kantor): Mengelola   │
│    │ (Admin Digital / CRM)       │ "Pesan Masuk", filter chat/WA/AI, respon < 15 menit, │
│    │                             │ dan disposisi prospek ke Sales Executive (Round-Robin).│
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 2  │ SALES_COUNTER / EXECUTIVE   │ Sales Asli Showroom: Menerima tamu limpahan online  │
│    │ (Sales Lantai Showroom)     │ & tamu walk-in, memandu cek unit, test drive,       │
│    │                             │ negosiasi harga OTR, dan HAK 100% KOMISI closing SPK.│
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 3  │ SALES_FIELD_EXECUTIVE       │ Sales Lapangan & Fleet: Menangani penjualan pameran │
│    │ (Sales Luar / Corporate)    │ mall, pengadaan fleet kantor, & HAK 100% KOMISI.    │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 4  │ SALES_SUPERVISOR            │ Membagi alokasi prospek digital (*Lead Assignment*),│
│    │ (Team Leader)               │ mendampingi negosiasi bernilai besar, dan mengingatkan│
│    │                             │ sales jika ada follow-up yang terlambat.           │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 5  │ SALES_MANAGER               │ Memantau grafik konversi penjualan, laporan alasan  │
│    │ (Kepala Cabang Penjualan)   │ prospek batal (*Lost Reasons Analysis*), dan       │
│    │                             │ persetujuan batas diskon harga khusus.              │
└────┴─────────────────────────────┴─────────────────────────────────────────────────────┘
```

---

## 9. Spesifikasi Tampilan Antarmuka CRM (Papan Pipeline & Profil 360°)

### 9.1 Submenu 1: Pipeline Prospek (`/dashboard/crm/pipeline`)
- **Bilah Atas (Header & Quick Action):**
  - **Filter Saluran Cepat:** Tombol tab `[ Semua ]`, `[ 🌐 Online (Web/WA) ]`, `[ 🏢 Offline (Walk-in) ]`.
  - **Tombol Aksi Utama:** Tombol hijau elegan **`[ + Tamu Showroom ]`** untuk membuka pop-up input cepat (Nama, WhatsApp, Mobil yang dilihat) dalam 30 detik bagi Sales Counter.
  - **Pencarian Cepat:** Mencari nama konsumen, nomor HP, atau model mobil yang diminati.
- **Papan Kanban 7 Kolom:**
  - Tiap kolom menampilkan total prospek dan estimasi nilai potensi penjualan.
  - **Kartu Prospek (Lead Card):**
    - Nama Konsumen & Lencana Klasifikasi (`VIP`, `Reguler`, `Korporat`).
    - Lencana Saluran: Hijau untuk `[Walk-in]`, Biru untuk `[Web]`, Ungu untuk `[AI Gemini]`.
    - Unit Mobil yang diminati (Thumbnail foto riil dari Modul 01 + Varian + Tahun).
    - Status Follow-up: Lencana tanggal kontak berikutnya (Merah jika sudah lewat jadwal).
    - Tombol Cepat: Tombol WhatsApp **`[ 📲 Chat ]`** untuk langsung membuka obrolan chat dengan template tersusun otomatis.
  - **Interaksi:** Geser kartu (*drag-and-drop*) antar-kolom. Jika ditarik ke kolom `LOST`, sistem mewajibkan pengisian alasan pembatalan.

### 9.2 Submenu 2: Pesan Masuk (`/dashboard/crm/inquiries`)
- Daftar antrean pertanyaan yang masuk dari landing page website dan konsultasi AI Gemini.
- Menampilkan pesan asli calon konsumen (contoh: *"Apakah Innova Zenix Putih masih ada? Bisa kredit DP 50 juta?"*).
- Tombol aksi: **`[ Balas via WhatsApp ]`** dan **`[ Jadwalkan Kunjungan Showroom ]`** (otomatis memindahkan prospek ke kolom `INTERESTED` pada papan pipeline).

### 9.3 Submenu 3: Data Pelanggan (`/dashboard/crm/customers`)
- Tabel data konsumen lengkap dengan fungsi ekspor dan pencarian berdasarkan NIK/No HP.
- **Tampilan Profil Konsumen 360° (Detail View):**
  - **Panel Kiri:** Identitas KTP, nomor WhatsApp, alamat domisili, pekerjaan, dan histori total belanja di showroom.
  - **Panel Tengah:** Garis waktu interaksi (*Timeline*): Kapan pertama kali bertanya, catatan hasil telepon sales, tanggal test drive, dan riwayat transaksi booking.
  - **Panel Kanan:** Daftar mobil yang dimiliki / pernah dibeli di showroom dan preferensi mobil idaman (*Wishlist Active*).

### 9.4 Submenu 4: Jadwal Kontak (`/dashboard/crm/activities`)
- Tampilan kalender harian, mingguan, dan daftar agenda kerja tim sales.
- Menandai jadwal rencana follow-up, janji temu kunjungan calon pembeli ke showroom, dan rencana jadwal test drive agar tidak ada konsumen yang terabaikan.

---

## 10. Katalog Lengkap Endpoint REST API Backend Modul CRM

Seluruh endpoint pada backend NestJS dikelompokkan di bawah basis path `/api/crm`:

| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/inquiries` | Public (Tanpa Login) | Formulir inquiry publik dari katalog website / AI Gemini. |
| `GET` | `/inquiries` | Tim Sales, `ADMIN` | Daftar pesan masuk online yang butuh respon tindak lanjut. |
| `POST` | `/leads` | Tim Sales, `ADMIN` | Pendaftaran prospek baru (termasuk tombol `+ Tamu Showroom`). |
| `GET` | `/leads` | Tim Sales, `ADMIN` | Mengambil daftar prospek (mendukung filter saluran `ONLINE` vs `WALK_IN`). |
| `GET` | `/pipeline-summary` | Tim Sales, `ADMIN` | Agregasi total jumlah dan estimasi nominal per kolom pipeline. |
| `GET` | `/leads/:id` | Tim Sales, `ADMIN` | Detail prospek, unit mobil inventaris yang diincar, dan riwayat aktivitas. |
| `PATCH`| `/leads/:id/assign` | `SALES_SUPERVISOR`, `SALES_MGR`, `ADMIN` | Menugaskan prospek ke tenaga penjual tertentu (*Lead Assignment*). |
| `PATCH`| `/leads/:id/stage` | Tim Sales, `ADMIN` | Memindahkan status kolom pipeline (mendukung drag-and-drop). |
| `POST` | `/leads/:id/follow-ups` | Tim Sales, `ADMIN` | Mencatat hasil panggilan telepon, obrolan WA, atau jadwal visit. |
| `POST` | `/customers/:id/wishlist` | Tim Sales, `ADMIN` | Mendaftarkan kriteria mobil idaman untuk mesin auto-matching. |

---

## 11. Keamanan Data, Kontrol Akses & Kepatuhan Privasi (UU PDP & Anti-Pencurian Data Lead)

Mengingat basis data prospek, nomor telepon pelanggan, dan riwayat penawaran harga adalah aset paling berharga sebuah showroom, Modul CRM menerapkan tata kelola keamanan dan perlindungan privasi ketat yang diaudit oleh **Surya (Principal Security Engineer)**:

### 11.1 Isolasi Kepemilikan Data Prospek (Object-Level Authorization & Anti-Lead Snatching)
1. **Prinsip Hak Akses Tertutup (Least Privilege):**
   - Tenaga penjual (*Sales Staff*, baik online maupun offline) **hanya dapat melihat dan memodifikasi data prospek yang ditugaskan secara resmi kepada dirinya** (`assignedSalesId = req.user.id`).
   - Sales dilarang keras mengintip, mengambil alih, atau melihat prospek milik rekan satu tim lainnya guna mencegah perang internal perebutan komisi (*lead poaching/snatching*).
2. **Hierarki Pengawasan Manajerial:**
   - **Sales Supervisor:** Berwenang melihat seluruh prospek milik tim regunya, membagi alokasi prospek digital (*Lead Assignment*), dan mengalihkan penugasan (*re-assign*) jika ada anggota tim yang lambat menindaklanjuti prospek.
   - **Sales Manager & Direksi:** Memiliki wewenang penuh melihat seluruh prospek lintas cabang dealer, mengakses analitik konversi, dan menyetujui dispensasi harga khusus.

### 11.2 Kepatuhan Privasi Data Pribadi Konsumen (UU PDP Awareness)
Sesuai amanat **Undang-Undang Perlindungan Data Pribadi (UU No. 27 Tahun 2022)** di Indonesia:
1. **Perlindungan NIK & Kontak Finansial:**
   - Data NIK KTP, NPWP, dan slip penghasilan konsumen yang diinput untuk keperluan pengajuan leasing terisolasi di database dan wajib ditransmisikan menggunakan enkripsi aman TLS/HTTPS.
   - Data identitas sensitif konsumen tidak boleh diekspos sembarangan ke portal publik web atau asisten AI Gemini. AI Assistant beroperasi dalam mode *Strictly Read-Only* tanpa akses ke data pribadi konsumen (mematuhi Invariant `TC-AI-01 s/d TC-AI-03`).
2. **Audit Trail Ekspor Data Massal (Anti Data Leakage):**
   - Tenaga penjual biasa dilarang melakukan ekspor data prospek ke format file CSV atau Excel.
   - Tindakan ekspor data prospek hanya dapat dilakukan oleh **Sales Manager** dan **Administrator**, dengan setiap aksi ekspor dicatat otomatis ke dalam log audit sistem (`AuditLog`: Siapa yang mengunduh, jam berapa, dari alamat IP mana, dan berapa baris data yang diekstrak).

---

## 12. Titik Temu ke Modul Berikutnya (Handoff to Test Drive & SPK)

Modul CRM mengantarkan konsumen yang telah terkualifikasi dan berminat serius ke dua transaksi operasional berikutnya:

```
┌─────────────────────────────────┐
│        MODUL 02: CRM            │
│  Prospek berada di tahapan      │
│  INTERESTED / NEGOTIATION       │
└────────────────┬────────────────┘
                 │
       ┌──────────┴──────────┐
       ▼                     ▼
┌──────────────────┐  ┌──────────────────┐
│ MODUL 03:        │  │ MODUL 04:        │
│ TEST DRIVE       │  │ SALES SPK        │
│ Penjadwalan sesi │  │ Kesepakatan harga│
│ uji kendara unit │  │ & setor tanda jadi│
│ mobil inventaris │  │ kunci unit mobil │
└──────────────────┘  └──────────────────┘
```

1. **Ke Modul 03 (Manajemen Test Drive):**  
   Saat konsumen di kolom `INTERESTED` ingin mencoba performa mobil di jalan raya, Sales menekan tombol **`[ Jadwalkan Test Drive ]`**. Data konsumen dan mobil yang diminati dari Modul 01 otomatis terisi, menyisakan buffer 2 jam antar-sesi sesuai Invariant `TC-DRV-01`.
2. **Ke Modul 04 (Surat Pesanan Kendaraan / SPK & Booking):**  
   Saat harga dan skema kredit disepakati di kolom `NEGOTIATION`, Sales menekan tombol **`[ Kunci Unit / Booking ]`**. Konsumen menyetorkan tanda jadi, status mobil di Modul 01 otomatis terkunci menjadi `RESERVED`, dan penerbitan berkas SPK dimulai.

---

## 13. Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)

1. **Selaras Penuh dengan Proposal PDF (`Kelompok 1 - AutoMobil.pdf`):**
   - Bab 2.3.3 & 3.3 proposal PDF menetapkan keberadaan modul *Customer Relationship Management* yang mencakup fungsi: *Customer profile, registration, classification, inquiry, lead management, lead assignment, follow-up, sales pipeline, dan customer conversion tracking*.
   - Bab 1.5 proposal PDF menetapkan peran pengguna *Sales* dan *Sales Manager*.
2. **Ekstraksi Rekayasa Sistem Nyata Kita:**
   - Proposal PDF hanya memuat bagan teks umum *Lead $\rightarrow$ Sold*. Dokumen rekayasa ini mewujudkannya menjadi **Papan Kanban Interaktif Nyata** yang memadukan dinamika **Sales Online vs Sales Offline**, dilengkapi tombol aksi cepat, integrasi WhatsApp satu-klik, transparansi sertifikasi inspeksi mobil, serta mesin pencocokan otomatis (*Wishlist Matching*) yang langsung terikat pada database inventaris mobil.

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 02 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), dan Surya (Security Architect).*
