<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\TestDrive;
use App\Models\User;
use App\Models\Vehicle;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Service pengelola jadwal uji kendara (Test Drive Management).
 * Menegakkan aturan invariant bisnis TC-DRV-01:
 * 1. Armada kendaraan wajib berstatus AVAILABLE.
 * 2. Penjadwalan wajib menyisakan jeda buffer minimal 2 jam antar-sesi pada armada yang sama.
 * 3. Verifikasi nomor SIM A pengemudi yang sah sebelum sesi dikonfirmasi.
 */
class TestDriveScheduleService
{
    /**
     * Memvalidasi bahwa jadwal baru memiliki jeda minimal 2 jam dari sesi test drive lain pada unit yang sama.
     *
     * @param int $vehicleId
     * @param Carbon $scheduledDate
     * @param int|null $excludeId
     * @throws ConflictHttpException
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
     * Membuat jadwal test drive baru.
     */
    public function createTestDrive(array $data, User $currentUser): TestDrive
    {
        $customerId = $data['customer_id'] ?? null;

        if ($currentUser->role === 'CUSTOMER') {
            if ($currentUser->customerProfile) {
                $customerId = $currentUser->customerProfile->id;
            } else {
                $customer = Customer::firstOrCreate(
                    ['user_id' => $currentUser->id],
                    [
                        'full_name' => $currentUser->full_name,
                        'phone' => $currentUser->phone ?? '0812000000',
                        'email' => $currentUser->email,
                        'classification' => 'INDIVIDUAL_REGULAR',
                    ]
                );
                $customerId = $customer->id;
            }
        }

        if (! $customerId) {
            throw ValidationException::withMessages([
                'customerId' => ['Customer ID wajib disertakan.'],
            ]);
        }

        $vehicle = Vehicle::find($data['vehicle_id']);
        if (! $vehicle) {
            throw new NotFoundHttpException("Unit kendaraan dengan ID #{$data['vehicle_id']} tidak ditemukan.");
        }

        if ($vehicle->status !== 'AVAILABLE') {
            throw new ConflictHttpException(
                "Armada kendaraan ini tidak tersedia untuk test drive (Status: {$vehicle->status})."
            );
        }

        $driverLicenseNo = trim($data['driver_license_no'] ?? '');
        if (empty($driverLicenseNo) || strlen($driverLicenseNo) < 10) {
            throw ValidationException::withMessages([
                'driverLicenseNo' => ['Nomor SIM A pengemudi wajib dilampirkan untuk verifikasi legalitas (Invariant TC-DRV-01, minimal 10 karakter).'],
            ]);
        }

        $scheduledDate = Carbon::parse($data['scheduled_date']);
        $this->validateTwoHourBuffer($vehicle->id, $scheduledDate);

        $bookingSource = $data['booking_source'] ?? 'CUSTOMER_SELF';
        $status = ($bookingSource === 'OFFLINE_WALKIN') ? 'CONFIRMED' : 'REQUESTED';
        $assignedSalesId = $data['assigned_sales_id'] ?? (($bookingSource === 'OFFLINE_WALKIN') ? $currentUser->id : null);

        $testDrive = TestDrive::create([
            'customer_id' => $customerId,
            'vehicle_id' => $vehicle->id,
            'assigned_sales_id' => $assignedSalesId,
            'scheduled_date' => $scheduledDate,
            'status' => $status,
            'booking_source' => $bookingSource,
            'driver_license_no' => $driverLicenseNo,
            'sales_notes' => $data['sales_notes'] ?? null,
            'has_conflict_alert' => false,
        ]);

        AuditLog::create([
            'user_id' => $currentUser->id,
            'action' => 'SCHEDULE_TEST_DRIVE',
            'module' => 'TEST_DRIVE',
            'record_id' => $testDrive->id,
            'payload' => json_encode([
                'vehicleId' => $vehicle->id,
                'customerId' => $customerId,
                'scheduledDate' => $scheduledDate->toIso8601String(),
                'driverLicenseNo' => $driverLicenseNo,
            ]),
            'ip_address' => request()->ip(),
        ]);

        return $testDrive->load(['customer', 'vehicle.variant.model.brand', 'assignedSales']);
    }

    /**
     * Memperbarui status sesi test drive (CONFIRMED, RESCHEDULED, CANCELLED).
     */
    public function updateStatus(int $id, array $data, User $currentUser): TestDrive
    {
        $testDrive = TestDrive::findOrFail($id);

        if (isset($data['status'])) {
            $newStatus = $data['status'];
            if ($newStatus === 'RESCHEDULED') {
                if (empty($data['rescheduled_date'])) {
                    throw ValidationException::withMessages([
                        'rescheduledDate' => ['Tanggal jadwal ulang wajib diisi.'],
                    ]);
                }
                $newDate = Carbon::parse($data['rescheduled_date']);
                $this->validateTwoHourBuffer($testDrive->vehicle_id, $newDate, $testDrive->id);
                $testDrive->scheduled_date = $newDate;
            }
            $testDrive->status = $newStatus;
        }

        if (isset($data['sales_notes'])) {
            $testDrive->sales_notes = $data['sales_notes'];
        }

        $testDrive->save();

        AuditLog::create([
            'user_id' => $currentUser->id,
            'action' => 'UPDATE_TEST_DRIVE_STATUS',
            'module' => 'TEST_DRIVES',
            'record_id' => $testDrive->id,
            'payload' => json_encode([
                'status' => $testDrive->status,
                'scheduledDate' => $testDrive->scheduled_date?->toIso8601String(),
            ]),
            'ip_address' => request()->ip(),
        ]);

        return $testDrive->load(['customer', 'vehicle.variant.model.brand', 'assignedSales']);
    }

    /**
     * Sales offline mengklaim janji temu test drive dari antrean pool.
     */
    public function claimTestDrive(int $id, User $currentUser): TestDrive
    {
        $testDrive = TestDrive::findOrFail($id);

        $testDrive->update([
            'claimed_by_id' => $currentUser->id,
            'assigned_sales_id' => $currentUser->id,
            'claimed_at' => now(),
            'status' => 'CONFIRMED',
        ]);

        AuditLog::create([
            'user_id' => $currentUser->id,
            'action' => 'CLAIM_TEST_DRIVE',
            'module' => 'TEST_DRIVES',
            'record_id' => $testDrive->id,
            'payload' => json_encode(['claimedById' => $currentUser->id]),
            'ip_address' => request()->ip(),
        ]);

        return $testDrive->load(['customer', 'vehicle.variant.model.brand', 'assignedSales', 'claimedBy']);
    }

    /**
     * Memulai sesi test drive (catat KM awal sebelum kendaraan keluar garasi).
     */
    public function startTestDriveSession(int $id, array $data, User $currentUser): TestDrive
    {
        $testDrive = TestDrive::findOrFail($id);

        $testDrive->update([
            'start_odometer' => $data['start_odometer'],
            'pre_inspection_notes' => $data['pre_inspection_notes'] ?? null,
            'assigned_sales_id' => $data['assigned_sales_id'] ?? $testDrive->assigned_sales_id ?? $currentUser->id,
            'status' => 'IN_PROGRESS',
        ]);

        AuditLog::create([
            'user_id' => $currentUser->id,
            'action' => 'START_TEST_DRIVE_SESSION',
            'module' => 'TEST_DRIVES',
            'record_id' => $testDrive->id,
            'payload' => json_encode([
                'startOdometer' => $data['start_odometer'],
                'preNotes' => $data['pre_inspection_notes'] ?? null,
            ]),
            'ip_address' => request()->ip(),
        ]);

        return $testDrive->load(['customer', 'vehicle.variant.model.brand', 'assignedSales']);
    }

    /**
     * Menyelesaikan sesi test drive (catat KM akhir, kondisi fisik, dan isolasi kerusakan).
     */
    public function completeTestDriveSession(int $id, array $data, User $currentUser): TestDrive
    {
        $testDrive = TestDrive::with('vehicle')->findOrFail($id);

        if ($testDrive->start_odometer !== null && isset($data['end_odometer']) && (int) $data['end_odometer'] < (int) $testDrive->start_odometer) {
            throw ValidationException::withMessages([
                'endOdometer' => ["KM Akhir ({$data['end_odometer']}) tidak boleh lebih kecil dari KM Awal ({$testDrive->start_odometer})."],
            ]);
        }

        return DB::transaction(function () use ($testDrive, $data, $currentUser) {
            $testDrive->update([
                'end_odometer' => $data['end_odometer'],
                'post_condition_status' => $data['post_condition_status'] ?? 'AMAN_NORMAL',
                'incident_notes' => $data['incident_notes'] ?? null,
                'customer_feedback' => $data['customer_feedback'] ?? $testDrive->customer_feedback,
                'sales_notes' => $data['sales_notes'] ?? $testDrive->sales_notes,
                'completed_at' => now(),
                'status' => 'COMPLETED',
            ]);

            // Proteksi aset: Perbarui odometer kendaraan dan isolasi unit dari showroom jika terjadi insiden (INACTIVE)
            $vehicleUpdates = [];
            if (isset($data['end_odometer'])) {
                $vehicleUpdates['odometer'] = (int) $data['end_odometer'];
            }
            if (($data['post_condition_status'] ?? '') === 'INSIDEN_RUSAK') {
                $vehicleUpdates['status'] = 'INACTIVE';
            }
            if (!empty($vehicleUpdates) && $testDrive->vehicle) {
                $testDrive->vehicle->update($vehicleUpdates);
            }

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'COMPLETE_TEST_DRIVE_SESSION',
                'module' => 'TEST_DRIVES',
                'record_id' => $testDrive->id,
                'payload' => json_encode([
                    'endOdometer' => $data['end_odometer'],
                    'condition' => $data['post_condition_status'] ?? 'AMAN_NORMAL',
                    'incident' => $data['incident_notes'] ?? null,
                ]),
                'ip_address' => request()->ip(),
            ]);

            return $testDrive->load(['customer', 'vehicle.variant.model.brand', 'assignedSales', 'claimedBy']);
        });
    }

    /**
     * Menyelesaikan sesi test drive dan merekam feedback pelanggan.
     */
    public function completeTestDrive(int $id, array $data, User $currentUser): TestDrive
    {
        $testDrive = TestDrive::findOrFail($id);

        $testDrive->update([
            'status' => 'COMPLETED',
            'customer_feedback' => $data['customer_feedback'] ?? $testDrive->customer_feedback,
            'sales_notes' => $data['sales_notes'] ?? $testDrive->sales_notes,
            'completed_at' => now(),
        ]);

        AuditLog::create([
            'user_id' => $currentUser->id,
            'action' => 'COMPLETE_TEST_DRIVE',
            'module' => 'TEST_DRIVES',
            'record_id' => $testDrive->id,
            'payload' => json_encode(['feedback' => $data['customer_feedback'] ?? null]),
            'ip_address' => request()->ip(),
        ]);

        return $testDrive->load(['customer', 'vehicle.variant.model.brand', 'assignedSales']);
    }
}

