# AutoMobil IMS — UI/UX Design System & Architectural Standards (DESIGN.md)

**Versi:** 6.1.0 (Public Portal Harmonization & Zero Glare Ergonomics Release)  
**Status:** Standar Resmi Tunggal & Mengikat  
**Lingkup:** Seluruh Halaman Dashboard Backoffice & Portal Publik AutoMobil IMS

---

## 1. Prinsip Utama Desain & Keputusan Mode Tampilan

### 1.1 Dashboard Backoffice: 100% Light Mode Murni (Tanpa Fitur Dark Mode)
* **Ketiadaan Fitur Dark Mode di Dashboard**:
  * Dashboard backoffice dealer beroperasi **100% Light Mode Murni**.
  * **Tidak ada tombol toggle tema**, saklar mode gelap, persistensi tema di `localStorage`, maupun kelas `dark:*` pada seluruh modul dashboard backoffice.
* **Rasional Ergonomi Industri Otomotif**:
  * Staf showroom (Sales), Service Advisor (SA) di stall servis berlampu terang, dan Kasir di loket beroperasi di lingkungan fisik dengan pencahayaan tinggi (*high ambient lux*).
  * Layar hitam (*dark mode*) memaksa pupil mata berdilatasi secara berulang saat pandangan berpindah dari mobil fisik ke monitor, memicu astigmatisme dan kelelahan visual dini (*visual fatigue*).

### 1.2 Prinsip Optik Ergonomis: Avoid Pure Black & Avoid Pure White
Untuk mencegah kelelahan mata (*zero eye strain*) pada operator yang menatap layar 8+ jam sehari, sistem melarang keras penggunaan hitam pekat dan putih silau:

1. **Avoid Pure Black (`#000000`) $\to$ Gunakan Deep Charcoal Slate (`#090D16` / `#09090B`)**:
   * *Masalah*: Hitam pekat `#000000` (*pitch black*) menciptakan rasio kontras 21:1 yang terlalu tajam dan kaku (*harsh contrast*), memicu efek bayangan (*haloing*) saat membaca deretan data tabel yang padat.
   * *Standar Baku*: Teks primer dan elemen berbobot visual tinggi wajib menggunakan **Deep Charcoal Slate** (`#090D16` / `#09090B` / `text-zinc-900`). Teks tetap terbaca tajam (lulus WCAG AAA), namun memiliki kehangatan optik yang nyaman di retina mata.
2. **Avoid Pure White (`#FFFFFF`) $\to$ Gunakan Studio Slate Off-White (`#FCFDFE` & `#F8FAFC`)**:
   * *Masalah*: Putih murni `#FFFFFF` (*stark stark white*) memantulkan emisi cahaya penuh dari backlight monitor LCD/OLED, menimbulkan silau (*glare*) dan memicu sindrom kelelahan mata digital (*computer vision syndrome*).
   * *Standar Baku*:
     * **Permukaan Kartu, Modal & Tabel**: Menggunakan **Calibrated Off-White** (`#FCFDFE` / `hsl(210 60% 99.5%)`).
     * **Kanvas Latar Belakang**: Menggunakan **Non-Glare Slate Canvas** (`#F8FAFC` / `hsl(210 20% 98%)` / `bg-slate-50`).
     * **Permukaan Subdued / Header Tabel**: Menggunakan **Soft Muted Slate** (`#F4F4F5` / `hsl(240 4.8% 95.9%)`).

### 1.3 Pusat Kontrol Terpusat (Single Source of Truth / SoT)
* **Dilarang keras melakukan override visual (`className="rounded-[...] h-... text-... p-..."`) di file konten/halaman `.tsx`.**
* Seluruh ukuran, padding, font, radius, dan warna wajib diatur terpusat di dalam berkas komponen reusable ([resources/js/components/ui/](file:///e:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/resources/js/components/ui/)).
* Menu **/dashboard/ui-fixed** ([UiFixedPage.tsx](file:///e:/File%20Kuliah/Semester%207/Pemrograman%20Web%20II/autodealer-apps/resources/js/pages/dashboard/UiFixedPage.tsx)) adalah kanvas visualisasi resmi untuk menginspeksi wujud murni seluruh komponen reusable tanpa modifikasi lokal.

---

## 2. Palet Warna Baku (Harmonisasi Portal Publik & Dashboard)

Portal Publik AutoMobil IMS mengusung nuansa kemewahan otomotif modern dengan kombinasi warna Slate dan aksen Automotive Amber/Orange. Dashboard backoffice mengadopsi palet yang harmonis dengan kanvas sejuk:

### 2.1 Tabel Kontrak Token Warna Resmi

| Peran Token | Token CSS / Tailwind | Nilai HEX Baku | Karakter & Penggunaan Visual |
| :--- | :--- | :--- | :--- |
| **Kanvas Utama** | `bg-background` | `#F8FAFC` | Latar kanvas dasar sejuk tanpa silau (*Slate Canvas*). |
| **Permukaan Kartu** | `bg-card` / `bg-white` | `#FCFDFE` | Kartu metrik, kontainer tabel data, sheet, dan dialog modal (*Avoid Pure White*). |
| **Header Tabel / Subdued**| `bg-muted` | `#F4F4F5` | Latar baris header tabel, chip filter, dan input disabled. |
| **Garis Batas (Border)** | `border-border` | `#E2E8F0` | Garis kontur 1px pembatas komponen visual yang tegas dan bersih (*Slate-200*). |
| **Teks Utama** | `text-foreground` | `#09090B` / `#090D16` | Hitam arang tajam (*Deep Charcoal Slate*, *Avoid Pure Black*). |
| **Teks Sekunder** | `text-muted-foreground` | `#52525B` / `#64748B` | Label form, deskripsi sub-header, dan metadata tabel. |
| **Primary CTA** | `bg-primary` (`text-white`) | `#18181B` | Tombol aksi utama (*high visual gravity*), tegas dan profesional. |
| **Secondary CTA** | `bg-secondary` | `#F4F4F5` | Tombol aksi sekunder, filter bar, dan tombol batal. |
| **Brand Accent (Publik)** | `text-orange-500` / `bg-orange-500` | `#F97316` | Aksen brand showroom resmi AutoMobil (dipakai pada badge khusus & sorotan promo). |

### 2.2 Semantic Tinted Glass Badges (WCAG AAA Calibrated)
Wajib menggunakan formula *Tinted Glass* dengan saturasi terkontrol (lembut, tidak neon, dan mudah dibaca) serta **wajib dapat diseleksi teks (`select-text`)**:
* **Sukses / Aktif / Lunas / Available**: `variant="success"` (`bg-emerald-50 text-emerald-700 border-emerald-200`)
* **Peringatan / Pending / Booking / Hold**: `variant="warning"` (`bg-amber-50 text-amber-700 border-amber-200`)
* **Bahaya / Kritis / Nonaktif / Batal**: `variant="danger"` atau `variant="destructive"` (`bg-rose-50 text-rose-700 border-rose-200`)
* **Info / Dalam Proses / On Progress**: `variant="info"` (`bg-blue-50 text-blue-700 border-blue-200`)
* **Netral / Terjual (Sold) / Arsip**: `variant="secondary"` (`bg-zinc-100 text-zinc-700 border-zinc-200`)

---

## 3. Bahasa, Mikro-Kopi & Larangan Field Database

1. **Bahasa Indonesia Lugas & Ringkas**:
   * Seluruh label, judul, subjudul, placeholder, pesan konfirmasi, dan notifikasi wajib menggunakan Bahasa Indonesia yang ringkas, jelas, dan operasional.
2. **Pertahankan Terminologi Baku Bahasa Inggris**:
   * Istilah operasional otomotif dan industri dealer yang sudah baku tetap dipertahankan dalam Bahasa Inggris:
     * *Showroom*, *SPK*, *Booking*, *Test Drive*, *Down Payment (DP)*, *VIN*, *Trade-In*, *On-The-Road (OTR)*, *Work Order*, *Spare Part*, *Pit*, *Stall*, *Service Advisor (SA)*, *BASTK*, *Certified*, *Lead*.
3. **Larangan Mutlak Penggunaan Field Database**:
   * **Dilarang keras** menampilkan nama kolom database mentah kepada pengguna di antarmuka (tabel, form, detail, badge).
   * Pemetaan wajib:
     * `is_active` $\to$ **Status Akun** (*Aktif / Nonaktif*)
     * `created_at` $\to$ **Terdaftar** atau **Waktu Dibuat**
     * `role` / `role_id` $\to$ **Peran Akses**
     * `full_name` $\to$ **Nama Lengkap**
     * `phone_number` $\to$ **Nomor Telepon**
     * `plate_number` $\to$ **Plat Nomor**
     * `engine_number` $\to$ **Nomor Mesin**
     * `stock_quantity` $\to$ **Stok Tersedia**
     * `part_number` $\to$ **Kode Suku Cadang**
     * `sales_order_id` $\to$ **No. SPK**

---

## 4. Tipografi Modular & Hierarki Teks

1. **Font Family Baku**:
   * **Heading (`h1`–`h4`)**: `Plus Jakarta Sans` (`font-bold` / `font-semibold`).
   * **Body, Form & Kontrol UI**: `Inter` (`font-sans`).
   * **Angka, Harga Rupiah, Kode SPK/Part, VIN, Plat, Telepon**: `JetBrains Mono` (`font-mono`).
2. **Ukuran Font Terstandarisasi**:
   * **Judul Halaman (`h1`)**: `text-xl sm:text-2xl font-bold tracking-tight text-foreground`
   * **Judul Kartu / Modal (`CardTitle`, `DialogTitle`)**: `text-base font-bold text-foreground`
   * **Subjudul / Deskripsi**: `text-xs text-muted-foreground`
   * **Kontrol Form (Input, Button, Select, Table Cell)**: `text-xs` (`12px`)
   * **Badge / Label Mikro / Tanggal Tabel**: `text-[11px]` (`11px`)
   * **Angka Metrik KPI**: `text-2xl font-bold font-mono tracking-tight text-foreground`

---

## 5. Sistem Lekukan Sudut Bertingkat (*Concentric Radius*)

Untuk mencegah sudut terjepit (*corner pinching*), radius komponen mengikuti hierarki spasial bertingkat:
* **Tingkat 1 (Wadah Terluar — Kartu Utama, Kontainer Tabel, Dialog Modal)**: `rounded-[14px]` (`0.875rem`).
* **Tingkat 2 (Kontrol Interaktif — Button, Input, Select, Dropdown Menu, Sub-Card)**: `rounded-lg` (`8px`).
* **Tingkat 3 (Elemen Mikro Bersarang — Item Dropdown, Item Select, Badge Status, Tab Button)**: `rounded-md` (`6px`).
* **Elemen Khusus**:
  * **Checkbox**: `rounded-xs` (`4px`).
  * **Avatar & Switch**: `rounded-full`.
  * **Dokumen Cetak A4**: `rounded-none`.

---

## 6. Standar Komponen Inti Reusable (`resources/js/components/ui/*`)

Seluruh styling di bawah ini **terkunci di berkas komponen masing-masing**:

| Komponen | Berkas Sumber | Spesifikasi Standar Baku Terpusat |
| :--- | :--- | :--- |
| **`Button`** | `button.tsx` | - `default`: `h-9 px-3.5 text-xs font-semibold rounded-lg bg-zinc-900 text-white`<br>- `sm`: `h-8 px-2.5 text-xs font-medium rounded-md`<br>- `lg`: `h-10 px-4 text-xs sm:text-sm font-semibold rounded-lg`<br>- `icon`: `h-9 w-9 rounded-lg` |
| **`Input`** | `input.tsx` | `h-9 w-full rounded-lg border border-border/80 bg-white px-3 py-1.5 text-xs text-foreground shadow-xs focus-visible:ring-1 focus-visible:ring-zinc-900` |
| **`Select`** | `select.tsx` | `SelectTrigger`: `h-9 w-full rounded-lg border border-border/80 bg-white px-3 py-1 text-xs text-foreground shadow-xs`. `SelectItem`: `py-1.5 pl-7 pr-2.5 text-xs rounded-md`. |
| **`Card`** | `card.tsx` | `rounded-[14px] border border-border/80 bg-card shadow-xs`. Header: `p-4 pb-2`. Content: `p-4 pt-1`. Footer: `p-4 pt-0`. |
| **`Dialog`** | `dialog.tsx` | `DialogContent`: `rounded-[14px] border border-border bg-card p-5 shadow-xl max-w-lg max-h-[85vh] overflow-y-auto`. Title: `text-base font-bold`. |
| **`Badge`** | `badge.tsx` | `rounded-md px-2 py-0.5 text-[11px] font-medium border select-text transition-colors` (Varian: `success`, `warning`, `danger`, `info`, `secondary`). |
| **`Table`** | `table.tsx` | `TableHead`: `h-9 px-3 text-left text-xs font-semibold text-muted-foreground bg-muted/40`. `TableCell`: `px-3 py-2.5 text-xs text-foreground`. |
| **`DropdownMenu`**| `dropdown-menu.tsx`| `DropdownMenuContent`: `rounded-lg border bg-popover p-1 shadow-md`. `DropdownMenuItem`: `px-2.5 py-1.5 min-h-[28px] text-xs rounded-md`. |
| **`Switch`** | `switch.tsx` | `h-5 w-9 rounded-full bg-zinc-200 data-[state=checked]:bg-zinc-900` dengan bulatan thumb `h-4 w-4 bg-white`. |
| **`Avatar`** | `avatar.tsx` | `h-8 w-8 rounded-full border border-border/80 shadow-xs` dengan fallback `bg-zinc-100 text-xs font-bold text-zinc-700`. |
| **`Tabs`** | `tabs.tsx` | `TabsList`: `h-9 p-1 rounded-lg bg-muted/60 border border-border/50`. `TabsTrigger`: `rounded-md px-3 py-1 text-xs font-medium`. |
| **`Tooltip`** | `tooltip.tsx` | `rounded-md bg-zinc-900 text-zinc-50 border-zinc-800 text-[11px] px-2.5 py-1 shadow-md`. |
| **`DatePicker`** | `date-picker.tsx` | `h-9 rounded-lg border border-border/80 bg-white px-3 text-xs shadow-xs`. |

---

## 7. Arsitektur Tabel, Kolom Aksi & Tata Kelola Detail

### 7.1 Format Isi Tabel Berdensitas Tinggi
* **Ringkas & Fokus**: Isi sel tabel depan maksimal terdiri dari 1–2 baris informasi utama ringkas (misal: baris 1 Nama Staf/Kendaraan, baris 2 Email/VIN mono tag).
* **Dilarang Menjejerkan Detail Panjang**: Informasi lengkap (riwayat mutasi, spesifikasi teknis 15-poin, log audit) tidak boleh dijejalkan ke dalam sel tabel utama.

### 7.2 Kolom Aksi Titik Tiga Horizontal (`MoreHorizontal`)
* **Wajib Menggunakan Titik Tiga**: Kolom aksi di baris tabel **wajib menggunakan tombol titik tiga horizontal (`MoreHorizontal`)** yang membuka `<DropdownMenu>`.
* **Dilarang Menjejerkan Banyak Tombol**: Dilarang meletakkan tombol Edit, Hapus, Verifikasi, dan Detail berdampingan secara terbuka di dalam sel tabel karena merusak kerapatan baris dan memaksa scroll horizontal.

```tsx
// Standar Kolom Aksi Tabel
<TableCell className="text-right">
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="outline" size="sm" className="h-8 w-8 p-0" aria-label="Menu Aksi">
        <MoreHorizontal className="h-4 w-4" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem onClick={...}>Lihat Detail</DropdownMenuItem>
      <DropdownMenuItem onClick={...}>Ubah Data</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem className="text-destructive" onClick={...}>Hapus</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</TableCell>
```

### 7.3 Pengambilan Keputusan UI/UX: Modal Dialog vs Halaman Penuh

Berdasarkan teori ergonomi (*Fitts's Law*, *Gestalt Law of Proximity*, dan *Miller's Law*), keputusan pembukaan detail/formulir ditentukan secara tegas:

```mermaid
flowchart TD
    Tugas["Kebutuhan Pengguna:\nBuka Detail / Input Formulir"] --> Evaluasi{"Jumlah Field Input\natau Kompleksitas Data?"}
    
    Evaluasi -->|"< 4 Field Sederhana / Aksi Cepat\n(Konfirmasi status, ubah password, catatan follow-up, quick prompt)"| Modal["✅ MODAL DIALOG (<Dialog>)\n• Tetap berada di halaman daftar\n• Cepat dieksekusi tanpa reload konteks\n• max-h-[85vh] overflow-y-auto"]
    
    Evaluasi -->|"≥ 4 Field / Multi-Seksi / Dokumen Resmi\n(Pendaftaran SPK, Checklist Inspeksi 10-Titik, Master Kendaraan, Profil Pelanggan)"| FullPage["✅ HALAMAN PENUH (Dedicated URL)\n• Contoh: /orders/:id/process, /mechanics/:id\n• Dilengkapi breadcrumb & tombol kembali\n• Two-column layout (data kiri, summary kanan)\n• Bebas dari resiko accidental dismissal\n• Mendukung navigasi browser alami"]
```

1. **Gunakan Modal Dialog (`<Dialog>`) jika**:
   * Aksi konfirmasi status (misal: Aktifkan / Nonaktifkan staf).
   * Formulir ringkas $\le 3$ field (misal: Atur ulang kata sandi, input catatan follow-up 1 field).
   * Ringkasan informasi cepat (*Quick Inspection*).
2. **Gunakan Halaman Penuh Dedicated (`/:id`, `/new`, `/:id/process`) jika**:
   * Formulir kompleks $\ge 4$ field atau multi-tahap (misal: SPK Kendaraan, Checklist Pemeriksaan Pit Servis, Pengadaan Unit Baru).
   * Halaman pelacakan analitik dan KPI detail entitas (misal: Detail Mekanik, Detail Lead CRM).
   * Mencegah kehilangan data (*accidental dismissal*) saat pengguna tidak sengaja mengklik area gelap di luar modal.

---

## 8. Tata Letak Halaman Dashboard Standar

Setiap halaman operasional dashboard backoffice wajib mengikuti hierarki 4 seksi vertikal berurutan (`space-y-5`):
1. **Header Bar Ringkas**:
   * Judul halaman (`h1`), subjudul 1 baris, dan tombol aksi utama (*Primary CTA*) di sudut kanan atas.
2. **Strip Metrik KPI Kompak**:
   * 3–4 kartu metrik sebaris berdensitas tinggi (`grid grid-cols-2 lg:grid-cols-4 gap-3.5`).
3. **Search & Filter Bar Terpadu**:
   * Satu kontainer kartu kompak (`p-3 rounded-xl border flex flex-col md:flex-row items-center gap-2.5`).
   * Input pencarian di kiri, deretan dropdown filter di kanan (dilengkapi ikon `Filter` di dalam trigger dropdown), dan tombol Reset filter aktif.
4. **Tabel Data Utama**:
   * Kontainer tabel `rounded-[14px] border overflow-hidden shadow-xs`.
   * Kolom ringkas, status bersertifikasi *Tinted Glass*, dan kolom aksi titik tiga horizontal.

---

## 9. Notifikasi, Input Kalender & Grafik Analitik

1. **Notifikasi & Konfirmasi (Tanpa Pop-up Browser)**:
   * **Dilarang memakai** `window.alert()`, `window.confirm()`, atau `window.prompt()`.
   * Selalu gunakan `useToast()` untuk feedback notifikasi dan shadcn `<Dialog>` untuk konfirmasi aksi penting/destruktif.
2. **Kalender & Input Tanggal**:
   * Wajib menggunakan komponen `DatePicker` (`components/ui/date-picker.tsx`) atau `Calendar` (`components/ui/calendar.tsx`).
   * **Dilarang memakai** `<input type="date">` native browser yang tampilannya tidak konsisten antar sistem operasi.
3. **Grafik Banyak Entitas (Recharts)**:
   * Grafik perbandingan banyak entitas (misal: leaderboard teknisi atau perputaran kategori suku cadang) wajib menggunakan `BarChart` horizontal (`layout="vertical"`) dalam kontainer scrollable (`max-h-[320px] overflow-y-auto`) dengan toggle `Top N / Lihat Semua` agar label nama tidak terpotong.

---

## 10. Standar Cetak Dokumen Resmi A4 (Invoice / Faktur / BASTK)

1. **Rute Mandiri (Standalone Route)**:
   * Halaman cetak dokumen wajib berada di rute mandiri di luar `<DashboardLayout />` (contoh: `/dashboard/workshop/invoices/:id`, `/dashboard/finance/payments/:id/receipt`).
   * Elemen navigasi dashboard (`<aside>`, `<header>`, dan floating widget) wajib memiliki kelas `print:hidden`.
2. **Aturan Cetak Fisik**:
   * Wajib memiliki CSS `@media print` ukuran A4 (`@page { size: A4; margin: 12mm; }`).
   * Latar putih murni tanpa shadow, sudut tajam (`rounded-none`), serta tipografi kompak (`10px–11px font-mono`) agar seluruh rincian transaksi muat presisi dalam 1 lembar halaman A4 tanpa terpotong.
