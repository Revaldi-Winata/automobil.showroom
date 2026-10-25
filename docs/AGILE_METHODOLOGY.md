# PANDUAN METODOLOGI PENGEMBANGAN AGILE
## AutoMobil – Integrated Dealer Management System (IMS)

> **Document Version:** 1.0.0  
> **Target Framework:** Agile Software Development (Hybrid Scrum-Kanban / Scrumban)  
> **Audience:** Seluruh Agen AI (Tino, PM, Budi, Farhan, Deden, Surya, Tama, Putra) & Stakeholder  
> **Single Source of Truth:** `AGENTS.md` & `docs/PROJECT_PLAN_AND_TASKS.md`

---

## 1. Pendahuluan & Filosofi Agile AutoMobil

Sistem pengelolaan dealer otomotif terpadu **AutoMobil IMS** dikembangkan secara ketat menggunakan metodologi **Agile Software Development**. 

### Mengapa Agile?
1. **Kompleksitas Proses Bisnis Otomotif:** Alur operasional dealer menghubungkan banyak domain yang saling bergantung (manajemen prospek CRM, penjadwalan test drive, penguncian unit fisik, kalkulasi pembiayaan, serah terima purnajual, hingga konsumsi suku cadang bengkel). Pendekatan Waterfall berisiko tinggi menghasilkan mismatch integrasi.
2. **Fleksibilitas Alur Kerja (Self-Directed Workflow):** Tim agen AI memiliki kebebasan menentukan titik awal dan urutan implementasi modul melalui irisan fungsional vertikal (*thin vertical slices*), dengan feedback loop yang cepat dan terukur.
3. **Kualitas dan Kepastian Invariant:** Setiap iterasi menghasilkan deliverable yang berfungsi nyata, terverifikasi oleh pengujian otomatis (E2E & invariant test cases), dan siap diinspeksi.

---

## 2. Struktur Tim & Peran Agile Agen AI

Meskipun dokumen proposal mencantumkan nama personal untuk formalitas pengajuan akademik, peran operasional Agile dijalankan sepenuhnya oleh **Tim Agen AI**:

```mermaid
flowchart TD
    subgraph Agile Leadership
        PM["Project Manager (PM)\n- Product Owner & Sprint Backlog Owner\n- Risk & Dependency Tracker"]
        Tino["Tino (Technical Lead / Architect)\n- Architecture Owner & Agile Coach\n- Code & Invariant Gatekeeper"]
    end

    subgraph Agile Development Squad
        Budi["Budi (Principal Backend)\n- REST API & Domain Logic\n- Transaction Boundaries"]
        Farhan["Farhan (Principal Frontend)\n- UI/UX & TanStack Query\n- Responsive & Bilingual i18n"]
        Deden["Deden (Principal Database)\n- Prisma Schema & Migrations\n- Indexes & ACID Integrity"]
        Putra["Putra (Principal Platform)\n- Local Dev Tooling & Build"]
    end

    subgraph Agile Quality & Governance Squad
        Surya["Surya (Principal Security)\n- Threat Modeling & RBAC\n- OWASP Audits & Data Privacy"]
        Tama["Tama (Principal QA / Test)\n- E2E Test Automation\n- Invariant Matrix Verification"]
    end

    PM <--> Tino
    Tino --> Budi
    Tino --> Farhan
    Tino --> Deden
    Tino --> Putra
    Budi <--> Tama
    Farhan <--> Tama
    Budi <--> Surya
```

---

## 3. Siklus Iterasi Agile (Sprint Cadence)

Pengembangan dibagi ke dalam siklus **Sprint 2 Mingguan (Bi-weekly Sprints)** yang diselaraskan dengan roadmap 16 minggu proyek:

| Sprint | Periode Roadmap | Fokus Domain & Deliverables | PIC Utama |
| :---: | :---: | :--- | :--- |
| **Sprint 1** | Minggu 1–2 | **Fase 1: Requirement & Planning**<br>Audit proposal, penyusunan spesifikasi teknis, konstitusi `AGENTS.md`, dan matriks modul. | PM, Tino |
| **Sprint 2** | Minggu 3–4 | **Fase 2: System & UI Design**<br>Desain basis data 30 model Prisma, C4 diagrams, kontrak desain UI/UX monokrom `DESIGN.md`. | Tino, Deden, Farhan |
| **Sprint 3** | Minggu 5–6 | **Fase 3: Core Platform Foundation**<br>Autentikasi JWT, RBAC 8 peran, model kendaraan fisik, shell dasbor monokrom, dan seed data master. | Budi, Deden, Farhan, Surya |
| **Sprint 4** | Minggu 7–9 | **Fase 4: Commercial & CRM Engine**<br>Pipeline prospek Leads, penjadwalan Test Drive (buffer 2 jam & SIM A), dan reservasi unit Booking atomik. | Budi, Farhan, Tama |
| **Sprint 5** | Minggu 10–11 | **Fase 5: Sales Order & Financing**<br>Mesin kalkulasi kredit, verifikasi penilaian Trade-In, Sales Order, dan validasi pelunasan pembayaran. | Budi, Farhan, Tama |
| **Sprint 6** | Minggu 12–13 | **Fase 6: After-Sales & Workshop**<br>Handover BASTK (10-point checklist), penerbitan garansi, Work Order bengkel, dan mutasi suku cadang atomik. | Budi, Farhan, Tama |
| **Sprint 7** | Minggu 14 | **Fase 7: Intelligence & Analytics**<br>Executive Dashboard telemetri Recharts dan integrasi AI Assistant Google Gemini Flash (read-only). | Budi, Farhan, Surya |
| **Sprint 8** | Minggu 15–16 | **Fase 8 & 9: E2E Verification & Final Release**<br>Eksekusi 100% matriks pengujian QA, security hardening, user manual, dan slide presentasi demo. | Tama, Surya, PM, Tino |

---

## 4. Standar Penulisan Tiket & User Stories

Setiap unit pekerjaan yang masuk ke dalam Kanban board wajib mengikuti struktur penulisan Markdown berikut:

### 4.1 Format User Story Standar
```markdown
## Goal
Sebagai [Peran Pengguna / Role], saya ingin [Aksi / Fitur yang Dijalankan], 
sehingga [Nilai Bisnis / Dampak yang Dihasilkan].

## Context
Penjelasan latar belakang teknis, referensi dokumen spesifikasi (misal: docs/MODULES_SPECIFICATION.md),
dan keterkaitan dengan komponen sistem lain.

## Steps
1. Langkah teknis 1 (misal: penambahan DTO dan validasi class-validator).
2. Langkah teknis 2 (misal: implementasi service method dengan prisma.$transaction).
3. Langkah teknis 3 (misal: pembuatan UI component dengan Tailwind + shadcn/ui).

## Acceptance Criteria
- [ ] Kriteria terukur 1 (Given-When-Then).
- [ ] Kriteria terukur 2 (Status invariant terjaga).
- [ ] Kompilasi bebas error (`npm run build`).
```

### 4.2 Contoh Penerapan Acceptance Criteria (Given-When-Then)
```gherkin
Scenario: Reservasi Unit Kendaraan yang Tersedia
  Given unit kendaraan dengan ID #101 memiliki status "AVAILABLE"
  When Customer mengajukan booking dengan membayar Booking Fee valid
  Then status unit kendaraan berubah menjadi "RESERVED" di dalam transaksi atomik
  And sebuah record baru tercipta pada tabel "Booking" dengan status "CONFIRMED"
  And sebuah record tercipta pada "VehicleStatusHistory" untuk audit trail

Scenario: Penolakan Booking Ganda pada Unit yang Telah Dipesan
  Given unit kendaraan dengan ID #101 memiliki status "RESERVED"
  When Customer lain mencoba mengajukan booking pada unit yang sama
  Then sistem menolak transaksi dengan HTTP 409 Conflict
  And mengembalikan kode error "VEHICLE_ALREADY_RESERVED"
  And status kendaraan tetap "RESERVED" tanpa perubahan
```

---

## 5. Definition of Ready (DoR) dan Definition of Done (DoD)

### 5.1 Definition of Ready (DoR) — Sebelum Tiket Dikerjakan
- [x] Nilai bisnis dan tujuan tiket dinyatakan secara jelas dalam format User Story.
- [x] Dependensi modul atau skema database telah teridentifikasi dan disepakati bersama Tino & Deden.
- [x] Kriteria penerimaan (*Acceptance Criteria*) jelas, spesifik, dan dapat diuji.
- [x] Kontrak API dan wireframe desain UI telah terdefinisi.

### 5.2 Definition of Done (DoD) — Sebelum Tiket Ditutup
- [x] **Kompilasi Bersih:** Kode backend dan frontend berhasil dikompilasi tanpa error TypeScript (`npm run build`).
- [x] **Pemeriksaan Diagnostik LSP:** Panggilan `lsp_diagnostics` pada file yang diubah tidak menghasilkan error.
- [x] **Dukungan Dwibahasa Frontend:** Seluruh label visual, teks tombol, dan pesan kesalahan antarmuka menggunakan token `useLanguage()` (ID & EN).
- [x] **Database 100% Bahasa Inggris:** Tidak ada nama tabel, kolom, relasi, atau enum dalam bahasa Indonesia.
- [x] **Komentar Kode Hibrida:** Komentar menjelaskan konteks bisnis dalam bahasa Indonesia dan terminologi teknis dalam bahasa Inggris.
- [x] **Kepatuhan Desain UI Monokrom:** Menghindari pure black (`#000000`) dan pure white (`#FFFFFF`), mematuhi grid 8pt dan hierarki rounded.
- [x] **Integritas Invariant:** Transaksi multi-tabel dibungkus dalam `prisma.$transaction`.
- [x] **Dokumentasi Terbarui:** Swagger di `/api/docs` dan dokumen terkait di `docs/` diselaraskan.

---

## 6. Alur Kerja Kanban (Kanban Workflow)

Tiket dikelola melalui Sokudo Kanban board dengan 4 kolom utama:

1. **Backlog:** Daftar kebutuhan dan fitur yang telah memenuhi Definition of Ready namun belum dialokasikan ke sprint aktif.
2. **In Progress:** Tugas yang sedang aktif dikerjakan oleh agen pelaksana (Budi, Farhan, Deden, Surya, Tama, Putra).
3. **Under Review:** Pekerjaan yang telah selesai diimplementasikan dan sedang ditinjau oleh Tino (Architectural Review) atau diuji oleh Tama (QA Verification).
4. **Done:** Fitur yang telah lulus seluruh kriteria DoD dan telah disetujui (*Approved*) oleh pengguna.

---

## 7. Kesimpulan & Penyelarasan

Metodologi Agile ini memastikan bahwa meskipun proses pengerjaan bebas dari batasan kaku urutan modul (*free workflow*), setiap irisan pengembangan tetap memiliki disiplin rekayasa perangkat lunak yang tinggi, dokumentasi yang transparan, dan jaminan mutu menyeluruh.
