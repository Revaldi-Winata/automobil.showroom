<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\TestDrive;
use App\Models\User;
use App\Models\Vehicle;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class TestDriveSeeder extends Seeder
{
    /**
     * Seed 8 realistic demo test drive sessions across all lifecycle states.
     */
    public function run(): void
    {
        $salesUser = User::where('role', 'SALES')->first() ?? User::where('email', 'sales@automobil.com')->first();
        $vehicles = Vehicle::all();

        if ($vehicles->isEmpty()) {
            return;
        }

        $v1 = $vehicles->get(0); // Zenix
        $v2 = $vehicles->get(1) ?? $v1; // Fortuner
        $v3 = $vehicles->get(2) ?? $v1; // Civic
        $v4 = $vehicles->get(3) ?? $v2; // BMW 3 Series
        $v5 = $vehicles->get(4) ?? $v3; // Ioniq 5

        $demoData = [
            // 1. REQUESTED (Unassigned / Tiket Pool Menunggu Klaim)
            [
                'customer' => [
                    'full_name' => 'Bambang Sutrisno',
                    'phone' => '081234567801',
                    'email' => 'bambang.sutrisno@gmail.com',
                    'city' => 'Jakarta Selatan',
                    'address' => 'Jl. Tebet Barat Dalam No. 14',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'session' => [
                    'vehicle_id' => $v1->id,
                    'assigned_sales_id' => null,
                    'scheduled_date' => Carbon::tomorrow()->setHour(10)->setMinute(0)->setSecond(0),
                    'status' => 'REQUESTED',
                    'booking_source' => 'WEBSITE_CATALOG',
                    'driver_license_no' => 'SIM-A-3174098124',
                    'sales_notes' => 'Permintaan test drive online melalui website katalog publik.',
                ],
            ],

            // 2. REQUESTED (Assigned to Sales)
            [
                'customer' => [
                    'full_name' => 'Siti Rahmawati',
                    'phone' => '081234567802',
                    'email' => 'siti.rahma@yahoo.com',
                    'city' => 'Tangerang Selatan',
                    'address' => 'BSD City Sektor 1.2 Blok C No. 5',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'session' => [
                    'vehicle_id' => $v3->id,
                    'assigned_sales_id' => $salesUser?->id,
                    'scheduled_date' => Carbon::today()->setHour(14)->setMinute(0)->setSecond(0),
                    'status' => 'REQUESTED',
                    'booking_source' => 'CUSTOMER_SELF',
                    'driver_license_no' => 'SIM-A-3275019823',
                    'sales_notes' => 'Menunggu verifikasi ketersediaan slot showroom siang ini.',
                ],
            ],

            // 3. CONFIRMED (Siap Dimulai / Tombol "Mulai" Aktif)
            [
                'customer' => [
                    'full_name' => 'Hendro Kusumo',
                    'phone' => '081234567803',
                    'email' => 'hendro.kusumo@corporate.co.id',
                    'city' => 'Jakarta Barat',
                    'address' => 'Puri Indah Blok A2 No. 8',
                    'classification' => 'INDIVIDUAL_PRIORITY',
                ],
                'session' => [
                    'vehicle_id' => $v2->id,
                    'assigned_sales_id' => $salesUser?->id,
                    'scheduled_date' => Carbon::today()->setHour(11)->setMinute(0)->setSecond(0),
                    'status' => 'CONFIRMED',
                    'booking_source' => 'SHOWROOM_STAFF',
                    'driver_license_no' => 'SIM-A-3175082194',
                    'sales_notes' => 'Unit SUV Fortuner sudah dicuci bersih dan siap di lobby depan.',
                ],
            ],

            // 4. CONFIRMED (Jadwal Mendatang)
            [
                'customer' => [
                    'full_name' => 'Dewi Lestari',
                    'phone' => '081234567804',
                    'email' => 'dewi.lestari@gmail.com',
                    'city' => 'Jakarta Selatan',
                    'address' => 'Kebayoran Baru No. 21',
                    'classification' => 'INDIVIDUAL_PRIORITY',
                ],
                'session' => [
                    'vehicle_id' => $v4->id,
                    'assigned_sales_id' => $salesUser?->id,
                    'scheduled_date' => Carbon::tomorrow()->setHour(15)->setMinute(0)->setSecond(0),
                    'status' => 'CONFIRMED',
                    'booking_source' => 'SHOWROOM_STAFF',
                    'driver_license_no' => 'SIM-A-3276019284',
                    'sales_notes' => 'Tertarik mencoba fitur BMW ConnectedDrive dan handling di jalan tol.',
                ],
            ],

            // 5. IN_PROGRESS (Sedang Berjalan di Jalan)
            [
                'customer' => [
                    'full_name' => 'Farhan Maulana',
                    'phone' => '081234567805',
                    'email' => 'farhan.m@techstart.id',
                    'city' => 'Jakarta Pusat',
                    'address' => 'Menteng Square Tower A Lt 9',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'session' => [
                    'vehicle_id' => $v5->id,
                    'assigned_sales_id' => $salesUser?->id,
                    'scheduled_date' => Carbon::today()->setHour(9)->setMinute(0)->setSecond(0),
                    'status' => 'IN_PROGRESS',
                    'booking_source' => 'SHOWROOM_STAFF',
                    'driver_license_no' => 'SIM-A-3171092845',
                    'start_odometer' => 1520,
                    'pre_inspection_notes' => 'Baterai EV 92%, kondisi body mulus tanpa lecet, dokumen lengkap.',
                    'sales_notes' => 'Sesi uji kendara rute jalan protokol & uji akselerasi EV.',
                ],
            ],

            // 6. RESCHEDULED (Jadwal Diatur Ulang)
            [
                'customer' => [
                    'full_name' => 'Reza Firmansyah',
                    'phone' => '081234567806',
                    'email' => 'reza.firmansyah@consultant.com',
                    'city' => 'Jakarta Timur',
                    'address' => 'Rawamangun Muka No. 17',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'session' => [
                    'vehicle_id' => $v1->id,
                    'assigned_sales_id' => $salesUser?->id,
                    'scheduled_date' => Carbon::tomorrow()->setHour(14)->setMinute(0)->setSecond(0),
                    'status' => 'RESCHEDULED',
                    'booking_source' => 'CUSTOMER_SELF',
                    'driver_license_no' => 'SIM-A-3173082910',
                    'sales_notes' => 'Jadwal diundur 1 hari atas permintaan konsumen karena ada meeting dadakan.',
                ],
            ],

            // 7. COMPLETED (Selesai Sukses & Konsumen Puas)
            [
                'customer' => [
                    'full_name' => 'Agus Pratama',
                    'phone' => '081234567807',
                    'email' => 'agus.pratama@perusahaan.co.id',
                    'city' => 'Bekasi',
                    'address' => 'Harapan Indah Blok DB No. 3',
                    'classification' => 'INDIVIDUAL_PRIORITY',
                ],
                'session' => [
                    'vehicle_id' => $v2->id,
                    'assigned_sales_id' => $salesUser?->id,
                    'scheduled_date' => Carbon::yesterday()->setHour(10)->setMinute(0)->setSecond(0),
                    'status' => 'COMPLETED',
                    'booking_source' => 'SHOWROOM_STAFF',
                    'driver_license_no' => 'SIM-A-3172049182',
                    'start_odometer' => 2450,
                    'end_odometer' => 2465,
                    'pre_inspection_notes' => 'Kondisi awal kendaraan bersih terawat.',
                    'post_condition_status' => 'PRISTINE',
                    'customer_feedback' => 'Akselerasi diesel sangat responsif, kabin kedap suara. Mau lanjut negosiasi TDP.',
                    'sales_notes' => 'Konsumen sangat antusias, diarahkan ke pembuatan Surat Pemesanan Kendaraan (SPK).',
                    'completed_at' => Carbon::yesterday()->setHour(11)->setMinute(15)->setSecond(0),
                ],
            ],

            // 8. CANCELLED (Dibatalkan)
            [
                'customer' => [
                    'full_name' => 'Linda Kartika',
                    'phone' => '081234567808',
                    'email' => 'linda.kartika@outlook.com',
                    'city' => 'Jakarta Utara',
                    'address' => 'Kelapa Gading Permai Blok H No. 12',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'session' => [
                    'vehicle_id' => $v3->id,
                    'assigned_sales_id' => $salesUser?->id,
                    'scheduled_date' => Carbon::now()->subDays(2)->setHour(15)->setMinute(0)->setSecond(0),
                    'status' => 'CANCELLED',
                    'booking_source' => 'CUSTOMER_SELF',
                    'driver_license_no' => 'SIM-A-3174019283',
                    'sales_notes' => 'Dibatalkan atas permintaan konsumen via WhatsApp karena mendadak dinas luar kota.',
                ],
            ],
        ];

        foreach ($demoData as $data) {
            $customer = Customer::firstOrCreate(
                ['phone' => $data['customer']['phone']],
                $data['customer']
            );

            TestDrive::create(array_merge($data['session'], [
                'customer_id' => $customer->id,
            ]));
        }
    }
}
