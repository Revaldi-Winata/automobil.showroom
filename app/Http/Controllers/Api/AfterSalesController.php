<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AfterSalesMapper;
use App\Services\AfterSalesService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpException;

class AfterSalesController extends Controller
{
    public function __construct(
        private readonly AfterSalesService $afterSalesService
    ) {}

    public function summary(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $this->afterSalesService->getSummary(),
        ]);
    }

    public function getEligibleOrders(): JsonResponse
    {
        $orders = $this->afterSalesService->getEligibleOrders()
            ->map(fn ($order) => AfterSalesMapper::eligibleOrder($order))
            ->values();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $orders,
        ]);
    }

    public function getHandovers(Request $request): JsonResponse
    {
        $user = $request->user();
        $customerUserId = $user && $user->role === 'CUSTOMER' ? $user->id : null;
        $status = $request->filled('status') ? (string) $request->query('status') : null;
        $handovers = $this->afterSalesService->getHandovers($status, $customerUserId)
            ->map(fn ($handover) => AfterSalesMapper::handover($handover))
            ->values();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $handovers,
        ]);
    }

    public function getHandoverById(Request $request, int $id): JsonResponse
    {
        $handover = $this->afterSalesService->getHandoverById($id);
        $user = $request->user();
        if ($user && $user->role === 'CUSTOMER' && (int) ($handover->salesOrder?->customer?->user_id ?? 0) !== (int) $user->id) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda tidak memiliki akses ke data serah terima ini.',
            ], 403);
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => AfterSalesMapper::handover($handover),
        ]);
    }

    public function scheduleHandover(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'salesOrderId' => 'required|integer|min:1|exists:sales_orders,id|unique:vehicle_handovers,sales_order_id',
            'scheduledDate' => 'required|date|after_or_equal:today',
            'notes' => 'nullable|string|max:1000',
        ]);

        try {
            $handover = $this->afterSalesService->scheduleHandover($validated);

            return response()->json([
                'success' => true,
                'statusCode' => 201,
                'data' => AfterSalesMapper::handover($handover),
            ], 201);
        } catch (HttpException $e) {
            return $this->errorResponse($e);
        }
    }

    public function rescheduleHandover(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'scheduledDate' => 'required|date|after_or_equal:today',
            'notes' => 'nullable|string|max:1000',
        ]);

        try {
            $handover = $this->afterSalesService->rescheduleHandover($id, $validated);

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'data' => AfterSalesMapper::handover($handover),
            ]);
        } catch (HttpException $e) {
            return $this->errorResponse($e);
        }
    }

    public function completeHandover(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'actualHandoverDate' => 'nullable|date',
            'checklist' => 'required|array',
            'customerSignUrl' => 'nullable|string|max:255',
            'notes' => 'nullable|string|max:1000',
        ]);

        try {
            $handover = $this->afterSalesService->completeHandover($id, $validated);

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'data' => AfterSalesMapper::handover($handover),
            ]);
        } catch (HttpException $e) {
            return $this->errorResponse($e);
        }
    }

    public function getWarranties(Request $request): JsonResponse
    {
        $user = $request->user();
        $customerUserId = $user && $user->role === 'CUSTOMER' ? $user->id : null;
        $vehicleId = $request->filled('vehicleId') ? (int) $request->query('vehicleId') : null;
        $warranties = $this->afterSalesService->getWarranties($vehicleId, $customerUserId)
            ->map(fn ($warranty) => AfterSalesMapper::warranty($warranty))
            ->values();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $warranties,
        ]);
    }

    public function getWarrantyById(Request $request, int $id): JsonResponse
    {
        $warranty = $this->afterSalesService->getWarrantyById($id);
        $user = $request->user();
        if ($user && $user->role === 'CUSTOMER') {
            $ownsVehicle = $warranty->vehicle?->salesOrders?->contains(
                fn ($so) => (int) ($so->customer?->user_id ?? 0) === (int) $user->id
            ) ?? false;
            if (! $ownsVehicle) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 403,
                    'message' => 'Anda tidak memiliki akses ke kartu garansi ini.',
                ], 403);
            }
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => AfterSalesMapper::warranty($warranty),
        ]);
    }

    public function getReminders(Request $request): JsonResponse
    {
        $user = $request->user();
        $customerUserId = $user && $user->role === 'CUSTOMER' ? $user->id : null;
        $isSent = $request->has('isSent')
            ? filter_var($request->query('isSent'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE)
            : null;
        $customerId = $request->filled('customerId') ? (int) $request->query('customerId') : null;
        $reminders = $this->afterSalesService->getReminders($isSent, $customerId, $customerUserId)
            ->map(fn ($reminder) => AfterSalesMapper::reminder($reminder))
            ->values();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $reminders,
        ]);
    }

    public function getVehicles(Request $request): JsonResponse
    {
        $user = $request->user();
        $vehicles = $this->afterSalesService->getCustomerVehicles($user->id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $vehicles,
        ]);
    }

    public function createReminder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customerId' => 'required|integer|min:1|exists:customers,id',
            'reminderDate' => 'required|date',
            'serviceMileage' => 'required|integer|min:1|max:1000000',
            'reminderNotes' => 'required|string|max:255',
        ]);

        $reminder = $this->afterSalesService->createReminder($validated);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => AfterSalesMapper::reminder($reminder),
        ], 201);
    }

    public function markReminderSent(int $id): JsonResponse
    {
        $reminder = $this->afterSalesService->markReminderSent($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => AfterSalesMapper::reminder($reminder),
        ]);
    }

    private function errorResponse(HttpException $e): JsonResponse
    {
        $status = $e->getStatusCode();

        return response()->json([
            'success' => false,
            'statusCode' => $status,
            'message' => $e->getMessage(),
        ], $status);
    }
}
