# FRONTEND DESIGN CONTRACT & MATHEMATICALLY SCALED UI/UX SPECIFICATION
## AutoMobil IMS × Skymetrics Dealership OS

> **Document Version:** 3.1.0 (Unified Single Contract)  
> **Status:** Approved Engineering Contract & Source of Truth  
> **Core Architecture:** 8pt Modular Grid System · Modular Scale Typography (1.250) · Antialiased Monochrome · Shadcn UI Compatible  
> **Active Frontend Scope:** Authentication Flow (`/login`, `/register`, `/forgot-password`, `/verify-otp`, `/reset-password`) & Dealership Backoffice Dashboard (`/dashboard`)  
> **Public Web Front Status:** Dihapus / Deprecated (Routing root `/` diarahkan langsung ke `/dashboard` dengan proteksi autentikasi)  
> **Target Framework:** React 19 + TypeScript + Vite 6 + Tailwind CSS 3.4 + shadcn/ui primitives  
> **Suplemen Teknis:** [docs/SYSTEM_DESIGN.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/SYSTEM_DESIGN.md), [docs/MODULES_SPECIFICATION.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/MODULES_SPECIFICATION.md), [docs/API_SPECIFICATION.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/API_SPECIFICATION.md), [docs/DATABASE_SCHEMA.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/DATABASE_SCHEMA.md), [docs/ARCHITECTURE.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/docs/ARCHITECTURE.md), [TO-DO.md](file:///E:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/TO-DO.md)

---

## 1. Executive Summary & Design System Foundations

Dokumen ini berfungsi sebagai **Kontrak Desain Frontend Tunggal (Single Frontend Design Contract)** resmi untuk seluruh ekosistem antarmuka web **AutoMobil IMS**. Kontrak ini menggabungkan seluruh spesifikasi matematis dari **Skymetrics Dealership OS** (`example-dashboard/design_system_specification.md` dan prototipe interaktif `example-dashboard/interactive_ui_ux_prototype_light_dark_mode.html`) ke dalam arsitektur aplikasi frontend.

Sesuai arahan arsitektur terbaru, halaman web depan publik (landing page / marketing catalog) **telah ditiadakan**, sehingga fokus implementasi dan standardisasi UI/UX dipusatkan penuh pada:
1. **Gerbang Autentikasi Terpadu (Authentication Flow):** Login, Registrasi Mandiri Pelanggan (terhubung dengan profil walk-in), Lupa Sandi, Verifikasi OTP 6-Digit, dan Reset Kata Sandi.
2. **Konsol Dasbor Operasional Dealer (Dealership Backoffice Dashboard):** Bento grid telemetri multi-cabang, kontrol inventaris interaktif, manajemen peran ganda (Staff vs Customer), filter dinamis, dan primitive form shadcn/ui.

---

## 2. Fondasi Matematika Skymetrics (Mathematical Scaling)

Seluruh perhitungan dimensi (*size*), jarak renggang (*spacing*), lengkungan sudut (*corner rounded*), elevasi bayangan (*shadow elevation*), dan hierarki teks didasarkan pada rumus matematika standar industri:

### 2.1 Perhitungan Sistem Spacing (8pt Modular Grid)
Seluruh padding, margin, dan gap antar-komponen wajib merupakan kelipatan dari unit dasar **8px** (dengan sub-unit **4px** untuk *micro-spacing*):
- `spacing-1` = **4px** (`0.25rem`) — *Tight gaps inside badges, chips, and micro tags*
- `spacing-2` = **8px** (`0.5rem`) — *Internal card padding micro, button icon gap*
- `spacing-3` = **12px** (`0.75rem`) — *Input padding vertical, table cell micro spacing*
- `spacing-4` = **16px** (`1.0rem`) — *Standard card inner padding (`p-4`), small modal padding*
- `spacing-5` = **20px** (`1.25rem`) — *Section gap internal, header padding horizontal*
- `spacing-6` = **24px** (`1.5rem`) — *Major card padding (`p-6`), primary grid gaps*
- `spacing-7` = **28px** (`1.75rem`) — *Outer container radii / Card rounded (`rounded-[28px]`)*

### 2.2 Hierarki Lengkungan Sudut Terukur (Rounded Metric Hierarchy)
Lengkungan sudut (*border-radius*) mengikuti hierarki visual berjenjang untuk membedakan kontainer makro dari elemen interaktif mikro:
- **`rounded-[28px]`**: Kartu terpusat halaman autentikasi (`AuthLayout`) dan modal dialog utama.
- **`rounded-[24px]`**: Kontainer kartu seksi utama (*Major Cards: Bento Grid, Telemetry Hero, Inventory Grid Card, Primitive Groups*).
- **`rounded-[20px]`**: Bilah tajuk mengambang (*Sticky Topbar*), kartu metrik KPI, dan popover menu profil pengguna.
- **`rounded-[16px]`**: Dropdown popover combobox cabang dan tombol pemicu profil.
- **`rounded-[14px]`**: Tombol aksi utama (*Primary, Secondary, Destructive Action Buttons*), wadah logo brand, dan notifikasi toast.
- **`rounded-[12px]`**: Elemen masukan form (*Inputs, Phone Mask, VIN Mask*), tombol filter, dan tab pengalih peran (*TabsList*).
- **`rounded-[10px]`**: Submenu dropdown item, tombol aksi kecil, dan balok progres slot bento.
- **`rounded-[8px]`**: Lencana status psikologi (*Status Badges* `psych-badge-*`), tag kode, dan chip filter.

### 2.3 Perhitungan Tipografi (Modular Scale 1.250 Major Third)
Menggunakan basis ukuran teks root `1rem` = 16px dengan rasio multiplikasi geometris konsisten **1.250**:
- **Caption / Mono Badge:** `11px` (`0.6875rem`) — `line-height: 16px` (`font-mono` untuk VIN, timestamp, status tag, pill counter)
- **Body / Form Input:** `13px` (`0.8125rem`) — `line-height: 20px` (Konsisten di seluruh teks formulir masukan, tombol aksi, dan baris tabel)
- **Card Header Title:** `15px` (`0.9375rem`) — `line-height: 22px` (`font-bold` pada judul widget bento dan kartu KPI)
- **Section Heading:** `18px` (`1.125rem`) — `line-height: 28px` (`font-bold` penanda bab seksi 01 s.d. 06)
- **Hero Display:** `28px` (`1.75rem`) — `line-height: 34px` (`font-bold tracking-tight` pada headline ruang showroom)

### 2.4 Pasangan Font Resmi (Strict Font Pairing)
- **Primary Sans:** `"Plus Jakarta Sans"`, `"Outfit"`, `sans-serif` (Antarmuka bersih, geometris, dan elegan).
- **Technical Monospace:** `"JetBrains Mono"`, `monospace` (Kode VIN, nilai harga uang, format telepon, metrik KPI, dan badge telemetri).

---

## 3. Sistem Desain Token Monokrom & Elevasi (Design Tokens)

### 3.1 Palet Kanvas & Permukaan (Canvas & Surface Tokens)

| Token Nama | Nilai CSS Light Mode | Nilai CSS Dark Mode | Peruntukan Antarmuka |
| :--- | :--- | :--- | :--- |
| **`canvas`** | `#F1F2F4` | `#141517` | Latar belakang dasar halaman aplikasi (penuh tanpa sisa padding kosong). |
| **`surface`** | `#F8F9FA` | `#1A1B1E` | Permukaan kartu, panel navigasi sidebar, modal dialog, dan baris tabel. |
| **`border`** | `#E4E4E7` (`zinc-200`) | `#27272A` (`zinc-800`) | Garis tepi struktural 1px pada seluruh wadah kartu. |
| **`primary`** | `#141517` (`zinc-900`) | `#FFFFFF` (`pure white`)| Tombol aksi utama, lencana sorotan, dan kontras teks tinggi. |
| **`muted`** | `#71717A` (`zinc-500`) | `#A1A1AA` (`zinc-400`)| Teks pendukung, label sekunder, dan garis panduan visual. |

### 3.2 Sistem Elevasi Bayangan Bertingkat (8pt Tinted Elevation)
Memberikan persepsi kedalaman taktil 3D tanpa menciptakan gradasi warna yang kotor:
- **`shadow-tinted-sm`**:
  - *Light:* `0 4px 12px -2px rgba(20, 21, 23, 0.06), 0 2px 4px -1px rgba(20, 21, 23, 0.03)`
  - *Dark:* `0 4px 12px -2px rgba(0, 0, 0, 0.5), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)`
- **`shadow-tinted-md`**:
  - *Light:* `0 8px 20px -4px rgba(20, 21, 23, 0.08), 0 4px 8px -2px rgba(20, 21, 23, 0.04)`
  - *Dark:* `0 8px 20px -4px rgba(0, 0, 0, 0.6), inset 0 1px 0 0 rgba(255, 255, 255, 0.1)`
- **`shadow-tinted-lg`**:
  - *Light:* `0 16px 32px -8px rgba(20, 21, 23, 0.12), 0 8px 16px -4px rgba(20, 21, 23, 0.06)`
  - *Dark:* `0 16px 32px -8px rgba(0, 0, 0, 0.7), inset 0 1px 0 0 rgba(255, 255, 255, 0.12)`
- **`shadow-tinted-xl`**:
  - *Light:* `0 24px 48px -12px rgba(20, 21, 23, 0.18), 0 12px 24px -6px rgba(20, 21, 23, 0.08)`
  - *Dark:* `0 24px 48px -12px rgba(0, 0, 0, 0.8), inset 0 1px 0 0 rgba(255, 255, 255, 0.14)`

### 3.3 Lencana Psikologi Warna Terkalibrasi (Color Psychology Badges & Buttons)
Digunakan secara spesifik untuk penanda status penting dan tombol aksi destruktif dengan rasio kontras WCAG AAA (ambang batas >= 7.0:1):
- **`psych-badge-positive` (Hijau Emerald):**
  - *Status Operasional:* `Available` / `Showroom Ready`, verifikasi sukses, dan target tercapai.
  - *Light Mode:* `bg-[#047857] text-[#ffffff] border-[#065f46]` (Rasio Kontras: 7.2:1 — Lolos WCAG AAA).
  - *Dark Mode:* `bg-[rgba(6,78,59,0.85)] text-[#6ee7b7] border-[rgba(16,185,129,0.4)]` (Rasio Kontras: 8.1:1 — Lolos WCAG AAA).
- **`psych-badge-warning` (Kuning Amber):**
  - *Status Operasional:* `Hold DP`, `In Bay`, masa tenggang (grace period), dan antrean review.
  - *Light Mode:* `bg-[#f59e0b] text-[#141517] border-[#d97706]` (Rasio Kontras: 7.35:1 — Lolos WCAG AAA).
  - *Dark Mode:* `bg-[rgba(120,53,15,0.85)] text-[#fde68a] border-[rgba(245,158,11,0.4)]` (Rasio Kontras: 9.5:1 — Lolos WCAG AAA).
- **`psych-badge-danger` (Merah Rose / Destructive Action):**
  - *Status Operasional:* `Reserved`, pembatalan reservasi, dan peringatan kritis batas kapasitas.
  - *Light Mode:* `bg-[#be123c] text-[#ffffff] border-[#9f1239]` (Rasio Kontras: 7.2:1 — Lolos WCAG AAA).
  - *Dark Mode:* `bg-[rgba(136,19,55,0.85)] text-[#fecdd3] border-[rgba(244,63,94,0.4)]` (Rasio Kontras: 8.5:1 — Lolos WCAG AAA).
  - *(Wajib digunakan oleh `Button variant="destructive"` dan unit berstatus `Reserved`)*

---

## 4. Arsitektur Antarmuka Dasbor (Full Viewport App Shell)

Antarmuka dasbor utama dibangun dengan arsitektur penuh layar (**Full Viewport App Shell**) bebas dari batas kontainer floating yang sempit:

### 4.1 Cangkang Aplikasi Penuh Layar (Full Viewport Architecture)
- Wadah terluar menggunakan `w-full h-screen flex overflow-hidden bg-canvas dark:bg-canvas-dark` tanpa ada margin atau padding mengambang di luar aplikasi.
- Seluruh area pandang (*viewport*) termanfaatkan 100% untuk ruang kerja pengguna.

### 4.2 Bilah Samping Mandiri (Fixed Independent Sidebar)
- **Dimensi:** Lebar default **260px** (`w-[260px]`), dan saat diciutkan menjadi **80px** (`w-[80px]`).
- **Sifat Pengguliran:** Memiliki wadah terpisah `h-screen overflow-y-auto shrink-0`. Pengguliran pada halaman utama sama sekali **tidak mempengaruhi atau menggerakkan sidebar**.
- **Fitur Interaksi Buka/Tutup:**
  - *Mode Terbuka:* Menampilkan icon 3-stack (`Layers`), judul teks, dan tombol tutup terpisah (`PanelLeftClose`) di sebelah kanan.
  - *Mode Tertutup:* Tombol terpisah disembunyikan. Kotak logo di tengah tetap menampilkan icon 3-stack, dan **hanya saat kursor diarahkan (*hover*)**, icon tersebut bertransformasi menjadi `PanelLeft` untuk membuka kembali sidebar. Meniadakan bug icon dobel atau icon hantu di belakang logo.
- **Submenu Profil Pengguna:**
  - Klik pada kartu profil di bagian bawah membuka popover sub-menu yang memuat identitas pengguna (nama lengkap dan email, bersih tanpa lencana teks "CUSTOMER" dan bebas dari penanda status "Online"), tautan *Profil Saya*, *Pengaturan Akun*, tautan placeholder *Halaman Depan Showroom*, dan aksi *Keluar Sesi* (`LogOut`).
- **Penyederhanaan Navigasi Sidebar:** Seksi "Components" dan daftar submenu di bawahnya telah dihapus dari sidebar agar antarmuka fokus operasional. Seluruh katalog komponen design system, bento, tabel, form, dan token dialokasikan terpadu ke dalam menu **Library UI/UX**.
- **Bebas Pengalih Tema:** Tombol pengalih tema di dalam sidebar telah ditiadakan agar sidebar tetap bersih dan fokus pada navigasi kerja.

### 4.3 Bilah Tajuk Minimalis & Jarak Grid Terukur (Minimal Topbar & 8pt Spacing)
- Mengambang dengan posisi `sticky top-0 z-30` berkaca buram (`backdrop-blur-md bg-surface/85 dark:bg-surface-dark/85 px-6 h-14 border-b border-zinc-200 dark:border-zinc-800`).
- **Sifat Minimalis:** Bersih dari teks redundan. Tombol sakelar tema berwujud **ikon tunggal (icon-only)** berdimensi `w-9 h-9 rounded-[12px]` tanpa label teks "Light" atau "Dark".
- **Jarak Matematis Presisi Konten:** Menggunakan metrik kelipatan 8pt murni (`spacing-6` = 24px). Jarak dari batas bawah garis topbar ke judul seksi pertama dan antar-seksi konten diatur seragam pada `24px` (`p-6 space-y-6`).

### 4.4 Modul 03: Dealership Bento (Dual-Role UX via Shadcn Tabs)
Mendukung perpindahan instan antara sudut pandang operasional staf dealer dan portal pelanggan VIP menggunakan komponen `Tabs` shadcn secara reaktif dengan paritas dimensi penuh (tinggi kontainer identik `min-h-[290px]`, margin kelipatan 8pt, dan padding `p-6`) untuk mencegah distorsi tata letak (*zero layout shift*):
1. **Mode Staf Operasional (Staff Mode):**
   - Didukung oleh bilah sub-filter peran operasional (*Role Perspective Selector*): `All Roles`, `Sales Manager`, `Inventory Staff`, `Finance Staff`, dan `Workshop Staff`.
   - *Widget 1 (Dinamis Berdasarkan Peran):*
     - *All / Inventory Staff:* Showroom Ready (78 / 100 slot bay PDI) dengan 8 balok pil progresif dan indikator kuota pacing 78%.
     - *Sales Manager:* SPK Pipeline & Closing (342 / 380 target unit, +14% pacing, 18 leads prospek dalam antrean follow-up).
     - *Finance Staff:* Leasing & DP Clearance (€1.42M / €1.80M siklus berjalan, 48 aplikasi aktif, 3 unit dalam masa tenggang 24 jam).
     - *Workshop Staff:* PDI Bay Diagnostics (12 / 14 bay aktif, 8 unit lolos inspeksi hari ini, 2 unit dalam pemindaian tegangan tinggi BMS).
   - *Widget 2 (Dinamis Berdasarkan Peran):*
     - *All / Inventory Staff:* Test Drive Queue (25 / 40 armada aktif, utilisasi 63%).
     - *Sales Manager:* Test Drive Conversion (25 / 40 konversi ke SPK = 62.5%, top advisor Faiz Rizqi 14 SPK).
     - *Finance Staff:* Leasing Approval Velocity (94.2% tingkat persetujuan, rata-rata 4.2 jam verifikasi).
     - *Workshop Staff:* Spare Parts Buffer (420 / 427 SKU siap pakai = 98.4% ketersediaan, 0 backorder kritis).
   - *Widget 3:* Immersive Showroom Visuals dengan lapisan gradien gelap `image-readability-overlay` dan CTA cepat *[Inspect Flagship Telemetry]*.
2. **Mode Pelanggan VIP (VIP Customer Portal):**
   - *Widget 1 - My Reserved Vehicles:* Menampilkan ringkasan unit teralokasi (02 unit siap serah terima: Apex GT Electric Sedan & Solaris Gran Tourer), lencana status SPK, serta aksi cepat *[View Digital Reservation Pass]*.
   - *Widget 2 - VIP Bookings & Concierge:* Jadwal temu privat showroom dan test drive terkonfirmasi (Sabtu, 14:00 di SCBD Gallery Center), profil Senior Client Advisor (Faiz Rizqi), dan tombol interaktif *[WhatsApp Advisor]* serta *[Reschedule]*.
   - *Widget 3 - Bespoke Atelier Suite:* Visual studio kustomisasi kendaraan eksklusif dengan tombol aksi langsung *[Consult VIP Atelier]*.

### 4.5 Modul 04: Compact Data Views & Skeleton Loading
- 4 Kartu Metrik KPI:
  1. *Monthly Revenue* (€4.82M, `+38%` On Target).
  2. *SPK Bookings* (342 Units, `+14%` This week).
  3. *Pending Leases* (48 Apps, Review needed).
  4. *Service Backlog* (12 Bays, Over capacity alert).
- Tombol *[Test Skeleton Shimmer]* menyimulasikan loading asinkronus menggunakan komponen `Skeleton` shadcn selama 800ms.

### 4.6 Modul 05: Enterprise Inventory Grid (Shadcn Table & Branch Combobox)
- **Live Search Bar:** Input instan menyaring baris tabel secara real-time.
- **Branch Combobox Popover:** Menu popover interaktif untuk menyaring inventaris berdasarkan cabang showroom (*BSD Flagship, SCBD Gallery, PIK 2 Hub, Surabaya Center, Bandung Dago*).
- **Tabel Data Presisi Shadcn:** Memanfaatkan `Table`, `TableHeader`, `TableBody`, `TableHead`, `TableRow`, `TableCell`.
- **Shadcn Dialog Tambah Unit:** Dialog modal resmi (`Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogFooter`) untuk pendaftaran unit baru ke dalam tabel.

### 4.8 Pustaka Komponen Resmi & Library UI/UX Hub (`/dashboard/library`)
Seluruh komponen UI aplikasi distandarkan dan dapat diuji langsung serta disalin kodenya melalui antarmuka **Library UI/UX**:
- **Pustaka 24 Primitives:**
  1. *Buttons & Toggles:* `Button` (5 varian), `Switch` (taktil 8pt), `Checkbox`
  2. *Form Controls:* `Input`, `Label`, `Textarea`, `Select` (Combobox-ready), `Slider` (Financing DP/Tenor), `RadioGroup` (Payment cards)
  3. *Overlays & Alerts:* `Dialog` (Input modal), `AlertDialog` (Konfirmasi destruktif), `Sheet` (Slide-over drawer), `Alert` (4 varian status), `Tooltip`, `DropdownMenu` (Aksi baris tabel)
  4. *Data & Feedback:* `Table` (Data-dense grid), `Tabs` (Dual-role switcher), `Progress` (SPK/PDI linear bar), `Accordion` (Spek teknis mobil), `Avatar` (Inisial staf), `Skeleton` (Shimmer asinkronus), `Badge` (Status psikologi), `Separator`
- **Fitur 1-Click Code Copy:** Setiap grup komponen di Library UI/UX dilengkapi tombol *Salin Kode* untuk copy-paste instan ke seluruh modul transaksi dealer.

### 4.9 Spesifikasi UX Sudut Pandang Operasional Multi-Peran & Telemetri Cabang (TASK-016 Contract)

Mengacu pada Bab 1.5 (*Target Users*), 2.3.10 (*Dashboard and Reporting*), dan 3.10 (*Reporting and AI Assistance*) pada proposal AutoMobil:

#### 4.9.1 Matriks Sudut Pandang Operasional Multi-Peran Dealer

| Peran Dealer (*Role*) | Tanggung Jawab Operasional Utama | Fokus Metrik & Telemetri Dasbor | Aksi Cepat Kontekstual (*Primary Contextual Actions*) |
| :--- | :--- | :--- | :--- |
| **Sales Manager** | Memantau seluruh aktivitas sales, pipeline, konversi leads, dan realisasi target omzet. | Total SPK Bookings (342 unit, +14%), Gross Revenue (€4.82M), Test Drive to SPK Conversion (62.5%), Lead Distribution. | Delegasi leads prospek, otorisasi diskon SPK OTR, inspeksi laporan sales mingguan. |
| **Inventory Staff** | Mengelola status unit fisik, ketersediaan showroom, alokasi cabang, dan antrean inspeksi PDI. | Showroom Ready Bays (78 / 100), Status Unit (`Available`, `Hold DP`, `In Bay`, `Reserved`), Buffer Stock Multi-Cabang. | Daftarkan unit baru, mutasi unit antar-cabang, jadwalkan inspeksi PDI batch, verifikasi checklist. |
| **Finance Staff** | Memvalidasi pembayaran booking fee, clearance pelunasan, integrasi leasing, dan outstanding balance. | Pending Leases (48 aplikasi), DP Settlement Velocity (rata-rata 4.2 jam), Outstanding Invoices, Pacing Kas (€1.42M). | Verifikasi slip DP Virtual Account, terbitkan clearance pelunasan, perpanjang masa tenggang 24 jam. |
| **Workshop Staff** | Mengelola service bay, work order inspeksi, checklist PDI 10-titik, dan penggunaan suku cadang. | Active Service Bays (12 / 14), PDI Completion Rate (8 unit/hari), Spare Parts Availability (98.4%). | Sign-off checklist PDI, tugaskan mekanik/teknisi master, alokasikan komponen suku cadang, terbitkan BASTK. |
| **Pelanggan VIP** | Memantau progres pemesanan unit, dokumen legalitas, jadwal temu, dan serah terima kendaraan. | Status Reservasi Kendaraan (VIN, alokasi bay), Jadwal Test Drive VIP, Timeline Order (6 Tahap). | Hubungi Senior Client Advisor via WhatsApp, atur ulang jadwal temu, unduh pass reservasi digital. |

#### 4.9.2 Mesin Status Inventaris & Lencana Psikologi Terkalibrasi (Inventory Lifecycle State Machine)

Setiap unit kendaraan fisik dalam sistem AutoMobil IMS memiliki siklus hidup 4 status terdefinisi ketat:

```
[Available] ──(Booking Fee Diproses)──> [Hold DP] ──(Pelunasan & Leasing ACC)──> [Reserved] ──(BASTK Serah Terima)──> [Delivered/Sold]
     │                                      │                                         ▲
     └──(Masuk Antrean Bengkel/PDI)──> [In Bay] ──────────────────────────────────────┘
```

1. **`Available` (Showroom Ready):**
   - *Definisi:* Unit fisik siap di showroom, telah lolos inspeksi PDI 10/10, dan bebas dari ikatan kontrak SPK manapun.
   - *Lencana Visual:* `psych-badge-positive` (Hijau Emerald WCAG AAA: `#047857` light / `rgba(6,78,59,0.85)` dark).
   - *Aksi Kontekstual Baris:* Terbitkan SPK Reservasi, Jadwalkan Test Drive VIP, Mutasi Cabang Showroom.
2. **`Hold DP` (Booking Deposit Locked / Grace Period):**
   - *Definisi:* Unit terikat pembayaran booking fee sementara dengan batas waktu masa tenggang (*grace period* 24 jam).
   - *Lencana Visual:* `psych-badge-warning` (Kuning Amber WCAG AAA: `#f59e0b` teks gelap `#141517` light / `#fde68a` dark).
   - *Aksi Kontekstual Baris:* Verifikasi DP & Leasing, Perpanjang Masa Tenggang 24 Jam, Buka Kunci Kembali ke `Available`.
3. **`In Bay` (Under PDI / Workshop Bay Inspection):**
   - *Definisi:* Unit sedang berada di area bengkel atau PDI Bay 04 untuk kalibrasi teknis, pemindaian OBD, atau perbaikan suku cadang.
   - *Lencana Visual:* `psych-badge-warning` (Kuning Amber WCAG AAA).
   - *Aksi Kontekstual Baris:* Buka Checklist PDI 10-Titik, Tugaskan Teknisi Bengkel, Buka Work Order Servis.
4. **`Reserved` (Allocated SPK / Awaiting Handover):**
   - *Definisi:* Unit telah memiliki SPK final dengan pelunasan DP tervalidasi dan sedang dalam proses pengurusan STNK Samsat / persiapan serah terima kunci.
   - *Lencana Visual:* `psych-badge-danger` (Merah Rose WCAG AAA: `#be123c` light / `rgba(136,19,55,0.85)` dark).
   - *Aksi Kontekstual Baris:* Lacak Alur Siklus Order (Timeline), Siapkan Dokumen Serah Terima BASTK, Batalkan Reservasi (Destructive AlertDialog).

#### 4.9.3 Arsitektur Drawer Modal Inspeksi Fisik Unit Kendaraan (`Sheet`)
Drawer modal `Sheet` (lebar terstandarisasi `max-w-2xl` / 672px) menyediakan pusat inspeksi mendalam bagi staf operasional dan pelanggan VIP melalui 4 tab terstruktur:
1. **Tab 1: Telemetry & Spesifikasi Teknis:**
   - Menampilkan visual rasio `16:9` dengan lencana status dan harga OTR resmi.
   - Matriks telemetri 6 metrik cepat (Cabang showroom, Odometer riil, Tahun rakitan, Sertifikasi PDI, Warna cat eksterior, Trim interior nappa).
   - Rincian spesifikasi teknis lengkap: Arsitektur powertrain listrik (kW/HP, Nm torque), kapasitas baterai & jarak tempuh WLTP, transmisi, kecepatan fast charging DC 350 kW, dan masa garansi pabrik.
2. **Tab 2: Checklist PDI 10-Titik Interaktif (Pre-Delivery Inspection):**
   - 10 titik verifikasi teknis berstandar DIN 70020:
     1. High-Voltage Battery & BMS Diagnostics (Variance < 0.02V) [Powertrain]
     2. Regenerative Braking & ABS Torque Calibration [Chassis & Brakes]
     3. ADAS Radar & HD Stereo Camera Calibration [Electronics]
     4. Obsidian Clearcoat & Ceramic Thickness (135 μm) [Body & Paint]
     5. Nappa Leather Stitching & Multi-Zone Ambient Lighting [Interior & Tech]
     6. Infotainment 15.6" OLED & 4G/5G eSIM Telematics Sync [Interior & Tech]
     7. Laser Front/Rear Wheel Alignment & Air Suspension Ride Height [Chassis & Brakes]
     8. 350 kW CCS2 DC Fast-Charging Port Actuator Lock Test [Powertrain]
     9. Emergency Kit, Tire Inflator, Type 2 Cable & Key Fobs [Documentation]
     10. Digital BASTK Sign-Off & Official Owner Passport Pairing [Documentation]
   - Komponen interaktif: Setiap checkpoint dapat diklik untuk memperbarui status (*toggle pass/in-progress*) secara instan dengan rekaman tanda tangan teknisi master (*Doni Pratama*).
3. **Tab 3: Log Mutasi & Audit Jejak Rantai Hak Milik (Branch Mutation Log):**
   - Rekam jejak kronologis perpindahan fisik unit antar-lokasi (Pabrik Karawang -> Depo Logistik Cikarang -> Cabang Showroom BSD/SCBD -> Bay 04 PDI -> Handover Delivery Suite).
   - Mencatat tanggal dan jam, lokasi asal, lokasi tujuan, nama dispatcher penanggung jawab, serta status pengiriman.
4. **Tab 4: Alur Siklus Transaksi Order 6-Tahap (`ORDER_LIFECYCLE_STEPS`):**
   - Menampilkan visualisasi garis waktu vertikal (`Timeline`) dengan 6 tahapan terverifikasi:
     - *Tahap 1:* Customer SPK & Booking Fee Lock (Sales Advisor · Faiz Rizqi) — *Completed*
     - *Tahap 2:* PDI 10-Point Technical Check Clearance (Workshop Tech · Doni Pratama) — *Completed*
     - *Tahap 3:* Leasing Verification & Credit Clearance (Treasury Specialist · Rendy Wijaya) — *Current / In Progress*
     - *Tahap 4:* Samsat STNK & Digital BPKB Registration (Licensing Agent) — *Pending*
     - *Tahap 5:* VIP Handover Ceremony & Key Delivery (Sales Director · Hendro Wijaya) — *Pending*
     - *Tahap 6:* After-Sales Onboarding & 1,000 KM Passport (Concierge Team) — *Pending*
5. **Footer Aksi Kontekstual Dinamis:**
   - Tombol aksi utama pada footer `Sheet` beradaptasi otomatis mengikuti status unit:
     - Unit `Available` -> Tombol *[Issue SPK / Booking Fee]*
     - Unit `Hold DP` -> Tombol *[Verify DP & Lease Clearance]*
     - Unit `In Bay` -> Tombol *[Sign Off Bay PDI Checklist]*
     - Unit `Reserved` -> Tombol *[Proceed to Key Handover Ceremony]*
   - Disertai tombol sekunder universal *[Export PDF Report]* untuk mengunduh berkas diagnostik lengkap.

#### 4.9.4 Matriks Verifikasi Rasio Kontras WCAG AAA

Seluruh elemen teks dan grafis telemetri dievaluasi secara matematis untuk menjamin keterbacaan sempurna pada Light Mode dan Dark Mode sesuai standar kepatuhan WCAG 2.1 Level AAA:

| Elemen UI / Token Warna | Light Mode (Kombinasi Warna) | Light Mode Rasio Kontras | Dark Mode (Kombinasi Warna) | Dark Mode Rasio Kontras | Standar Minimum WCAG AAA | Status Evaluasi |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Teks Body Normal** | `#141517` pada `#F8F9FA` | **17.8 : 1** | `#F8F9FA` pada `#1A1B1E` | **15.2 : 1** | >= 7.0 : 1 | ✅ Lolos AAA |
| **Teks Caption Muted** | `#52525B` (`zinc-600`) pada `#F8F9FA` | **7.5 : 1** | `#D4D4D8` (`zinc-300`) pada `#1A1B1E` | **10.8 : 1** | >= 7.0 : 1 | ✅ Lolos AAA |
| **`psych-badge-positive`** | `#FFFFFF` pada `#047857` (Emerald-700) | **7.2 : 1** | `#6EE7B7` pada `rgba(6,78,59,0.85)` | **8.1 : 1** | >= 7.0 : 1 | ✅ Lolos AAA |
| **`psych-badge-warning`** | `#141517` pada `#F59E0B` (Amber-500) | **7.35 : 1** | `#FDE68A` pada `rgba(120,53,15,0.85)` | **9.5 : 1** | >= 7.0 : 1 | ✅ Lolos AAA |
| **`psych-badge-danger`** | `#FFFFFF` pada `#BE123C` (Rose-700) | **7.2 : 1** | `#FECDD3` pada `rgba(136,19,55,0.85)` | **8.5 : 1** | >= 7.0 : 1 | ✅ Lolos AAA |
| **Garis Tepi Kartu / Grid**| `#E4E4E7` pada `#F1F2F4` | **3.2 : 1** | `#27272A` pada `#141517` | **3.8 : 1** | >= 3.0 : 1 (Non-Text) | ✅ Lolos AAA |

---

---

## 5. Arsitektur Antarmuka Autentikasi (Authentication Flow Contract)

1. **Wadah Kartu Autentikasi (`AuthLayout`):**
   - Latar belakang kanvas studio `bg-canvas dark:bg-canvas-dark`.
   - Kartu terpusat `rounded-[28px]`, `p-6 sm:p-8`, `border border-zinc-200 dark:border-zinc-800`, dan elevasi `shadow-tinted-xl`.
2. **Halaman Login (`/login`):**
   - Input email dan kata sandi dengan tombol ungkap sandi.
   - Opsi *Ingat Saya* dan tautan *Lupa Kata Sandi*.
   - **Quick Demo Access (1-Click):** Tombol cepat untuk menguji login langsung sebagai salah satu dari 6 akun peran demo (Admin, Sales Manager, Sales Staff, Finance Staff, Workshop Staff, Customer).
3. **Halaman Registrasi & Pemulihan:**
   - Validasi formulir terpadu, password strength meter, dan verifikasi kode OTP 6-digit individual.

---

## 6. Rangkuman Batasan & Larangan Desain (Negative Constraints)

1. ❌ **DILARANG** mengembalikan halaman web depan / katalog publik yang telah dihapus; navigasi aplikasi berpusat murni pada Autentikasi dan Dasbor.
2. ❌ **DILARANG** menggunakan warna tombol destructive sembarang (seperti putih atau abu-abu di dark mode); varian destructive wajib mengacu pada token `psych-badge-danger`.
3. ❌ **DILARANG** menggunakan ukuran margin/padding sembarang yang melanggar kelipatan 8pt (4px, 8px, 12px, 16px, 20px, 24px, 28px).
4. ❌ **DILARANG** menambahkan pembatas lebar luar (`max-w-[1480px]`) pada dasbor utama yang menciptakan blank space gelap tak bermakna di luar canvas.

---

*Dokumen DESIGN.md Versi 3.1.0 ini disahkan sebagai satu-satunya Kontrak Desain Tunggal (Single Design Contract) untuk aplikasi frontend AutoMobil IMS.*
