<?php

namespace Database\Seeders;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\SalesOrder;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

class ShowroomCashierSeeder extends Seeder
{
    public function run(): void
    {
        $customers = Customer::take(8)->get();
        $vehicles = Vehicle::take(8)->get();
        $salesUser = User::where('role', 'SALES')->first() ?? User::first();
        $financeUser = User::where('role', 'FINANCE_STAFF')->first() ?? User::where('role', 'ADMIN')->first();

        if ($customers->isEmpty() || $vehicles->isEmpty() || !$salesUser || !$financeUser) {
            $this->command?->warn('Data Customer, Vehicle, atau User belum lengkap untuk ShowroomCashierSeeder.');
            return;
        }

        // Pastikan file contoh bukti transfer tersedia di disk public
        $sampleProofPath = 'payment-proofs/sample-transfer-proof.png';
        if (!Storage::disk('public')->exists($sampleProofPath)) {
            $tinyPng = base64_decode(
                'iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC'
            );
            Storage::disk('public')->put($sampleProofPath, $tinyPng);
        }

        $scenarios = [
            [
                'code' => 'KS01',
                'channel' => 'OFFLINE_WALKIN',
                'orderStatus' => 'CONFIRMED',
                'vehicleStatus' => 'AVAILABLE',
                'commissionStatus' => 'PENDING',
                'price' => 285000000,
                'payments' => [
                    [
                        'num' => 'PAY-KS-20261203-01',
                        'amount' => 10000000,
                        'type' => 'BOOKING_FEE',
                        'status' => 'PENDING_VERIFICATION',
                        'ref' => 'TRF-BCA-KS01-BF',
                        'proof' => $sampleProofPath,
                    ],
                ],
            ],
            [
                'code' => 'KS02',
                'channel' => 'ONLINE_INQUIRY',
                'orderStatus' => 'CONFIRMED',
                'vehicleStatus' => 'AVAILABLE',
                'commissionStatus' => 'PENDING',
                'price' => 420000000,
                'payments' => [
                    [
                        'num' => 'PAY-KS-20261203-02',
                        'amount' => 65000000,
                        'type' => 'DOWN_PAYMENT',
                        'status' => 'PENDING_VERIFICATION',
                        'ref' => 'TRF-BCA-KS02-DP',
                        'proof' => $sampleProofPath,
                    ],
                ],
            ],
            [
                'code' => 'KS03',
                'channel' => 'ONLINE_INQUIRY',
                'orderStatus' => 'PROCESSING_FINANCE',
                'vehicleStatus' => 'RESERVED',
                'commissionStatus' => 'PENDING',
                'price' => 360000000,
                'payments' => [
                    [
                        'num' => 'PAY-KS-20261203-03',
                        'amount' => 90000000,
                        'type' => 'DOWN_PAYMENT',
                        'status' => 'VERIFIED',
                        'ref' => 'TRF-BCA-KS03-DP',
                        'proof' => $sampleProofPath,
                    ],
                ],
            ],
            [
                'code' => 'KS04',
                'channel' => 'OFFLINE_WALKIN',
                'orderStatus' => 'CONFIRMED',
                'vehicleStatus' => 'RESERVED',
                'commissionStatus' => 'PENDING',
                'price' => 310000000,
                'payments' => [
                    [
                        'num' => 'PAY-KS-20261203-04A',
                        'amount' => 10000000,
                        'type' => 'BOOKING_FEE',
                        'status' => 'VERIFIED',
                        'ref' => 'TRF-BCA-KS04-BF',
                        'proof' => $sampleProofPath,
                    ],
                    [
                        'num' => 'PAY-KS-20261203-04B',
                        'amount' => 75000000,
                        'type' => 'DOWN_PAYMENT',
                        'status' => 'PENDING_VERIFICATION',
                        'ref' => 'TRF-BCA-KS04-DP',
                        'proof' => $sampleProofPath,
                    ],
                ],
            ],
            [
                'code' => 'KS05',
                'channel' => 'OFFLINE_WALKIN',
                'orderStatus' => 'CONFIRMED',
                'vehicleStatus' => 'AVAILABLE',
                'commissionStatus' => 'PENDING',
                'price' => 245000000,
                'payments' => [
                    [
                        'num' => 'PAY-KS-20261203-05',
                        'amount' => 15000000,
                        'type' => 'BOOKING_FEE',
                        'status' => 'REJECTED',
                        'ref' => 'TRF-BCA-KS05-INVALID',
                        'proof' => null,
                    ],
                ],
            ],
            [
                'code' => 'KS06',
                'channel' => 'ONLINE_INQUIRY',
                'orderStatus' => 'PAID',
                'vehicleStatus' => 'SOLD',
                'commissionStatus' => 'ACCRUED',
                'price' => 520000000,
                'payments' => [
                    [
                        'num' => 'PAY-KS-20261203-06',
                        'amount' => 520000000,
                        'type' => 'SETTLEMENT',
                        'status' => 'VERIFIED',
                        'ref' => 'TRF-BCA-KS06-LUNAS',
                        'proof' => $sampleProofPath,
                    ],
                ],
            ],
            [
                'code' => 'KS07',
                'channel' => 'OFFLINE_WALKIN',
                'orderStatus' => 'PAID',
                'vehicleStatus' => 'SOLD',
                'commissionStatus' => 'DISBURSED',
                'price' => 395000000,
                'payments' => [
                    [
                        'num' => 'PAY-KS-20261203-07',
                        'amount' => 395000000,
                        'type' => 'SETTLEMENT',
                        'status' => 'VERIFIED',
                        'ref' => 'TRF-BCA-KS07-LUNAS',
                        'proof' => $sampleProofPath,
                    ],
                ],
            ],
            [
                'code' => 'KS08',
                'channel' => 'OFFLINE_WALKIN',
                'orderStatus' => 'CONFIRMED',
                'vehicleStatus' => 'AVAILABLE',
                'commissionStatus' => 'PENDING',
                'price' => 275000000,
                'payments' => [
                    [
                        'num' => 'PAY-KS-20261203-08',
                        'amount' => 20000000,
                        'type' => 'BOOKING_FEE',
                        'status' => 'REFUNDED',
                        'ref' => 'TRF-BCA-KS08-BF',
                        'proof' => $sampleProofPath,
                        'refund' => [
                            'amount' => 20000000,
                            'reason' => 'Customer membatalkan pemesanan unit karena perubahan rencana pembiayaan.',
                            'ref' => 'REF-BCA-KS08-01',
                        ],
                    ],
                ],
            ],
        ];

        foreach ($scenarios as $idx => $s) {
            $customer = $customers[$idx % $customers->count()];
            $vehicle = $vehicles[$idx % $vehicles->count()];
            $isOnline = $s['channel'] === 'ONLINE_INQUIRY';

            $booking = Booking::firstOrCreate(
                ['booking_number' => 'BK-' . $s['code']],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'booking_fee' => 10000000,
                    'booking_date' => now()->subDays(10 - $idx),
                    'expires_at' => now()->addDays(5),
                    'status' => 'CONVERTED_TO_ORDER',
                    'notes' => 'Seeder skenario Kasir Showroom ' . $s['code'],
                ]
            );

            $verifiedSum = collect($s['payments'])
                ->where('status', 'VERIFIED')
                ->sum('amount');

            $totalPrice = (float) $s['price'];
            $outstanding = max(0, $totalPrice - $verifiedSum);
            $commTotal = round($totalPrice * 0.01, 2);
            $onPct = $isOnline ? 20.0 : 0.0;
            $offPct = $isOnline ? 80.0 : 100.0;

            $order = SalesOrder::updateOrCreate(
                ['order_number' => 'SPK-2026-' . $s['code']],
                [
                    'customer_id' => $customer->id,
                    'vehicle_id' => $vehicle->id,
                    'sales_id' => $salesUser->id,
                    'online_sales_id' => $isOnline ? $salesUser->id : null,
                    'offline_sales_id' => $salesUser->id,
                    'channel_source' => $s['channel'],
                    'commission_rate' => 1.0,
                    'commission_total' => $commTotal,
                    'commission_online_percent' => $onPct,
                    'commission_offline_percent' => $offPct,
                    'commission_online_amount' => round(($commTotal * $onPct) / 100, 2),
                    'commission_offline_amount' => round(($commTotal * $offPct) / 100, 2),
                    'commission_status' => $s['commissionStatus'],
                    'booking_id' => $booking->id,
                    'vehicle_price' => $totalPrice,
                    'discount_applied' => 0,
                    'trade_in_allowance' => 0,
                    'booking_fee_credit' => 0,
                    'additional_costs' => 0,
                    'total_order_price' => $totalPrice,
                    'total_paid_amount' => $verifiedSum,
                    'outstanding_balance' => $outstanding,
                    'status' => $s['orderStatus'],
                    'order_date' => now()->subDays(9 - $idx),
                ]
            );

            foreach ($s['payments'] as $pData) {
                $payment = Payment::updateOrCreate(
                    ['payment_number' => $pData['num']],
                    [
                        'transaction_category' => 'SALES',
                        'sales_order_id' => $order->id,
                        'amount' => $pData['amount'],
                        'payment_type' => $pData['type'],
                        'payment_method' => 'BANK_TRANSFER',
                        'reference_proof' => $pData['ref'],
                        'proof_image_path' => $pData['proof'],
                        'status' => $pData['status'],
                        'paid_at' => now()->subDays(1),
                        'verified_by_id' => in_array($pData['status'], ['VERIFIED', 'REJECTED', 'REFUNDED'], true)
                            ? $financeUser->id
                            : null,
                    ]
                );

                if (!empty($pData['refund'])) {
                    Refund::updateOrCreate(
                        ['payment_id' => $payment->id],
                        [
                            'refund_amount' => $pData['refund']['amount'],
                            'reason' => $pData['refund']['reason'],
                            'reference_proof' => $pData['refund']['ref'],
                            'proof_image_path' => $sampleProofPath,
                            'processed_by_id' => $financeUser->id,
                            'is_processed' => true,
                            'processed_at' => now()->subHours(6),
                            'refunded_at' => now()->subHours(6),
                        ]
                    );
                }
            }
        }

        $this->command?->info('ShowroomCashierSeeder: 8 skenario transaksi Kasir Showroom berhasil di-seed.');
    }
}
