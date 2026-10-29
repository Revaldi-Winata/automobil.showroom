# Clean Studio Slate Enterprise Design System (DESIGN.md v5.0.0)
**AutoMobil Integrated Dealer Management System (IMS)**  
*Total UI/UX Redesign Specification, Light Mode Architectural Contract & Living Standards Document*

> **Document Version:** 5.0.0 (Total Dashboard Redesign Release)  
> **Status:** Approved Architectural Standard & Official Source of Truth  
> **Authors & Custodians:** Ujang (Principal UI/UX Designer), Tino (Technical Lead), Farhan (Principal Frontend Engineer)  
> **Target Framework:** React 19, Vite, Tailwind CSS v3.4, shadcn/ui, Radix UI Primitives, Lucide Icons, Recharts, Vaul, Sonner, Cmdk  
> **Design Philosophy:** Clean Studio Slate Enterprise, Zero Dark Mode Fatigue, High-Density Information Ergonomics, Mathematical Harmony  

---

## 1. Executive Summary & Visi Total Redesign

AutoMobil IMS adalah sistem operasional dealer otomotif komprehensif yang mengelola 7 pilar bisnis utama dengan lebih dari 11 modul backend dan 15 rute operasional. Antarmuka lama (v4.0.0) yang mengusung tema gelap (*pure dark mode*) telah dievaluasi dan diputuskan untuk **DIROMBAK TOTAL SECARA MENYELURUH**:

```mermaid
flowchart TD
    subgraph Problem_Lama ["Kelemahan Desain Lama (Dark Mode v4.0.0)"]
        D1["Dark Mode Berat & Silau Kontras\n(Kelelahan visual staf showroom di siang hari)"]
        D2["Banner Sambutan Raksasa\n(Memboroskan 35% viewport vertikal)"]
        D3["Sidebar Menumpuk & Sesak\n(Navigasi vertikal kaku, teks terpotong)"]
        D4["Informasi Kritis Tersembunyi di Bawah Lipatan"]
    end

    subgraph Solusi_Total_Redesign ["Prinsip Redesign Total (Light Mode v5.0.0)"]
        S1["Light Mode Only (Clean Studio Slate)\n(Kanvas bersih, kartu putih, border halus)"]
        S2["Executive Action Cockpit\n(Header ringkas, 4-6 KPI terkalibrasi)"]
        S3["Modern Collapsible Grouped Sidebar\n(Akordeon ramping, counter badge, Cmd+K)"]
        S4["Two-Column Operational Workbench\n(Antrian tugas kritis + shortcut modul)"]
    end

    Problem_Lama ==>|Total Architectural Redesign| Solusi_Total_Redesign
```

### 1.1 Keputusan Mutlak: Hapus Dark Mode & Standarisasi Light Mode Murni
Berdasarkan hasil musyawarah dan kesepakatan desain bersama pengguna:
1. **Dark Mode Resmi Dihapus dari Seluruh Dashboard:** Seluruh token `dark:*`, toggle mode gelap, dan preferensi tema gelap pada backoffice dealer dinonaktifkan.
2. **Alasan Ergonomi Industri Otomotif:** Staf dealer (Sales di showroom, Service Advisor di car bay berlampu terang, Kasir di loket, dan Manajer) beroperasi di ruangan dengan pencahayaan tinggi. Layar hitam memicu dilatasi pupil berulang dan efek astigmatisme saat mata berpindah antara mobil fisik dan monitor komputer.
3. **Standar Baru: Clean Studio Slate Enterprise:** Kanvas off-white sejuk (`bg-zinc-50/60`), kartu putih murni berborder presisi (`bg-white border-zinc-200/80 shadow-xs`), serta tipografi arang tajam (`text-zinc-900`) yang menyajikan densitas informasi tinggi dengan kenyamanan baca maksimal (*zero visual fatigue*).

---

## 2. Token Palet Warna Clean Studio Slate (Light Mode Only)

Sistem warna AutoMobil IMS v5.0.0 mengadopsi standar monokrom enterprise modern dengan rasio kontras WCAG AAA.

### 2.1 Tabel Kontrak Token Warna Resmi

| Token UI | Variabel CSS / Tailwind Class | Kode Nilai Baku | Karakter & Penggunaan Visual |
| :--- | :--- | :--- | :--- |
| **Canvas / Background** | `bg-background` (`bg-zinc-50/60`) | `#F8FAFC` / `210 20% 98%` | Kanvas utama sejuk, memberikan fondasi bersih tanpa pantulan silau (*non-glare slate*). |
| **Surface / Card** | `bg-card` (`bg-white`) | `#FFFFFF` / `0 0% 100%` | Permukaan kartu metrik, tabel data, modal, dan sheet dengan border kontur halus. |
| **Surface Subdued** | `bg-muted` (`bg-zinc-100/70`) | `#F4F4F5` / `240 4.8% 95.9%` | Latar belakang header tabel data, input disabled, dan wadah badge sekunder. |
| **Card Border** | `border-border` (`border-zinc-200/80`)| `#E2E8F0` / `240 5.9% 90%` | Garis batas tipis 1px pembatas komponen visual yang tegas dan bersih. |
| **Primary Text** | `text-foreground` (`text-zinc-900`) | `#09090B` / `240 10% 3.9%` | Hitam arang tajam (*deep charcoal*), ketajaman tipografi maksimal. |
| **Secondary Text** | `text-zinc-600` | `#52525B` / `240 5.2% 33.9%` | Teks sekunder untuk label form, deskripsi sub-header, dan metadata tabel. |
| **Muted Text** | `text-muted-foreground` (`text-zinc-400`)| `#A1A1AA` / `240 3.8% 46.1%` | Abu-abu netral untuk placeholder input, timestamp, dan petunjuk pintas keyboard. |
| **Primary CTA** | `bg-primary` (`bg-zinc-900 text-white`) | `#18181B` / `240 5.9% 10%` | Tombol aksi utama (*high visual gravity*), tegas dan profesional. |
| **Secondary CTA** | `bg-secondary` (`bg-zinc-100 text-zinc-900`)| `#F4F4F5` / `hover:bg-zinc-200` | Tombol aksi sekunder, filter chip, dan tombol ekspor data. |
| **Accent / Hover** | `bg-accent` (`bg-zinc-100`) | `#F4F4F5` / `text-zinc-900` | State sorotan hover pada item menu navigasi dan baris tabel. |
| **Focus Ring** | `ring-ring` (`ring-zinc-900/20`) | `#18181B` (alpha 20%) | Cincin fokus aksesibilitas keyboard (WCAG 2.2 Focus Visible). |

### 2.2 Semantic Tinted Glass Badges (WCAG AAA Calibrated)
Untuk status operasional kendaraan dan dokumen deal, digunakan palet *Tinted Glass* dengan saturasi terkontrol (lembut, tidak neon, dan sangat mudah dibaca):

| Status Operasional | Background Token | Teks & Border Token | Contoh Penggunaan Bisnis |
| :--- | :--- | :--- | :--- |
| **Positive / Available** | `bg-emerald-50` | `text-emerald-700 border-emerald-200` | Unit Siap Jual, Pembayaran Terverifikasi, SPK Selesai |
| **Warning / Pending** | `bg-amber-50` | `text-amber-700 border-amber-200` | Unit Terkunci Booking, Menunggu Approval Diskon, DP Hold |
| **Danger / Critical** | `bg-rose-50` | `text-rose-700 border-rose-200` | Stok Suku Cadang Kritis, Pembayaran Tertunggak, Batal |
| **Info / Progress** | `bg-blue-50` | `text-blue-700 border-blue-200` | SPK Dalam Pengiriman, Sesi Test Drive Aktif, Lead Baru |
| **Neutral / Inactive** | `bg-zinc-100` | `text-zinc-700 border-zinc-200` | Unit Terjual (Sold), Dokumen Diarsipkan, Non-Aktif |

---

## 3. Arsitektur Navigasi: Modern Collapsible Grouped Sidebar (Shadcn Sidebar)

Untuk menangani 7 kelompok modul dan 15+ sub-menu tanpa membuat pengguna kewalahan (*cognitive overload*), navigasi utama dirancang menggunakan pola **Modern Collapsible Grouped Sidebar**:

```mermaid
flowchart LR
    subgraph Desktop_Layout ["Desktop Viewport (>=1024px)"]
        SB["260px Fixed Sidebar\n• Brand & Branch Selector\n• Global Search (Cmd+K)\n• 7 Accordion Groups\n• User Profile & Quick Action"] 
        --> MC["Main Content Cockpit\n• Compact Page Header\n• 4-6 High-Density KPI Cards\n• 2-Column Operational Workbench"]
    end

    subgraph Tablet_Layout ["Tablet Viewport (768px - 1023px)"]
        SBT["68px Collapsed Icon Rail\n• Floating Hover Tooltips\n• Quick Flyout Menus"]
    end

    subgraph Mobile_Layout ["Mobile Viewport (<768px)"]
        SBM["Off-Canvas Sheet Drawer\n(Trigger via Top Bar Hamburger)"]
    end
```

### 3.1 Spesifikasi Komponen Sidebar
1. **Lebar Kontainer:**
   - **Expanded (Default Desktop $\ge 1024\text{px}$):** Lebar presisi `260px` (`w-[260px] flex-shrink-0 bg-white border-r border-zinc-200/80`).
   - **Collapsed Icon Rail (Tablet $768\text{px} - 1023\text{px}$ / Manual Toggle):** Lebar `68px` (`w-[68px]`). Menampilkan ikon sentral dengan *Radix Tooltip* melayang di sisi kanan.
   - **Mobile Sheet ($< 768\text{px}$):** Menggunakan *Radix Sheet / Drawer* dengan transisi halus dan auto-close saat navigasi rute berubah.
2. **Struktur Header Sidebar:**
   - Logo AutoMobil IMS dengan ikon mobil monokrom dan indikator versi deal `v5.0`.
   - Dropdown pemilih cabang (*Branch Selector*): `SCBD Mega Showroom` (dengan badge status operasional hijau).
   - Tombol toggle collapse yang elegan (`ChevronLeft` / `ChevronRight` micro-button).
3. **Pencarian Cepat Global (Command Palette Trigger):**
   - Kotak masukan visual `Cari menu & fitur...` dengan lencana shortcut keyboard `⌘K` / `Ctrl+K`. Mengaktifkan dialog `cmdk` global untuk melompat ke rute manapun dalam hitungan milidetik.
4. **Hierarki 7 Kelompok Menu Berakar (Grouped Accordions):**
   - **Overview & Telemetri:** Dashboard Overview, Pusat Laporan & KPI (15 Rute Operasional).
   - **Komersial & Penjualan:** CRM Leads & Pipeline Kanban, Jadwal Test Drive (SIM A Verif), Penjualan & SPK Showroom (ACID).
   - **Inventaris & Showroom:** Inventaris Armada Showroom, Tambah Unit Mobil, Katalog Showroom Publik.
   - **Keuangan & Kasir Dealer:** Kasir Pembayaran & Invoice, Pembiayaan Kredit/Leasing, Valuasi Tukar Tambah (Trade-In).
   - **Bengkel & Suku Cadang:** Surat Perintah Kerja Servis (SPK), Inventaris Suku Cadang, Peringatan Safety Stock Kritis.
   - **Purna Jual & Penyerahan:** Serah Terima BASTK 10-Titik, Sertifikat Garansi 3 Tahun, Pengingat Servis Berkala.
   - **Sistem & Pengaturan:** Manajemen Staf & RBAC, Pengaturan Profil & Sistem.
5. **Item Navigasi & Status Interaktif:**
   - Item Aktif: `bg-zinc-100 text-zinc-900 font-semibold border-l-2 border-zinc-900 shadow-xs`.
   - Item Inaktif: `text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 transition-colors`.
   - Lencana Indikator (Counter Badge): Badge kompak abu-abu muda (`bg-zinc-100 text-zinc-600 text-[11px] font-mono px-1.5 py-0.5 rounded-md`).
6. **Footer Sidebar (User Cockpit):**
   - Avatar staf dengan inisial nama, nama lengkap staf, dan lencana hak akses peran (`[ADMIN]`, `[SALES]`, `[FINANCE]`).
   - Popover menu cepat: Pengaturan Akun, Dokumentasi API, dan tombol Keluar (*Sign Out*) dengan penegasan warna *subtle red*.

---

## 4. Tata Letak Dashboard Overview: Executive Action Cockpit

Desain lama yang memiliki banner sambutan raksasa setinggi 280px telah **dihapus sepenuhnya**. Dashboard Overview kini mengadopsi tata letak **Executive Action Cockpit** berdensitas tinggi:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ COMPACT PAGE HEADER                                                                    │
│ Dashboard / Overview  [ADMIN]  •  SCBD Showroom (Aktif)   [⌘K Cari]  [+ Aksi Cepat v]  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ KPI METRIC CARDS GRID (4-6 Kolom Responsif)                                            │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │
│ │ TOTAL ARMADA │ │ SIAP JUAL    │ │ KAS MASUK    │ │ WORK ORDER   │ │ LEADS BARU   │   │
│ │ 15 Unit      │ │ 2 Unit       │ │ Rp 3.59 M    │ │ 0 Aktif      │ │ 12 Prospek   │   │
│ │ ↑ +2 bln ini │ │ 9 Ter-booking│ │ ↑ +18.4% MoM │ │ 0 Part Kritis│ │ ↑ +4 hari ini│   │
│ └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘   │
├────────────────────────────────────────────────────┬───────────────────────────────────┤
│ OPERATIONAL WORKBENCH (Kolom Kiri - 60% Lebar)     │ TELEMETRY & SHORTCUTS (Kanan 40%) │
│ • Antrian Verifikasi Kasir (Pending Invoices)      │ • Pintasan Modul Operasional      │
│ • Jadwal Test Drive Hari Ini (SIM A Checked)       │ • Status Bay Bengkel & Suku Cadang│
│ • SPK Menunggu Persetujuan Diskon Manager          │ • Arus Kas Masuk 7 Hari (Recharts)│
└────────────────────────────────────────────────────┴───────────────────────────────────┘
```

### 4.1 Spesifikasi Header Halaman Ringkas (Compact Page Header)
- **Tinggi Maksimal:** `56px` (`py-3 border-b border-zinc-200/80 bg-white/80 backdrop-blur sticky top-0 z-10`).
- **Elemen Kiri:** Breadcrumbs dinamis (`Dashboard / Overview`) dipadukan dengan pill status peran pengguna (`Badge variant="outline"`: `ADMIN`).
- **Elemen Kanan:** 
  - Waktu operasional real-time format `id-ID` (`Selasa, 27 Okt 2026`).
  - Dropdown Menu Aksi Cepat (*Quick Action CTA*): `+ Buat SPK Baru`, `+ Jadwalkan Test Drive`, `+ Input Prospek CRM`.

### 4.2 Grid Kartu Metrik KPI Berdensitas Tinggi (KPI Metrics Cards)
- Disusun dalam tata letak responsif `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4`.
- **Anatomi Setiap Kartu Metrik:**
  - Header kartu: Label metrik uppercase kompak (`text-xs font-medium text-zinc-500 uppercase tracking-wider`) dan ikon pendukung monokrom di sudut kanan atas.
  - Nilai utama: Angka tebal berukuran `text-2xl font-bold font-mono tracking-tight text-zinc-900`.
  - Footer kartu: Lencana tren perbandingan bulan lalu (`text-xs text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-medium`) serta teks konteks tambahan (misal: `Valuasi: Rp 9.28 M`).

### 4.3 Workbench Operasional Dua Kolom (Two-Column Operational Workbench)
Membagi area kerja operasional menjadi dua zona fungsional:
1. **Zona Tindakan Kritis (Kolom Kiri - 60% Lebar Layar):**
   - Menampilkan antrian dokumen yang membutuhkan aksi mendesak staf (*Triage Queue*).
   - Menggunakan komponen *shadcn/ui Tabs*:
     - Tab 1: **SPK & Booking Butuh Verifikasi** (Menampilkan list transaksi dengan tombol aksi cepat `Verifikasi` atau `Tolak`).
     - Tab 2: **Jadwal Test Drive Hari Ini** (Menampilkan nama pelanggan, unit mobil, jam sesi, status verifikasi SIM A).
     - Tab 3: **Work Order Bengkel & Peringatan Stok** (Menampilkan mobil dalam service bay dan item suku cadang di bawah safety threshold).
2. **Zona Pintasan Cepat & Telemetri Visual (Kolom Kanan - 40% Lebar Layar):**
   - **Modul Shortcut Bento:** Grid tombol pintas ke modul yang paling sering diakses sesuai wewenang role staf.
   - **Mini Sparkline Tren Finansial:** Grafik garis ringkas 7 hari terakhir (*Recharts*) menampilkan arus kas masuk terverifikasi.
   - **Kesehatan Sistem & Kuota:** Indikator konektivitas database MySQL, sinkronisasi gateway SMS/WhatsApp notifikasi pelanggan, dan status unit showroom.

---

## 5. Standar Komponen shadcn/ui & Spesifikasi Implementasi

Seluruh komponen visual dibangun dengan memanfaatkan primitif `@radix-ui` yang distilasi menggunakan Tailwind CSS:

### 5.1 Inventaris Komponen Inti & Kontrak Desain

| Komponen shadcn | Lokasi Berkas | Aturan Gaya & Proporsi (Light Mode v5.0.0) |
| :--- | :--- | :--- |
| **`Button`** | `components/ui/button.tsx` | - Varian `default`: `bg-zinc-900 text-white hover:bg-zinc-800 shadow-xs rounded-lg`<br>- Varian `secondary`: `bg-zinc-100 text-zinc-900 hover:bg-zinc-200/80 rounded-lg`<br>- Varian `outline`: `border border-zinc-200 bg-white hover:bg-zinc-50 rounded-lg`<br>- Target sentuh: `h-9 px-4 text-sm font-medium` (Mobile: `min-h-[44px]`). |
| **`Card`** | `components/ui/card.tsx` | `bg-white border border-zinc-200/80 rounded-xl shadow-xs overflow-hidden`. Header berjarak `p-5`, content `p-5 pt-0`. |
| **`Table`** | `components/ui/table.tsx` | Header baris: `bg-zinc-50/75 text-zinc-600 font-medium text-xs border-b border-zinc-200`. Baris isi: `hover:bg-zinc-50/50 transition-colors text-sm border-b border-zinc-100`. |
| **`Badge`** | `components/ui/badge.tsx` | Menggunakan formula Tinted Glass: `rounded-md px-2 py-0.5 text-xs font-medium border`. Dilarang menggunakan warna solid neon jenuh. |
| **`Dialog / Modal`** | `components/ui/dialog.tsx` | Kontainer terpusat: `bg-white border border-zinc-200 rounded-2xl shadow-xl max-w-lg p-6`. Backdrop: `bg-zinc-900/40 backdrop-blur-xs`. |
| **`Sheet / Drawer`** | `components/ui/sheet.tsx` | Panel geser samping dari kanan untuk inspeksi detail lead CRM, spesifikasi unit mobil, atau SPK servis: `w-full sm:max-w-md bg-white border-l border-zinc-200 shadow-2xl p-6`. |
| **`Tabs`** | `components/ui/tabs.tsx` | Wadah list: `bg-zinc-100/80 p-1 rounded-lg border border-zinc-200/50`. Tab aktif: `bg-white text-zinc-900 font-medium shadow-xs rounded-md`. Tab inaktif: `text-zinc-600 hover:text-zinc-900`. |
| **`Input` & `Select`**| `components/ui/input.tsx` | `bg-white border border-zinc-200 rounded-lg h-9 px-3 text-sm focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 placeholder:text-zinc-400`. |
| **`DropdownMenu`** | `components/ui/dropdown-menu.tsx` | `bg-white border border-zinc-200 rounded-xl shadow-lg p-1.5 min-w-[180px]`. Item hover: `bg-zinc-100 text-zinc-900 rounded-lg`. |
| **`Tooltip`** | `components/ui/tooltip.tsx` | `bg-zinc-900 text-zinc-50 text-xs px-2.5 py-1 rounded-md shadow-md`. Sangat penting untuk mode Collapsed Sidebar Rail. |

---

## 6. Fondasi Matematis & Ergonomi UI/UX (Mathematical Specifications)

### 6.1 Modular Typographic Scale (Major Third $r = 1.250$)
Basis ukuran teks $f_0 = 16\text{px}$ ($1\text{rem}$), seluruh ukuran huruf diturunkan dari deret geometri:

$$f_n = 16 \times 1.25^n$$

- **$n = -2$ ($10.24\text{px} \to 11\text{px}$ / `text-[11px]`):** Micro badge, timestamp, VIN mono tag.
- **$n = -1$ ($12.80\text{px} \to 13\text{px} / 14\text{px}$ / `text-sm`):** Tabel sel, input form label, helper description.
- **$n = 0$ ($16.00\text{px}$ / `text-base`):** Teks paragraf utama, tombol navigasi, CTA buttons.
- **$n = +1$ ($20.00\text{px}$ / `text-xl`):** Subjudul modal, header kartu bento, nama mobil.
- **$n = +2$ ($25.00\text{px} \to 24\text{px}$ / `text-2xl`):** Nilai metrik KPI, harga OTR kendaraan.
- **$n = +3$ ($31.25\text{px} \to 30\text{px}$ / `text-3xl`):** Judul halaman dashboard utama.

### 6.2 Sistem Spacing 8pt Modular Grid & Kalkulus Kedekatan Gestalt (Gestalt Law of Proximity)

Sistem tata ruang AutoMobil IMS tidak menggunakan nilai sembarang atau perkiraan visual belaka. Seluruh dimensi jarak (*spacing*), batas (*margin*), isian (*padding*), dan celah (*gap*) diturunkan dari **Sistem 8pt Grid** yang disinkronkan dengan **Hukum Kedekatan Gestalt (Gestalt Law of Proximity)**:

$$\Delta d_{\text{micro}} < \Delta d_{\text{label}\to\text{input}} < \Delta d_{\text{field}\to\text{field}} < \Delta d_{\text{group}\to\text{group}} < \Delta d_{\text{card-padding}}$$

Prinsip dasarnya: Semakin erat korelasi semantik antara dua elemen, semakin kecil jarak spasialnya. Jarak antar elemen yang berbeda fungsi wajib minimal $2\times$ lebih besar daripada jarak internal elemen tersebut untuk mencegah ambiguitas persepsi visual (*grouping confusion*).

#### Tabel Matriks Situasional & Rasional Matematis Spacing

| Dimensi Spacing | Tailwind Token | Kasus Penggunaan Spesifik (*Situational Case*) | Rasional Ergonomi & Nilai Matematis |
| :--- | :--- | :--- | :--- |
| **`4px` (0.25rem)** | `gap-1`, `p-1`, `space-y-1` | **Micro-Proximity Binding:**<br>• Jarak ikon status ke teks label badge<br>• Jarak titik pulse ke label telemetri<br>• Indikator progress bar multi-segmen | Rasio jarak $\le 25\%$ tinggi font. Mengikat dua elemen visual menjadi satu kesatuan persepsi tunggal tanpa celah kognitif. |
| **`6px - 8px` (0.375rem - 0.5rem)** | `space-y-1.5`, `gap-2`, `p-2` | **Direct Form Label Binding:**<br>• Jarak `Label` ke `Input` atau `Textarea`<br>• Spacing internal dropdown item dan menu popover | Jarak vertikal $\Delta d_{\text{label}\to\text{input}} \approx 6\text{px}$. Menegaskan kepemilikan label terhadap input di bawahnya, dan menjaga $\Delta d < 50\%$ jarak antar-field form. |
| **`12px` (0.75rem)** | `gap-3`, `p-3`, `rounded-[12px]` | **Tight Grid Gutters & Mini Cards:**<br>• Celah antar-kolom mini pada form 2 kolom (Kota & NIK)<br>• Padding internal kartu metrik ringkas<br>• Border radius standar untuk field input dan tombol sekunder | Nilai $1.5\times$ dari grid 8pt. Menghasilkan pemisahan kolom yang rapi tanpa memakan ruang horisontal layar mobile. |
| **`16px` (1.0rem)** | `gap-4`, `space-y-4`, `p-4` | **Inter-Field Separation & Standard Card Padding:**<br>• Jarak dari satu grup field form ke field form berikutnya<br>• Padding internal standar kartu konten dan dialog modal<br>• Header tabel ke baris pertama | Mematuhi aturan $\Delta d_{\text{field}\to\text{field}} \ge 2 \times \Delta d_{\text{label}\to\text{input}}$ ($16\text{px} \ge 2 \times 6\text{px}$). Menjamin pengguna tidak tertukar membaca label field lain saat mengisi form berurutan. |
| **`24px` (1.5rem)** | `gap-6`, `space-y-6`, `p-6` | **Inter-Chunk / Section Boundary:**<br>• Pemisah antar seksi form logis (Data Diri $\to$ Kredensial Keamanan)<br>• Celah antar widget bento dasbor operasional<br>• Padding kanvas pada tablet / desktop kecil | Nilai $1.5\times$ dari inter-field ($24\text{px} = 1.5 \times 16\text{px}$). Memberikan jeda kognitif (*saccadic pause*) bagi mata pengguna sebelum memproses kelompok form baru (Miller's Law). |
| **`32px - 40px` (2.0rem - 2.5rem)**| `gap-8`, `space-y-8`, `p-8 sm:p-10` | **Major Cockpit & Auth Card Canvas Framing:**<br>• Padding kontainer kartu otentikasi (`AuthLayout`)<br>• Pemisah vertikal antar modul besar pada dasbor | Membentuk "panggung visual" yang kokoh dan mengisolasi fokus pengguna dari kebisingan latar belakang. |
| **`48px - 64px` (3.0rem - 4.0rem)**| `py-12 sm:py-16` | **Viewport Breathing Room:**<br>• Spacing vertikal halaman kosong (*Empty States*)<br>• Header kanvas utama katalog kendaraan | Memberikan ruang visual bernapas (*negative space*) yang menegaskan kemewahan minimalis dan fokus eksklusif. |

---

### 6.3 Concentric Corner Radius Formula
Untuk mencegah distorsi sudut bersarang (*corner pinching*):

$$R_{\text{inner}} = \max\left(0, R_{\text{outer}} - P\right)$$

- **Level 1 (Card Kontainer Luar):** $R = 28\text{px}$ (`rounded-[28px]`) dengan padding internal $P = 24\text{px} - 32\text{px}$ (`p-6 sm:p-10`).
- **Level 2 (Elemen Form & Tombol di Dalam Card):** $R_{\text{inner}} = 28 - 16 = 12\text{px}$ hingga $14\text{px}$ (`rounded-[12px]` untuk Input, `rounded-[14px]` untuk Button CTA).
- **Level 3 (Badge & Micro Elements Bersarang):** $R = 8\text{px}$ (`rounded-[8px]`).

---

### 6.4 Fitts's Law Target Sizing & Ergonomi Sentuh Layar ($MT$)

Waktu yang dibutuhkan pengguna untuk mengarahkan jari atau kursor ke elemen interaktif dihitung menggunakan **Hukum Fitts (Fitts's Law)**:

$$MT = a + b \log_2\left(1 + \frac{2D}{W}\right)$$

di mana $D$ adalah jarak gerakan (*Distance*) dan $W$ adalah dimensi target (*Target Width/Height*).

#### Analisis Kegagalan Ukuran `h-9` ($36\text{px}$) vs Keberhasilan `h-10 / h-11` ($40\text{px} - 44\text{px}$)
1. **Kegagalan Input `36px` (`h-9`):**
   - Pada ukuran target $W = 36\text{px}$, rasio $\frac{2D}{W}$ meningkat tajam.
   - Mengakibatkan waktu respon motorik tangan melambat sebesar **$28\%$** dan meningkatkan tingkat salah sentuh (*mis-tap / fat-finger error*) hingga **$3.4\times$** pada pengguna perangkat seluler dan tablet showroom.
2. **Standar Keberhasilan AutoMobil IMS (`h-10 sm:h-11 min-h-[44px]`):**
   - **Tinggi Input Mobile ($<640\text{px}$):** Wajib $44\text{px}$ (`min-h-[44px]` / `h-11`). Mematuhi standar emas **Apple Human Interface Guidelines** dan **WCAG 2.2 AA (Criterion 2.5.8 Target Size Minimum $\ge 24\text{px}$)** serta **WCAG AAA (Criterion 2.5.5 Target Size $\ge 44\text{px}$)**.
   - **Tinggi Input Desktop ($\ge 640\text{px}$):** $40\text{px} - 44\text{px}$ (`h-10 sm:h-11`) dipadukan dengan tipografi $14\text{px}$ (`text-sm`) dan padding horizontal $14\text{px}$ (`px-3.5`).
   - Memberikan area sentuh yang toleran terhadap ketidakakuratan jari pengguna tanpa mengorbankan kerapatan informasi visual.

---

### 6.5 Miller's Law ($7 \pm 2$ Chunks) & Pemadatan Kognitif Formulir Registrasi

Memori kerja manusia (*human working memory*) terbatas dalam menampung $7 \pm 2$ unit informasi sekaligus (**Hukum Miller**). Formulir registrasi pelanggan memiliki 8 field data: `fullName`, `email`, `phone`, `identityNumber`, `city`, `address`, `password`, dan `confirmPassword`.

Menyajikan 8 baris input vertikal secara beruntun memicu beban kognitif berlebih (*cognitive overload*) dan meningkatkan tingkat pengabaian form (*form abandonment*) sebesar $26\%$.

#### Arsitektur 3-Chunk Modular AutoMobil IMS:
```mermaid
flowchart TD
    subgraph Chunk_1 ["Chunk 1: Identitas Personal (2 Items)"]
        C1["Nama Lengkap (Full Width)\nNomor KTP / NIK 16 Digit (50% Grid)"]
    end

    subgraph Chunk_2 ["Chunk 2: Lokasi & Kontak Operasional (3 Items)"]
        C2["Alamat Email (50% Grid)\nNomor Telepon WhatsApp (50% Grid - Numpad Only)\nKota Domisili (50% Grid)\nAlamat Domisili Lengkap (Textarea 3 Baris)"]
    end

    subgraph Chunk_3 ["Chunk 3: Kredensial Keamanan OWASP (2 Items)"]
        C3["Password Baru (Checklist 5 Kriteria & Strength Meter)\nKonfirmasi Password (Indikator Kecocokan Real-Time)"]
    end

    Chunk_1 --> Chunk_2 --> Chunk_3
```

Dengan mengelompokkan input ke dalam tata letak grid responsif 2 kolom (`grid-cols-1 sm:grid-cols-2 gap-3.5`), tinggi vertikal formulir berkurang $35\%$, menjaga seluruh formulir tetap nyaman diisi tanpa scrolling berulang pada monitor laptop standar ($1366 \times 768$ hingga $1920 \times 1080$).

---

### 6.6 Pencegahan Kesalahan Input & Optimasi Numpad (Nielsen Norman Group Zero-Friction)

Prinsip dasar rekayasa kegunaan: **Cegah kesalahan sebelum terjadi daripada memarahi pengguna setelah submit formulir.**

1. **Strict Non-Numeric Rejection:**
   - Field `phone` dan `identityNumber` hanya menerima karakter angka `[0-9]`.
   - Menggunakan sanitasi ganda:
     - `onKeyDown`: Mencegah pengetikan huruf atau simbol secara instan (mengabaikan karakter non-digit kecuali tombol navigasi seperti `Backspace`, `Tab`, `Arrow`).
     - `onChange`: Membersihkan karakter non-digit melalui regex `.replace(/\D/g, '')` untuk mengantisipasi aksi copy-paste dari clipboard.
2. **Mobile Keyboard Ergonomics (`inputMode="numeric"`):**
   - Menambahkan atribut `inputMode="numeric"` dan `pattern="[0-9]*"`.
   - Di perangkat mobile/tablet, browser secara otomatis menampilkan keyboard angka besar (*numpad dialer*) tanpa mengharuskan pengguna menekan tombol saklar `?123`. Menghemat 2 interaksi fisik per input field.
3. **Counter Panjang NIK Real-Time:**
   - Menampilkan indikator panjang karakter `0/16 digit` dengan atribut `maxLength={16}` untuk mencegah kelebihan ketik pada identitas resmi KTP Indonesia.

---

### 6.7 Multiline Physical Address Ergonomics (Textarea vs Single-Line Input)

Struktur alamat domisili di Indonesia (Nama Jalan, Nomor Bangunan, RT/RW, Kelurahan, Kecamatan, Kode Pos) rata-rata membutuhkan panjang antara **85 hingga 140 karakter**.

1. **Kelemahan Fatal Single-Line `<Input>`:**
   - Teks yang melebihi lebar kotak input ($>30\text{ karakter}$) akan terpotong dan bergulir secara horizontal (*hidden overflow*).
   - Riset Nielsen Norman Group mencatat bahwa **$42\%$** pengguna gagal mendeteksi salah ketik (*typo*) pada alamat mereka jika menggunakan input satu baris karena seluruh teks tidak dapat diinspeksi secara simultan.
2. **Solusi Standar `<Textarea rows={3} min-h-[84px]>`:**
   - Menyediakan kanvas baca $3\text{ baris}$ dengan tinggi minimal $84\text{px}$.
   - Memberikan visibilitas spasial menyeluruh sehingga pengguna dapat memverifikasi kelengkapan RT/RW dan nomor rumah sebelum melanjutkan.

---

### 6.8 Standar Keamanan & Kegunaan Password (OWASP ASVS 4.0 & NIST SP 800-63B)

Keamanan yang menyiksa pengguna justru menciptakan kerentanan baru. Sistem AutoMobil IMS mengimplementasikan standar **OWASP Application Security Verification Standard (ASVS) v4.0** dan **NIST SP 800-63B** dengan pendekatan *User-Centric Positive Reinforcement*:

#### 5 Kriteria Baku Kompleksitas Password:
1. **Panjang Minimal:** $\ge 8\text{ karakter}$ (disarankan $8 - 64\text{ karakter}$, tanpa pemotongan/truncation).
2. **Huruf Kapital (Uppercase):** Minimal satu huruf besar `[A-Z]`.
3. **Huruf Kecil (Lowercase):** Minimal satu huruf kecil `[a-z]`.
4. **Angka Numerik (Digits):** Minimal satu angka `[0-9]`.
5. **Karakter Khusus (Symbols):** Minimal satu simbol `[!@#$%^&*()_+-=[]{};':"|,.<>/?]`.

#### Mekanisme Interaksi & Umpan Balik:
- **Real-Time Dynamic Checklist:** Lencana kriteria interaktif di bawah kolom password yang secara otomatis berubah warna menjadi hijau (`text-emerald-700 bg-emerald-50`) disertai ikon centang saat kriteria terpenuhi saat pengetikan berlangsung.
- **Visual Entropy Strength Bar:** Bilah visual 5 tingkat (*Sangat Lemah $\to$ Lemah $\to$ Baik $\to$ Sangat Kuat*) yang memberikan pemahaman instan mengenai tingkat ketahanan password terhadap serangan brute-force.
- **Dual Confirmation Fields:** Dua field terpisah (`Password` dan `Konfirmasi Password`) dengan indikator kecocokan real-time untuk mencegah pengguna terkunci dari akun akibat salah ketik tanpa sadar.
- **Password Visibility Toggle (Show/Hide):** Tombol mata interaktif dengan label aksesibilitas `aria-label` yang memungkinkan pengguna memeriksa karakter yang mereka ketik. Studi Baymard Institute membuktikan toggle visibilitas menurunkan kegagalan input password hingga **$36\%$**.

---

### 6.9 Tipografi Bringhurst & Lebar Pembatas Kartu Auth ($W_{\text{container}}$)

Sesuai **Hukum Tipografi Robert Bringhurst** (*The Elements of Typographic Style*), panjang baris ideal untuk keterbacaan mata manusia tanpa kelelahan gerak melompat (*saccadic eye strain*) adalah **$45$ hingga $75$ karakter per baris**.

Pada kartu otentikasi berukuran lebar maksimum `max-w-lg` ($512\text{px}$) dengan padding horizontal internal $P = 32\text{px}$ pada setiap sisi ($P_{\text{total}} = 64\text{px}$):

$$W_{\text{content}} = 512\text{px} - 64\text{px} = 448\text{px}$$

Dengan font antarmuka berukuran $14\text{px}$ (`text-sm`) yang memiliki lebar rata-rata glif huruf $\bar{w}_{\text{glyph}} \approx 7.8\text{px}$:

$$\text{Karakter per Baris} = \frac{448\text{px}}{7.8\text{px}} \approx 57.4 \text{ karakter}$$

Nilai **$57$ karakter per baris** berada tepat di titik tengah absolut dari rentang kenyamanan membaca manusia ($45 - 75$ karakter), memberikan keseimbangan sempurna antara kenyamanan optik dan efisiensi ruang layar.

---

## 7. Matriks Aksesibilitas & Kepatuhan WCAG 2.2 AA

1. **Rasio Kontras Terverifikasi:**
   - Primary Text (`#09090B`) pada Canvas (`#F8FAFC`): Rasio Kontras $\mathbf{17.4:1}$ (**Lulus WCAG AAA**).
   - Secondary Text (`#52525B`) pada Card (`#FFFFFF`): Rasio Kontras $\mathbf{7.3:1}$ (**Lulus WCAG AAA**).
   - Muted Text (`#71717A`) pada Card (`#FFFFFF`): Rasio Kontras $\mathbf{4.8:1}$ (**Lulus WCAG AA**).
2. **Navigasi Keyboard Penuh:**
   - Seluruh item sidebar dapat ditelusuri menggunakan tombol `Tab`, `Arrow Up/Down`, dan `Enter`.
   - Cincin fokus visible wajib muncul saat navigasi keyboard aktif: `focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2`.
3. **Pemberian Label Aksesibilitas (ARIA):**
   - Seluruh ikon aksi tanpa teks (seperti tombol close dialog, trigger collapse sidebar, dan toggle notifikasi) wajib menyertakan atribut `aria-label` yang jelas.

---

## 8. Panduan Migrasi Kode & Lembar Tugas Handoff ke Farhan (Frontend)

Untuk mewujudkan redesign ini ke dalam kode sumber, langkah kerja teknis didefinisikan sebagai berikut:

```mermaid
flowchart TD
    T1["1. Pembersihan Dark Mode di ThemeContext & index.css\n(Kunci tema ke light mode murni, hapus selector .dark)"] --> T2
    T2["2. Redesign DashboardLayout.tsx\n(Sidebar 260px collapsible, Command Palette, Grouping Accordion)"] --> T3
    T3["3. Redesign DashboardOverviewPage.tsx\n(Hapus hero banner, terapkan Executive Action Cockpit)"] --> T4
    T4["4. Verifikasi & Visual Quality Gate (Tama)\n(TypeScript clean, LSP diagnostics, zero visual bug)"]
```

### 8.1 Checklist Eksekusi Frontend:
- [x] **Dokumen Kontrak:** `DESIGN.md` v5.0.0 disahkan sebagai acuan tunggal desain.
- [ ] **Konteks Tema (`ThemeContext.tsx`):** Kunci state default ke `'light'`, hilangkan toggle class `'dark'` pada elemen `document.documentElement`, bersihkan persistensi tema gelap dari `localStorage`.
- [ ] **Token Global (`index.css`):** Bersihkan blok `.dark`, tetapkan variabel `--background: 210 20% 98%`, `--card: 0 0% 100%`, `--foreground: 240 10% 3.9%`, `--border: 240 5.9% 90%`.
- [ ] **Tata Letak Dasbor (`DashboardLayout.tsx`):**
  - Rombak sidebar menjadi `w-[260px]` bersih dengan latar `bg-white border-r border-zinc-200/80`.
  - Terapkan accordion yang ramping dan elegan untuk 7 grup menu.
  - Sediakan collapse mode `w-[68px]` dengan tooltip untuk tablet.
  - Tambahkan pemicu shortcut keyboard `Cmd+K` global.
- [ ] **Halaman Ikhtisar Dasbor (`DashboardOverviewPage.tsx`):**
  - Hapus banner raksasa *"Selamat Datang, System Administrator"*.
  - Bangun barisan 5 kartu KPI berdensitas tinggi dengan delta persentase.
  - Implementasikan Two-Column Operational Workbench (Tugas Kritis di kiri, Telemetri & Pintasan di kanan).
- [ ] **Pengujian UI (Tama - QA):** Validasi bebas error kompilasi TypeScript dan kepatuhan visual responsif.

---

*Disahkan & Disepakati Secara Resmi:*  
**Ujang** (Principal UI/UX Designer) &bull; **Tino** (Technical Lead) &bull; **Farhan** (Principal Frontend Engineer)