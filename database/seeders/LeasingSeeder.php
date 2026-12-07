<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\FinancingApplication;
use App\Models\LeasingProvider;
use App\Models\Payment;
use App\Models\SalesOrder;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;

class LeasingSeeder extends Seeder
{
    public function run(): void
    {
        $providersData = [
            ['name' => 'BCA Finance', 'code' => 'BCAF', 'default_interest_rate' => 4.50, 'is_active' => true],
            ['name' => 'Mandiri Tunas Finance', 'code' => 'MTF', 'default_interest_rate' => 4.75, 'is_active' => true],
            ['name' => 'Maybank Finance', 'code' => 'MBF', 'default_interest_rate' => 4.85, 'is_active' => true],
            ['name' => 'CIMB Niaga Auto Finance', 'code' => 'CNAF', 'default_interest_rate' => 4.90, 'is_active' => true],
            ['name' => 'Adira Finance', 'code' => 'ADIRA', 'default_interest_rate' => 5.25, 'is_active' => true],
        ];

        $providers = [];
        foreach ($providersData as $pData) {
            $provider = LeasingProvider::firstOrCreate(
                ['name' => $pData['name']],
                $pData
            );
            $providers[$pData['code']] = $provider;
        }

        $customers = Customer::take(8)->get();
        $vehicles = Vehicle::take(8)->get();
        $salesUser = User::where('role', 'SALES')->first() ?? User::first();
        $financeUser = User::where('role', 'FINANCE_STAFF')->first() ?? User::where('role', 'ADMIN')->first();

        if ($customers->isEmpty() || $vehicles->isEmpty() || !$salesUser || !$financeUser) {
            $this->command?->warn('Data Customer, Vehicle, atau User belum lengkap untuk LeasingSeeder.');
            return;
        }

        $scenarios = [
            [
                'orderNumber' => 'SO-LSG-20261203-01',
                'providerCode' => 'BCAF',
                'price' => 630000000,
                'dpPercent' => 20,
                'tenor' => 36,
                'rate' => 4.50,
                'status' => 'DISBURSED',
                'notes' => 'PO-BCAF-2026-88101 cair ke giro PT AutoMobil.',
                'daysAgo' => 5,
            ],
            [
                'orderNumber' => 'SO-LSG-20261203-02',
                'providerCode' => 'MTF',
                'price' => 640000000,
                'dpPercent' => 25,
                'tenor' => 48,
                'rate' => 4.75,
                'status' => 'DISBURSED',
                'notes' => 'PO-MTF-2026-44102 dana pokok kliring lunas.',
                'daysAgo' => 0,
            ],
            [
                'orderNumber' => 'SO-LSG-20261203-03',
                'providerCode' => 'CNAF',
                'price' => 616800000,
                'dpPercent' => 20,
                'tenor' => 36,
                'rate' => 4.90,
                'status' => 'APPROVED',
                'notes' => 'PO-CNAF-2026-77301 terbit, menunggu jadwal kliring giro.',
                'daysAgo' => 2,
            ],
            [
                'orderNumber' => 'SO-LSG-20261203-04',
                'providerCode' => 'MBF',
                'price' => 895000000,
                'dpPercent' => 30,
                'tenor' => 60,
                'rate' => 4.85,
                'status' => 'APPROVED',
                'notes' => 'PO-MBF-2026-55912 disetujui komite kredit.',
                'daysAgo' => 1,
            ],
            [
                'orderNumber' => 'SO-LSG-20261203-05',
                'providerCode' => 'ADIRA',
                'price' => 420000000,
                'dpPercent' => 20,
                'tenor' => 24,
                'rate' => 5.25,
                'status' => 'SURVEY_IN_PROGRESS',
                'notes' => 'Surveyor Adira dijadwalkan verifikasi domisili nasabah.',
                'daysAgo' => 2,
            ],
            [
                'orderNumber' => 'SO-LSG-20261203-06',
                'providerCode' => 'BCAF',
                'price' => 510000000,
                'dpPercent' => 25,
                'tenor' => 36,
                'rate' => 4.50,
                'status' => 'SURVEY_IN_PROGRESS',
                'notes' => 'Verifikasi rekening koran 3 bulan terakhir sedang berjalan.',
                'daysAgo' => 1,
            ],
            [
                'orderNumber' => 'SO-LSG-20261203-07',
                'providerCode' => 'MTF',
                'price' => 380000000,
                'dpPercent' => 20,
                'tenor' => 12,
                'rate' => 4.75,
                'status' => 'SUBMITTED',
                'notes' => 'Berkas KTP, KK, NPWP, dan slip gaji lengkap diteruskan ke MTF.',
                'daysAgo' => 0,
            ],
            [
                'orderNumber' => 'SO-LSG-20261203-08',
                'providerCode' => 'ADIRA',
                'price' => 345000000,
                'dpPercent' => 15,
                'tenor' => 48,
                'rate' => 5.25,
                'status' => 'REJECTED',
                'notes' => 'Ditolak analis kredit: rasio DSR melebihi batas ketentuan. SPK tetap aktif untuk opsi tunai.',
                'daysAgo' => 3,
            ],
        ];

        foreach ($scenarios as $idx => $sc) {
            $customer = $customers[$idx % $customers->count()];
            $vehicle = $vehicles[$idx % $vehicles->count()];
            $provider = $providers[$sc['providerCode']];

            $totalPrice = (float) $sc['price'];
            $downPayment = round($totalPrice * ($sc['dpPercent'] / 100), 2);
            $financedAmount = $totalPrice - $downPayment;
            $tenor = (int) $sc['tenor'];
            $rate = (float) $sc['rate'];

            $totalInterest = round($financedAmount * ($rate / 100) * ($tenor / 12), 2);
            $monthlyCost = round(($financedAmount + $totalInterest) / $tenor, 2);

            $isDisbursed = $sc['status'] === 'DISBURSED';
            $orderStatus = $isDisbursed ? 'PAID' : 'PROCESSING_FINANCE';
            $paidAmount = $isDisbursed ? $totalPrice : $downPayment;
            $outstanding = max(0, $totalPrice - $paidAmount);

            $order = SalesOrder::firstOrCreate(
                ['order_number' => $sc['orderNumber']],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'sales_id' => $salesUser->id,
                    'offline_sales_id' => $salesUser->id,
                    'channel_source' => 'OFFLINE_WALKIN',
                    'vehicle_price' => $totalPrice,
                    'discount_applied' => 0,
                    'trade_in_allowance' => 0,
                    'booking_fee_credit' => 0,
                    'additional_costs' => 0,
                    'total_order_price' => $totalPrice,
                    'total_paid_amount' => $paidAmount,
                    'outstanding_balance' => $outstanding,
                    'status' => $orderStatus,
                    'commission_rate' => 1.0,
                    'commission_total' => round($totalPrice * 0.01, 2),
                    'commission_online_percent' => 0,
                    'commission_offline_percent' => 100,
                    'commission_online_amount' => 0,
                    'commission_offline_amount' => round($totalPrice * 0.01, 2),
                    'commission_status' => $isDisbursed ? 'ACCRUED' : 'PENDING',
                    'order_date' => now()->subDays($sc['daysAgo']),
                ]
            );

            $existingApp = FinancingApplication::where('sales_order_id', $order->id)->first();
            if (!$existingApp) {
                $app = FinancingApplication::create([
                    'sales_order_id' => $order->id,
                    'leasing_provider_id' => $provider->id,
                    'leasing_provider_name' => $provider->name,
                    'down_payment' => $downPayment,
                    'financed_amount' => $financedAmount,
                    'tenor_months' => $tenor,
                    'annual_interest_rate' => $rate,
                    'estimated_monthly_cost' => $monthlyCost,
                    'status' => $sc['status'],
                    'approval_notes' => $sc['notes'],
                ]);

                if ($sc['daysAgo'] > 0) {
                    $timestamp = now()->subDays($sc['daysAgo']);
                    $app->created_at = $timestamp;
                    $app->updated_at = $timestamp;
                    $app->save();
                }
            }

            // Ensure DP payment exists for consistency
            $dpPayNum = 'PAY-LSG-DP-' . str_pad((string) ($idx + 1), 2, '0', STR_PAD_LEFT);
            if (!Payment::where('payment_number', $dpPayNum)->exists()) {
                Payment::create([
                    'payment_number' => $dpPayNum,
                    'transaction_category' => 'SALES',
                    'sales_order_id' => $order->id,
                    'amount' => $downPayment,
                    'payment_type' => 'DOWN_PAYMENT',
                    'payment_method' => 'BANK_TRANSFER',
                    'reference_proof' => "TRF-DP-{$sc['orderNumber']}",
                    'status' => 'VERIFIED',
                    'paid_at' => now()->subDays($sc['daysAgo']),
                    'verified_by_id' => $financeUser->id,
                ]);
            }

            if ($isDisbursed) {
                $disbPayNum = 'PAY-LSG-CAIR-' . str_pad((string) ($idx + 1), 2, '0', STR_PAD_LEFT);
                if (!Payment::where('payment_number', $disbPayNum)->exists()) {
                    Payment::create([
                        'payment_number' => $disbPayNum,
                        'transaction_category' => 'SALES',
                        'sales_order_id' => $order->id,
                        'amount' => $financedAmount,
                        'payment_type' => 'SETTLEMENT',
                        'payment_method' => 'LEASING_DISBURSEMENT',
                        'reference_proof' => "Pencairan Giro {$provider->name} - PO Settled",
                        'status' => 'VERIFIED',
                        'paid_at' => now()->subDays($sc['daysAgo']),
                        'verified_by_id' => $financeUser->id,
                    ]);
                }
            }
        }
    }
}
