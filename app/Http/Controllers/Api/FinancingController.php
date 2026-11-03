<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FinancingApplication;
use App\Services\FinancingAndDiscountService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FinancingController extends Controller
{
    public function __construct(
        protected FinancingAndDiscountService $financingService
    ) {}

    public function calculateSimulation(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'vehiclePrice' => 'required|numeric',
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
        $query = FinancingApplication::with(['salesOrder.customer', 'salesOrder.vehicle.variant.model.brand']);

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        $items = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $items,
        ]);
    }

    public function getApplicationById(int $id): JsonResponse
    {
        $app = FinancingApplication::with(['salesOrder.customer', 'salesOrder.vehicle.variant.model.brand'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $app,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'salesOrderId' => 'required|exists:sales_orders,id|unique:financing_applications,sales_order_id',
            'leasingProviderName' => 'required|string|max:100',
            'downPayment' => 'required|numeric',
            'financedAmount' => 'required|numeric',
            'tenorMonths' => 'required|integer',
            'annualInterestRate' => 'required|numeric',
            'estimatedMonthlyCost' => 'required|numeric',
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

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $app->load('salesOrder'),
        ], 201);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:SUBMITTED,UNDER_REVIEW,APPROVED,REJECTED,CANCELLED',
            'approvalNotes' => 'nullable|string',
        ]);

        $app = FinancingApplication::findOrFail($id);
        $app->status = $validated['status'];
        if (isset($validated['approvalNotes'])) {
            $app->approval_notes = $validated['approvalNotes'];
        }
        $app->save();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $app->load('salesOrder'),
        ]);
    }
}

