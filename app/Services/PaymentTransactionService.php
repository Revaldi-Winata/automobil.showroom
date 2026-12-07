<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\SalesOrder;
use App\Models\SparePartSale;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleStatusHistory;
use App\Models\WorkOrder;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;

/**
 * Service pengelola transaksi pembayaran kasir terpusat (1 Bank Resmi Showroom, 3 Pos Pembukuan: SALES, WORKSHOP, SPARE_PARTS).
 */
class PaymentTransactionService
{
    /**
     * Rekening resmi dealer tunggal (Anti-Fraud Internal Control Policy)
     */
    public const OFFICIAL_BANK_ACCOUNT = [
        'bankName' => 'BANK BCA',
        'accountType' => 'GIRO SHOWROOM',
        'accountNumber' => '888-091-2345',
        'accountHolder' => 'PT AutoMobil',
    ];

    /**
     * Merekam transaksi pembayaran baru (status: PENDING_VERIFICATION).
     */
    public function recordPayment(array $data, User $currentUser): Payment
    {
        return DB::transaction(function () use ($data, $currentUser) {
            $dateStr = now()->format('Ymd');
            $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            $paymentNumber = "PAY-{$dateStr}-{$randSuffix}";

            $category = $data['transaction_category'] ?? null;
            if (!$category) {
                if (!empty($data['work_order_id'])) {
                    $category = 'WORKSHOP';
                } elseif (!empty($data['spare_part_sale_id'])) {
                    $category = 'SPARE_PARTS';
                } else {
                    $category = 'SALES';
                }
            }

            $payment = Payment::create([
                'payment_number' => $paymentNumber,
                'transaction_category' => $category,
                'sales_order_id' => $data['sales_order_id'] ?? null,
                'work_order_id' => $data['work_order_id'] ?? null,
                'spare_part_sale_id' => $data['spare_part_sale_id'] ?? null,
                'amount' => $data['amount'],
                'cash_received' => $data['cash_received'] ?? null,
                'change_amount' => $data['change_amount'] ?? null,
                'payment_type' => $data['payment_type'],
                'payment_method' => $data['payment_method'],
                'reference_proof' => $data['reference_proof'] ?? null,
                'proof_image_path' => $data['proof_image_path'] ?? null,
                'status' => 'PENDING_VERIFICATION',
                'paid_at' => now(),
            ]);

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'RECORD_PAYMENT',
                'module' => 'PAYMENTS',
                'record_id' => $payment->id,
                'payload' => json_encode([
                    'payment_number' => $paymentNumber,
                    'transaction_category' => $category,
                    'amount' => $data['amount'],
                    'sales_order_id' => $data['sales_order_id'] ?? null,
                    'work_order_id' => $data['work_order_id'] ?? null,
                    'spare_part_sale_id' => $data['spare_part_sale_id'] ?? null,
                    'payment_type' => $data['payment_type'],
                ]),
                'ip_address' => request()->ip(),
            ]);

            return $payment->load(['salesOrder.customer', 'workOrder.customer', 'sparePartSale.items.sparePart']);
        });
    }

    /**
     * Memverifikasi pembayaran oleh Staf Kasir / Finance / Admin.
     * Memperbarui status lunas pada SalesOrder maupun WorkOrder secara atomik.
     */
    public function verifyPayment(int $id, string $status, User $verifier, ?string $notes = null, array $details = []): Payment
    {
        return DB::transaction(function () use ($id, $status, $verifier, $notes, $details) {
            $payment = Payment::lockForUpdate()->findOrFail($id);

            if ($payment->status !== 'PENDING_VERIFICATION') {
                throw new BadRequestHttpException('Transaksi ini sudah diproses sebelumnya.');
            }

            $updateData = [
                'status' => $status,
                'verified_by_id' => $verifier->id,
            ];

            if (!empty($details['payment_method'])) {
                $updateData['payment_method'] = $details['payment_method'];
            }
            if (array_key_exists('cash_received', $details) && $details['cash_received'] !== null) {
                $cashReceived = (float) $details['cash_received'];
                if ($status === 'VERIFIED' && $cashReceived < (float) $payment->amount) {
                    throw new BadRequestHttpException('Nominal uang diterima kurang dari total tagihan.');
                }
                $updateData['cash_received'] = $cashReceived;
                $updateData['change_amount'] = max(0, $cashReceived - (float) $payment->amount);
            }
            if (!empty($details['reference_proof'])) {
                $updateData['reference_proof'] = $details['reference_proof'];
            }
            if (!empty($details['proof_image_path'])) {
                $updateData['proof_image_path'] = $details['proof_image_path'];
            }
            if ($status === 'VERIFIED') {
                $updateData['paid_at'] = now();
            }

            $payment->update($updateData);

            // 1. Update SalesOrder & Vehicle Inventory (Kasir Showroom)
            if ($status === 'VERIFIED' && $payment->sales_order_id) {
                $order = SalesOrder::with(['vehicle'])->lockForUpdate()->find($payment->sales_order_id);
                if ($order) {
                    $totalVerified = Payment::where('sales_order_id', $order->id)
                        ->where('status', 'VERIFIED')
                        ->sum('amount');

                    $order->total_paid_amount = $totalVerified;
                    $order->outstanding_balance = max(0, (float) $order->total_order_price - (float) $totalVerified);

                    // Sinkronisasi status mobil ke RESERVED saat pembayaran Booking Fee atau DP masuk
                    if ($order->vehicle && in_array($payment->payment_type, ['BOOKING_FEE', 'DOWN_PAYMENT'], true)) {
                        if ($order->vehicle->status === 'AVAILABLE') {
                            $oldStatus = $order->vehicle->status;
                            $order->vehicle->update(['status' => 'RESERVED']);

                            VehicleStatusHistory::create([
                                'vehicle_id' => $order->vehicle->id,
                                'old_status' => $oldStatus,
                                'new_status' => 'RESERVED',
                                'changed_by_id' => $verifier->id,
                                'notes' => "Unit terkunci RESERVED via Kasir Showroom (#{$payment->payment_number} • {$payment->payment_type})",
                            ]);

                            \App\Services\PublicShowroomService::invalidateCatalogCache($order->vehicle->id);
                        }
                    }

                    // Jika seluruh tagihan telah lunas (Outstanding = 0)
                    if ($order->outstanding_balance <= 0 && (float) $order->total_order_price > 0) {
                        $order->status = 'PAID';

                        // Unit otomatis SOLD saat invoice kasir lunas dan langsung hilang dari katalog publik
                        if ($order->vehicle && $order->vehicle->status !== 'SOLD') {
                            $oldVehicleStatus = $order->vehicle->status;
                            $order->vehicle->update(['status' => 'SOLD']);

                            VehicleStatusHistory::create([
                                'vehicle_id' => $order->vehicle->id,
                                'old_status' => $oldVehicleStatus,
                                'new_status' => 'SOLD',
                                'changed_by_id' => $verifier->id,
                                'notes' => "Unit otomatis SOLD via pelunasan Kasir Showroom (#{$payment->payment_number} • SPK #{$order->order_number})",
                            ]);

                            \App\Services\PublicShowroomService::invalidateCatalogCache($order->vehicle->id);
                        }

                        // Pastikan nominal komisi terisi jika sebelumnya 0
                        if ((float) $order->commission_total <= 0) {
                            $rate = (float) ($order->commission_rate ?: 1.0);
                            $commTotal = round(((float) $order->total_order_price * $rate) / 100, 2);
                            $onPct = (float) ($order->commission_online_percent ?: ($order->online_sales_id ? 20.0 : 0.0));
                            $offPct = (float) ($order->commission_offline_percent ?: ($order->online_sales_id ? 80.0 : 100.0));
                            $onAmt = round(($commTotal * $onPct) / 100, 2);
                            $offAmt = round(($commTotal * $offPct) / 100, 2);

                            $order->commission_total = $commTotal;
                            $order->commission_online_percent = $onPct;
                            $order->commission_offline_percent = $offPct;
                            $order->commission_online_amount = $onAmt;
                            $order->commission_offline_amount = $offAmt;
                        }

                        // Kunci komisi berstatus ACCRUED (Siap dicairkan kasir)
                        if ($order->commission_status !== 'DISBURSED') {
                            $order->commission_status = 'ACCRUED';
                        }
                    }
                    $order->save();
                }
            }

            // 2. Update WorkOrder (Kasir Bengkel)
            if ($payment->work_order_id) {
                $workOrder = WorkOrder::lockForUpdate()->find($payment->work_order_id);
                if ($workOrder) {
                    if ($status === 'VERIFIED') {
                        $totalVerifiedWO = Payment::where('work_order_id', $workOrder->id)
                            ->where('status', 'VERIFIED')
                            ->sum('amount');

                        if ($totalVerifiedWO >= (float) $workOrder->total_cost) {
                            $workOrder->payment_status = 'PAID';
                            $workOrder->paid_at = now();
                            $workOrder->payment_method = $payment->payment_method;
                            if ($workOrder->status === 'IN_PROGRESS') {
                                $workOrder->status = 'COMPLETED';
                                $workOrder->completed_at = now();
                            }
                            $workOrder->save();
                        }
                    } elseif ($status === 'REJECTED') {
                        $workOrder->payment_status = 'UNPAID';
                        $workOrder->save();
                    }
                }
            }

            // 3. Update SparePartSale (Kasir Sparepart)
            if ($payment->spare_part_sale_id) {
                $sale = SparePartSale::lockForUpdate()->find($payment->spare_part_sale_id);
                if ($sale) {
                    $sale->update([
                        'payment_status' => $status === 'VERIFIED' ? 'PAID' : 'CANCELLED',
                    ]);
                }
            }

            AuditLog::create([
                'user_id' => $verifier->id,
                'action' => 'VERIFY_PAYMENT',
                'module' => 'PAYMENTS',
                'record_id' => $payment->id,
                'payload' => json_encode([
                    'payment_number' => $payment->payment_number,
                    'transaction_category' => $payment->transaction_category,
                    'status' => $status,
                    'payment_method' => $payment->payment_method,
                    'notes' => $notes,
                ]),
                'ip_address' => request()->ip(),
            ]);

            return $payment->load([
                'salesOrder.customer',
                'salesOrder.vehicle.variant.model.brand',
                'workOrder.customer',
                'workOrder.mechanic',
                'workOrder.partsUsed.sparePart',
                'sparePartSale.items.sparePart',
                'verifiedBy',
            ]);
        });
    }

    /**
     * Memproses pengembalian dana (Refund).
     */
    public function refundPayment(int $paymentId, array $data, User $currentUser): Refund
    {
        return DB::transaction(function () use ($paymentId, $data, $currentUser) {
            $payment = Payment::lockForUpdate()->findOrFail($paymentId);

            if ($payment->status !== 'VERIFIED') {
                throw new BadRequestHttpException('Hanya pembayaran berstatus VERIFIED yang dapat diproses refund.');
            }

            if ((float) $data['refund_amount'] > (float) $payment->amount) {
                throw new BadRequestHttpException('Nominal refund tidak boleh melebihi jumlah pembayaran awal.');
            }

            $refund = Refund::create([
                'payment_id' => $payment->id,
                'refund_amount' => $data['refund_amount'],
                'reason' => $data['reason'],
                'reference_proof' => $data['reference_proof'] ?? null,
                'proof_image_path' => $data['proof_image_path'] ?? null,
                'processed_by_id' => $currentUser->id,
                'is_processed' => true,
                'processed_at' => now(),
                'refunded_at' => now(),
            ]);

            $payment->update([
                'status' => 'REFUNDED',
                'is_active' => false,
                'deactivated_at' => now(),
                'deactivated_reason' => $data['reason'],
                'deactivated_by_id' => $currentUser->id,
            ]);

            if ($payment->sales_order_id) {
                $order = SalesOrder::lockForUpdate()->find($payment->sales_order_id);
                if ($order) {
                    $totalVerified = Payment::where('sales_order_id', $order->id)
                        ->where('status', 'VERIFIED')
                        ->sum('amount');

                    $order->total_paid_amount = $totalVerified;
                    $order->outstanding_balance = max(0, (float) $order->total_order_price - (float) $totalVerified);

                    if ($order->status === 'PAID' && $order->outstanding_balance > 0) {
                        $order->status = 'CONFIRMED';
                    }
                    $order->save();
                }
            }

            if ($payment->work_order_id) {
                $workOrder = WorkOrder::lockForUpdate()->find($payment->work_order_id);
                if ($workOrder) {
                    $workOrder->update(['payment_status' => 'UNPAID']);
                }
            }

            if ($payment->spare_part_sale_id) {
                $sale = SparePartSale::lockForUpdate()->find($payment->spare_part_sale_id);
                if ($sale) {
                    $sale->update(['payment_status' => 'REFUNDED']);
                }
            }

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'REFUND_PAYMENT',
                'module' => 'PAYMENTS',
                'record_id' => $refund->id,
                'payload' => json_encode([
                    'payment_id' => $payment->id,
                    'payment_number' => $payment->payment_number,
                    'refund_amount' => $data['refund_amount'],
                    'reason' => $data['reason'],
                ]),
                'ip_address' => request()->ip(),
            ]);

            return $refund->load(['payment.salesOrder', 'processedBy']);
        });
    }

    /**
     * Mengambil payload kwitansi sah (Official Payment Receipt) untuk dicetak.
     */
    public function getReceiptData(int $paymentId): array
    {
        $payment = Payment::with([
            'salesOrder.customer',
            'salesOrder.vehicle.variant.model.brand',
            'workOrder.customer',
            'workOrder.mechanic',
            'workOrder.partsUsed.sparePart',
            'sparePartSale.items.sparePart',
            'verifiedBy',
            'refund.processedBy',
        ])->findOrFail($paymentId);

        if (($payment->transaction_category === 'SALES' || $payment->sales_order_id) && $payment->status !== 'VERIFIED') {
            throw new BadRequestHttpException('Kwitansi hanya tersedia untuk pembayaran berstatus VERIFIED.');
        }

        $customer = $payment->salesOrder?->customer ?? $payment->workOrder?->customer;
        $vehicle = $payment->salesOrder?->vehicle;

        return [
            'payment' => $payment,
            'receiptNumber' => $payment->payment_number,
            'transactionCategory' => $payment->transaction_category ?? 'SALES',
            'paidAt' => $payment->paid_at,
            'amount' => (float) $payment->amount,
            'cashReceived' => $payment->cash_received !== null ? (float) $payment->cash_received : null,
            'changeAmount' => $payment->change_amount !== null ? (float) $payment->change_amount : null,
            'paymentType' => $payment->payment_type,
            'paymentMethod' => $payment->payment_method,
            'referenceProof' => $payment->reference_proof,
            'status' => $payment->status,
            'dealerBankAccount' => self::OFFICIAL_BANK_ACCOUNT,
            'customer' => $customer ? [
                'fullName' => $customer->full_name,
                'phone' => $customer->phone,
                'identityNumber' => $customer->identity_number,
                'address' => $customer->address,
            ] : ($payment->sparePartSale ? [
                'fullName' => $payment->sparePartSale->buyer_name,
                'phone' => $payment->sparePartSale->buyer_phone ?? '-',
                'identityNumber' => null,
                'address' => null,
            ] : null),
            'order' => $payment->salesOrder ? [
                'orderNumber' => $payment->salesOrder->order_number,
                'orderDate' => $payment->salesOrder->order_date,
                'totalOrderPrice' => (float) $payment->salesOrder->total_order_price,
                'totalPaidAmount' => (float) $payment->salesOrder->total_paid_amount,
                'outstandingBalance' => (float) $payment->salesOrder->outstanding_balance,
                'status' => $payment->salesOrder->status,
                'vehicleName' => $vehicle ? "{$vehicle->variant->model->brand->name} {$vehicle->variant->model->name} {$vehicle->variant->name}" : 'Unit Kendaraan Dealer',
                'vin' => $vehicle?->vin,
                'plateNumber' => $vehicle?->plate_number,
                'color' => $vehicle?->color,
            ] : null,
            'workOrder' => $payment->workOrder ? [
                'id' => $payment->workOrder->id,
                'orderNumber' => $payment->workOrder->order_number,
                'invoiceNumber' => $payment->workOrder->invoice_number,
                'vehicleName' => $payment->workOrder->display_vehicle_name,
                'plateNumber' => $payment->workOrder->display_license_plate,
                'laborCost' => (float) $payment->workOrder->labor_cost,
                'partsCost' => (float) $payment->workOrder->parts_cost,
                'warrantyDiscount' => (float) $payment->workOrder->warranty_discount_amount,
                'totalCost' => (float) $payment->workOrder->total_cost,
                'customerComplaint' => $payment->workOrder->customer_complaint,
                'parts' => $payment->workOrder->partsUsed->map(fn ($p) => [
                    'name' => $p->sparePart?->name ?? 'Suku Cadang',
                    'partNumber' => $p->sparePart?->part_number ?? '-',
                    'quantity' => $p->quantity,
                    'unitPrice' => (float) $p->unit_price,
                    'subtotal' => (float) $p->subtotal,
                ]),
            ] : null,
            'sparePartSale' => $payment->sparePartSale ? [
                'receiptNumber' => $payment->sparePartSale->receipt_number,
                'buyerName' => $payment->sparePartSale->buyer_name,
                'buyerPhone' => $payment->sparePartSale->buyer_phone,
                'totalAmount' => (float) $payment->sparePartSale->total_amount,
                'items' => $payment->sparePartSale->items->map(fn ($it) => [
                    'partNumber' => $it->sparePart?->part_number ?? '-',
                    'name' => $it->sparePart?->name ?? 'Suku Cadang',
                    'quantity' => $it->quantity,
                    'unitOfMeasure' => $it->sparePart?->unit_of_measure ?? 'PCS',
                    'unitPrice' => (float) $it->unit_price,
                    'subtotal' => (float) $it->subtotal,
                ]),
            ] : null,
            'verifiedBy' => $payment->verifiedBy ? [
                'id' => $payment->verifiedBy->id,
                'fullName' => $payment->verifiedBy->full_name,
                'role' => $payment->verifiedBy->role,
            ] : null,
            'refund' => $payment->refund ? [
                'refundAmount' => (float) $payment->refund->refund_amount,
                'reason' => $payment->refund->reason,
                'refundedAt' => $payment->refund->refunded_at ?? $payment->refund->processed_at,
                'processedBy' => $payment->refund->processedBy?->full_name,
            ] : null,
        ];
    }

    /**
     * Ringkasan keuangan dealer (Summary) + pemisahan per unit usaha (SALES, WORKSHOP, SPARE_PARTS).
     */
    public function getFinancialSummary(): array
    {
        $totalSalesVolume = SalesOrder::whereNotIn('status', ['CANCELLED'])->sum('total_order_price');
        $totalRevenue = Payment::where('status', 'VERIFIED')->sum('amount');
        $totalOutstanding = SalesOrder::whereNotIn('status', ['CANCELLED', 'DELIVERED'])->sum('outstanding_balance');
        $pendingPayments = Payment::where('status', 'PENDING_VERIFICATION')->count();
        $totalRefunded = Refund::sum('refund_amount');

        $salesReceived = (float) Payment::where('status', 'VERIFIED')->where('transaction_category', 'SALES')->sum('amount');
        $workshopReceived = (float) Payment::where('status', 'VERIFIED')->where('transaction_category', 'WORKSHOP')->sum('amount');
        $sparePartsReceived = (float) Payment::where('status', 'VERIFIED')->where('transaction_category', 'SPARE_PARTS')->sum('amount');

        $salesPending = Payment::where('status', 'PENDING_VERIFICATION')->where('transaction_category', 'SALES')->count();
        $workshopPending = Payment::where('status', 'PENDING_VERIFICATION')->where('transaction_category', 'WORKSHOP')->count();
        $sparePartsPending = Payment::where('status', 'PENDING_VERIFICATION')->where('transaction_category', 'SPARE_PARTS')->count();

        $workshopOutstanding = (float) Payment::where('status', 'PENDING_VERIFICATION')
            ->where('transaction_category', 'WORKSHOP')
            ->sum('amount');

        // Metrik Komisi Sales Showroom
        $totalCommissionAccrued = (float) SalesOrder::where('commission_status', 'ACCRUED')->sum('commission_total');
        $totalCommissionDisbursed = (float) SalesOrder::where('commission_status', 'DISBURSED')->sum('commission_total');
        $totalCommissionPending = (float) SalesOrder::where('commission_status', 'PENDING')->sum('commission_total');

        return [
            'totalSalesVolume' => (float) $totalSalesVolume,
            'totalReceived' => (float) $totalRevenue,
            'totalOutstanding' => (float) $totalOutstanding,
            'pendingVerificationsCount' => (int) $pendingPayments,
            'totalRevenue' => (float) $totalRevenue,
            'pendingVerificationCount' => (int) $pendingPayments,
            'totalRefunded' => (float) $totalRefunded,
            'netRevenue' => (float) ($totalRevenue - $totalRefunded),
            'dealerBankAccount' => self::OFFICIAL_BANK_ACCOUNT,
            'commissions' => [
                'totalAccrued' => $totalCommissionAccrued,
                'totalDisbursed' => $totalCommissionDisbursed,
                'totalPending' => $totalCommissionPending,
            ],
            'byCategory' => [
                'SALES' => [
                    'totalReceived' => $salesReceived,
                    'pendingCount' => $salesPending,
                    'outstanding' => (float) $totalOutstanding,
                ],
                'WORKSHOP' => [
                    'totalReceived' => $workshopReceived,
                    'pendingCount' => $workshopPending,
                    'outstanding' => $workshopOutstanding,
                ],
                'SPARE_PARTS' => [
                    'totalReceived' => $sparePartsReceived,
                    'pendingCount' => $sparePartsPending,
                    'outstanding' => 0.0,
                ],
            ],
        ];
    }

    /**
     * Ringkasan analitik kasir harian terpusat (Showroom, Bengkel, Suku Cadang, Leasing) perhari.
     */
    public function getCashierDailySummary(): array
    {
        $today = now()->toDateString();

        // 1. Total Cash In Terverifikasi Hari Ini
        $todayTotalCashIn = (float) Payment::where('status', 'VERIFIED')
            ->whereDate('paid_at', $today)
            ->sum('amount');

        $todayTransactionsCount = Payment::where('status', 'VERIFIED')
            ->whereDate('paid_at', $today)
            ->count();

        // 2. Rincian per Pos Kasir Hari Ini
        $salesToday = (float) Payment::where('status', 'VERIFIED')
            ->whereDate('paid_at', $today)
            ->where('transaction_category', 'SALES')
            ->sum('amount');
        $salesTodayCount = Payment::where('status', 'VERIFIED')
            ->whereDate('paid_at', $today)
            ->where('transaction_category', 'SALES')
            ->count();
        $salesPendingCount = Payment::where('status', 'PENDING_VERIFICATION')
            ->where('transaction_category', 'SALES')
            ->count();

        $workshopToday = (float) Payment::where('status', 'VERIFIED')
            ->whereDate('paid_at', $today)
            ->where('transaction_category', 'WORKSHOP')
            ->sum('amount');
        $workshopTodayCount = Payment::where('status', 'VERIFIED')
            ->whereDate('paid_at', $today)
            ->where('transaction_category', 'WORKSHOP')
            ->count();
        $workshopPendingCount = Payment::where('status', 'PENDING_VERIFICATION')
            ->where('transaction_category', 'WORKSHOP')
            ->count();

        $sparePartsToday = (float) Payment::where('status', 'VERIFIED')
            ->whereDate('paid_at', $today)
            ->where('transaction_category', 'SPARE_PARTS')
            ->sum('amount');
        $sparePartsTodayCount = Payment::where('status', 'VERIFIED')
            ->whereDate('paid_at', $today)
            ->where('transaction_category', 'SPARE_PARTS')
            ->count();
        $sparePartsPendingCount = Payment::where('status', 'PENDING_VERIFICATION')
            ->where('transaction_category', 'SPARE_PARTS')
            ->count();

        // 3. Pencairan Leasing Hari Ini (FinancingApplication DISBURSED)
        $leasingDisbursedToday = 0.0;
        $activeFinancingCount = 0;
        if (class_exists(\App\Models\FinancingApplication::class)) {
            $leasingDisbursedToday = (float) \App\Models\FinancingApplication::where('status', 'DISBURSED')
                ->whereDate('updated_at', $today)
                ->sum('financed_amount');
            $activeFinancingCount = (int) \App\Models\FinancingApplication::whereIn('status', ['SUBMITTED', 'SURVEY_IN_PROGRESS', 'UNDER_REVIEW', 'APPROVED'])->count();
        }

        // 4. Distribusi Metode Pembayaran Hari Ini
        $methods = ['CASH', 'BANK_TRANSFER', 'QRIS', 'DEBIT_CARD', 'CREDIT_CARD', 'LEASING_DISBURSEMENT'];
        $paymentMethodsDistribution = [];
        foreach ($methods as $m) {
            $amt = (float) Payment::where('status', 'VERIFIED')
                ->whereDate('paid_at', $today)
                ->where('payment_method', $m)
                ->sum('amount');
            $cnt = Payment::where('status', 'VERIFIED')
                ->whereDate('paid_at', $today)
                ->where('payment_method', $m)
                ->count();
            $paymentMethodsDistribution[$m] = [
                'amount' => $amt,
                'count' => $cnt,
            ];
        }

        // 5. Transaksi Kasir Terkini Hari Ini
        $recentTransactions = Payment::with([
            'salesOrder.customer',
            'workOrder.customer',
            'sparePartSale',
            'verifiedBy',
        ])
            ->where('status', 'VERIFIED')
            ->whereDate('paid_at', $today)
            ->orderBy('paid_at', 'desc')
            ->limit(10)
            ->get();

        // 6. Ringkasan Kumulatif sebagai Telemetri Pendukung
        $lifetime = $this->getFinancialSummary();

        return [
            'dateFormatted' => now()->translatedFormat('l, d F Y'),
            'isoDate' => $today,
            'todayTotalCashIn' => $todayTotalCashIn,
            'todayTransactionsCount' => $todayTransactionsCount,
            'pendingVerificationsTotal' => $salesPendingCount + $workshopPendingCount + $sparePartsPendingCount,
            'byCategory' => [
                'SALES' => [
                    'label' => 'Kasir Showroom',
                    'todayReceived' => $salesToday,
                    'todayCount' => $salesTodayCount,
                    'pendingCount' => $salesPendingCount,
                ],
                'WORKSHOP' => [
                    'label' => 'Kasir Workshop (Servis)',
                    'todayReceived' => $workshopToday,
                    'todayCount' => $workshopTodayCount,
                    'pendingCount' => $workshopPendingCount,
                ],
                'SPARE_PARTS' => [
                    'label' => 'Kasir Workshop (Sparepart OTC)',
                    'todayReceived' => $sparePartsToday,
                    'todayCount' => $sparePartsTodayCount,
                    'pendingCount' => $sparePartsPendingCount,
                ],
                'LEASING' => [
                    'label' => 'Pencairan Leasing',
                    'todayDisbursed' => $leasingDisbursedToday,
                    'activeCount' => $activeFinancingCount,
                ],
            ],
            'paymentMethods' => $paymentMethodsDistribution,
            'recentTransactions' => $recentTransactions,
            'lifetime' => $lifetime,
        ];
    }

    /**
     * Mencairkan pembayaran komisi sales showroom (DISBURSED).
     */
    public function disburseCommission(int $salesOrderId, User $currentUser, ?string $notes = null): SalesOrder
    {
        return DB::transaction(function () use ($salesOrderId, $currentUser, $notes) {
            $order = SalesOrder::with(['onlineSales', 'offlineSales', 'customer', 'vehicle'])->lockForUpdate()->findOrFail($salesOrderId);

            if ($order->commission_status !== 'ACCRUED') {
                throw new BadRequestHttpException('Komisi belum berstatus ACCRUED atau sudah dicairkan.');
            }

            if ($order->status !== 'PAID' && $order->status !== 'DELIVERED') {
                throw new BadRequestHttpException('Komisi hanya dapat dicairkan apabila SPK telah lunas (PAID/DELIVERED).');
            }

            $order->commission_status = 'DISBURSED';
            $order->save();

            AuditLog::create([
                'user_id' => $currentUser->id,
                'action' => 'DISBURSE_SALES_COMMISSION',
                'module' => 'PAYMENTS',
                'record_id' => $order->id,
                'payload' => json_encode([
                    'orderNumber' => $order->order_number,
                    'commissionTotal' => (float) $order->commission_total,
                    'onlineAmount' => (float) $order->commission_online_amount,
                    'offlineAmount' => (float) $order->commission_offline_amount,
                    'onlineSales' => $order->onlineSales?->full_name,
                    'offlineSales' => $order->offlineSales?->full_name,
                    'notes' => $notes,
                ]),
                'ip_address' => request()->ip(),
            ]);

            return $order;
        });
    }
}
