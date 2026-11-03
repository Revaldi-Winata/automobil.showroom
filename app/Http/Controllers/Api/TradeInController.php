<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SalesOrder;
use App\Models\TradeInRecord;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TradeInController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = TradeInRecord::with(['salesOrder.customer', 'salesOrder.vehicle.variant.model.brand']);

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

    public function show(int $id): JsonResponse
    {
        $record = TradeInRecord::with(['salesOrder.customer', 'salesOrder.vehicle.variant.model.brand'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $record,
        ]);
    }

    public function recordAppraisal(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'salesOrderId' => 'required|exists:sales_orders,id|unique:trade_in_records,sales_order_id',
            'vehicleBrand' => 'required|string|max:100',
            'vehicleModel' => 'required|string|max:100',
            'manufactureYear' => 'required|integer',
            'odometerReading' => 'required|integer',
            'licensePlate' => 'required|string|max:20',
            'overallCondition' => 'required|string|max:100',
            'inspectionReport' => 'nullable|string',
            'appraisedValue' => 'required|numeric',
        ]);

        $record = TradeInRecord::create([
            'sales_order_id' => $validated['salesOrderId'],
            'vehicle_brand' => $validated['vehicleBrand'],
            'vehicle_model' => $validated['vehicleModel'],
            'manufacture_year' => $validated['manufactureYear'],
            'odometer_reading' => $validated['odometerReading'],
            'license_plate' => $validated['licensePlate'],
            'overall_condition' => $validated['overallCondition'],
            'inspection_report' => $validated['inspectionReport'] ?? null,
            'appraised_value' => $validated['appraisedValue'],
            'status' => 'APPRAISED',
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $record->load('salesOrder'),
        ], 201);
    }

    public function approve(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'approved' => 'required|boolean',
            'notes' => 'nullable|string',
        ]);

        return DB::transaction(function () use ($id, $validated) {
            $record = TradeInRecord::lockForUpdate()->findOrFail($id);
            $newStatus = $validated['approved'] ? 'ACCEPTED' : 'REJECTED';

            $record->update(['status' => $newStatus]);

            // Jika ACCEPTED, sesuaikan trade_in_allowance pada SalesOrder terkait
            if ($validated['approved']) {
                $order = SalesOrder::lockForUpdate()->find($record->sales_order_id);
                if ($order) {
                    $order->trade_in_allowance = $record->appraised_value;
                    $order->total_order_price = max(0, (float) $order->vehicle_price - (float) $order->discount_applied - (float) $record->appraised_value + (float) $order->additional_costs);
                    $order->outstanding_balance = max(0, (float) $order->total_order_price - (float) $order->total_paid_amount);
                    $order->save();
                }
            }

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'data' => $record->load('salesOrder'),
            ]);
        });
    }
}

