# DOKUMEN ARSITEKTUR REKAYASA & SPESIFIKASI BISNIS MENYELURUH
## MODUL 03: MANAJEMEN UJI KENDARA (TEST DRIVE MANAGEMENT)
### AutoMobil – Integrated Dealer Management System (IMS)

> **File Path:** `docs/update-feature/03_TEST_DRIVE_MANAGEMENT.md`  
> **Status Dokumen:** Master Engineering Blueprint & Living Specification  
> **Revisi Terakhir:** November 2026 – Versi 3.1 (Fullstack Laravel 11/12 Monolith Migration, Eloquent Models, Invariant TC-DRV-01 2-Hour Buffer Engine, & React 19 Integration)  
> **Target Environment:** Localhost Windows Development (MySQL `autodealer_laravel_db`, Laravel 11/12, PHP 8.5, Vite + React 19, Tailwind CSS, shadcn UI)  
> **Cakupan Bisnis:** Penjadwalan Kalender Uji Kendara Terpadu, Penegakan Invariant Keselamatan TC-DRV-01 (Buffer 2 Jam & SIM A Legalitas), Manajemen Sesi Lapangan, dan Konversi Hasil Ulasan ke SPK/Booking.  
> **Aktor & Peran Terlibat:** Sales Executive Lantai Showroom (`SALES`), Sales Digital / CRM (`CRM_DIGITAL_ADMIN`), Pengendali Armada Parkir (`INVENTORY_STAFF`), Manajer Penjualan (`SALES_MANAGER`), Administrator Sistem (`ADMIN`), dan Konsumen (`CUSTOMER`).

---

## DAFTAR ISI
1. [Filosofi Bisnis: Pengalaman Kemudi Nyata Sebagai Pemicu Closing Penjualan](#1-filosofi-bisnis-pengalaman-kemudi-nyata-sebagai-pemicu-closing-penjualan)
2. [Hierarki Struktur Menu & Antarmuka Dashboard Uji Kendara](#2-hierarki-struktur-menu--antarmuka-dashboard-uji-kendara)
3. [Aturan Invariant Kritis & Keselamatan Operasional (Invariant TC-DRV-01)](#3-aturan-invariant-kritis--keselamatan-operasional-invariant-tc-drv-01)
4. [Dua Metode Uji Kendara: Showroom Loop vs Home/Office Visit Drive](#4-dua-metode-uji-kendara-showroom-loop-vs-homeoffice-visit-drive)
5. [Mesin Status Siklus Hidup Uji Kendara (State Machine Test Drive)](#5-mesin-status-siklus-hidup-uji-kendara-state-machine-test-drive)
6. [Skema Basis Data Relasional Uji Kendara (MySQL Table & Model Eloquent)](#6-skema-basis-data-relasional-uji-kendara-mysql-table--model-eloquent)
7. [Implementasi Service Domain & Logika Buffer 2 Jam (TestDriveScheduleService)](#7-implementasi-service-domain--logika-buffer-2-jam-testdrivescheduleservice)
8. [Katalog Lengkap Endpoint REST API Backend Modul Test Drive (Laravel Routes)](#8-katalog-lengkap-endpoint-rest-api-backend-modul-test-drive-laravel-routes)
9. [Spesifikasi Tampilan Antarmuka Pengguna (React 19 & Modal Dialogs)](#9-spesifikasi-tampilan-antarmuka-pengguna-react-19--modal-dialogs)
10. [Matriks Pemisahan Wewenang (RBAC Governance & Segregation of Duties)](#10-matriks-pemisahan-wewenang-rbac-governance--segregation-of-duties)
11. [Keterhubungan Lintas Modul (Jembatan Modul 01, 02 menuju Modul 04 SPK)](#11-keterhubungan-lintas-modul-jembatan-modul-01-02-menuju-modul-04-spk)
12. [Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)](#12-audit-keselarasan-terhadap-dokumen-acuan-proposal-akademik-vs-implementasi-nyata)

---

## 1. Filosofi Bisnis: Pengalaman Kemudi Nyata Sebagai Pemicu Closing Penjualan

Membeli mobil adalah keputusan bernilai tinggi yang melibatkan evaluasi sensorik mendalam. Konsumen tidak dapat mengambil keputusan hanya berdasarkan lembar brosur spesifikasi atau foto katalog di website. 

Konsumen ingin membuktikan secara nyata:
- **Respon & Akselerasi:** Performa tarikan mesin, kehalusan perpindahan transmisi matik, dan torsi di tanjakan.
- **Kenyamanan Suspensi & Kabin:** Keheningan kabin (*NVH - Noise, Vibration, Harshness*) saat melintasi jalan bergelombang dan polisi tidur.
- **Rasa Berkendara (*Driving Ergonomics*):** Posisi visibilitas pilar A, bobot putaran roda kemudi (*electric power steering*), dan radius putar (*turning radius*).

Dalam pipeline penjualan dealer, **Test Drive adalah Titik Penentu (*The Tipping Point*)**. Calon pembeli yang telah merasakan langsung sensasi kemudi memiliki rasio konversi closing hingga **$3\times$ lipat lebih tinggi** untuk langsung masuk ke tahap negosiasi komersial dan pemesanan unit (Booking SPK) di Modul 04.

---

## 2. Hierarki Struktur Menu & Antarmuka Dashboard Uji Kendara

Mengadopsi arsitektur **Laravel Monolith Modern**, modul Test Drive diintegrasikan pada URL `/dashboard/test-drives` dengan komponen utama `TestDrivesPage.tsx`:

```
[📂 UJI KENDARA] (Menu Sidebar Utama - DashboardLayout.tsx)
 │
 └── 🏎️ Manajemen Test Drive    (/dashboard/test-drives)
           ↳ Controller : TestDrivesController@index, show, store, updateStatus, complete
           ↳ Komponen UI: resources/js/pages/dashboard/TestDrivesPage.tsx
           ↳ Modals     : CreateTestDriveModal.tsx, ConfirmOrRescheduleModal.tsx, CompleteTestDriveDialog.tsx
           ↳ Fungsi     : Kalender jadwal interaktif, filter status (REQUESTED, CONFIRMED, RESCHEDULED,
                          COMPLETED, CANCELLED), validasi SIM A konsumen, penegakan buffer 2 jam (TC-DRV-01),
                          dan pencatatan formulir ulasan kepuasan berkendara.
```

---

## 3. Aturan Invariant Kritis & Keselamatan Operasional (Invariant TC-DRV-01)

Sebagai aset showroom yang dibawa berkendara di jalan raya umum, sistem menerapkan **4 Invariant Mutlak** demi keselamatan pengemudi dan perlindungan aset dealer:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                      4 INVARIANT MUTLAK UJI KENDARA (TC-DRV-01)                        │
├────┬─────────────────────────────┬─────────────────────────────────────────────────────┤
│ NO │ INVARIANT KEAMANAN          │ ATURAN VALIDASI SISTEM (LARAVEL BACKEND)            │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 1  │ Status Unit Wajib AVAILABLE │ Mobil fisik yang dijadwalkan wajib berstatus        │
│    │                             │ `AVAILABLE` di Modul 01. Mobil yang berstatus       │
│    │                             │ `RESERVED` atau `SOLD` ditolak oleh sistem.         │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 2  │ Buffer Minimal 2 Jam        │ Pada armada fisik mobil yang sama, sistem secara    │
│    │ Antar-Sesi Uji Kendara      │ otomatis menolak jadwal baru jika berjarak kurang   │
│    │                             │ dari 2 jam dari sesi aktif lainnya (pendinginan     │
│    │                             │ mesin, cuci bodi kilat, & pengecekan sisa bensin).  │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 3  │ Verifikasi Wajib SIM A Aktif│ Konsumen wajib melampirkan nomor SIM A pengemudi    │
│    │                             │ (`driver_license_no`). Tanpa SIM A yang valid, sesi │
│    │                             │ tidak dapat diterbitkan (ValidationException).      │
├────┼─────────────────────────────┼─────────────────────────────────────────────────────┤
│ 4  │ Akuntabilitas Pasca-Sesi    │ Penyelesaian sesi wajib mendokumentasikan ulasan    │
│    │ (Completion Record)         │ kepuasan konsumen (`customer_feedback`) dan catatan │
│    │                             │ evaluasi sales (`sales_notes`).                     │
└────┴─────────────────────────────┴─────────────────────────────────────────────────────┘
```

---

## 4. Dua Metode Uji Kendara: Showroom Loop vs Home/Office Visit Drive

Sistem mengakomodasi dua preferensi layanan pelanggan:

```mermaid
flowchart TD
    A["Permintaan Uji Kendara Masuk\n(Formulir Web Publik / Registrasi Staf Sales)"] --> B{"Pilih Metode Uji Kendara"}
    
    B -->|Tipe 1: Di Showroom Dealer| C["SHOWROOM LOOP DRIVE"]
    C --> C1["Konsumen datang langsung ke gedung dealer"]
    C1 --> C2["Rute Resmi Dealer (5 - 10 KM):\nMenguji tarikan jalan datar, suspensi polisi tidur, & ABS"]
    
    B -->|Tipe 2: Antar Unit ke Lokasi (VIP)| D["HOME / OFFICE VISIT DRIVE"]
    D --> D1["Sales membawa unit mobil ke kediaman / kantor konsumen"]
    D2["Konsumen mencoba manuver di jalan kompleks & memastikan mobil pas di garasi rumah"]
    D1 --> D2
    
    C2 --> E["Pemeriksaan Kepulangan Mobil & Formulir Ulasan Rasa Berkendara"]
    D2 --> E
```

---

## 5. Mesin Status Siklus Hidup Uji Kendara (State Machine Test Drive)

Setiap sesi uji kendara dikelola melalui mesin status yang terpantau secara *real-time*:

```mermaid
stateDiagram-v2
    [*] --> REQUESTED : Konsumen Mendaftar Sesi (Menunggu Konfirmasi Jadwal)
    
    REQUESTED --> CONFIRMED : Sales Memverifikasi SIM A & Jadwal Disetujui
    REQUESTED --> CANCELLED : Batal Sebelum Konfirmasi
    
    CONFIRMED --> RESCHEDULED : Konsumen Mengajukan Perubahan Jam (Buffer 2 Jam Dievaluasi Ulang)
    RESCHEDULED --> CONFIRMED : Jadwal Baru Dikonfirmasi
    
    CONFIRMED --> COMPLETED : Sesi Selesai (Input Ulasan Konsumen & Catatan Sales)
    CONFIRMED --> CANCELLED : Batal Hadir / Cuaca Buruk
    
    COMPLETED --> [*] : Data Dialirkan ke Sales SPK (Modul 04)
    CANCELLED --> [*]
```

### Rincian Kriteria Tahapan:
1. **`REQUESTED` (Permintaan Masuk):** Sesi didaftarkan melalui portal publik pelanggan atau staf sales. Sistem memverifikasi ketersediaan armada mobil di Modul 01 (`status === 'AVAILABLE'`) dan nomor SIM A.
2. **`CONFIRMED` (Dikonfirmasi):** Staf sales menyetujui jadwal setelah memastikan unit mobil siap pakai.
3. **`RESCHEDULED` (Dijadwalkan Ulang):** Terjadi penyesuaian waktu atas permintaan konsumen. Service memvalidasi ulang rentang 2 jam bebas konflik.
4. **`COMPLETED` (Selesai):** Sesi uji kendara telah usai. Sales mencatat ulasan rasa berkendara konsumen (`customer_feedback`) dan catatan tindak lanjut (`sales_notes`). Sesi ini siap dikonversikan menjadi SPK Booking di Modul 04.
5. **`CANCELLED` (Dibatalkan):** Sesi dibatalkan secara tertib dengan catatan alasan pembatalan.

---

## 6. Skema Basis Data Relasional Uji Kendara (MySQL Table & Model Eloquent)

Seluruh nama tabel, kolom, relasi, dan tipe enum menggunakan **100% Bahasa Inggris murni** sesuai pedoman `AGENTS.md`.

### 6.1 Definisi Tabel MySQL (DDL)

```sql
CREATE TABLE `test_drives` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `vehicle_id` BIGINT UNSIGNED NOT NULL,
  `assigned_sales_id` BIGINT UNSIGNED NULL,
  `scheduled_date` DATETIME NOT NULL,
  `status` ENUM('REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'REQUESTED',
  `driver_license_no` VARCHAR(50) NULL, -- Nomor SIM A Pengemudi
  `customer_feedback` TEXT NULL,        -- Ulasan rasa berkendara konsumen
  `sales_notes` TEXT NULL,              -- Catatan tindak lanjut staf sales
  `completed_at` DATETIME NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_test_drives_scheduled` (`scheduled_date`),
  INDEX `idx_test_drives_status` (`status`),
  INDEX `idx_test_drives_customer` (`customer_id`),
  INDEX `idx_test_drives_vehicle` (`vehicle_id`),
  CONSTRAINT `fk_test_drives_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_test_drives_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_test_drives_sales` FOREIGN KEY (`assigned_sales_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 6.2 Model Eloquent (`app/Models/TestDrive.php`)

```php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Model Sesi Uji Kendara (Test Drive Entity).
 */
class TestDrive extends Model
{
    use HasFactory;

    protected $table = 'test_drives';

    protected $fillable = [
        'customer_id',
        'vehicle_id',
        'assigned_sales_id',
        'scheduled_date',
        'status',
        'driver_license_no',
        'customer_feedback',
        'sales_notes',
        'completed_at',
    ];

    protected $casts = [
        'scheduled_date' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'vehicle_id');
    }

    public function assignedSales(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_sales_id');
    }
}
```

---

## 7. Implementasi Service Domain & Logika Buffer 2 Jam (TestDriveScheduleService)

Inti logika bisnis penjadwalan dan penegakan invariant `TC-DRV-01` dienkapsulasi dalam `app/Services/TestDriveScheduleService.php`:

```php
namespace App\Services;

use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\TestDrive;
use App\Models\User;
use App\Models\Vehicle;
use Carbon\Carbon;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class TestDriveScheduleService
{
    /**
     * Memvalidasi bahwa jadwal baru memiliki jeda minimal 2 jam dari sesi test drive lain
     * pada armada mobil yang sama (Invariant TC-DRV-01).
     */
    public function validateTwoHourBuffer(int $vehicleId, Carbon $scheduledDate, ?int $excludeId = null): void
    {
        $windowStart = $scheduledDate->copy()->subHours(2);
        $windowEnd = $scheduledDate->copy()->addHours(2);

        $query = TestDrive::where('vehicle_id', $vehicleId)
            ->whereNotIn('status', ['CANCELLED'])
            ->whereBetween('scheduled_date', [$windowStart, $windowEnd]);

        if ($excludeId) {
            $query->where('id', '!=', $excludeId);
        }

        $conflictingSession = $query->first();

        if ($conflictingSession) {
            throw new ConflictHttpException(
                'Jadwal test drive bentrok: Armada unit kendaraan ini wajib memiliki jeda buffer minimal 2 jam antar-sesi pengujian kendara (Invariant TC-DRV-01). Sesi bentrok: ' . $conflictingSession->scheduled_date->toIso8601String()
            );
        }
    }

    /**
     * Membuat jadwal test drive baru dengan verifikasi SIM A dan ketersediaan armada.
     */
    public function createTestDrive(array $data, User $currentUser): TestDrive
    {
        // 1. Validasi identitas pelanggan
        $customerId = $data['customer_id'] ?? null;
        if (! $customerId) {
            throw ValidationException::withMessages(['customerId' => ['Customer ID wajib disertakan.']]);
        }

        // 2. Validasi unit kendaraan (Wajib status AVAILABLE)
        $vehicle = Vehicle::findOrFail($data['vehicle_id']);
        if ($vehicle->status !== 'AVAILABLE') {
            throw new ConflictHttpException("Armada kendaraan ini tidak tersedia untuk test drive (Status: {$vehicle->status}).");
        }

        // 3. Validasi kelengkapan SIM A pengemudi
        $driverLicenseNo = trim($data['driver_license_no'] ?? '');
        if (empty($driverLicenseNo)) {
            throw ValidationException::withMessages(['driverLicenseNo' => ['Nomor SIM A pengemudi wajib dilampirkan.']]);
        }

        // 4. Evaluasi Invariant TC-DRV-01: Buffer 2 Jam
        $scheduledDate = Carbon::parse($data['scheduled_date']);
        $this->validateTwoHourBuffer($vehicle->id, $scheduledDate);

        // 5. Terbitkan record TestDrive
        $testDrive = TestDrive::create([
            'customer_id' => $customerId,
            'vehicle_id' => $vehicle->id,
            'assigned_sales_id' => $data['assigned_sales_id'] ?? ($currentUser->role === 'SALES' ? $currentUser->id : null),
            'scheduled_date' => $scheduledDate,
            'status' => 'REQUESTED',
            'driver_license_no' => $driverLicenseNo,
            'sales_notes' => $data['sales_notes'] ?? null,
        ]);

        // 6. Catat riwayat audit
        AuditLog::create([
            'user_id' => $currentUser->id,
            'action' => 'SCHEDULE_TEST_DRIVE',
            'module' => 'TEST_DRIVES',
            'record_id' => $testDrive->id,
            'payload' => json_encode(['vehicleId' => $vehicle->id, 'scheduledDate' => $scheduledDate->toIso8601String()]),
            'ip_address' => request()->ip(),
        ]);

        return $testDrive->load(['customer', 'vehicle.variant.model.brand', 'assignedSales']);
    }

    /**
     * Menyelesaikan sesi uji kendara dan mendokumentasikan ulasan kepuasan.
     */
    public function completeTestDrive(int $id, array $data, User $currentUser): TestDrive
    {
        $testDrive = TestDrive::findOrFail($id);

        $testDrive->update([
            'status' => 'COMPLETED',
            'customer_feedback' => $data['customer_feedback'],
            'sales_notes' => $data['sales_notes'] ?? $testDrive->sales_notes,
            'completed_at' => now(),
        ]);

        AuditLog::create([
            'user_id' => $currentUser->id,
            'action' => 'COMPLETE_TEST_DRIVE',
            'module' => 'TEST_DRIVES',
            'record_id' => $testDrive->id,
            'payload' => json_encode(['feedback' => $data['customer_feedback']]),
            'ip_address' => request()->ip(),
        ]);

        return $testDrive->load(['customer', 'vehicle.variant.model.brand', 'assignedSales']);
    }
}
```

---

## 8. Katalog Lengkap Endpoint REST API Backend Modul Test Drive (Laravel Routes)

Seluruh rute API didefinisikan dalam file `routes/api.php` dan ditangani oleh `App\Http\Controllers\Api\TestDrivesController`:

| Metode | URL Endpoint | Autentikasi / Guard | Deskripsi & Fungsi Operasional |
| :--- | :--- | :--- | :--- |
| `GET`  | `/api/test-drives` | Sanctum Auth | Mengambil daftar sesi uji kendara (terfilter berdasarkan status, tanggal, dan role pengguna). |
| `GET`  | `/api/test-drives/{id}` | Sanctum Auth | Mengambil rincian sesi uji kendara, detail unit mobil, identitas customer, & sales pendamping. |
| `POST` | `/api/test-drives` | Sanctum Auth | Mendaftarkan pemesanan sesi uji kendara baru (memvalidasi ketersediaan unit & buffer 2 jam). |
| `PATCH`| `/api/test-drives/{id}/status` | Sanctum Auth | Memperbarui status sesi (`CONFIRMED`, `RESCHEDULED`, `CANCELLED`) beserta evaluasi buffer ulang. |
| `POST` | `/api/test-drives/{id}/complete`| Sanctum Auth | Menyelesaikan sesi dan mencatat lembar ulasan kepuasan konsumen (`customer_feedback`). |

---

## 9. Spesifikasi Tampilan Antarmuka Pengguna (React 19 & Modal Dialogs)

Antarmuka dibangun dengan **React 19**, **TanStack Query**, dan **shadcn UI** pada komponen `resources/js/pages/dashboard/TestDrivesPage.tsx`:

### 9.1 Bilah Kontrol & Filter Jadwal
- **Tab Filter Status:** Pilihan filter cepat `[ SEMUA ]`, `[ MENUNGGU (REQUESTED) ]`, `[ DIKONFIRMASI (CONFIRMED) ]`, `[ RESCHEDULED ]`, `[ SELESAI (COMPLETED) ]`, dan `[ BATAL (CANCELLED) ]`.
- **Filter Tanggal & Kolom Pencarian:** Memilih kalender spesifik serta pencarian cepat berdasarkan nama pemesan, nomor WhatsApp, model mobil, atau nomor SIM A.
- **Tombol Aksi Utama:** Tombol `[ + Jadwalkan Test Drive ]` yang memunculkan dialog pendaftaran unit.

### 9.2 Komponen Dialog Interaktif
1. **`CreateTestDriveModal.tsx`:**  
   Formulir pendaftaran sesi baru. Memilih unit kendaraan aktif berstatus `AVAILABLE`, identitas pelanggan, tanggal/jam sesi, dan nomor SIM A pengemudi.
2. **`ConfirmOrRescheduleModal.tsx`:**  
   Dialog manajerial untuk mengonfirmasi sesi atau melakukan *reschedule* ke jam lain dengan visualisasi warning jika jam baru bentrok dengan buffer 2 jam.
3. **`CompleteTestDriveDialog.tsx`:**  
   Formulir ulasan pasca-berkendara. Konsumen dan sales mengisi catatan kepuasan rasa kemudi, respon suspensi, dan catatan rencana penerbitan SPK.

---

## 10. Matriks Pemisahan Wewenang (RBAC Governance & Segregation of Duties)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                    MATRIKS WEWENANG MODUL UJI KENDARA (RBAC)                          │
├──────────────────────────────┬──────────┬──────────┬──────────┬──────────┬─────────────┤
│ TINDAKAN OPERASIONAL         │ CUSTOMER │  SALES   │ YARD/OPS │ SALES_MGR│ ADMIN/MGMT  │
├──────────────────────────────┼──────────┼──────────┼──────────┼──────────┼─────────────┤
│ Mengajukan Jadwal Test Drive │    ✅    │    ✅    │    ❌    │    ✅    │     ✅      │
│ Mengonfirmasi Sesi Masuk     │    ❌    │    ✅    │    ❌    │    ✅    │     ✅      │
│ Reschedule Jam Pelaksanaan   │    ❌    │    ✅    │    ❌    │    ✅    │     ✅      │
│ Menyelesaikan Sesi & Feedback│    ❌    │    ✅    │    ✅    │    ✅    │     ✅      │
│ Membatalkan Sesi (Cancel)    │    ✅    │    ✅    │    ❌    │    ✅    │     ✅      │
│ Override Konflik Buffer 2 Jam│    ❌    │    ❌    │    ❌    │    ❌    │ ❌ (DILARANG)│
└──────────────────────────────┴──────────┴──────────┴──────────┴──────────┴─────────────┘
```

> **Catatan Kritis Keamanan:** Invariant buffer 2 jam adalah batasan keselamatan mesin dan operasional fisik mobil. Tidak ada pengguna (termasuk Admin/Direksi) yang diperbolehkan memotong (*bypass*) batasan ini.

---

## 11. Keterhubungan Lintas Modul (Jembatan Modul 01, 02 menuju Modul 04 SPK)

Modul Test Drive menghubungkan rantai pasok inventaris dan pipeline prospek menuju transaksi finansial resmi:

```
┌──────────────────────┐      ┌──────────────────────┐
│ MODUL 01: INVENTARIS │      │   MODUL 02: CRM      │
│ Status Unit Wajib    │      │ Prospek di Tahapan   │
│ AVAILABLE            │      │ INTERESTED           │
└──────────┬───────────┘      └──────────┬───────────┘
           │                             │
           └──────────────┬──────────────┘
                          ▼
            ┌───────────────────────────┐
            │   MODUL 03: TEST DRIVE    │
            │ Validasi Buffer 2 Jam     │
            │ Verifikasi SIM A Pengemudi│
            │ Sesi Sukses & Feedback    │
            └─────────────┬─────────────┘
                          │
                          ▼
            ┌───────────────────────────┐
            │   MODUL 04: SALES SPK     │
            │ Penerbitan SPK & Booking  │
            │ Kunci Unit Jadi RESERVED  │
            └───────────────────────────┘
```

1. **Dari Modul 01:** Mengambil data spesifikasi fisik unit, memastikan mobil siap jalan, dan mencegah unit yang sudah ter-booking dijadwalkan kembali.
2. **Dari Modul 02:** Mengaitkan profil prospek CRM yang berada pada tahapan `INTERESTED` langsung ke jadwal temu uji kendara.
3. **Menuju Modul 04:** Ulasan positif pasca-test drive menggerakkan status prospek ke `NEGOTIATION` dan mengarahkan konsumen ke tombol pembayaran tanda jadi (*Booking Fee*), yang secara atomik mengunci mobil menjadi `RESERVED`.

---

## 12. Audit Keselarasan terhadap Dokumen Acuan (Proposal Akademik vs Implementasi Nyata)

| Butir Spesifikasi Proposal Akademik (`docs/Kelompok 1 - AutoMobil.pdf`) | Status Implementasi Nyata (AutoMobil IMS Fullstack Laravel) |
| :--- | :--- |
| **Bab 2.3.2 & 3.2:** Modul operasional penjualan dan manajemen pengujian armada mobil. | **TERPENUHI LENGKAP & DIEKSPANSI:** Diterapkan melalui controller `TestDrivesController`, domain service `TestDriveScheduleService`, tabel Eloquent `test_drives`, dan antarmuka visual `TestDrivesPage.tsx`. |
| **Bab 1.5:** Hak akses pengguna *Sales* dan *Pelanggan*. | **TERPENUHI LENGKAP:** Konsumen dapat memesan sesi uji kendara via portal publik, dan staf sales mengelola antrean konfirmasi serta penyelesaian sesi. |
| **Peningkatan Rekayasa Keselamatan:** Penegakan Invariant Buffer 2 Jam (TC-DRV-01) & Verifikasi SIM A. | **TERIMPLEMENTASI PENUH:** Mekanisme validasi interval waktu otomatis di level database service untuk mencegah *overheating* armada dan bentrok operasional lapangan. |

---
*Dokumen ini merupakan cetak biru rekayasa resmi Modul 03 AutoMobil IMS.*  
*Disahkan oleh Tino (Tech Lead), Budi (Backend Lead), Farhan (Frontend Lead), Deden (Database Lead), dan Tama (QA Engineer).*
