<?php

namespace Database\Seeders;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;

class BookingSeeder extends Seeder
{
    public function run(): void
    {
        $customers = Customer::take(6)->get();
        $vehicles = Vehicle::where('status', 'AVAILABLE')->take(6)->get();

        if ($customers->isEmpty() || $vehicles->isEmpty()) {
            $this->command?->warn('Tidak cukup data Customer atau Vehicle AVAILABLE untuk BookingSeeder.');
            return;
        }

        $samples = [
            ['status' => 'CONFIRMED', 'fee' => 5000000, 'daysOffset' => 6, 'notes' => 'Booking unit showroom untuk proses kredit BCA.'],
            ['status' => 'CONFIRMED', 'fee' => 10000000, 'daysOffset' => 3, 'notes' => 'Tanda jadi cash, menunggu pelunasan akhir pekan.'],
            ['status' => 'CONFIRMED', 'fee' => 7500000, 'daysOffset' => 0, 'notes' => 'Batas waktu hampir habis, follow-up customer.'],
            ['status' => 'CONVERTED_TO_ORDER', 'fee' => 5000000, 'daysOffset' => 5, 'notes' => 'Sudah dikonversi ke SPK resmi.'],
            ['status' => 'CANCELLED', 'fee' => 5000000, 'daysOffset' => 4, 'notes' => "[Cancelled: Customer ganti pilihan varian]"],
            ['status' => 'EXPIRED', 'fee' => 5000000, 'daysOffset' => -2, 'notes' => '[System: Masa berlaku booking telah kadaluwarsa]'],
        ];

        $dateStr = now()->utc()->format('Ymd');

        foreach ($samples as $index => $sample) {
            $vehicle = $vehicles[$index % $vehicles->count()];
            $customer = $customers[$index % $customers->count()];
            $bookingNumber = sprintf('BK-%s-%04d', $dateStr, 7100 + $index);

            $booking = Booking::firstOrCreate(
                ['booking_number' => $bookingNumber],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'booking_fee' => $sample['fee'],
                    'booking_date' => now()->utc()->subDays(max(1, 7 - $sample['daysOffset'])),
                    'expires_at' => now()->utc()->addDays($sample['daysOffset']),
                    'status' => $sample['status'],
                    'notes' => $sample['notes'],
                ]
            );

            if ($booking->wasRecentlyCreated && $sample['status'] === 'CONFIRMED' && $vehicle->status === 'AVAILABLE') {
                $vehicle->update(['status' => 'RESERVED']);
            }
        }
    }
}
