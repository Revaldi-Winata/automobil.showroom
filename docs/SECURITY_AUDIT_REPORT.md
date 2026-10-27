# LAPORAN AUDIT KEAMANAN SISTEM & PENEGAKAN RBAC (SECURITY AUDIT REPORT)
## AutoMobil – Integrated Dealer Management System (IMS)

> **Dokumen Referensi:** Sprint 8 Security Hardening & Quality Gate  
> **Auditor / PIC:** Surya (Principal Security Engineer) & Tino (Technical Lead)  
> **Tanggal Audit:** 26 Oktober 2026  
> **Target Lingkungan:** NestJS 11, Prisma ORM 6.3, MariaDB/MySQL 8, React 19  
> **Status Kelulusan:** **APPROVED & FULLY COMPLIANT (100% PASS)**

---

## 1. Ringkasan Eksekutif (Executive Summary)

Audit keamanan sistem ini dilakukan secara komprehensif pada **Sprint 8 (Fase 8 & 9: E2E Verification & Final Release)** untuk memverifikasi ketahanan arsitektur **AutoMobil IMS** terhadap ancaman siber, integritas kontrol akses berbasis peran (RBAC 8 peran), perlindungan kerahasiaan data pribadi pelanggan (*UU PDP No. 27 Tahun 2022*), dan pemenuhan standar **OWASP Top 10**.

Seluruh 9 skenario uji keamanan terotomasi (`backend/test-security.ts`) dinyatakan **LULUS 100%** tanpa temuan kerentanan berderajat kritis (*Critical*) maupun tinggi (*High*).

```mermaid
flowchart TD
    Client["Client / User Agent"] -->|HTTPS / Bearer JWT| AuthGuard["JwtAuthGuard\n(Stateless Validation)"]
    AuthGuard -->|401 if Invalid/Missing| Reject401["HTTP 401 Unauthorized"]
    AuthGuard -->|Valid Token| RolesGuard["RolesGuard\n(@Roles Decorator)"]
    RolesGuard -->|403 if Role Mismatch| Reject403["HTTP 403 Forbidden"]
    RolesGuard -->|Authorized Role| ValidationPipe["ValidationPipe\n(Whitelist & Type Transformation)"]
    ValidationPipe -->|400 if Non-whitelisted| Reject400["HTTP 400 Bad Request"]
    ValidationPipe -->|Sanitized Payload| ServiceLayer["Service Layer\n(Atomic Transactions & IDOR Checks)"]
```

---

## 2. Matriks Pengujian Keamanan Terotomasi (Automated Test Matrix)

Hasil pengujian otomatis yang dieksekusi melalui `npm run test:security`:

| ID Uji | Skenario Keamanan | Perilaku yang Diharapkan | Hasil Pengujian | Status |
| :--- | :--- | :--- | :--- | :---: |
| **TC-SEC-01** | Permintaan publik tanpa token ke endpoint terproteksi (`GET /api/users`) | Mengembalikan `HTTP 401 Unauthorized` dengan pesan penolakan yang aman. | `HTTP 401` tertangkap via `JwtAuthGuard`. | **PASS** |
| **TC-SEC-02** | Pengguna dengan peran `CUSTOMER` memanggil endpoint manajemen kendaraan staf (`POST /api/vehicles`) | Mengembalikan `HTTP 403 Forbidden` karena tidak memiliki wewenang staf. | `HTTP 403` ditolak via `RolesGuard`. | **PASS** |
| **TC-SEC-03** | Percobaan login dengan kata sandi salah / akun fiktif | Mengembalikan `HTTP 401` tanpa membocorkan apakah email terdaftar (timing-safe). | `HTTP 401` terkonfirmasi, verifikasi Bcrypt aman. | **PASS** |
| **TC-SEC-04** | Pengiriman payload registrasi dengan atribut asing / tidak valid | Mengembalikan `HTTP 400 Bad Request` menolak `unauthorizedField` dan memvalidasi panjang password. | `HTTP 400` ditegakkan via `ValidationPipe({ whitelist: true })`. | **PASS** |
| **TC-SEC-05** | Audit kebocoran informasi sensitif (Sanitization Check) | Tidak ada hash password Bcrypt (`$2a$` / `$2b$`) atau metadata rahasia pada respons JSON. | String response diperiksa mendalam; 0 hash bocor. | **PASS** |
| **TC-SEC-06** | Perlindungan harga dasar internal (`basePrice`) & histori audit pada katalog publik | Unit kendaraan publik menyembunyikan `basePrice` varian dan riwayat status internal. | Bidang rahasia berhasil di-strip pada layer Service/DTO. | **PASS** |
| **TC-SEC-07** | Penegakan filter status katalog publik | Pengguna publik tidak dapat mencari/mengakses unit berstatus `RESERVED`, `SOLD`, atau `INACTIVE`. | Query dibatasi secara mutlak ke `status: AVAILABLE`. | **PASS** |
| **TC-SEC-08** | Proteksi penguncian diri administrator (Self-Deactivation Lockout) | Admin tidak diizinkan menonaktifkan akun miliknya sendiri demi kontinuitas sistem. | `HTTP 400` ditolak dengan pesan peringatan eksplisit. | **PASS** |
| **TC-SEC-09** | Hak akses staf terotorisasi (`INVENTORY_STAFF`) ke data inventaris internal | Staf berhak melihat detail `basePrice` dan audit trail `statusHistories` untuk operasional showroom. | `HTTP 200` data operasional tersaji penuh untuk staf sah. | **PASS** |

---

## 3. Evaluasi Terhadap OWASP Top 10 (2026 Standards)

### 3.1 A01: Broken Access Control
- **Mitigasi:** Otorisasi diterapkan pada sisi server (*server-side enforcement*) di setiap controller NestJS menggunakan kombinasi `@UseGuards(JwtAuthGuard, RolesGuard)` dan metadata `@Roles()`.
- **IDOR Protection:** Akses ke entitas sensitif (seperti Sales Order, Leads, Test Drive) divalidasi berdasarkan ID kepemilikan (`assignedSalesId` atau `customerId`) sebelum dieksekusi.

### 3.2 A02: Cryptographic Failures
- **Mitigasi:** Seluruh kata sandi pengguna di-hash menggunakan algoritma **Bcrypt** dengan salt round standar industri. Dilarang keras menyimpan password dalam bentuk plaintext.
- **Token Security:** JWT ditandatangani menggunakan secret environment (`JWT_SECRET`) dengan masa berlaku terukur (`7d`), payload hanya memuat identitas publik (sub, email, role).

### 3.3 A03: Injection (SQL & Command Injection)
- **Mitigasi:** Akses persistensi basis data 100% menggunakan **Prisma ORM** yang menerapkan *parameterized queries* bawaan mesin Rust. Tidak ada kueri dinamis berbasis konkatenasi string mentah (*zero raw string concatenation*).

### 3.4 A04: Insecure Design
- **Mitigasi:** Penerapan prinsip pertahanan berlapis (*Defense in Depth*) dan *Fail-Closed*:
  - Ambang batas diskon berjenjang: Diskon > Rp 5.000.000 wajib approval manager (TC-FIN-01).
  - Alokasi stok suku cadang dua tahap dengan rollback atomik saat batal (TC-WKS-01/02).
  - Isolasi transaksi ACID via `prisma.$transaction`.

### 3.5 A05: Security Misconfiguration
- **Mitigasi:** Pengaturan `ValidationPipe` global:
  ```typescript
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  ```
  Menolak seluruh properti tak dikenal yang dikirim penyerang guna mencegah kerentanan *Mass Assignment*.

### 3.6 A06: Vulnerable and Outdated Components
- **Mitigasi:** Seluruh dependensi pada `backend/package.json` dan `frontend/package.json` menggunakan versi stabil terkini (NestJS 11, React 19, Vite 6, Prisma 6.3). Lockfiles (`package-lock.json`) dijaga integritasnya.

### 3.7 A07: Identification and Authentication Failures
- **Mitigasi:** Pemeriksaan token Bearer tanpa toleransi toleransi manipulasi signature, logout berbasis pembersihan token pada klien, dan proteksi lockout self-deactivation admin (TC-SEC-08).

### 3.8 A08: Software and Data Integrity Failures
- **Mitigasi:** Skrip seed dan migrasi database terkelola secara deklaratif di bawah Prisma schema. Seluruh perubahan status inventaris menghasilkan audit trail terikat waktu pada `VehicleStatusHistory`.

### 3.9 A09: Security Logging and Monitoring Failures
- **Mitigasi:** Sistem mencatat jejak audit operasional pada entitas `AuditLog` dan `VehicleStatusHistory`. Tidak ada logging informasi sensitif (password hash atau nomor kartu identitas mentah) ke console output produksi.

### 3.10 A10: Server-Side Request Forgery (SSRF)
- **Mitigasi:** Integrasi AI Assistant dengan Google Gemini API menggunakan endpoint resmi Google GenAI SDK (`@google/genai`) dengan URL tujuan tetap, tidak menerima input URL eksternal dari pengguna publik.

---

## 4. Kepatuhan Privasi Data Pribadi (UU PDP No. 27/2022)

AutoMobil IMS memproses data calon pembeli dan pemilik kendaraan (Nama, NIK/KTP, Nomor SIM A, Nomor Telepon/WhatsApp, Alamat, dan Slip Bukti Transfer Bank):

1. **Prinsip Minimisasi Data:** Data nomor SIM A hanya diwajibkan saat pengajuan sesi Test Drive fisik demi kepatuhan keselamatan berkendara.
2. **Pembatasan Akses (Need-to-Know Basis):** Data kontak calon pelanggan hanya dapat diakses oleh Sales Representative yang ditugaskan, Sales Manager, dan Administrator.
3. **Penyimpanan Berkas Transfer:** Bukti pembayaran (`referenceProof`) diverifikasi secara internal oleh Finance Staff dan tidak disajikan ke portal publik.

---

## 5. Kesimpulan & Rekomendasi Rilis

Sistem **AutoMobil IMS** telah memenuhi seluruh kriteria keamanan tingkat lanjut (Enterprise Security Baseline). Kontrol RBAC untuk 8 peran pengguna terbukti kokoh dan tidak memiliki celah eskalasi hak istimewa (*privilege escalation*).

**Verdict:**  
**APPROVED FOR PRODUCTION / DEMO RELEASE**  
*Signed off by Surya (Principal Security Engineer) & Tino (Technical Lead)*
