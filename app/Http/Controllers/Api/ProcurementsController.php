<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\VehicleInboundPhoto;
use App\Models\VehicleInboundProcurement;
use App\Services\VehicleProcurementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProcurementsController extends Controller
{
    public function __construct(
        protected VehicleProcurementService $procurementService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = VehicleInboundProcurement::with(['variant.model.brand', 'officeStaff', 'managerApprover']);

        if ($request->filled('stage')) {
            $query->where('stage', $request->query('stage'));
        }

        if ($request->filled('procurementType')) {
            $query->where('procurement_type', $request->query('procurementType'));
        }

        if ($request->filled('conditionType')) {
            $query->where('condition_type', $request->query('conditionType'));
        }

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->where(function ($q) use ($s) {
                $q->where('ticket_number', 'like', "%{$s}%")
                    ->orWhere('vin', 'like', "%{$s}%")
                    ->orWhere('vendor_name', 'like', "%{$s}%")
                    ->orWhere('plate_number', 'like', "%{$s}%");
            });
        }

        $page = max(1, (int) $request->query('page', 1));
        $limit = min(100, max(1, (int) $request->query('limit', 10)));

        $total = $query->count();
        $items = $query->skip(($page - 1) * $limit)
            ->take($limit)
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => $items,
                'meta' => [
                    'total' => $total,
                    'page' => $page,
                    'limit' => $limit,
                    'totalPages' => (int) ceil($total / $limit),
                ],
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $procurement = VehicleInboundProcurement::with([
            'variant.model.brand',
            'officeStaff',
            'managerApprover',
            'adminChecks.verifiedBy',
            'inspectionOrder.inspector',
            'inspectionOrder.items',
            'photos.uploadedBy',
            'createdVehicle',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $procurement,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'procurementType' => 'required|in:BRAND_NEW_FACTORY,USED_DIRECT_BUY,USED_TRADE_IN,CONSIGNMENT',
            'vendorName' => 'required|string|max:150',
            'vendorContactPhone' => 'nullable|string|max:30',
            'towingExpeditionName' => 'nullable|string|max:100',
            'towingPlateNumber' => 'nullable|string|max:20',
            'towingDriverName' => 'nullable|string|max:100',
            'towingDriverPhone' => 'nullable|string|max:30',
            'scheduledArrivalDate' => 'required|date',
            'variantId' => 'required|exists:vehicle_variants,id',
            'vin' => 'required|string|max:50',
            'engineNumber' => 'required|string|max:50',
            'color' => 'required|string|max:50',
            'manufactureYear' => 'required|integer',
            'plateNumber' => 'nullable|string|max:20',
            'conditionType' => 'required|in:BRAND_NEW,USED_CERTIFIED',
            'expectedOdometer' => 'nullable|integer',
            'purchaseCost' => 'required|numeric',
            'estimatedRepairCost' => 'nullable|numeric',
            'targetSellingPrice' => 'required|numeric',
            'bpkbStatus' => 'nullable|in:IN_HAND,LEASING_COLLATERAL,IN_PROCESS',
            'stnkStatus' => 'nullable|in:ACTIVE,EXPIRED,BLOCKED',
            'hasFakturOriginal' => 'nullable|boolean',
            'hasFormA' => 'nullable|boolean',
            'hasSpareKey' => 'nullable|boolean',
            'hasServiceBook' => 'nullable|boolean',
        ]);

        $data = [
            'procurement_type' => $validated['procurementType'],
            'vendor_name' => $validated['vendorName'],
            'vendor_contact_phone' => $validated['vendorContactPhone'] ?? null,
            'towing_expedition_name' => $validated['towingExpeditionName'] ?? null,
            'towing_plate_number' => $validated['towingPlateNumber'] ?? null,
            'towing_driver_name' => $validated['towingDriverName'] ?? null,
            'towing_driver_phone' => $validated['towingDriverPhone'] ?? null,
            'scheduled_arrival_date' => $validated['scheduledArrivalDate'],
            'variant_id' => $validated['variantId'],
            'vin' => $validated['vin'],
            'engine_number' => $validated['engineNumber'],
            'color' => $validated['color'],
            'manufacture_year' => $validated['manufactureYear'],
            'plate_number' => $validated['plateNumber'] ?? null,
            'condition_type' => $validated['conditionType'],
            'expected_odometer' => $validated['expectedOdometer'] ?? 0,
            'purchase_cost' => $validated['purchaseCost'],
            'estimated_repair_cost' => $validated['estimatedRepairCost'] ?? 0,
            'target_selling_price' => $validated['targetSellingPrice'],
            'bpkb_status' => $validated['bpkbStatus'] ?? 'IN_HAND',
            'stnk_status' => $validated['stnkStatus'] ?? 'ACTIVE',
            'has_faktur_original' => $validated['hasFakturOriginal'] ?? true,
            'has_form_a' => $validated['hasFormA'] ?? false,
            'has_spare_key' => $validated['hasSpareKey'] ?? true,
            'has_service_book' => $validated['hasServiceBook'] ?? true,
        ];

        $procurement = $this->procurementService->createProcurement($data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $procurement,
        ], 201);
    }

    public function submitAdminAudit(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'checkStage' => 'required|in:STAGE_1_PRE_ARRIVAL,STAGE_2_POST_ARRIVE',
            'result' => 'required|in:PASSED,CONDITIONAL_HOLD,FAILED_REJECTED',
            'notes' => 'required|string',
            'documentUrls' => 'nullable|string',
        ]);

        $data = [
            'check_stage' => $validated['checkStage'],
            'result' => $validated['result'],
            'notes' => $validated['notes'],
            'document_urls' => $validated['documentUrls'] ?? null,
        ];

        $audit = $this->procurementService->submitAdminAudit($id, $data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $audit,
        ], 201);
    }

    public function submitInspection(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'overallGrade' => 'nullable|string|max:10',
            'isAccidentFree' => 'nullable|boolean',
            'isFloodFree' => 'nullable|boolean',
            'actualOdometer' => 'nullable|integer',
            'generalNotes' => 'nullable|string',
            'items' => 'required|array',
            'items.*.category' => 'required|in:CHASSIS_VIN_STAMP,BODY_EXTERIOR,INTERIOR_CABIN,ENGINE_BAY,SUSPENSION_BRAKE,ELECTRICAL_KEYS',
            'items.*.title' => 'required|string|max:150',
            'items.*.result' => 'required|in:PASS,ATTENTION_DEFECT,FAIL_CRITICAL',
            'items.*.defectNotes' => 'nullable|string',
            'items.*.defectPhotoUrl' => 'nullable|string',
        ]);

        $items = array_map(function ($i) {
            return [
                'category' => $i['category'],
                'title' => $i['title'],
                'result' => $i['result'],
                'defect_notes' => $i['defectNotes'] ?? null,
                'defect_photo_url' => $i['defectPhotoUrl'] ?? null,
            ];
        }, $validated['items']);

        $data = [
            'overall_grade' => $validated['overallGrade'] ?? 'GRADE_A',
            'is_accident_free' => $validated['isAccidentFree'] ?? true,
            'is_flood_free' => $validated['isFloodFree'] ?? true,
            'actual_odometer' => $validated['actualOdometer'] ?? null,
            'general_notes' => $validated['generalNotes'] ?? null,
            'items' => $items,
        ];

        $order = $this->procurementService->submitInspection($id, $data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $order,
        ]);
    }

    public function addPhoto(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'photoUrl' => 'required|string',
            'fileName' => 'required|string|max:150',
            'fileSize' => 'required|integer',
            'mimeType' => 'required|string|max:50',
            'photoAngle' => 'nullable|string|max:50',
            'isPrimary' => 'nullable|boolean',
        ]);

        $photo = VehicleInboundPhoto::create([
            'procurement_id' => $id,
            'photo_url' => $validated['photoUrl'],
            'file_name' => $validated['fileName'],
            'file_size' => $validated['fileSize'],
            'mime_type' => $validated['mimeType'],
            'photo_angle' => $validated['photoAngle'] ?? null,
            'is_primary' => $validated['isPrimary'] ?? false,
            'uploaded_by_id' => $request->user()->id,
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $photo->load('uploadedBy'),
        ], 201);
    }

    public function approve(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'sellingPrice' => 'nullable|numeric',
            'yardSlotLocation' => 'nullable|string|max:50',
            'approvalNotes' => 'nullable|string',
        ]);

        $data = [
            'selling_price' => $validated['sellingPrice'] ?? null,
            'yard_slot_location' => $validated['yardSlotLocation'] ?? null,
            'approval_notes' => $validated['approvalNotes'] ?? null,
        ];

        $procurement = $this->procurementService->approveProcurement($id, $data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Pengadaan unit {$procurement->ticket_number} berhasil disetujui dan diterbitkan ke Showroom.",
            'data' => $procurement,
        ]);
    }

    public function reject(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'rejectionReason' => 'required|string',
        ]);

        $procurement = $this->procurementService->rejectProcurement($id, [
            'rejection_reason' => $validated['rejectionReason'],
        ], $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $procurement,
        ]);
    }

    public function inspectionTemplate(): JsonResponse
    {
        $categories = [
            [
                'category' => 'CHASSIS_VIN_STAMP',
                'title' => 'Cek Keaslian Ketokan Nomor Rangka (VIN) & Mesin',
            ],
            [
                'category' => 'BODY_EXTERIOR',
                'title' => 'Inspeksi Pilar A/B/C dan Bebas Tabrakan Berat',
            ],
            [
                'category' => 'INTERIOR_CABIN',
                'title' => 'Cek Dasar Karpet & Bawah Dashboard (Bebas Banjir)',
            ],
            [
                'category' => 'ENGINE_BAY',
                'title' => 'Kondisi Oli, Radiator Coolant & Bebas Rembesan Mesin',
            ],
            [
                'category' => 'SUSPENSION_BRAKE',
                'title' => 'Ketebalan Kampas Rem & Kebocoran Shock Absorber',
            ],
            [
                'category' => 'ELECTRICAL_KEYS',
                'title' => 'Kelengkapan Kunci Serep, Remote Alarm & Indikator Speedometer',
            ],
        ];

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $categories,
        ]);
    }
}

