<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\FinancingApplication;
use App\Models\LeasingProvider;
use App\Models\Payment;
use App\Models\SalesOrder;
use App\Services\FinancingAndDiscountService;
use App\Services\PaymentTransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class FinancingController extends Controller
{
    private const ALLOWED_TRANSITIONS = [
        'SUBMITTED' => ['SURVEY_IN_PROGRESS', 'APPROVED', 'REJECTED'],
        'SURVEY_IN_PROGRESS' => ['APPROVED', 'REJECTED'],
        'APPROVED' => ['DISBURSED', 'REJECTED'],
        'DISBURSED' => [],
        'REJECTED' => [],
        'CANCELLED' => [],
    ];

    public function __construct(
        protected FinancingAndDiscountService $financingService,
        protected PaymentTransactionService $paymentService
    ) {}

    public function calculateSimulation(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'vehiclePrice' => 'required|numeric|min:1',
            'downPaymentPercentage' => 'required|numeric|min:0|max:100',
            'tenorMonths' => 'required|integer|in:12,24,36,48,60',
            'annualInterestRate' => 'required|numeric|min:0',
        ]);

        $params = [
            'vehicle_price' => $validated['vehiclePrice'],
            'down_payment_percentage' => $validated['downPaymentPercentage'],
            'tenor_months' => $validated['tenorMonths'],
            'annual_interest_rate' => $validated['annualInterestRate'],
        ];

        $result = $this->financingService->calculateSimulation($params);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $result,
        ]);
    }

    public function getApplications(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = FinancingApplication::with([
            'salesOrder.customer',
            'salesOrder.vehicle.variant.model.brand',
            'leasingProvider',
        ]);

        if ($user && $user->role === 'CUSTOMER') {
            $query->whereHas('salesOrder.customer', fn ($q) => $q->where('user_id', $user->id));
        }

        $status = $request->query('status');
        if ($request->filled('status') && $status !== 'ALL') {
            if ($status === 'SURVEY_IN_PROGRESS') {
                $query->whereIn('status', ['SURVEY_IN_PROGRESS', 'UNDER_REVIEW']);
            } else {
                $query->where('status', $status);
            }
        }

        if ($request->filled('salesOrderId')) {
            $query->where('sales_order_id', (int) $request->query('salesOrderId'));
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->query('search'));
            if ($search !== '') {
                $like = "%{$search}%";
                $query->where(function ($q) use ($like) {
                    $q->where('leasing_provider_name', 'like', $like)
                        ->orWhere('approval_notes', 'like', $like)
                        ->orWhereHas('salesOrder', function ($soQ) use ($like) {
                            $soQ->where('order_number', 'like', $like)
                                ->orWhereHas('customer', function ($custQ) use ($like) {
                                    $custQ->where('full_name', 'like', $like);
                                });
                        });
                });
            }
        }

        $rawPerPage = $request->query('perPage', $request->query('limit', 15));
        $perPage = max(1, min(100, (int) $rawPerPage));
        $page = max(1, (int) $request->query('page', 1));

        $paginator = $query->orderBy('id', 'desc')->paginate($perPage, ['*'], 'page', $page);

        $summaryQuery = FinancingApplication::query();
        if ($user && $user->role === 'CUSTOMER') {
            $summaryQuery->whereHas('salesOrder.customer', fn ($q) => $q->where('user_id', $user->id));
        }

        $summaryRow = $summaryQuery->selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN status IN ('SURVEY_IN_PROGRESS', 'UNDER_REVIEW') THEN 1 ELSE 0 END) as in_progress,
            SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END) as approved,
            SUM(CASE WHEN status = 'DISBURSED' THEN 1 ELSE 0 END) as disbursed
        ")->first();

        $formattedItems = collect($paginator->items())
            ->map(fn (FinancingApplication $app) => $this->formatApplication($app))
            ->values();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => $formattedItems,
                'total' => $paginator->total(),
                'meta' => [
                    'currentPage' => $paginator->currentPage(),
                    'lastPage' => $paginator->lastPage(),
                    'perPage' => $paginator->perPage(),
                    'total' => $paginator->total(),
                ],
                'summary' => [
                    'total' => (int) ($summaryRow->total ?? 0),
                    'inProgress' => (int) ($summaryRow->in_progress ?? 0),
                    'approved' => (int) ($summaryRow->approved ?? 0),
                    'disbursed' => (int) ($summaryRow->disbursed ?? 0),
                ],
            ],
        ]);
    }

    public function getApplicationById(Request $request, int $id): JsonResponse
    {
        $app = FinancingApplication::with([
            'salesOrder.customer',
            'salesOrder.vehicle.variant.model.brand',
            'leasingProvider',
        ])->find($id);

        if (!$app) {
            return $this->errorResponse(404, 'Data aplikasi leasing tidak ditemukan.');
        }

        $user = $request->user();
        if ($user && $user->role === 'CUSTOMER' && (int) ($app->salesOrder?->customer?->user_id ?? 0) !== (int) $user->id) {
            return $this->errorResponse(403, 'Anda tidak memiliki akses ke data pengajuan kredit ini.');
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $this->formatApplication($app),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $allowedRoles = ['SALES', 'SALES_MANAGER', 'FINANCE_STAFF', 'MANAGEMENT', 'ADMIN'];
        if (!$user || !in_array($user->role, $allowedRoles, true)) {
            return $this->errorResponse(403, 'Anda tidak memiliki wewenang untuk mengajukan aplikasi leasing.');
        }

        $validator = Validator::make($request->all(), [
            'salesOrderId' => 'required|integer|exists:sales_orders,id',
            'leasingProviderId' => 'required|integer|exists:leasing_providers,id',
            'leasingProviderName' => 'nullable|string|max:100',
            'downPayment' => 'required|numeric|min:0',
            'financedAmount' => 'required|numeric|min:1',
            'tenorMonths' => 'required|integer|in:12,24,36,48,60',
            'annualInterestRate' => 'required|numeric|min:0|max:100',
            'approvalNotes' => 'nullable|string|max:2000',
        ], [
            'salesOrderId.required' => 'Surat Pesanan Kendaraan (SPK) wajib dipilih.',
            'salesOrderId.exists' => 'SPK tidak ditemukan.',
            'leasingProviderId.required' => 'Mitra leasing wajib dipilih.',
            'leasingProviderId.exists' => 'Mitra leasing tidak ditemukan.',
            'downPayment.required' => 'Uang muka (DP) wajib diisi.',
            'downPayment.numeric' => 'Uang muka (DP) harus berupa angka.',
            'downPayment.min' => 'Uang muka (DP) tidak boleh negatif.',
            'financedAmount.required' => 'Pokok pembiayaan wajib diisi.',
            'financedAmount.numeric' => 'Pokok pembiayaan harus berupa angka.',
            'financedAmount.min' => 'Pokok pembiayaan minimal Rp 1.',
            'tenorMonths.required' => 'Tenor cicilan wajib dipilih.',
            'tenorMonths.in' => 'Tenor harus 12, 24, 36, 48, atau 60 bulan.',
            'annualInterestRate.required' => 'Suku bunga tahunan wajib diisi.',
            'annualInterestRate.numeric' => 'Suku bunga tahunan harus berupa angka.',
            'annualInterestRate.min' => 'Suku bunga tahunan minimal 0%.',
            'annualInterestRate.max' => 'Suku bunga tahunan maksimal 100%.',
        ]);

        if ($validator->fails()) {
            return $this->errorResponse(
                422,
                $validator->errors()->first() ?: 'Validasi pengajuan leasing gagal.',
                $validator->errors()->toArray()
            );
        }

        $validated = $validator->validated();
        $salesOrderId = (int) $validated['salesOrderId'];

        if (FinancingApplication::where('sales_order_id', $salesOrderId)->exists()) {
            return $this->errorResponse(
                422,
                'SPK yang dipilih sudah memiliki aplikasi leasing aktif.',
                ['salesOrderId' => ['SPK yang dipilih sudah memiliki aplikasi leasing aktif.']]
            );
        }

        $salesOrder = SalesOrder::findOrFail($salesOrderId);
        if ($salesOrder->status === 'CANCELLED') {
            return $this->errorResponse(
                422,
                'SPK yang sudah dibatalkan tidak dapat diajukan leasing.',
                ['salesOrderId' => ['SPK yang sudah dibatalkan tidak dapat diajukan leasing.']]
            );
        }

        $provider = LeasingProvider::findOrFail((int) $validated['leasingProviderId']);
        if (!$provider->is_active) {
            return $this->errorResponse(
                422,
                'Mitra leasing yang dipilih sedang nonaktif.',
                ['leasingProviderId' => ['Mitra leasing yang dipilih sedang nonaktif.']]
            );
        }

        $downPayment = (float) $validated['downPayment'];
        $financedAmount = (float) $validated['financedAmount'];
        $totalOrderPrice = (float) $salesOrder->total_order_price;

        if (abs(($downPayment + $financedAmount) - $totalOrderPrice) > 1.0) {
            return $this->errorResponse(
                422,
                'Jumlah DP dan pokok pembiayaan harus sama dengan total harga SPK.',
                ['financedAmount' => ['Jumlah DP dan pokok pembiayaan harus sama dengan total harga SPK.']]
            );
        }

        $tenorMonths = (int) $validated['tenorMonths'];
        $annualInterestRate = (float) $validated['annualInterestRate'];
        $totalInterest = round($financedAmount * ($annualInterestRate / 100) * ($tenorMonths / 12), 2);
        $estimatedMonthlyCost = round(($financedAmount + $totalInterest) / $tenorMonths, 2);

        $app = FinancingApplication::create([
            'sales_order_id' => $salesOrder->id,
            'leasing_provider_id' => $provider->id,
            'leasing_provider_name' => $provider->name,
            'down_payment' => $downPayment,
            'financed_amount' => $financedAmount,
            'tenor_months' => $tenorMonths,
            'annual_interest_rate' => $annualInterestRate,
            'estimated_monthly_cost' => $estimatedMonthlyCost,
            'status' => 'SUBMITTED',
            'approval_notes' => $validated['approvalNotes'] ?? null,
        ]);

        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'CREATE_FINANCING_APPLICATION',
            'module' => 'FINANCING',
            'record_id' => $app->id,
            'payload' => json_encode([
                'sales_order_id' => $app->sales_order_id,
                'leasing_provider_id' => $app->leasing_provider_id,
                'leasing_provider' => $app->leasing_provider_name,
                'financed_amount' => $app->financed_amount,
            ]),
            'ip_address' => $request->ip(),
        ]);

        $app->load(['salesOrder.customer', 'salesOrder.vehicle.variant.model.brand', 'leasingProvider']);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Aplikasi leasing berhasil diajukan dan diteruskan ke lembaga pembiayaan.',
            'data' => $this->formatApplication($app),
        ], 201);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $allowedRoles = ['FINANCE_STAFF', 'MANAGEMENT', 'ADMIN'];
        if (!$user || !in_array($user->role, $allowedRoles, true)) {
            return $this->errorResponse(
                403,
                'Hanya Staf Keuangan atau Manajemen yang berwenang memperbarui status aplikasi pembiayaan.'
            );
        }

        $validator = Validator::make($request->all(), [
            'status' => 'required|in:SUBMITTED,SURVEY_IN_PROGRESS,UNDER_REVIEW,APPROVED,REJECTED,DISBURSED',
            'approvalNotes' => 'nullable|string|max:2000',
            'autoRecordDisbursement' => 'nullable|boolean',
        ]);

        if ($validator->fails()) {
            return $this->errorResponse(
                422,
                $validator->errors()->first() ?: 'Validasi pembaruan status gagal.',
                $validator->errors()->toArray()
            );
        }

        $validated = $validator->validated();
        $requestedStatus = $validated['status'] === 'UNDER_REVIEW'
            ? 'SURVEY_IN_PROGRESS'
            : $validated['status'];

        $result = DB::transaction(function () use ($id, $requestedStatus, $validated, $user, $request) {
            $app = FinancingApplication::with(['salesOrder'])->lockForUpdate()->find($id);

            if (!$app) {
                return ['error' => $this->errorResponse(404, 'Data aplikasi leasing tidak ditemukan.')];
            }

            $oldStatus = $app->status === 'UNDER_REVIEW' ? 'SURVEY_IN_PROGRESS' : $app->status;

            if ($oldStatus === 'DISBURSED' && $requestedStatus === 'DISBURSED') {
                return ['error' => $this->errorResponse(400, 'Aplikasi yang sudah berstatus DISBURSED tidak dapat dicairkan ulang.')];
            }

            $allowedNext = self::ALLOWED_TRANSITIONS[$oldStatus] ?? [];
            if (!in_array($requestedStatus, $allowedNext, true)) {
                return [
                    'error' => $this->errorResponse(
                        400,
                        "Perubahan status dari {$oldStatus} ke {$requestedStatus} tidak diizinkan."
                    ),
                ];
            }

            $disbursementPayment = null;
            if ($requestedStatus === 'DISBURSED' && !empty($validated['autoRecordDisbursement']) && $app->sales_order_id) {
                $alreadyDisbursed = Payment::where('sales_order_id', $app->sales_order_id)
                    ->where('payment_method', 'LEASING_DISBURSEMENT')
                    ->where('status', 'VERIFIED')
                    ->lockForUpdate()
                    ->exists();

                if ($alreadyDisbursed) {
                    return ['error' => $this->errorResponse(400, 'Aplikasi yang sudah berstatus DISBURSED tidak dapat dicairkan ulang.')];
                }

                $payment = $this->paymentService->recordPayment([
                    'sales_order_id' => $app->sales_order_id,
                    'amount' => (float) $app->financed_amount,
                    'payment_type' => 'SETTLEMENT',
                    'payment_method' => 'LEASING_DISBURSEMENT',
                    'reference_proof' => "Pencairan Giro {$app->leasing_provider_name} - PO Settled",
                ], $user);

                $verifiedPayment = $this->paymentService->verifyPayment(
                    $payment->id,
                    'VERIFIED',
                    $user,
                    "Pencairan kredit otomatis dari lembaga {$app->leasing_provider_name} senilai Rp " . number_format((float) $app->financed_amount, 0, ',', '.')
                );

                $disbursementPayment = [
                    'id' => $verifiedPayment->id,
                    'amount' => (float) $verifiedPayment->amount,
                    'status' => $verifiedPayment->status,
                    'paymentMethod' => $verifiedPayment->payment_method,
                ];
            }

            $app->status = $requestedStatus;
            if (array_key_exists('approvalNotes', $validated)) {
                $app->approval_notes = $validated['approvalNotes'];
            }
            $app->save();

            AuditLog::create([
                'user_id' => $user->id,
                'action' => 'UPDATE_FINANCING_STATUS',
                'module' => 'FINANCING',
                'record_id' => $app->id,
                'payload' => json_encode([
                    'old_status' => $oldStatus,
                    'new_status' => $requestedStatus,
                    'notes' => $validated['approvalNotes'] ?? null,
                    'disbursement_recorded' => $disbursementPayment !== null,
                ]),
                'ip_address' => $request->ip(),
            ]);

            $app->load(['salesOrder.customer', 'salesOrder.vehicle.variant.model.brand', 'leasingProvider']);

            return [
                'application' => $this->formatApplication($app),
                'disbursementPayment' => $disbursementPayment,
                'newStatus' => $requestedStatus,
            ];
        });

        if (isset($result['error'])) {
            return $result['error'];
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Status aplikasi pembiayaan berhasil diperbarui menjadi {$result['newStatus']}.",
            'data' => [
                'application' => $result['application'],
                'disbursementPayment' => $result['disbursementPayment'],
            ],
        ]);
    }

    public function getProviders(Request $request): JsonResponse
    {
        $query = LeasingProvider::withCount('financingApplications');

        if ($request->boolean('activeOnly') || $request->is('api/public/*')) {
            $query->where('is_active', true);
        }

        $providers = $query->orderBy('name', 'asc')->get()
            ->map(fn (LeasingProvider $p) => $this->formatProvider($p))
            ->values();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => $providers,
            ],
        ]);
    }

    public function storeProvider(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user || !in_array($user->role, ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'], true)) {
            return $this->errorResponse(403, 'Anda tidak memiliki wewenang mengelola mitra leasing.');
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:100|unique:leasing_providers,name',
            'code' => 'nullable|string|max:30|unique:leasing_providers,code',
            'defaultInterestRate' => 'required|numeric|min:0|max:100',
            'isActive' => 'nullable|boolean',
        ], [
            'name.required' => 'Nama mitra leasing wajib diisi.',
            'name.unique' => 'Nama mitra leasing sudah terdaftar.',
            'code.unique' => 'Kode mitra leasing sudah terdaftar.',
            'defaultInterestRate.required' => 'Bunga default wajib diisi.',
            'defaultInterestRate.numeric' => 'Bunga default harus berupa angka.',
            'defaultInterestRate.min' => 'Bunga default minimal 0%.',
            'defaultInterestRate.max' => 'Bunga default maksimal 100%.',
        ]);

        if ($validator->fails()) {
            return $this->errorResponse(
                422,
                $validator->errors()->first() ?: 'Validasi mitra leasing gagal.',
                $validator->errors()->toArray()
            );
        }

        $validated = $validator->validated();
        $code = isset($validated['code']) && trim($validated['code']) !== ''
            ? strtoupper(trim($validated['code']))
            : null;

        $provider = LeasingProvider::create([
            'name' => trim($validated['name']),
            'code' => $code,
            'default_interest_rate' => (float) $validated['defaultInterestRate'],
            'is_active' => array_key_exists('isActive', $validated) ? (bool) $validated['isActive'] : true,
        ]);

        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'CREATE_LEASING_PROVIDER',
            'module' => 'FINANCING',
            'record_id' => $provider->id,
            'payload' => json_encode([
                'name' => $provider->name,
                'code' => $provider->code,
                'default_interest_rate' => $provider->default_interest_rate,
                'is_active' => $provider->is_active,
            ]),
            'ip_address' => $request->ip(),
        ]);

        $provider->loadCount('financingApplications');

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Mitra leasing berhasil ditambahkan.',
            'data' => $this->formatProvider($provider),
        ], 201);
    }

    public function updateProvider(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        if (!$user || !in_array($user->role, ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'], true)) {
            return $this->errorResponse(403, 'Anda tidak memiliki wewenang mengelola mitra leasing.');
        }

        $provider = LeasingProvider::find($id);
        if (!$provider) {
            return $this->errorResponse(404, 'Mitra leasing tidak ditemukan.');
        }

        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:100', Rule::unique('leasing_providers', 'name')->ignore($provider->id)],
            'code' => ['nullable', 'string', 'max:30', Rule::unique('leasing_providers', 'code')->ignore($provider->id)],
            'defaultInterestRate' => 'required|numeric|min:0|max:100',
            'isActive' => 'required|boolean',
        ], [
            'name.required' => 'Nama mitra leasing wajib diisi.',
            'name.unique' => 'Nama mitra leasing sudah terdaftar.',
            'code.unique' => 'Kode mitra leasing sudah terdaftar.',
            'defaultInterestRate.required' => 'Bunga default wajib diisi.',
            'defaultInterestRate.numeric' => 'Bunga default harus berupa angka.',
        ]);

        if ($validator->fails()) {
            return $this->errorResponse(
                422,
                $validator->errors()->first() ?: 'Validasi mitra leasing gagal.',
                $validator->errors()->toArray()
            );
        }

        $validated = $validator->validated();
        $code = isset($validated['code']) && trim($validated['code']) !== ''
            ? strtoupper(trim($validated['code']))
            : null;

        $provider->update([
            'name' => trim($validated['name']),
            'code' => $code,
            'default_interest_rate' => (float) $validated['defaultInterestRate'],
            'is_active' => (bool) $validated['isActive'],
        ]);

        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'UPDATE_LEASING_PROVIDER',
            'module' => 'FINANCING',
            'record_id' => $provider->id,
            'payload' => json_encode([
                'name' => $provider->name,
                'code' => $provider->code,
                'default_interest_rate' => $provider->default_interest_rate,
                'is_active' => $provider->is_active,
            ]),
            'ip_address' => $request->ip(),
        ]);

        $provider->loadCount('financingApplications');

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Mitra leasing berhasil diperbarui.',
            'data' => $this->formatProvider($provider),
        ]);
    }

    public function deleteProvider(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        if (!$user || !in_array($user->role, ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'], true)) {
            return $this->errorResponse(403, 'Anda tidak memiliki wewenang mengelola mitra leasing.');
        }

        $provider = LeasingProvider::find($id);
        if (!$provider) {
            return $this->errorResponse(404, 'Mitra leasing tidak ditemukan.');
        }

        if ($provider->financingApplications()->exists()) {
            return $this->errorResponse(
                409,
                'Mitra leasing sudah memiliki histori pengajuan dan tidak dapat dihapus. Nonaktifkan saja.'
            );
        }

        $snapshot = [
            'name' => $provider->name,
            'code' => $provider->code,
        ];
        $provider->delete();

        AuditLog::create([
            'user_id' => $user->id,
            'action' => 'DELETE_LEASING_PROVIDER',
            'module' => 'FINANCING',
            'record_id' => $id,
            'payload' => json_encode($snapshot),
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Mitra leasing berhasil dihapus.',
        ]);
    }

    private function formatApplication(FinancingApplication $app): array
    {
        $so = $app->salesOrder;
        $vehicle = $so?->vehicle;
        $variant = $vehicle?->variant;
        $model = $variant?->model;
        $brand = $model?->brand;

        return [
            'id' => $app->id,
            'salesOrderId' => $app->sales_order_id,
            'leasingProviderId' => $app->leasing_provider_id,
            'leasingProviderName' => $app->leasing_provider_name,
            'downPayment' => (float) $app->down_payment,
            'financedAmount' => (float) $app->financed_amount,
            'tenorMonths' => (int) $app->tenor_months,
            'annualInterestRate' => (float) $app->annual_interest_rate,
            'estimatedMonthlyCost' => (float) $app->estimated_monthly_cost,
            'status' => $app->status === 'UNDER_REVIEW' ? 'SURVEY_IN_PROGRESS' : $app->status,
            'approvalNotes' => $app->approval_notes,
            'createdAt' => $app->created_at?->toIso8601String(),
            'updatedAt' => $app->updated_at?->toIso8601String(),
            'salesOrder' => $so ? [
                'id' => $so->id,
                'orderNumber' => $so->order_number,
                'status' => $so->status,
                'totalOrderPrice' => (float) $so->total_order_price,
                'customer' => $so->customer ? [
                    'id' => $so->customer->id,
                    'fullName' => $so->customer->full_name,
                    'phone' => $so->customer->phone,
                ] : null,
                'vehicle' => $vehicle ? [
                    'id' => $vehicle->id,
                    'vin' => $vehicle->vin,
                    'plateNumber' => $vehicle->plate_number,
                    'color' => $vehicle->color,
                    'variant' => $variant ? [
                        'name' => $variant->name,
                        'model' => $model ? [
                            'name' => $model->name,
                            'brand' => $brand ? [
                                'name' => $brand->name,
                            ] : null,
                        ] : null,
                    ] : null,
                ] : null,
            ] : null,
        ];
    }

    private function formatProvider(LeasingProvider $provider): array
    {
        return [
            'id' => $provider->id,
            'name' => $provider->name,
            'code' => $provider->code,
            'defaultInterestRate' => (float) $provider->default_interest_rate,
            'isActive' => (bool) $provider->is_active,
            'applicationsCount' => (int) ($provider->financing_applications_count ?? 0),
        ];
    }

    private function errorResponse(int $statusCode, string $message, array $errors = []): JsonResponse
    {
        $payload = [
            'success' => false,
            'statusCode' => $statusCode,
            'message' => $message,
        ];

        if (!empty($errors)) {
            $payload['errors'] = $errors;
        }

        return response()->json($payload, $statusCode);
    }
}
