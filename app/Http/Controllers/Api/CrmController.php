<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Crm\StoreCustomerRequest;
use App\Http\Requests\Crm\UpdateCustomerRequest;
use App\Http\Resources\CustomerResource;
use App\Http\Resources\CustomerWishlistResource;
use App\Http\Resources\FollowUpResource;
use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\CustomerWishlist;
use App\Models\FollowUp;
use App\Models\Inquiry;
use App\Models\Lead;
use App\Models\User;
use App\Services\CrmLeadService;
use App\Services\CrmMlPredictiveService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CrmController extends Controller
{
    public function __construct(
        protected CrmLeadService $crmService,
        protected CrmMlPredictiveService $mlService
    ) {}

    /**
     * Mendapatkan analitik CRM, metrik showroom, funnel penjualan, dan ringkasan prospek prioritas.
     */
    public function getAnalytics(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'period' => ['nullable', 'string', Rule::in(['all', 'today', 'week', 'month'])],
            'salesId' => ['nullable', 'integer', 'min:1', 'exists:users,id'],
        ]);

        $period = $validated['period'] ?? 'all';
        $salesId = isset($validated['salesId']) ? (int) $validated['salesId'] : null;

        $analytics = $this->mlService->getAnalyticsAndPredictions($period, $salesId);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $analytics,
        ]);
    }

    public function exportAnalytics(Request $request, \App\Services\AnalyticsExportService $exportService)
    {
        $validated = $request->validate([
            'period' => ['nullable', 'string', Rule::in(['all', 'today', 'week', 'month'])],
            'salesId' => ['nullable', 'integer', 'min:1', 'exists:users,id'],
            'format' => ['nullable', 'string', Rule::in(['csv', 'xlsx'])],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after:date_from'],
            'sections' => ['nullable', 'array'],
            'sections.*' => ['string'],
        ]);

        $period = $validated['period'] ?? 'all';
        $salesId = isset($validated['salesId']) ? (int) $validated['salesId'] : null;
        $format = $validated['format'] ?? 'csv';
        $selectedSections = $validated['sections'] ?? [];

        $analytics = $this->mlService->getAnalyticsAndPredictions($period, $salesId);

        $summary = $analytics['summary'] ?? [];
        $funnel = $analytics['funnel'] ?? $analytics['statusBreakdown'] ?? [];
        $sources = $analytics['sourceBreakdown'] ?? $analytics['sources'] ?? [];
        $salesPerf = $analytics['salesPerformance'] ?? [];
        $predictions = $analytics['predictions'] ?? $analytics['insights'] ?? [];

        $availableSections = [
            'overview' => [
                'label' => 'CRM Overview KPIs',
                'columns' => ['Metric', 'Value'],
                'rows' => collect($summary)->map(fn ($v, $k) => [(string) $k, is_scalar($v) ? $v : json_encode($v)])->values()->all(),
            ],
            'funnel' => [
                'label' => 'Pipeline Funnel Breakdown',
                'columns' => ['Stage / Status', 'Count / Value'],
                'rows' => collect($funnel)->map(fn ($v, $k) => [is_array($v) ? ($v['status'] ?? $v['label'] ?? $k) : (string) $k, is_array($v) ? ($v['count'] ?? $v['value'] ?? json_encode($v)) : $v])->values()->all(),
            ],
            'sources' => [
                'label' => 'Lead Sources & Channels',
                'columns' => ['Source', 'Count / Conversion'],
                'rows' => collect($sources)->map(fn ($v, $k) => [is_array($v) ? ($v['source'] ?? $v['name'] ?? $k) : (string) $k, is_array($v) ? ($v['count'] ?? json_encode($v)) : $v])->values()->all(),
            ],
            'sales_performance' => [
                'label' => 'Sales Team Performance',
                'columns' => ['Sales Name', 'Leads', 'Won / Converted', 'Conversion Rate'],
                'rows' => collect($salesPerf)->map(fn ($row) => [
                    $row['name'] ?? $row['salesName'] ?? '-',
                    $row['totalLeads'] ?? $row['leads'] ?? 0,
                    $row['wonLeads'] ?? $row['converted'] ?? 0,
                    $row['conversionRate'] ?? 0,
                ])->values()->all(),
            ],
            'predictions' => [
                'label' => 'ML Predictions & Insights',
                'columns' => ['Key', 'Detail'],
                'rows' => collect($predictions)->map(fn ($v, $k) => [(string) $k, is_scalar($v) ? $v : json_encode($v)])->values()->all(),
            ],
        ];

        return $exportService->export(
            'crm',
            $format,
            $selectedSections,
            $availableSections,
            ['period' => $period, 'salesId' => $salesId, 'date_from' => $validated['date_from'] ?? null, 'date_to' => $validated['date_to'] ?? null],
            $request->user()
        );
    }

    public function getPipelineSummary(): JsonResponse
    {
        $summary = $this->crmService->getPipelineSummary();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $summary,
        ]);
    }

    public function getLeads(Request $request): JsonResponse
    {
        $query = Lead::with(['customer', 'assignedSales', 'interestedVehicle.variant.model.brand']);

        $user = $request->user();
        if ($user && $user->role === 'SALES') {
            $query->where('assigned_sales_id', $user->id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('source')) {
            $query->where('source', $request->query('source'));
        }

        // Filter kategori kanal pemasaran (Online vs Offline)
        if ($request->filled('channelCategory')) {
            $category = strtoupper((string) $request->query('channelCategory'));
            if ($category === 'ONLINE') {
                $query->whereIn('source', ['WEBSITE_CATALOG', 'AI_ASSISTANT', 'WHATSAPP_INQUIRY', 'SOCIAL_MEDIA']);
            } elseif ($category === 'OFFLINE') {
                $query->whereIn('source', ['WALK_IN', 'PHONE_INQUIRY', 'EXHIBITION_EVENT', 'CORPORATE_OUTBOUND', 'REFERRAL']);
            }
        }

        if ($request->filled('assignedSalesId')) {
            $query->where('assigned_sales_id', $request->query('assignedSalesId'));
        }

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->where(function ($q) use ($s) {
                $q->where('lead_code', 'like', "%{$s}%")
                    ->orWhereHas('customer', function ($cq) use ($s) {
                        $cq->where('full_name', 'like', "%{$s}%")
                            ->orWhere('phone', 'like', "%{$s}%");
                    });
            });
        }

        $page = max(1, (int) $request->query('page', 1));
        $limit = min(100, max(1, (int) $request->query('limit', 10)));

        $total = $query->count();
        $items = $query->skip(($page - 1) * $limit)
            ->take($limit)
            ->orderBy('id', 'desc')
            ->get();

        // Kepatuhan privasi UU PDP No. 27/2022: Sensor nomor kontak konsumen secara default
        $items->transform(function ($lead) {
            if ($lead->customer) {
                if ($lead->customer->phone !== null && $lead->customer->phone !== '') {
                    $raw = (string) $lead->customer->phone;
                    $len = strlen($raw);
                    if ($len >= 8) {
                        $lead->customer->phone = substr($raw, 0, 4) . '****' . substr($raw, -4);
                    } elseif ($len >= 5) {
                        $lead->customer->phone = substr($raw, 0, 2) . '****' . substr($raw, -2);
                    } else {
                        $lead->customer->phone = '****';
                    }
                }
                $lead->customer->is_masked = true;
            }
            $lead->is_masked = true;

            return $lead;
        });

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

    public function getLeadById(int $id): JsonResponse
    {
        $lead = Lead::with([
            'customer',
            'assignedSales',
            'interestedVehicle.variant.model.brand',
            'inquiries',
            'followUps.salesStaff',
            'quotations',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $lead,
        ]);
    }

    public function createLead(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customerId' => 'required|exists:customers,id',
            'assignedSalesId' => 'nullable|exists:users,id',
            'interestedVehicleId' => 'nullable|exists:vehicles,id',
            'source' => 'nullable|in:WALK_IN,WEBSITE_CATALOG,AI_ASSISTANT,PHONE_INQUIRY,WHATSAPP_INQUIRY,EXHIBITION_EVENT,CORPORATE_OUTBOUND,SOCIAL_MEDIA,REFERRAL',
            'status' => 'nullable|in:LEAD,INQUIRY,CONTACTED,INTERESTED,NEGOTIATION,BOOKING,SOLD,LOST',
            'priorityScore' => 'nullable|integer|min:1|max:3',
            'budgetRange' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        $data = [
            'customer_id' => $validated['customerId'],
            'assigned_sales_id' => $validated['assignedSalesId'] ?? null,
            'interested_vehicle_id' => $validated['interestedVehicleId'] ?? null,
            'source' => $validated['source'] ?? 'WEBSITE_CATALOG',
            'status' => $validated['status'] ?? 'LEAD',
            'priority_score' => $validated['priorityScore'] ?? 1,
            'budget_range' => $validated['budgetRange'] ?? null,
            'notes' => $validated['notes'] ?? null,
        ];

        $lead = $this->crmService->createLead($data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $lead,
        ], 201);
    }

    public function createQuickWalkIn(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fullName' => 'required|string|max:150',
            'phone' => ['required', 'string', 'min:9', 'max:30', 'regex:/^[0-9]+$/'],
            'email' => 'nullable|email|max:100',
            'occupation' => 'nullable|string|max:100',
            'interestedVehicleId' => 'nullable|exists:vehicles,id',
            'budgetRange' => 'nullable|numeric|min:0',
            'budget_range' => 'nullable|numeric|min:0',
            'priorityScore' => 'nullable|integer|in:1,2,3',
            'priority_score' => 'nullable|integer|in:1,2,3',
            'notes' => 'nullable|string|max:1000',
        ]);

        if (!empty($validated['interestedVehicleId'])) {
            $vehicle = \App\Models\Vehicle::find($validated['interestedVehicleId']);
            if ($vehicle && in_array($vehicle->status, ['SOLD', 'RESERVED'])) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 400,
                    'message' => 'Unit kendaraan ini baru saja terjual atau telah dipesan oleh prospek lain.',
                ], 400);
            }
        }

        $data = [
            'full_name' => $validated['fullName'],
            'phone' => $validated['phone'],
            'email' => $validated['email'] ?? null,
            'occupation' => $validated['occupation'] ?? null,
            'interested_vehicle_id' => $validated['interestedVehicleId'] ?? null,
            'budget_range' => $validated['budgetRange'] ?? $validated['budget_range'] ?? null,
            'priority_score' => $validated['priorityScore'] ?? $validated['priority_score'] ?? 2,
            'notes' => $validated['notes'] ?? null,
        ];

        $lead = $this->crmService->createQuickWalkIn($data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Tamu showroom berhasil didaftarkan.',
            'data' => $lead,
        ], 201);
    }

    public function updatePipelineStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:LEAD,INQUIRY,CONTACTED,INTERESTED,NEGOTIATION,BOOKING,SOLD,LOST',
            'lostReason' => 'required_if:status,LOST|nullable|in:PRICE_TOO_HIGH,BOUGHT_OTHER_DEALER,LEASING_REJECTED,UNRESPONSIVE_COLD,POSTPONED_PURCHASE,DESIRED_UNIT_SOLD_OUT,OTHER',
            'lostReasonDetails' => 'nullable|string|max:255',
        ]);

        $lead = Lead::findOrFail($id);
        $user = $request->user();

        // Otorisasi: Sales hanya boleh mengubah status prospek miliknya
        if ($user && $user->role === 'SALES' && $lead->assigned_sales_id !== $user->id) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda tidak memiliki wewenang untuk mengubah status prospek ini.',
            ], 403);
        }

        // Aturan validasi transisi antar status (PRD Section 7 & AC-08)
        $allowedTransitions = [
            'LEAD' => ['CONTACTED', 'INTERESTED', 'LOST'],
            'INQUIRY' => ['CONTACTED', 'INTERESTED', 'LOST'],
            'CONTACTED' => ['INTERESTED', 'NEGOTIATION', 'LOST'],
            'INTERESTED' => ['NEGOTIATION', 'BOOKING', 'LOST'],
            'NEGOTIATION' => ['BOOKING', 'LOST'],
            'BOOKING' => ['SOLD', 'LOST'],
            'SOLD' => [],
            'LOST' => ['CONTACTED', 'INTERESTED', 'LEAD'],
        ];

        $currentStatus = $lead->status;
        $targetStatus = $validated['status'];

        if ($targetStatus !== $currentStatus && !in_array($targetStatus, $allowedTransitions[$currentStatus] ?? [])) {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Perpindahan tahapan tidak diizinkan. Silakan ikuti tahapan pipeline yang berlaku.',
            ], 422);
        }

        $lead->status = $targetStatus;

        if ($targetStatus === 'LOST') {
            $lead->lost_reason = $validated['lostReason'] ?? 'OTHER';
            $lead->lost_reason_details = $validated['lostReasonDetails'] ?? null;
            $lead->lost_at = now();
        }

        $lead->save();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Status prospek berhasil diperbarui.',
            'data' => $lead->load(['customer', 'assignedSales', 'interestedVehicle.variant.model.brand']),
        ]);
    }

    public function assignLead(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'salesId' => 'required|exists:users,id',
        ]);

        $lead = Lead::findOrFail($id);
        $lead->update(['assigned_sales_id' => $validated['salesId']]);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $lead->load(['customer', 'assignedSales']),
        ]);
    }

    public function roundRobinAssign(int $id): JsonResponse
    {
        $lead = $this->crmService->roundRobinAssign($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $lead,
        ]);
    }

    public function createFollowUp(Request $request, int $id): JsonResponse
    {
        $lead = Lead::findOrFail($id);
        $user = $request->user();

        if ($user && $user->role === 'SALES' && $lead->assigned_sales_id !== null && $lead->assigned_sales_id !== $user->id) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda tidak memiliki akses untuk tindakan ini.',
            ], 403);
        }

        $validated = $request->validate([
            'method' => 'required|in:WHATSAPP_CHAT,PHONE_CALL,SHOWROOM_VISIT,TEST_DRIVE_SESSION,EMAIL_OFFER',
            'scheduledDate' => 'required|date',
            'notes' => 'required|string|min:3|max:2000',
            'isCompleted' => 'nullable|boolean',
            'actualDate' => 'nullable|date',
            'outcomeStatus' => 'required_if:isCompleted,true|nullable|string|min:3|max:1000',
        ]);

        $isCompleted = (bool) ($validated['isCompleted'] ?? false);
        $scheduledDate = Carbon::parse($validated['scheduledDate'])->setTimezone('UTC');
        $actualDate = $isCompleted
            ? (! empty($validated['actualDate']) ? Carbon::parse($validated['actualDate'])->setTimezone('UTC') : now('UTC'))
            : null;

        $followUp = FollowUp::create([
            'lead_id' => $lead->id,
            'sales_staff_id' => $user->id,
            'method' => $validated['method'],
            'scheduled_date' => $scheduledDate,
            'actual_date' => $actualDate,
            'notes' => trim($validated['notes']),
            'outcome_status' => $isCompleted ? trim((string) ($validated['outcomeStatus'] ?? '')) : null,
            'is_completed' => $isCompleted,
        ]);

        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'CREATE_FOLLOW_UP',
            'module' => 'CRM',
            'record_id' => $followUp->id,
            'payload' => json_encode([
                'leadId' => $lead->id,
                'method' => $followUp->method,
                'scheduledDate' => $followUp->scheduled_date?->toIso8601String(),
                'isCompleted' => $followUp->is_completed,
            ]),
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        $followUp->load(['salesStaff', 'lead.customer', 'lead.interestedVehicle.variant.model.brand']);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Jadwal kontak berhasil disimpan.',
            'data' => (new FollowUpResource($followUp))->resolve(),
        ], 201);
    }

    public function updateFollowUp(Request $request, int $id): JsonResponse
    {
        $followUp = FollowUp::with('lead')->findOrFail($id);
        $user = $request->user();

        if ($user && $user->role === 'SALES' && $followUp->sales_staff_id !== $user->id && $followUp->lead?->assigned_sales_id !== $user->id) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda tidak memiliki akses untuk tindakan ini.',
            ], 403);
        }

        if ($followUp->is_completed) {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Jadwal kontak yang sudah selesai tidak dapat diubah.',
            ], 422);
        }

        $validated = $request->validate([
            'method' => 'sometimes|required|in:WHATSAPP_CHAT,PHONE_CALL,SHOWROOM_VISIT,TEST_DRIVE_SESSION,EMAIL_OFFER',
            'scheduledDate' => 'sometimes|required|date',
            'notes' => 'sometimes|required|string|min:3|max:2000',
        ]);

        if (empty($validated)) {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Minimal satu perubahan (metode, tanggal jadwal, atau catatan) wajib diisi.',
            ], 422);
        }

        if (array_key_exists('method', $validated)) {
            $followUp->method = $validated['method'];
        }
        if (array_key_exists('scheduledDate', $validated)) {
            $followUp->scheduled_date = Carbon::parse($validated['scheduledDate'])->setTimezone('UTC');
        }
        if (array_key_exists('notes', $validated)) {
            $followUp->notes = trim($validated['notes']);
        }
        $followUp->save();

        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'UPDATE_FOLLOW_UP',
            'module' => 'CRM',
            'record_id' => $followUp->id,
            'payload' => json_encode($validated),
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        $followUp->load(['salesStaff', 'lead.customer', 'lead.interestedVehicle.variant.model.brand']);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Jadwal kontak berhasil diperbarui.',
            'data' => (new FollowUpResource($followUp))->resolve(),
        ]);
    }

    public function completeFollowUp(Request $request, int $id): JsonResponse
    {
        $followUp = FollowUp::with('lead')->findOrFail($id);
        $user = $request->user();

        if ($user && $user->role === 'SALES' && $followUp->sales_staff_id !== $user->id && $followUp->lead?->assigned_sales_id !== $user->id) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda tidak memiliki akses untuk tindakan ini.',
            ], 403);
        }

        if ($followUp->is_completed) {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Jadwal kontak yang sudah selesai tidak dapat diubah.',
            ], 422);
        }

        $validated = $request->validate([
            'outcomeNotes' => 'required|string|min:3|max:1000',
        ]);

        $followUp->update([
            'is_completed' => true,
            'actual_date' => now('UTC'),
            'outcome_status' => trim($validated['outcomeNotes']),
        ]);

        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'COMPLETE_FOLLOW_UP',
            'module' => 'CRM',
            'record_id' => $followUp->id,
            'payload' => json_encode([
                'outcomeStatus' => $followUp->outcome_status,
            ]),
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        $followUp->load(['salesStaff', 'lead.customer', 'lead.interestedVehicle.variant.model.brand']);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Jadwal kontak berhasil ditandai selesai.',
            'data' => (new FollowUpResource($followUp))->resolve(),
        ]);
    }

    public function getInquiries(Request $request): JsonResponse
    {
        $query = Inquiry::with(['lead.customer', 'answeredBy']);

        if ($request->has('isAnswered')) {
            $query->where('is_answered', filter_var($request->query('isAnswered'), FILTER_VALIDATE_BOOLEAN));
        }

        $inquiries = $query->orderBy('created_at', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $inquiries,
        ]);
    }

    public function createInquiry(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fullName' => 'required|string|max:150',
            'phone' => ['required', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'email' => 'nullable|email',
            'inquiryNotes' => 'required|string',
            'vehicleId' => 'nullable|exists:vehicles,id',
            'source' => 'nullable|string',
            'budgetRange' => 'nullable|numeric',
        ]);

        $customer = Customer::firstOrCreate(
            ['phone' => $validated['phone']],
            [
                'full_name' => $validated['fullName'],
                'email' => $validated['email'] ?? null,
                'classification' => 'INDIVIDUAL_REGULAR',
            ]
        );

        $dateStr = now()->format('Ymd');
        $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
        $leadCode = "LD-{$dateStr}-{$randSuffix}";

        $lead = Lead::create([
            'lead_code' => $leadCode,
            'customer_id' => $customer->id,
            'interested_vehicle_id' => $validated['vehicleId'] ?? null,
            'source' => $validated['source'] ?? 'WEBSITE_CATALOG',
            'status' => 'INQUIRY',
            'budget_range' => $validated['budgetRange'] ?? null,
            'notes' => $validated['inquiryNotes'],
        ]);

        $inquiry = Inquiry::create([
            'lead_id' => $lead->id,
            'subject' => "Minat unit: {$validated['inquiryNotes']}",
            'inquiry_notes' => $validated['inquiryNotes'],
            'source' => $validated['source'] ?? 'WEBSITE_CATALOG',
            'is_answered' => false,
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $inquiry->load('lead.customer'),
        ], 201);
    }

    public function answerInquiry(Request $request, int $id): JsonResponse
    {
        $inquiry = Inquiry::findOrFail($id);
        $inquiry->update([
            'is_answered' => true,
            'answered_at' => now(),
            'answered_by_id' => $request->user()->id,
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $inquiry->load('answeredBy'),
        ]);
    }

    public function getActivities(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'nullable|in:PENDING,COMPLETED,ALL',
            'method' => 'nullable|in:ALL,WHATSAPP_CHAT,PHONE_CALL,SHOWROOM_VISIT,TEST_DRIVE_SESSION,EMAIL_OFFER',
            'search' => 'nullable|string|max:100',
            'scheduledDate' => 'nullable|date_format:Y-m-d',
            'page' => 'nullable|integer|min:1',
            'limit' => 'nullable|integer|min:1|max:50',
        ]);

        $baseQuery = FollowUp::with([
            'salesStaff',
            'lead.customer',
            'lead.interestedVehicle.variant.model.brand',
        ]);

        $user = $request->user();
        if ($user && $user->role === 'SALES') {
            $baseQuery->where(function ($q) use ($user) {
                $q->where('sales_staff_id', $user->id)
                    ->orWhereHas('lead', fn ($lq) => $lq->where('assigned_sales_id', $user->id));
            });
        }

        $nowUtc = now('UTC');
        $endOfTodayJakartaInUtc = now('Asia/Jakarta')->endOfDay()->setTimezone('UTC');

        $summary = [
            'totalCount' => (clone $baseQuery)->count(),
            'todayCount' => (clone $baseQuery)
                ->where('is_completed', false)
                ->where('scheduled_date', '>=', $nowUtc)
                ->where('scheduled_date', '<=', $endOfTodayJakartaInUtc)
                ->count(),
            'overdueCount' => (clone $baseQuery)
                ->where('is_completed', false)
                ->where('scheduled_date', '<', $nowUtc)
                ->count(),
            'completedCount' => (clone $baseQuery)
                ->where('is_completed', true)
                ->count(),
        ];

        $query = clone $baseQuery;

        $status = $validated['status'] ?? 'ALL';
        if ($status === 'PENDING') {
            $query->where('is_completed', false);
        } elseif ($status === 'COMPLETED') {
            $query->where('is_completed', true);
        }

        if (! empty($validated['method']) && $validated['method'] !== 'ALL') {
            $query->where('method', $validated['method']);
        }

        if (! empty($validated['scheduledDate'])) {
            $query->whereDate('scheduled_date', $validated['scheduledDate']);
        }

        if (! empty($validated['search'])) {
            $s = trim($validated['search']);
            $query->where(function ($q) use ($s) {
                $q->where('notes', 'like', "%{$s}%")
                    ->orWhereHas('salesStaff', fn ($sq) => $sq->where('full_name', 'like', "%{$s}%"))
                    ->orWhereHas('lead.customer', function ($cq) use ($s) {
                        $cq->where('full_name', 'like', "%{$s}%")
                            ->orWhere('phone', 'like', "%{$s}%");
                    });
            });
        }

        $limit = (int) ($validated['limit'] ?? 10);
        $page = (int) ($validated['page'] ?? 1);

        $paginator = $query
            ->orderBy('is_completed', 'asc')
            ->orderBy('scheduled_date', 'asc')
            ->paginate($limit, ['*'], 'page', $page);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => FollowUpResource::collection($paginator->items())->resolve(),
            'meta' => [
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'perPage' => $paginator->perPage(),
                'total' => $paginator->total(),
                'summary' => $summary,
            ],
        ]);
    }

    public function getCustomers(Request $request): JsonResponse
    {
        $query = Customer::withCount(['leads', 'bookings', 'salesOrders', 'workOrders', 'wishlists']);

        if ($request->filled('classification')) {
            $query->where('classification', $request->query('classification'));
        }

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->where(function ($q) use ($s) {
                $q->where('full_name', 'like', "%{$s}%")
                    ->orWhere('phone', 'like', "%{$s}%")
                    ->orWhere('email', 'like', "%{$s}%")
                    ->orWhere('city', 'like', "%{$s}%");
            });
        }

        $page = max(1, (int) $request->query('page', 1));
        $limit = min(100, max(1, (int) $request->query('limit', 10)));

        $total = $query->count();
        $items = $query->skip(($page - 1) * $limit)
            ->take($limit)
            ->orderBy('id', 'desc')
            ->get();

        $summary = [
            'totalCustomers' => Customer::count(),
            'vipCount' => Customer::where('classification', 'INDIVIDUAL_VIP')->count(),
            'corporateCount' => Customer::where('classification', 'CORPORATE')->count(),
            'withWishlistCount' => Customer::has('wishlists')->count(),
        ];

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => CustomerResource::collection($items)->resolve(),
                'meta' => [
                    'total' => $total,
                    'page' => $page,
                    'limit' => $limit,
                    'totalPages' => (int) ceil($total / $limit),
                    'summary' => $summary,
                ],
            ],
        ]);
    }

    public function getCustomerById(int $id): JsonResponse
    {
        $customer = Customer::with([
            'leads.interestedVehicle.variant.model.brand',
            'bookings.vehicle.variant.model.brand',
            'salesOrders.vehicle.variant.model.brand',
            'testDrives.vehicle.variant.model.brand',
            'workOrders.vehicle.variant.model.brand',
            'wishlists.desiredBrand',
            'wishlists.desiredModel',
            'wishlists.matchedVehicle.variant.model.brand',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => (new CustomerResource($customer))->resolve(),
        ]);
    }

    public function createCustomer(StoreCustomerRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $customer = Customer::create([
            'full_name' => $validated['fullName'],
            'phone' => $validated['phone'],
            'email' => $validated['email'] ?? null,
            'address' => $validated['address'] ?? null,
            'city' => $validated['city'] ?? null,
            'occupation' => $validated['occupation'] ?? null,
            'classification' => $validated['classification'] ?? 'INDIVIDUAL_REGULAR',
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Pelanggan baru berhasil didaftarkan.',
            'data' => (new CustomerResource($customer))->resolve(),
        ], 201);
    }

    public function updateCustomer(UpdateCustomerRequest $request, int $id): JsonResponse
    {
        $customer = Customer::findOrFail($id);
        $validated = $request->validated();

        if (array_key_exists('fullName', $validated)) {
            $customer->full_name = $validated['fullName'];
        }
        if (array_key_exists('phone', $validated)) {
            $customer->phone = $validated['phone'];
        }
        if (array_key_exists('email', $validated)) {
            $customer->email = $validated['email'] !== '' ? $validated['email'] : null;
        }
        if (array_key_exists('address', $validated)) {
            $customer->address = $validated['address'] !== '' ? $validated['address'] : null;
        }
        if (array_key_exists('city', $validated)) {
            $customer->city = $validated['city'] !== '' ? $validated['city'] : null;
        }
        if (array_key_exists('occupation', $validated)) {
            $customer->occupation = $validated['occupation'] !== '' ? $validated['occupation'] : null;
        }
        if (array_key_exists('classification', $validated)) {
            $customer->classification = $validated['classification'] ?? 'INDIVIDUAL_REGULAR';
        }

        $customer->save();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Data pelanggan berhasil diperbarui.',
            'data' => (new CustomerResource($customer))->resolve(),
        ]);
    }

    public function createWishlist(Request $request, int $customerId): JsonResponse
    {
        Customer::findOrFail($customerId);

        $validated = $request->validate([
            'desiredBrandId' => ['nullable', 'integer', 'exists:brands,id'],
            'desiredModelId' => ['nullable', 'integer', 'exists:vehicle_models,id'],
            'desiredYearMin' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'desiredYearMax' => [
                'nullable',
                'integer',
                'min:1900',
                'max:2100',
                Rule::when($request->filled('desiredYearMin'), ['gte:desiredYearMin']),
            ],
            'desiredColor' => ['nullable', 'string', 'max:50'],
            'desiredTransmission' => ['nullable', 'in:MANUAL,AUTOMATIC,CVT,DUAL_CLUTCH'],
            'maxBudget' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:255'],
        ], [
            'desiredYearMax.gte' => 'Tahun maksimal tidak boleh lebih kecil dari tahun minimal.',
        ]);

        $wishlist = CustomerWishlist::create([
            'customer_id' => $customerId,
            'desired_brand_id' => $validated['desiredBrandId'] ?? null,
            'desired_model_id' => $validated['desiredModelId'] ?? null,
            'desired_year_min' => $validated['desiredYearMin'] ?? null,
            'desired_year_max' => $validated['desiredYearMax'] ?? null,
            'desired_color' => $validated['desiredColor'] ?? null,
            'desired_transmission' => $validated['desiredTransmission'] ?? null,
            'max_budget' => $validated['maxBudget'] ?? null,
            'notes' => $validated['notes'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Mobil idaman berhasil disimpan.',
            'data' => (new CustomerWishlistResource($wishlist->load(['desiredBrand', 'desiredModel', 'matchedVehicle'])))->resolve(),
        ], 201);
    }

    public function getWishlistMatches(Request $request): JsonResponse
    {
        $wishlistId = $request->filled('wishlistId') ? (int) $request->query('wishlistId') : null;
        $matches = $this->crmService->matchWishlistVehicles($wishlistId);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $matches,
        ]);
    }

    public function revealContact(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        if ($user && !in_array($user->role, ['SALES', 'SALES_MANAGER', 'ADMIN'])) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda tidak memiliki wewenang untuk mengakses atau membuka kontak prospek ini.',
            ], 403);
        }

        $lead = Lead::findOrFail($id);
        if ($user && $user->role === 'SALES' && $lead->assigned_sales_id !== $user->id) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda tidak memiliki wewenang untuk mengakses atau membuka kontak prospek ini.',
            ], 403);
        }

        $data = $this->crmService->revealLeadContact($id, $request->user(), $request->ip());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Nomor kontak konsumen berhasil dibuka untuk keperluan follow-up resmi.',
            'data' => $data,
        ]);
    }
}

