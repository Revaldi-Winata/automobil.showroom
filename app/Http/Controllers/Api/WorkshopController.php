<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\WorkOrder;
use App\Services\WorkshopWorkOrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WorkshopController extends Controller
{
    public function __construct(
        protected WorkshopWorkOrderService $workshopService
    ) {}

    public function summary(): JsonResponse
    {
        $requested = WorkOrder::where('status', 'REQUESTED')->count();
        $inProgress = WorkOrder::where('status', 'IN_PROGRESS')->count();
        $completed = WorkOrder::where('status', 'COMPLETED')->count();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'requestedCount' => $requested,
                'inProgressCount' => $inProgress,
                'completedCount' => $completed,
                'totalActive' => $requested + $inProgress,
            ],
        ]);
    }

    public function getMechanics(): JsonResponse
    {
        $mechanics = User::where('role', 'WORKSHOP_STAFF')
            ->where('is_active', true)
            ->get(['id', 'full_name', 'email', 'phone', 'role']);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $mechanics,
        ]);
    }

    public function getWorkOrders(Request $request): JsonResponse
    {
        $query = WorkOrder::with([
            'customer',
            'vehicle.variant.model.brand',
            'assignedMechanic',
            'partsUsed.sparePart',
        ]);

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('mechanicId')) {
            $query->where('assigned_mechanic_id', $request->query('mechanicId'));
        }

        $items = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $items,
        ]);
    }

    public function getWorkOrderById(int $id): JsonResponse
    {
        $workOrder = WorkOrder::with([
            'customer',
            'vehicle.variant.model.brand',
            'assignedMechanic',
            'partsUsed.sparePart',
            'payments',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $workOrder,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customerId' => 'required|exists:customers,id',
            'vehicleId' => 'required|exists:vehicles,id',
            'assignedMechanicId' => 'nullable|exists:users,id',
            'currentMileage' => 'required|integer',
            'customerComplaint' => 'required|string',
            'scheduledDate' => 'nullable|date',
        ]);

        $data = [
            'customer_id' => $validated['customerId'],
            'vehicle_id' => $validated['vehicleId'],
            'assigned_mechanic_id' => $validated['assignedMechanicId'] ?? null,
            'current_mileage' => $validated['currentMileage'],
            'customer_complaint' => $validated['customerComplaint'],
            'scheduled_date' => $validated['scheduledDate'] ?? null,
        ];

        $order = $this->workshopService->createWorkOrder($data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $order,
        ], 201);
    }

    public function addPart(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'sparePartId' => 'required|exists:spare_parts,id',
            'quantity' => 'required|integer|min:1',
        ]);

        $data = [
            'spare_part_id' => $validated['sparePartId'],
            'quantity' => $validated['quantity'],
        ];

        $order = $this->workshopService->addPartToWorkOrder($id, $data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $order,
        ], 201);
    }

    public function start(Request $request, int $id): JsonResponse
    {
        $order = $this->workshopService->startWorkOrder($id, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Pengerjaan Work Order #{$order->order_number} berhasil dimulai dan stok suku cadang dikurangi secara atomik.",
            'data' => $order,
        ]);
    }

    public function complete(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'laborCost' => 'nullable|numeric',
            'diagnosticResult' => 'required|string',
            'actionsTaken' => 'required|string',
        ]);

        $data = [
            'labor_cost' => $validated['laborCost'] ?? null,
            'diagnostic_result' => $validated['diagnosticResult'],
            'actions_taken' => $validated['actionsTaken'],
        ];

        $order = $this->workshopService->completeWorkOrder($id, $data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $order,
        ]);
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        $order = $this->workshopService->cancelWorkOrder($id, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Work Order #{$order->order_number} dibatalkan dan suku cadang dipulihkan ke stok inventaris.",
            'data' => $order,
        ]);
    }
}

