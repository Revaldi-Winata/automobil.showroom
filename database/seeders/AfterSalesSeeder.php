<?php

namespace Database\Seeders;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\SalesOrder;
use App\Models\ServiceReminder;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleHandover;
use App\Models\VehicleVariant;
use App\Models\Warranty;
use Illuminate\Database\Seeder;

class AfterSalesSeeder extends Seeder
{
    public function run(): void
    {
        $customers = Customer::take(8)->get();
        $salesUser = User::whereIn('role', ['SALES', 'SALES_MANAGER', 'ADMIN'])->first();
        $variant = VehicleVariant::first();

        if ($customers->isEmpty() || ! $salesUser || ! $variant) {
            $this->command?->warn('Data Customer, Sales User, atau VehicleVariant belum tersedia untuk AfterSalesSeeder.');
            return;
        }

        $fullChecklist = json_encode([
            'cleanliness' => true,
            'toolKit' => true,
            'registrationDoc' => true,
            'duplicateKeys' => true,
            'manualBook' => true,
            'firstAidKit' => true,
            'fuelQuarter' => true,
            'featureDemo' => true,
            'physicalInspection' => true,
            'signCustomer' => true,
        ]);

        // 8 skenario BASTK (3 COMPLETED, 3 SCHEDULED, 2 RESCHEDULED) + 2 SPK PAID siap dijadwalkan
        $handoverScenarios = [
            ['status' => 'COMPLETED', 'daysOffset' => -14, 'notes' => 'Unit diterima sempurna beserta 2 kunci smart key dan buku servis.'],
            ['status' => 'COMPLETED', 'daysOffset' => -9, 'notes' => 'Serah terima di showroom utama, demonstrasi fitur ADAS selesai.'],
            ['status' => 'COMPLETED', 'daysOffset' => -4, 'notes' => 'Pengantaran unit via towing ke kediaman pelanggan berjalan lancar.'],
            ['status' => 'SCHEDULED', 'daysOffset' => 1, 'notes' => 'Siapkan karpet beludru tambahan dan poles finishing sebelum jam 10:00.'],
            ['status' => 'SCHEDULED', 'daysOffset' => 2, 'notes' => 'Pelanggan meminta penjelasan detail aplikasi konektivitas unit.'],
            ['status' => 'SCHEDULED', 'daysOffset' => 4, 'notes' => 'Pastikan STNK sementara dan surat jalan sudah ditandatangani Kacab.'],
            ['status' => 'RESCHEDULED', 'daysOffset' => 3, 'notes' => 'Dijadwalkan ulang atas permintaan pelanggan karena dinas luar kota.'],
            ['status' => 'RESCHEDULED', 'daysOffset' => 5, 'notes' => 'Mundur 2 hari menunggu pemasangan aksesoris kaca film selesai.'],
        ];

        $completedVehicleIds = [];

        foreach ($handoverScenarios as $index => $scenario) {
            $customer = $customers[$index % $customers->count()];
            $isCompleted = $scenario['status'] === 'COMPLETED';
            $vinSuffix = str_pad((string) ($index + 1), 3, '0', STR_PAD_LEFT);

            $vehicle = Vehicle::firstOrCreate(
                ['vin' => "ASSEEDVIN2026{$vinSuffix}"],
                [
                    'variant_id' => $variant->id,
                    'engine_number' => "ASSEEDENG{$vinSuffix}",
                    'plate_number' => 'B ' . (2100 + $index) . ' AS',
                    'color' => ['Pearl White', 'Jet Black', 'Metallic Silver', 'Titanium Grey'][$index % 4],
                    'odometer' => $isCompleted ? 15 : 8,
                    'manufacture_year' => 2026,
                    'price' => 425000000 + ($index * 15000000),
                    'status' => $isCompleted ? 'SOLD' : 'RESERVED',
                ]
            );

            $booking = Booking::firstOrCreate(
                ['booking_number' => "BK-AS-2026{$vinSuffix}"],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'booking_fee' => 5000000,
                    'booking_date' => now()->subDays(20 - $index),
                    'expires_at' => now()->subDays(13 - $index),
                    'status' => 'CONVERTED_TO_ORDER',
                ]
            );

            $order = SalesOrder::firstOrCreate(
                ['order_number' => "SO-AS-2026{$vinSuffix}"],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'sales_id' => $salesUser->id,
                    'offline_sales_id' => $salesUser->id,
                    'channel_source' => $index % 2 === 0 ? 'OFFLINE_WALKIN' : 'ONLINE_INQUIRY',
                    'commission_rate' => 1.0,
                    'commission_total' => 4250000,
                    'commission_online_percent' => 0,
                    'commission_offline_percent' => 100,
                    'commission_online_amount' => 0,
                    'commission_offline_amount' => 4250000,
                    'commission_status' => 'PENDING',
                    'booking_id' => $booking->id,
                    'vehicle_price' => $vehicle->price,
                    'discount_applied' => 0,
                    'trade_in_allowance' => 0,
                    'booking_fee_credit' => 5000000,
                    'additional_costs' => 0,
                    'total_order_price' => $vehicle->price,
                    'total_paid_amount' => $vehicle->price,
                    'outstanding_balance' => 0,
                    'status' => $isCompleted ? 'DELIVERED' : 'PAID',
                    'order_date' => now()->subDays(15 - $index),
                ]
            );

            $scheduledAt = now()->addDays($scenario['daysOffset'])->setTime(10 + ($index % 4), 0);

            VehicleHandover::firstOrCreate(
                ['sales_order_id' => $order->id],
                [
                    'vehicle_id' => $vehicle->id,
                    'scheduled_date' => $scheduledAt,
                    'actual_handover_date' => $isCompleted ? $scheduledAt : null,
                    'status' => $scenario['status'],
                    'checklist_document' => $isCompleted ? $fullChecklist : null,
                    'customer_sign_url' => $isCompleted ? 'SIGNED_DIGITALLY_ON_DELIVERY' : null,
                    'notes' => $scenario['notes'],
                ]
            );

            if ($isCompleted) {
                $completedVehicleIds[] = $vehicle->id;
            }
        }

        // 2 SPK PAID ekstra tanpa BASTK agar dropdown "Jadwalkan BASTK" langsung terisi
        for ($i = 0; $i < 2; $i++) {
            $customer = $customers[($i + 3) % $customers->count()];
            $suffix = 'ELIG' . ($i + 1);
            $vehicle = Vehicle::firstOrCreate(
                ['vin' => "ASELIGVIN20260{$i}"],
                [
                    'variant_id' => $variant->id,
                    'engine_number' => "ASELIGENG0{$i}",
                    'plate_number' => 'B ' . (3300 + $i) . ' EL',
                    'color' => $i === 0 ? 'Midnight Blue' : 'Pearl White',
                    'odometer' => 5,
                    'manufacture_year' => 2026,
                    'price' => 480000000,
                    'status' => 'RESERVED',
                ]
            );
            $booking = Booking::firstOrCreate(
                ['booking_number' => "BK-{$suffix}"],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'booking_fee' => 5000000,
                    'booking_date' => now()->subDays(5),
                    'expires_at' => now()->addDays(2),
                    'status' => 'CONVERTED_TO_ORDER',
                ]
            );
            SalesOrder::firstOrCreate(
                ['order_number' => "SO-{$suffix}"],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'sales_id' => $salesUser->id,
                    'offline_sales_id' => $salesUser->id,
                    'channel_source' => 'OFFLINE_WALKIN',
                    'commission_rate' => 1.0,
                    'commission_total' => 4800000,
                    'commission_online_percent' => 0,
                    'commission_offline_percent' => 100,
                    'commission_online_amount' => 0,
                    'commission_offline_amount' => 4800000,
                    'commission_status' => 'PENDING',
                    'booking_id' => $booking->id,
                    'vehicle_price' => 480000000,
                    'discount_applied' => 0,
                    'trade_in_allowance' => 0,
                    'booking_fee_credit' => 5000000,
                    'additional_costs' => 0,
                    'total_order_price' => 480000000,
                    'total_paid_amount' => 480000000,
                    'outstanding_balance' => 0,
                    'status' => 'PAID',
                    'order_date' => now()->subDays(2),
                ]
            );
        }

        // 8 Sertifikat Garansi beragam (6 ACTIVE, 1 EXPIRED, 1 VOID)
        $warrantyConfigs = [
            ['status' => 'ACTIVE', 'monthsAgo' => 0],
            ['status' => 'ACTIVE', 'monthsAgo' => 1],
            ['status' => 'ACTIVE', 'monthsAgo' => 2],
            ['status' => 'ACTIVE', 'monthsAgo' => 6],
            ['status' => 'ACTIVE', 'monthsAgo' => 12],
            ['status' => 'ACTIVE', 'monthsAgo' => 18],
            ['status' => 'EXPIRED', 'monthsAgo' => 40],
            ['status' => 'VOID', 'monthsAgo' => 8],
        ];

        $fallbackVehicles = Vehicle::whereNotIn('id', $completedVehicleIds)->take(5)->pluck('id')->toArray();
        $warrantyVehiclePool = array_merge($completedVehicleIds, $fallbackVehicles);

        foreach ($warrantyConfigs as $idx => $cfg) {
            if (! isset($warrantyVehiclePool[$idx])) {
                break;
            }
            $start = now()->subMonths($cfg['monthsAgo']);
            Warranty::firstOrCreate(
                ['warranty_code' => 'WAR-20261202-' . str_pad((string) (1001 + $idx), 4, '0', STR_PAD_LEFT)],
                [
                    'vehicle_id' => $warrantyVehiclePool[$idx],
                    'duration_months' => 36,
                    'max_mileage' => 100000,
                    'start_date' => $start,
                    'end_date' => (clone $start)->addMonths(36),
                    'status' => $cfg['status'],
                    'terms' => 'Garansi Resmi Pabrikan 3 Tahun / 100.000 KM AutoMobil IMS',
                ]
            );
        }

        // 8 Pengingat Servis beragam (5 Menunggu Kirim, 3 Terkirim)
        $reminderConfigs = [
            ['daysOffset' => 3, 'mileage' => 1000, 'sent' => false, 'notes' => 'Servis berkala perdana 1.000 KM / 1 bulan (Gratis Jasa & Inspeksi).'],
            ['daysOffset' => 7, 'mileage' => 5000, 'sent' => false, 'notes' => 'Servis berkala 5.000 KM — penggantian oli mesin & filter oli.'],
            ['daysOffset' => 12, 'mileage' => 10000, 'sent' => false, 'notes' => 'Servis berkala 10.000 KM — cek rem, rotasi ban, dan spooring.'],
            ['daysOffset' => 18, 'mileage' => 20000, 'sent' => false, 'notes' => 'Servis berkala 20.000 KM — tune up mesin & pembersihan throttle body.'],
            ['daysOffset' => 25, 'mileage' => 40000, 'sent' => false, 'notes' => 'Servis besar 40.000 KM — penggantian oli transmisi & minyak rem.'],
            ['daysOffset' => -2, 'mileage' => 1000, 'sent' => true, 'notes' => 'Pengingat servis perdana 1.000 KM telah dikirim via WhatsApp.'],
            ['daysOffset' => -5, 'mileage' => 10000, 'sent' => true, 'notes' => 'Pengingat servis 10.000 KM — pelanggan sudah konfirmasi hadir.'],
            ['daysOffset' => -10, 'mileage' => 30000, 'sent' => true, 'notes' => 'Pengingat servis 30.000 KM — pengecekan AC dan filter kabin.'],
        ];

        foreach ($reminderConfigs as $idx => $rem) {
            $customer = $customers[$idx % $customers->count()];
            ServiceReminder::firstOrCreate(
                [
                    'customer_id' => $customer->id,
                    'service_mileage' => $rem['mileage'],
                    'reminder_notes' => $rem['notes'],
                ],
                [
                    'reminder_date' => now()->addDays($rem['daysOffset']),
                    'is_sent' => $rem['sent'],
                ]
            );
        }
    }
}
