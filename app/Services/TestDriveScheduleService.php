<?php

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
        if (empty($driverLicenseNo)) {
            throw ValidationException::withMessages([
                'driverLicenseNo' => ['Nomor SIM A pengemudi wajib dilampirkan untuk verifikasi legalitas (Invariant TC-DRV-01).'],
            ]);
        }

        $scheduledDate = Carbon::parse($data['scheduled_date']);
        $this->validateTwoHourBuffer($vehicle->id, $scheduledDate);

        $testDrive = TestDrive::create([
            'customer_id' => $customerId,
            'vehicle_id' => $vehicle->id,
            'assigned_sales_id' => $data['assigned_sales_id'] ?? null,
            'scheduled_date' => $scheduledDate,
            'status' => 'REQUESTED',
            'driver_license_no' => $driverLicenseNo,
            'sales_notes' => $data['sales_notes'] ?? null,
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
            if ($newStatus === 'RESCHEDULED' && isset($data['rescheduled_date'])) {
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

        return $testDrive->load(['customer', 'vehicle.variant.model.brand', 'assignedSales']);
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

        return $testDrive->load(['customer', 'vehicle.variant.model.brand', 'assignedSales']);
    }
}

