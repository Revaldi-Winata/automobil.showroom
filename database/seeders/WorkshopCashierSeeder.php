<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Mechanic;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\SparePartSale;
use App\Models\SparePartSaleItem;
use App\Models\SparePartStockHistory;
use App\Models\User;
use App\Models\WorkOrder;
use App\Models\WorkOrderPart;
use Illuminate\Database\Seeder;

class WorkshopCashierSeeder extends Seeder
{
    public function run(): void
    {
        $customers = Customer::take(5)->get();
        if ($customers->isEmpty()) {
            $customers = collect([
                Customer::create([
                    'full_name' => 'Budi Santoso',
                    'phone' => '081234567891',
                    'email' => 'budi.santoso@automobil.com',
                    'address' => 'Jl. Kemang Raya No. 12, Jakarta Selatan',
                ]),
            ]);
        }

        $mechanic = Mechanic::first() ?? Mechanic::create([
            'code' => 'MCH-KW-01',
            'name' => 'Agus Pratama',
            'phone' => '081234560101',
            'specialization' => 'Master Engine & Transmisi',
            'status' => 'AVAILABLE',
        ]);

        $financeUser = User::where('role', 'FINANCE_STAFF')->first()
            ?? User::where('role', 'ADMIN')->first()
            ?? User::first();

        if (!$financeUser) {
            $this->command?->warn('User Finance/Admin belum tersedia untuk WorkshopCashierSeeder.');
            return;
        }

        $category = SparePartCategory::first() ?? SparePartCategory::create([
            'name' => 'Oli & Pelumas',
            'description' => 'Pelumas mesin dan transmisi resmi',
        ]);

        $parts = SparePart::where('stock_quantity', '>=', 10)->take(4)->get();
        if ($parts->count() < 2) {
            $parts = collect([
                SparePart::firstOrCreate(
                    ['part_number' => 'SP-KW-OIL-01'],
                    [
                        'name' => 'Oli Mesin Full Synthetic 5W-30 (4L)',
                        'category_id' => $category->id,
                        'stock_quantity' => 40,
                        'min_stock_threshold' => 5,
                        'unit_price' => 450000,
                        'unit_of_measure' => 'GALON',
                    ]
                ),
                SparePart::firstOrCreate(
                    ['part_number' => 'SP-KW-FLT-02'],
                    [
                        'name' => 'Filter Oli Mesin OEM',
                        'category_id' => $category->id,
                        'stock_quantity' => 50,
                        'min_stock_threshold' => 10,
                        'unit_price' => 85000,
                        'unit_of_measure' => 'PCS',
                    ]
                ),
            ]);
        }

        // 5 Skenario Tagihan Servis Bengkel (WORKSHOP)
        $workshopScenarios = [
            [
                'order_number' => 'WO-KW-2026-001',
                'invoice_number' => 'INV-KW-2026-001',
                'queue_number' => 'KW-01',
                'vehicle_name' => 'Honda CR-V Turbo 2022',
                'plate' => 'B 1842 KWL',
                'complaint' => 'Servis berkala 30.000 KM dan penggantian oli mesin.',
                'labor_cost' => 350000,
                'parts_qty' => 1,
                'payment_number' => 'PAY-KW-20261203-01',
                'method' => 'CASH',
                'status' => 'PENDING_VERIFICATION',
                'cash_received' => null,
                'ref' => null,
            ],
            [
                'order_number' => 'WO-KW-2026-002',
                'invoice_number' => 'INV-KW-2026-002',
                'queue_number' => 'KW-02',
                'vehicle_name' => 'Toyota Innova Zenix 2023',
                'plate' => 'B 2190 KWM',
                'complaint' => 'Pengecekan sistem rem dan ganti filter oli.',
                'labor_cost' => 450000,
                'parts_qty' => 2,
                'payment_number' => 'PAY-KW-20261203-02',
                'method' => 'BANK_TRANSFER',
                'status' => 'PENDING_VERIFICATION',
                'cash_received' => null,
                'ref' => null,
            ],
            [
                'order_number' => 'WO-KW-2026-003',
                'invoice_number' => 'INV-KW-2026-003',
                'queue_number' => 'KW-03',
                'vehicle_name' => 'Mitsubishi Pajero Sport 2021',
                'plate' => 'B 8821 KWN',
                'complaint' => 'Tune up mesin diesel dan kuras oli.',
                'labor_cost' => 500000,
                'parts_qty' => 1,
                'payment_number' => 'PAY-KW-20261203-03',
                'method' => 'QRIS',
                'status' => 'VERIFIED',
                'cash_received' => null,
                'ref' => 'QRIS-KW-881203',
            ],
            [
                'order_number' => 'WO-KW-2026-004',
                'invoice_number' => 'INV-KW-2026-004',
                'queue_number' => 'KW-04',
                'vehicle_name' => 'Suzuki XL7 Alpha 2023',
                'plate' => 'B 4412 KWO',
                'complaint' => 'Servis AC dan penggantian komponen.',
                'labor_cost' => 300000,
                'parts_qty' => 1,
                'payment_number' => 'PAY-KW-20261203-04',
                'method' => 'CASH',
                'status' => 'REJECTED',
                'cash_received' => null,
                'ref' => 'Nominal tidak sesuai nota fisik',
            ],
            [
                'order_number' => 'WO-KW-2026-005',
                'invoice_number' => 'INV-KW-2026-005',
                'queue_number' => 'KW-05',
                'vehicle_name' => 'Mazda CX-5 Elite 2022',
                'plate' => 'B 9012 KWP',
                'complaint' => 'Overhaul ringan dan kalibrasi sensor.',
                'labor_cost' => 600000,
                'parts_qty' => 1,
                'payment_number' => 'PAY-KW-20261203-05',
                'method' => 'BANK_TRANSFER',
                'status' => 'REFUNDED',
                'cash_received' => null,
                'ref' => 'TRF-BCA-KW-005',
            ],
        ];

        foreach ($workshopScenarios as $idx => $s) {
            $customer = $customers[$idx % $customers->count()];
            $part = $parts[$idx % $parts->count()];
            $partsSubtotal = (float) $part->unit_price * $s['parts_qty'];
            $totalCost = (float) $s['labor_cost'] + $partsSubtotal;

            $woStatus = $s['status'] === 'VERIFIED' ? 'COMPLETED' : 'IN_PROGRESS';
            $woPaymentStatus = $s['status'] === 'VERIFIED' ? 'PAID' : 'UNPAID';

            $wo = WorkOrder::updateOrCreate(
                ['order_number' => $s['order_number']],
                [
                    'queue_number' => $s['queue_number'],
                    'intake_ticket_number' => 'TKT-' . $s['queue_number'],
                    'parking_bay_location' => 'Pit Servis #' . ($idx + 1),
                    'service_type' => 'GENERAL_SERVICE_EXTERNAL',
                    'customer_id' => $customer->id,
                    'external_vehicle_name' => $s['vehicle_name'],
                    'external_license_plate' => $s['plate'],
                    'assigned_mechanic_id' => $financeUser->id,
                    'mechanic_id' => $mechanic->id,
                    'current_mileage' => 25000 + ($idx * 5000),
                    'customer_complaint' => $s['complaint'],
                    'labor_cost' => $s['labor_cost'],
                    'parts_cost' => $partsSubtotal,
                    'total_cost' => $totalCost,
                    'warranty_discount_amount' => 0,
                    'invoice_number' => $s['invoice_number'],
                    'payment_method' => $s['status'] === 'VERIFIED' ? $s['method'] : null,
                    'payment_status' => $woPaymentStatus,
                    'paid_at' => $s['status'] === 'VERIFIED' ? now()->subHours($idx + 1) : null,
                    'status' => $woStatus,
                    'scheduled_date' => now()->subDays(1),
                    'completed_at' => $s['status'] === 'VERIFIED' ? now()->subHours($idx + 1) : null,
                ]
            );

            WorkOrderPart::updateOrCreate(
                ['work_order_id' => $wo->id, 'spare_part_id' => $part->id],
                [
                    'quantity' => $s['parts_qty'],
                    'unit_price' => $part->unit_price,
                    'subtotal' => $partsSubtotal,
                ]
            );

            $payment = Payment::updateOrCreate(
                ['payment_number' => $s['payment_number']],
                [
                    'transaction_category' => 'WORKSHOP',
                    'work_order_id' => $wo->id,
                    'amount' => $totalCost,
                    'cash_received' => $s['status'] === 'VERIFIED' ? $totalCost : $s['cash_received'],
                    'change_amount' => $s['status'] === 'VERIFIED' ? 0 : null,
                    'payment_type' => 'SERVICE_FEE',
                    'payment_method' => $s['method'],
                    'reference_proof' => $s['ref'],
                    'status' => $s['status'],
                    'paid_at' => $s['status'] === 'VERIFIED' || $s['status'] === 'REFUNDED' ? now()->subHours($idx + 1) : now(),
                    'verified_by_id' => $s['status'] !== 'PENDING_VERIFICATION' ? $financeUser->id : null,
                ]
            );

            if ($s['status'] === 'REFUNDED') {
                Refund::updateOrCreate(
                    ['payment_id' => $payment->id],
                    [
                        'refund_amount' => $totalCost,
                        'reason' => 'Pembatalan pengerjaan oleh pelanggan sebelum part terpasang.',
                        'reference_proof' => 'REF-BCA-KW-005',
                        'processed_by_id' => $financeUser->id,
                        'is_processed' => true,
                        'processed_at' => now()->subMinutes(45),
                        'refunded_at' => now()->subMinutes(45),
                    ]
                );
            }
        }

        // 3 Skenario Penjualan Sparepart OTC (SPARE_PARTS)
        $otcScenarios = [
            [
                'receipt_number' => 'NT-KW-20261203-01',
                'payment_number' => 'PAY-KW-OTC-20261203-01',
                'buyer_name' => 'Andi Wijaya',
                'buyer_phone' => '081299887701',
                'method' => 'CASH',
                'qty' => 2,
                'paid_extra' => 50000,
                'ref' => 'Nota Kasir-Front OTC #01',
            ],
            [
                'receipt_number' => 'NT-KW-20261203-02',
                'payment_number' => 'PAY-KW-OTC-20261203-02',
                'buyer_name' => 'Dewi Lestari',
                'buyer_phone' => '081299887702',
                'method' => 'QRIS',
                'qty' => 1,
                'paid_extra' => 0,
                'ref' => 'QRIS-OTC-7721',
            ],
            [
                'receipt_number' => 'NT-KW-20261203-03',
                'payment_number' => 'PAY-KW-OTC-20261203-03',
                'buyer_name' => 'Pelanggan Umum',
                'buyer_phone' => null,
                'method' => 'BANK_TRANSFER',
                'qty' => 3,
                'paid_extra' => 0,
                'ref' => 'TRF-BCA-OTC-9903',
            ],
        ];

        foreach ($otcScenarios as $idx => $otc) {
            $part = $parts[$idx % $parts->count()];
            $totalAmount = (float) $part->unit_price * $otc['qty'];
            $paidAmount = $totalAmount + $otc['paid_extra'];

            $sale = SparePartSale::updateOrCreate(
                ['receipt_number' => $otc['receipt_number']],
                [
                    'buyer_name' => $otc['buyer_name'],
                    'buyer_phone' => $otc['buyer_phone'],
                    'cashier_id' => $financeUser->id,
                    'total_amount' => $totalAmount,
                    'payment_status' => 'PAID',
                    'notes' => 'Seeder Kasir Workshop (Nota OTC Kasir-Front)',
                ]
            );

            SparePartSaleItem::updateOrCreate(
                ['spare_part_sale_id' => $sale->id, 'spare_part_id' => $part->id],
                [
                    'quantity' => $otc['qty'],
                    'unit_price' => $part->unit_price,
                    'subtotal' => $totalAmount,
                ]
            );

            Payment::updateOrCreate(
                ['payment_number' => $otc['payment_number']],
                [
                    'transaction_category' => 'SPARE_PARTS',
                    'spare_part_sale_id' => $sale->id,
                    'amount' => $totalAmount,
                    'cash_received' => $paidAmount,
                    'change_amount' => $otc['paid_extra'],
                    'payment_type' => 'SPARE_PART_SALE',
                    'payment_method' => $otc['method'],
                    'reference_proof' => $otc['ref'],
                    'status' => 'VERIFIED',
                    'paid_at' => now()->subMinutes(20 + ($idx * 15)),
                    'verified_by_id' => $financeUser->id,
                ]
            );

            SparePartStockHistory::firstOrCreate(
                ['reference_note' => "Seeder Kasir Workshop #{$otc['receipt_number']}"],
                [
                    'spare_part_id' => $part->id,
                    'type' => 'OTC_SALE',
                    'quantity_delta' => -$otc['qty'],
                    'balance_after' => max(0, $part->stock_quantity - $otc['qty']),
                    'created_at' => now()->subMinutes(20 + ($idx * 15)),
                ]
            );
        }
    }
}
