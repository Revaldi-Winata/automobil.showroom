<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Customer;
use App\Models\Lead;
use App\Models\Quotation;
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

            // Sinkronisasi Lintas Modul 02 (CRM) & Quotation
            if (! empty($data['quotation_id'])) {
                $quotation = Quotation::with('lead')->find($data['quotation_id']);
                if ($quotation) {
                    $quotation->update(['status' => 'ACCEPTED']);
                    if ($quotation->lead && $quotation->lead->status !== 'SOLD') {
                        $quotation->lead->update(['status' => 'BOOKING']);
                    }
                }
            } else {
                // Cari lead aktif untuk customer dan kendaraan terkait
                $activeLead = Lead::where('customer_id', $customerId)
                    ->where('interested_vehicle_id', $vehicle->id)
                    ->whereNotIn('status', ['SOLD', 'LOST'])
                    ->first();
                if ($activeLead) {
                    $activeLead->update(['status' => 'BOOKING']);
                }
            }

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

            if ($booking->status === 'CONVERTED_TO_ORDER') {
                throw new ConflictHttpException('Pemesanan ini telah dikonversi menjadi SPK resmi dan tidak dapat dibatalkan lewat alur booking.');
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

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'CANCEL_BOOKING',
                'module' => 'SALES',
                'record_id' => $booking->id,
                'payload' => json_encode([
                    'bookingNumber' => $booking->bookingNumber ?? $booking->booking_number,
                    'vehicleId' => $booking->vehicle_id,
                    'reason' => $reason,
                ]),
                'ip_address' => request()->ip(),
            ]);

            return $booking->load(['customer', 'vehicle']);
        });
    }

    /**
     * Memindai dan melepaskan unit dari booking kadaluwarsa (7-Day Release Mechanism).
     *
     * @param User|null $actor
     * @return array{count: int, releasedBookings: array}
     */
    public function releaseExpiredBookings(?User $actor = null): array
    {
        return DB::transaction(function () use ($actor) {
            $expiredBookings = Booking::with('vehicle')
                ->where('status', 'CONFIRMED')
                ->where('expires_at', '<', now())
                ->lockForUpdate()
                ->get();

            $released = [];
            $actorId = $actor ? $actor->id : 1; // Default to system admin if scheduled

            foreach ($expiredBookings as $booking) {
                $booking->update([
                    'status' => 'EXPIRED',
                    'notes' => trim(($booking->notes ?? '') . "\n[System: Masa berlaku booking 7 hari telah kadaluwarsa]"),
                ]);

                if ($booking->vehicle && $booking->vehicle->status === 'RESERVED') {
                    $booking->vehicle->update(['status' => 'AVAILABLE']);

                    VehicleStatusHistory::create([
                        'vehicle_id' => $booking->vehicle->id,
                        'old_status' => 'RESERVED',
                        'new_status' => 'AVAILABLE',
                        'changed_by_id' => $actorId,
                        'notes' => "Unit dipulihkan otomatis ke AVAILABLE akibat kadaluwarsa Booking #{$booking->booking_number}",
                    ]);
                }

                $released[] = [
                    'id' => $booking->id,
                    'bookingNumber' => $booking->booking_number,
                    'vehicleId' => $booking->vehicle_id,
                ];
            }

            if (count($released) > 0) {
                AuditLog::create([
                    'user_id' => $actorId,
                    'action' => 'RELEASE_EXPIRED_BOOKINGS',
                    'module' => 'SALES',
                    'record_id' => 0,
                    'payload' => json_encode(['count' => count($released), 'released' => $released]),
                    'ip_address' => request()->ip() ?? '127.0.0.1',
                ]);
            }

            return [
                'count' => count($released),
                'releasedBookings' => $released,
            ];
        });
    }
}

