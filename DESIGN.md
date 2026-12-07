# DESIGN.md — AutoMobil Design System

**Source of Truth (SoT):** `resources/js/pages/dashboard/UiFixedPage.tsx`  
**Theme:** Light-Mode Only (Clean Studio Slate Enterprise + Flush Orange Accent)  
**References:** Apple Human Interface Guidelines (HIG), `resources/js/index.css`, `resources/css/app.css`, `resources/js/components/ui/*`

---

## 1. Design Tokens (`:root`)

Seluruh token semantik didefinisikan pada `:root` di `resources/js/index.css` dan `resources/css/app.css` tanpa blok `.dark`:

| Token | HSL Value | Hex / Keterangan |
|---|---|---|
| `--background` | `60 9% 98%` | `#FAFAF9` (Stone 50 canvas) |
| `--foreground` | `24 10% 10%` | `#1C1917` (Stone 900 teks utama) |
| `--card` | `0 0% 100%` | `#FFFFFF` (Permukaan kartu) |
| `--popover` | `0 0% 100%` | `#FFFFFF` (Permukaan popover/dropdown) |
| `--primary` | `30 100% 50%` | `#FF8000` (Flush Orange 600 — CTA utama) |
| `--primary-foreground` | `0 0% 100%` | `#FFFFFF` |
| `--secondary` | `60 5% 96%` | `#F5F5F4` (Stone 100 permukaan sekunder) |
| `--muted` | `60 5% 96%` | `#F5F5F4` (Header tabel, input disabled) |
| `--muted-foreground` | `25 5% 45%` | `#78716C` (Stone 500 teks sekunder) |
| `--accent` | `44 100% 96%` | `#FFFAEC` (Flush Orange 50) |
| `--accent-foreground` | `22 86% 28%` | `#823D0C` (Flush Orange 900) |
| `--destructive` | `0 84.2% 60.2%` | Merah semantik aksi hapus/error |
| `--border` / `--input` | `20 6% 90%` | `#E7E5E4` (Stone 200 contour border) |
| `--ring` | `30 100% 50%` | `#FF8000` (Focus ring) |
| `--radius` | `0.75rem` | `12px` default radius |

---

## 2. Color Palette

### Flush Orange (`50`–`950`)
- `50` (`#FFFAEC`), `100` (`#FFF4D3`), `200` (`#FFE4A5`), `300` (`#FFD06D`), `400` (`#FFB032`)
- `500` (`#FF960A`), `600` (`#FF8000` — Primary), `700` (`#CC5C02`), `800` (`#A1470B`), `900` (`#823D0C`), `950` (`#461D04`)

### Stone Neutral
- `50` (`#FAFAF9`), `100` (`#F5F5F4`), `200` (`#E7E5E4`), `900` (`#1C1917`)

---

## 3. Typography & Hierarchy

- **Font Family:** `Plus Jakarta Sans`, `Inter`, `system-ui`, `sans-serif` untuk heading (`h1`–`h4`).
- **Heading Scale:** `font-semibold tracking-tight` (`h1`: `text-2xl`, `h2`: `text-xl`, `h3`: `text-lg`, `h4`: `text-base`).
- **Body & Muted:** Body `text-sm text-foreground`, Muted `text-xs text-muted-foreground`.
- **Kode & Angka:** `font-mono` untuk kode unit/VIN/SPK; `tabular-nums` wajib untuk seluruh angka harga, stok, KPI, dan pagination.

---

## 4. Shell Layout (`resources/js/layouts/components/`)

- **`DashboardSidebar.tsx`:** Latar `bg-white text-foreground border-r border-border`. Item aktif menggunakan `bg-flush-orange-50 text-flush-orange-700 font-semibold`; teks kategori & menu dapat diseleksi (tanpa `select-none`). Dropdown profil menggunakan `<DropdownMenu modal={false}>` agar konten dan sidebar tetap dapat di-scroll.
- **`DashboardTopbar.tsx`:** Latar `bg-white text-foreground border-b border-border h-16`. Search bar & badge tanggal menggunakan `bg-stone-50 border-stone-200`.
- **`NavBadgeItem.tsx` & `DashboardNotifications.tsx`:** Badge notifikasi menggunakan `bg-flush-orange-600 text-white` (aktif/unread) dan `bg-flush-orange-50 text-flush-orange-700 border-flush-orange-200` (default).

---

## 5. Base UI Components (`resources/js/components/ui/`)

Seluruh 21 komponen dasar digunakan langsung di halaman tanpa override ukuran/padding/radius:

1. **`button.tsx`**: Varian `default` (`bg-primary`), `secondary`, `outline` (`border-flush-orange-200 bg-flush-orange-50/50 text-flush-orange-700`), `destructive`, `ghost`, `link`; ukuran `sm`, `default`, `lg`, `icon`.
2. **`input.tsx` & `textarea.tsx`**: `rounded-lg border-stone-200 bg-white`, focus ring menggunakan `focus-visible:ring-ring focus-visible:border-ring`.
3. **`select.tsx`**: `SelectTrigger` (`rounded-lg border-stone-200`), `SelectContent` dengan `max-h-72 overflow-y-auto` (tanpa auto-scroll saat hover).
4. **`calendar.tsx` & `date-picker.tsx`**: `Calendar` mendukung pemilihan **Bulan** dan **Tahun** langsung melalui komponen `Select` serta navigasi panah.
5. **`pagination.tsx`**: `Pagination` (`w-auto mx-0 justify-end`), `PaginationLink` (`rounded-lg`), `PaginationFirst`, `PaginationPrevious`, `PaginationNext`, `PaginationLast`, dan `PaginationJump` (`Ke:` + input angka + `Lompat`).
6. **`table.tsx`**: Comfortable density (`h-12`), `tabular-nums` pada angka, `truncate` pada teks panjang.
7. **`dropdown-menu.tsx`**: Mendukung opsi aksi baris dengan ikon di sisi kanan (`flex items-center justify-between gap-4`).
8. **`badge.tsx`**: Varian `default`, `secondary`, `outline`, `destructive`, `success`, `warning`, `danger`, `info`.
9. **`alert.tsx`**: Varian `default` dan `destructive`.
10. **`card.tsx`**, **`avatar.tsx`**, **`checkbox.tsx`**, **`switch.tsx`**, **`label.tsx`**, **`separator.tsx`**, **`tabs.tsx`**, **`dialog.tsx`**, **`popover.tsx`**, **`tooltip.tsx`**.

---

## 6. 10 Operational UI Patterns (`UiFixedPage.tsx`)

1. **Tipografi & Hierarchy**
2. **Color Palette** (Flush Orange & Stone swatches)
3. **Buttons & Actions** (seluruh varian & ukuran)
4. **KPI / Metrics Cards** (4 kartu statistik dengan `tabular-nums` & `lucide-react` `strokeWidth={1.75}`)
5. **Form Controls & Filter Toolbar** (search input, `Select` status dengan ikon `Filter`, tombol `Reset Filter` kondisional, `DatePicker`, `Calendar`, `Checkbox`, `Switch`, `Textarea`)
6. **Feedback, Status & Toast** (`Badge`, `Alert`, `Avatar`, `Popover`, `Tooltip`, simulasi Toast inline)
7. **Data Visualization & Kanban** (progress bar target penjualan & kartu Kanban Pipeline)
8. **Data Table & Pagination** (`Table` `h-12`, `DropdownMenu` aksi baris, `PaginationJump` + `Pagination` di `CardFooter`)
9. **Navigation & Overlays** (`Tabs`, `Separator`, `Dialog`, dan Slide-over `Drawer` via `createPortal(..., document.body)` dengan tombol tutup `44×44px`)
10. **Empty State & Loading State** (toggle `Populated` / `Loading` / `Empty`)

---

## 7. Komponen Lanjutan & Validasi Form (Frontend + Backend)

- **`NumericInput` (`resources/js/components/ui/numeric-input.tsx`):** Wajib digunakan untuk seluruh input angka (harga, stok, odometer, tahun, CC, kursi, poin KPI) dan nomor telepon/WhatsApp. Input otomatis memblokir karakter non-angka saat diketik maupun di-paste, serta menampilkan pesan `"Harus diisi dengan angka"` secara inline.
- **Validasi Backend (Laravel):** Setiap input angka dan telepon/WhatsApp wajib memiliki aturan validasi di controller (`regex:/^[0-9]+$/` untuk telepon/WhatsApp, serta `integer`/`numeric` dengan `min:0`/`min:1` atau rentang nilai yang sesuai untuk angka).
- **Input Tag Topik + Textarea (`CertificationNotesField`):** Untuk catatan bertag (seperti sertifikasi/keterangan), gunakan pill topik ala GitHub (`rounded-full bg-flush-orange-50 text-flush-orange-700 border border-flush-orange-200`) yang dipadukan dengan `Textarea`.

---

## 8. Spesifikasi Deterministik & Aturan Refactor Legacy (Agent-Ready)

> **Prinsip Eksekusi:** Setiap kata sifat atau aturan tanpa angka/class pasti dilarang. Agen **tidak boleh** berimprovisasi ukuran, ketebalan huruf (`font-weight`), warna, atau radius di luar tabel di bawah ini.

### 8.1 Matriks Tipografi & Slot Konten (Wajib Seragam di Seluruh Halaman)
| Slot Konten | Class Wajib | Class Dilarang (Legacy) |
|---|---|---|
| **Judul Halaman (`h1`)** | `text-2xl font-semibold tracking-tight text-foreground` | `text-lg`, `text-xl`, `font-bold`, `font-black` |
| **Subjudul Halaman** | `text-sm text-muted-foreground` (dalam wrapper `space-y-1`) | `mt-0.5`, `ws-body` |
| **Judul KPI Card** | `text-xs font-medium text-muted-foreground` | `font-bold`, `uppercase` |
| **Angka KPI Card** | `text-2xl font-semibold font-mono tabular-nums text-foreground` | `font-black`, `font-bold` |
| **Subteks KPI Card** | `text-xs text-muted-foreground` (atau semantik `text-emerald-600` / `text-rose-600`) | `text-[11px]` |
| **Header Kolom Tabel (`TableHead`)** | Default `<TableHead>` (hanya tambah `text-center`/`text-right`/`w-*`/`min-w-*`) | `text-[11px] uppercase tracking-wider font-bold` |
| **Sel Teks Utama Tabel** | `font-medium` (atau `font-semibold text-foreground`) | `font-bold` campur-aduk |
| **Sel Kode/ID/Angka/Harga Tabel** | `font-mono text-xs tabular-nums whitespace-nowrap` (harga: `font-semibold tabular-nums whitespace-nowrap`) | `font-black`, tanpa `tabular-nums` |
| **Status `Badge`** | Title Case (`Aman`, `Menunggu`, `Disetujui`, `Ditolak`, `Tersedia`) + varian `Badge` (`success`, `warning`, `info`, `destructive`, `secondary`, `outline`) | ALL CAPS (`PENDING`, `APPROVED`, `AMAN`), `font-bold`, `rounded-xs`, `bg-emerald-50` hardcoded |
| **Header Section / CardTitle** | `text-base font-semibold tracking-tight` (atau default `<CardTitle>`) | `text-sm font-bold` |

### 8.2 Batasan Teknis & Larangan Eksplisit (Prohibited Patterns)
- **Light-Mode Only:** Dilarang keras menulis class `dark:*` di file komponen maupun halaman.
- **Palet Netral:** Dilarang menggunakan `bg-zinc-*`, `text-zinc-*`, `bg-neutral-*`, `bg-gray-*`, `bg-slate-*`. Wajib gunakan `stone-*` (`stone-50`, `stone-100`, `stone-200`, `stone-900`) atau token semantik (`bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `border-border`).
- **Radius:** Dilarang menggunakan `rounded-xs` dan `rounded-sm`. Gunakan `rounded-lg` (input, tombol, ikon container, toolbar, item list) atau `rounded-xl` (kartu utama/KPI).
- **Komponen UI Standar & Konsistensi Ukuran:**
  - Dilarang menambahkan override tinggi/ukuran/warna (`h-7`, `h-8`, `h-9`, `text-xs`, `bg-primary...`) pada `<Input>`, `<SelectTrigger>`, `<Button>`, dan `<TabsTrigger>`.
  - `Button` pada header halaman & footer dialog menggunakan ukuran `default`; `Button` pada toolbar filter menggunakan `size="sm"`; trigger aksi baris menggunakan `size="icon"`.
  - `DialogContent` menggunakan lebar standar `sm:max-w-md` (konfirmasi/form ringkas) atau `max-w-lg` / `max-w-xl` (form multi-kolom).
- **Button CTA / Primary / Secondary (Luar Modal vs Dalam Modal):**
  - **Di luar modal** (header halaman & toolbar filter, mis. `Kelola Kategori`, `Tambah Suku Cadang`): tombol aksi **tetap menyertakan ikon** (`h-4 w-4 mr-1.5`, `strokeWidth={1.75}`).
  - **Di dalam modal (`Dialog`):** seluruh tombol aksi/CTA (`default`, `secondary`, `outline`, `destructive`) wajib menampilkan **teks saja tanpa ikon** (pengecualian hanya untuk `size="icon"` dan spinner `Loader2` saat `isSubmitting`).
- **Ikon (`lucide-react`):** Wajib menyertakan `strokeWidth={1.75}` pada seluruh ikon di KPI card, toolbar, tabel, empty/loading state, judul modal, dan `DropdownMenuItem`.
- **Modal Konfirmasi, Judul & Validasi Submit:**
  - Seluruh modal konfirmasi wajib seragam memakai `<Dialog>` standar (`DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter` dengan tombol `Batal` `variant="outline"` + tombol konfirmasi `default`/`destructive`). Dilarang memakai `window.confirm()` atau layout modal konfirmasi yang berbeda.
  - Setiap `<DialogTitle>` wajib memiliki ikon konteks (`h-4 w-4`, `strokeWidth={1.75}`) sejajar kiri (`flex items-center gap-2`).
  - Tombol submit pada setiap modal tambah/edit wajib `disabled` apabila field wajib (`*`) masih kosong, sedang `isPending`/`isSubmitting`, atau (khusus edit) belum ada perubahan data.
- **Aksi Baris (`DropdownMenu`):** Trigger wajib `<Button variant="ghost" size="icon" aria-label="Menu aksi">`; setiap `<DropdownMenuItem>` wajib `className="flex items-center justify-between gap-4"` dengan teks di kiri dan **ikon di kanan**.
- **Pagination:** Dilarang membuat tombol manual `"Sebelumnya"` / `"Berikutnya"`. Wajib gunakan `<PaginationJump>` + `<Pagination>` (`First`, `Previous`, `Link`, `Next`, `Last`) dan ringkasan `tabular-nums` di footer.

### 8.3 Enumerasi State DataView (Wajib untuk Semua Tabel/List)
| State | Trigger | Tampilan UI Wajib | Aksi Pemulihan |
|---|---|---|---|
| **Loading** | `isLoading === true` | `<Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />` + baris skeleton `h-10 w-full rounded-lg bg-stone-100 animate-pulse` | Otomatis saat query selesai |
| **Error** | `isError === true` | Ikon `AlertTriangle` + pesan error `text-xs text-rose-600` | Tombol `<Button variant="outline" size="sm" onClick={refetch}>Coba Lagi</Button>` |
| **Empty** | `items.length === 0` | Lingkaran `h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600` + judul `text-sm font-semibold` + subteks `text-xs text-muted-foreground` | Tombol `<Button variant="outline" size="sm">Reset Filter</Button>` jika filter aktif |
| **Populated** | `items.length > 0` | `<Table>` dengan `<TableRow className="h-12">` pada header dan body | Interaksi baris / `DropdownMenu` / `PaginationJump` |

### 8.4 Konsistensi Copywriting & Penamaan (Sidebar ↔ Konten)
- **Judul `h1` halaman** wajib sama persis dengan label menu di `resources/js/layouts/components/nav-config.ts`.
- **Istilah seragam (Bahasa Indonesia operasional):** Seluruh istilah pada KPI card, filter, header kolom tabel, badge, tombol, dan modal dalam satu halaman wajib konsisten (dilarang mencampur istilah Inggris/teknis seperti `"Status Gate"` atau `"Approval"` pada halaman `"Persetujuan Masuk"` — gunakan `"Status Persetujuan"`).
- **Angka & Telepon Form:** Seluruh input angka dan No. HP/WhatsApp wajib memakai `<NumericInput>` (frontend) + validasi controller Laravel (`regex:/^[0-9]+$/`, `integer`/`numeric`, `min:0`/`min:1`).

---

## 9. Kriteria Penerimaan & Gerbang Verifikasi (Acceptance Criteria)

Setiap eksekusi `@DESIGN.md` pada sebuah file/modul **hanya boleh dinyatakan selesai** jika seluruh kriteria berikut terpenuhi (Given/When/Then):
1. **Zero Legacy Classes:** Pencarian regex `rounded-xs|rounded-sm|dark:|bg-zinc-|bg-neutral-|font-black|type="number"` pada file target menghasilkan **0 kecocokan**.
2. **Konsistensi Visual & Bahasa:** Seluruh `h1`, KPI card, toolbar, `<TableRow className="h-12">`, `Badge` Title Case, `DropdownMenu` ikon kanan, dan `PaginationJump` cocok 100% dengan `UiFixedPage.tsx` dan Bagian 8.
3. **Verifikasi Teknis Lulus:**
   - `php -l` pada controller yang diubah keluar dengan kode `0`.
   - `npx tsc --noEmit` keluar dengan kode `0`.
   - `npm run build` berhasil memperbarui `public/build`.
