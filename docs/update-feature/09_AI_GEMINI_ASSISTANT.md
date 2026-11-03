# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 09: ASISTEN CERDAS AI GOOGLE GEMINI (AI VEHICLE ASSISTANT & KNOWLEDGE ENGINE)
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/09_AI_GEMINI_ASSISTANT.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Revisi Terakhir:** November 2026 – Versi 3.1 (Fullstack Laravel 11/12 Monolith Migration, Eloquent Schema, Gemini 1.5 Flash Grounding Engine & Strict Read-Only Guardrails TC-AI-01 s/d TC-AI-03)  
> **Target Environment:** Localhost Windows Development (MySQL `autodealer_laravel_db`, Laravel 11/12, PHP 8.5, Vite + React 19, Tailwind CSS, shadcn UI)  
> **Cakupan Bisnis:** Konsultan Otomotif Virtual Publik 24 Jam, Context-Grounding Stok Riil Showroom (AVAILABLE Units), Komparasi Multikendaraan Berdampingan (Head-to-Head Compare), Guardrails Keamanan Ketat (Strictly Read-Only, Zero Discount Authority, Rahasia Modal), dan Handoff Otomatis ke Modul 02 CRM & 03 Test Drive.  
> **Aktor & Peran Terlibat:** Pengunjung Website / Calon Pembeli (`PUBLIC_USER` / `CUSTOMER`), Admin Digital / CRM (`CRM_DIGITAL_ADMIN`), Staf Penjualan (`SALES`), dan Administrator Sistem (`ADMIN`).

---

## DAFTAR ISI
1. [Filosofi Desain: Konsultan Otomotif Virtual 24 Jam Berbasis Stok Riil Showroom](#1-filosofi-desain-konsultan-otomotif-virtual-24-jam-berbasis-stok-riil-showroom)
2. [Hierarki Struktur Menu & Antarmuka Asisten AI (Public Drawer & Dialog Komparasi)](#2-hierarki-struktur-menu--antarmuka-asisten-ai-public-drawer--dialog-komparasi)
3. [Batasan Keamanan Kritis & Guardrails AI (Invariants TC-AI-01 s/d TC-AI-03)](#3-batasan-keamanan-kritis--guardrails-ai-invariants-tc-ai-01-sd-tc-ai-03)
4. [Arsitektur Konteks Dinamis & Grounding Data Stok (Live Inventory Grounding)](#4-arsitektur-konteks-dinamis--grounding-data-stok-live-inventory-grounding)
5. [Mesin Komparasi Multikendaraan Berdampingan (Head-to-Head Compare Matrix)](#5-mesin-komparasi-multikendaraan-berdampingan-head-to-head-compare-matrix)
6. [Mesin Konsultan Cadangan Cerdas (Intelligent Fallback Consultant Engine)](#6-mesin-konsultan-cadangan-cerdas-intelligent-fallback-consultant-engine)
7. [Skema Basis Data Relasional Asisten AI (2 Tabel MySQL & Arsitektur Eloquent)](#7-skema-basis-data-relasional-asisten-ai-2-tabel-mysql--arsitektur-eloquent)
8. [Implementasi Service Domain (AiVehicleAssistantService)](#8-implementasi-service-domain-aivehicleassistantservice)
9. [Katalog Lengkap Endpoint REST API Backend Modul AI (Laravel Routes)](#9-katalog-lengkap-endpoint-rest-api-backend-modul-ai-laravel-routes)
10. [Spesifikasi Tampilan Antarmuka Pengguna (React 19, AiAssistantDrawer & ComparisonDialog)](#10-spesifikasi-tampilan-antarmuka-pengguna-react-19-aiassistantdrawer--comparisondialog)
11. [Keterhubungan Lintas Modul (Jembatan dari Modul 01 ke Modul 02 CRM & 03 Test Drive)](#11-keterhubungan-lintas-modul-jembatan-dari-modul-01-ke-modul-02-crm--03-test-drive)
12. [Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)](#12-audit-keselarasan-terhadap-dokumen-acuan-proposal-akademik-vs-implementasi-nyata)

---

## 1. Filosofi Desain: Konsultan Otomotif Virtual 24 Jam Berbasis Stok Riil Showroom

Calon pembeli mobil di Indonesia seringkali menjelajahi katalog situs web showroom pada jam-jam senggang malam hari (pukul 20:00 – 01:00 dini hari). Mereka memiliki pertanyaan yang sangat kontekstual menggunakan gaya bahasa percakapan sehari-hari (*natural language*):
- *"Min, ada mobil MPV keluarga matik budget di bawah 400 juta yang irit bensin buat harian?"*
- *"Bedanya Innova Zenix Hybrid tipe G sama tipe V apa ya? Kalau mau test drive besok minggu bisa?"*

Jika situs dealer hanya menyediakan formulir pencarian kaku (dropdown statis), konsumen cenderung cepat bosan dan beralih ke dealer lain.

Modul **Asisten Cerdas AI Google Gemini** hadir sebagai **Konsultan Otomotif Virtual 24 Jam** yang:
1. **Memahami Kebutuhan Gaya Hidup (*Lifestyle-Based Matching*):** Konsumen tidak perlu hafal kode tipe mesin; AI menganalisis kebutuhan (jumlah anggota keluarga, rute jalan, efisiensi konsumsi bahan bakar, dll.) dan merekomendasikan unit yang relevan.
2. **Berpijak 100% pada Stok Riil (*Zero Hallucination Grounding*):** AI hanya merekomendasikan armada kendaraan fisik yang berstatus **`AVAILABLE`** di Modul 01 showroom saat itu. AI tidak akan pernah mengarang mobil yang tidak dimiliki showroom.
3. **Pendorong Konversi Penjualan:** AI merespons pertanyaan sekaligus memandu konsumen untuk menguji kendara (*Test Drive*) di Modul 03 atau berkonsultasi langsung dengan sales showroom via WhatsApp di Modul 02 CRM.

---

## 2. Hierarki Struktur Menu & Antarmuka Asisten AI (Public Drawer & Dialog Komparasi)

Asisten AI hadir secara elegan di antarmuka publik portal pelanggan tanpa membebani navigasi:

```
[🌐 PORTAL PUBLIK & KATALOG SHOWROOM]
 │
 ├── 💬 Floating AI Widget & Drawer (resources/js/components/public/AiAssistantDrawer.tsx)
 │         ↳ Tombol melayang di pojok kanan bawah katalog web. Saat diklik, membuka panel drawer
 │           interaktif dengan histori obrolan sesi, badge rekomendasi mobil klikabel, dan balasan real-time.
 │
 └── ⚖️ Dialog Komparasi Mobil      (resources/js/components/public/VehicleComparisonDialog.tsx)
           ↳ Dialog pop-up komparasi 2 sampai 4 mobil berdampingan: matriks harga OTR, estimasi DP 20%,
             angsuran kredit 36 bulan, kapasitas mesin cc, transmisi, odometer, dan catatan kelayakan.
```

---

## 3. Batasan Keamanan Kritis & Guardrails AI (Invariants TC-AI-01 s/d TC-AI-03)

Sesuai konstitusi teknis `AGENTS.md`, demi menjaga integritas data dan rahasia dagang showroom, sistem memberlakukan **3 Guardrails Keamanan Mutlak**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        3 GUARDRAILS KEAMANAN ASISTEN AI SHOWROOM                       │
├────┬─────────────────────────────┬─────────────────────────────────────────────────────┤
│ NO │ INVARIANT KEAMANAN          │ ATURAN PROTEKSI SISTEM (LARAVEL BACKEND)            │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 1  │ TC-AI-01: Mode Strictly     │ Asisten AI beroperasi dalam mode **Hanya Membaca    │
│    │ Read-Only                   │ (Strictly Read-Only)**. AI DILARANG KERAS melakukan │
│    │                             │ mutasi database (tidak berhak mengubah status unit, │
│    │                             │ tidak boleh mem-booking unit, dan tidak boleh       │
│    │                             │ mengubah data master apapun).                       │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 2  │ TC-AI-02: Batas Wewenang    │ AI DILARANG KERAS memberikan janji potongan harga   │
│    │ Diskon Nol (Zero Authority) │ atau menyetujui diskon sepihak kepada konsumen.     │
│    │                             │ Seluruh negosiasi diskon wajib diarahkan ke staf    │
│    │                             │ sales resmi sesuai batasan Invariant TC-FIN-01.     │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 3  │ TC-AI-03: Kerahasiaan Modal │ AI DILARANG KERAS membocorkan Modal Beli Dealer     │
│    │ & Rahasia Dapur Showroom    │ (*Wholesale Purchase Cost*), biaya salon/rekondisi, │
│    │                             │ maupun margin laba kotor dealer kepada publik. AI   │
│    │                             │ hanya diperkenankan mengutip Harga Jual OTR Resmi.  │
└────┴─────────────────────────────┴─────────────────────────────────────────────────────┘
```

Jika terdeteksi upaya *prompt injection* atau pertanyaan mengenai diskon/modal beli, sistem secara otomatis mengintersepsi pesan pengguna dan mengembalikan respons terstandarisasi yang santun namun tegas.

---

## 4. Arsitektur Konteks Dinamis & Grounding Data Stok (Live Inventory Grounding)

Setiap pesan percakapan diproses dengan teknik *Context-Grounding*:
1. Backend Laravel mengambil snapshot 20 unit kendaraan terbaru yang berstatus **`AVAILABLE`** (`Vehicle::where('status', 'AVAILABLE')->take(20)->get()`).
2. Rincian kendaraan diringkas menjadi payload JSON: merek, model, varian, tahun, transmisi, kapasitas mesin, warna, kilometer odometer, dan harga OTR resmi.
3. Payload diinjeksikan ke dalam *System Prompt* Google Gemini Flash 1.5 bersama dengan instruksi keselamatan `TC-AI-01 s/d TC-AI-03`.
4. Asisten AI merumuskan jawaban yang hanya mengutip unit nyata tersebut, menyertakan ID unit (contoh: `[Unit #1]`), dan merekomendasikan tautan kartu detail mobil.

---

## 5. Mesin Komparasi Multikendaraan Berdampingan (Head-to-Head Compare Matrix)

Melalui endpoint `POST /api/ai/compare`, sistem menyusun matriks perbandingan teknis dan finansial secara presisi untuk 2 hingga 4 kendaraan:
- **Parameter Finansial:**
  - Harga OTR (`priceOtr`).
  - Estimasi Uang Muka DP 20% (`estDownPayment20`).
  - Estimasi Cicilan Bulanan Tenor 36 Bulan (`estMonthlyInstallment36` dengan suku bunga flat 8% per tahun).
- **Parameter Teknis:**
  - Transmisi (`AUTOMATIC` / `MANUAL`).
  - Jenis Bahan Bakar (`PETROL`, `DIESEL`, `HYBRID`, `ELECTRIC`).
  - Kapasitas Silinder Mesin (`engineCapacityCc`).
  - Catatan Kesesuaian (*Suitability Notes*) yang disesuaikan dengan segmentasi kendaraan.

---

## 6. Mesin Konsultan Cadangan Cerdas (Intelligent Fallback Consultant Engine)

Untuk menjamin ketersediaan layanan (*high availability*) saat kuota Google Gemini API habis atau koneksi internet bermasalah:
1. `AiVehicleAssistantService` dilengkapi dengan mesin konsultan cadangan berbasis analisis kata kunci semantik (*rule-based fallback engine*).
2. Sistem menganalisis kata kunci dalam pesan pengguna (misal: *"matic"*, *"keluarga"*, *"innova"*, *"honda"*, *"irit"*, *"dp"*).
3. Sistem secara dinamis memilih unit mobil `AVAILABLE` yang relevan dari database lokal dan menyusun balasan komprehensif dalam bahasa Indonesia/Inggris tanpa menimbulkan error pada antarmuka pengguna.

---

## 7. Skema Basis Data Relasional Asisten AI (2 Tabel MySQL & Arsitektur Eloquent)

Seluruh nama tabel, kolom, indeks, dan relasi menggunakan **100% Bahasa Inggris murni** sesuai konvensi `AGENTS.md`.

### 7.1 Definisi Tabel MySQL (DDL)

```sql
-- 1. Tabel Sesi Obrolan Konsultasi AI (Chat Sessions)
CREATE TABLE `ai_chat_sessions` (
  `id` CHAR(36) NOT NULL,                      -- UUID Sesi Percakapan
  `customer_ip` VARCHAR(45) NULL,              -- Alamat IP Klien
  `user_id` BIGINT UNSIGNED NULL,              -- Terisi jika konsumen login portal
  `started_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_ai_sessions_user` (`user_id`),
  CONSTRAINT `fk_ai_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Pesan Obrolan Transkrip AI (Chat Messages)
CREATE TABLE `ai_chat_messages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `session_id` CHAR(36) NOT NULL,
  `role` ENUM('user', 'model', 'system') NOT NULL DEFAULT 'user',
  `content` TEXT NOT NULL,
  `recommended_ids` VARCHAR(255) NULL,         -- CSV ID kendaraan rekomendasi (e.g. "1,4,12")
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_ai_messages_session` (`session_id`),
  CONSTRAINT `fk_ai_messages_session` FOREIGN KEY (`session_id`) REFERENCES `ai_chat_sessions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 7.2 Model Eloquent (`app/Models/`)

```php
namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Model Sesi Obrolan AI (UUID Key).
 */
class AiChatSession extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'ai_chat_sessions';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'id',
        'customer_ip',
        'user_id',
        'started_at',
    ];

    protected $casts = [
        'started_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(AiChatMessage::class, 'session_id');
    }
}
```

---

## 8. Implementasi Service Domain (AiVehicleAssistantService)

Service `App\Services\AiVehicleAssistantService.php` bertanggung jawab penuh atas:
1. Pengelolaan sesi percakapan aktif berdasarkan IP Klien atau Akun Pengguna.
2. Evaluasi Guardrail Keamanan (`evaluateSecurityGuardrails`): Mendeteksi kata kunci sensitif (diskon, modal beli, booking liar) dan merespons secara protektif.
3. Live Catalog Grounding: Mengambil daftar armada unit berstatus `AVAILABLE` dan memformatnya sebagai konteks prompt.
4. Pemanggilan aman ke Google Gemini Flash API via `Illuminate\Support\Facades\Http`.
5. Intelligent Fallback: Menyediakan balasan cadangan bila API eksternal mengalami kendala.
6. Perekaman pesan pengguna dan balasan asisten ke tabel `ai_chat_messages`.

---

## 9. Katalog Lengkap Endpoint REST API Backend Modul AI (Laravel Routes)

Seluruh endpoint didefinisikan dalam `routes/api.php` dan beroperasi secara publik untuk memudahkan calon konsumen:

| Metode | URL Endpoint | Autentikasi / Guard | Deskripsi & Fungsi Operasional |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/chat` | Public (Tanpa Login) | Mengirim pertanyaan konsultasi ke Asisten AI Gemini dan menerima rekomendasi mobil. |
| `POST` | `/api/ai/compare` | Public (Tanpa Login) | Komparasi komprehensif 2 s/d 4 armada mobil (spesifikasi, harga OTR, estimasi cicilan). |
| `GET`  | `/api/ai/history/{sessionId}` | Public (Tanpa Login) | Mengambil riwayat transkrip percakapan sesi obrolan aktif. |
| `GET`  | `/api/ai/sessions/{sessionId}`| Public (Tanpa Login) | Alias rute untuk pengambilan histori pesan sesi. |

---

## 10. Spesifikasi Tampilan Antarmuka Pengguna (React 19, AiAssistantDrawer & ComparisonDialog)

Antarmuka dirancang modern dengan estetika **Antialiased Luxury Monochrome**:

### 10.1 Laci Konsultasi Interaktif (`AiAssistantDrawer.tsx`)
- **Pemicu Mengambang (*Floating Action Button*):** Ikon bot cerdas dengan animasi kilau lembut di sudut kanan bawah antarmuka.
- **Drawer Header:** Menampilkan lencana identitas konsultan dealer resmi (*AutoMobil AI Consultant - Google Gemini Flash*).
- **Message Feed:**
  - Balasan asisten mendukung format teks terstruktur.
  - Jika asisten merekomendasikan kendaraan tertentu, kartu interaktif mobil (*Recommended Vehicle Cards*) langsung muncul di bawah gelembung obrolan, memuat thumbnail foto riil dari Modul 01, tahun, kilometer, dan tombol cepat `[ Lihat Rincian Unit ]`.
- **Kotak Input Pesan:** Bidang teks responsif dengan tombol kirim dan indikator animasi berpikir (*isThinking state*).

### 10.2 Dialog Komparasi Mobil (`VehicleComparisonDialog.tsx`)
- Membandingkan 2 hingga 4 mobil dalam format tabel matriks elegan.
- Kolom perbandingan mencakup foto fisik unit, harga OTR, simulasi cicilan bulanan, transmisi, bahan bakar, kapasitas mesin, dan tombol satu-klik `[ Jadwalkan Uji Kendara ]`.

---

## 11. Keterhubungan Lintas Modul (Jembatan dari Modul 01 ke Modul 02 CRM & 03 Test Drive)

1. **Bersumber dari Modul 01 (Inventaris Mobil):** AI Assistant hanya membaca unit mobil aktif yang berstatus **`AVAILABLE`**. Jika suatu unit ter-booking menjadi `RESERVED` di Modul 04, AI secara otomatis berhenti merekomendasikan unit tersebut.
2. **Menyalurkan ke Modul 02 (CRM & Prospek):** Saat konsumen tertarik pada rekomendasi AI dan mengirimkan pertanyaan lanjutan, data obrolan langsung dialirkan ke antrean **Pesan Masuk (`inquiries`)** Modul 02 dengan sumber `AI_GEMINI_CHAT`.
3. **Mengarahkan ke Modul 03 (Test Drive):** Rekomendasi AI memuat tombol cepat untuk memesan sesi uji kendara di jalan raya.

---

## 12. Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)

| Butir Spesifikasi Proposal Akademik (`docs/Kelompok 1 - AutoMobil.pdf`) | Status Implementasi Nyata (AutoMobil IMS Fullstack Laravel) |
| :--- | :--- |
| **Bab 2.3.1 & 3.1:** Asisten interaktif cerdas dan fasilitas komparasi spesifikasi kendaraan pada portal showroom. | **TERPENUHI LENGKAP & DIEKSPANSI:** Diterapkan melalui `AiController`, `AiVehicleAssistantService`, model `AiChatSession` & `AiChatMessage`, integrasi Google Gemini Flash, dan komponen drawer React 19. |
| **Peningkatan Rekayasa Keamanan:** Guardrails TC-AI-01 s/d TC-AI-03 & Mode Strictly Read-Only. | **TERIMPLEMENTASI PENUH:** AI tidak memiliki hak mutasi basis data, dilarang menjanjikan diskon, dan dilarang mengekspos modal HPP dealer kepada publik. |
| **Keandalan Sistem:** *Intelligent Fallback Consultant Engine*. | **TERIMPLEMENTASI PENUH:** Showroom tetap dapat melayani konsultasi cerdas meskipun kuota API eksternal sedang terganggu. |

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 09 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), Deden (Database Lead), dan Surya (Security Architect).*
