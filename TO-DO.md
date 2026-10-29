# AUTO DEALER (AUTOMOBIL) – MASTER AGENT ORCHESTRATION & TO-DO ROADMAP
> **Dokumen Panduan Eksekusi Utama untuk Agen AI & Tim Pengembang**  
> **Referensi Utama:** Proposal Proyek *Kelompok 1 - AutoMobil.pdf* (PT. SolusiWeb Teknologi 2026)  
> **Suplemen Teknis:** [docs/SYSTEM_DESIGN.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/SYSTEM_DESIGN.md), [docs/MODULES_SPECIFICATION.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/MODULES_SPECIFICATION.md), [docs/API_SPECIFICATION.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/API_SPECIFICATION.md), [docs/DATABASE_SCHEMA.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/DATABASE_SCHEMA.md), [docs/ARCHITECTURE.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/ARCHITECTURE.md), [DESIGN.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/DESIGN.md)

---

## 1. Ringkasan Eksekutif & Prinsip Desain
AutoMobil adalah **Integrated Dealer Management System (IMS)** berbasis web yang menyatukan seluruh siklus hidup operasional dealer otomotif modern:
* **Decoupled Monorepo:** Backend NestJS 10 + Prisma ORM (MySQL 8.x) di `/backend`, Frontend React 19 + Vite 6 + Tailwind CSS + shadcn/ui di `/frontend`.
* **Strict Monochrome Luxury Design:** Tunduk 100% pada [DESIGN.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/DESIGN.md) — Palet monokrom hitam, putih, abu-abu netral (`zinc-950` s.d. `zinc-100`). **DILARANG** menggunakan warna aksen saturasi tinggi (seperti biru cerah, ungu, dsb.).
* **8 Peran Pengguna (RBAC):** `CUSTOMER`, `SALES`, `SALES_MANAGER`, `INVENTORY_STAFF`, `FINANCE_STAFF`, `WORKSHOP_STAFF`, `ADMIN`, `MANAGEMENT`.
* **External AI Guardrails:** AI Vehicle Assistant ditenagai Google Gemini Flash (`@google/genai`) dalam mode *strictly read-only* (pencarian bahasa natural, rekomendasi, komparasi unit, dan CTA ke test drive/inquiry). Dilarang keras melakukan mutasi transaksi atau mengakses margin rahasia.

---

## 2. Matriks Kepemilikan & Tanggung Jawab Tim (WBS - Proposal vs Realitas Eksekusi)

> **Catatan Tata Kelola & Integritas Kerja (Lihat `AGENTS.md`):**  
> Pembagian personel nama manusia di proposal akademik (*Faiz, Revaldi, Rendy*) adalah **formalitas administratif akademik semata**.  
> **Pengerjaan teknis, desain arsitektur, implementasi sistem, basis data, keamanan, dan QA berada di tangan Tim Agen AI sepenuhnya:**  
> • **Tino** (Technical Lead / Architect) · **PM** (Project Manager / Agile Backlog)  
> • **Budi** (Principal Backend) · **Farhan** (Principal Frontend)  
> • **Deden** (Principal Database) · **Surya** (Principal Security)  
> • **Tama** (Principal QA / Testing) · **Putra** (Principal Platform / DevOps)  
> *Tabel berikut mencatat pemetaan formalitas proposal terhadap deliverable yang dieksekusi oleh Agen AI:*

| Personel | Peran Utama | Area Kepemilikan & Batasan Pekerjaan |
| :--- | :--- | :--- |
| **Faiz Rizqi Hanafi** | Frontend Public & Customer Portal Lead | **Halaman Depan / Publik Pelanggan (Customer-Facing Portal):** Landing page showroom, katalog mobil & filter interaktif, detail spesifikasi unit, formulir pengajuan test drive, simulasi kredit interaktif, form inquiry, portal login/register pelanggan, dan antarmuka AI Assistant Chat drawer. *(Faiz TIDAK mengerjakan dasbor backoffice internal).* |
| **Revaldi Winata** | Backend Core, Lead Architect & Full Backoffice Lead | **Backend Core & Seluruh Dasbor Backoffice ERP Staf:** Arsitektur NestJS, migrasi & model Prisma ORM, JWT auth, RBAC guards, transaksi atomik multi-tabel, seluruh endpoint REST API, dan antarmuka Backoffice internal untuk 7 peran staf (`/backoffice/*`). |
| **Rendy Wijaya** | Quality Assurance & Documentation Lead | **QA, Pengujian Otomatis/Manual & Dokumentasi:** Matriks pengujian test case, uji konkurensi (two-phase locking stok, alokasi suku cadang), validasi RBAC, pelacakan defect/bug, User Manual 8 peran, dan sign-off verifikasi deliverable. |

---

## 3. Prioritas Pengembangan (Feature Prioritization - Proposal Bab 4.2)

1. **Priority 1: Core Platform**
   - Modul 1: Identity & Access Management (IAM)
   - Modul 2: Vehicle & Inventory Management
   - Modul 3: Customer Relationship Management (CRM)
2. **Priority 2: Sales Operation**
   - Modul 4: Sales Management (Opportunity, Quotation, Booking, Sales Order)
   - Modul 5: Test Drive Management (Request, Reschedule, Konfirmasi, Feedback)
3. **Priority 3: Financial & Supporting Sales**
   - Modul 6: Financing & Trade-In Management (Simulasi Kredit, Penilaian Appraisal Mobil Lama)
   - Modul 7: Transaction & Financial Management (Pencatatan Pembayaran, Booking Fee, Verifikasi, Refund)
4. **Priority 4: After-Sales Operation**
   - Modul 8: After-Sales Management (Serah Terima BASTK, Garansi 3 Tahun, Pengingat Servis)
   - Modul 9 & 10: Workshop & Spare Parts (Work Order, Mekanik, Mutasi Stok Suku Cadang Dua Tahap)
5. **Priority 5: Intelligence & Reporting**
   - Modul 11: Executive Dashboard & 15 Laporan Operasional
   - Modul 12: AI Vehicle Assistant (Gemini Flash Natural Language Search & Discovery)

---

## 4. Status Fase Proyek 16 Minggu (Proposal Bab 5.2 & 5.4)

- [x] **Fase 1: Requirement and Planning (Minggu 1–2)**
  - [x] Audit dan validasi Proposal Proyek (`Kelompok 1 - AutoMobil.pdf`).
  - [x] Gap analysis dan penyusunan spesifikasi teknis lengkap (`docs/`).
  - [x] Pemetaan 11 functional modules, 8 peran, 10 out-of-scope, 12 future enhancements, dan 15 laporan operasional.
- [x] **Fase 2: System and UI Design (Minggu 3–4)**
  - [x] Desain skema basis data relasional 30 model dan 20 enum Prisma (`docs/DATABASE_SCHEMA.md` & `backend/src/database/prisma/schema.prisma`).
  - [x] Desain C4 diagrams, sequence flow, dan state machines (`docs/SYSTEM_DESIGN.md` & `docs/ARCHITECTURE.md`).
  - [x] Kontrak Desain UI/UX Monokromatik 100% Hitam Putih (`DESIGN.md`).
  - [x] Setup fondasi proyek bersih: NestJS + Prisma ORM + React 19 Vite + shadcn/ui.
  - [x] Sinkronisasi basis data MySQL XAMPP (autodealer_db:3306) sukses.
- [x] **Fase 3: Core Platform Development (Minggu 5-6)** `[COMPLETED]`
  - [x] Backend Auth & IAM module: stateless JWT, Bcrypt, 8-role RBAC guards (`@Roles()`), `@CurrentUser()`.
  - [x] Backend Users module: internal staff management & soft-deactivation (ADMIN only).
  - [x] Backend Vehicles module: Brands, Models, Variants master data and showroom vehicle inventory API with multi-filters and atomic `prisma.$transaction` status transitions.
  - [x] Frontend Luxury Monochrome layout shells: `PublicLayout`, `AuthLayout` (card `rounded-[28px]`), `DashboardLayout` (Skymetrics Dealership OS standard).
  - [x] Frontend Auth views: Quick 8-role demo login switcher, credential login, customer self-registration.
  - [x] Frontend Public Vehicle Catalog: multi-criteria filter bar, search, price range, and responsive luxury vehicle cards grid.
  - [x] Frontend Vehicle Detail view: technical specifications sheet, photo gallery, action CTAs.
  - [x] Frontend Backoffice Dashboard views: Overview cockpit telemetry, Vehicle Inventory management table with Add Vehicle modal and status mutation dialog, Admin Users management table with staff provisioning.
- [x] **Fase 4: CRM and Sales Development (Minggu 7–9)** `[COMPLETED]`
- [x] **Fase 5: Transaction and Financial Development (Minggu 10–11)** `[COMPLETED]`
- [x] **Fase 6: After-Sales & Workshop Development (Minggu 12–13)** `[COMPLETED - SPRINT 6]`
- [x] **Fase 7: Reporting & AI Development (Minggu 14)** `[COMPLETED - SPRINT 7]`
- [x] **Fase 8: Integration and Quality Assurance (Minggu 15)** `[COMPLETED - SPRINT 8]`
- [x] **Fase 9: Finalization, Deployment & Documentation (Minggu 16)** `[COMPLETED - SPRINT 8]`

---

## 5. Rincian Checklist Implementasi Per Modul (Untuk Agen AI)

### Modul 1: Identity & Access Management (IAM)
*Proposal Bab 2.3.1 & 3.1 | PIC: Revaldi (Backend/Backoffice) & Faiz (Login Portal)*
- [x] Model Prisma `User` (email, password hash, role, isActive, phone).
- [x] Stateless JWT Strategy & Roles Guard (`@Roles()`).
- [x] Registrasi pelanggan publik (`POST /api/auth/register`) dengan resolusi identitas NIK/email walk-in.
- [x] Autentikasi multi-peran (`POST /api/auth/login`) mengembalikan JWT + payload peran.
- [x] Profil pengguna aktif (`GET /api/auth/me`).
- [x] Manajemen staf backoffice oleh Admin (`GET /api/users`, `POST /api/users`, `PATCH /api/users/:id`).
- [x] Audit Log trails (`AuditLog` model).
- [x] Halaman login & registrasi portal publik dengan estetika monokrom (Faiz/Farhan).
- [x] Halaman manajemen pengguna & hak akses di Backoffice Admin (Revaldi/Farhan).

### Modul 2: Vehicle & Inventory Management
*Proposal Bab 2.3.2 & 3.2 | PIC: Revaldi (Backend/Backoffice) & Faiz (Katalog Publik)*
- [x] Model Prisma: `Brand`, `VehicleModel`, `VehicleVariant`, `Vehicle`, `VehiclePhoto`, `VehicleStatusHistory`.
- [x] Siklus status kendaraan: `AVAILABLE` $\rightarrow$ `HOLD_PENDING_PAYMENT` $\rightarrow$ `RESERVED` $\rightarrow$ `RESERVED_FOR_DELIVERY` $\rightarrow$ `SOLD` / `MAINTENANCE` / `INACTIVE`.
- [x] Endpoint REST: `GET /api/vehicles`, `POST /api/vehicles`, `PATCH /api/vehicles/:id/status`, master data routes.
- [x] Implementasi filter pencarian kendaraan di backend (merek, rentang harga, transmisi, tipe bahan bakar, status ketersediaan).
- [x] Manajemen foto kendaraan (upload multipart, set primary photo, max 10 foto).
- [x] Tampilan katalog publik interaktif dengan grid kartu monokrom dan filter multi-kriteria (Faiz/Farhan).
- [x] Halaman detail spesifikasi unit mobil lengkap dengan galeri foto (Faiz/Farhan).
- [x] Halaman manajemen inventaris showroom & pelacakan status unit di Backoffice (Revaldi/Farhan).

### Modul 3: Customer Relationship Management (CRM)
*Proposal Bab 2.3.3 & 3.3 | PIC: Revaldi (Backend/Backoffice) & Faiz (Formulir Prospek)*
- [x] Model Prisma: `Customer`, `Lead`, `Inquiry`, `FollowUp`.
- [x] Klasifikasi customer: `PROSPECT`, `ACTIVE`, `INACTIVE`.
- [x] Sumber prospek (`LeadSource`): `WALK_IN`, `WEBSITE_CATALOG`, `AI_ASSISTANT`, `PHONE_INQUIRY`, `SOCIAL_MEDIA`, `REFERRAL`.
- [x] Pipeline stages: `LEAD` $\rightarrow$ `INQUIRY` $\rightarrow$ `CONTACTED` $\rightarrow$ `INTERESTED` $\rightarrow$ `NEGOTIATION` $\rightarrow$ `BOOKING` $\rightarrow$ `SOLD` / `LOST`.
- [ ] Endpoint Inquiry: `POST /api/crm/inquiries` (publik), `GET /api/crm/inquiries`, `PATCH /api/crm/inquiries/:id/status`.
- [ ] Endpoint Lead & Follow-Up: `GET /api/crm/leads`, `POST /api/crm/leads`, `PATCH /api/crm/leads/:id/assign`, `PATCH /api/crm/leads/:id/pipeline-status`, `POST /api/crm/leads/:id/follow-ups`.
- [ ] Formulir kontak & pengajuan inquiry unit di katalog publik (Faiz).
- [ ] Tampilan Kanban Pipeline CRM Sales dan daftar riwayat kontak follow-up di Backoffice (Revaldi).

### Modul 4: Test Drive Management
*Proposal Bab 2.3.5 & 3.5 | PIC: Revaldi (Backend/Backoffice) & Faiz (Modal Uji Kendara)*
- [x] Model Prisma: `TestDrive`.
- [x] Siklus status: `REQUESTED` $\rightarrow$ `CONFIRMED` $\rightarrow$ `RESCHEDULED` $\rightarrow$ `COMPLETED` / `CANCELLED`.
- [ ] Endpoint: `POST /api/test-drives`, `PATCH /api/test-drives/:id/status`, `POST /api/test-drives/:id/complete`.
- [ ] Validasi benturan jadwal (buffer 2 jam antar-sesi pada unit fisik yang sama).
- [ ] Perekaman nomor SIM A, feedback kepuasan customer, dan konversi ke penerbitan Quotation.
- [ ] Modal/form pengajuan jadwal test drive interaktif pada halaman detail mobil (Faiz).
- [ ] Kalender & tabel manajemen jadwal test drive di Backoffice Sales (Revaldi).

### Modul 5: Sales, Quotation & Booking Management
*Proposal Bab 2.3.4 & 3.4 | PIC: Revaldi (Backend/Backoffice) & Faiz (Flow Booking Publik)*
- [x] Model Prisma: `Quotation`, `Booking`, `SalesOrder`.
- [x] Aturan ambang diskon: Staf Sales maks Rp 5.000.000, > Rp 5.000.000 wajib approval Sales Manager.
- [x] Aturan Two-Phase Reservation: Soft Lock 24 jam (`HOLD_PENDING_PAYMENT`) $\rightarrow$ Hard Lock 7 hari (`RESERVED`) pasca verifikasi booking fee.
- [ ] Endpoint Quotation: `POST /api/sales/quotations`, `PATCH /api/sales/quotations/:id/approve`.
- [ ] Endpoint Booking: `POST /api/sales/bookings`, `PATCH /api/sales/bookings/:id/confirm`, `PATCH /api/sales/bookings/:id/cancel`.
- [ ] Endpoint Sales Order: `POST /api/sales/orders` (mengunci kesepakatan final, rekonsiliasi booking fee & trade-in allowance).
- [ ] Job pembersih kedaluwarsa booking (cron) untuk membebaskan unit jika pembayaran melebihi 24 jam.
- [ ] Alur checkout pemesanan unit (Booking Flow) dan instruksi transfer di Customer Portal (Faiz).
- [ ] Dasbor pemrosesan penawaran harga (Quotation generator), approval manager, dan penerbitan Sales Order di Backoffice (Revaldi).

### Modul 6: Financing & Trade-In Management
*Proposal Bab 2.3.6 & 3.6 | PIC: Revaldi (Backend/Backoffice) & Faiz (Widget Simulasi)*
- [x] Model Prisma: `FinancingApplication`, `TradeInRecord`.
- [x] Algoritma simulasi cicilan kredit (DP, pokok pinjaman, total bunga tenor, angsuran per bulan).
- [x] Alur trade-in pra-SO: `PENDING_INSPECTION` $\rightarrow$ `APPRAISED` $\rightarrow$ `OFFERED` $\rightarrow$ `ACCEPTED` / `REJECTED`.
- [x] Endpoint Simulasi: `POST /api/financing/calculate-simulation`.
- [x] Endpoint Aplikasi Kredit: `POST /api/financing/applications`, `GET /api/financing/applications`, `PATCH /api/financing/applications/:id/status`.
- [x] Endpoint Trade-In: `POST /api/trade-in/appraise`, `PATCH /api/trade-in/:id/approve`.
- [x] Widget kalkulator simulasi kredit interaktif di halaman mobil (Faiz).
- [x] Formulir permohonan trade-in mandiri oleh customer di katalog (Faiz).
- [x] Antarmuka input inspeksi appraisal mobil lama dan verifikasi kredit leasing di Backoffice (Revaldi).

### Modul 7: Transaction & Financial Management
*Proposal Bab 2.3.7 & 3.7 | PIC: Revaldi (Backend/Backoffice) & Faiz (Upload Bukti Bayar)*
- [x] Model Prisma: `Payment`, `Refund`.
- [x] Tipe pembayaran: `BOOKING_FEE`, `DOWN_PAYMENT`, `SETTLEMENT`, `SERVICE_FEE`.
- [x] Metode: `BANK_TRANSFER`, `CASH`, `LEASING`.
- [x] Endpoint Pembayaran: `POST /api/payments` (upload slip transfer), `PATCH /api/payments/:id/verify`.
- [x] Endpoint Refund: `POST /api/payments/:id/refund`.
- [x] Endpoint Ringkasan Finansial: `GET /api/payments/summary` (total sales, total received, outstanding balance, discounts, booking fees, revenue summary).
- [x] Halaman riwayat pembayaran & formulir upload bukti transfer pelanggan (Faiz).
- [x] Dasbor verifikasi slip pembayaran kasir, pencatatan piutang, dan manajemen refund di Backoffice Finance (Revaldi).

### Modul 8: After-Sales Management (Handover, Warranty & Reminders)
*Proposal Bab 2.3.8 & 3.8 | PIC: Revaldi (Backend/Backoffice) & Faiz (Status Garansi Pemilik)*
- [x] Model Prisma: `VehicleHandover`, `Warranty`, `ServiceReminder`.
- [x] Protokol Serah Terima 10-Titik (kebersihan, toolkit, STNK/BASTK, kunci ganda, buku manual, P3K, bensin 1/4, edukasi fitur, tanda tangan).
- [x] Otomasi Garansi 3 Tahun / 100.000 KM dan pengingat servis pertama (30 hari / 1.000 KM) saat handover tuntas.
- [ ] Endpoint Handover: `POST /api/after-sales/handovers`, `PATCH /api/after-sales/handovers/:id/complete`.
- [ ] Endpoint Garansi & Servis: `GET /api/after-sales/warranties/:id`, `GET /api/after-sales/reminders`, `POST /api/after-sales/reminders/:id/send`, `POST /api/after-sales/service-bookings`.
- [ ] Halaman informasi garansi dan jadwal servis di akun profil pemilik kendaraan (Faiz).
- [ ] Formulir digital checklist handover 10-titik dan manajemen pengingat servis di Backoffice (Revaldi).

### Modul 9 & 10: Workshop & Spare Parts Management
*Proposal Bab 2.3.9 & 3.9 | PIC: Revaldi (Backend/Backoffice)*
- [x] Model Prisma: `WorkOrder`, `WorkOrderPart`, `SparePartCategory`, `SparePart`, `SparePartStockHistory`.
- [x] Alokasi stok dua tahap: Pemotongan stok otomatis saat WO beralih ke `IN_PROGRESS` (`ALLOCATION_WORK_ORDER`), dan pengembalian otomatis saat dibatalkan (`RESTOCK_REVERSAL`).
- [x] Safety Stock Monitoring: Peringatan otomatis jika `stockQuantity <= minStockThreshold`.
- [x] Endpoint Work Order: `POST /api/workshop/work-orders`, `POST /api/workshop/work-orders/:id/parts`, `PATCH /api/workshop/work-orders/:id/start`, `PATCH /api/workshop/work-orders/:id/complete`, `PATCH /api/workshop/work-orders/:id/cancel`.
- [x] Endpoint Suku Cadang: `GET /api/spare-parts`, `POST /api/spare-parts/:id/adjust-stock`, `GET /api/spare-parts/alerts/low-stock`.
- [x] Dasbor antrian servis, penugasan teknisi/mekanik, dan kalkulasi biaya jasa servis di Backoffice Workshop (Revaldi).
- [x] Manajemen katalog suku cadang, audit mutasi stok, dan monitor peringatan stok kritis di Backoffice (Revaldi).

### Modul 11: Executive Dashboard & 15 Laporan Operasional
*Proposal Bab 2.3.10 & 3.10a-b | PIC: Revaldi (Backend & UI Backoffice)*
- [x] Endpoint ringkasan KPI eksekutif dealer (`GET /api/reports/dashboard` & `GET /api/reporting/kpi`).
- [x] Implementasi 15 Rute Laporan Operasional terfilter (`GET /api/reports/:reportType`):
  1. `GET /api/reports/sales` (Laporan Transaksi Penjualan)
  2. `GET /api/reports/sales-performance` (Laporan Kinerja Tenaga Penjual)
  3. `GET /api/reports/sales-pipeline` (Laporan Funnel Pipeline CRM)
  4. `GET /api/reports/inventory` (Laporan Stok & Perputaran Unit Showroom)
  5. `GET /api/reports/customers` (Laporan Data & Klasifikasi Pelanggan)
  6. `GET /api/reports/inquiries` (Laporan Minat & Pertanyaan Masuk)
  7. `GET /api/reports/test-drives` (Laporan Pelaksanaan & Konversi Uji Kendara)
  8. `GET /api/reports/bookings` (Laporan Pesanan & Perolehan Booking Fee)
  9. `GET /api/reports/financing` (Laporan Pengajuan & Persetujuan Leasing)
  10. `GET /api/reports/trade-in` (Laporan Tukar Tambah & Hasil Penilaian)
  11. `GET /api/reports/payments` (Laporan Mutasi Penerimaan Pembayaran & Refund)
  12. `GET /api/reports/revenue` (Laporan Konsolidasi Pendapatan Penjualan vs Bengkel)
  13. `GET /api/reports/after-sales` (Laporan BASTK Serah Terima & Garansi Aktif)
  14. `GET /api/reports/workshop` (Laporan Produktivitas Servis & Jam Jasa Mekanik)
  15. `GET /api/reports/spare-parts` (Laporan Penggunaan & Perputaran Suku Cadang)
- [x] Filter global pada setiap laporan: rentang tanggal (`startDate`, `endDate`), status, ID model mobil, ID customer, ID sales rep.
- [x] Fitur ekspor data laporan dalam format CSV / JSON terstruktur.
- [x] Visualisasi dasbor eksekutif monokrom menggunakan Recharts (Area, Bar, Line) di Backoffice (Revaldi).

### Modul 12: AI Vehicle Assistant
*Proposal Bab 2.3.11 & 3.10c-d | PIC: Revaldi (Backend Guardrail) & Faiz (Chat Drawer)*
- [x] Integrasi Google Gemini Flash API (`@google/genai`).
- [x] Model Prisma: `AIChatSession`, `AIChatMessage`.
- [x] Endpoint: `POST /api/ai/chat` dengan grounding konteks katalog kendaraan aktif (`AVAILABLE`).
- [x] Endpoint Komparasi: POST /api/ai/compare untuk komparasi multi-unit spesifikasi mobil.
- [x] System prompt guardrails: Menolak pertanyaan di luar otomotif, menolak manipulasi data transaksi/diskon, dan selalu menyertakan ajakan aksi (*CTA*) menuju Test Drive atau kontak Sales.
- [x] Antarmuka Floating Chat Drawer monokromatik di sisi kanan layar Customer Portal (Faiz).

---

## 6. Kriteria Keberterimaan Pengujian (Acceptance Criteria - Proposal Bab 4.4 | PIC: Rendy)

- [x] **AC-1 (Role Access):** Pengujian otorisasi 8 peran pengguna terbukti mematuhi matriks RBAC (HTTP 401 jika tanpa token, HTTP 403 jika di luar wewenang).
- [x] **AC-2 (Functional Fit):** Seluruh 11 functional module beroperasi sesuai spesifikasi proposal tanpa kendala logika.
- [x] **AC-3 (Business Rules):** Seluruh invariant bisnis ditegakkan (unit `AVAILABLE` untuk transaksi, approval diskon manager, pemotongan suku cadang dua tahap).
- [x] **AC-4 (Cross-Process Integrity):** Data mengalir mulus antar-modul (Inquiry $\rightarrow$ Lead $\rightarrow$ Test Drive $\rightarrow$ Quotation $\rightarrow$ Booking $\rightarrow$ Trade-In $\rightarrow$ SO $\rightarrow$ Payment $\rightarrow$ Handover $\rightarrow$ Warranty $\rightarrow$ Workshop WO).
- [x] **AC-5 (Input Validation):** Seluruh formulir input divalidasi ketat (DTO `class-validator` di backend, Zod di frontend).
- [x] **AC-6 (State Consistency):** Perubahan status entitas akurat dan mencatat jejak audit (`statusHistory`).
- [x] **AC-7 (Zero Critical Bug):** Bebas dari bug kritis yang memblokir alur operasional utama dealer.
- [x] **AC-8 (End-to-End Workflow):** Skenario penuh dari calon pembeli browsing hingga unit diservis di bengkel berjalan terintegrasi.
- [x] **AC-9 (Testing Coverage):** Meliputi uji fungsional, integrasi, konkurensi locking, dan security.
- [x] **AC-10 (Documented QA):** Hasil pengujian terdokumentasi rapi dalam matriks laporan pengujian (Rendy).
- [x] **AC-11 (Browser Compatibility):** Teruji dan stabil pada peramban web modern (Google Chrome, Microsoft Edge, Mozilla Firefox).

---

## 7. Batasan Absolut (Out of Scope - Proposal Bab 2.4)
> **PERINGATAN UNTUK AGEN AI:** Jangan pernah mengimplementasikan fitur berikut dalam milestone 16 minggu:
1. **Payroll Management:** Penggajian staf dealer.
2. **Full Accounting System:** General ledger, chart of accounts, jurnal umum, neraca keuangan, dan rekonsiliasi perbankan.
3. **Payment Gateway:** Gateway online otomatis pihak ketiga (sistem murni menggunakan pencatatan dan verifikasi transfer manual).
4. **Mobile Application:** Aplikasi mobile native Android/iOS (web responsif penuh).
5. **Multi-Branch Management:** Jaringan multi-cabang terdistribusi.
6. **LLM Development:** Pelatihan mandiri model bahasa dari awal.
7. **Hardware Integration:** Koneksi IoT ke mesin bengkel showroom.
8. **Advanced AI:** Computer vision dan voice AI telepon.
9. **Unspecified Third-Party Integration:** Integrasi pihak ketiga di luar kontrak.
10. **Enterprise System Integration:** Integrasi ERP/HR eksternal korporat.

---

## 8. Panduan Eksekusi Teknis untuk Agen AI

1. **Aturan Gaya UI (Strict Monochrome):** Gunakan class Tailwind monokrom (`bg-white`, `bg-zinc-950`, `text-zinc-900`, `border-zinc-200`, `border-zinc-800`). Jangan gunakan warna aksen biru atau ungu.
2. **Kueri Database Terisolasi:** Controller dilarang memanggil `PrismaService` secara langsung; semua pemanggilan wajib melalui Service layer.
3. **Transaksi Multi-Tabel Wajib Atomik:** Gunakan `this.prisma.$transaction(async (tx) => { ... })` untuk mutasi yang melibatkan lebih dari satu tabel (contoh: Booking, Payment, WorkOrder, SpareParts).
4. **Presisi Finansial:** Gunakan tipe data Prisma `Decimal` untuk harga kendaraan, diskon, dan biaya servis. Jangan gunakan JavaScript floating number biasa.
5. **Swagger Selalu Diperbarui:** Setiap controller baru wajib menyertakan `@ApiTags()`, `@ApiOperation()`, `@ApiBearerAuth()`, dan `@ApiResponse()`.
6. **Verifikasi Build Sebelum Commit:**
   ```bash
   # Di direktori backend
   cd backend && npm run build
   # Di direktori frontend
   cd ../frontend && npm run build
   ```
