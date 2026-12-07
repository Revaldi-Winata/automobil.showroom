<?php

namespace Database\Seeders;

use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\SparePartStockHistory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class SparePartSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Kategori Suku Cadang
        $categories = [
            'Engine & Lubricants' => [
                'name' => 'Engine & Lubricants',
                'description' => 'Pelumas mesin sintetik, oli transmisi, dan cairan pendingin mesin',
            ],
            'Braking System' => [
                'name' => 'Braking System',
                'description' => 'Kampas rem cakram, piringan rem rotor, dan minyak rem performa tinggi',
            ],
            'Electrical & Ignition' => [
                'name' => 'Electrical & Ignition',
                'description' => 'Busi iridium, aki maintenance-free, sekring, dan koil pengapian',
            ],
            'Filters & Intakes' => [
                'name' => 'Filters & Intakes',
                'description' => 'Filter oli mesin, filter udara mesin, dan filter kabin AC anti-bakteri',
            ],
            'Suspension & Steering' => [
                'name' => 'Suspension & Steering',
                'description' => 'Shock absorber gas, bushing arm, tie rod end, dan stabilizer link',
            ],
        ];

        $catModels = [];
        foreach ($categories as $key => $data) {
            $catModels[$key] = SparePartCategory::firstOrCreate(
                ['name' => $data['name']],
                ['description' => $data['description']]
            );
        }

        // 2. Daftar 10 Suku Cadang
        $partsData = [
            [
                'part_number' => '04152-YZZA6',
                'name' => 'Toyota Genuine Oil Filter Element',
                'category' => 'Filters & Intakes',
                'stock_quantity' => 45,
                'min_stock_threshold' => 10,
                'unit_price' => 85000,
                'unit_of_measure' => 'PCS',
            ],
            [
                'part_number' => '08880-83389',
                'name' => 'Toyota Motor Oil 5W-30 Full Synthetic (4L)',
                'category' => 'Engine & Lubricants',
                'stock_quantity' => 28,
                'min_stock_threshold' => 8,
                'unit_price' => 385000,
                'unit_of_measure' => 'BOTTLE',
            ],
            [
                'part_number' => '04465-0K340',
                'name' => 'Front Brake Pad Kit (Fortuner/Innova)',
                'category' => 'Braking System',
                'stock_quantity' => 4,
                'min_stock_threshold' => 5,
                'unit_price' => 750000,
                'unit_of_measure' => 'SET',
            ],
            [
                'part_number' => '90919-01275',
                'name' => 'Iridium Tough Spark Plug SC20HR11',
                'category' => 'Electrical & Ignition',
                'stock_quantity' => 52,
                'min_stock_threshold' => 12,
                'unit_price' => 125000,
                'unit_of_measure' => 'PCS',
            ],
            [
                'part_number' => '17801-0Y040',
                'name' => 'Engine Air Cleaner Filter Element',
                'category' => 'Filters & Intakes',
                'stock_quantity' => 2,
                'min_stock_threshold' => 6,
                'unit_price' => 145000,
                'unit_of_measure' => 'PCS',
            ],
            [
                'part_number' => '87139-30040',
                'name' => 'Premium Cabin AC Carbon Filter',
                'category' => 'Filters & Intakes',
                'stock_quantity' => 18,
                'min_stock_threshold' => 5,
                'unit_price' => 175000,
                'unit_of_measure' => 'PCS',
            ],
            [
                'part_number' => '08823-80004',
                'name' => 'Brake Fluid High Boiling Point DOT 4 (354ml)',
                'category' => 'Braking System',
                'stock_quantity' => 1,
                'min_stock_threshold' => 8,
                'unit_price' => 55000,
                'unit_of_measure' => 'BOTTLE',
            ],
            [
                'part_number' => '48510-09S80',
                'name' => 'Front Shock Absorber Gas Type LH/RH',
                'category' => 'Suspension & Steering',
                'stock_quantity' => 8,
                'min_stock_threshold' => 4,
                'unit_price' => 920000,
                'unit_of_measure' => 'PCS',
            ],
            [
                'part_number' => '13568-09131',
                'name' => 'Timing Belt Reinforced High Durability',
                'category' => 'Engine & Lubricants',
                'stock_quantity' => 0,
                'min_stock_threshold' => 3,
                'unit_price' => 450000,
                'unit_of_measure' => 'PCS',
            ],
            [
                'part_number' => '45046-09251',
                'name' => 'Tie Rod End Outer Heavy Duty Set',
                'category' => 'Suspension & Steering',
                'stock_quantity' => 12,
                'min_stock_threshold' => 4,
                'unit_price' => 340000,
                'unit_of_measure' => 'SET',
            ],
        ];

        $now = Carbon::now();

        foreach ($partsData as $data) {
            $cat = $catModels[$data['category']];
            $part = SparePart::updateOrCreate(
                ['part_number' => $data['part_number']],
                [
                    'name' => $data['name'],
                    'category_id' => $cat->id,
                    'stock_quantity' => $data['stock_quantity'],
                    'min_stock_threshold' => $data['min_stock_threshold'],
                    'unit_price' => $data['unit_price'],
                    'unit_of_measure' => $data['unit_of_measure'],
                ]
            );

            // Jika belum ada history untuk part ini, buatkan history realistis
            if (SparePartStockHistory::where('spare_part_id', $part->id)->count() === 0) {
                // Mutasi 1: Stok awal
                $initialQty = max(10, $data['stock_quantity'] + 15);
                SparePartStockHistory::create([
                    'spare_part_id' => $part->id,
                    'type' => 'RESTOCK',
                    'quantity_delta' => $initialQty,
                    'balance_after' => $initialQty,
                    'reference_note' => 'Surat Jalan Supplier #SJ-88019 PT Astra Otoparts',
                    'created_at' => $now->copy()->subDays(14),
                ]);

                // Mutasi 2: Pemakaian SPK Bengkel
                $spkUsage = 8;
                $balanceAfterSpk = $initialQty - $spkUsage;
                SparePartStockHistory::create([
                    'spare_part_id' => $part->id,
                    'type' => 'CONSUMPTION_WORK_ORDER',
                    'quantity_delta' => -$spkUsage,
                    'balance_after' => $balanceAfterSpk,
                    'reference_note' => 'Pemakaian Servis Berkala SPK #WO-' . mt_rand(1000, 9999),
                    'created_at' => $now->copy()->subDays(7),
                ]);

                // Mutasi 3: Penjualan Langsung Kasir (OTC Sale)
                $otcSale = 4;
                $balanceAfterOtc = $balanceAfterSpk - $otcSale;
                SparePartStockHistory::create([
                    'spare_part_id' => $part->id,
                    'type' => 'OTC_SALE',
                    'quantity_delta' => -$otcSale,
                    'balance_after' => $balanceAfterOtc,
                    'reference_note' => 'Kasir Sparepart #NT-202611-00' . mt_rand(10, 99) . ' • Pembeli Umum',
                    'created_at' => $now->copy()->subDays(3),
                ]);

                // Mutasi 4: Penyesuaian ke saldo aktual
                $diff = $data['stock_quantity'] - $balanceAfterOtc;
                if ($diff !== 0) {
                    SparePartStockHistory::create([
                        'spare_part_id' => $part->id,
                        'type' => $diff > 0 ? 'RESTOCK' : 'CORRECTION_MANUAL',
                        'quantity_delta' => $diff,
                        'balance_after' => $data['stock_quantity'],
                        'reference_note' => $diff > 0 ? 'Penerimaan tambahan supplier' : 'Penyesuaian fisik opname rak gudang',
                        'created_at' => $now->copy()->subHours(mt_rand(2, 24)),
                    ]);
                }
            }
        }
    }
}
