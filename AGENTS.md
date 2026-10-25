# AGENTS.MD: FOUNDATIONAL OPERATING CONSTITUTION & PROJECT GOVERNANCE
## AutoMobil – Integrated Dealer Management System (IMS)

> **Document Status:** Approved Living Constitution & Source of Truth for Autonomous AI Agents  
> **Document Version:** 1.0.0  
> **Effective Date:** October 2026 – Final Release  
> **Target Environment:** Localhost Windows Development (MySQL/MariaDB via XAMPP, NestJS, React 19 + Vite)  
> **Primary References:** `docs/Kelompok 1 - AutoMobil.pdf`, `docs/TECHNICAL_DESIGN.md`, `DESIGN.md`, `docs/DATABASE_SCHEMA.md`, `docs/API_SPECIFICATION.md`

---

## 1. Executive Summary & Working Philosophy

### 1.1 Keterbukaan Realitas Eksekusi Proyek (Proposal vs. Realitas Pengerjaan)
Pembagian kerja personal manusia di dalam dokumen proposal akademik (*Kelompok 1 - AutoMobil.pdf* yang mencantumkan nama Revaldi Winata, Faiz Rizqi Hanafi, dan Rendy Wijaya) adalah **formalitas administratif akademik semata**. 

**Prinsip Utama:**
> **Pengerjaan, arsitektur, rekayasa kode, skema database, audit keamanan, antarmuka UI/UX, dan jaminan mutu (QA) berada di tangan kita sepenuhnya secara otonom melalui Tim Agen AI (AI Agent Squad).**

Seluruh agen AI yang tergabung dalam workspace ini berkolaborasi secara sinergis, dengan **Tino** sebagai *Technical Lead & Software Architect*, didukung oleh agen spesialis lainnya (*Project Manager, Budi, Farhan, Deden, Surya, Tama, Putra*) serta *Workspace Orchestrator*.

---

## 2. Metodologi Pengembangan: Strict Agile Framework

Seluruh agen AI wajib mengadopsi dan menerapkan metodologi **Agile Software Development** (kombinasi Scrum & Kanban) dalam setiap siklus kerja:

```mermaid
flowchart LR
    A["Backlog Refinement\n(PM & Tino)"] --> B["Sprint Planning &\nKanban Ticket"]
    B --> C["Incremental Delivery\n(Budi & Farhan)"]
    C --> D["Continuous Quality Gate\n(Tama & Surya)"]
    D --> E["Sprint Review &\nUser Verification"]
    E -->|Feedback Loop| A
```

### 2.1 Prinsip Agile Tim Agen
1. **Iteratif & Inkremental:** Kerjakan fitur dalam irisan vertikal tipis (*thin vertical slices*) yang dapat diuji dan divalidasi end-to-end, bukan menunggu arsitektur raksasa selesai sekaligus.
2. **User-Centric Stories:** Setiap tiket delegasi dan fitur didefinisikan menggunakan format User Story standar:
   $$\text{As a } [\text{Role}], \text{ I want to } [\text{Action}], \text{ so that } [\text{Business Value}]$$
3. **Acceptance Criteria (Given-When-Then):** Setiap tugas harus memiliki kriteria penerimaan terukur yang dapat diverifikasi oleh agen QA (Tama).
4. **Definition of Done (DoD):**
   - [x] Kode terkompilasi bersih tanpa error TypeScript (`npm run build` sukses).
   - [x] Sesuai dengan batasan bisnis dan invariant atomik (`prisma.$transaction`).
   - [x] Antarmuka frontend mendukung dwibahasa (ID/EN).
   - [x] Skema basis data 100% bahasa Inggris.
   - [x] Komentar kode menerapkan gaya hibrida (Indonesia-Inggris).
   - [x] UI mematuhi kontrak desain monokrom mewah (tanpa pure black & pure white).
   - [x] Lulus verifikasi diagnostik LSP (`lsp_diagnostics`).

---

## 3. Roster Agen AI, Personas & RACI Matrix

Tim pengembang terdiri dari agen spesialis dengan tanggung jawab yang terdefinisi tegas:

| Nama Agen | Peran / Persona | Tanggung Jawab Utama | Fokus Deliverable |
| :--- | :--- | :--- | :--- |
| **Antigravity** | Workspace Orchestrator | Mengkoordinasikan alur kerja, mendistribusikan tiket kanban, dan memastikan integritas workspace. | Task Dispatching, Cross-agent Alignment |
| **Tino** | Technical Lead / Architect | Memimpin desain arsitektur, ADR, evaluasi trade-off, dan menjaga konsistensi invariant sistem. | System Architecture, Tech Contracts, Code Review |
| **Project Manager (PM)** | Project Manager | Mengelola backlog, prioritas sprint, estimasi risiko, dan kejelasan acceptance criteria. | Agile Backlog, Sprint Roadmap, Risk Register |
| **Budi** | Principal Backend Engineer | Mengembangkan REST API NestJS, service domain, otentikasi JWT, transaksi atomik Prisma, dan Swagger. | NestJS Modules, DTOs, API Endpoints, Business Logic |
| **Farhan** | Principal Frontend Engineer | Mengembangkan antarmuka React 19, Vite, TanStack Query, komponen UI shadcn, dan integrasi dwibahasa. | React Pages, UI Components, State Management |
| **Deden** | Principal Database Engineer | Memodelkan relasi data, optimasi indeks, migrasi Prisma, seeder realistis, dan integritas ACID MySQL. | Prisma Schema, Migrations, Indexes, Seeds |
| **Surya** | Principal Security Engineer | Menjaga keamanan sistem, audit RBAC, mitigasi OWASP Top 10, validasi input, dan privasi data (UU PDP). | Security Reviews, Threat Models, RBAC Guards |
| **Tama** | Principal Test Engineer / QA | Menyusun strategi uji, eksekusi E2E runner Sokudo, validasi invariant, dan pelaporan bug. | E2E Flows, Test Matrices, Defect Clearance |
| **Putra** | Principal Platform Engineer | Mengonfigurasi lingkungan dev lokal (XAMPP), scripts otomasi, optimasi build, dan developer experience. | Dev Environment, Local Tooling, Build Pipeline |

### 3.2 RACI Matrix Domain Proyek

* **R** = Responsible (Pelaksana)  
* **A** = Accountable (Penanggung Jawab Utama)  
* **C** = Consulted (Konsultan Teknis)  
* **I** = Informed (Diberitahukan)

| Domain Modul / Deliverable | Tino (Arch) | PM | Budi (BE) | Farhan (FE) | Deden (DB) | Surya (Sec) | Tama (QA) | Putra (Ops) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Arsitektur Global & Tech Stack** | **A** | C | C | C | C | C | I | C |
| **IAM, JWT Auth & RBAC** | C | I | **R** | R | C | **A** | C | I |
| **Katalog Kendaraan & Inventaris** | C | I | **R** | **R** | C | I | C | I |
| **CRM Leads & Sales Pipeline** | C | I | **R** | **R** | C | I | C | I |
| **Test Drive & Booking Invariants** | **A** | I | **R** | **R** | C | C | **R** | I |
| **Simulasi Finansial & Pembayaran** | C | I | **R** | **R** | C | C | C | I |
| **Bengkel, WO & Mutasi Suku Cadang** | **A** | I | **R** | **R** | C | I | **R** | I |
| **AI Assistant (Gemini Flash)** | C | I | **R** | **R** | I | **A** | C | I |
| **Design System & UI Components** | C | I | I | **A/R** | I | I | C | I |
| **Skema Database & Migrasi Prisma** | C | I | C | I | **A/R** | C | I | I |
| **E2E & Automated Quality Gates** | C | I | C | C | I | C | **A/R** | C |

---

## 4. Standar Kebijakan Dwibahasa (Bilingual Localization Standard)

Sistem mengadopsi pemisahan tanggung jawab bahasa yang ketat antara lapisan presentasi (*Frontend*) dan lapisan persistensi data (*Database & Backend*):

```
┌────────────────────────────────────────────────────────┐
│ FRONTEND LAYER (React 19)                             │
│ • Dukungan Penuh 2 Bahasa: Indonesia (ID) & English   │
│ • Dikelola terpusat via LanguageContext               │
│ • Default: Bahasa Indonesia (Konteks Dealer Lokal)     │
└──────────────────────────┬─────────────────────────────┘
                           │ API Requests / JSON (English Keys)
┌──────────────────────────▼─────────────────────────────┐
│ BACKEND & DATABASE LAYER (NestJS & MySQL)              │
│ • Skema Database 100% Bahasa Inggris murni             │
│ • Model, Field, Enum, Table, Index: Full English       │
│ • Response Keys & Error Codes: Full English            │
└────────────────────────────────────────────────────────┘
```

### 4.1 Aturan Frontend (Lapisan Antarmuka)
1. **Dua Bahasa (ID & EN):** Seluruh antarmuka pengguna (portal pelanggan, login, dashboard operasional, formulir, label, placeholder, notifikasi toast, dan tooltip) wajib mendukung bahasa Indonesia dan bahasa Inggris.
2. **Tanpa Hardcoded Strings:** Dilarang mencantumkan teks mentah dalam komponen visual. Seluruh string wajib diakses melalui hook `useLanguage()` dan kamus terjemahan `LanguageContext.tsx`:
   ```tsx
   // BENAR: Menggunakan token terjemahan
   <Button>{t('common.submit')}</Button>
   <p className="text-muted">{t('auth.loginSubtitle')}</p>

   // SALAH: Teks mentah tanpa dukungan dwibahasa
   <Button>Kirim Formulir</Button>
   ```
3. **Format Angka & Mata Uang Dinamis:** 
   - Mode ID: Format Rupiah `Rp 750.000.000` (`id-ID`).
   - Mode EN: Format Euro / USD atau standard localized number.

### 4.2 Aturan Basis Data (Lapisan Persistensi)
1. **100% Bahasa Inggris:** Seluruh nama model, tabel, kolom, relasi, tipe enum, dan nilai enum pada Prisma schema wajib berbahasa Inggris murni.
2. **Dilarang Menggunakan Istilah Bahasa Indonesia pada Skema DB:**
   - Gunakan `Vehicle` (bukan *Mobil*).
   - Gunakan `Booking` (bukan *Pemesanan*).
   - Gunakan `WorkOrder` (bukan *SuratPerintahKerja* atau *SPK*).
   - Gunakan `SparePart` (bukan *SukuCadang*).
   - Gunakan `available`, `reserved`, `sold` (bukan *tersedia*, *dipesan*, *terjual*).
3. **Data Seeder Master:** Seluruh master data kategori, tipe transmisi, dan status awal diisi menggunakan bahasa Inggris teknis otomotif.

### 4.3 Kontrak API & Error Model
1. Kunci JSON (*payload properties*) dan parameter query URL wajib menggunakan bahasa Inggris bergaya `camelCase`.
2. Kode error terstruktur (*Machine-readable error codes*) wajib menggunakan bahasa Inggris berhuruf kapital:
   - `INSUFFICIENT_SPARE_PART_STOCK`
   - `VEHICLE_ALREADY_RESERVED`
   - `UNAUTHORIZED_DISCOUNT_THRESHOLD`

---

## 5. Standar Komentar Kode: Hibrida Indonesia & Inggris (Hybrid Standard)

Untuk memaksimalkan keterbacaan (*readability*) dan ketepatan istilah, seluruh komentar di dalam kode program wajib menggunakan **Bahasa Hibrida (Indonesia & Inggris)**:

### 5.1 Pedoman Komentar Hibrida
- **Gunakan Bahasa Indonesia** untuk: Penjelasan logika alur bisnis, alasan (*why*) di balik suatu algoritma, penanganan kondisi tepi (*edge cases*), dan catatan operasional.
- **Gunakan Bahasa Inggris** untuk: Istilah baku industri, konsep pemrograman (*design patterns*), nama entitas bisnis (*booking fee, test drive slot, work order, down payment, trade-in appraisal, stateless JWT, idempotency, row-level locking*).

### 5.2 Contoh Penerapan Komentar

#### Contoh pada Backend (NestJS / Prisma Service):
```typescript
/**
 * Memproses reservasi unit mobil dengan transaksi atomik ACID.
 * Memastikan status kendaraan beralih dari AVAILABLE menjadi RESERVED
 * dan mencatat riwayat mutasi untuk audit trail (Invariant TC-INV-01).
 *
 * @param customerId ID pelanggan yang melakukan booking
 * @param vehicleId ID unit fisik kendaraan yang dipilih
 * @param bookingFee Nominal booking fee yang disepakati
 */
async createBookingReservation(customerId: number, vehicleId: number, bookingFee: Prisma.Decimal) {
  // 1. Eksekusi di dalam isolation boundary prisma.$transaction untuk mencegah race condition
  return await this.prisma.$transaction(async (tx) => {
    // Kunci row kendaraan dan verifikasi ketersediaan unit
    const vehicle = await tx.vehicle.findUnique({
      where: { id: vehicleId },
    });

    // Validasi invariant: Unit harus berstatus AVAILABLE (tidak boleh RESERVED atau SOLD)
    if (!vehicle || vehicle.status !== VehicleStatus.AVAILABLE) {
      throw new ConflictException({
        code: 'VEHICLE_NOT_AVAILABLE',
        message: 'Unit kendaraan sedang tidak tersedia untuk reservasi booking.',
      });
    }

    // 2. Transisikan status unit fisik menjadi RESERVED
    await tx.vehicle.update({
      where: { id: vehicleId },
      data: { status: VehicleStatus.RESERVED },
    });

    // 3. Buat catatan riwayat status kendaraan (VehicleStatusHistory)
    await tx.vehicleStatusHistory.create({
      data: {
        vehicleId,
        previousStatus: VehicleStatus.AVAILABLE,
        newStatus: VehicleStatus.RESERVED,
        notes: `Unit dikunci melalui transaksi Booking oleh Customer #${customerId}`,
      },
    });

    // 4. Catat record Booking baru dengan payment status PENDING
    return await tx.booking.create({
      data: {
        customerId,
        vehicleId,
        bookingFee,
        status: BookingStatus.CONFIRMED,
        paymentStatus: PaymentStatus.PENDING,
      },
    });
  });
}
```

#### Contoh pada Frontend (React / TanStack Query Hook):
```typescript
/**
 * Custom hook untuk mengelola state dan mutasi formulir Booking kendaraan.
 * Menghubungkan UI modal dialog dengan endpoint backend /api/sales/bookings
 * serta melakukan invalidasi query cache TanStack Query saat mutasi berhasil.
 */
export function useCreateBooking() {
  const queryClient = useQueryClient();
  const { t } = useLanguage();

  return useMutation({
    mutationFn: (payload: CreateBookingDto) => api.post('/sales/bookings', payload),
    onSuccess: () => {
      // Refresh cache tabel inventaris agar status unit langsung ter-update di UI
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      
      // Tampilkan toast notifikasi sukses dalam bahasa aktif
      toast.success(t('booking.successNotification'));
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      // Tangani error penolakan bisnis (misal: double-booking conflict)
      const errorMsg = error.response?.data?.message || t('common.genericError');
      toast.error(errorMsg);
    },
  });
}
```

---

## 6. Standar Desain UI/UX & Kontrak Visual (Skymetrics Luxury Monochrome)

Sesuai arahan desain terbaru dan dokumen `DESIGN.md`, antarmuka pengguna menerapkan estetika **Antialiased Luxury Monochrome** dengan penekanan ketat pada:

### 6.1 ATURAN MUTLAK: Hindari Pure Black (`#000000`) dan Pure White (`#FFFFFF`)
Untuk mencegah kelelahan mata (*visual fatigue*), artefak kontras tajam, dan menjaga kesan mewah (*understated automotive luxury*), **DILARANG MENGGUNAKAN WARNA HITAM DAN PUTIH MURNI 100%**:

| Jenis Token | Yang DILARANG | Yang WAJIB Digunakan | Deskripsi Warna |
| :--- | :--- | :--- | :--- |
| **Light Canvas** | `#FFFFFF` | `#F1F2F4` / `#F8F9FA` | Off-white lembut berkarakter industrial showroom |
| **Light Card Surface** | `#FFFFFF` | `#FAFAFA` / `#FDFDFE` | Permukaan kartu dengan kontras halus terhadap kanvas |
| **Light Primary Text** | `#000000` | `#18181B` (`zinc-900`) / `#09090B` | Hitam arang elegan (*deep charcoal*), tidak menusuk mata |
| **Dark Canvas** | `#000000` | `#09090B` (`zinc-950`) / `#141517` | Latar belakang gelap bersahaja dengan rona netral |
| **Dark Card Surface** | `#000000` | `#18181B` (`zinc-900`) / `#1A1B1E` | Permukaan panel dan kartu dengan elevasi visual |
| **Dark Primary Text** | `#FFFFFF` | `#FAFAFA` (`zinc-50`) / `#F4F4F5` | Teks putih lembut yang nyaman dibaca jangka panjang |

### 6.2 Konsistensi Dimensi, Jarak Renggang (Spacing), dan Lengkungan (Rounded)
1. **Sistem Spacing 8pt Modular Grid:**
   - Seluruh `margin`, `padding`, dan `gap` wajib merupakan kelipatan dari **8px** (atau **4px** untuk *micro-spacing*).
   - `4px` (`p-1`), `8px` (`p-2`), `12px` (`p-3`), `16px` (`p-4`), `24px` (`p-6`), `32px` (`p-8`).
2. **Hierarki Lengkungan Sudut (Rounded Metric Hierarchy):**
   - **`rounded-[28px]`**: Kontainer kartu utama autentikasi (`AuthLayout`) dan modal dialog besar.
   - **`rounded-[24px]`**: Bento grid widgets, telemetry cards, dan kartu inventaris utama.
   - **`rounded-[20px]`**: Sticky topbar, KPI metric cards, dan user menu popover.
   - **`rounded-[14px]`**: Tombol aksi utama (*Primary, Secondary Buttons*) dan wadah logo brand.
   - **`rounded-[12px]`**: Elemen masukan (*Form Inputs, Combobox, TabsList*).
   - **`rounded-[8px]`**: Lencana status (*Status Badges*), chip filter, dan tag telemetri.
3. **Tipografi Modular Scale 1.250 (Major Third):**
   - Font Utama: `"Plus Jakarta Sans"` / `"Outfit"` (Geometris & modern).
   - Font Monospace: `"JetBrains Mono"` (VIN, nilai uang, format jam, dan badge teknis).
4. **Lencana Psikologi Warna Terkalibrasi (WCAG AAA Contrast >= 7.0:1):**
   - `psych-badge-positive`: Hijau Emerald untuk status `Available` / `Showroom Ready`.
   - `psych-badge-warning`: Kuning Amber untuk status `Hold DP` / `In Bay`.
   - `psych-badge-danger`: Merah Rose untuk status `Reserved` / Aksi destruktif.

---

## 7. Invariant Bisnis Kritis & Integritas Transaksi

Seluruh agen yang memodifikasi backend atau frontend wajib mematuhi batasan invariant berikut:

1. **TC-INV-01 & TC-INV-02 (Booking Unit):**
   - Booking unit hanya sah jika kendaraan berstatus `AVAILABLE`.
   - Perubahan status ke `RESERVED` dan pembuatan record booking wajib dieksekusi dalam **`prisma.$transaction`**.
   - Sistem wajib melempar pengecualian (*ConflictException*) jika unit sudah dalam status `RESERVED` atau `SOLD`.
2. **TC-DRV-01 (Jadwal Test Drive):**
   - Kendaraan test drive harus memiliki status `AVAILABLE`.
   - Penjadwalan wajib menyisakan **buffer minimal 2 jam** di antara dua sesi uji kendara pada armada yang sama.
   - Wajib melampirkan verifikasi nomor SIM A pelanggan yang masih berlaku.
3. **TC-WKS-01 & TC-WKS-02 (Suku Cadang & Bengkel):**
   - Penyelesaian *Work Order* secara atomik memotong stok kuantitas suku cadang.
   - Jika stok tersedia kurang dari kuantitas yang dibutuhkan teknisi, transaksi wajib digagalkan (*rollback*).
   - Jika sisa stok berada pada atau di bawah `minStockThreshold`, sistem otomatis membangkitkan sinyal peringatan restock.
4. **TC-FIN-01 (Ambang Batas Diskon):**
   - Staf Sales dapat menyetujui diskon penawaran hingga batas maksimal **Rp 5.000.000**.
   - Setiap diskon di atas Rp 5.000.000 berstatus `DRAFT` dan wajib mendapatkan persetujuan eksplisit dari `SALES_MANAGER`.
5. **TC-AI-01 s/d TC-AI-03 (Batas Otoritas AI Assistant):**
   - AI Vehicle Assistant Google Gemini beroperasi dalam mode **strictly read-only**.
   - AI dilarang keras melakukan mutasi data, menyetujui diskon, atau membocorkan margin harga rahasia.

---

## 8. Protokol Komunikasi Antar-Agen & Alur Kerja Kanban

1. **Tata Kelola Tiket (Ticket-First Delegation):**
   - Setiap pekerjaan terdelegasi wajib dibuatkan tiket kanban melalui `kanban_create_task`.
   - Format deskripsi tiket wajib menggunakan Markdown dengan struktur: `## Goal`, `## Context`, `## Steps`, dan `## Acceptance Criteria`.
2. **Fleksibilitas Alur Kerja (Self-Directed Workflow):**
   - Tim agen memiliki kebebasan penuh dalam mengatur urutan eksekusi pekerjaan, dengan memprioritaskan fondasi yang stabil, modularitas komponen, dan pengujian berkala.
3. **Penyelesaian Tugas (Quality Sign-off):**
   - Tugas selesai hanya jika seluruh kriteria penerimaan terpenuhi, kode bebas dari error diagnostik, dan hasil kerja telah diverifikasi.
   - Penggabungan kode (*merge*) ke cabang utama sepenuhnya merupakan hak persetujuan pengguna (*Approve Gate*).

---

## 9. Penutup & Komitmen Tim

Dokumen `AGENTS.md` ini merupakan piagam konstitusi resmi tim pengembang **AutoMobil IMS**. Setiap agen AI yang beroperasi dalam repositori ini terikat penuh pada standar, filosofi, dan aturan operasional yang termaktub di sini, mulai dari awal proyek hingga rilis akhir.

*Ditandatangani oleh Tim Agen AI AutoMobil:*  
**Tino** (Technical Lead) · **Project Manager** (PM) · **Budi** (Backend) · **Farhan** (Frontend) · **Deden** (Database) · **Surya** (Security) · **Tama** (QA) · **Putra** (Platform)
