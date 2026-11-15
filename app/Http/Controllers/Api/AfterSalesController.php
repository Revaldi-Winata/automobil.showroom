<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceReminder;
use App\Models\VehicleHandover;
use App\Models\Warranty;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AfterSalesController extends Controller
{
    public function summary(): JsonResponse
    {
        $completedCount = VehicleHandover::where('status', 'COMPLETED')->count();
        $handoversCount = VehicleHandover::where('status', 'SCHEDULED')->count();
        $warrantiesCount = Warranty::where('status', 'ACTIVE')->count();
        $remindersCount = ServiceReminder::where('is_sent', false)->count();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'totalCompleted' => $completedCount,
                'totalScheduled' => $handoversCount,
                'scheduledHandovers' => $handoversCount,
                'activeWarranties' => $warrantiesCount,
                'pendingReminders' => $remindersCount,
            ],
        ]);
    }

    public function getHandovers(Request $request): JsonResponse
    {
        $query = VehicleHandover::with(['salesOrder.customer', 'vehicle.variant.model.brand']);

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        $handovers = $query->orderBy('scheduled_date', 'asc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $handovers,
        ]);
    }

    public function getEligibleOrders(): JsonResponse
    {
        $existingHandoverOrderIds = VehicleHandover::pluck('sales_order_id')->toArray();

        $eligibleOrders = \App\Models\SalesOrder::with(['customer', 'vehicle.variant.model.brand'])
            ->where('status', 'PAID')
            ->whereNotIn('id', $existingHandoverOrderIds)
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $eligibleOrders,
        ]);
    }

    public function getHandoverById(int $id): JsonResponse
    {
        $handover = VehicleHandover::with([
            'salesOrder.customer',
            'vehicle.variant.model.brand',
            'vehicle.warranties',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $handover,
        ]);
    }

    public function scheduleHandover(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'salesOrderId' => 'required|exists:sales_orders,id|unique:vehicle_handovers,sales_order_id',
            'scheduledDate' => 'required|date',
            'notes' => 'nullable|string',
        ]);

        $order = \App\Models\SalesOrder::findOrFail($validated['salesOrderId']);

        if ($order->status !== 'PAID') {
            return response()->json([
                'success' => false,
                'message' => 'Serah terima kendaraan (BASTK) hanya dapat didaftarkan untuk Surat Pesanan (SPK) yang telah lunas (status PAID).',
            ], 422);
        }

        $handover = VehicleHandover::create([
            'sales_order_id' => $order->id,
            'vehicle_id' => $order->vehicle_id,
            'scheduled_date' => $validated['scheduledDate'],
            'status' => 'SCHEDULED',
            'notes' => $validated['notes'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $handover->load(['salesOrder.customer', 'vehicle.variant.model.brand']),
        ], 201);
    }

    public function completeHandover(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'actualHandoverDate' => 'nullable|date',
            'checklist' => 'required|array',
            'customerSignUrl' => 'nullable|string',
            'notes' => 'nullable|string',
        ]);

        $handover = VehicleHandover::with(['salesOrder', 'vehicle'])->findOrFail($id);

        return \Illuminate\Support\Facades\DB::transaction(function () use ($handover, $validated) {
            $handover->update([
                'status' => 'COMPLETED',
                'actual_handover_date' => $validated['actualHandoverDate'] ?? now(),
                'checklist_document' => json_encode($validated['checklist']),
                'customer_sign_url' => $validated['customerSignUrl'] ?? null,
                'notes' => $validated['notes'] ?? $handover->notes,
            ]);

            // Auto-generate warranty for the vehicle
            $warrantyCode = 'WAR-' . now()->format('Ymd') . '-' . str_pad((string) mt_rand(100, 999), 3, '0', STR_PAD_LEFT);
            Warranty::firstOrCreate(
                ['vehicle_id' => $handover->vehicle_id],
                [
                    'warranty_code' => $warrantyCode,
                    'duration_months' => 36,
                    'max_mileage' => 100000,
                    'start_date' => now(),
                    'end_date' => now()->addMonths(36),
                    'status' => 'ACTIVE',
                    'terms' => 'Garansi Resmi Pabrikan 3 Tahun / 100.000 KM AutoMobil IMS',
                ]
            );

            // Auto-generate Service Reminder perdana (30 hari / 1.000 KM)
            ServiceReminder::firstOrCreate(
                [
                    'customer_id' => $handover->salesOrder->customer_id,
                    'service_mileage' => 1000,
                ],
                [
                    'reminder_date' => now()->addDays(30),
                    'reminder_notes' => 'Servis berkala perdana 1.000 KM / 1 bulan setelah penyerahan unit.',
                    'is_sent' => false,
                ]
            );

            // Update sales order to DELIVERED and vehicle to SOLD
            $handover->salesOrder->update(['status' => 'DELIVERED']);
            $handover->vehicle->update(['status' => 'SOLD']);

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'data' => $handover->load(['salesOrder.customer', 'vehicle.variant.model.brand']),
            ]);
        });
    }

    public function getWarranties(Request $request): JsonResponse
    {
        $query = Warranty::with(['vehicle.variant.model.brand']);

        if ($request->filled('vehicleId')) {
            $query->where('vehicle_id', $request->query('vehicleId'));
        }

        $warranties = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $warranties,
        ]);
    }

    public function getWarrantyById(int $id): JsonResponse
    {
        $warranty = Warranty::with(['vehicle.variant.model.brand'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $warranty,
        ]);
    }

    public function getReminders(Request $request): JsonResponse
    {
        $query = ServiceReminder::with('customer');

        if ($request->has('isSent')) {
            $query->where('is_sent', filter_var($request->query('isSent'), FILTER_VALIDATE_BOOLEAN));
        }

        if ($request->filled('customerId')) {
            $query->where('customer_id', $request->query('customerId'));
        }

        $reminders = $query->orderBy('reminder_date', 'asc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $reminders,
        ]);
    }

    public function createReminder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customerId' => 'required|exists:customers,id',
            'reminderDate' => 'required|date',
            'serviceMileage' => 'required|integer',
            'reminderNotes' => 'required|string|max:255',
        ]);

        $reminder = ServiceReminder::create([
            'customer_id' => $validated['customerId'],
            'reminder_date' => $validated['reminderDate'],
            'service_mileage' => $validated['serviceMileage'],
            'reminder_notes' => $validated['reminderNotes'],
            'is_sent' => false,
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $reminder->load('customer'),
        ], 201);
    }

    public function markReminderSent(int $id): JsonResponse
    {
        $reminder = ServiceReminder::findOrFail($id);
        $reminder->update(['is_sent' => true]);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $reminder->load('customer'),
        ]);
    }
}

