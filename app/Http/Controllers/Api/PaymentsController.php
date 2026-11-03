<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Services\PaymentTransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentsController extends Controller
{
    public function __construct(
        protected PaymentTransactionService $paymentService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Payment::with(['salesOrder.customer', 'workOrder.customer', 'verifiedBy']);

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('salesOrderId')) {
            $query->where('sales_order_id', $request->query('salesOrderId'));
        }

        if ($request->filled('workOrderId')) {
            $query->where('work_order_id', $request->query('workOrderId'));
        }

        $payments = $query->orderBy('paid_at', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $payments,
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $payment = Payment::with(['salesOrder.customer', 'workOrder.customer', 'verifiedBy', 'refund'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $payment,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'salesOrderId' => 'nullable|exists:sales_orders,id',
            'workOrderId' => 'nullable|exists:work_orders,id',
            'amount' => 'required|numeric|min:1',
            'paymentType' => 'required|in:BOOKING_FEE,DOWN_PAYMENT,SETTLEMENT,SERVICE_FEE',
            'paymentMethod' => 'required|in:BANK_TRANSFER,CASH,DEBIT_CARD,CREDIT_CARD,LEASING_DISBURSEMENT',
            'referenceProof' => 'nullable|string|max:255',
        ]);

        $data = [
            'sales_order_id' => $validated['salesOrderId'] ?? null,
            'work_order_id' => $validated['workOrderId'] ?? null,
            'amount' => $validated['amount'],
            'payment_type' => $validated['paymentType'],
            'payment_method' => $validated['paymentMethod'],
            'reference_proof' => $validated['referenceProof'] ?? null,
        ];

        $payment = $this->paymentService->recordPayment($data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $payment,
        ], 201);
    }

    public function verify(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:VERIFIED,REJECTED',
            'notes' => 'nullable|string',
        ]);

        $payment = $this->paymentService->verifyPayment($id, $validated['status'], $request->user(), $validated['notes'] ?? null);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $payment,
        ]);
    }

    public function refund(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'refundAmount' => 'required|numeric|min:1',
            'reason' => 'required|string',
        ]);

        $refund = $this->paymentService->refundPayment($id, [
            'refund_amount' => $validated['refundAmount'],
            'reason' => $validated['reason'],
        ], $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 201,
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
}

