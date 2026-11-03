<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\SalesOrder;
use App\Models\User;
use App\Models\WorkOrder;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;

/**
 * Service pengelola transaksi pembayaran kas, transfer, pelunasan order, dan refund.
 */
class PaymentTransactionService
{
    /**
     * Merekam transaksi pembayaran baru.
     */
    public function recordPayment(array $data, User $currentUser): Payment
    {
        return DB::transaction(function () use ($data, $currentUser) {
            $dateStr = now()->format('Ymd');
            $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            $paymentNumber = "PAY-{$dateStr}-{$randSuffix}";

            $payment = Payment::create([
                'payment_number' => $paymentNumber,
                'sales_order_id' => $data['sales_order_id'] ?? null,
                'work_order_id' => $data['work_order_id'] ?? null,
                'amount' => $data['amount'],
                'payment_type' => $data['payment_type'],
                'payment_method' => $data['payment_method'],
                'reference_proof' => $data['reference_proof'] ?? null,
                'status' => 'PENDING_VERIFICATION',
                'paid_at' => now(),
            ]);

            return $payment->load(['salesOrder.customer', 'workOrder.customer']);
        });
    }

    /**
     * Memverifikasi pembayaran oleh Finance Staff / Admin.
     */
    public function verifyPayment(int $id, string $status, User $verifier, ?string $notes = null): Payment
    {
        return DB::transaction(function () use ($id, $status, $verifier, $notes) {
            $payment = Payment::lockForUpdate()->findOrFail($id);

            $payment->update([
                'status' => $status,
                'verified_by_id' => $verifier->id,
            ]);

            // Jika status VERIFIED dan terhubung ke SalesOrder, update total_paid_amount
            if ($status === 'VERIFIED' && $payment->sales_order_id) {
                $order = SalesOrder::lockForUpdate()->find($payment->sales_order_id);
                if ($order) {
                    $totalVerified = Payment::where('sales_order_id', $order->id)
                        ->where('status', 'VERIFIED')
                        ->sum('amount');

                    $order->total_paid_amount = $totalVerified;
                    $order->outstanding_balance = max(0, (float) $order->total_order_price - (float) $totalVerified);

                    if ($order->outstanding_balance <= 0) {
                        $order->status = 'PAID';
                    }
                    $order->save();
                }
            }

            AuditLog::create([
                'user_id' => $verifier->id,
                'action' => 'VERIFY_PAYMENT',
                'module' => 'PAYMENTS',
                'record_id' => $payment->id,
                'payload' => json_encode([
                    'status' => $status,
                    'notes' => $notes,
                ]),
                'ip_address' => request()->ip(),
            ]);

            return $payment->load(['salesOrder', 'workOrder', 'verifiedBy']);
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
                throw new BadRequestHttpException('Hanya pembayaran berstatus VERIFIED yang dapat di-refund.');
            }

            $refund = Refund::create([
                'payment_id' => $payment->id,
                'refund_amount' => $data['refund_amount'],
                'reason' => $data['reason'],
                'is_processed' => true,
                'processed_at' => now(),
            ]);

            $payment->update(['status' => 'REFUNDED']);

            // Sesuaikan outstanding balance order jika ada
            if ($payment->sales_order_id) {
                $order = SalesOrder::lockForUpdate()->find($payment->sales_order_id);
                if ($order) {
                    $totalVerified = Payment::where('sales_order_id', $order->id)
                        ->where('status', 'VERIFIED')
                        ->sum('amount');
                    $order->total_paid_amount = $totalVerified;
                    $order->outstanding_balance = max(0, (float) $order->total_order_price - (float) $totalVerified);
                    $order->save();
                }
            }

            return $refund->load('payment');
        });
    }

    /**
     * Ringkasan keuangan dealer (Summary).
     */
    public function getFinancialSummary(): array
    {
        $totalRevenue = Payment::where('status', 'VERIFIED')->sum('amount');
        $pendingPayments = Payment::where('status', 'PENDING_VERIFICATION')->count();
        $totalRefunded = Refund::where('is_processed', true)->sum('refund_amount');

        return [
            'totalRevenue' => (float) $totalRevenue,
            'pendingVerificationCount' => $pendingPayments,
            'totalRefunded' => (float) $totalRefunded,
            'netRevenue' => (float) ($totalRevenue - $totalRefunded),
        ];
    }
}

