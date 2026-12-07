<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\VehicleInboundPhoto;
use App\Models\VehicleInboundProcurement;
use App\Services\VehicleProcurementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProcurementsController extends Controller
{
    public function __construct(
        protected VehicleProcurementService $procurementService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = VehicleInboundProcurement::with([
            'variant.model.brand',
            'officeStaff',
            'managerApprover',
            'consignmentContract',
            'inspectionOrder',
        ]);

        if ($request->filled('stage')) {
            $query->where('stage', $request->query('stage'));
        }

        if ($request->filled('adminStatus')) {
            $query->where('admin_status', $request->query('adminStatus'));
        }

        if ($request->filled('inspectionStatus')) {
            $query->where('inspection_status', $request->query('inspectionStatus'));
        }

        if ($request->filled('approvalStatus')) {
            $query->where('approval_status', $request->query('approvalStatus'));
        }

        if ($request->filled('hasDiscrepancy')) {
            $query->where('has_discrepancy', filter_var($request->query('hasDiscrepancy'), FILTER_VALIDATE_BOOLEAN));
        }

        if ($request->filled('procurementType')) {
            $query->where('procurement_type', $request->query('procurementType'));
        }

        if ($request->filled('conditionType')) {
            $query->where('condition_type', $request->query('conditionType'));
        }

        if ($request->filled('grade')) {
            $grade = $request->query('grade');
            if ($grade === 'PENDING') {
                $query->whereDoesntHave('inspectionOrder');
            } else {
                $query->whereHas('inspectionOrder', function ($q) use ($grade) {
                    $q->where('overall_grade', $grade);
                });
            }
        }

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->where(function ($q) use ($s) {
                $q->where('ticket_number', 'like', "%{$s}%")
                    ->orWhere('vin', 'like', "%{$s}%")
                    ->orWhere('vendor_name', 'like', "%{$s}%")
                    ->orWhere('plate_number', 'like', "%{$s}%")
                    ->orWhereHas('variant.model', function ($mq) use ($s) {
                        $mq->where('name', 'like', "%{$s}%");
                    })
                    ->orWhereHas('variant.model.brand', function ($bq) use ($s) {
                        $bq->where('name', 'like', "%{$s}%");
                    });
            });
        }

        $page = max(1, (int) $request->query('page', 1));
        $limit = min(100, max(1, (int) $request->query('limit', 15)));

        $total = $query->count();
        $items = $query->skip(($page - 1) * $limit)
            ->take($limit)
            ->orderBy('id', 'desc')
            ->get();

        $summaryRow = VehicleInboundProcurement::query()
            ->selectRaw("
                COUNT(*) as total,
                COALESCE(SUM(CASE WHEN admin_status = 'DRAFT' THEN 1 ELSE 0 END), 0) as draft_admin,
                COALESCE(SUM(CASE WHEN admin_status = 'COMPLETE' THEN 1 ELSE 0 END), 0) as complete_admin,
                COALESCE(SUM(CASE WHEN inspection_status = 'PENDING' THEN 1 ELSE 0 END), 0) as pending_inspection,
                COALESCE(SUM(CASE WHEN inspection_status = 'COMPLETED' THEN 1 ELSE 0 END), 0) as completed_inspection,
                COALESCE(SUM(CASE WHEN approval_status = 'PENDING' THEN 1 ELSE 0 END), 0) as pending_approval,
                COALESCE(SUM(CASE WHEN approval_status = 'APPROVED' THEN 1 ELSE 0 END), 0) as approved,
                COALESCE(SUM(CASE WHEN approval_status = 'REJECTED' THEN 1 ELSE 0 END), 0) as rejected
            ")
            ->first();

        $gradeRow = \App\Models\VehicleInspectionOrder::query()
            ->selectRaw("
                COALESCE(SUM(CASE WHEN overall_grade = 'GRADE_A' THEN 1 ELSE 0 END), 0) as grade_a,
                COALESCE(SUM(CASE WHEN overall_grade = 'GRADE_B' THEN 1 ELSE 0 END), 0) as grade_b,
                COALESCE(SUM(CASE WHEN overall_grade IN ('GRADE_C', 'GRADE_D') THEN 1 ELSE 0 END), 0) as grade_cd
            ")
            ->first();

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
                'summary' => [
                    'total' => (int) ($summaryRow->total ?? 0),
                    'draftAdmin' => (int) ($summaryRow->draft_admin ?? 0),
                    'completeAdmin' => (int) ($summaryRow->complete_admin ?? 0),
                    'pendingInspection' => (int) ($summaryRow->pending_inspection ?? 0),
                    'completedInspection' => (int) ($summaryRow->completed_inspection ?? 0),
                    'pendingApproval' => (int) ($summaryRow->pending_approval ?? 0),
                    'approved' => (int) ($summaryRow->approved ?? 0),
                    'rejected' => (int) ($summaryRow->rejected ?? 0),
                    'gradeA' => (int) ($gradeRow->grade_a ?? 0),
                    'gradeB' => (int) ($gradeRow->grade_b ?? 0),
                    'gradeCD' => (int) ($gradeRow->grade_cd ?? 0),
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
            'consignmentContract',
            'tradeInRecord',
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
            'doReferenceNumber' => 'nullable|string|max:100',
            'vendorName' => 'required|string|max:150',
            'vendorContactPhone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'vendorBankAccount' => 'nullable|string|max:150',
            'towingExpeditionName' => 'nullable|string|max:100',
            'towingPlateNumber' => 'nullable|string|max:20',
            'towingDriverName' => 'nullable|string|max:100',
            'towingDriverPhone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'scheduledArrivalDate' => 'required|date',
            'variantId' => 'nullable|exists:vehicle_variants,id',
            'brandName' => 'required_without:variantId|nullable|string|max:100',
            'modelName' => 'required_without:variantId|nullable|string|max:100',
            'category' => 'nullable|string|max:50',
            'variantName' => 'nullable|string|max:100',
            'engineCapacity' => 'nullable|integer',
            'transmission' => 'nullable|in:MANUAL,AUTOMATIC,CVT,DUAL_CLUTCH',
            'fuelType' => 'nullable|in:PETROL,DIESEL,HYBRID,ELECTRIC',
            'seatCapacity' => 'nullable|integer',
            'vin' => [
                'required',
                'string',
                'max:50',
                'unique:vehicles,vin',
                Rule::unique('vehicle_inbound_procurements', 'vin')->where(fn ($q) => $q->where('approval_status', '!=', 'REJECTED')),
            ],
            'engineNumber' => [
                'required',
                'string',
                'max:50',
                'unique:vehicles,engine_number',
                Rule::unique('vehicle_inbound_procurements', 'engine_number')->where(fn ($q) => $q->where('approval_status', '!=', 'REJECTED')),
            ],
            'color' => 'required|string|max:50',
            'manufactureYear' => 'required|integer',
            'plateNumber' => 'nullable|string|max:20',
            'conditionType' => 'required|in:BRAND_NEW,USED_CERTIFIED',
            'expectedOdometer' => 'nullable|integer',
            'purchaseCost' => 'required_unless:procurementType,CONSIGNMENT|nullable|numeric|min:0',
            'estimatedRepairCost' => 'nullable|numeric|min:0',
            'targetSellingPrice' => 'nullable|numeric|min:0',
            'paymentStatus' => 'nullable|in:UNPAID,DP_PAID,PAID,SETTLED_VIA_TRADE_IN,CONSIGNMENT_PAY_ON_SOLD',
            'dpAmount' => 'nullable|numeric|min:0',
            'tradeInRecordId' => 'nullable|exists:trade_in_records,id',
            'bpkbStatus' => 'nullable|in:IN_HAND,LEASING_COLLATERAL,IN_PROCESS',
            'stnkStatus' => 'nullable|in:ACTIVE,EXPIRED,BLOCKED',
            'taxExpiryDate' => 'nullable|date',
            'plateExpiryYear' => 'nullable|integer',
            'hasFakturOriginal' => 'nullable|boolean',
            'hasFormA' => 'nullable|boolean',
            'hasSpareKey' => 'nullable|boolean',
            'hasServiceBook' => 'nullable|boolean',
            'adminStatus' => 'nullable|in:DRAFT,COMPLETE',
            // Optional Consignment Fields
            'consignorName' => 'required_if:procurementType,CONSIGNMENT|nullable|string|max:150',
            'consignorPhone' => ['required_if:procurementType,CONSIGNMENT', 'nullable', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'consignorIdNumber' => 'nullable|string|max:50',
            'consignorBankAccount' => 'nullable|string|max:150',
            'agreedOwnerPayout' => 'nullable|numeric',
            'commissionType' => 'nullable|in:PERCENTAGE,FIXED',
            'commissionValue' => 'nullable|numeric',
            'contractStartDate' => 'nullable|date',
            'contractEndDate' => 'nullable|date',
        ]);

        $data = [
            'procurement_type' => $validated['procurementType'],
            'do_reference_number' => $validated['doReferenceNumber'] ?? null,
            'vendor_name' => $validated['vendorName'],
            'vendor_contact_phone' => $validated['vendorContactPhone'] ?? null,
            'vendor_bank_account' => $validated['vendorBankAccount'] ?? null,
            'towing_expedition_name' => $validated['towingExpeditionName'] ?? null,
            'towing_plate_number' => $validated['towingPlateNumber'] ?? null,
            'towing_driver_name' => $validated['towingDriverName'] ?? null,
            'towing_driver_phone' => $validated['towingDriverPhone'] ?? null,
            'scheduled_arrival_date' => $validated['scheduledArrivalDate'],
            'variant_id' => $validated['variantId'] ?? null,
            'brand_name' => $validated['brandName'] ?? null,
            'model_name' => $validated['modelName'] ?? null,
            'category' => $validated['category'] ?? 'MPV',
            'variant_name' => $validated['variantName'] ?? 'Standard',
            'engine_capacity' => $validated['engineCapacity'] ?? 1500,
            'transmission' => $validated['transmission'] ?? 'AUTOMATIC',
            'fuel_type' => $validated['fuelType'] ?? 'PETROL',
            'seat_capacity' => $validated['seatCapacity'] ?? 5,
            'vin' => $validated['vin'],
            'engine_number' => $validated['engineNumber'],
            'color' => $validated['color'],
            'manufacture_year' => $validated['manufactureYear'],
            'plate_number' => $validated['plateNumber'] ?? null,
            'condition_type' => $validated['conditionType'],
            'expected_odometer' => $validated['expectedOdometer'] ?? 0,
            'purchase_cost' => $validated['procurementType'] === 'CONSIGNMENT' ? 0 : ($validated['purchaseCost'] ?? 0),
            'estimated_repair_cost' => $validated['estimatedRepairCost'] ?? 0,
            'target_selling_price' => $validated['targetSellingPrice'] ?? 0,
            'payment_status' => $validated['paymentStatus'] ?? null,
            'dp_amount' => $validated['dpAmount'] ?? 0,
            'trade_in_record_id' => $validated['tradeInRecordId'] ?? null,
            'bpkb_status' => $validated['bpkbStatus'] ?? 'IN_HAND',
            'stnk_status' => $validated['stnkStatus'] ?? 'ACTIVE',
            'tax_expiry_date' => $validated['taxExpiryDate'] ?? null,
            'plate_expiry_year' => $validated['plateExpiryYear'] ?? null,
            'has_faktur_original' => $validated['hasFakturOriginal'] ?? true,
            'has_form_a' => $validated['hasFormA'] ?? false,
            'has_spare_key' => $validated['hasSpareKey'] ?? true,
            'has_service_book' => $validated['hasServiceBook'] ?? true,
            'admin_status' => $validated['adminStatus'] ?? 'COMPLETE',
        ];

        $consignmentData = null;
        if ($validated['procurementType'] === 'CONSIGNMENT') {
            $consignmentData = [
                'consignor_name' => $validated['consignorName'] ?? $validated['vendorName'],
                'consignor_phone' => $validated['consignorPhone'] ?? ($validated['vendorContactPhone'] ?? '-'),
                'consignor_id_number' => $validated['consignorIdNumber'] ?? null,
                'consignor_bank_account' => $validated['consignorBankAccount'] ?? null,
                'agreed_owner_payout' => $validated['agreedOwnerPayout'] ?? $validated['purchaseCost'],
                'commission_type' => $validated['commissionType'] ?? 'PERCENTAGE',
                'commission_value' => $validated['commissionValue'] ?? 0,
                'contract_start_date' => $validated['contractStartDate'] ?? null,
                'contract_end_date' => $validated['contractEndDate'] ?? null,
            ];
        }

        $procurement = $this->procurementService->createProcurement($data, $request->user(), $consignmentData);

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
            'hasDiscrepancy' => 'nullable|boolean',
            'arrivalDiscrepancyNotes' => 'nullable|string',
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
            'has_discrepancy' => $validated['hasDiscrepancy'] ?? false,
            'arrival_discrepancy_notes' => $validated['arrivalDiscrepancyNotes'] ?? null,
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
        $mapCategory = function (string $category, array $titles): array {
            return array_map(fn (string $title) => [
                'category' => $category,
                'title' => $title,
            ], $titles);
        };

        $categories = array_merge(
            // 1. Rangka & Identitas (20 titik)
            $mapCategory('CHASSIS_VIN_STAMP', [
                'Keaslian ketokan nomor rangka (VIN) sesuai dokumen',
                'Keaslian ketokan nomor mesin sesuai dokumen',
                'Stiker/plat spesifikasi pabrikan pada pilar B',
                'Apron depan kanan (bebas bekas tabrakan & las ulang)',
                'Apron depan kiri (bebas bekas tabrakan & las ulang)',
                'Chassis rail depan kanan (lurus & bebas tarikan)',
                'Chassis rail depan kiri (lurus & bebas tarikan)',
                'Crossmember depan (bebas penyok & las sambungan)',
                'Pilar A kanan & kiri bagian dalam (spot welding asli)',
                'Pilar B kanan & kiri bagian dalam (spot welding asli)',
                'Pilar C / D kanan & kiri bagian dalam (spot welding asli)',
                'Lantai kabin depan kanan & kiri (bebas karat & keropos)',
                'Lantai kabin belakang (bebas bekas las & lembap)',
                'Sasis belakang (rear chassis member) lurus & utuh',
                'Ruang ban serep bagasi (bebas bekas benturan belakang)',
                'Panel belakang bagasi (rear panel) & sealer asli',
                'Kolong bodi keseluruhan (bebas karat parah & keropos)',
                'Celah sempit kabin & kolong (bebas endapan lumpur banjir)',
                'Titik tumpuan dongkrak (jack point) utuh & tidak penyok',
                'Pelindung kolong mesin (engine underguard) terpasang baik',
            ]),
            // 2. Bodi & Eksterior (35 titik)
            $mapCategory('BODY_EXTERIOR', [
                'Kap mesin (kondisi cat, engsel, & keselarasan celah)',
                'Fender depan kanan (bebas penyok & dempul tebal)',
                'Fender depan kiri (bebas penyok & dempul tebal)',
                'Pintu depan kanan (celah panel, engsel, & karet pintu)',
                'Pintu depan kiri (celah panel, engsel, & karet pintu)',
                'Pintu belakang kanan (celah panel, engsel, & karet pintu)',
                'Pintu belakang kiri (celah panel, engsel, & karet pintu)',
                'Panel atap (roof panel) bebas penyok & karat',
                'Pintu bagasi belakang (tailgate/decklid) & hidrolik',
                'Bumper depan & kisi-kisi grille',
                'Bumper belakang & reflektor',
                'Ketebalan cat merata & tidak belang antar panel',
                'Sealer lipatan pintu depan & belakang asli pabrik',
                'Sealer kap mesin & pintu bagasi asli pabrik',
                'Emblem, logo, & stiker bawaan pabrik lengkap',
                'Kaca depan (bebas retak, pecah batu, & bocor lem)',
                'Kaca samping depan kanan & kiri',
                'Kaca samping belakang kanan & kiri',
                'Kaca belakang & fungsi defogger pemanas kaca',
                'Kualitas & kondisi kaca film seluruh sisi',
                'Karet pelipit kaca & list jendela (tidak getas/bocor)',
                'Wiper depan (karet bilah & motor penggerak)',
                'Wiper belakang & washer semprotan air',
                'Spion luar kanan & kiri (fisik batok & cermin)',
                'Mekanisme lipat spion elektrik (retract) & lampu sein spion',
                'Lampu utama (headlamp) kanan & kiri (mika bening)',
                'Lampu jauh (high beam) & leveling lampu',
                'Lampu senja (position lamp) & DRL',
                'Lampu kabut (fog lamp) depan & belakang',
                'Lampu rem, lampu mundur, & high-mount stop lamp',
                'Lampu sein depan, samping, belakang, & hazard',
                'Kondisi velg 4 roda (bebas peyang, retak, & korosi)',
                'Ketebalan tapak ban depan kanan & kiri (TWI & tahun DOT)',
                'Ketebalan tapak ban belakang kanan & kiri (TWI & tahun DOT)',
                'Ban serep, dongkrak, & kunci roda lengkap',
            ]),
            // 3. Interior & Kabin (30 titik)
            $mapCategory('INTERIOR_CABIN', [
                'Kondisi permukaan dashboard (bebas retak & lengket)',
                'Lingkar setir, bahan kulit/trim, & klakson',
                'Tombol kontrol audio & cruise control di setir',
                'Pengaturan kolom kemudi (tilt & telescopic)',
                'Panel instrumen spidometer & layar MID',
                'Tuas transmisi / persneling & boot kulit',
                'Rem tangan mekanis / Electric Parking Brake (EPB)',
                'Laci dashboard (glove box) & kompartemen penyimpanan',
                'Tombol Start-Stop Engine / rumah kunci kontak',
                'Kondisi karet pedal gas, rem, & kopling',
                'Spion tengah kabin (day/night atau auto-dimming)',
                'Jok pengemudi (mekanisme geser, recline, & busa)',
                'Jok penumpang depan (mekanisme geser & recline)',
                'Jok baris kedua & mekanisme pelipatan',
                'Jok baris ketiga (jika tersedia)',
                'Sabuk pengaman (seatbelt) seluruh baris & penguncinya',
                'Plafon kabin (kebersihan, bebas kendur & noda air)',
                'Karpet lantai utama (bebas bau apek & bekas banjir)',
                'Karpet dasar / peredam bawah karpet',
                'Door trim keempat pintu (bebas baret parah & longgar)',
                'Sunvisor kanan & kiri (termasuk cermin & lampu)',
                'Konsol tengah, armrest, & cup holder',
                'Karet peredam balon di sekeliling kusen pintu',
                'Head unit audio (radio, Bluetooth, USB, & layar sentuh)',
                'Kualitas suara speaker depan, belakang, & tweeter',
                'Kinerja AC depan (hembusan blower, suhu dingin, & arah)',
                'Kinerja AC double blower / ventilasi belakang',
                'Power window keempat jendela & tombol window lock',
                'Central lock & child safety lock pintu belakang',
                'Lampu kabin (depan, tengah, bagasi) & sunroof/moonroof',
            ]),
            // 4. Ruang Mesin (35 titik)
            $mapCategory('ENGINE_BAY', [
                'Kebersihan ruang mesin (tidak ada sisa lumpur/bekas banjir)',
                'Blok mesin utama (bebas retak & rembesan oli)',
                'Kepala silinder (cylinder head) & gasket',
                'Tutup klep (valve cover) bebas rembesan oli',
                'Dipstick oli mesin (volume cukup & warna oli normal)',
                'Tutup pengisian oli mesin (bebas endapan lumpur/sludge)',
                'Carter / oil pan bawah mesin (bebas penyok & bocor)',
                'Filter oli & dudukan filter oli bebas rembes',
                'Kondisi radiator (kisi-kisi utuh & bebas bocor)',
                'Tutup radiator & tabung reservoir coolant (air tidak keruh)',
                'Selang-selang radiator atas & bawah (tidak getas/menggelembung)',
                'Kipas pendingin radiator (extra fan) berputar normal',
                'Kompresor AC & magnetic clutch bekerja halus',
                'Kondensor AC & pipa freon bebas bocor oli',
                'Alternator & pengisian daya arus listrik',
                'Motor starter (respons penyalaan mesin cepat & halus)',
                'V-belt / fan belt / timing belt (tidak retak atau getas)',
                'Tensioner & pulley mesin (bebas bunyi decit)',
                'Engine mounting & transmisi mounting (minim getaran)',
                'Box filter udara & kebersihan elemen filter udara',
                'Throttle body & intake manifold bersih',
                'Sistem pengapian (koil, busi, & kabel pengapian)',
                'Pompa bahan bakar & selang bensin/solar (bebas bocor)',
                'Tabung & level minyak rem (jernih & sesuai batas)',
                'Minyak power steering / sistem EPS normal',
                'Air wiper reservoir & motor pompa washer',
                'Suara mesin saat idle dingin & panas (halus tanpa ketukan)',
                'Performa mesin saat akselerasi RPM menengah-atas',
                'Transmisi (perpindahan gigi halus tanpa hentakan/selip)',
                'Kebocoran oli transmisi / seal kruk as dari kolong',
                'Kinerja turbocharger & pipa intercooler (jika dilengkapi)',
                'Manifold, pipa knalpot, & catalytic converter bebas bocor',
                'Emisi gas buang knalpot (tidak ngebul putih atau hitam)',
                'Pemindaian ECU / OBD-II scanner (bebas kode error/DTC)',
                'Peredam panas kap mesin terpasang rapi',
            ]),
            // 5. Kaki-kaki & Rem (20 titik)
            $mapCategory('SUSPENSION_BRAKE', [
                'Shockbreaker depan kanan (bebas bocor oli & rebound baik)',
                'Shockbreaker depan kiri (bebas bocor oli & rebound baik)',
                'Shockbreaker belakang kanan (bebas bocor oli & rebound baik)',
                'Shockbreaker belakang kiri (bebas bocor oli & rebound baik)',
                'Per / coil spring depan & belakang (tidak patah/ambles)',
                'Upper arm & lower arm depan (bushing tidak pecah/getas)',
                'Ball joint depan kanan & kiri (tidak oblak)',
                'Tie rod end & long tie rod / rack end (kemudi presisi)',
                'Boot karet rack steer (utuh, tidak robek/bocor gemuk)',
                'Stabilizer bar & link stabilizer depan/belakang',
                'Bushing crossmember & trailing arm belakang',
                'Sudut kemudi & keselarasan roda (spooring visual)',
                'Bearing roda keempat sisi (bebas suara dengung)',
                'Bunyi suspensi saat melewati polisi tidur / jalan rusak',
                'Piringan cakram (disc brake) depan (tebal & tidak bergelombang)',
                'Ketebalan kampas rem depan kanan & kiri',
                'Ketebalan kampas rem belakang (cakram / tromol)',
                'Kaliper rem & piston rem (bebas macet & bocor minyak)',
                'Selang fleksibel minyak rem (tidak retak atau bocor)',
                'Kondisi gardan & as roda / CV joint (boot utuh, bebas bunyi)',
            ]),
            // 6. Kelistrikan & Kunci (10 titik)
            $mapCategory('ELECTRICAL_KEYS', [
                'Kondisi fisik & tegangan aki (voltage & CCA sehat)',
                'Kotak sekring (fuse box) ruang mesin & kabin utuh',
                'Kunci utama, kunci serep, & remote immobilizer berfungsi',
                'Sensor parkir / sensor jarak depan & belakang',
                'Kamera mundur & kamera 360 (jika tersedia)',
                'Soket pengisian daya (power outlet 12V & port USB)',
                'Indikator airbag (SRS) & ABS menyala lalu padam normal',
                'Respons akselerasi & perpindahan gigi saat uji jalan (road test)',
                'Kestabilan kemudi lurus saat uji jalan (tidak menarik ke satu sisi)',
                'Kinerja pengereman & kekedapan kabin saat uji jalan',
            ])
        );

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $categories,
        ]);
    }
}

