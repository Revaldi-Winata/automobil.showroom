<?php

namespace Database\Seeders;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\SalesOrder;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;

class SalesOrderSeeder extends Seeder
{
    public function run(): void
    {
        $customers = Customer::take(8)->get();
        $vehicles = Vehicle::take(8)->get();
        $salesUsers = User::whereIn('role', ['SALES', 'SALES_MANAGER', 'ADMIN'])->get();

        if ($customers->isEmpty() || $vehicles->isEmpty() || $salesUsers->isEmpty()) {
            $this->command?->warn('Tidak cukup data Customer, Vehicle, atau Sales User untuk SalesOrderSeeder.');
            return;
        }

        $samples = [
            [
                'status' => 'CONFIRMED',
                'discount' => 5000000,
                'tradeIn' => 0,
                'bookingFee' => 10000000,
                'additionalCosts' => 2500000,
                'paidExtra' => 0,
                'channel' => 'OFFLINE_WALKIN',
                'daysAgo' => 1,
            ],
            [
                'status' => 'PROCESSING_FINANCE',
                'discount' => 3000000,
                'tradeIn' => 45000000,
                'bookingFee' => 5000000,
                'additionalCosts' => 1500000,
                'paidExtra' => 50000000,
                'channel' => 'ONLINE_INQUIRY',
                'daysAgo' => 2,
            ],
            [
                'status' => 'PAID',
                'discount' => 10000000,
                'tradeIn' => 0,
                'bookingFee' => 15000000,
                'additionalCosts' => 3500000,
                'paidExtra' => null, // full paid
                'channel' => 'OFFLINE_WALKIN',
                'daysAgo' => 3,
            ],
            [
                'status' => 'DELIVERED',
                'discount' => 7500000,
                'tradeIn' => 80000000,
                'bookingFee' => 10000000,
                'additionalCosts' => 2000000,
                'paidExtra' => null, // full paid
                'channel' => 'ONLINE_INQUIRY',
                'daysAgo' => 5,
            ],
            [
                'status' => 'DRAFT',
                'discount' => 0,
                'tradeIn' => 0,
                'bookingFee' => 5000000,
                'additionalCosts' => 0,
                'paidExtra' => 0,
                'channel' => 'OFFLINE_WALKIN',
                'daysAgo' => 0,
            ],
            [
                'status' => 'CONFIRMED',
                'discount' => 4000000,
                'tradeIn' => 30000000,
                'bookingFee' => 7500000,
                'additionalCosts' => 1800000,
                'paidExtra' => 15000000,
                'channel' => 'ONLINE_INQUIRY',
                'daysAgo' => 4,
            ],
            [
                'status' => 'PAID',
                'discount' => 6000000,
                'tradeIn' => 0,
                'bookingFee' => 20000000,
                'additionalCosts' => 4200000,
                'paidExtra' => null, // full paid
                'channel' => 'OFFLINE_WALKIN',
                'daysAgo' => 6,
            ],
            [
                'status' => 'CANCELLED',
                'discount' => 2500000,
                'tradeIn' => 0,
                'bookingFee' => 5000000,
                'additionalCosts' => 1000000,
                'paidExtra' => 0,
                'channel' => 'OFFLINE_WALKIN',
                'daysAgo' => 7,
            ],
        ];

        $dateStr = now()->format('Ymd');

        foreach ($samples as $index => $sample) {
            $customer = $customers[$index % $customers->count()];
            $vehicle = $vehicles[$index % $vehicles->count()];
            $sales = $salesUsers[$index % $salesUsers->count()];

            $orderNumber = sprintf('SO-%s-%04d', $dateStr, 8101 + $index);
            $bookingNumber = sprintf('BK-SPK-%s-%04d', $dateStr, 8101 + $index);

            $booking = Booking::firstOrCreate(
                ['booking_number' => $bookingNumber],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'booking_fee' => $sample['bookingFee'],
                    'booking_date' => now()->subDays($sample['daysAgo'] + 1),
                    'expires_at' => now()->addDays(6),
                    'status' => 'CONVERTED_TO_ORDER',
                    'notes' => 'Booking rujukan untuk seeder SPK.',
                ]
            );

            $vehiclePrice = (float) ($vehicle->price ?: 350000000);
            $discount = (float) $sample['discount'];
            $tradeIn = (float) $sample['tradeIn'];
            $additional = (float) $sample['additionalCosts'];
            $bookingFee = (float) $sample['bookingFee'];

            $totalOrderPrice = max(0, $vehiclePrice - $discount - $tradeIn + $additional);
            $totalPaidAmount = $sample['paidExtra'] === null
                ? $totalOrderPrice
                : min($totalOrderPrice, $bookingFee + (float) $sample['paidExtra']);
            $outstandingBalance = max(0, $totalOrderPrice - $totalPaidAmount);

            $isOnline = $sample['channel'] === 'ONLINE_INQUIRY';
            $onPercent = $isOnline ? 20.0 : 0.0;
            $offPercent = $isOnline ? 80.0 : 100.0;
            $commRate = 1.0;
            $commTotal = round(($totalOrderPrice * $commRate) / 100, 2);

            SalesOrder::firstOrCreate(
                ['order_number' => $orderNumber],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'sales_id' => $sales->id,
                    'online_sales_id' => $isOnline ? $sales->id : null,
                    'offline_sales_id' => $sales->id,
                    'channel_source' => $sample['channel'],
                    'commission_rate' => $commRate,
                    'commission_total' => $commTotal,
                    'commission_online_percent' => $onPercent,
                    'commission_offline_percent' => $offPercent,
                    'commission_online_amount' => round(($commTotal * $onPercent) / 100, 2),
                    'commission_offline_amount' => round(($commTotal * $offPercent) / 100, 2),
                    'commission_status' => $sample['status'] === 'DELIVERED' ? 'ACCRUED' : 'PENDING',
                    'booking_id' => $booking->id,
                    'vehicle_price' => $vehiclePrice,
                    'discount_applied' => $discount,
                    'trade_in_allowance' => $tradeIn,
                    'booking_fee_credit' => $bookingFee,
                    'additional_costs' => $additional,
                    'total_order_price' => $totalOrderPrice,
                    'total_paid_amount' => $totalPaidAmount,
                    'outstanding_balance' => $outstandingBalance,
                    'status' => $sample['status'],
                    'order_date' => now()->subDays($sample['daysAgo']),
                ]
            );
        }

        $this->command?->info('SalesOrderSeeder: 8 data SPK berhasil di-seed.');
    }
}
