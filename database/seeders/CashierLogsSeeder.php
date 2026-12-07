<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Mechanic;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\SalesOrder;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\SparePartSale;
use App\Models\SparePartSaleItem;
use App\Models\TradeInRecord;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkOrder;
use Illuminate\Database\Seeder;

class CashierLogsSeeder extends Seeder
{
    /**
     * Seed 8 skenario lengkap Log Transaksi Kasir lintas divisi (Showroom Payment & Trade-In, Workshop, Sparepart OTC)
     * mencakup status aktif, nonaktif, terverifikasi, menunggu, ditolak, dan direfund.
     */
    public function run(): void
    {
        $customer = Customer::first();
        $vehicle = Vehicle::first();
        $salesUser = User::where('role', 'SALES')->first() ?? User::first();
        $financeUser = User::where('role', 'FINANCE_STAFF')->first() ?? User::where('role', 'ADMIN')->first();
        $mechanic = Mechanic::first();

        if (!$customer || !$vehicle || !$salesUser || !$financeUser) {
            $this->command?->warn('Data Customer, Vehicle, atau User belum tersedia untuk CashierLogsSeeder.');
            return;
        }

        // 1. Showroom Regular Payment (VERIFIED, Active)
        $soRegular = SalesOrder::updateOrCreate(
            ['order_number' => 'SPK-LOG-2026-001'],
            [
                'customer_id' => $customer->id,
                'vehicle_id' => $vehicle->id,
                'sales_id' => $salesUser->id,
                'offline_sales_id' => $salesUser->id,
                'channel_source' => 'OFFLINE_WALKIN',
                'vehicle_price' => 450000000,
                'discount_applied' => 0,
                'trade_in_allowance' => 0,
                'booking_fee_credit' => 0,
                'additional_costs' => 0,
                'total_order_price' => 450000000,
                'total_paid_amount' => 150000000,
                'outstanding_balance' => 300000000,
                'status' => 'CONFIRMED',
                'order_date' => now()->subDays(3),
            ]
        );

        Payment::updateOrCreate(
            ['payment_number' => 'PAY-LOG-20261203-01'],
            [
                'transaction_category' => 'SALES',
                'sales_order_id' => $soRegular->id,
                'amount' => 150000000,
                'payment_type' => 'DOWN_PAYMENT',
                'payment_method' => 'BANK_TRANSFER',
                'reference_proof' => 'TRF-BCA-LOG-001',
                'status' => 'VERIFIED',
                'is_active' => true,
                'paid_at' => now()->subDays(2),
                'verified_by_id' => $financeUser->id,
            ]
        );

        // 2. Showroom Trade-In Payment (VERIFIED, Active)
        $soTradeIn = SalesOrder::updateOrCreate(
            ['order_number' => 'SPK-LOG-2026-002'],
            [
                'customer_id' => $customer->id,
                'vehicle_id' => $vehicle->id,
                'sales_id' => $salesUser->id,
                'offline_sales_id' => $salesUser->id,
                'channel_source' => 'OFFLINE_WALKIN',
                'vehicle_price' => 630000000,
                'discount_applied' => 0,
                'trade_in_allowance' => 210000000,
                'booking_fee_credit' => 0,
                'additional_costs' => 0,
                'total_order_price' => 420000000,
                'total_paid_amount' => 420000000,
                'outstanding_balance' => 0,
                'status' => 'PAID',
                'order_date' => now()->subDays(2),
            ]
        );

        TradeInRecord::updateOrCreate(
            ['sales_order_id' => $soTradeIn->id],
            [
                'vehicle_brand' => 'Honda',
                'vehicle_model' => 'HR-V E CVT',
                'manufacture_year' => 2020,
                'odometer_reading' => 48500,
                'license_plate' => 'B 1928 TI',
                'vin' => 'MHRRU1850LP009911',
                'engine_number' => 'R18Z9009911',
                'color' => 'Crystal Black Pearl',
                'overall_condition' => 'GOOD',
                'appraised_value' => 210000000,
                'status' => 'ACCEPTED',
            ]
        );

        Payment::updateOrCreate(
            ['payment_number' => 'PAY-LOG-20261203-02'],
            [
                'transaction_category' => 'SALES',
                'sales_order_id' => $soTradeIn->id,
                'amount' => 420000000,
                'payment_type' => 'SETTLEMENT',
                'payment_method' => 'BANK_TRANSFER',
                'reference_proof' => 'TRF-BCA-LOG-TI-002',
                'status' => 'VERIFIED',
                'is_active' => true,
                'paid_at' => now()->subDay(),
                'verified_by_id' => $financeUser->id,
            ]
        );

        // 3. Showroom Payment (PENDING_VERIFICATION, Active)
        Payment::updateOrCreate(
            ['payment_number' => 'PAY-LOG-20261203-03'],
            [
                'transaction_category' => 'SALES',
                'sales_order_id' => $soRegular->id,
                'amount' => 25000000,
                'payment_type' => 'DOWN_PAYMENT',
                'payment_method' => 'BANK_TRANSFER',
                'reference_proof' => 'TRF-BCA-LOG-003',
                'status' => 'PENDING_VERIFICATION',
                'is_active' => true,
                'paid_at' => now()->subHours(5),
            ]
        );

        // 4. Showroom Payment (REFUNDED, Inactive / Nonaktif)
        $refundedShowroom = Payment::updateOrCreate(
            ['payment_number' => 'PAY-LOG-20261203-04'],
            [
                'transaction_category' => 'SALES',
                'sales_order_id' => $soRegular->id,
                'amount' => 15000000,
                'payment_type' => 'BOOKING_FEE',
                'payment_method' => 'BANK_TRANSFER',
                'reference_proof' => 'TRF-BCA-LOG-004',
                'status' => 'REFUNDED',
                'is_active' => false,
                'deactivated_at' => now()->subHours(4),
                'deactivated_reason' => 'Pelanggan mengganti skema pembiayaan ke leasing syariah.',
                'deactivated_by_id' => $financeUser->id,
                'paid_at' => now()->subDays(1),
                'verified_by_id' => $financeUser->id,
            ]
        );

        Refund::updateOrCreate(
            ['payment_id' => $refundedShowroom->id],
            [
                'refund_amount' => 15000000,
                'reason' => 'Pelanggan mengganti skema pembiayaan ke leasing syariah.',
                'reference_proof' => 'REF-BCA-LOG-004',
                'processed_by_id' => $financeUser->id,
                'is_processed' => true,
                'processed_at' => now()->subHours(4),
                'refunded_at' => now()->subHours(4),
            ]
        );

        // 5. Workshop Service (VERIFIED, Active)
        $woActive = WorkOrder::updateOrCreate(
            ['order_number' => 'WO-LOG-2026-001'],
            [
                'queue_number' => 'LOG-01',
                'intake_ticket_number' => 'TKT-LOG-01',
                'parking_bay_location' => 'Pit Servis #2',
                'service_type' => 'GENERAL_SERVICE_EXTERNAL',
                'customer_id' => $customer->id,
                'external_vehicle_name' => 'Toyota Innova Zenix 2024',
                'external_license_plate' => 'B 7711 LOG',
                'assigned_mechanic_id' => $financeUser->id,
                'mechanic_id' => $mechanic?->id,
                'current_mileage' => 20000,
                'customer_complaint' => 'Servis berkala 20.000 KM dan balancing.',
                'labor_cost' => 550000,
                'parts_cost' => 450000,
                'total_cost' => 1000000,
                'warranty_discount_amount' => 0,
                'invoice_number' => 'INV-LOG-2026-001',
                'payment_method' => 'QRIS',
                'payment_status' => 'PAID',
                'paid_at' => now()->subHours(3),
                'status' => 'COMPLETED',
                'scheduled_date' => now()->subDay(),
                'completed_at' => now()->subHours(3),
            ]
        );

        Payment::updateOrCreate(
            ['payment_number' => 'PAY-LOG-20261203-05'],
            [
                'transaction_category' => 'WORKSHOP',
                'work_order_id' => $woActive->id,
                'amount' => 1000000,
                'payment_type' => 'SERVICE_FEE',
                'payment_method' => 'QRIS',
                'reference_proof' => 'QRIS-LOG-5501',
                'status' => 'VERIFIED',
                'is_active' => true,
                'paid_at' => now()->subHours(3),
                'verified_by_id' => $financeUser->id,
            ]
        );

        // 6. Workshop Service (REFUNDED, Inactive)
        $woRefund = WorkOrder::updateOrCreate(
            ['order_number' => 'WO-LOG-2026-002'],
            [
                'queue_number' => 'LOG-02',
                'intake_ticket_number' => 'TKT-LOG-02',
                'parking_bay_location' => 'Pit Servis #3',
                'service_type' => 'GENERAL_SERVICE_EXTERNAL',
                'customer_id' => $customer->id,
                'external_vehicle_name' => 'Honda Civic RS 2023',
                'external_license_plate' => 'B 8822 LOG',
                'assigned_mechanic_id' => $financeUser->id,
                'mechanic_id' => $mechanic?->id,
                'current_mileage' => 15000,
                'customer_complaint' => 'Pengecekan sistem pendingin AC.',
                'labor_cost' => 400000,
                'parts_cost' => 0,
                'total_cost' => 400000,
                'warranty_discount_amount' => 0,
                'invoice_number' => 'INV-LOG-2026-002',
                'payment_status' => 'UNPAID',
                'status' => 'IN_PROGRESS',
                'scheduled_date' => now()->subDay(),
            ]
        );

        $refundedWorkshop = Payment::updateOrCreate(
            ['payment_number' => 'PAY-LOG-20261203-06'],
            [
                'transaction_category' => 'WORKSHOP',
                'work_order_id' => $woRefund->id,
                'amount' => 400000,
                'payment_type' => 'SERVICE_FEE',
                'payment_method' => 'CASH',
                'reference_proof' => 'CASH-LOG-006',
                'status' => 'REFUNDED',
                'is_active' => false,
                'deactivated_at' => now()->subHours(2),
                'deactivated_reason' => 'Garansi servis berlaku, biaya jasa dikembalikan penuh.',
                'deactivated_by_id' => $financeUser->id,
                'paid_at' => now()->subHours(6),
                'verified_by_id' => $financeUser->id,
            ]
        );

        Refund::updateOrCreate(
            ['payment_id' => $refundedWorkshop->id],
            [
                'refund_amount' => 400000,
                'reason' => 'Garansi servis berlaku, biaya jasa dikembalikan penuh.',
                'reference_proof' => 'REF-CASH-LOG-006',
                'processed_by_id' => $financeUser->id,
                'is_processed' => true,
                'processed_at' => now()->subHours(2),
                'refunded_at' => now()->subHours(2),
            ]
        );

        // 7 & 8. Spare Parts OTC (1 VERIFIED Active, 1 REJECTED Inactive)
        $category = SparePartCategory::first() ?? SparePartCategory::create([
            'name' => 'Umum',
            'description' => 'Suku cadang umum',
        ]);

        $part = SparePart::first() ?? SparePart::create([
            'part_number' => 'SP-LOG-001',
            'name' => 'Filter Oli OEM',
            'category_id' => $category->id,
            'stock_quantity' => 30,
            'min_stock_threshold' => 5,
            'unit_price' => 125000,
            'unit_of_measure' => 'PCS',
        ]);

        $saleActive = SparePartSale::updateOrCreate(
            ['receipt_number' => 'NT-LOG-20261203-01'],
            [
                'buyer_name' => 'Rizky Ramadhan',
                'buyer_phone' => '081288991122',
                'cashier_id' => $financeUser->id,
                'total_amount' => 250000,
                'payment_status' => 'PAID',
                'notes' => 'Seeder Log Transaksi OTC #01',
            ]
        );

        SparePartSaleItem::updateOrCreate(
            ['spare_part_sale_id' => $saleActive->id, 'spare_part_id' => $part->id],
            [
                'quantity' => 2,
                'unit_price' => 125000,
                'subtotal' => 250000,
            ]
        );

        Payment::updateOrCreate(
            ['payment_number' => 'PAY-LOG-20261203-07'],
            [
                'transaction_category' => 'SPARE_PARTS',
                'spare_part_sale_id' => $saleActive->id,
                'amount' => 250000,
                'cash_received' => 300000,
                'change_amount' => 50000,
                'payment_type' => 'SPARE_PART_SALE',
                'payment_method' => 'CASH',
                'reference_proof' => 'OTC-CASH-LOG-07',
                'status' => 'VERIFIED',
                'is_active' => true,
                'paid_at' => now()->subMinutes(40),
                'verified_by_id' => $financeUser->id,
            ]
        );

        $saleRejected = SparePartSale::updateOrCreate(
            ['receipt_number' => 'NT-LOG-20261203-02'],
            [
                'buyer_name' => 'Fajar Nugraha',
                'buyer_phone' => '081277665544',
                'cashier_id' => $financeUser->id,
                'total_amount' => 125000,
                'payment_status' => 'CANCELLED',
                'notes' => 'Seeder Log Transaksi OTC #02 (Ditolak/Nonaktif)',
            ]
        );

        SparePartSaleItem::updateOrCreate(
            ['spare_part_sale_id' => $saleRejected->id, 'spare_part_id' => $part->id],
            [
                'quantity' => 1,
                'unit_price' => 125000,
                'subtotal' => 125000,
            ]
        );

        Payment::updateOrCreate(
            ['payment_number' => 'PAY-LOG-20261203-08'],
            [
                'transaction_category' => 'SPARE_PARTS',
                'spare_part_sale_id' => $saleRejected->id,
                'amount' => 125000,
                'payment_type' => 'SPARE_PART_SALE',
                'payment_method' => 'DEBIT_CARD',
                'reference_proof' => 'EDC-DECLINED-08',
                'status' => 'REJECTED',
                'is_active' => false,
                'deactivated_at' => now()->subMinutes(25),
                'deactivated_reason' => 'Transaksi kartu debit gagal settlement di mesin EDC.',
                'deactivated_by_id' => $financeUser->id,
                'paid_at' => now()->subMinutes(30),
                'verified_by_id' => $financeUser->id,
            ]
        );

        $this->command?->info('CashierLogsSeeder: 8 skenario Log Transaksi Kasir (Aktif, Nonaktif, Trade-In, Workshop, OTC) berhasil di-seed.');
    }
}
