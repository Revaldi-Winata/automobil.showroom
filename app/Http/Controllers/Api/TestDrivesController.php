<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TestDrive;
use App\Services\TestDriveScheduleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TestDrivesController extends Controller
{
    public function __construct(
        protected TestDriveScheduleService $testDriveService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = TestDrive::with(['customer', 'vehicle.variant.model.brand', 'assignedSales', 'claimedBy']);

        $user = $request->user();
        if ($user && $user->role === 'CUSTOMER') {
            $query->whereHas('customer', function ($q) use ($user) {
                $q->where('user_id', $user->id);
            });
        } elseif ($user && $user->role === 'SALES') {
            $query->where('assigned_sales_id', $user->id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        $items = $query->orderBy('scheduled_date', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $items,
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $testDrive = TestDrive::with(['customer', 'vehicle.variant.model.brand', 'assignedSales', 'claimedBy'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $testDrive,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'vehicleId' => 'required|exists:vehicles,id',
            'customerId' => 'nullable|exists:customers,id',
            'scheduledDate' => 'required|date',
            'driverLicenseNo' => 'required|string|max:50',
            'bookingSource' => 'nullable|in:OFFLINE_WALKIN,CUSTOMER_SELF,SALES_ONLINE',
            'assignedSalesId' => 'nullable|exists:users,id',
            'salesNotes' => 'nullable|string',
        ]);

        $data = [
            'vehicle_id' => $validated['vehicleId'],
            'customer_id' => $validated['customerId'] ?? null,
            'scheduled_date' => $validated['scheduledDate'],
            'driver_license_no' => $validated['driverLicenseNo'],
            'booking_source' => $validated['bookingSource'] ?? 'CUSTOMER_SELF',
            'assigned_sales_id' => $validated['assignedSalesId'] ?? null,
            'sales_notes' => $validated['salesNotes'] ?? null,
        ];

        $testDrive = $this->testDriveService->createTestDrive($data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $testDrive,
        ], 201);
    }

    public function claim(Request $request, int $id): JsonResponse
    {
        $testDrive = $this->testDriveService->claimTestDrive($id, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $testDrive,
        ]);
    }

    public function startSession(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'startOdometer' => 'required|integer|min:0',
            'preInspectionNotes' => 'nullable|string',
            'assignedSalesId' => 'nullable|exists:users,id',
        ]);

        $data = [
            'start_odometer' => $validated['startOdometer'],
            'pre_inspection_notes' => $validated['preInspectionNotes'] ?? null,
            'assigned_sales_id' => $validated['assignedSalesId'] ?? null,
        ];

        $testDrive = $this->testDriveService->startTestDriveSession($id, $data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $testDrive,
        ]);
    }

    public function completeSession(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'endOdometer' => 'required|integer|min:0',
            'postConditionStatus' => 'required|in:AMAN_NORMAL,BARET_RINGAN,INSIDEN_RUSAK',
            'incidentNotes' => 'nullable|string',
            'customerFeedback' => 'nullable|string',
            'salesNotes' => 'nullable|string',
        ]);

        $data = [
            'end_odometer' => $validated['endOdometer'],
            'post_condition_status' => $validated['postConditionStatus'],
            'incident_notes' => $validated['incidentNotes'] ?? null,
            'customer_feedback' => $validated['customerFeedback'] ?? null,
            'sales_notes' => $validated['salesNotes'] ?? null,
        ];

        $testDrive = $this->testDriveService->completeTestDriveSession($id, $data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $testDrive,
        ]);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:CONFIRMED,RESCHEDULED,CANCELLED',
            'rescheduledDate' => 'nullable|date',
            'salesNotes' => 'nullable|string',
        ]);

        $data = [
            'status' => $validated['status'],
            'rescheduled_date' => $validated['rescheduledDate'] ?? null,
            'sales_notes' => $validated['salesNotes'] ?? null,
        ];

        $testDrive = $this->testDriveService->updateStatus($id, $data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $testDrive,
        ]);
    }

    public function complete(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'customerFeedback' => 'required|string',
            'salesNotes' => 'nullable|string',
        ]);

        $data = [
            'customer_feedback' => $validated['customerFeedback'],
            'sales_notes' => $validated['salesNotes'] ?? null,
        ];

        $testDrive = $this->testDriveService->completeTestDrive($id, $data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $testDrive,
        ]);
    }
}

