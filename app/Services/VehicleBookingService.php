<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Customer;
use App\Models\Lead;
use App\Models\Quotation;
use App\Models\TestDrive;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleStatusHistory;
use Carbon\Carbon;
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
                    "Unit kendaraan tidak tersedia untuk reservasi booking. Status saat ini: '{$vehicle->status}'."
                );
            }

            // Validasi Quotation jika disertakan
            $quotation = null;
            if (! empty($data['quotation_id'])) {
                $quotation = Quotation::with('lead')->find($data['quotation_id']);
                if (
                    ! $quotation ||
                    (int) $quotation->vehicle_id !== (int) $vehicle->id ||
                    in_array($quotation->status, ['REJECTED', 'EXPIRED'], true)
                ) {
                    throw ValidationException::withMessages([
                        'quotationId' => ['Penawaran tidak valid atau tidak sesuai dengan unit kendaraan.'],
                    ]);
                }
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

            $bookingNumber = $this->generateUniqueBookingNumber();
            $expiresAt = isset($data['expires_at'])
                ? Carbon::parse($data['expires_at'])->utc()
                : now()->utc()->addDays(7);

            $booking = Booking::create([
                'booking_number' => $bookingNumber,
                'customer_id' => $customerId,
                'vehicle_id' => $vehicle->id,
                'quotation_id' => $data['quotation_id'] ?? null,
                'booking_fee' => $data['booking_fee'],
                'booking_date' => now()->utc(),
                'status' => 'CONFIRMED',
                'notes' => $data['notes'] ?? null,
                'expires_at' => $expiresAt,
            ]);

            // Sinkronisasi Lintas Modul 02 (CRM) & Quotation
            if ($quotation) {
                $quotation->update(['status' => 'ACCEPTED']);
                if ($quotation->lead && $quotation->lead->status !== 'SOLD') {
                    $quotation->lead->update(['status' => 'BOOKING']);
                }
            } else {
                $activeLead = Lead::where('customer_id', $customerId)
                    ->where('interested_vehicle_id', $vehicle->id)
                    ->whereNotIn('status', ['SOLD', 'LOST'])
                    ->first();
                if ($activeLead) {
                    $activeLead->update(['status' => 'BOOKING']);
                }
            }

            // Tandai sesi test drive masa depan pada unit ini sebagai konflik
            TestDrive::where('vehicle_id', $vehicle->id)
                ->whereIn('status', ['REQUESTED', 'CONFIRMED'])
                ->where('scheduled_date', '>=', now()->utc())
                ->update(['has_conflict_alert' => true]);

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
            $booking = Booking::with('quotation.lead')->lockForUpdate()->findOrFail($bookingId);

            if (in_array($booking->status, ['CANCELLED', 'CONVERTED_TO_ORDER', 'EXPIRED'], true)) {
                throw new ConflictHttpException("Pemesanan berstatus {$booking->status} tidak dapat dibatalkan.");
            }

            $booking->update([
                'status' => 'CANCELLED',
                'notes' => $reason ? trim(($booking->notes ?? '') . "\n[Cancelled: {$reason}]") : $booking->notes,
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

            $this->rollbackLeadStatus($booking);

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'CANCEL_BOOKING',
                'module' => 'SALES',
                'record_id' => $booking->id,
                'payload' => json_encode([
                    'bookingNumber' => $booking->booking_number,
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
            $nowUtc = now()->utc();
            $expiredBookings = Booking::with(['vehicle', 'quotation.lead'])
                ->where('status', 'CONFIRMED')
                ->where('expires_at', '<', $nowUtc)
                ->lockForUpdate()
                ->get();

            $released = [];
            $actorId = $actor ? $actor->id : 1;

            foreach ($expiredBookings as $booking) {
                $booking->update([
                    'status' => 'EXPIRED',
                    'notes' => trim(($booking->notes ?? '') . "\n[System: Masa berlaku booking telah kadaluwarsa]"),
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

                $this->rollbackLeadStatus($booking);

                if (
                    $booking->quotation &&
                    $booking->quotation->valid_until &&
                    Carbon::parse($booking->quotation->valid_until)->utc()->lt($nowUtc) &&
                    ! in_array($booking->quotation->status, ['EXPIRED', 'REJECTED'], true)
                ) {
                    $booking->quotation->update(['status' => 'EXPIRED']);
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

    /**
     * Generate unique booking number with up to 5 collision retries.
     */
    private function generateUniqueBookingNumber(): string
    {
        $dateStr = now()->utc()->format('Ymd');
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $randSuffix = str_pad((string) random_int(1000, 9999), 4, '0', STR_PAD_LEFT);
            $candidate = "BK-{$dateStr}-{$randSuffix}";
            if (! Booking::where('booking_number', $candidate)->exists()) {
                return $candidate;
            }
        }

        return "BK-{$dateStr}-" . strtoupper(substr(uniqid('', true), -4));
    }

    /**
     * Rollback Lead status from BOOKING to NEGOTIATION upon cancellation or expiry.
     */
    private function rollbackLeadStatus(Booking $booking): void
    {
        if ($booking->quotation && $booking->quotation->lead) {
            if ($booking->quotation->lead->status === 'BOOKING') {
                $booking->quotation->lead->update(['status' => 'NEGOTIATION']);
            }
            return;
        }

        $activeLead = Lead::where('customer_id', $booking->customer_id)
            ->where('interested_vehicle_id', $booking->vehicle_id)
            ->where('status', 'BOOKING')
            ->first();

        if ($activeLead) {
            $activeLead->update(['status' => 'NEGOTIATION']);
        }
    }
}

