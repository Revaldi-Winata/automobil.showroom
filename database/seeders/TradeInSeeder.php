<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\SalesOrder;
use App\Models\TradeInRecord;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleInboundProcurement;
use App\Services\VehicleProcurementService;
use Illuminate\Database\Seeder;

class TradeInSeeder extends Seeder
{
    public function run(): void
    {
        $customers = Customer::take(8)->get();
        $vehicles = Vehicle::take(8)->get();
        $salesUser = User::where('role', 'SALES')->first() ?? User::first();
        $adminUser = User::where('role', 'ADMIN')->first() ?? User::first();

        if ($customers->isEmpty() || $vehicles->isEmpty() || !$salesUser || !$adminUser) {
            $this->command?->warn('Data Customer, Vehicle, atau User belum lengkap untuk TradeInSeeder.');
            return;
        }

        $scenarios = [
            [
                'orderNumber' => 'SO-TI-20261203-01',
                'brand' => 'Honda',
                'model' => 'CR-V 1.5 Turbo Prestige',
                'year' => 2021,
                'odo' => 41200,
                'plate' => 'B 7777 CRV',
                'color' => 'Crystal Black Pearl',
                'condition' => 'Excellent',
                'report' => 'Bebas Banjir & Bebas Tabrak, Mesin Kering Bebas Rembes, Dokumen BPKB & STNK Lengkap Asli',
                'appraisedValue' => 320000000,
                'status' => 'ACCEPTED',
                'ticketNumber' => 'PROC-TI-202612-101',
                'daysAgo' => 5,
            ],
            [
                'orderNumber' => 'SO-TI-20261203-02',
                'brand' => 'Toyota',
                'model' => 'Kijang Innova Venturer 2.4 AT',
                'year' => 2020,
                'odo' => 53800,
                'plate' => 'B 1842 INV',
                'color' => 'Attitude Black',
                'condition' => 'Good',
                'report' => 'Mesin Kering Bebas Rembes, Ketebalan Ban >80%, Kunci Cadangan & Buku Servis Ada',
                'appraisedValue' => 295000000,
                'status' => 'ACCEPTED',
                'ticketNumber' => 'PROC-TI-202612-102',
                'daysAgo' => 4,
            ],
            [
                'orderNumber' => 'SO-TI-20261203-03',
                'brand' => 'Mitsubishi',
                'model' => 'Pajero Sport Dakar 4x2',
                'year' => 2022,
                'odo' => 32500,
                'plate' => 'B 9021 PJR',
                'color' => 'Quartz White Pearl',
                'condition' => 'Excellent',
                'report' => 'Bodi Mulus Cat Orisinil, Kelistrikan & AC Normal Dingin, Dokumen BPKB & STNK Lengkap Asli',
                'appraisedValue' => 415000000,
                'status' => 'ACCEPTED',
                'ticketNumber' => 'PROC-TI-202612-103',
                'daysAgo' => 3,
            ],
            [
                'orderNumber' => 'SO-TI-20261203-04',
                'brand' => 'Mazda',
                'model' => 'CX-5 Elite',
                'year' => 2021,
                'odo' => 36400,
                'plate' => 'B 8810 MZD',
                'color' => 'Soul Red Crystal',
                'condition' => 'Good',
                'report' => 'Bebas Banjir & Bebas Tabrak, Ketebalan Ban >80%, Perlu Rekondisi Ringan Bumper/Spet',
                'appraisedValue' => 310000000,
                'status' => 'APPRAISED',
                'ticketNumber' => null,
                'daysAgo' => 2,
            ],
            [
                'orderNumber' => 'SO-TI-20261203-05',
                'brand' => 'Toyota',
                'model' => 'Avanza Veloz 1.5 Q CVT',
                'year' => 2022,
                'odo' => 29100,
                'plate' => 'D 1456 VLZ',
                'color' => 'Silver Metallic',
                'condition' => 'Good',
                'report' => 'Mesin Kering Bebas Rembes, Kelistrikan & AC Normal Dingin',
                'appraisedValue' => 215000000,
                'status' => 'APPRAISED',
                'ticketNumber' => null,
                'daysAgo' => 2,
            ],
            [
                'orderNumber' => 'SO-TI-20261203-06',
                'brand' => 'Honda',
                'model' => 'HR-V 1.5 SE CVT',
                'year' => 2023,
                'odo' => 18500,
                'plate' => 'B 2309 HRV',
                'color' => 'Sand Khaki Pearl',
                'condition' => 'Good',
                'report' => null,
                'appraisedValue' => 0,
                'status' => 'PENDING_INSPECTION',
                'ticketNumber' => null,
                'daysAgo' => 1,
            ],
            [
                'orderNumber' => 'SO-TI-20261203-07',
                'brand' => 'Suzuki',
                'model' => 'XL7 Alpha AT',
                'year' => 2021,
                'odo' => 47000,
                'plate' => 'B 5512 SZK',
                'color' => 'Rising Orange',
                'condition' => 'Good',
                'report' => null,
                'appraisedValue' => 0,
                'status' => 'PENDING_INSPECTION',
                'ticketNumber' => null,
                'daysAgo' => 0,
            ],
            [
                'orderNumber' => 'SO-TI-20261203-08',
                'brand' => 'Daihatsu',
                'model' => 'Rocky 1.0 R TC ASA',
                'year' => 2021,
                'odo' => 68500,
                'plate' => 'B 1190 RKY',
                'color' => 'Compagno Red',
                'condition' => 'Fair',
                'report' => 'Perlu Rekondisi Ringan Bumper/Spet, ditemukan rembes oli transmisi saat cek fisik.',
                'appraisedValue' => 155000000,
                'status' => 'REJECTED',
                'ticketNumber' => null,
                'daysAgo' => 3,
            ],
        ];

        $procurementService = app(VehicleProcurementService::class);

        foreach ($scenarios as $idx => $sc) {
            $customer = $customers[$idx % $customers->count()];
            $vehicle = $vehicles[$idx % $vehicles->count()];
            $vehiclePrice = (float) ($vehicle->price ?: 630000000);
            $allowance = $sc['status'] === 'ACCEPTED' ? (float) $sc['appraisedValue'] : 0;
            $totalOrderPrice = max(0, $vehiclePrice - $allowance);

            $order = SalesOrder::firstOrCreate(
                ['order_number' => $sc['orderNumber']],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'sales_id' => $salesUser->id,
                    'offline_sales_id' => $salesUser->id,
                    'channel_source' => 'OFFLINE_WALKIN',
                    'vehicle_price' => $vehiclePrice,
                    'discount_applied' => 0,
                    'trade_in_allowance' => $allowance,
                    'booking_fee_credit' => 0,
                    'additional_costs' => 0,
                    'total_order_price' => $totalOrderPrice,
                    'total_paid_amount' => 0,
                    'outstanding_balance' => $totalOrderPrice,
                    'status' => 'CONFIRMED',
                    'order_date' => now()->subDays($sc['daysAgo']),
                ]
            );

            $record = TradeInRecord::firstOrCreate(
                ['sales_order_id' => $order->id],
                [
                    'vehicle_brand' => $sc['brand'],
                    'vehicle_model' => $sc['model'],
                    'manufacture_year' => $sc['year'],
                    'odometer_reading' => $sc['odo'],
                    'license_plate' => $sc['plate'],
                    'color' => $sc['color'],
                    'overall_condition' => $sc['condition'],
                    'inspection_report' => $sc['report'],
                    'appraised_value' => $sc['appraisedValue'],
                    'status' => $sc['status'],
                ]
            );

            if ($sc['status'] === 'ACCEPTED' && !$record->inbound_procurement_id && $sc['ticketNumber']) {
                $variantId = $procurementService->resolveOrCreateVariant([
                    'brand_name' => $sc['brand'],
                    'model_name' => $sc['model'],
                    'variant_name' => 'Standard',
                    'manufacture_year' => $sc['year'],
                    'target_selling_price' => round((float) $sc['appraisedValue'] * 1.15, -4),
                ]);

                $procurement = VehicleInboundProcurement::firstOrCreate(
                    ['ticket_number' => $sc['ticketNumber']],
                    [
                        'procurement_type' => 'USED_TRADE_IN',
                        'stage' => 'PRE_ADMIN_DRAFT',
                        'admin_status' => 'DRAFT',
                        'inspection_status' => 'PENDING',
                        'approval_status' => 'PENDING',
                        'has_discrepancy' => true,
                        'arrival_discrepancy_notes' => 'Unit Trade-In: lengkapi verifikasi VIN & nomor mesin fisik saat serah terima.',
                        'vendor_name' => $customer->full_name,
                        'vendor_contact_phone' => $customer->phone,
                        'scheduled_arrival_date' => now()->subDays($sc['daysAgo']),
                        'actual_arrival_date' => now()->subDays($sc['daysAgo']),
                        'variant_id' => $variantId,
                        'vin' => 'TI' . date('ymd') . strtoupper(substr(md5($record->id . $sc['plate']), 0, 8)),
                        'engine_number' => 'ENG-TI' . strtoupper(substr(md5($sc['plate']), 0, 6)),
                        'color' => $sc['color'],
                        'manufacture_year' => $sc['year'],
                        'plate_number' => $sc['plate'],
                        'condition_type' => 'USED_CERTIFIED',
                        'expected_odometer' => $sc['odo'],
                        'actual_odometer' => $sc['odo'],
                        'purchase_cost' => $sc['appraisedValue'],
                        'estimated_repair_cost' => 0,
                        'target_selling_price' => round((float) $sc['appraisedValue'] * 1.15, -4),
                        'bpkb_status' => 'IN_HAND',
                        'stnk_status' => 'ACTIVE',
                        'has_faktur_original' => true,
                        'has_form_a' => false,
                        'has_spare_key' => true,
                        'has_service_book' => true,
                        'office_staff_id' => $adminUser->id,
                        'trade_in_record_id' => $record->id,
                        'manager_notes' => "Unit bersumber dari tukar tambah SPK #{$order->order_number}.",
                    ]
                );

                $record->inbound_procurement_id = $procurement->id;
                $record->save();
            }
        }
    }
}
