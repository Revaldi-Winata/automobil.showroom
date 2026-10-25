# TECHNICAL ARCHITECTURE & DESIGN DOCUMENT
## AutoMobil: Integrated Dealer Management System
**Architectural Blueprint, Tech Stack Decisions, and Local Engineering Plan**  
*Author: Tino (Technical Lead / Software Architect)*  
*Document Version: 1.0.0*  
*Target Environment: Local Development (MySQL via XAMPP)*

---

## 1. System Overview & Context

AutoMobil adalah sistem pengelolaan operasional dealer kendaraan terpadu (*Integrated Dealer Management System*) berbasis web. Sistem ini melayani 8 peran internal dan eksternal dealer dengan alur proses bisnis yang saling terikat dari tahap eksplorasi katalog publik, manajemen prospek (CRM), uji coba berkendara (*test drive*), negosiasi penawaran (*quotation*), pemesanan unit (*booking*), transaksi pembayaran, hingga layanan purna jual (*after-sales & workshop*).

### System Context Diagram (C4 Level 1)

```mermaid
flowchart TD
    subgraph Users ["Pengguna Sistem"]
        Customer["Customer (Publik & Terdaftar)"]
        SalesTeam["Sales & Sales Manager"]
        Operations["Inventory & Finance Staff"]
        Workshop["Workshop Staff & Mekanik"]
        Executive["Admin & Management"]
    end

    subgraph AutoMobilSystem ["AutoMobil IDMS Platform"]
        Frontend["Frontend SPA (React + TypeScript + Tailwind CSS)\nPort: 5173"]
        Backend["Backend REST API (NestJS + TypeScript)\nPort: 5000"]
    end

    subgraph LocalDataStore ["Local Infrastructure (XAMPP)"]
        MySQL[("MySQL Database (MariaDB)\nPort: 3306\nDB: automobil_db")]
        phpMyAdmin["phpMyAdmin GUI\nPort: 80 / localhost/phpmyadmin"]
    end

    subgraph ExternalServices ["External Services"]
        LLMAPI["External LLM API (Google Gemini / OpenAI)\nRead-only Vehicle Assistant"]
    end

    Customer -->|Akses Web / Konsultasi AI / Booking| Frontend
    SalesTeam -->|Kelola CRM / Quotation / SPK| Frontend
    Operations -->|Kelola Inventaris / Pembayaran| Frontend
    Workshop -->|Work Order / Suku Cadang| Frontend
    Executive -->|Monitoring Dasbor & Laporan| Frontend

    Frontend -->|RESTful JSON API / JWT Bearer| Backend
    Backend -->|Prisma ORM / Connection Pool| MySQL
    phpMyAdmin -.->|Inspeksi Manual DB| MySQL
    Backend -->|Natural Language Prompt / Context Search| LLMAPI
```

---

## 2. Technology Stack Evaluation & Architecture Decisions (ADR)

Sesuai arahan teknis, sistem ini dibangun secara eksklusif untuk **lingkungan lokal (*local development only, no cloud deployment*)** dengan **MySQL via XAMPP**.

### 2.1 Evaluasi & Pemilihan Tech Stack

| Layer | Pilihan yang Dipertimbangkan | Pilihan Terpilih | Justifikasi Arsitektur & Trade-off |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | 1. Next.js (SSR/App Router)<br>2. React (Vite + TS SPA)<br>3. Laravel Blade / PHP | **React (Vite + TypeScript)** | **Alasan:** Sistem ini didominasi oleh antarmuka operasional dinamis (*interactive operational dashboards, Kanban CRM pipeline, multi-step quotation modal, slide-over sheets*). SPA berbasis Vite memberikan waktu build super cepat (*instant HMR*), pemisahan *concern* yang bersih dari backend, dan ekosistem komponen antarmuka yang sangat kaya. Next.js terlalu rumit (*overkill*) untuk lingkungan lokal tanpa serverless SSR, sedangkan Blade kurang fleksibel untuk interaktivitas real-time. |
| **UI Component Library** | 1. Bootstrap 5<br>2. Tailwind CSS + Radix UI (shadcn/ui)<br>3. Ant Design | **Tailwind CSS + shadcn/ui + Lucide Icons** | **Alasan:** Memberikan estetika modern, minimalis, dan mewah (*luxury dealership OS aesthetic*) sesuai standar `DESIGN.md`. Desain komponen berbasis Tailwind sangat ringan, mudah disesuaikan, dan mendukung *dark/light mode* secara natif. |
| **Backend Framework** | 1. NestJS (TypeScript)<br>2. Express.js (Node.js)<br>3. Laravel (PHP) | **NestJS (TypeScript)** | **Alasan:** Sistem mencakup **11 modul fungsional** dengan relasi data dan aturan bisnis yang kompleks. NestJS menyediakan arsitektur berbasis modul kelas enterprise (*Controller-Service-Repository pattern*), *Dependency Injection*, validasi DTO otomatis (*class-validator*), dan ekosistem TypeScript end-to-end (konsistensi tipe data antara backend dan frontend). Express terlalu minim struktur untuk 11 modul, sedangkan PHP/Laravel memecah keseragaman bahasa (*language fragmentation*) tim. |
| **Database Engine** | 1. PostgreSQL<br>2. SQLite<br>3. MySQL (via XAMPP) | **MySQL (via XAMPP)** | **Alasan:** Sesuai instruksi mutlak proyek. XAMPP sudah umum terinstal di lingkungan Windows pengembang lokal, menyediakan service MySQL di port `3306`, dan menyertakan phpMyAdmin untuk inspeksi visual tabel serta relasi data secara instan tanpa perlu menginstal GUI pihak ketiga. |
| **Database ORM / Driver** | 1. Prisma ORM<br>2. TypeORM<br>3. Raw SQL (mysql2) | **Prisma ORM (provider: mysql)** | **Alasan:** Prisma menyediakan deklarasi skema deklaratif (`schema.prisma`) yang sangat mudah dibaca, menghasilkan *type-safe client*, mempermudah migrasi database lokal (`npx prisma migrate dev`), dan memiliki dukungan transaksi atomik (`prisma.$transaction`) yang krusial untuk mencegah *race condition* pada pemesanan unit dan pemotongan stok suku cadang. |
| **Authentication & AuthZ** | 1. Session Cookie<br>2. JWT (Stateless)<br>3. OAuth2 | **JWT (Access Token) + RBAC Guard** | **Alasan:** Arsitektur stateless dengan JWT memudahkan komunikasi API antara frontend Vite dan backend NestJS. Otorisasi peran ditangani via custom decorator `@Roles(...)` dan `RolesGuard` yang memeriksa 8 peran pengguna secara ketat. |
| **External AI Service** | 1. Local LLM (Ollama)<br>2. Gemini API / OpenAI API | **Google Gemini API / OpenAI API** | **Alasan:** Sesuai batasan proposal (Sub-bab 2.4 & 2.6), aplikasi tidak melatih model sendiri melainkan menggunakan API siap pakai. Model LLM dipanggil sebagai layanan pendukung (*read-only*) untuk konversi bahasa natural ke filter kendaraan dan rekomendasi spesifikasi. |

---

## 3. Local Development Environment Architecture (XAMPP + Node.js)

### 3.1 Konfigurasi Database XAMPP
* **Software:** XAMPP for Windows (Apache + MariaDB/MySQL).
* **Host:** `localhost` / `127.0.0.1`
* **Port:** `3306`
* **Default User:** `root`
* **Default Password:** `""` (kosong tanpa password)
* **Database Target:** `automobil_db`
* **Collation:** `utf8mb4_unicode_ci`
* **Web GUI Manager:** `http://localhost/phpmyadmin`

### 3.2 Struktur Koneksi Prisma (`backend/src/database/prisma/schema.prisma`)
```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}
```

Variabel Lingkungan (`backend/.env`):
```env
PORT=5000
NODE_ENV=development

# MySQL Local Connection via XAMPP
DATABASE_URL="mysql://root:@localhost:3306/automobil_db"

# JWT Secret & Expiration
JWT_SECRET="automobil_super_secret_jwt_key_2026"
JWT_EXPIRES_IN="7d"

# AI Assistant API Key
GEMINI_API_KEY="your-gemini-api-key-here"
```

---

## 4. Database Schema & Relational Design

Arsitektur skema basis data dirancang secara terintegrasi mencakup seluruh 11 modul fungsional:

### 4.1 Entity Relationship Diagram (ERD Overview)

```mermaid
erDiagram
    User ||--o{ Profile : has
    User ||--o{ Lead : manages
    User ||--o{ Quotation : creates
    User ||--o{ Booking : handles
    User ||--o{ WorkOrder : assigned_mechanic

    Brand ||--o{ VehicleModel : contains
    VehicleModel ||--o{ VehicleVariant : offers
    VehicleVariant ||--o{ VehicleUnit : tracks_units
    VehicleUnit ||--o{ VehicleStatusHistory : logs_mutation
    VehicleUnit ||--o{ Booking : reserved_for
    VehicleUnit ||--o{ TestDriveSchedule : tested_with

    Customer ||--o{ Lead : initiates
    Customer ||--o{ Inquiry : submits
    Customer ||--o{ Quotation : receives
    Customer ||--o{ Booking : places
    Customer ||--o{ TradeInVehicle : offers
    Customer ||--o{ Handover : receives_car
    Customer ||--o{ WorkOrder : requests_service

    Lead ||--o{ FollowUp : tracks
    Quotation ||--o{ QuotationItem : lists
    Quotation ||--o{ Booking : converts_to
    Booking ||--o{ SalesOrder : issues
    SalesOrder ||--o{ PaymentTransaction : generates_payments
    SalesOrder ||--o{ FinancingApplication : finances
    Booking ||--o{ RefundRequest : subject_to

    SalesOrder ||--o{ Handover : fulfills
    Handover ||--o{ Warranty : activates
    Warranty ||--o{ ServiceReminder : schedules

    WorkOrder ||--o{ WorkOrderItem : contains
    SparePart ||--o{ WorkOrderItem : allocated_to
    SparePart ||--o{ SparePartUsageHistory : logs_stock
```

### 4.2 Data Models Breakdown (30 Core Models)

1. **IAM & Master:** `User`, `Role (Enum)`, `Profile`, `AuditLog`.
2. **Katalog & Inventaris:** `Brand`, `VehicleModel`, `VehicleVariant`, `VehicleUnit`, `VehicleStatusHistory`.
3. **CRM:** `Customer`, `Lead`, `Inquiry`, `FollowUp`.
4. **Penjualan:** `Quotation`, `QuotationItem`, `Booking`, `SalesOrder`.
5. **Test Drive:** `TestDriveSchedule`.
6. **Pembiayaan & Tukar Tambah:** `FinancingApplication`, `TradeInVehicle`.
7. **Finansial:** `PaymentTransaction`, `RefundRequest`.
8. **Purna Jual:** `Handover`, `HandoverChecklist`, `Warranty`, `ServiceReminder`.
9. **Bengkel & Suku Cadang:** `WorkOrder`, `WorkOrderItem`, `SparePart`, `SparePartCategory`, `SparePartUsageHistory`.

### 4.3 Database Enums (State Machines)
* `Role`: `CUSTOMER`, `SALES`, `SALES_MANAGER`, `INVENTORY_STAFF`, `FINANCE_STAFF`, `WORKSHOP_STAFF`, `ADMIN`, `MANAGEMENT`
* `VehicleStatus`: `AVAILABLE`, `RESERVED`, `SOLD`, `INACTIVE`
* `LeadStatus`: `LEAD`, `INQUIRY`, `CONTACTED`, `INTERESTED`, `NEGOTIATION`, `BOOKING`, `SOLD`, `LOST`
* `TestDriveStatus`: `REQUESTED`, `CONFIRMED`, `RESCHEDULED`, `COMPLETED`, `CANCELLED`
* `QuotationStatus`: `DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `EXPIRED`, `CONVERTED`
* `BookingStatus`: `PENDING_PAYMENT`, `CONFIRMED`, `CANCELLED`, `REFUNDED`, `COMPLETED`
* `PaymentStatus`: `PENDING_VERIFICATION`, `PARTIAL_PAID`, `PAID_FULL`, `REFUNDED`
* `WorkOrderStatus`: `PENDING`, `IN_PROGRESS`, `WAITING_PARTS`, `COMPLETED`, `CANCELLED`

---

## 5. Core Business Invariants & Transaction Guarantees (ACID)

Untuk menjamin integritas data sistem, logika bisnis backend NestJS mengimplementasikan 4 invariant krusial:

### 5.1 Invariant 1: Reservasi Unit Kendaraan (TC-INV-01)
* **Aturan:** Suatu unit fisik kendaraan (`VehicleUnit`) hanya dapat dipesan jika statusnya saat itu adalah `AVAILABLE`.
* **Implementasi:** Dieksekusi di dalam `prisma.$transaction`:
  ```typescript
  return await this.prisma.$transaction(async (tx) => {
    const unit = await tx.vehicleUnit.findUnique({ where: { id: unitId } });
    if (!unit || unit.status !== VehicleStatus.AVAILABLE) {
      throw new BadRequestException('Unit kendaraan tidak tersedia untuk di-booking.');
    }
    // Update status ke RESERVED
    await tx.vehicleUnit.update({
      where: { id: unitId },
      data: { status: VehicleStatus.RESERVED },
    });
    // Catat mutasi riwayat
    await tx.vehicleStatusHistory.create({
      data: {
        unitId,
        previousStatus: VehicleStatus.AVAILABLE,
        newStatus: VehicleStatus.RESERVED,
        reason: `Reserved by Booking #${bookingNumber}`,
        changedById: userId,
      },
    });
    // Buat record Booking
    return await tx.booking.create({ data: bookingData });
  });
  ```

### 5.2 Invariant 2: Pemotongan Stok Suku Cadang Bengkel (TC-INV-02)
* **Aturan:** Ketika Surat Perintah Kerja (`WorkOrder`) diselesaikan (`COMPLETED`), stok suku cadang yang digunakan wajib diverifikasi mencukupi, lalu dipotong secara atomik, dan dicatat pada riwayat pemakaian.
* **Implementasi:**
  ```typescript
  return await this.prisma.$transaction(async (tx) => {
    const workOrder = await tx.workOrder.findUnique({
      where: { id: workOrderId },
      include: { items: { include: { sparePart: true } } },
    });
    
    for (const item of workOrder.items) {
      if (item.sparePart.stockQuantity < item.quantity) {
        throw new BadRequestException(`Stok suku cadang ${item.sparePart.name} tidak mencukupi.`);
      }
      // Kurangi stok
      await tx.sparePart.update({
        where: { id: item.sparePartId },
        data: { stockQuantity: { decrement: item.quantity } },
      });
      // Catat log mutasi suku cadang
      await tx.sparePartUsageHistory.create({
        data: {
          sparePartId: item.sparePartId,
          workOrderId: workOrder.id,
          quantityUsed: item.quantity,
          previousStock: item.sparePart.stockQuantity,
          remainingStock: item.sparePart.stockQuantity - item.quantity,
        },
      });
    }
    return await tx.workOrder.update({
      where: { id: workOrderId },
      data: { status: WorkOrderStatus.COMPLETED },
    });
  });
  ```

### 5.3 Invariant 3: Otorisasi Diskon Berjenjang (Discount Approval)
* **Aturan:** 
  * Diskon $\le \text{Rp } 5.000.000$: Langsung berstatus `APPROVED` dan dapat diproses oleh Sales.
  * Diskon $> \text{Rp } 5.000.000$: Otomatis berstatus `PENDING_APPROVAL` dan memerlukan persetujuan eksplisit dari `SALES_MANAGER`.

### 5.4 Invariant 4: Penjadwalan Uji Coba Kendaraan (Test Drive Buffer)
* **Aturan:**
  * Unit kendaraan uji harus berstatus `AVAILABLE`.
  * Wajib terdapat jeda penyangga (*buffer*) minimal **2 jam** di antara dua jadwal *test drive* pada unit kendaraan yang sama untuk persiapan unit dan kebersihan interior.

---

## 6. Local Project Directory Structure (Monorepo Layout)

Struktur repositori diatur rapi dan terpisah secara independen antara frontend dan backend untuk mencegah konflik dependensi:

```text
autodealer-apps/
├── docs/                                  # Dokumentasi Spesifikasi & Arsitektur
│   ├── Kelompok 1 - AutoMobil.pdf        # Dokumen Proposal Asli
│   ├── PROJECT_SPECIFICATION.md           # Ekstraksi Lengkap Spesifikasi Proyek
│   └── TECHNICAL_DESIGN.md                # Dokumen Desain Teknis & Panduan Ini
├── backend/                               # Backend REST API (NestJS + Prisma)
│   ├── src/
│   │   ├── common/                        # Guards, Interceptors, Decorators, Filters
│   │   │   ├── decorators/roles.decorator.ts
│   │   │   ├── guards/jwt-auth.guard.ts
│   │   │   ├── guards/roles.guard.ts
│   │   │   └── filters/http-exception.filter.ts
│   │   ├── database/                      # Prisma Service & Schema
│   │   │   ├── prisma/
│   │   │   │   ├── schema.prisma          # Skema MySQL Prisma
│   │   │   │   └── seed.ts                # Seeder Data 8 Role & Data Dummy
│   │   │   └── prisma.service.ts
│   │   ├── modules/                       # 11 Modul Fungsional Bisnis
│   │   │   ├── auth/                      # IAM & Login
│   │   │   ├── user/                      # User & Profile Management
│   │   │   ├── vehicle/                   # Master Mobil & Inventaris
│   │   │   ├── crm/                       # Leads, Inquiry, Follow-up
│   │   │   ├── sales/                     # Quotation, Booking, Sales Order
│   │   │   ├── test-drive/                # Pengujian Mobil
│   │   │   ├── finance/                   # Pembayaran & Finansial
│   │   │   ├── after-sales/               # Handover, Garansi, Reminder
│   │   │   ├── workshop/                  # Work Order Bengkel
│   │   │   ├── spare-parts/               # Inventaris Suku Cadang
│   │   │   ├── reports/                   # 15 Laporan Operasional
│   │   │   └── ai-assistant/              # Integrasi LLM API
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/                              # Frontend Client SPA (Vite + React + TS)
│   ├── src/
│   │   ├── assets/                        # Logo, Ilustrasi Mobil, Favicon
│   │   ├── components/
│   │   │   ├── auth/                      # Form Login, Register, Role Selector
│   │   │   ├── common/                    # Navbar Publik, Footer, ThemeToggle
│   │   │   ├── dashboard/                 # Sidebar Operasional, Stats Card, Charts
│   │   │   ├── layout/                    # DashboardLayout, PublicLayout
│   │   │   └── ui/                        # Komponen shadcn (Button, Dialog, Sheet, Table)
│   │   ├── context/                       # AuthContext, ThemeContext, LanguageContext
│   │   ├── hooks/                         # useAuth, useVehicles, useToast
│   │   ├── lib/                           # Axios Client, Utils, Formatters (IDR)
│   │   ├── pages/
│   │   │   ├── public/                    # Katalog Publik, Landing Page, AI Chatbot
│   │   │   ├── auth/                      # Halaman Login/Register
│   │   │   └── operations/                # Halaman Backoffice Peran (CRM, Inventory, Sales, Bengkel)
│   │   ├── types/                         # TypeScript Interfaces & Enums
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
└── package.json                           # Root Scripts (Helper lokal)
```

---

## 7. Panduan Menjalankan Lingkungan Lokal (Step-by-Step Local Setup)

Karena proyek ini tidak dideploy ke cloud dan menggunakan MySQL via XAMPP, berikut alur kerja standarnya:

### Langkah 1: Jalankan XAMPP
1. Buka aplikasi **XAMPP Control Panel**.
2. Klik tombol **Start** pada modul **Apache** dan modul **MySQL**.
3. Pastikan port `3306` aktif (indikator warna hijau).
4. Buka peramban di `http://localhost/phpmyadmin` untuk memverifikasi bahwa MySQL berjalan normal.

### Langkah 2: Buat Basis Data di phpMyAdmin
Jalankan query SQL berikut di tab SQL phpMyAdmin:
```sql
CREATE DATABASE IF NOT EXISTS `automobil_db` 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;
```

### Langkah 3: Setup & Jalankan Backend (NestJS + Prisma)
1. Buka terminal di folder `backend/`:
   ```bash
   cd backend
   npm install
   ```
2. Buat file `.env` dari `.env.example`:
   ```env
   PORT=5000
   DATABASE_URL="mysql://root:@localhost:3306/automobil_db"
   JWT_SECRET="automobil_secret_key_2026"
   JWT_EXPIRES_IN="7d"
   GEMINI_API_KEY="isi_dengan_api_key_gemini_opsional"
   ```
3. Generate Prisma Client dan jalankan migrasi tabel ke MySQL:
   ```bash
   npx prisma migrate dev --name init
   ```
4. Jalankan seeder untuk mengisi akun default 8 role dan data awal katalog mobil:
   ```bash
   npx prisma db seed
   ```
5. Jalankan server backend:
   ```bash
   npm run start:dev
   ```
   *Backend REST API akan berjalan aktif di `http://localhost:5000`*.

### Langkah 4: Setup & Jalankan Frontend (Vite + React)
1. Buka terminal baru di folder `frontend/`:
   ```bash
   cd frontend
   npm install
   ```
2. Pastikan file `.env` di frontend mengarah ke backend lokal:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
3. Jalankan server frontend:
   ```bash
   npm run dev
   ```
   *Frontend antarmuka web akan berjalan di `http://localhost:5173`*.

---

## 8. Pembagian Tanggung Jawab Tim Pengembang (Team Work Breakdown)

> **Catatan Penegasan Realitas Eksekusi:**  
> Pembagian kerja personal manusia di proposal akademik (Sub-bab 1.7 & 7.1) merupakan **formalitas administratif**. Dalam pelaksanaan nyata, pengerjaan teknis, desain, dan deliverable berada di tangan **Tim Agen AI sepenuhnya** di bawah arahan **Tino** (*Technical Lead*) bersama agen spesialis (*PM, Budi, Farhan, Deden, Surya, Tama, Putra*). Tabel di bawah ini mencatat pemetaan formalitas proposal terhadap domain deliverable:

| Anggota Tim | Tanggung Jawab Teknis | Cakupan Deliverable |
| :--- | :--- | :--- |
| **Revaldi Winata**<br>*(Backend Lead & PM)* | • Pembuatan skema Prisma MySQL & relasi database.<br>• Implementasi REST API NestJS untuk 11 modul.<br>• Penerapan logic invariant ACID transaksi, booking, dan bengkel.<br>• Konfigurasi JWT Auth, RBAC Guards, dan hashing.<br>• Integrasi endpoint AI Assistant ke LLM API. | Modul IAM, Inventory API, CRM API, Sales API, Workshop API, Database Migrations, Seeder. |
| **Faiz Rizqi Hanafi**<br>*(Frontend Lead)* | • Desain layout responsif (*Public Showroom & Backoffice Dashboard*).<br>• Implementasi komponen katalog kendaraan, filter dinamis, dan dialog detail.<br>• Pembuatan antarmuka CRM (Kanban Pipeline, log aktivitas).<br>• Halaman formulir Booking, Test Drive, dan SPK Bengkel.<br>• Integrasi widget chat interaktif AI Vehicle Assistant. | UI/UX Design System, Pages, State Management, API Client Integration (Axios/React Query). |
| **Rendy Wijaya**<br>*(QA & Documentation)* | • Penyusunan skenario uji (*test matrix & test cases*).<br>• Pengujian fungsional modul dan validasi formulir input.<br>• Pengujian invariant dan integritas stok suku cadang & ketersediaan unit.<br>• Pelaporan cacat (*bug tracking*) dan verifikasi perbaikan.<br>• Dokumentasi teknis, panduan instalasi lokal, dan User Manual. | QA Test Reports, Defect Logs, User Documentation, Slide Presentasi Ujian. |

---

## 9. Rekomendasi Arsitektural Tino (Verdict & Summary)

Sebagai Technical Lead, rekomendasi saya untuk kelancaran pengembangan ini adalah:

1. **Keep It Simple & Focused on Local:** Karena sistem berjalan di lokal via XAMPP tanpa tuntutan *cloud deployment*, kita tidak memerlukan orkestrasi kompleks seperti Docker, Kubernetes, atau Nginx reverse proxy. Arsitektur **Vite React (5173) + NestJS (5000) + MySQL XAMPP (3306)** adalah kombinasi paling stabil, cepat dikembangkan, dan mudah dipresentasikan saat demonstrasi ujian.
2. **Strict Transaction Boundaries:** Pastikan Budi (Principal Backend Engineer) dan tim backend selalu membungkus logika reservasi unit mobil dan penyelesaian *Work Order* bengkel dalam `prisma.$transaction`. Ini mencegah inkonsistensi data inventaris di MySQL.
3. **Seeder Data yang Realistis:** Siapkan data awal (*seed data*) yang lengkap di `seed.ts` (mencakup minimal 8 akun untuk masing-masing peran, 10 unit mobil dengan berbagai status, serta master data suku cadang). Ini akan mempermudah Farhan (Frontend) menguji UI dan mempermudah Tama (QA) melakukan validasi sistem tanpa harus menginput data satu per satu dari awal.
4. **Graceful Fallback untuk AI Assistant:** Karena AI Vehicle Assistant bergantung pada koneksi internet ke LLM API, implementasikan fallback query SQL pencarian teks biasa (`LIKE %keyword%`) pada backend jika terjadi kegagalan koneksi atau limit kuota API.

Dokumen ini siap dijadikan pedoman bersama untuk fase eksekusi pengembangan.
