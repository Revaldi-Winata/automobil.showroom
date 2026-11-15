<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\FinancingApplication;
use App\Services\FinancingAndDiscountService;
use App\Services\PaymentTransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class FinancingController extends Controller
{
    public function __construct(
        protected FinancingAndDiscountService $financingService,
        protected PaymentTransactionService $paymentService
    ) {}

    public function calculateSimulation(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'vehiclePrice' => 'required|numeric|min:1',
            'downPaymentPercentage' => 'required|numeric|min:0|max:100',
            'tenorMonths' => 'required|integer|in:12,24,36,48,60',
            'annualInterestRate' => 'required|numeric|min:0',
        ]);

        $params = [
            'vehicle_price' => $validated['vehiclePrice'],
            'down_payment_percentage' => $validated['downPaymentPercentage'],
            'tenor_months' => $validated['tenorMonths'],
            'annual_interest_rate' => $validated['annualInterestRate'],
        ];

        $result = $this->financingService->calculateSimulation($params);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $result,
        ]);
    }

    public function getApplications(Request $request): JsonResponse
    {
        $query = FinancingApplication::with([
            'salesOrder.customer',
            'salesOrder.vehicle.variant.model.brand',
        ]);

        if ($request->filled('status') && $request->query('status') !== 'ALL') {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('salesOrderId')) {
            $query->where('sales_order_id', $request->query('salesOrderId'));
        }

        $items = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => $items,
                'total' => $items->count(),
            ],
        ]);
    }

    public function getApplicationById(int $id): JsonResponse
    {
        $app = FinancingApplication::with([
            'salesOrder.customer',
            'salesOrder.vehicle.variant.model.brand',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $app,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $allowedRoles = ['SALES', 'SALES_MANAGER', 'FINANCE_STAFF', 'MANAGEMENT', 'ADMIN'];
        if (!in_array($user->role, $allowedRoles, true)) {
            throw new AccessDeniedHttpException('Anda tidak memiliki wewenang untuk mengajukan aplikasi leasing.');
        }

        $validated = $request->validate([
            'salesOrderId' => 'required|exists:sales_orders,id|unique:financing_applications,sales_order_id',
            'leasingProviderName' => 'required|string|max:100',
            'downPayment' => 'required|numeric|min:0',
            'financedAmount' => 'required|numeric|min:1',
            'tenorMonths' => 'required|integer|in:12,24,36,48,60',
            'annualInterestRate' => 'required|numeric|min:0',
            'estimatedMonthlyCost' => 'required|numeric|min:1',
            'approvalNotes' => 'nullable|string',
        ]);

        $app = FinancingApplication::create([
            'sales_order_id' => $validated['salesOrderId'],
            'leasing_provider_name' => $validated['leasingProviderName'],
            'down_payment' => $validated['downPayment'],
            'financed_amount' => $validated['financedAmount'],
            'tenor_months' => $validated['tenorMonths'],
            'annual_interest_rate' => $validated['annualInterestRate'],
            'estimated_monthly_cost' => $validated['estimatedMonthlyCost'],
            'status' => 'SUBMITTED',
            'approval_notes' => $validated['approvalNotes'] ?? null,
        ]);

        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'CREATE_FINANCING_APPLICATION',
            'module' => 'FINANCING',
            'record_id' => $app->id,
            'payload' => json_encode([
                'sales_order_id' => $app->sales_order_id,
                'leasing_provider' => $app->leasing_provider_name,
                'financed_amount' => $app->financed_amount,
            ]),
            'ip_address' => request()->ip(),
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Aplikasi leasing berhasil diajukan dan diteruskan ke lembaga pembiayaan.',
            'data' => $app->load(['salesOrder.customer', 'salesOrder.vehicle.variant.model.brand']),
        ], 201);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $user = $request->user();

        // RBAC: Update status leasing hanya untuk Finance, Management, Admin
        $allowedRoles = ['FINANCE_STAFF', 'MANAGEMENT', 'ADMIN'];
        if (!in_array($user->role, $allowedRoles, true)) {
            throw new AccessDeniedHttpException('Hanya Staf Keuangan atau Manajemen yang berwenang memperbarui status aplikasi pembiayaan.');
        }

        $validated = $request->validate([
            'status' => 'required|in:SUBMITTED,SURVEY_IN_PROGRESS,UNDER_REVIEW,APPROVED,REJECTED,DISBURSED',
            'approvalNotes' => 'nullable|string',
            'autoRecordDisbursement' => 'nullable|boolean',
        ]);

        $app = FinancingApplication::with(['salesOrder'])->findOrFail($id);

        $oldStatus = $app->status;
        $newStatus = $validated['status'] === 'UNDER_REVIEW' ? 'SURVEY_IN_PROGRESS' : $validated['status'];
        $app->status = $newStatus;

        if (isset($validated['approvalNotes'])) {
            $app->approval_notes = $validated['approvalNotes'];
        }
        $app->save();

        // Jika status beralih ke DISBURSED dan autoRecordDisbursement aktif
        $disbursementPayment = null;
        if ($newStatus === 'DISBURSED' && !empty($validated['autoRecordDisbursement']) && $app->sales_order_id) {
            $payment = $this->paymentService->recordPayment([
                'sales_order_id' => $app->sales_order_id,
                'amount' => (float) $app->financed_amount,
                'payment_type' => 'SETTLEMENT',
                'payment_method' => 'LEASING_DISBURSEMENT',
                'reference_proof' => "Pencairan Giro {$app->leasing_provider_name} - PO Settled",
            ], $user);

            // Verifikasi langsung oleh kasir keuangan
            $disbursementPayment = $this->paymentService->verifyPayment(
                $payment->id,
                'VERIFIED',
                $user,
                "Pencairan kredit otomatis dari lembaga {$app->leasing_provider_name} senilai Rp " . number_format($app->financed_amount, 0, ',', '.')
            );
        }

        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'UPDATE_FINANCING_STATUS',
            'module' => 'FINANCING',
            'record_id' => $app->id,
            'payload' => json_encode([
                'old_status' => $oldStatus,
                'new_status' => $newStatus,
                'notes' => $validated['approvalNotes'] ?? null,
                'disbursement_recorded' => $disbursementPayment ? true : false,
            ]),
            'ip_address' => request()->ip(),
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Status aplikasi pembiayaan berhasil diperbarui menjadi {$newStatus}.",
            'data' => [
                'application' => $app->load(['salesOrder.customer', 'salesOrder.vehicle.variant.model.brand']),
                'disbursementPayment' => $disbursementPayment,
            ],
        ]);
    }
}
