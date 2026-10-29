# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 09: ASISTEN CERDAS AI GOOGLE GEMINI (AI VEHICLE ASSISTANT & KNOWLEDGE ENGINE)
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/09_AI_GEMINI_ASSISTANT.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Tanggal Rilis:** Oktober 2026 – Versi 1.0 (Integrasi Google Gemini Flash, Strictly Read-Only Guardrails, Pencarian Cerdas Bahasa Alami, & Handoff ke Modul 02 CRM)  
> **Aktor & Peran:** Pengunjung Website / Calon Pembeli (`PUBLIC_USER` / `CUSTOMER`), Admin Digital / CRM (`CRM_DIGITAL_ADMIN`), Administrator Sistem (`ADMIN`), dan Asisten AI (`GEMINI_AI_AGENT`).

---

## DAFTAR ISI
1. [Filosofi Desain: Asisten Penjualan 24/7 Berbasis Konteks Stok Riil Showroom](#1-filosofi-desain-asisten-penjualan-247-berbasis-konteks-stok-riil-showroom)
2. [Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)](#2-hierarki-struktur-menu-sederhana--wajar-anti-over-engineering)
3. [Batasan Keamanan Kritis & Guardrails AI (Invariants TC-AI-01 s/d TC-AI-03)](#3-batasan-keamanan-kritis--guardrails-ai-invariants-tc-ai-01-sd-tc-ai-03)
4. [Kemampuan Utama Asisten AI Gemini Showroom](#4-kemampuan-utama-asisten-ai-gemini-showroom)
5. [Arsitektur Konteks Dinamis & Grounding Data Stok (RAG Pipeline)](#5-arsitektur-konteks-dinamis--grounding-data-stok-rag-pipeline)
6. [Alur Konversi Otomatis dari Chat AI ke Prospek CRM (Handoff to Module 02)](#6-alur-konversi-otomatis-dari-chat-ai-ke-prospek-crm-handoff-to-module-02)
7. [Arsitektur Basis Data Relasional Asisten AI (MySQL / Prisma Schema)](#7-arsitektur-basis-data-relasional-asisten-ai-mysql--prisma-schema)
8. [Spesifikasi Antarmuka Chatbot Interaktif (Generative UI & Widget Spek Mobil)](#8-spesifikasi-antarmuka-chatbot-interaktif-generative-ui--widget-spek-mobil)
9. [Katalog Lengkap Endpoint REST API Backend Modul AI](#9-katalog-lengkap-endpoint-rest-api-backend-modul-ai)
10. [Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)](#10-audit-keselarasan-terhadap-dokumen-acuan-proposal-pdf-vs-rekayasa-sistem)

---

## 1. Filosofi Desain: Asisten Penjualan 24/7 Berbasis Konteks Stok Riil Showroom

Calon pembeli mobil di Indonesia seringkali menjelajahi katalog website showroom di luar jam kerja (misal: pukul 21:00 – 01:00 dini hari). Mereka memiliki pertanyaan yang sangat spesifik dan menggunakan bahasa percakapan sehari-hari (*natural language*):
- *"Min, ada mobil 7-seater matik yang platnya genap gak? Budget maksimal 350 juta, kalau bisa yang irit bensin buat harian."*
- *"Bedanya Innova Zenix tipe G sama tipe V apa ya? Terus kalau DP 100 juta cicilannya berapa?"*

Jika website dealer hanya menyediakan formulir pencarian kaku (dropdown statis), konsumen cepat bosan dan meninggalkan halaman web.

Modul **Asisten Cerdas AI Google Gemini** hadir sebagai **Konsultan Otomotif Virtual 24 Jam** yang:
1. **Memahami Bahasa Alami Konsumen:** Tidak perlu memilih filter rumit; konsumen cukup bertanya seperti berbicara dengan sales profesional.
2. **Berpijak 100% pada Stok Riil (*Zero Hallucination Grounding*):** AI hanya merekomendasikan mobil yang benar-benar berstatus `AVAILABLE` di Modul 01 showroom saat itu.
3. **Jembatan Konversi Penjualan:** AI tidak hanya menjawab pertanyaan, melainkan mengarahkan konsumen dengan halus untuk meninggalkan kontak WhatsApp atau membuat janji temu visit showroom yang langsung disalurkan ke Modul 02 CRM.

---

## 2. Hierarki Struktur Menu Sederhana & Wajar (Anti Over-Engineering)

Di dashboard staf dealer, modul ini dikelola dalam menu ringkas **Asisten AI & Percakapan**:

```
[📂 ASISTEN AI] (Menu Navigasi Sidebar)
 │
 ├── 💬 1. Log Percakapan AI     (/dashboard/ai/conversations)
 │         ↳ Monitoring transkrip percakapan publik di website, topik mobil yang paling sering
 │           ditanyakan calon pembeli, dan analisis sentimen kepuasan konsumen.
 │
 ├── 🎯 2. Konversi Prospek AI   (/dashboard/ai/leads-captured)
 │         ↳ Daftar calon pembeli yang berhasil dibujuk oleh AI untuk meninggalkan nomor WhatsApp
 │           dan otomatis diteruskan ke Submenu "Pesan Masuk" Modul 02.
 │
 └── ⚙️ 3. Konfigurasi AI        (/dashboard/ai/settings)
           ↳ Pengaturan instruksi sistem (System Prompt), penyesuaian nada bicara (Tone of Voice),
           pengaturan model Gemini (Gemini 1.5 Flash), dan pengaktifan filter keamanan.
```

---

## 3. Batasan Keamanan Kritis & Guardrails AI (Invariants TC-AI-01 s/d TC-AI-03)

Sesuai konstitusi teknis `AGENTS.md`, demi menjaga integritas data dan rahasia dagang showroom, sistem memberlakukan **3 Batasan Mutlak**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        3 GUARDRAILS KEAMANAN ASISTEN AI SHOWROOM                       │
├────┬─────────────────────────────┬─────────────────────────────────────────────────────┤
│ NO │ INVARIANT KEAMANAN          │ ATURAN PROTEKSI SISTEM                              │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 1  │ TC-AI-01: Mode Strictly     │ Asisten AI beroperasi dalam mode **Hanya Membaca    │
│    │ Read-Only                   │ (Read-Only)**. AI DILARANG KERAS melakukan mutasi   │
│    │                             │ database (tidak boleh mengubah status mobil, tidak  │
│    │                             │ boleh booking unit, dan tidak boleh ubah harga).    │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 2  │ TC-AI-02: Proteksi Rahasia  │ AI DILARANG KERAS membocorkan Modal Beli Dealer     │
│    │ Modal Beli & Margin Dealer  │ (*Purchase Cost*), biaya rekondisi internal, atau   │
│    │                             │ laba kotor dealer kepada publik. AI hanya boleh     │
│    │                             │ mengutip Harga Jual OTR Resmi yang terbit di web.   │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 3  │ TC-AI-03: Larangan Janji    │ AI DILARANG memberikan janji diskon sepihak kepada  │
│    │ Diskon Sepihak              │ konsumen (*No Unauthorized Discount Commitments*).   │
│    │                             │ Seluruh negosiasi diskon wajib diarahkan ke Sales   │
│    │                             │ Executive di showroom sesuai aturan Modul 04.       │
└────┴─────────────────────────────┴─────────────────────────────────────────────────────┘
```

---

## 4. Kemampuan Utama Asisten AI Gemini Showroom

1. **Rekomendasi Mobil Pintar Berdasarkan Kebutuhan Hidup (*Lifestyle-Based Matching*):**  
   Konsumen tidak perlu tahu nama tipe mobil. Jika konsumen mengetik: *"Saya baru punya 2 anak kecil dan sering mudik ke Jawa, mobil apa yang cocok budget 300 jutaan?"*, AI akan merekomendasikan unit MPV keluarga di showroom lengkap dengan alasan kenyamanan bagasi dan efisiensi BBM.
2. **Komparasi Varian Berdampingan (*Head-to-Head Comparison*):**  
   Membandingkan spesifikasi dua mobil inventaris sekaligus: dimensi, kapasitas mesin, fitur keselamatan (misal: *Toyota Safety Sense* vs *Honda Sensing*), dan perbandingan simulasi cicilan bulanannya.
3. **Kalkulator Simulasi Kredit Interaktif via Chat:**  
   Menghitung estimasi DP dan cicilan per bulan secara instan berdasarkan suku bunga rekanan leasing resmi showroom (BCA Finance / MUF) dalam format tabel yang mudah dibaca.

---

## 5. Arsitektur Konteks Dinamis & Grounding Data Stok (RAG Pipeline)

Agar asisten AI tidak memberikan informasi fiktif (*Anti-Hallucination*), backend NestJS menyuntikkan data stok riil dari Modul 01 ke dalam *System Prompt Context* setiap kali sesi percakapan berlangsung:

```mermaid
flowchart TD
    A["Pengunjung Ketik Chat di Website:\n'Cari SUV Putih Matik Plat Genap Budget 400 Jt'"] --> B["Backend NestJS AI Service (/api/ai/chat)"]
    
    B --> C["Kueri Database Modul 01:\nSELECT * FROM Vehicle WHERE status = 'AVAILABLE'"]
    
    C --> D["Suntikkan Konteks Stok Terkini ke Prompt Gemini:\n'Konteks Stok Showroom Saat Ini: [Zenix Putih VIN ...124, HR-V Hitam VIN ...091]'"]
    
    D --> E["Google Gemini 1.5 Flash LLM API Engine\n(Menganalisis Permintaan vs Data Stok Riil)"]
    
    E --> F["AI Kembalikan Jawaban Spesifik & Akurat:\n'Kami memiliki 1 unit yang sangat cocok: Toyota Innova Zenix 2023 Putih Plat Genap Rp 415 Jt...'"]
    
    F --> G["Tampilkan di Widget Chat Web Konsumen\nBeserta Kartu Mobil Interaktif yang Bisa Diklik!"]
```

---

## 6. Alur Konversi Otomatis dari Chat AI ke Prospek CRM (Handoff to Module 02)

Begitu calon pembeli merasa cocok dengan mobil yang direkomendasikan AI:
1. **Ajakan Bertindak Ramah (*Friendly Call-to-Action*):**  
   AI menawarkan bantuan: *"Apakah Bapak/Ibu ingin saya sambungkan dengan staf showroom kami untuk menjadwalkan test drive atau melihat unitnya langsung hari ini?"*
2. **Pencatatan Otomatis (*Lead Ingestion*):**  
   Saat konsumen memberikan nama dan nomor WhatsApp, sistem secara otomatis:
   - Membuat entitas `Lead` baru di **Modul 02 (CRM)** dengan `sourceChannel: AI_GEMINI_CHAT`.
   - Melampirkan transkrip rangkuman minat mobil konsumen ke Submenu **Pesan Masuk** (`/dashboard/crm/inquiries`).
   - Admin CRM (`CRM_DIGITAL_ADMIN`) menerima notifikasi instan dan mendisposisikan prospek ke Sales Executive yang sedang bertugas.

---

## 7. Arsitektur Basis Data Relasional Asisten AI (MySQL / Prisma Schema)

Berikut adalah skema tabel modul asisten cerdas AI dalam Prisma ORM:

```prisma
// ==========================================
// MODUL 09: ASISTEN CERDAS AI GOOGLE GEMINI
// ==========================================

enum AiSenderRole {
  USER_VISITOR          // Calon pembeli yang mengetik di web
  GEMINI_ASSISTANT      // Respon asisten AI
  SYSTEM_PROMPT         // Konteks sistem instruksi
}

enum LeadConversionStatus {
  BROWSING_ONLY         // Hanya bertanya, belum tinggalkan kontak
  LEAD_CAPTURED         // Berhasil menangkap nomor WA konsumen
  APPOINTMENT_REQUESTED // Konsumen minta jadwal temu visit showroom
}

// 1. Sesi Percakapan Pengunjung dengan AI
model AiChatSession {
  id                    Int                   @id @default(autoincrement())
  sessionId             String                @unique @db.VarChar(100) // Cookie UUID unik pengunjung web
  customerIpAddress     String?               @db.VarChar(50)
  
  // Deteksi Minat & Konversi
  interestedVehicleId   Int?                  // Mobil yang paling banyak ditanyakan sesi ini
  interestedVehicle     Vehicle?              @relation(fields: [interestedVehicleId], references: [id])
  conversionStatus      LeadConversionStatus  @default(BROWSING_ONLY)
  
  // Tautan ke Prospek CRM jika Konsumen Berikan Kontak (Modul 02)
  capturedLeadId        Int?                  @unique
  capturedLead          Lead?                 @relation(fields: [capturedLeadId], references: [id])
  
  capturedPhone         String?               @db.VarChar(30)
  capturedName          String?               @db.VarChar(150)
  
  messages              AiChatMessage[]
  
  createdAt             DateTime              @default(now())
  updatedAt             DateTime              @updatedAt

  @@index([sessionId])
  @@index([conversionStatus])
}

// 2. Transkrip Pesan Individual Percakapan
model AiChatMessage {
  id                    Int                   @id @default(autoincrement())
  sessionId             Int
  session               AiChatSession         @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  senderRole            AiSenderRole          @default(USER_VISITOR)
  messageText           String                @db.Text
  
  // Metadata Rekomendasi
  recommendedVehicleIds String?               @db.VarChar(255) // Array ID mobil yang disarankan AI
  tokenUsageCount       Int?                  // Konsumsi token API Gemini
  responseTimeMs        Int?                  // Latensi respon AI (ms)
  
  createdAt             DateTime              @default(now())

  @@index([sessionId])
}
```

---

## 8. Spesifikasi Antarmuka Chatbot Interaktif (Generative UI & Widget Spek Mobil)

Chatbot di website publik showroom AutoMobil menerapkan tren UI modern (*Generative UI*):
- **Kartu Rekomendasi Mobil Dinamis:**  
  AI tidak hanya mengembalikan teks panjang yang membosankan. Saat AI menyarankan sebuah mobil, sistem menampilkan **Kartu Miniatur Mobil Interaktif** di dalam gelembung chat (Foto Unit Riil Modul 01, Nama Varian, Harga OTR, Plat Ganjil/Genap, dan tombol **`[ 🏎️ Jadwalkan Test Drive ]`**).
- **Pilihan Pertanyaan Cepat (*Quick Suggestion Chips*):**  
  Menyediakan tombol cepat di bagian bawah input:
  - ⚡ *"Cari Mobil Keluarga di Bawah Rp 300 Juta"*
  - 🚗 *"Stok SUV Plat Ganjil yang Siap Pakai"*
  - 💰 *"Simulasi Kredit DP 20% Zenix"*

---

## 9. Katalog Lengkap Endpoint REST API Backend Modul AI

Seluruh endpoint pada backend NestJS dikelompokkan di bawah basis path `/api/ai`:

| Metode | Endpoint Path | Role Guard | Deskripsi & Fungsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/chat/message` | Public (Tanpa Login) | Endpoint chat utama bagi pengunjung web untuk berkonsultasi dengan Gemini AI. |
| `POST` | `/chat/capture-lead` | Public (Tanpa Login) | Menyimpan kontak konsumen dari chat & meneruskan entitas Lead ke Modul 02 CRM. |
| `GET` | `/conversations` | `CRM_ADMIN`, `ADMIN` | Menampilkan seluruh riwayat transkrip percakapan AI di dashboard dealer. |
| `GET` | `/conversations/:id`| `CRM_ADMIN`, `ADMIN` | Membuka rincian isi obrolan antara calon pembeli dan asisten AI. |
| `GET` | `/analytics/popular-topics`| `SALES_MGR`, `ADMIN`| Analisis tren model mobil dan rentang anggaran yang paling diminati pengunjung web. |

---

## 10. Audit Keselarasan terhadap Dokumen Acuan (Proposal PDF vs Rekayasa Sistem)

1. **Selaras Penuh dengan Proposal PDF (`Kelompok 1 - AutoMobil.pdf`):**
   - Bab 2.3.6 proposal PDF menetapkan keberadaan modul *AI Assistant* dengan fungsi: *Natural language search, vehicle recommendation, Q&A, and vehicle comparison*.
   - Dokumen teknis proposal menetapkan pemanfaatan model bahasa AI Google.
2. **Ekstraksi Rekayasa Sistem Nyata Kita:**
   - Proposal PDF hanya memuat konsep dasar AI. Dokumen rekayasa sistem kita menjabarkannya menjadi **Infrastruktur Asisten Penjualan Dealer Mandiri**: **Grounding Data Stok Fisik Riil Modul 01 (Anti-Halusinasi)**, **Pagar Pengaman Keamanan Ketat (Strictly Read-Only, No Margin Leakage Invariants `TC-AI-01 s/d TC-AI-03`)**, serta **Konversi Otomatis Chat Menjadi Prospek CRM Modul 02**.

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 09 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), dan Surya (Security Architect).*

