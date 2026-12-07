<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleInboundProcurement;
use App\Models\VehicleInspectionOrder;
use App\Models\VehicleVariant;
use Illuminate\Database\Seeder;

class InventoryShowroomSeeder extends Seeder
{
    /**
     * Seed 6 procurements (with inspection orders) and 6 showroom vehicles.
     */
    public function run(): void
    {
        $staff = User::where('role', 'INVENTORY_STAFF')->first() ?? User::first();
        $inspector = User::where('role', 'WORKSHOP_STAFF')->first() ?? $staff;
        $manager = User::where('role', 'MANAGEMENT')->first() ?? User::where('role', 'ADMIN')->first() ?? $staff;
        $variants = VehicleVariant::take(6)->get();

        if (! $staff || $variants->isEmpty()) {
            return;
        }

        $dateStr = now()->format('Y-m');

        $procurements = [
            [
                'ticket_number' => "PROC-{$dateStr}-0001",
                'procurement_type' => 'BRAND_NEW_FACTORY',
                'condition_type' => 'BRAND_NEW',
                'vendor_name' => 'PT Toyota Astra Motor',
                'vin' => 'MHFSEED2026000001',
                'engine_number' => '2NR-SEED001',
                'plate_number' => null,
                'color' => 'Attitude Black',
                'manufacture_year' => 2026,
                'expected_odometer' => 15,
                'actual_odometer' => 15,
                'purchase_cost' => 310000000,
                'target_selling_price' => 345000000,
                'admin_status' => 'COMPLETE',
                'inspection_status' => 'COMPLETED',
                'approval_status' => 'PENDING',
                'payment_status' => 'PAID',
                'stage' => 'PENDING_APPROVAL',
                'grade' => 'GRADE_A',
            ],
            [
                'ticket_number' => "PROC-{$dateStr}-0002",
                'procurement_type' => 'USED_DIRECT_BUY',
                'condition_type' => 'USED_CERTIFIED',
                'vendor_name' => 'Bpk. Hendra Wijaya',
                'vin' => 'MHFSEED2026000002',
                'engine_number' => '1TR-SEED002',
                'plate_number' => 'B 1420 KJL',
                'color' => 'Silver Metallic',
                'manufacture_year' => 2023,
                'expected_odometer' => 28500,
                'actual_odometer' => 28500,
                'purchase_cost' => 245000000,
                'target_selling_price' => 280000000,
                'admin_status' => 'COMPLETE',
                'inspection_status' => 'COMPLETED',
                'approval_status' => 'PENDING',
                'payment_status' => 'DP_PAID',
                'stage' => 'PENDING_APPROVAL',
                'grade' => 'GRADE_B',
            ],
            [
                'ticket_number' => "PROC-{$dateStr}-0003",
                'procurement_type' => 'CONSIGNMENT',
                'condition_type' => 'USED_CERTIFIED',
                'vendor_name' => 'Ibu Ratna Sari',
                'vin' => 'MHFSEED2026000003',
                'engine_number' => 'L15Z-SEED003',
                'plate_number' => 'B 8812 MNO',
                'color' => 'Platinum White Pearl',
                'manufacture_year' => 2022,
                'expected_odometer' => 34000,
                'actual_odometer' => null,
                'purchase_cost' => 0,
                'target_selling_price' => 265000000,
                'admin_status' => 'DRAFT',
                'inspection_status' => 'PENDING',
                'approval_status' => 'PENDING',
                'payment_status' => 'CONSIGNMENT_PAY_ON_SOLD',
                'stage' => 'PRE_ADMIN_DRAFT',
                'grade' => null,
            ],
            [
                'ticket_number' => "PROC-{$dateStr}-0004",
                'procurement_type' => 'USED_TRADE_IN',
                'condition_type' => 'USED_CERTIFIED',
                'vendor_name' => 'Bpk. Andi Pratama',
                'vin' => 'MHFSEED2026000004',
                'engine_number' => '4N15-SEED004',
                'plate_number' => 'D 1998 ABC',
                'color' => 'Graphite Gray',
                'manufacture_year' => 2021,
                'expected_odometer' => 52000,
                'actual_odometer' => 52800,
                'purchase_cost' => 360000000,
                'target_selling_price' => 410000000,
                'admin_status' => 'COMPLETE',
                'inspection_status' => 'COMPLETED',
                'approval_status' => 'PENDING',
                'payment_status' => 'SETTLED_VIA_TRADE_IN',
                'stage' => 'INSPECTION_COMPLETE',
                'has_discrepancy' => true,
                'arrival_discrepancy_notes' => 'Selisih odometer +800 km saat unit tiba.',
                'grade' => 'GRADE_C',
            ],
            [
                'ticket_number' => "PROC-{$dateStr}-0005",
                'procurement_type' => 'USED_DIRECT_BUY',
                'condition_type' => 'USED_CERTIFIED',
                'vendor_name' => 'CV Mobil Nusantara',
                'vin' => 'MHFSEED2026000005',
                'engine_number' => 'K15B-SEED005',
                'plate_number' => 'B 5521 PQR',
                'color' => 'Pearl White',
                'manufacture_year' => 2024,
                'expected_odometer' => 12000,
                'actual_odometer' => null,
                'purchase_cost' => 210000000,
                'target_selling_price' => 238000000,
                'admin_status' => 'COMPLETE',
                'inspection_status' => 'PENDING',
                'approval_status' => 'PENDING',
                'payment_status' => 'UNPAID',
                'stage' => 'PRE_ADMIN_VERIFIED',
                'grade' => null,
            ],
            [
                'ticket_number' => "PROC-{$dateStr}-0006",
                'procurement_type' => 'USED_DIRECT_BUY',
                'condition_type' => 'USED_CERTIFIED',
                'vendor_name' => 'Bpk. Doni Kusuma',
                'vin' => 'MHFSEED2026000006',
                'engine_number' => 'R18A-SEED006',
                'plate_number' => 'B 7741 STU',
                'color' => 'Crystal Black',
                'manufacture_year' => 2020,
                'expected_odometer' => 68000,
                'actual_odometer' => 68000,
                'purchase_cost' => 190000000,
                'target_selling_price' => 220000000,
                'admin_status' => 'COMPLETE',
                'inspection_status' => 'COMPLETED',
                'approval_status' => 'REJECTED',
                'payment_status' => 'UNPAID',
                'stage' => 'REJECTED',
                'rejection_reason' => 'Indikasi bekas banjir pada area bawah dashboard.',
                'grade' => 'GRADE_D',
            ],
        ];

        foreach ($procurements as $idx => $p) {
            $grade = $p['grade'];
            unset($p['grade']);

            $variant = $variants[$idx % $variants->count()];
            $record = VehicleInboundProcurement::updateOrCreate(
                ['ticket_number' => $p['ticket_number']],
                array_merge($p, [
                    'variant_id' => $variant->id,
                    'office_staff_id' => $staff->id,
                    'manager_approver_id' => $p['approval_status'] !== 'PENDING' ? $manager->id : null,
                    'manager_decision_date' => $p['approval_status'] !== 'PENDING' ? now()->subDay() : null,
                    'scheduled_arrival_date' => now()->addDays($idx)->toDateString(),
                    'bpkb_status' => 'IN_HAND',
                    'stnk_status' => 'ACTIVE',
                ])
            );

            if ($grade !== null) {
                VehicleInspectionOrder::updateOrCreate(
                    ['procurement_id' => $record->id],
                    [
                        'inspector_id' => $inspector->id,
                        'overall_grade' => $grade,
                        'is_accident_free' => $grade !== 'GRADE_D',
                        'is_flood_free' => $grade !== 'GRADE_D',
                        'general_notes' => "Hasil inspeksi seeder ({$grade}).",
                        'completed_at' => now()->subHours(6),
                    ]
                );
            }
        }

        $vehicles = [
            ['vin' => 'VEHSEED2026000001', 'engine_number' => 'ENG-V001', 'plate_number' => 'B 1001 VHC', 'color' => 'Putih Mutiara', 'manufacture_year' => 2025, 'odometer' => 50, 'price' => 365000000, 'status' => 'AVAILABLE', 'condition_type' => 'BRAND_NEW', 'ownership_type' => 'DEALER_OWNED', 'plate_policy' => 'ODD'],
            ['vin' => 'VEHSEED2026000002', 'engine_number' => 'ENG-V002', 'plate_number' => 'B 1002 VHC', 'color' => 'Hitam Metalik', 'manufacture_year' => 2024, 'odometer' => 11200, 'price' => 295000000, 'status' => 'AVAILABLE', 'condition_type' => 'USED_CERTIFIED', 'ownership_type' => 'DEALER_OWNED', 'plate_policy' => 'EVEN'],
            ['vin' => 'VEHSEED2026000003', 'engine_number' => 'ENG-V003', 'plate_number' => 'B 1003 VHC', 'color' => 'Abu-abu Metalik', 'manufacture_year' => 2023, 'odometer' => 21500, 'price' => 420000000, 'status' => 'RESERVED', 'condition_type' => 'USED_CERTIFIED', 'ownership_type' => 'CONSIGNMENT', 'plate_policy' => 'ODD'],
            ['vin' => 'VEHSEED2026000004', 'engine_number' => 'ENG-V004', 'plate_number' => 'B 1004 VHC', 'color' => 'Merah Metalik', 'manufacture_year' => 2023, 'odometer' => 18400, 'price' => 315000000, 'status' => 'AVAILABLE', 'condition_type' => 'USED_CERTIFIED', 'ownership_type' => 'TRADE_IN', 'plate_policy' => 'EVEN'],
            ['vin' => 'VEHSEED2026000005', 'engine_number' => 'ENG-V005', 'plate_number' => 'B 1005 VHC', 'color' => 'Silver', 'manufacture_year' => 2022, 'odometer' => 39000, 'price' => 255000000, 'status' => 'SOLD', 'condition_type' => 'USED_CERTIFIED', 'ownership_type' => 'DEALER_OWNED', 'plate_policy' => 'ODD'],
            ['vin' => 'VEHSEED2026000006', 'engine_number' => 'ENG-V006', 'plate_number' => 'B 1006 VHC', 'color' => 'Biru Tua', 'manufacture_year' => 2025, 'odometer' => 25, 'price' => 540000000, 'status' => 'AVAILABLE', 'condition_type' => 'BRAND_NEW', 'ownership_type' => 'DEALER_OWNED', 'plate_policy' => 'EVEN'],
        ];

        foreach ($vehicles as $idx => $v) {
            $variant = $variants[$idx % $variants->count()];
            Vehicle::updateOrCreate(
                ['vin' => $v['vin']],
                array_merge($v, [
                    'variant_id' => $variant->id,
                    'is_trade_in_stock' => $v['ownership_type'] === 'TRADE_IN',
                    'bpkb_status' => 'IN_HAND',
                    'stnk_status' => 'ACTIVE',
                    'yard_slot_location' => 'Hall Utama - Slot A' . ($idx + 1),
                    'purchase_cost' => (int) ($v['price'] * 0.88),
                ])
            );
        }
    }
}
