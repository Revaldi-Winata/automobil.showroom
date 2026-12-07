<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SalesOrder;
use App\Models\TradeInRecord;
use App\Models\VehicleInboundProcurement;
use App\Models\VehicleVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TradeInController extends Controller
{
    /**
     * Mengambil daftar taksiran tukar tambah (Trade-In Records).
     * Mendukung pemfilteran status (ALL, PENDING_INSPECTION, APPRAISED, ACCEPTED, REJECTED)
     * dan pencarian teks bebas.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $summaryQuery = TradeInRecord::query();
        if ($user && $user->role === 'CUSTOMER') {
            $summaryQuery->whereHas('salesOrder.customer', function ($q) use ($user) {
                $q->where('user_id', $user->id);
            });
        }

        $summaryRow = $summaryQuery->selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN status = 'PENDING_INSPECTION' THEN 1 ELSE 0 END) as pending_inspection,
            SUM(CASE WHEN status = 'APPRAISED' THEN 1 ELSE 0 END) as appraised,
            SUM(CASE WHEN status = 'ACCEPTED' THEN 1 ELSE 0 END) as accepted,
            SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) as rejected
        ")->first();

        $query = TradeInRecord::with([
            'salesOrder.customer',
            'salesOrder.vehicle.variant.model.brand',
            'inboundProcurement',
        ]);

        if ($user && $user->role === 'CUSTOMER') {
            $query->whereHas('salesOrder.customer', function ($q) use ($user) {
                $q->where('user_id', $user->id);
            });
        }

        if ($request->filled('status') && $request->query('status') !== 'ALL') {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('search')) {
            $s = trim((string) $request->query('search'));
            $query->where(function ($q) use ($s) {
                $q->where('vehicle_brand', 'like', "%{$s}%")
                    ->orWhere('vehicle_model', 'like', "%{$s}%")
                    ->orWhere('license_plate', 'like', "%{$s}%")
                    ->orWhereHas('salesOrder', function ($soQ) use ($s) {
                        $soQ->where('order_number', 'like', "%{$s}%")
                            ->orWhereHas('customer', function ($cQ) use ($s) {
                                $cQ->where('full_name', 'like', "%{$s}%");
                            });
                    });
            });
        }

        $perPage = min(100, max(1, (int) ($request->query('limit') ?? $request->query('per_page') ?? 10)));
        $paginator = $query->orderBy('id', 'desc')->paginate($perPage);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => $paginator->items(),
                'total' => $paginator->total(),
                'meta' => [
                    'currentPage' => $paginator->currentPage(),
                    'perPage' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'lastPage' => $paginator->lastPage(),
                ],
                'summary' => [
                    'total' => (int) ($summaryRow->total ?? 0),
                    'pendingInspection' => (int) ($summaryRow->pending_inspection ?? 0),
                    'appraised' => (int) ($summaryRow->appraised ?? 0),
                    'accepted' => (int) ($summaryRow->accepted ?? 0),
                    'rejected' => (int) ($summaryRow->rejected ?? 0),
                ],
            ],
        ]);
    }

    /**
     * Mengambil rincian detail lembar taksiran unit trade-in.
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        if ($user && $user->role === 'WORKSHOP_STAFF') {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda tidak memiliki akses ke detail taksiran tukar tambah.',
            ], 403);
        }

        $record = TradeInRecord::with([
            'salesOrder.customer',
            'salesOrder.vehicle.variant.model.brand',
            'inboundProcurement',
        ])->findOrFail($id);

        if ($user && $user->role === 'CUSTOMER' && $record->salesOrder?->customer?->user_id !== $user->id) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda hanya dapat melihat taksiran tukar tambah milik Anda sendiri.',
            ], 403);
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $record,
        ]);
    }

    /**
     * Mendaftarkan permohonan awal tukar tambah berstatus PENDING_INSPECTION (Modul 04/06).
     */
    public function requestTradeIn(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'salesOrderId' => 'required|exists:sales_orders,id',
            'vehicleBrand' => 'required|string|max:100',
            'vehicleModel' => 'required|string|max:100',
            'manufactureYear' => 'required|integer|min:1980|max:2030',
            'odometerReading' => 'required|integer|min:0',
            'licensePlate' => 'required|string|max:20',
            'variantId' => 'nullable|exists:vehicle_variants,id',
            'vin' => 'nullable|string|max:50',
            'engineNumber' => 'nullable|string|max:50',
            'color' => 'nullable|string|max:50',
            'overallCondition' => 'nullable|string|max:100',
            'inspectionReport' => 'nullable|string',
            'appraisedValue' => 'nullable|numeric|min:0',
        ]);

        $user = $request->user();
        $order = SalesOrder::with('customer')->find($validated['salesOrderId']);
        if ($order && $user && $user->role === 'CUSTOMER' && (int) ($order->customer?->user_id ?? 0) !== (int) $user->id) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda hanya dapat mengajukan tukar tambah untuk Sales Order milik Anda sendiri.',
            ], 403);
        }

        if (!$order || in_array($order->status, ['CANCELLED', 'PAID', 'REFUNDED'])) {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Sales Order tidak aktif atau sudah lunas/dibatalkan.',
            ], 422);
        }

        $existing = TradeInRecord::where('sales_order_id', $validated['salesOrderId'])->first();
        if ($existing && $existing->status === 'ACCEPTED') {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Tukar tambah untuk Sales Order ini sudah disetujui sebelumnya.',
            ], 422);
        }

        $record = TradeInRecord::updateOrCreate(
            ['sales_order_id' => $validated['salesOrderId']],
            [
                'vehicle_brand' => $validated['vehicleBrand'],
                'vehicle_model' => $validated['vehicleModel'],
                'manufacture_year' => $validated['manufactureYear'],
                'odometer_reading' => $validated['odometerReading'],
                'license_plate' => $validated['licensePlate'],
                'variant_id' => $validated['variantId'] ?? null,
                'vin' => $validated['vin'] ?? null,
                'engine_number' => $validated['engineNumber'] ?? null,
                'color' => $validated['color'] ?? null,
                'overall_condition' => $validated['overallCondition'] ?? 'Good',
                'inspection_report' => $validated['inspectionReport'] ?? null,
                'appraised_value' => $validated['appraisedValue'] ?? 0,
                'status' => 'PENDING_INSPECTION',
            ]
        );

        $statusCode = $record->wasRecentlyCreated ? 201 : 200;

        return response()->json([
            'success' => true,
            'statusCode' => $statusCode,
            'message' => 'Permintaan tukar tambah berhasil dicatat dan masuk antrean inspeksi lapangan.',
            'data' => $record->load(['salesOrder.customer', 'salesOrder.vehicle.variant.model.brand', 'inboundProcurement']),
        ], $statusCode);
    }

    /**
     * Mendaftarkan lembar hasil inspeksi fisik lapangan dan mentransisikan status ke APPRAISED.
     */
    public function recordAppraisal(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'salesOrderId' => 'required|exists:sales_orders,id',
            'vehicleBrand' => 'required|string|max:100',
            'vehicleModel' => 'required|string|max:100',
            'manufactureYear' => 'required|integer|min:1980|max:2030',
            'odometerReading' => 'required|integer|min:0',
            'licensePlate' => 'required|string|max:20',
            'variantId' => 'nullable|exists:vehicle_variants,id',
            'vin' => 'nullable|string|max:50',
            'engineNumber' => 'nullable|string|max:50',
            'color' => 'nullable|string|max:50',
            'overallCondition' => 'required|string|max:100',
            'inspectionReport' => 'nullable|string',
            'appraisedValue' => 'required|numeric|min:0',
        ]);

        $user = $request->user();
        $order = SalesOrder::with('customer')->find($validated['salesOrderId']);
        if ($order && $user && $user->role === 'CUSTOMER' && (int) ($order->customer?->user_id ?? 0) !== (int) $user->id) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda hanya dapat mengajukan tukar tambah untuk Sales Order milik Anda sendiri.',
            ], 403);
        }

        if (!$order || in_array($order->status, ['CANCELLED', 'PAID', 'REFUNDED'])) {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Sales Order tidak aktif atau sudah lunas/dibatalkan.',
            ], 422);
        }

        $existing = TradeInRecord::where('sales_order_id', $validated['salesOrderId'])->first();
        if ($existing && $existing->status === 'ACCEPTED') {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Tukar tambah untuk Sales Order ini sudah disetujui sebelumnya.',
            ], 422);
        }

        $record = TradeInRecord::updateOrCreate(
            ['sales_order_id' => $validated['salesOrderId']],
            [
                'vehicle_brand' => $validated['vehicleBrand'],
                'vehicle_model' => $validated['vehicleModel'],
                'manufacture_year' => $validated['manufactureYear'],
                'odometer_reading' => $validated['odometerReading'],
                'license_plate' => $validated['licensePlate'],
                'variant_id' => $validated['variantId'] ?? null,
                'vin' => $validated['vin'] ?? null,
                'engine_number' => $validated['engineNumber'] ?? null,
                'color' => $validated['color'] ?? null,
                'overall_condition' => $validated['overallCondition'],
                'inspection_report' => $validated['inspectionReport'] ?? null,
                'appraised_value' => $validated['appraisedValue'],
                'status' => 'APPRAISED',
            ]
        );

        $statusCode = $record->wasRecentlyCreated ? 201 : 200;

        return response()->json([
            'success' => true,
            'statusCode' => $statusCode,
            'message' => 'Data appraisal berhasil dicatat berstatus APPRAISED menunggu persetujuan manager.',
            'data' => $record->load(['salesOrder.customer', 'salesOrder.vehicle.variant.model.brand', 'inboundProcurement']),
        ], $statusCode);
    }

    /**
     * Mengeksekusi keputusan persetujuan manajer secara atomik (DB::transaction & lockForUpdate).
     * Jika ACCEPTED:
     * - Memperbarui trade_in_allowance pada SalesOrder terkait.
     * - Menyesuaikan total_order_price dan outstanding_balance secara atomik.
     * - Menerbitkan tiket antrean pengadaan inbound Modul 01 (VehicleInboundProcurement USED_TRADE_IN).
     * Jika REJECTED:
     * - Mengembalikan status ke REJECTED dan me-reset trade_in_allowance jika sebelumnya terpasang.
     */
    public function approve(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        if (!$user || !in_array($user->role, ['ADMIN', 'MANAGEMENT'])) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Hanya Administrator atau Manajemen yang berwenang memberikan persetujuan taksiran tukar tambah.',
            ], 403);
        }

        $validated = $request->validate([
            'approved' => 'required|boolean',
            'notes' => 'nullable|string',
        ]);

        return DB::transaction(function () use ($id, $validated, $user) {
            $record = TradeInRecord::lockForUpdate()->findOrFail($id);

            if (in_array($record->status, ['ACCEPTED', 'REJECTED'])) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 422,
                    'message' => 'Status taksiran sudah diproses sebelumnya.',
                ], 422);
            }

            $order = SalesOrder::lockForUpdate()->find($record->sales_order_id);
            if (!$order || in_array($order->status, ['CANCELLED', 'PAID', 'REFUNDED'])) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 422,
                    'message' => 'Sales Order tidak aktif atau sudah lunas/dibatalkan.',
                ], 422);
            }

            $newStatus = $validated['approved'] ? 'ACCEPTED' : 'REJECTED';

            $record->status = $newStatus;

            if ($validated['approved']) {
                // 1. Rekonsiliasi Atomik Saldo Tagihan SPK
                if ($order) {
                    $order->trade_in_allowance = $record->appraised_value;
                    $order->total_order_price = max(
                        0,
                        (float) $order->vehicle_price
                        - (float) $order->discount_applied
                        - (float) $record->appraised_value
                        + (float) $order->additional_costs
                    );
                    $order->outstanding_balance = max(
                        0,
                        (float) $order->total_order_price - (float) $order->total_paid_amount
                    );
                    if ($order->outstanding_balance <= 0 && $order->total_order_price > 0 && (float) $order->total_paid_amount > 0) {
                        $order->status = 'PAID';
                    }
                    $order->save();
                }

                // 2. Penyaluran Unit Lama ke Saluran Pengadaan & Inspeksi (Inbound Sourcing Bridge)
                if (!$record->inbound_procurement_id) {
                    $variantId = $record->variant_id;
                    if (!$variantId) {
                        $variantId = app(\App\Services\VehicleProcurementService::class)->resolveOrCreateVariant([
                            'brand_name' => $record->vehicle_brand,
                            'model_name' => $record->vehicle_model,
                            'variant_name' => 'Standard',
                            'manufacture_year' => $record->manufacture_year,
                            'target_selling_price' => round((float) $record->appraised_value * 1.15, -4),
                        ]);
                    }

                    $dateStr = now()->format('Ym');
                    $randSuffix = str_pad((string) mt_rand(100, 999), 3, '0', STR_PAD_LEFT);
                    $ticketNumber = "PROC-TI-{$dateStr}-{$randSuffix}";

                    // Estimasi target harga jual kembali dengan margin 15%
                    $targetSellingPrice = round((float) $record->appraised_value * 1.15, -4);

                    $customerName = $order?->customer?->full_name ?? 'Konsumen Tukar Tambah';
                    $customerPhone = $order?->customer?->phone ?? null;

                    $hasPlaceholderIds = empty($record->vin) || empty($record->engine_number);

                    $procurement = VehicleInboundProcurement::create([
                        'ticket_number' => $ticketNumber,
                        'procurement_type' => 'USED_TRADE_IN',
                        'stage' => 'PRE_ADMIN_DRAFT',
                        'admin_status' => $hasPlaceholderIds ? 'DRAFT' : 'COMPLETE',
                        'inspection_status' => 'PENDING',
                        'approval_status' => 'PENDING',
                        'has_discrepancy' => $hasPlaceholderIds,
                        'arrival_discrepancy_notes' => $hasPlaceholderIds ? 'Unit Trade-In: lengkapi verifikasi VIN & nomor mesin fisik saat serah terima.' : null,
                        'vendor_name' => $customerName,
                        'vendor_contact_phone' => $customerPhone,
                        'scheduled_arrival_date' => now(),
                        'actual_arrival_date' => now(),
                        'variant_id' => $variantId,
                        'vin' => $record->vin ?: ('TI' . date('ymd') . strtoupper(substr(md5($record->id . $record->license_plate), 0, 8))),
                        'engine_number' => $record->engine_number ?: ('ENG-TI' . strtoupper(substr(md5($record->license_plate), 0, 6))),
                        'color' => $record->color ?: 'Original',
                        'manufacture_year' => $record->manufacture_year,
                        'plate_number' => $record->license_plate,
                        'condition_type' => 'USED_CERTIFIED',
                        'expected_odometer' => $record->odometer_reading,
                        'actual_odometer' => $record->odometer_reading,
                        'purchase_cost' => $record->appraised_value,
                        'estimated_repair_cost' => 0,
                        'target_selling_price' => max($targetSellingPrice, (float) $record->appraised_value),
                        'bpkb_status' => 'IN_HAND',
                        'stnk_status' => 'ACTIVE',
                        'has_faktur_original' => true,
                        'has_form_a' => false,
                        'has_spare_key' => true,
                        'has_service_book' => true,
                        'office_staff_id' => $user->id,
                        'trade_in_record_id' => $record->id,
                        'manager_notes' => "Unit bersumber dari tukar tambah SPK #{$order?->order_number}. " . ($validated['notes'] ? "Catatan Manager: {$validated['notes']}" : ''),
                    ]);

                    $record->inbound_procurement_id = $procurement->id;
                }
            } else {
                // Rejection: jika sebelumnya pernah disetujui, reset allowance SPK
                if ($order && (float) $order->trade_in_allowance > 0) {
                    $order->trade_in_allowance = 0;
                    $order->total_order_price = max(
                        0,
                        (float) $order->vehicle_price
                        - (float) $order->discount_applied
                        + (float) $order->additional_costs
                    );
                    $order->outstanding_balance = max(
                        0,
                        (float) $order->total_order_price - (float) $order->total_paid_amount
                    );
                    $order->save();
                }
            }

            $record->save();

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'message' => "Taksiran tukar tambah berhasil di-{$newStatus}.",
                'data' => $record->load([
                    'salesOrder.customer',
                    'salesOrder.vehicle',
                    'inboundProcurement',
                ]),
            ]);
        });
    }
}
