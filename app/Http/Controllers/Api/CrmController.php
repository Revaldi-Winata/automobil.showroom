<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\CustomerWishlist;
use App\Models\FollowUp;
use App\Models\Inquiry;
use App\Models\Lead;
use App\Models\User;
use App\Services\CrmLeadService;
use App\Services\CrmMlPredictiveService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CrmController extends Controller
{
    public function __construct(
        protected CrmLeadService $crmService,
        protected CrmMlPredictiveService $mlService
    ) {}

    /**
     * Mendapatkan analitik CRM, metrik showroom, funnel penjualan, dan inferensi ML.
     */
    public function getAnalytics(Request $request): JsonResponse
    {
        $period = $request->query('period', 'all');
        $salesId = $request->filled('salesId') ? (int) $request->query('salesId') : null;

        $user = $request->user();
        if ($user && $user->role === 'SALES') {
            $salesId = $user->id;
        }

        $analytics = $this->mlService->getAnalyticsAndPredictions($period, $salesId);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $analytics,
        ]);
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
            'priorityScore' => 'nullable|integer',
            'budgetRange' => 'nullable|numeric',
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
            'phone' => 'required|string|max:30',
            'email' => 'nullable|email',
            'occupation' => 'nullable|string|max:100',
            'interestedVehicleId' => 'nullable|exists:vehicles,id',
            'budgetRange' => 'nullable|numeric',
            'budget_range' => 'nullable|numeric',
            'priorityScore' => 'nullable|integer',
            'priority_score' => 'nullable|integer',
            'notes' => 'nullable|string',
        ]);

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
            'data' => $lead,
        ], 201);
    }

    public function updatePipelineStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:LEAD,INQUIRY,CONTACTED,INTERESTED,NEGOTIATION,BOOKING,SOLD,LOST',
            'lostReason' => 'required_if:status,LOST|in:PRICE_TOO_HIGH,BOUGHT_OTHER_DEALER,LEASING_REJECTED,UNRESPONSIVE_COLD,POSTPONED_PURCHASE,DESIRED_UNIT_SOLD_OUT,OTHER',
            'lostReasonDetails' => 'nullable|string',
        ]);

        $lead = Lead::findOrFail($id);
        $lead->status = $validated['status'];

        if ($validated['status'] === 'LOST') {
            $lead->lost_reason = $validated['lostReason'] ?? 'OTHER';
            $lead->lost_reason_details = $validated['lostReasonDetails'] ?? null;
            $lead->lost_at = now();
        }

        $lead->save();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $lead->load(['customer', 'assignedSales']),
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
        $validated = $request->validate([
            'method' => 'required|in:WHATSAPP_CHAT,PHONE_CALL,SHOWROOM_VISIT,TEST_DRIVE_SESSION,EMAIL_OFFER',
            'scheduledDate' => 'required|date',
            'notes' => 'required|string',
        ]);

        $followUp = FollowUp::create([
            'lead_id' => $id,
            'sales_staff_id' => $request->user()->id,
            'method' => $validated['method'],
            'scheduled_date' => $validated['scheduledDate'],
            'notes' => $validated['notes'],
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $followUp->load('salesStaff'),
        ], 201);
    }

    public function completeFollowUp(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'outcomeNotes' => 'required|string',
        ]);

        $followUp = FollowUp::findOrFail($id);
        $followUp->update([
            'is_completed' => true,
            'actual_date' => now(),
            'outcome_status' => $validated['outcomeNotes'],
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $followUp->load('salesStaff'),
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
            'phone' => 'required|string|max:30',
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
        $query = FollowUp::with(['lead.customer', 'salesStaff']);

        if ($request->filled('scheduledDate')) {
            $query->whereDate('scheduled_date', $request->query('scheduledDate'));
        }

        if ($request->has('isCompleted')) {
            $query->where('is_completed', filter_var($request->query('isCompleted'), FILTER_VALIDATE_BOOLEAN));
        }

        $activities = $query->orderBy('scheduled_date', 'asc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $activities,
        ]);
    }

    public function getCustomers(Request $request): JsonResponse
    {
        $query = Customer::withCount(['leads', 'bookings', 'salesOrders', 'workOrders']);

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
            'data' => $customer,
        ]);
    }

    public function createCustomer(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fullName' => 'required|string|max:150',
            'phone' => 'required|string|max:30',
            'email' => 'nullable|email|max:191',
            'identityNumber' => 'nullable|string|max:50',
            'address' => 'nullable|string',
            'city' => 'nullable|string|max:100',
            'classification' => 'nullable|in:INDIVIDUAL_REGULAR,INDIVIDUAL_VIP,CORPORATE',
        ]);

        $customer = Customer::create([
            'full_name' => $validated['fullName'],
            'phone' => $validated['phone'],
            'email' => $validated['email'] ?? null,
            'identity_number' => $validated['identityNumber'] ?? null,
            'address' => $validated['address'] ?? null,
            'city' => $validated['city'] ?? null,
            'classification' => $validated['classification'] ?? 'INDIVIDUAL_REGULAR',
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $customer,
        ], 201);
    }

    public function updateCustomer(Request $request, int $id): JsonResponse
    {
        $customer = Customer::findOrFail($id);

        $validated = $request->validate([
            'fullName' => 'nullable|string|max:150',
            'phone' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:191',
            'identityNumber' => 'nullable|string|max:50',
            'address' => 'nullable|string',
            'city' => 'nullable|string|max:100',
            'classification' => 'nullable|in:INDIVIDUAL_REGULAR,INDIVIDUAL_VIP,CORPORATE',
        ]);

        if (isset($validated['fullName'])) $customer->full_name = $validated['fullName'];
        if (isset($validated['phone'])) $customer->phone = $validated['phone'];
        if (isset($validated['email'])) $customer->email = $validated['email'];
        if (isset($validated['identityNumber'])) $customer->identity_number = $validated['identityNumber'];
        if (isset($validated['address'])) $customer->address = $validated['address'];
        if (isset($validated['city'])) $customer->city = $validated['city'];
        if (isset($validated['classification'])) $customer->classification = $validated['classification'];

        $customer->save();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $customer,
        ]);
    }

    public function createWishlist(Request $request, int $customerId): JsonResponse
    {
        $validated = $request->validate([
            'desiredBrandId' => 'nullable|exists:brands,id',
            'desiredModelId' => 'nullable|exists:vehicle_models,id',
            'desiredYearMin' => 'nullable|integer',
            'desiredYearMax' => 'nullable|integer',
            'desiredColor' => 'nullable|string|max:50',
            'desiredTransmission' => 'nullable|in:MANUAL,AUTOMATIC,CVT,DUAL_CLUTCH',
            'maxBudget' => 'nullable|numeric',
            'notes' => 'nullable|string|max:255',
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
            'data' => $wishlist->load(['desiredBrand', 'desiredModel']),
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
        $data = $this->crmService->revealLeadContact($id, $request->user(), $request->ip());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Nomor kontak konsumen berhasil dibuka untuk keperluan follow-up resmi.',
            'data' => $data,
        ]);
    }
}

