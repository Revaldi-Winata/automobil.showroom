# Skymetrics Luxury Monochrome Design System (DESIGN.md v4.0.0)
**AutoMobil Integrated Dealer Management System (IMS)**  
*Foundational Living Standards Document, Visual Contract & UI/UX Mathematical Specification*

> **Document Version:** 4.0.0 (Comprehensive Release)  
> **Status:** Approved Architectural Standard & Source of Truth  
> **Authors & Custodians:** Tino (Technical Lead), Ujang (Principal UI/UX Designer), Farhan (Principal Frontend Engineer)  
> **Target Framework:** React 19, Vite, Tailwind CSS v3.4, shadcn/ui, Radix UI Primitives  
> **Design Philosophy:** Antialiased Luxury Monochrome, Zero Visual Fatigue, Mathematically Grounded, Cross-Platform Ergonomics  

---

## 1. Executive Summary & Design Philosophy

AutoMobil IMS beroperasi pada dua ekosistem krusial:
1. **Showroom Publik & Portal Pelanggan:** Pengalaman visual elegan, bersih, dan mewah (*understated automotive luxury*) yang menampilkan armada kendaraan premium.
2. **Backoffice Dealership OS:** Lingkungan kerja intensif berdurasi panjang bagi staf Sales, Inventory Manager, Service Advisor, Teknisi Bengkel, dan Eksekutif Dealer.

Untuk menjamin **kenyamanan visual tanpa henti (*zero visual fatigue*)**, ketepatan interaksi di layar sentuh showroom, serta konsistensi sistemik antar-perangkat, antarmuka pengguna AutoMobil IMS menetapkan filosofi **Antialiased Luxury Monochrome**.

Prinsip dasar sistem ini:
- **100% Netralitas Warna Monokrom:** Menghilangkan saturasi warna aksen tajam (seperti biru neon, ungu jenuh, atau gradien mencolok) demi estetika industrial otomotif yang abadi (*timeless*).
- **Berakar pada Rumus Matematis:** Setiap ukuran font, spasi, radius sudut, hingga kontras kecerahan dihitung menggunakan formula pasti (*geometric progression, concentric radius, WCAG relative luminance, Fitts's Law*).
- **Ergonomi Lintas Perangkat (Cross-Platform First):** Dirancang optimal untuk digunakan langsung oleh staf di lapangan (smartphone dan tablet) maupun meja kerja kantor (laptop dan desktop).
- **Fondasi Komponen shadcn/ui:** Arsitektur UI berbasis komponen headless Radix UI dengan kontrol penuh atas markup Tailwind CSS.

---

## 2. Aturan Mutlak: Larangan Pure Black (`#000000`) & Pure White (`#FFFFFF`)

### 2.1 Alasan Ilmiah & Ergonomi Layar
Penggunaan warna hitam murni 100% (`#000000`) dan putih murni 100% (`#FFFFFF`) menyebabkan:
1. **Halation & Visual Astigmatism:** Kontras ekstrem (21:1) antara `#000000` dan `#FFFFFF` menyebabkan efek pendaran cahaya (*glare*) pada mata dan kelelahan saraf optik setelah penggunaan operasional >30 menit.
2. **Subpixel Blurring pada Layar OLED/AMOLED:** Warna `#000000` murni mematikan diode piksel sepenuhnya, memicu efek *black smearing* saat pengguna menggulir daftar inventaris kendaraan secara cepat pada smartphone/tablet.
3. **Kesan Plastis vs. Kesan Mewah:** Produk mewah (seperti katalog otomotif Porsche, Mercedes-Benz, Genesis) menggunakan warna abu-abu arang arsitektural (*charcoal obsidian*) dan putih sutra lembut (*cashmere off-white*).

> [!CAUTION]
> **DILARANG KERAS** menggunakan warna `#000000` atau `#FFFFFF` dalam kode CSS, Tailwind classes, inline styles, maupun aset SVG! Pelanggaran akan digagalkan oleh QA visual gate.

### 2.2 Tabel Kontrak Token Warna Luxury Monochrome

| Token UI | Token Terlarang | Token Wajib Digunakan | Nilai HSL Baku | Kode HEX Baku | Karakter & Penggunaan Visual |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Light Canvas** | `#FFFFFF` | `bg-background` | `220 14% 96%` | `#F1F2F4` | Kanvas dasar off-white sejuk, menghadirkan nuansa lantai showroom semen ekspos premium. |
| **Light Card Surface** | `#FFFFFF` | `bg-card` | `0 0% 98%` | `#FAFAFA` | Permukaan kartu inventaris & widget bento dengan elevasi kontras halus terhadap kanvas. |
| **Light Primary Text** | `#000000` | `text-foreground` | `240 10% 4%` | `#09090B` | Hitam arang elegan (*deep charcoal*), ketajaman tipografi maksimal tanpa silau optik. |
| **Light Muted Text** | `#777777` | `text-muted-foreground` | `240 3.8% 46.1%`| `#71717A` | Abu-abu netral untuk label sekunder, deskripsi, dan metadata non-kritis. |
| **Light Border / Input**| `#000000` / `#D1D5DB` | `border-border` | `240 5.9% 88%` | `#E4E4E7` | Garis batas tipis 1px pembatas komponen visual. |
| **Dark Canvas** | `#000000` | `dark:bg-background` | `240 10% 4%` | `#09090B` | Latar belakang gelap obsidian berkarakter studio malam (*studio showroom night mode*). |
| **Dark Card Surface** | `#000000` | `dark:bg-card` | `240 5.9% 10%` | `#18181B` | Permukaan panel modul dan telemetry card dengan kedalaman dimensi visual. |
| **Dark Primary Text** | `#FFFFFF` | `dark:text-foreground` | `0 0% 98%` | `#FAFAFA` | Putih kasmir lembut (*cashmere white*) yang sangat nyaman dibaca dalam durasi panjang. |
| **Dark Muted Text** | `#888888` | `dark:text-muted-foreground` | `240 5% 64.9%` | `#A1A1AA` | Abu-abu perak untuk teks penjelas dalam mode gelap. |
| **Dark Border / Input** | `#333333` | `dark:border-border` | `240 3.7% 18%` | `#27272A` | Batas kontur kartu dan pembatas baris tabel data. |

---

## 3. Rumus-Rumus Matematis dalam UI/UX (Mathematical Foundations)

Seluruh dimensi visual dalam antarmuka AutoMobil IMS diturunkan dari formulasi matematis baku untuk memastikan proporsi harmonis dan skalabilitas lintas resolusi.

### 3.1 Rumus 1: Modular Typographic Scale (Skala Tipografi Geometris)
Skala ukuran huruf ditentukan menggunakan deret geometri dengan rasio **Major Third ($r = 1.250$)** dan basis ukuran standar $f_0 = 16\text{px}$ ($1\text{rem}$):

$$f_n = f_0 \times r^n$$

di mana $n \in \mathbb{Z}$ mewakili tingkat hierarki hierarki teks:

| Level ($n$) | Perhitungan ($f_n$) | Dibulatkan | Kelas Tailwind | Penggunaan Komponen |
| :---: | :--- | :--- | :--- | :--- |
| **$-2$** | $16 \times 1.25^{-2} = 10.24\text{px}$ | **$11\text{px}$ / $12\text{px}$** | `text-[11px]` / `text-xs` | Badge status, timestamp, telemetry tags, micro-labels. |
| **$-1$** | $16 \times 1.25^{-1} = 12.80\text{px}$ | **$13\text{px}$ / $14\text{px}$** | `text-xs` / `text-sm` | Data cell tabel, input form label, helper text, breadcrumbs. |
| **$0$** | $16 \times 1.25^{0} = 16.00\text{px}$ | **$16\text{px}$** | `text-base` | Teks paragraf utama, tombol aksi utama, navigasi link. |
| **$+1$** | $16 \times 1.25^{1} = 20.00\text{px}$ | **$20\text{px}$** | `text-xl` | Judul kartu inventaris, header modal dialog, subheader bento. |
| **$+2$** | $16 \times 1.25^{2} = 25.00\text{px}$ | **$24\text{px}$** | `text-2xl` | Nilai metrik KPI analitik, judul seksi halaman, harga mobil OTR. |
| **$+3$** | $16 \times 1.25^{3} = 31.25\text{px}$ | **$30\text{px}$ / $32\text{px}$** | `text-3xl` | Judul drawer inspeksi, ringkasan kalkulator kredit. |
| **$+4$** | $16 \times 1.25^{4} = 39.06\text{px}$ | **$36\text{px}$ / $40\text{px}$** | `text-4xl` | Header halaman dasbor utama (*Page Title*). |
| **$+5$** | $16 \times 1.25^{5} = 48.83\text{px}$ | **$48\text{px}$** | `text-5xl` | Hero showcase display pada portal publik. |

### 3.2 Rumus 2: Dynamic Leading / Line-Height Ratio (Jarak Baris Dinamis)
Untuk mempertahankan keterbacaan optimal (*optimal eye tracking*), jarak baris teks memiliki korelasi terbalik dengan ukuran font. Teks display besar membutuhkan jarak baris rapat, sedangkan teks kecil membutuhkan ruang bernafas lebih longgar:

$$LH(f) = \text{round\_to\_multiple}\left( \text{clamp}(1.15, 1.60 - 0.0075 \times f, 1.60) \times f, 4\text{px} \right)$$

- **Display & Headings ($f \ge 32\text{px}$):** Rasio $1.15 \times - 1.20 \times$ (`leading-tight`, `tracking-tight`).
- **Body & Controls ($14\text{px} \le f \le 18\text{px}$):** Rasio $1.40 \times - 1.50 \times$ (`leading-normal`, `tracking-normal`).
- **Microcopy & Captions ($f \le 12\text{px}$):** Rasio $1.50 \times - 1.60 \times$ (`leading-relaxed`, `tracking-wide`).

### 3.3 Rumus 3: Sistem Spacing 8pt Modular Grid
Seluruh margin, padding, celah (*gap*), dan dimensi kontainer wajib merupakan kelipatan matematis dari $8\text{px}$ (dengan kelipatan mikro $4\text{px}$ untuk *compact micro-padding*):

$$S_n = 8 \times n\quad \text{untuk } n \in \{0.5, 1, 1.5, 2, 3, 4, 6, 8, 12\}$$

- **$S_{0.5} = 4\text{px}$ (`p-1`, `gap-1`):** Micro-spacing, badge horizontal padding, border gap.
- **$S_{1.0} = 8\text{px}$ (`p-2`, `gap-2`):** Compact button padding, menu item spacing, status pill padding.
- **$S_{1.5} = 12\text{px}$ (`p-3`, `gap-3`):** Input field interior padding, dropdown list gap.
- **$S_{2.0} = 16\text{px}$ (`p-4`, `gap-4`):** Table cell padding, card inner margin, dialog body padding.
- **$S_{3.0} = 24\text{px}$ (`p-6`, `gap-6`):** Bento grid gap, card section header spacing, widget separation.
- **$S_{4.0} = 32\text{px}$ (`p-8`, `gap-8`):** Main dashboard view padding, modal dialog boundary.
- **$S_{6.0} = 48\text{px}$ (`p-12`, `gap-12`):** Section vertical spacing on public portal.
- **$S_{8.0} = 64\text{px}$ (`py-16`):** Hero showcase container separation.

### 3.4 Rumus 4: Concentric Corner Radius Formula (Radius Lengkungan Konsentris)
Saat sebuah elemen persegi bersarang di dalam elemen lain (*nested card within card* atau *input within card*), radius sudut elemen dalam **wajib** mengikuti rumus konsentris agar kurva tidak terlihat terjepit (*corner pinching*):

$$R_{\text{inner}} = \max\left(0, R_{\text{outer}} - P\right)$$

di mana:
- $R_{\text{outer}}$ adalah radius sudut kontainer luar.
- $P$ adalah ketebalan padding antara kontainer luar dan elemen dalam.
- $R_{\text{inner}}$ adalah radius sudut elemen di dalamnya.

*Contoh Penerapan:*  
Jika Kartu Inventaris menggunakan $R_{\text{outer}} = 24\text{px}$ (`rounded-[24px]`) dengan padding dalam $P = 12\text{px}$ (`p-3`), maka gambar thumbnail kendaraan di dalamnya wajib menggunakan:
$$R_{\text{inner}} = 24 - 12 = 12\text{px} \implies \text{Tailwind class: } \texttt{rounded-[12px]}$$

#### Skala Hierarki Radius AutoMobil IMS:
```
[28px] Auth Card Container & Large Dialogs
  └── [24px] Bento Widgets & Vehicle Inventory Cards
        └── [20px] Sticky Topbar & Metric KPI Containers
              └── [14px] Primary CTA Buttons & Action Controls
                    └── [12px] Form Inputs, Selects & Tabs
                          └── [8px] Status Badges & Quick Chips
```

### 3.5 Rumus 5: WCAG 2.2 Relative Luminance & Contrast Ratio (Aksesibilitas AAA)
Keterbacaan dan rasio kontras warna divalidasi menggunakan formula Luminansi Relatif CIE sRGB:

$$L = 0.2126 \times R_{\text{linear}} + 0.7152 \times G_{\text{linear}} + 0.0722 \times B_{\text{linear}}$$

di mana untuk setiap saluran warna $C \in \{R, G, B\}$:
$$C_{\text{linear}} = \begin{cases} \dfrac{C_{\text{srgb}}}{12.92}, & \text{jika } C_{\text{srgb}} \le 0.04045 \\ \left(\dfrac{C_{\text{srgb}} + 0.055}{1.055}\right)^{2.4}, & \text{jika } C_{\text{srgb}} > 0.04045 \end{cases}$$

Rasio kontras $C$ antara dua warna dengan luminansi $L_1$ (warna terang) dan $L_2$ (warna gelap):
$$\text{Contrast Ratio } (C) = \frac{L_1 + 0.05}{L_2 + 0.05}$$

- **Teks Reguler ($< 18\text{px}$):** Wajib memenuhi standar **WCAG AAA** ($C \ge 7.0:1$).
- **Teks Besar ($\ge 18\text{px}$ bold atau $\ge 24\text{px}$):** Wajib memenuhi $C \ge 4.5:1$.
- **Komponen Interaktif & Border Kontrol:** Wajib memenuhi $C \ge 3.0:1$.

*Hasil Verifikasi Token AutoMobil:*
- Light Mode: Text `#09090B` pada Background `#F1F2F4` $\implies \mathbf{C = 17.2:1}$ (**Pass WCAG AAA**).
- Dark Mode: Text `#FAFAFA` pada Background `#09090B` $\implies \mathbf{C = 17.8:1}$ (**Pass WCAG AAA**).

### 3.6 Rumus 6: Fitts's Law untuk Target Sentuh (Touch Target Ergonomics)
Waktu tempuh pengguna untuk menekan tombol aksi ($MT$) ditentukan oleh Hukum Fitts:

$$MT = a + b \log_2 \left( \frac{2D}{W} \right)$$

di mana:
- $D$ adalah jarak gerakan jari/kursor menuju tombol target.
- $W$ adalah lebar/tinggi bidang target sentuh.

Untuk mempercepat reaksi staf di lapangan dan menekan angka salah sentuh (*mis-click error rate* $\to 0$):
- **Dimensi Bounding Box Minimum Target Sentuh ($W$):**  
  $$\mathbf{W_{\min} \ge 44\text{px} \times 44\text{px}} \quad (\text{Apple HIG \& WCAG 2.2 Criterion 2.5.8})$$
  Pada komponen kompak (seperti icon buttons atau pagination), gunakan visual $32\text{px}$ namun berikan sentuhan pseudo-element atau padding transparan sebesar minimal $44\text{px}$ (`min-h-[44px] min-w-[44px]`).

### 3.7 Rumus 7: Fluid Typography via CSS `clamp()`
Untuk mencegah perpecahan teks yang kaku antar-breakpoint, teks hero dan judul besar menggunakan interpolasi linier berbasis viewport width:

$$\text{Size}(vw) = \text{clamp}\left( f_{\min},\; f_{\min} + (f_{\max} - f_{\min}) \times \frac{100\text{vw} - W_{\min}}{W_{\max} - W_{\min}},\; f_{\max} \right)$$

*Implementasi:*
- **Hero Title Showroom:**  
  `font-size: clamp(2rem, 1.5rem + 2.5vw, 3.25rem);` ($32\text{px}$ pada mobile $360\text{px} \to 52\text{px}$ pada desktop $1440\text{px}$).

### 3.8 Rumus 8: Automotive Vehicle Card Aspect Ratio
Untuk menampilkan kendaraan dengan proporsi realistis tanpa distorsi cropping:
- **Showroom Showcase Gallery:** Mengadopsi Rasio Emas Otomotif ($\Phi \approx 1.618$) atau format fotografi $16:9$ ($1.778$):
  $$H = \frac{W}{1.778} \implies \texttt{aspect-video} \quad \text{atau} \quad H = \frac{W}{1.5} \implies \texttt{aspect-[3/2]}$$

---

## 4. Matriks Responsivitas & Ergonomi Lintas Platform (Cross-Platform Matrix)

Sistem AutoMobil IMS digunakan pada 3 form-factor utama dalam ekosistem dealer:
1. **Smartphone (360px – 480px):** Staf Sales mengecek ketersediaan unit di halaman showroom; teknisi memindai barcode VIN; pelanggan booking test drive.
2. **Tablet / iPad (768px – 1024px):** Service Advisor mencatat keluhan servis di car bay; inspeksi unit trade-in langsung di samping fisik mobil; tanda tangan digital SPK.
3. **Laptop / Desktop Workstation (1280px – 1920px+):** Manajemen inventaris batch, pelaporan akuntansi, audit log RBAC, konfigurasi sistem.

```mermaid
flowchart TD
    subgraph Viewports ["Matriks Breakpoint Lintas Perangkat"]
        MB["Mobile Phone\n320px - 639px\n(Viewport: sm)"]
        TB["Tablet / iPad\n640px - 1023px\n(Viewport: md)"]
        DT["Desktop / Laptop\n1024px - 1439px\n(Viewport: lg)"]
        WS["Ultra-wide Workstation\n1440px+\n(Viewport: xl/2xl)"]
    end

    subgraph UX_Patterns ["Pola Adaptasi UI"]
        MB --> P1["Bottom Sheet / Drawer (Vaul)\nBottom Action Bar (Thumb Zone)\nTable -> Card Mode"]
        TB --> P2["Collapsible 64px Icon Rail\nSplit-Pane Inspection View\nResponsive Form Grids (2 Kolom)"]
        DT --> P3["Full 260px Expanded Sidebar\nHigh-Density Data Grids\nMulti-Column Modal Dialogs"]
        WS --> P4["Bento Grid Telemetry\nMax-w-7xl Centered Container\nSide-by-side Inspection Panels"]
    end
```

### 4.1 Tabel Spesifikasi Breakpoint & Pola Adaptasi

| Breakpoint | Target Layar | Peran Staf / Kasus Penggunaan | Pola Navigasi | Pola Tabel Data |
| :--- | :--- | :--- | :--- | :--- |
| **`sm` (<640px)** | Smartphone (iPhone, Samsung Galaxy) | Sales di showroom floor, pelanggan portal publik. | Mobile Bottom Sheet / Drawer (`Vaul`), header ramping dengan hamburger trigger. | Tabel beralih menjadi *Stacked Card View* dengan aksi swipe. |
| **`md` (640px - 1023px)** | Tablet portrait & landscape (iPad 10.2", Galaxy Tab) | Service Advisor di service bay, inspeksi trade-in unit fisik. | Collapsed Sidebar (64px Icon Rail) dengan tooltip melayang, topbar sticky. | Tabel berkondensasi dengan scroll horizontal halus dan kolom status di-pin. |
| **`lg` (1024px - 1439px)** | Laptop standar (MacBook Air 13", ThinkPad 14") | Backoffice Admin, Finance, Sales Manager. | Full Sidebar 260px dengan teks & counter badge, toggleable collapse. | High-density data grid lengkap dengan sorting dan filtering. |
| **`xl` / `2xl` (>=1440px)**| Monitor Ultrawide / Desktop Workstation | Manajemen Dealer, Analisis KPI, Telemetri Multi-Cabang. | Fixed Cockpit Navigation dengan widget bento grid 4 kolom. | Multi-column audit table dengan inline quick preview drawer. |

### 4.2 Ergonomi Thumb-Zone pada Perangkat Bergerak
Pada layar smartphone dan tablet sentuh, interaksi utama diletakkan pada area jangkauan jempol tangan (*Natural Thumb Zone*):
- **Zona Bawah (0px – 180px dari tepi bawah):** Tombol aksi utama (*Floating Action Buttons*, navigasi Sheet, tombol Simpan/Konfirmasi).
- **Zona Tengah:** Daftar konten, kartu inventaris, form input teks.
- **Zona Atas:** Informasi status statis, filter chip sekunder, avatar profil.

---

## 5. Taksonomi Terminologi UI/UX (Standardized Terminology Dictionary)

Untuk menjaga kesatuan bahasa komunikasi antara Tim Desain (Ujang), Frontend (Farhan), dan QA (Tama), ditetapkan taksonomi istilah baku:

### 5.1 Lapisan Spasial & Kontainer (*Elevation & Surfaces*)
- **`Canvas`:** Latar belakang paling dasar di mana seluruh elemen diletakkan (Light: `#F1F2F4`, Dark: `#09090B`).
- **`Surface` / `Card`:** Lapisan yang ditinggikan secara visual dengan garis batas border tipis untuk mengelompokkan data yang saling berelasi.
- **`Overlay`:** Lapisan di atas surface yang memblokir interaksi di bawahnya (misal: Modal Dialog, Sheet Drawer, Dropdown Popover).
- **`Backdrop`:** Efek peredupan latar belakang (`bg-background/80 backdrop-blur-sm`) saat overlay aktif.

### 5.2 Siklus Status Interaksi Komponen (*State Lifecycle*)
Setiap komponen interaktif wajib mendefinisikan 9 status visual berikut:
1. **`Default`:** Status istirahat awal komponen.
2. **`Hover`:** Kursor mouse berada di atas elemen (`hover:bg-muted/60`).
3. **`Active` / `Pressed`:** Elemen sedang ditekan secara fisik atau sentuhan (`active:scale-[0.98]`).
4. **`Focus-Visible`:** Elemen menerima fokus melalui navigasi keyboard (`ring-2 ring-foreground/20 ring-offset-2`).
5. **`Disabled`:** Komponen tidak dapat diinteraksikan (`opacity-50 cursor-not-allowed pointer-events-none`).
6. **`Loading` / `Pending`:** Menunggu respons jaringan dengan indikator spinner atau placeholder skeleton beranimasi denyut halus.
7. **`Empty` (Zero State):** Menampilkan ilustrasi monokrom minimalis, pesan ramah, dan tombol CTA saat data bernilai kosong (`[]`).
8. **`Error` / `Invalid`:** Input atau operasi gagal dengan border rose dan pesan kesalahan yang jelas di bawah input.
9. **`Success`:** Konfirmasi operasi berhasil dengan ikon checklist monokrom atau status badge emerald.

### 5.3 Kamus Istilah Dwibahasa UI/UX (Indonesian & English)

| Terminologi Teknis UI/UX | Istilah Baku Bahasa Indonesia | Penggunaan dalam Konteks Antarmuka |
| :--- | :--- | :--- |
| **Drawer / Sheet** | Panel Geser Samping / Bawah | Formulir cepat atau inspeksi detail yang muncul dari tepi layar. |
| **Dialog / Modal** | Jendela Dialog Interaktif | Konfirmasi aksi penting atau input formulir fokus. |
| **Toast** | Notifikasi Mengambang | Pemberitahuan singkat keberhasilan/kegagalan di sudut layar. |
| **Badge / Pill** | Lencana Status | Penanda status unit (`AVAILABLE`, `RESERVED`, `SOLD`). |
| **Skeleton Placeholder** | Rangka Muat Visual | Blok animasi monokrom saat data inventaris sedang diunduh. |
| **Combobox / Select** | Kotak Pemilih Terfilter | Input pilihan dinamis (misal: Model Kendaraan, Cabang Dealer). |
| **Tooltip** | Petunjuk Pintas Melayang | Teks pembantu singkat saat kursor menyorot ikon teknis. |
| **Bento Grid** | Tata Letak Petak Modular | Penataan dasbor metrik bergaya kartu asimetris modern. |

---

## 6. Standar Komponen shadcn/ui & Library UI/UX Pendukung

### 6.1 Fondasi shadcn/ui
AutoMobil IMS dibangun di atas **shadcn/ui** yang mengutilisasi primitif `@radix-ui` dengan kustomisasi Tailwind murni.

#### Daftar Inventaris Komponen Inti:
1. **`Button` (`components/ui/button.tsx`):** Mendukung varian `default` (Luxury Charcoal), `secondary`, `outline`, `ghost`, `destructive`. Dilengkapi micro-radius `rounded-[14px]` dan target sentuh $\ge 44\text{px}$.
2. **`Card` (`components/ui/card.tsx`):** Wadah bento grid dan data inventaris dengan radius `rounded-[24px]` dan border netral halus.
3. **`Input` & `Label` (`components/ui/input.tsx`, `label.tsx`):** Radius `rounded-[12px]`, transisi border focus `ring-1 ring-ring`.
4. **`Dialog` (`components/ui/dialog.tsx`):** Modal dialog terpusat dengan radius `rounded-[28px]`, animasi scale-in, dan penutupan keyboard `Esc`.
5. **`Select` / `DropdownMenu` (`components/ui/select.tsx`, `dropdown-menu.tsx`):** Komponen menu mengambang dengan isolasi stacking context bebas bug blur Chromium.
6. **`Table` (`components/ui/table.tsx`):** Grid data performa tinggi untuk daftar inventaris dan master data.
7. **`Tabs` (`components/ui/tabs.tsx`):** Tab selector dengan pil aktif berlatar arang dan teks kontras.
8. **`Badge` (`components/ui/badge.tsx`):** Lencana status dengan formula kontras WCAG AAA.
9. **`Avatar` (`components/ui/avatar.tsx`):** Wadah foto staf/profil dengan inisial cadangan bergaya monokrom.
10. **`Tooltip` (`components/ui/tooltip.tsx`):** Petunjuk tombol cepat untuk mode sidebar terlipat.

### 6.2 Evaluasi & Rekomendasi Library UI/UX Tambahan
Berdasarkan hasil musyawarah antara Tino, Ujang, dan Farhan, untuk menyempurnakan pengalaman antarmuka lintas perangkat tanpa mengorbankan performa bundle, disepakati integrasi library pelengkap berikut:

| Nama Library | Peran & Alasan Kebutuhan Teknis | Kompatibilitas & Dampak Bundle | Status Rekomendasi |
| :--- | :--- | :--- | :---: |
| **`vaul`** | **Mobile Drawer Sheet:** Primitif drawer berbasis gesture sentuh (geser ke bawah untuk menutup) mirip native iOS/Android sheet. Sangat esensial untuk formulir inspeksi cepat pada smartphone & tablet showroom. | Sangat ringan (~4kB), dibangun di atas Radix Dialog. | **Sangat Direkomendasikan (P0)** |
| **`sonner`** | **Luxury Monochrome Toasts:** Sistem notifikasi toast modern yang dapat ditumpuk (*stackable*), mendukung swipe dismiss, dan sangat cocok dengan tema monokrom. Jauh lebih bersih dan andal dibanding react-hot-toast. | Zero-dependency, performa tinggi (~3kB). | **Sangat Direkomendasikan (P0)** |
| **`framer-motion`** | **Fluid Micro-Interactions:** Animasi transisi antar tab (layoutId active indicator), pergantian rute halus, dan pembukaan drawer, dengan kepatuhan penuh terhadap settingan OS `prefers-reduced-motion`. | Tree-shakeable, standar industri React. | **Direkomendasikan (P1)** |
| **`embla-carousel-react`** | **Vehicle Showroom Carousel:** Komponen carousel foto unit mobil dengan dukungan gesture sentuh swipe di tablet dan ponsel pintar showroom floor. | Ringan (~3kB), headless, tanpa dependensi CSS eksternal. | **Direkomendasikan (P1)** |
| **`recharts`** | **Dealership Analytics Charts:** Grafik garis dan batang untuk visualisasi tren penjualan unit, okupansi bay servis bengkel, dan performa sales. Dapat distilasi 100% monokrom melalui CSS variables. | Didesain khusus untuk React SVG. | **Direkomendasikan (P1)** |
| **`cmdk`** | **Global Command Palette:** Dialog pencarian cepat keyboard `Cmd+K` / `Ctrl+K` untuk mencari unit mobil berdasarkan VIN, nomor plat, nama pelanggan, atau nomor SPK dalam hitungan milidetik. | Dibuat oleh tim yang sama dengan shadcn. | **Direkomendasikan (P2)** |
| **`lucide-react`** | **Automotive & UI Iconography:** Ikon garis geometris seragam dengan ketebalan stroke `1.5px` atau `2px` yang konsisten. | *Sudah Terpasang & Digunakan.* | **Telah Diadopsi (Active)** |

---

## 7. Status Badges & Psikologi Warna Terkalibrasi (WCAG AAA)

Meskipun sistem mengusung estetika monokrom mewah, lencana status kendaraan dan operasional dealer tetap membutuhkan pembeda visual fungsional (*functional semantic coloring*). 

Untuk mematuhi aturan **larangan warna neon tajam** sekaligus menjamin **WCAG AAA Contrast ($\ge 7.0:1$)**, warna status diimplementasikan melalui teknik **Tinted Glass Monochrome**:

| Status Entitas | Latar Belakang (Light) | Teks & Border (Light) | Latar Belakang (Dark) | Teks & Border (Dark) | Rasio Kontras |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **`AVAILABLE` / Siap Jual** | `bg-emerald-500/10` | `text-emerald-800 border-emerald-500/25` | `dark:bg-emerald-500/15` | `dark:text-emerald-400 dark:border-emerald-500/30` | $\ge 7.2:1$ (AAA) |
| **`RESERVED` / Dalam Booking** | `bg-amber-500/10` | `text-amber-800 border-amber-500/25` | `dark:bg-amber-500/15` | `dark:text-amber-400 dark:border-amber-500/30` | $\ge 7.1:1$ (AAA) |
| **`SOLD` / Terkirim** | `bg-zinc-500/10` | `text-zinc-800 border-zinc-500/25` | `dark:bg-zinc-500/15` | `dark:text-zinc-300 dark:border-zinc-500/30` | $\ge 8.5:1$ (AAA) |
| **`MAINTENANCE` / Bengkel** | `bg-orange-500/10` | `text-orange-800 border-orange-500/25` | `dark:bg-orange-500/15` | `dark:text-orange-400 dark:border-orange-500/30` | $\ge 7.0:1$ (AAA) |
| **`CANCELLED` / Batal** | `bg-rose-500/10` | `text-rose-800 border-rose-500/25` | `dark:bg-rose-500/15` | `dark:text-rose-400 dark:border-rose-500/30` | $\ge 7.3:1$ (AAA) |

---

## 8. Standar Multibahasa (Bilingual Localization Standard)

1. **Dukungan Dua Bahasa Penuh (ID & EN):**
   - Mode `id` (Bahasa Indonesia): Bahasa utama sistem operasional dealer lokal. Format mata uang: `Rp 750.000.000` (`id-ID`).
   - Mode `en` (English): Bahasa kedua untuk eksekutif atau kebutuhan multi-nasional.
2. **Buffer Ekspansi Teks (+30% Text Expansion Rule):**
   - Frasa bahasa Indonesia rata-rata memiliki karakter 20% hingga 35% lebih panjang dibanding bahasa Inggris (contoh: *"Book Test Drive"* $\to$ *"Jadwalkan Sesi Uji Kendara"*).
   - Seluruh kontainer tombol, badge, dan judul kolom tabel **wajib** memperhitungkan kelonggaran teks ini tanpa memicu pemotongan teks buruk (*awkward word breaking*) atau tombol terpotong pada layar mobile.
3. **Penyimpanan Status Bahasa:**
   - Tersimpan persisten di `localStorage('automobil-language')` dan terhubung terpusat melalui hook `useLanguage()`.

---

## 9. Quality Assurance Checklist (Pintu Kelulusan Tama)

Sebelum sebuah fitur atau halaman baru disetujui untuk rilis, tim pengembang wajib memenuhi checklist berikut:
- [ ] **Zero Pure Color Audit:** Tidak ditemukan kode warna `#000000`, `#FFFFFF`, `rgb(0,0,0)`, atau `rgb(255,255,255)` dalam berkas kode.
- [ ] **Touch Target Verification:** Semua tombol aksi dan ikon interaktif memiliki luas klik sentuh minimal $44\text{px} \times 44\text{px}$ pada mode mobile/tablet.
- [ ] **Concentric Radius Integrity:** Radius elemen dalam selalu lebih kecil atau sama dengan $R_{\text{outer}} - \text{padding}$.
- [ ] **No Subpixel Chromium Blur:** Elemen dropdown/popover tidak diletakkan di dalam kontainer ber-`backdrop-blur` aktif untuk mencegah blur font pada Windows OS.
- [ ] **Cross-Device Testing:** Antarmuka telah diuji pada viewport Smartphone ($375\text{px}$), Tablet ($768\text{px}$), dan Desktop ($1440\text{px}$).
- [ ] **Bilingual String Completeness:** Tidak ada teks hardcoded statis tanpa fungsi pelokalan `t(...)`.
- [ ] **TypeScript & LSP Clean:** Berkas terkompilasi bersih tanpa peringatan diagnostik lint atau tipe data.

---

*Disahkan oleh Dewan Arsitektur & Desain AutoMobil:*  
**Tino** (Technical Lead) &bull; **Ujang** (Principal UI/UX Designer) &bull; **Farhan** (Principal Frontend Engineer)
