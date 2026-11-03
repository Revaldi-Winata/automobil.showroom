<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Customer;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleStatusHistory;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Service pengelola reservasi dan pemesanan kendaraan (Booking Management).
 * Menegakkan aturan invariant bisnis:
 * 1. TC-INV-01: Unit kendaraan hanya dapat dipesan jika status AVAILABLE.
 * 2. TC-INV-02: Transisi status unit ke RESERVED secara atomik menggunakan DB Transaction
 *    dan Pessimistic Locking (lockForUpdate()) untuk mencegah race condition / double-booking.
 */
class VehicleBookingService
{
    /**
     * Memproses reservasi unit mobil secara atomik.
     *
     * @param array $data Rincian booking
     * @param User $currentUser Pengguna yang membuat booking
     * @return Booking
     * @throws ConflictHttpException
     */
    public function createBooking(array $data, User $currentUser): Booking
    {
        return DB::transaction(function () use ($data, $currentUser) {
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
                    'customerId' => ['Customer ID wajib disertakan untuk pembuatan booking.'],
                ]);
            }

            $customer = Customer::find($customerId);
            if (! $customer) {
                throw new NotFoundHttpException("Customer dengan ID #{$customerId} tidak ditemukan.");
            }

            // Pessimistic Locking: Kunci row kendaraan untuk mencegah race condition (TC-INV-01 & TC-INV-02)
            $vehicle = Vehicle::where('id', $data['vehicle_id'])
                ->lockForUpdate()
                ->first();

            if (! $vehicle) {
                throw new NotFoundHttpException("Unit kendaraan dengan ID #{$data['vehicle_id']} tidak ditemukan.");
            }

            if ($vehicle->status !== 'AVAILABLE') {
                throw new ConflictHttpException(
                    "Unit kendaraan tidak tersedia untuk reservasi booking (Invariant TC-INV-01 / TC-INV-02). Status saat ini: '{$vehicle->status}'."
                );
            }

            // Transisikan status unit ke RESERVED
            $vehicle->update(['status' => 'RESERVED']);

            // Catat VehicleStatusHistory untuk audit trail integritas unit
            VehicleStatusHistory::create([
                'vehicle_id' => $vehicle->id,
                'old_status' => 'AVAILABLE',
                'new_status' => 'RESERVED',
                'changed_by_id' => $currentUser->id,
                'notes' => "Unit dikunci melalui transaksi Booking oleh Customer #{$customerId}",
            ]);

            // Generate booking number unik: BK-YYYYMMDD-XXXX
            $dateStr = now()->format('Ymd');
            $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            $bookingNumber = "BK-{$dateStr}-{$randSuffix}";

            $expiresAt = isset($data['expires_at'])
                ? $data['expires_at']
                : now()->addDays(7);

            $booking = Booking::create([
                'booking_number' => $bookingNumber,
                'customer_id' => $customerId,
                'vehicle_id' => $vehicle->id,
                'quotation_id' => $data['quotation_id'] ?? null,
                'booking_fee' => $data['booking_fee'],
                'booking_date' => now(),
                'status' => 'CONFIRMED',
                'notes' => $data['notes'] ?? null,
                'expires_at' => $expiresAt,
            ]);

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'CREATE_BOOKING',
                'module' => 'SALES',
                'record_id' => $booking->id,
                'payload' => json_encode([
                    'bookingNumber' => $bookingNumber,
                    'vehicleId' => $vehicle->id,
                    'customerId' => $customerId,
                    'bookingFee' => $data['booking_fee'],
                ]),
                'ip_address' => request()->ip(),
            ]);

            return $booking->load(['customer', 'vehicle.variant.model.brand']);
        });
    }

    /**
     * Membatalkan booking dan mengembalikan unit ke AVAILABLE.
     */
    public function cancelBooking(int $bookingId, User $currentUser, ?string $reason = null): Booking
    {
        return DB::transaction(function () use ($bookingId, $currentUser, $reason) {
            $booking = Booking::lockForUpdate()->findOrFail($bookingId);

            if ($booking->status === 'CANCELLED') {
                throw new ConflictHttpException('Pemesanan ini sudah dalam status dibatalkan.');
            }

            $booking->update([
                'status' => 'CANCELLED',
                'notes' => $reason ? "{$booking->notes}\n[Cancelled: {$reason}]" : $booking->notes,
            ]);

            $vehicle = Vehicle::where('id', $booking->vehicle_id)->lockForUpdate()->first();
            if ($vehicle && $vehicle->status === 'RESERVED') {
                $vehicle->update(['status' => 'AVAILABLE']);

                VehicleStatusHistory::create([
                    'vehicle_id' => $vehicle->id,
                    'old_status' => 'RESERVED',
                    'new_status' => 'AVAILABLE',
                    'changed_by_id' => $currentUser->id,
                    'notes' => "Unit dipulihkan ke AVAILABLE akibat pembatalan Booking #{$booking->booking_number}",
                ]);
            }

            return $booking->load(['customer', 'vehicle']);
        });
    }
}

