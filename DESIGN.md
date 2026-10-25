# Skymetrics Luxury Monochrome Design System (DESIGN.md v3.1.0)
**AutoMobil Integrated Dealer Management System (IMS)**  
*Standards Document & Visual Contract*

---

## 1. Filosofi Desain: Antialiased Luxury Monochrome

Sesuai standar operasional industri otomotif premium dan spesifikasi proyek AutoMobil, antarmuka pengguna menerapkan estetika **Antialiased Luxury Monochrome**. Desain ini dirancang khusus untuk operasional backoffice intensif maupun showroom publik berkelas tinggi dengan kenyamanan visual jangka panjang (*zero visual fatigue*).

---

## 2. Aturan Mutlak: Larangan Pure Black (`#000000`) & Pure White (`#FFFFFF`)

Untuk mencegah kelelahan mata (*visual fatigue*), artefak kontras tajam, serta mempertahankan kesan mewah (*understated automotive luxury*), **DILARANG MENGGUNAKAN WARNA HITAM DAN PUTIH MURNI 100%**:

| Jenis Token | Token Terlarang | Token Wajib Digunakan | Deskripsi Visual & Psikologi Warna |
| :--- | :--- | :--- | :--- |
| **Light Canvas** | `#FFFFFF` | `#F1F2F4` / `#F8F9FA` | Off-white lembut berkarakter industrial showroom |
| **Light Card Surface** | `#FFFFFF` | `#FAFAFA` / `#FDFDFE` | Permukaan kartu dengan kontras halus terhadap kanvas |
| **Light Primary Text** | `#000000` | `#18181B` (`zinc-900`) / `#09090B` | Hitam arang elegan (*deep charcoal*), tidak menusuk mata |
| **Dark Canvas** | `#000000` | `#09090B` (`zinc-950`) / `#141517` | Latar belakang gelap bersahaja dengan rona netral |
| **Dark Card Surface** | `#000000` | `#18181B` (`zinc-900`) / `#1A1B1E` | Permukaan panel dan kartu dengan elevasi visual halus |
| **Dark Primary Text** | `#FFFFFF` | `#FAFAFA` (`zinc-50`) / `#F4F4F5` | Teks putih lembut yang nyaman dibaca jangka panjang |

---

## 3. Sistem Spacing Modular 8pt Grid

Seluruh layout, container, margin, padding, dan gap antarelemen wajib mematuhi sistem kisi matematis kelipatan 8px (dengan kelipatan 4px untuk *micro-spacing*):

- `4px` (`p-1`, `gap-1`): Micro-spacing, badge padding, border separator.
- `8px` (`p-2`, `gap-2`): Small icon button padding, compact list items.
- `12px` (`p-3`, `gap-3`): Input inner padding, dropdown item padding.
- `16px` (`p-4`, `gap-4`): Table cells, standard modal inner padding.
- `24px` (`p-6`, `gap-6`): Bento grid widgets, section gaps, telemetry cards.
- `32px` (`p-8`, `gap-8`): Large hero showcase sections, main dashboard containers.

---

## 4. Hierarki Sudut Lengkungan (Rounded Metric Hierarchy)

Untuk menjaga kesatuan bentuk geometris kendaraan modern, radius sudut diatur secara hirarkis:

| Nilai Radius | Token Tailwind | Komponen yang Menggunakan |
| :--- | :--- | :--- |
| **28px** | `rounded-[28px]` | Main Auth Card Container (`AuthLayout`), Bento feature cards, Large Modal Dialogs (`DialogContent`). |
| **24px** | `rounded-[24px]` | Bento Grid Widgets, Telemetry Cards, Vehicle Inventory Showcase Cards (`Card`). |
| **20px** | `rounded-[20px]` | Sticky Topbar Header, KPI Metric Cards, Filter Container Bar, Table Containers. |
| **14px** | `rounded-[14px]` | Primary CTA Buttons, Secondary Action Buttons, Brand Logo Badges. |
| **12px** | `rounded-[12px]` | Form Inputs, Select/Combobox Controls, TabsList, Compact Dialog Buttons. |
| **8px** | `rounded-[8px]` | Status Badges, Telemetry Tags, Quick Role Chips, Filter Pills. |

---

## 5. Tipografi & Kontras Aksesibilitas (WCAG AAA)

1. **Tipografi Geometris:**
   - Font Antarmuka Utama: `"Plus Jakarta Sans"` / `"Outfit"`, `-apple-system`, `sans-serif`.
   - Font Data Monospace: `"JetBrains Mono"`, `Menlo`, `monospace` (digunakan pada VIN, Nomor Mesin, Plat Nomor, Harga OTR, dan Timestamp).
2. **Status Badges & Rasio Kontras (Contrast >= 7.0:1):**
   - **Positive / Showroom Ready (`AVAILABLE`):** `bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30`.
   - **Warning / Booking Hold (`RESERVED`):** `bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30`.
   - **Neutral / Delivered (`SOLD`):** `bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border border-zinc-500/30`.
   - **Destructive / Inactive (`INACTIVE`):** `bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30`.

---

## 6. Standar Multibahasa (Bilingual ID / EN)

- Seluruh string antarmuka publik, login, register, dan navigasi dasbor wajib dimuat melalui `LanguageContext` (`t(...)`).
- Bahasa bawaan (*default*): **Bahasa Indonesia (`id`)**.
- Pilihan bahasa alternatif: **English (`en`)**.
- Pergantian bahasa tersimpan secara persisten dalam `localStorage('automobil-language')` dan berubah seketika tanpa reload halaman.
