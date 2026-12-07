<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\Mechanic;
use App\Models\SalesOrder;
use App\Models\ServiceReservation;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\Warranty;
use App\Models\WorkOrder;
use App\Services\WorkshopWorkOrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;

class WorkshopController extends Controller
{
    public function __construct(
        protected WorkshopWorkOrderService $workshopService
    ) {}

    protected function checkWorkshopAccess(Request $request, bool $allowFinanceRead = false): void
    {
        $user = $request->user();
        $allowed = $allowFinanceRead
            ? ['WORKSHOP_STAFF', 'FINANCE_STAFF', 'ADMIN', 'MANAGEMENT']
            : ['WORKSHOP_STAFF', 'ADMIN', 'MANAGEMENT'];

        if (!$user || !$user->hasRole(...$allowed)) {
            throw new AccessDeniedHttpException('Hanya SA / Staf Bengkel atau manajemen yang berwenang mengakses fitur bengkel ini.');
        }
    }

    protected function checkWorkshopCustomerReadAccess(Request $request): void
    {
        $user = $request->user();
        $allowed = ['WORKSHOP_STAFF', 'FINANCE_STAFF', 'ADMIN', 'MANAGEMENT', 'CUSTOMER'];

        if (!$user || !$user->hasRole(...$allowed)) {
            throw new AccessDeniedHttpException('Anda tidak memiliki wewenang mengakses data bengkel ini.');
        }
    }

    public function summary(): JsonResponse
    {
        $inQueue = WorkOrder::whereIn('status', ['TICKET_REGISTERED', 'REQUESTED', 'REGISTERED'])->count();
        $diagnosing = WorkOrder::whereIn('status', [
            'VEHICLE_IN_PIT',
            'INSPECTION_DIAGNOSING',
            'ESTIMATION_APPROVED',
            'WAITING_PAYMENT_APPROVAL',
            'PAID_READY_TO_EXECUTE',
        ])->count();
        $inProgress = WorkOrder::where('status', 'IN_PROGRESS')->count();
        $completed = WorkOrder::whereIn('status', ['COMPLETED', 'CLOSED'])->count();
        $cancelled = WorkOrder::where('status', 'CANCELLED')->count();

        $totalMechanics = Mechanic::where('status', '!=', 'INACTIVE')->count();
        $availableMechanics = Mechanic::where('status', 'AVAILABLE')->count();
        $onDutyMechanics = Mechanic::where('status', 'ON_DUTY')->count();
        $totalKpiPoints = (int) Mechanic::sum('kpi_points');

        $totalLaborRevenue = (float) WorkOrder::whereIn('status', ['COMPLETED', 'CLOSED'])->sum('labor_cost');
        $totalPartsRevenue = (float) WorkOrder::whereIn('status', ['COMPLETED', 'CLOSED'])->sum('parts_cost');
        $totalRevenue = $totalLaborRevenue + $totalPartsRevenue;

        $warrantyClaimsCount = WorkOrder::where('is_aftersales_warranty', true)
            ->whereIn('status', ['IN_PROGRESS', 'COMPLETED', 'CLOSED'])
            ->count();

        $pendingReservationsCount = ServiceReservation::whereIn('status', ['PENDING', 'CONFIRMED'])->count();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'inQueueCount' => $inQueue,
                'requestedCount' => $inQueue,
                'diagnosingCount' => $diagnosing,
                'inProgressCount' => $inProgress,
                'completedCount' => $completed,
                'cancelledCount' => $cancelled,
                'totalActive' => $inQueue + $diagnosing + $inProgress,
                'pendingReservationsCount' => $pendingReservationsCount,
                'totalMechanics' => $totalMechanics,
                'availableMechanics' => $availableMechanics,
                'onDutyMechanics' => $onDutyMechanics,
                'totalKpiPoints' => $totalKpiPoints,
                'warrantyClaimsCount' => $warrantyClaimsCount,
                'totalLaborRevenue' => $totalLaborRevenue,
                'totalPartsRevenue' => $totalPartsRevenue,
                'totalRevenue' => $totalRevenue,
            ],
        ]);
    }

    public function analytics(Request $request): JsonResponse
    {
        $this->checkWorkshopAccess($request);

        $statusBreakdown = [
            'IN_QUEUE' => WorkOrder::whereIn('status', ['TICKET_REGISTERED', 'REQUESTED', 'REGISTERED'])->count(),
            'DIAGNOSING_AND_CONFIRM' => WorkOrder::whereIn('status', [
                'VEHICLE_IN_PIT',
                'INSPECTION_DIAGNOSING',
                'ESTIMATION_APPROVED',
                'WAITING_PAYMENT_APPROVAL',
                'PAID_READY_TO_EXECUTE',
            ])->count(),
            'IN_PROGRESS' => WorkOrder::where('status', 'IN_PROGRESS')->count(),
            'COMPLETED' => WorkOrder::whereIn('status', ['COMPLETED', 'CLOSED'])->count(),
            'CANCELLED' => WorkOrder::where('status', 'CANCELLED')->count(),
        ];

        $serviceTypeBreakdown = [
            'AFTERSALES_SHOWROOM' => WorkOrder::where('service_type', 'AFTERSALES_SHOWROOM')->count(),
            'GENERAL_SERVICE_EXTERNAL' => WorkOrder::where('service_type', 'GENERAL_SERVICE_EXTERNAL')->count(),
            'INTERNAL_RECONDITION' => WorkOrder::where('service_type', 'INTERNAL_RECONDITION')->count(),
        ];

        $mechanicsPerformance = Mechanic::where('status', '!=', 'INACTIVE')
            ->withCount([
                'workOrders as completed_count' => function ($q) {
                    $q->whereIn('status', ['COMPLETED', 'CLOSED']);
                },
                'workOrders as active_count' => function ($q) {
                    $q->whereIn('status', [
                        'TICKET_REGISTERED',
                        'INSPECTION_DIAGNOSING',
                        'ESTIMATION_APPROVED',
                        'WAITING_PAYMENT_APPROVAL',
                        'PAID_READY_TO_EXECUTE',
                        'IN_PROGRESS',
                        'REQUESTED',
                    ]);
                },
            ])
            ->orderByDesc('kpi_points')
            ->get();

        // Agregasi bulanan driver-agnostic (kompatibel MySQL & SQLite)
        $completedOrders = WorkOrder::whereIn('status', ['COMPLETED', 'CLOSED'])
            ->whereNotNull('completed_at')
            ->orderBy('completed_at', 'asc')
            ->get(['completed_at', 'labor_cost', 'parts_cost', 'total_cost']);

        $monthlyRevenue = $completedOrders
            ->groupBy(fn ($wo) => $wo->completed_at->format('Y-m'))
            ->map(function ($group, $period) {
                return [
                    'period' => $period,
                    'total_orders' => $group->count(),
                    'total_labor' => (float) $group->sum('labor_cost'),
                    'total_parts' => (float) $group->sum('parts_cost'),
                    'total_revenue' => (float) $group->sum('total_cost'),
                ];
            })
            ->sortKeys()
            ->take(6)
            ->values();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'statusBreakdown' => $statusBreakdown,
                'serviceTypeBreakdown' => $serviceTypeBreakdown,
                'mechanicsPerformance' => $mechanicsPerformance,
                'monthlyRevenue' => $monthlyRevenue,
            ],
        ]);
    }

    public function exportAnalytics(Request $request, \App\Services\AnalyticsExportService $exportService)
    {
        $this->checkWorkshopAccess($request);

        $validated = $request->validate([
            'format' => ['nullable', 'string', 'in:csv,xlsx'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after:date_from'],
            'sections' => ['nullable', 'array'],
            'sections.*' => ['string'],
        ]);

        $format = $validated['format'] ?? 'csv';
        $selectedSections = $validated['sections'] ?? [];

        $payload = $this->analytics($request)->getData(true)['data'] ?? [];

        $availableSections = [
            'status_breakdown' => [
                'label' => 'Work Order Status Breakdown',
                'columns' => ['Status', 'Count'],
                'rows' => collect($payload['statusBreakdown'] ?? [])->map(fn ($v, $k) => [(string) $k, $v])->values()->all(),
            ],
            'service_types' => [
                'label' => 'Service Type Breakdown',
                'columns' => ['Service Type', 'Count'],
                'rows' => collect($payload['serviceTypeBreakdown'] ?? [])->map(fn ($v, $k) => [(string) $k, $v])->values()->all(),
            ],
            'mechanics_performance' => [
                'label' => 'Mechanics Performance',
                'columns' => ['Mechanic Name', 'Status', 'KPI Points', 'Completed Orders', 'Active Orders'],
                'rows' => collect($payload['mechanicsPerformance'] ?? [])->map(fn ($m) => [
                    $m['name'] ?? '-',
                    $m['status'] ?? '-',
                    $m['kpi_points'] ?? 0,
                    $m['completed_count'] ?? 0,
                    $m['active_count'] ?? 0,
                ])->values()->all(),
            ],
            'monthly_revenue' => [
                'label' => 'Monthly Workshop Revenue',
                'columns' => ['Period', 'Total Orders', 'Labor Cost', 'Parts Cost', 'Total Revenue'],
                'rows' => collect($payload['monthlyRevenue'] ?? [])->map(fn ($r) => [
                    $r['period'] ?? '-',
                    $r['total_orders'] ?? 0,
                    $r['total_labor'] ?? 0,
                    $r['total_parts'] ?? 0,
                    $r['total_revenue'] ?? 0,
                ])->values()->all(),
            ],
        ];

        return $exportService->export(
            'workshop',
            $format,
            $selectedSections,
            $availableSections,
            ['date_from' => $validated['date_from'] ?? null, 'date_to' => $validated['date_to'] ?? null],
            $request->user()
        );
    }

    public function getMechanics(): JsonResponse
    {
        $mechanics = Mechanic::where('status', '!=', 'INACTIVE')
            ->withCount('activeWorkOrders')
            ->orderByRaw("CASE WHEN status = 'AVAILABLE' THEN 0 WHEN status = 'ON_DUTY' THEN 1 ELSE 2 END")
            ->orderBy('name', 'asc')
            ->get();

        if ($mechanics->isEmpty()) {
            $userMechanics = User::where('role', 'WORKSHOP_STAFF')
                ->where('is_active', true)
                ->get(['id', 'full_name as name', 'phone']);
            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'data' => $userMechanics,
            ]);
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $mechanics,
        ]);
    }

    public function getWorkOrders(Request $request): JsonResponse
    {
        $this->checkWorkshopCustomerReadAccess($request);
        $user = $request->user();

        $query = WorkOrder::with([
            'customer.user',
            'vehicle.variant.model.brand',
            'assignedMechanic',
            'mechanic',
            'mechanics',
            'partsUsed.sparePart',
            'payments.verifiedBy',
        ]);

        if ($user && $user->role === 'CUSTOMER') {
            $query->whereHas('customer', fn ($q) => $q->where('user_id', $user->id));
        }

        if ($request->filled('status') && $request->query('status') !== 'ALL') {
            $status = $request->query('status');
            if ($status === 'REGISTERED') {
                $query->whereIn('status', ['TICKET_REGISTERED', 'REQUESTED']);
            } elseif ($status === 'ACTIVE_QUEUE') {
                $query->whereNotIn('status', ['COMPLETED', 'CLOSED', 'CANCELLED']);
            } elseif ($status === 'INSPECTION') {
                $query->whereIn('status', ['VEHICLE_IN_PIT', 'INSPECTION_DIAGNOSING', 'ESTIMATION_APPROVED']);
            } else {
                $query->where('status', $status);
            }
        }

        if ($request->filled('serviceType') && $request->query('serviceType') !== 'ALL') {
            $query->where('service_type', $request->query('serviceType'));
        }

        if ($request->filled('mechanicId')) {
            $mId = (int) $request->query('mechanicId');
            $query->where(function ($q) use ($mId) {
                $q->where('mechanic_id', $mId)
                    ->orWhere('assigned_mechanic_id', $mId)
                    ->orWhereHas('mechanics', fn ($mq) => $mq->where('mechanics.id', $mId));
            });
        }

        if ($request->filled('vehicleId')) {
            $query->where('vehicle_id', $request->query('vehicleId'));
        }

        if ($request->filled('customerId')) {
            $query->where('customer_id', $request->query('customerId'));
        }

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->where(function ($q) use ($s) {
                $q->where('order_number', 'like', "%{$s}%")
                    ->orWhere('queue_number', 'like', "%{$s}%")
                    ->orWhere('intake_ticket_number', 'like', "%{$s}%")
                    ->orWhere('invoice_number', 'like', "%{$s}%")
                    ->orWhere('external_vehicle_name', 'like', "%{$s}%")
                    ->orWhere('external_license_plate', 'like', "%{$s}%")
                    ->orWhereHas('customer', function ($cq) use ($s) {
                        $cq->where('full_name', 'like', "%{$s}%")
                            ->orWhere('phone', 'like', "%{$s}%");
                    })
                    ->orWhereHas('vehicle', function ($vq) use ($s) {
                        $vq->where('vin', 'like', "%{$s}%")
                            ->orWhere('plate_number', 'like', "%{$s}%");
                    });
            });
        }

        $items = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $items,
        ]);
    }

    public function getWorkOrderById(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopCustomerReadAccess($request);
        $user = $request->user();

        $workOrder = WorkOrder::with([
            'customer.user',
            'vehicle.variant.model.brand',
            'assignedMechanic',
            'mechanic',
            'mechanics',
            'partsUsed.sparePart',
            'payments.verifiedBy',
            'evaluations',
        ])->findOrFail($id);

        if ($user && $user->role === 'CUSTOMER' && (int) ($workOrder->customer?->user_id ?? 0) !== (int) $user->id) {
            throw new AccessDeniedHttpException('Anda tidak memiliki akses ke Work Order ini.');
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $workOrder,
        ]);
    }

    /**
     * Mengambil daftar rekam medis servis selesai (Log Service).
     */
    public function getServiceLogs(Request $request): JsonResponse
    {
        $this->checkWorkshopCustomerReadAccess($request);
        $user = $request->user();

        $filters = [
            'search' => $request->query('search'),
            'mechanic_id' => $request->query('mechanicId'),
            'service_type' => $request->query('serviceType'),
            'customer_user_id' => $user && $user->role === 'CUSTOMER' ? $user->id : null,
        ];

        $logs = $this->workshopService->getServiceLogs($filters);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $logs,
        ]);
    }

    /**
     * Menerbitkan tiket masuk antrean dari meja SA (penugasan mekanik dipilih manual oleh SA).
     */
    public function createIntakeTicket(Request $request): JsonResponse
    {
        $this->checkWorkshopAccess($request);
        $user = $request->user();

        $validated = $request->validate([
            'serviceType' => 'nullable|in:AFTERSALES_SHOWROOM,GENERAL_SERVICE_EXTERNAL,INTERNAL_RECONDITION',
            'customerId' => 'nullable|exists:customers,id',
            'customerName' => 'nullable|string|max:150',
            'customerPhone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'vehicleId' => 'nullable|exists:vehicles,id',
            'externalVehicleName' => 'nullable|string|max:150',
            'externalLicensePlate' => 'nullable|string|max:30',
            'mechanicId' => 'nullable|exists:mechanics,id',
            'mechanicIds' => 'nullable|array',
            'mechanicIds.*' => 'exists:mechanics,id',
            'currentMileage' => 'nullable|integer|min:0',
            'customerComplaint' => 'nullable|string',
            'notes' => 'nullable|string',
            'parkingBayLocation' => 'nullable|string|max:50',
            'isAftersalesWarranty' => 'nullable|boolean',
        ]);

        $complaint = !empty($validated['customerComplaint'])
            ? $validated['customerComplaint']
            : (!empty($validated['notes']) ? $validated['notes'] : 'Pemeriksaan & Servis Rutin');

        $data = [
            'service_type' => $validated['serviceType'] ?? 'GENERAL_SERVICE_EXTERNAL',
            'customer_id' => $validated['customerId'] ?? null,
            'customer_name' => $validated['customerName'] ?? null,
            'customer_phone' => $validated['customerPhone'] ?? null,
            'vehicle_id' => $validated['vehicleId'] ?? null,
            'external_vehicle_name' => $validated['externalVehicleName'] ?? null,
            'external_license_plate' => $validated['externalLicensePlate'] ?? null,
            'mechanic_id' => $validated['mechanicId'] ?? null,
            'mechanic_ids' => $validated['mechanicIds'] ?? [],
            'current_mileage' => $validated['currentMileage'] ?? 0,
            'customer_complaint' => $complaint,
            'parking_bay_location' => $validated['parkingBayLocation'] ?? 'Parkiran Antrean A',
            'is_aftersales_warranty' => $validated['isAftersalesWarranty'] ?? false,
        ];

        $order = $this->workshopService->createIntakeTicket($data, $user);

        $mechNames = $order->mechanics->pluck('name')->implode(', ') ?: $order->mechanic?->name;
        $msg = $order->status === 'INSPECTION_DIAGNOSING'
            ? "Nomor Antrean {$order->queue_number} diterbitkan dan masuk Pit bersama {$mechNames}."
            : "Nomor Antrean {$order->queue_number} diterbitkan ke Antrean Tunggu (pilih mekanik untuk masuk Pit).";

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => $msg,
            'data' => $order,
        ], 201);
    }

    /**
     * Memindahkan mobil dari parkiran antrean ke pit servis dengan 1 atau lebih mekanik pilihan SA.
     */
    public function bringToPit(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);
        $user = $request->user();

        $validated = $request->validate([
            'mechanicId' => 'nullable|exists:mechanics,id',
            'mechanicIds' => 'nullable|array',
            'mechanicIds.*' => 'exists:mechanics,id',
            'currentMileage' => 'nullable|integer|min:0',
            'pitLocation' => 'nullable|string|max:50',
        ]);

        $order = $this->workshopService->bringVehicleToPit($id, [
            'mechanic_id' => $validated['mechanicId'] ?? null,
            'mechanic_ids' => $validated['mechanicIds'] ?? [],
            'current_mileage' => $validated['currentMileage'] ?? null,
            'pit_location' => $validated['pitLocation'] ?? null,
        ], $user);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Mobil #{$order->display_license_plate} telah masuk ke pit servis dan siap diperiksa mekanik.",
            'data' => $order,
        ]);
    }

    /**
     * Menugaskan / mengganti satu atau lebih mekanik pada SPK aktif.
     */
    public function reassignMechanic(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);

        $validated = $request->validate([
            'mechanicId' => 'required_without:mechanicIds|nullable|exists:mechanics,id',
            'mechanicIds' => 'required_without:mechanicId|nullable|array|min:1',
            'mechanicIds.*' => 'exists:mechanics,id',
        ]);

        $mechanicInput = !empty($validated['mechanicIds'])
            ? $validated['mechanicIds']
            : (int) $validated['mechanicId'];

        $order = $this->workshopService->reassignMechanic($id, $mechanicInput, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Mekanik SPK #{$order->order_number} berhasil diperbarui.",
            'data' => $order,
        ]);
    }

    /**
     * SA input hasil checklist & pilih sparepart langsung di SPK (langsung memotong stok & siap cetak estimasi).
     */
    public function submitEstimation(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);
        $user = $request->user();

        $validated = $request->validate([
            'laborCost' => 'required|numeric|min:0',
            'currentMileage' => 'nullable|integer|min:0',
            'diagnosticResult' => 'nullable|string',
            'mechanicHandwrittenNotes' => 'nullable|string',
            'standardChecklistData' => 'nullable|array',
            'isAftersalesWarranty' => 'nullable|boolean',
            'warrantyDiscountAmount' => 'nullable|numeric|min:0',
            'mechanicId' => 'nullable|exists:mechanics,id',
            'mechanicIds' => 'nullable|array',
            'mechanicIds.*' => 'exists:mechanics,id',
            'parts' => 'nullable|array',
            'parts.*.spare_part_id' => 'required_with:parts|exists:spare_parts,id',
            'parts.*.quantity' => 'required_with:parts|integer|min:1',
        ]);

        $order = $this->workshopService->submitChecklistAndPartsRequisition($id, [
            'labor_cost' => $validated['laborCost'],
            'current_mileage' => $validated['currentMileage'] ?? null,
            'diagnostic_result' => $validated['diagnosticResult'] ?? null,
            'mechanic_handwritten_notes' => $validated['mechanicHandwrittenNotes'] ?? null,
            'standard_checklist_data' => $validated['standardChecklistData'] ?? null,
            'is_aftersales_warranty' => $validated['isAftersalesWarranty'] ?? false,
            'warranty_discount_amount' => $validated['warrantyDiscountAmount'] ?? null,
            'mechanic_id' => $validated['mechanicId'] ?? null,
            'mechanic_ids' => $validated['mechanicIds'] ?? [],
            'parts' => $validated['parts'] ?? [],
        ], $user);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Estimasi biaya & item sparepart berhasil disimpan.',
            'data' => $order,
        ]);
    }

    /**
     * Mengambil payload Lembar Estimasi / Invoice Resmi AutoMobil untuk view cetak.
     */
    public function getInvoice(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopCustomerReadAccess($request);
        $user = $request->user();
        if ($user && $user->role === 'CUSTOMER') {
            $wo = WorkOrder::with('customer')->findOrFail($id);
            if ((int) ($wo->customer?->user_id ?? 0) !== (int) $user->id) {
                throw new AccessDeniedHttpException('Anda tidak memiliki akses ke invoice bengkel ini.');
            }
        }

        $invoiceData = $this->workshopService->getInvoicePrintData($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $invoiceData,
        ]);
    }

    /**
     * Customer setuju -> SA konfirmasi dan mulai pengerjaan servis (IN_PROGRESS + potong stok atomik TC-WKS-01).
     */
    public function start(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);
        $user = $request->user();

        $order = $this->workshopService->startServiceExecution($id, $user);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Pengerjaan servis SPK #{$order->order_number} dimulai & stok suku cadang dipotong otomatis.",
            'data' => $order,
        ]);
    }

    /**
     * Menyelesaikan servis kendaraan (COMPLETED), beri +15 poin KPI tetap, dan teruskan tagihan ke Kasir Bengkel.
     */
    public function complete(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);
        $user = $request->user();

        $validated = $request->validate([
            'laborCost' => 'nullable|numeric|min:0',
            'diagnosticResult' => 'nullable|string',
            'actionsTaken' => 'nullable|string',
        ]);

        $order = $this->workshopService->completeService($id, [
            'labor_cost' => $validated['laborCost'] ?? null,
            'diagnostic_result' => $validated['diagnosticResult'] ?? null,
            'actions_taken' => $validated['actionsTaken'] ?? 'Servis kendaraan selesai diuji coba.',
        ], $user);

        $msg = $order->payment_status === 'PENDING_VERIFICATION'
            ? "SPK #{$order->order_number} selesai! Tagihan otomatis diteruskan ke Kasir Bengkel."
            : "SPK #{$order->order_number} selesai tuntas.";

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => $msg,
            'data' => $order,
        ]);
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);
        $user = $request->user();

        $order = $this->workshopService->cancelWorkOrder($id, $user);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Work Order #{$order->order_number} dibatalkan.",
            'data' => $order,
        ]);
    }

    /**
     * Pendaftaran SPK Servis via endpoint umum / work-orders (kompatibilitas).
     */
    public function store(Request $request): JsonResponse
    {
        $this->checkWorkshopAccess($request);

        $validated = $request->validate([
            'customerId' => 'nullable|exists:customers,id',
            'customerName' => 'nullable|string|max:150',
            'customerPhone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'vehicleId' => 'nullable|exists:vehicles,id',
            'externalVehicleName' => 'nullable|string|max:150',
            'externalLicensePlate' => 'nullable|string|max:30',
            'serviceType' => 'nullable|in:AFTERSALES_SHOWROOM,GENERAL_SERVICE_EXTERNAL,INTERNAL_RECONDITION',
            'assignedMechanicId' => 'nullable|exists:users,id',
            'mechanicId' => 'nullable|exists:mechanics,id',
            'mechanicIds' => 'nullable|array',
            'mechanicIds.*' => 'exists:mechanics,id',
            'currentMileage' => 'nullable|integer|min:0',
            'customerComplaint' => 'required|string',
            'scheduledDate' => 'nullable|date',
            'laborCost' => 'nullable|numeric|min:0',
            'parkingBayLocation' => 'nullable|string|max:50',
            'isAftersalesWarranty' => 'nullable|boolean',
            'status' => 'nullable|string|max:40',
        ]);

        $data = [
            'service_type' => $validated['serviceType'] ?? 'GENERAL_SERVICE_EXTERNAL',
            'customer_id' => $validated['customerId'] ?? null,
            'customer_name' => $validated['customerName'] ?? null,
            'customer_phone' => $validated['customerPhone'] ?? null,
            'vehicle_id' => $validated['vehicleId'] ?? null,
            'external_vehicle_name' => $validated['externalVehicleName'] ?? null,
            'external_license_plate' => $validated['externalLicensePlate'] ?? null,
            'assigned_mechanic_id' => $validated['assignedMechanicId'] ?? null,
            'mechanic_id' => $validated['mechanicId'] ?? null,
            'mechanic_ids' => $validated['mechanicIds'] ?? [],
            'current_mileage' => $validated['currentMileage'] ?? 0,
            'customer_complaint' => $validated['customerComplaint'],
            'scheduled_date' => $validated['scheduledDate'] ?? now(),
            'labor_cost' => $validated['laborCost'] ?? 0,
            'parking_bay_location' => $validated['parkingBayLocation'] ?? 'Parkiran Antrean A',
            'is_aftersales_warranty' => $validated['isAftersalesWarranty'] ?? false,
            'status' => $validated['status'] ?? 'REQUESTED',
            'auto_dispatch' => false,
        ];

        $order = $this->workshopService->createWorkOrder($data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Work order berhasil didaftarkan.',
            'data' => $order,
        ], 201);
    }

    public function addPart(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);
        $user = $request->user();

        $validated = $request->validate([
            'sparePartId' => 'required|exists:spare_parts,id',
            'quantity' => 'required|integer|min:1',
        ]);

        $order = $this->workshopService->addPartToWorkOrder($id, [
            'spare_part_id' => $validated['sparePartId'],
            'quantity' => $validated['quantity'],
        ], $user);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $order,
        ], 201);
    }

    // ==========================================
    // RESERVASI SERVIS ONLINE (BERBASIS AKUN)
    // ==========================================

    /**
     * Mengambil daftar unit mobil showroom yang pernah dibeli user (beserta status garansi aftersales).
     */
    public function myVehicles(Request $request): JsonResponse
    {
        $user = $request->user();
        $customer = Customer::where('user_id', $user->id)->first();

        if (!$customer) {
            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'data' => [],
            ]);
        }

        $orders = SalesOrder::with(['vehicle.variant.model.brand', 'vehicle.warranties'])
            ->where('customer_id', $customer->id)
            ->whereIn('status', ['PAID', 'DELIVERED'])
            ->get();

        $vehicles = $orders->map(function ($so) {
            $v = $so->vehicle;
            if (!$v) {
                return null;
            }
            $activeWarranty = $v->warranties->firstWhere('status', 'ACTIVE');
            $brand = $v->variant?->model?->brand?->name ?? '';
            $model = $v->variant?->model?->name ?? '';
            $variant = $v->variant?->name ?? '';
            return [
                'id' => $v->id,
                'salesOrderId' => $so->id,
                'orderNumber' => $so->order_number,
                'name' => trim("{$brand} {$model} {$variant} ({$v->manufacture_year})"),
                'plateNumber' => $v->plate_number ?? '-',
                'vin' => $v->vin,
                'hasActiveWarranty' => (bool) $activeWarranty,
                'warrantyCode' => $activeWarranty?->warranty_code,
                'warrantyEndDate' => $activeWarranty?->end_date?->toDateString(),
            ];
        })->filter()->values();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $vehicles,
        ]);
    }

    /**
     * Daftar reservasi servis milik akun yang sedang login.
     */
    public function myReservations(Request $request): JsonResponse
    {
        $reservations = ServiceReservation::with(['vehicle.variant.model.brand', 'workOrder'])
            ->where('user_id', $request->user()->id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $reservations,
        ]);
    }

    /**
     * Customer (publik baru via Register atau pembeli showroom) membuat reservasi servis.
     */
    public function storeReservation(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($request->filled('reservationDate') && ! $request->filled('preferredDate')) {
            $request->merge(['preferredDate' => $request->input('reservationDate')]);
        }
        if ($request->filled('reservationTime') && ! $request->filled('preferredTime')) {
            $request->merge(['preferredTime' => $request->input('reservationTime')]);
        }
        if ($request->filled('serviceType') && ! in_array($request->input('serviceType'), ['GENERAL_SERVICE_EXTERNAL', 'AFTERSALES_SHOWROOM'], true) && ! $request->filled('complaint')) {
            $request->merge([
                'complaint' => $request->input('serviceType'),
                'serviceType' => $request->filled('vehicleId') ? 'AFTERSALES_SHOWROOM' : 'GENERAL_SERVICE_EXTERNAL',
            ]);
        }

        $validated = $request->validate([
            'serviceType' => 'nullable|in:GENERAL_SERVICE_EXTERNAL,AFTERSALES_SHOWROOM',
            'vehicleId' => 'nullable|exists:vehicles,id',
            'vehicleName' => 'required_without:vehicleId|nullable|string|max:150',
            'licensePlate' => 'required_without:vehicleId|nullable|string|max:30',
            'customerPhone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'preferredDate' => 'required|date|after_or_equal:today',
            'preferredTime' => ['required', 'string', 'regex:/^([01]\d|2[0-3]):[0-5]\d$/'],
            'complaint' => 'required|string|max:1000',
        ]);

        [$hour, $minute] = array_map('intval', explode(':', $validated['preferredTime']));
        $totalMinutes = $hour * 60 + $minute;
        if ($totalMinutes < 480 || $totalMinutes > 1020) {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Jam reservasi servis hanya tersedia pada jam operasional 08:00 - 17:00 WIB.',
                'errors' => [
                    'preferredTime' => ['Jam reservasi servis harus di antara 08:00 sampai 17:00 WIB.'],
                    'reservationTime' => ['Jam reservasi servis harus di antara 08:00 sampai 17:00 WIB.'],
                ],
            ], 422);
        }

        $customer = Customer::firstOrCreate(
            ['user_id' => $user->id],
            [
                'full_name' => $user->full_name,
                'phone' => $validated['customerPhone'] ?? ($user->phone ?: '-'),
                'email' => $user->email,
                'classification' => 'INDIVIDUAL_REGULAR',
            ]
        );

        $vehicleId = $validated['vehicleId'] ?? null;
        $serviceType = $validated['serviceType'] ?? ($vehicleId ? 'AFTERSALES_SHOWROOM' : 'GENERAL_SERVICE_EXTERNAL');
        $vehicleName = $validated['vehicleName'] ?? '';
        $licensePlate = strtoupper(trim($validated['licensePlate'] ?? ''));
        $isWarranty = false;

        if ($vehicleId) {
            // Pastikan unit showroom memang milik customer atau ada di sistem
            $vehicle = Vehicle::with(['variant.model.brand', 'warranties'])->findOrFail($vehicleId);
            $brand = $vehicle->variant?->model?->brand?->name ?? '';
            $model = $vehicle->variant?->model?->name ?? '';
            $vehicleName = trim("{$brand} {$model} ({$vehicle->manufacture_year})");
            $licensePlate = $vehicle->plate_number ?: ($licensePlate ?: $vehicle->vin);
            $isWarranty = Warranty::where('vehicle_id', $vehicle->id)
                ->where('status', 'ACTIVE')
                ->exists();
        }

        $dateStr = now()->format('Ymd');
        $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
        $code = "RSV-{$dateStr}-{$randSuffix}";

        $reservation = ServiceReservation::create([
            'reservation_code' => $code,
            'user_id' => $user->id,
            'customer_id' => $customer->id,
            'vehicle_id' => $vehicleId,
            'service_type' => $serviceType,
            'customer_name' => $user->full_name,
            'customer_phone' => $validated['customerPhone'] ?? ($customer->phone ?: ($user->phone ?: '-')),
            'vehicle_name' => $vehicleName,
            'license_plate' => $licensePlate,
            'preferred_date' => $validated['preferredDate'],
            'preferred_time' => $validated['preferredTime'],
            'complaint' => $validated['complaint'],
            'is_aftersales_warranty' => $isWarranty,
            'status' => 'PENDING',
        ]);

        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'CREATE_SERVICE_RESERVATION',
            'module' => 'WORKSHOP',
            'record_id' => $reservation->id,
            'payload' => json_encode(['code' => $code, 'serviceType' => $serviceType]),
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => "Reservasi servis #{$code} berhasil dibuat.",
            'data' => $reservation->load(['vehicle.variant.model.brand']),
        ], 201);
    }

    public function cancelMyReservation(Request $request, int $id): JsonResponse
    {
        $reservation = ServiceReservation::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        if ($reservation->status !== 'PENDING') {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Status transaksi tidak dapat dibatalkan.',
            ], 422);
        }

        $reservation->update(['status' => 'CANCELLED']);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Reservasi #{$reservation->reservation_code} berhasil dibatalkan.",
            'data' => $reservation,
        ]);
    }

    /**
     * Daftar seluruh reservasi servis untuk meja SA Bengkel.
     */
    public function getReservations(Request $request): JsonResponse
    {
        $this->checkWorkshopCustomerReadAccess($request);
        $user = $request->user();

        $query = ServiceReservation::with(['customer', 'vehicle.variant.model.brand', 'workOrder']);
        if ($user && $user->role === 'CUSTOMER') {
            $query->where('user_id', $user->id);
        }

        if ($request->filled('status') && $request->query('status') !== 'ALL') {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->where(function ($q) use ($s) {
                $q->where('reservation_code', 'like', "%{$s}%")
                    ->orWhere('customer_name', 'like', "%{$s}%")
                    ->orWhere('license_plate', 'like', "%{$s}%")
                    ->orWhere('vehicle_name', 'like', "%{$s}%");
            });
        }

        $items = $query->orderBy('preferred_date', 'asc')
            ->orderBy('preferred_time', 'asc')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $items,
        ]);
    }

    /**
     * SA Check-In reservasi saat mobil tiba -> terbit Antrean / langsung masuk Pit jika ada mekanik AVAILABLE.
     */
    public function checkInReservation(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);
        $user = $request->user();

        return DB::transaction(function () use ($id, $user) {
            $reservation = ServiceReservation::lockForUpdate()->findOrFail($id);

            if ($reservation->status === 'CHECKED_IN') {
                throw new BadRequestHttpException('Reservasi ini sudah di-check-in sebelumnya.');
            }
            if ($reservation->status === 'CANCELLED') {
                throw new BadRequestHttpException('Reservasi yang sudah dibatalkan tidak dapat di-check-in.');
            }

            $workOrder = $this->workshopService->createIntakeTicket([
                'service_type' => $reservation->service_type,
                'customer_id' => $reservation->customer_id,
                'customer_name' => $reservation->customer_name,
                'customer_phone' => $reservation->customer_phone,
                'vehicle_id' => $reservation->vehicle_id,
                'external_vehicle_name' => $reservation->vehicle_id ? null : $reservation->vehicle_name,
                'external_license_plate' => $reservation->vehicle_id ? null : $reservation->license_plate,
                'customer_complaint' => $reservation->complaint,
                'is_aftersales_warranty' => $reservation->is_aftersales_warranty,
            ], $user, 'CHECKIN_RESERVATION');

            $reservation->update([
                'status' => 'CHECKED_IN',
                'work_order_id' => $workOrder->id,
            ]);

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'message' => "Reservasi #{$reservation->reservation_code} berhasil check-in (Antrean {$workOrder->queue_number}).",
                'data' => [
                    'reservation' => $reservation->fresh(),
                    'workOrder' => $workOrder,
                ],
            ]);
        });
    }

    public function cancelReservationByStaff(Request $request, int $id): JsonResponse
    {
        $this->checkWorkshopAccess($request);

        $reservation = ServiceReservation::findOrFail($id);
        if ($reservation->status === 'CHECKED_IN') {
            throw new BadRequestHttpException('Reservasi yang sudah check-in tidak dapat dibatalkan di sini.');
        }

        $reservation->update(['status' => 'CANCELLED']);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Reservasi #{$reservation->reservation_code} dibatalkan.",
            'data' => $reservation,
        ]);
    }
}
