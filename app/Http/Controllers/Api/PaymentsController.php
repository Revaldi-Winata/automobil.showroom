<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Services\PaymentTransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class PaymentsController extends Controller
{
    public function __construct(
        protected PaymentTransactionService $paymentService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Payment::with([
            'salesOrder.customer',
            'salesOrder.vehicle.variant.model.brand',
            'salesOrder.vehicle.statusHistories',
            'salesOrder.onlineSales',
            'salesOrder.offlineSales',
            'salesOrder.booking.quotation.lead',
            'workOrder.customer',
            'workOrder.mechanic',
            'workOrder.partsUsed.sparePart',
            'sparePartSale.items.sparePart',
            'verifiedBy',
            'refund.processedBy',
        ]);

        if ($request->filled('status') && $request->query('status') !== 'ALL') {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('category') && $request->query('category') !== 'ALL') {
            $query->where('transaction_category', $request->query('category'));
        }

        if ($request->filled('salesOrderId')) {
            $query->where('sales_order_id', $request->query('salesOrderId'));
        }

        if ($request->filled('workOrderId')) {
            $query->where('work_order_id', $request->query('workOrderId'));
        }

        if ($request->filled('startDate')) {
            $query->where(function($q) use ($request) {
                $q->whereDate('paid_at', '>=', $request->query('startDate'))
                  ->orWhere(function($sq) use ($request) {
                      $sq->whereNull('paid_at')->whereDate('created_at', '>=', $request->query('startDate'));
                  });
            });
        }

        if ($request->filled('endDate')) {
            $query->where(function($q) use ($request) {
                $q->whereDate('paid_at', '<=', $request->query('endDate'))
                  ->orWhere(function($sq) use ($request) {
                      $sq->whereNull('paid_at')->whereDate('created_at', '<=', $request->query('endDate'));
                  });
            });
        }

        if ($request->filled('date')) {
            $query->where(function($q) use ($request) {
                $q->whereDate('paid_at', $request->query('date'))
                  ->orWhere(function($sq) use ($request) {
                      $sq->whereNull('paid_at')->whereDate('created_at', $request->query('date'));
                  });
            });
        }

        $payments = $query->orderBy('paid_at', 'desc')->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => $payments,
                'total' => $payments->count(),
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $payment = Payment::with([
            'salesOrder.customer',
            'salesOrder.vehicle.variant.model.brand',
            'salesOrder.vehicle.statusHistories',
            'salesOrder.onlineSales',
            'salesOrder.offlineSales',
            'salesOrder.booking.quotation.lead',
            'workOrder.customer',
            'workOrder.mechanic',
            'workOrder.partsUsed.sparePart',
            'sparePartSale.items.sparePart',
            'verifiedBy',
            'refund.processedBy',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $payment,
        ]);
    }

    public function receipt(int $id): JsonResponse
    {
        $receipt = $this->paymentService->getReceiptData($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $receipt,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $allowedRoles = ['SALES', 'FINANCE_STAFF', 'ADMIN', 'MANAGEMENT'];
        if (!in_array($user->role, $allowedRoles, true)) {
            throw new AccessDeniedHttpException('Anda tidak memiliki wewenang untuk mencatatkan setoran pembayaran.');
        }

        $validated = $request->validate([
            'salesOrderId' => 'nullable|exists:sales_orders,id',
            'workOrderId' => 'nullable|exists:work_orders,id',
            'sparePartSaleId' => 'nullable|exists:spare_part_sales,id',
            'transactionCategory' => 'nullable|in:SALES,WORKSHOP,SPARE_PARTS',
            'amount' => 'required|numeric|min:1',
            'cashReceived' => 'nullable|numeric|min:0',
            'paymentType' => 'required|in:BOOKING_FEE,DOWN_PAYMENT,SETTLEMENT,SERVICE_FEE,SPARE_PART_SALE',
            'paymentMethod' => 'required|in:BANK_TRANSFER,CASH,QRIS,DEBIT_CARD,CREDIT_CARD,LEASING_DISBURSEMENT',
            'referenceProof' => 'nullable|string|max:255',
        ]);

        if (empty($validated['salesOrderId']) && empty($validated['workOrderId']) && empty($validated['sparePartSaleId'])) {
            return response()->json([
                'success' => false,
                'message' => 'Wajib memilih Sales Order, Work Order, atau Nota Sparepart tujuan pembayaran.',
            ], 422);
        }

        $cashReceived = isset($validated['cashReceived']) ? (float) $validated['cashReceived'] : null;
        $changeAmount = $cashReceived !== null ? max(0, $cashReceived - (float) $validated['amount']) : null;

        $data = [
            'transaction_category' => $validated['transactionCategory'] ?? null,
            'sales_order_id' => $validated['salesOrderId'] ?? null,
            'work_order_id' => $validated['workOrderId'] ?? null,
            'spare_part_sale_id' => $validated['sparePartSaleId'] ?? null,
            'amount' => $validated['amount'],
            'cash_received' => $cashReceived,
            'change_amount' => $changeAmount,
            'payment_type' => $validated['paymentType'],
            'payment_method' => $validated['paymentMethod'],
            'reference_proof' => $validated['referenceProof'] ?? null,
        ];

        $payment = $this->paymentService->recordPayment($data, $user);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Pembayaran berhasil dicatat dan masuk antrean verifikasi kasir.',
            'data' => $payment,
        ], 201);
    }

    public function verify(Request $request, int $id): JsonResponse
    {
        $user = $request->user();

        // RBAC: Sales dilarang memverifikasi kas masuk! Hanya Finance Staff, Management, Admin.
        $allowedRoles = ['FINANCE_STAFF', 'MANAGEMENT', 'ADMIN'];
        if (!in_array($user->role, $allowedRoles, true)) {
            throw new AccessDeniedHttpException('Staf Sales dilarang memverifikasi kas masuk. Verifikasi hanya dapat dilakukan oleh Kasir/Finance atau Manajemen Showroom.');
        }

        $validated = $request->validate([
            'status' => 'required|in:VERIFIED,REJECTED',
            'notes' => 'nullable|string',
            'paymentMethod' => 'nullable|in:BANK_TRANSFER,CASH,QRIS,DEBIT_CARD,CREDIT_CARD,LEASING_DISBURSEMENT',
            'cashReceived' => 'nullable|numeric|min:0',
            'referenceProof' => 'nullable|string|max:255',
        ]);

        $payment = $this->paymentService->verifyPayment(
            $id,
            $validated['status'],
            $user,
            $validated['notes'] ?? null,
            [
                'payment_method' => $validated['paymentMethod'] ?? null,
                'cash_received' => $validated['cashReceived'] ?? null,
                'reference_proof' => $validated['referenceProof'] ?? null,
            ]
        );

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => $validated['status'] === 'VERIFIED'
                ? 'Pembayaran berhasil diverifikasi lunas dan pembukuan kasir telah diperbarui.'
                : 'Pembayaran ditolak.',
            'data' => $payment,
        ]);
    }

    public function refund(Request $request, int $id): JsonResponse
    {
        $user = $request->user();

        $allowedRoles = ['ADMIN', 'MANAGEMENT'];
        if (!in_array($user->role, $allowedRoles, true)) {
            throw new AccessDeniedHttpException('Hanya Administrator atau Manajer Finansial yang berwenang mengeksekusi pengembalian dana (Refund).');
        }

        $validated = $request->validate([
            'refundAmount' => 'required|numeric|min:1',
            'reason' => 'required|string|min:5',
        ]);

        $refund = $this->paymentService->refundPayment($id, [
            'refund_amount' => $validated['refundAmount'],
            'reason' => $validated['reason'],
        ], $user);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Pengembalian dana (Refund) berhasil disetujui dan saldo order disesuaikan.',
            'data' => $refund,
        ], 201);
    }

    public function summary(): JsonResponse
    {
        $summary = $this->paymentService->getFinancialSummary();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $summary,
        ]);
    }

    /**
     * Mengambil ringkasan analitik kasir harian terpusat (Showroom, Bengkel, Suku Cadang, Leasing).
     */
    public function dailyAnalytics(): JsonResponse
    {
        $analytics = $this->paymentService->getCashierDailySummary();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $analytics,
        ]);
    }

    /**
     * Mengambil daftar seluruh komisi SPK showroom (Online vs Offline).
     */
    public function commissions(Request $request): JsonResponse
    {
        $query = \App\Models\SalesOrder::with([
            'customer',
            'vehicle.variant.model.brand',
            'onlineSales',
            'offlineSales',
            'booking.quotation.lead',
            'payments',
        ]);

        if ($request->filled('status') && $request->query('status') !== 'ALL') {
            $query->where('commission_status', $request->query('status'));
        }

        if ($request->filled('channelSource') && $request->query('channelSource') !== 'ALL') {
            $query->where('channel_source', $request->query('channelSource'));
        }

        $orders = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => $orders,
                'total' => $orders->count(),
            ],
        ]);
    }

    /**
     * Memproses pencairan komisi oleh Staf Finance / Kasir / Admin.
     */
    public function disburseCommission(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $allowedRoles = ['FINANCE_STAFF', 'MANAGEMENT', 'ADMIN'];
        if (!in_array($user->role, $allowedRoles, true)) {
            throw new AccessDeniedHttpException('Hanya Staf Keuangan atau Manajemen yang berwenang mencairkan komisi sales.');
        }

        $validated = $request->validate([
            'notes' => 'nullable|string',
        ]);

        $order = $this->paymentService->disburseCommission($id, $user, $validated['notes'] ?? null);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Komisi sales berhasil dicairkan dan dibukukan.',
            'data' => $order,
        ]);
    }
}
