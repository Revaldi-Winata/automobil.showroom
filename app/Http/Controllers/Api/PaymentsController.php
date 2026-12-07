<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\SalesOrder;
use App\Models\User;
use App\Services\PaymentTransactionService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Throwable;

class PaymentsController extends Controller
{
    public function __construct(
        protected PaymentTransactionService $paymentService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $this->ensureAllowedLogUser(
            $request->user(),
            'Anda tidak memiliki wewenang mengakses daftar transaksi pembayaran.'
        );

        $validated = $this->validateLogFilters($request);
        ['query' => $query] = $this->buildPaymentsLogQuery($validated, $user);

        if ($request->has('page') || $request->has('perPage')) {
            $totalCount = (int) (clone $query)->count();
            $verifiedAmount = (float) (clone $query)->where('status', 'VERIFIED')->sum('amount');
            $refundedAmount = (float) (clone $query)->where('status', 'REFUNDED')->sum('amount');

            $perPage = (int) ($validated['perPage'] ?? 15);
            $paginator = $query->orderBy('paid_at', 'desc')->orderBy('id', 'desc')->paginate($perPage);

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'data' => [
                    'items' => $paginator->items(),
                    'summary' => [
                        'totalCount' => $totalCount,
                        'verifiedAmount' => $verifiedAmount,
                        'refundedAmount' => $refundedAmount,
                        'netAmount' => $verifiedAmount - $refundedAmount,
                    ],
                    'meta' => [
                        'currentPage' => $paginator->currentPage(),
                        'lastPage' => $paginator->lastPage(),
                        'perPage' => $paginator->perPage(),
                        'total' => $paginator->total(),
                    ],
                ],
            ]);
        }

        $payments = $query->orderBy('paid_at', 'desc')->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => $payments,
                'total' => $payments->count(),
            ],
        ]);
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $user = $this->ensureAllowedLogUser(
            $request->user(),
            'Anda tidak memiliki wewenang mengekspor log transaksi pembayaran.'
        );
        if ($user->role === 'CUSTOMER') {
            throw new AccessDeniedHttpException('Anda tidak memiliki wewenang mengekspor log transaksi pembayaran.');
        }

        $validated = $this->validateLogFilters($request);
        ['query' => $query, 'scope' => $scope] = $this->buildPaymentsLogQuery($validated, $user);

        $scopeLabels = [
            'ALL' => 'semua',
            'SALES' => 'showroom',
            'WORKSHOP' => 'bengkel',
            'SPARE_PARTS' => 'sparepart',
        ];
        $scopeSlug = $scopeLabels[$scope] ?? 'semua';
        $filename = "log-transaksi-{$scopeSlug}-" . now()->format('Ymd') . '.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ];

        return response()->stream(function () use ($query) {
            $handle = fopen('php://output', 'w');
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'Waktu Transaksi',
                'No. Transaksi',
                'Status Arsip (Aktif/Nonaktif)',
                'Kategori Loket',
                'Tipe Showroom (Payment/Trade-In)',
                'No. Referensi Order',
                'Pelanggan',
                'Metode Pembayaran',
                'Status',
                'Nominal',
                'Nominal Refund',
                'Verifikator',
                'Alasan Nonaktif',
            ]);

            $orderedQuery = $query->orderBy('paid_at', 'desc')->orderBy('id', 'desc');
            foreach ($orderedQuery->cursor() as $payment) {
                $cat = $payment->transaction_category ?? 'SALES';
                $showroomType = '-';
                $orderRef = '-';
                $customerName = '-';

                if ($cat === 'SALES' && $payment->salesOrder) {
                    $showroomType = $payment->salesOrder->tradeInRecord ? 'Trade-In' : 'Payment';
                    $orderRef = $payment->salesOrder->order_number ?? '-';
                    $customerName = $payment->salesOrder->customer?->full_name ?? '-';
                } elseif ($cat === 'WORKSHOP' && $payment->workOrder) {
                    $orderRef = $payment->workOrder->invoice_number ?: ($payment->workOrder->order_number ?? '-');
                    $customerName = $payment->workOrder->customer?->full_name ?? 'Pelanggan Umum';
                } elseif ($cat === 'SPARE_PARTS' && $payment->sparePartSale) {
                    $orderRef = $payment->sparePartSale->receipt_number ?? '-';
                    $customerName = $payment->sparePartSale->buyer_name ?? 'Pelanggan Umum';
                }

                $timestamp = ($payment->paid_at ?? $payment->created_at)?->format('Y-m-d H:i:s') ?? '-';

                fputcsv($handle, [
                    $this->sanitizeCsvCell($timestamp),
                    $this->sanitizeCsvCell($payment->payment_number),
                    $this->sanitizeCsvCell($payment->is_active ? 'Aktif' : 'Nonaktif'),
                    $this->sanitizeCsvCell($cat),
                    $this->sanitizeCsvCell($showroomType),
                    $this->sanitizeCsvCell($orderRef),
                    $this->sanitizeCsvCell($customerName),
                    $this->sanitizeCsvCell($payment->payment_method),
                    $this->sanitizeCsvCell($payment->status),
                    $this->sanitizeCsvCell((float) $payment->amount),
                    $this->sanitizeCsvCell($payment->refund ? (float) $payment->refund->refund_amount : 0),
                    $this->sanitizeCsvCell($payment->verifiedBy?->full_name ?? '-'),
                    $this->sanitizeCsvCell($payment->deactivated_reason ?? '-'),
                ]);
            }

            fclose($handle);
        }, 200, $headers);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $user = $this->ensureAllowedLogUser(
            $request->user(),
            'Anda tidak memiliki wewenang mengakses detail transaksi pembayaran.'
        );

        $payment = Payment::with([
            'salesOrder.customer',
            'salesOrder.tradeInRecord',
            'salesOrder.vehicle.variant.model.brand',
            'salesOrder.vehicle.statusHistories',
            'salesOrder.onlineSales',
            'salesOrder.offlineSales',
            'salesOrder.booking.quotation.lead',
            'workOrder.customer',
            'workOrder.mechanic',
            'workOrder.partsUsed.sparePart',
            'sparePartSale.items.sparePart',
            'verifiedBy:id,full_name,role',
            'deactivatedBy:id,full_name',
            'refund.processedBy',
        ])->find($id);

        if (!$payment) {
            return response()->json([
                'success' => false,
                'message' => 'Data transaksi tidak ditemukan.',
            ], 404);
        }

        $this->enforcePaymentCategoryAccess($user, $payment);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $payment,
        ]);
    }

    public function receipt(Request $request, int $id): JsonResponse
    {
        $user = $this->ensureAllowedLogUser(
            $request->user(),
            'Anda tidak memiliki wewenang mengakses kwitansi pembayaran.'
        );

        $payment = Payment::find($id);
        if (!$payment) {
            return response()->json([
                'success' => false,
                'message' => 'Data transaksi tidak ditemukan.',
            ], 404);
        }

        $this->enforcePaymentCategoryAccess($user, $payment);

        $receipt = $this->paymentService->getReceiptData($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $receipt,
        ]);
    }

    private function ensureAllowedLogUser(?User $user, string $message): User
    {
        $allowedRoles = ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT', 'WORKSHOP_STAFF', 'SPARE_PART_STAFF', 'CUSTOMER'];
        if (!$user || !in_array($user->role, $allowedRoles, true)) {
            throw new AccessDeniedHttpException($message);
        }

        return $user;
    }

    private function enforcePaymentCategoryAccess(User $user, Payment $payment): void
    {
        $category = $payment->transaction_category ?? 'SALES';

        if ($user->role === 'CUSTOMER') {
            if (!in_array($category, ['SALES', 'WORKSHOP'], true)) {
                throw new AccessDeniedHttpException('Anda tidak berwenang mengakses kategori transaksi ini.');
            }
            $payment->loadMissing(['salesOrder.customer', 'workOrder.customer']);
            $ownsSales = $category === 'SALES' && (int) ($payment->salesOrder?->customer?->user_id ?? 0) === (int) $user->id;
            $ownsWorkshop = $category === 'WORKSHOP' && (int) ($payment->workOrder?->customer?->user_id ?? 0) === (int) $user->id;
            if (!$ownsSales && !$ownsWorkshop) {
                throw new AccessDeniedHttpException('Anda tidak memiliki akses ke transaksi pembayaran ini.');
            }
            return;
        }

        $roleScopeMap = [
            'FINANCE_STAFF' => 'SALES',
            'WORKSHOP_STAFF' => 'WORKSHOP',
            'SPARE_PART_STAFF' => 'SPARE_PARTS',
        ];

        if (isset($roleScopeMap[$user->role]) && $category !== $roleScopeMap[$user->role]) {
            throw new AccessDeniedHttpException('Anda tidak berwenang mengakses kategori transaksi ini.');
        }
    }

    private function validateLogFilters(Request $request): array
    {
        return $request->validate([
            'status' => 'nullable|in:ALL,PENDING_VERIFICATION,VERIFIED,REJECTED,REFUNDED',
            'archiveStatus' => 'nullable|in:ACTIVE,INACTIVE,ALL',
            'category' => 'nullable|in:ALL,SALES,WORKSHOP,SPARE_PARTS',
            'showroomSubType' => 'nullable|in:ALL,PAYMENT,TRADE_IN',
            'paymentMethod' => 'nullable|in:ALL,BANK_TRANSFER,CASH,QRIS,DEBIT_CARD,CREDIT_CARD,LEASING_DISBURSEMENT',
            'search' => 'nullable|string|max:120',
            'startDate' => 'nullable|date_format:Y-m-d',
            'endDate' => 'nullable|date_format:Y-m-d',
            'date' => 'nullable|date_format:Y-m-d',
            'salesOrderId' => 'nullable|integer|min:1',
            'workOrderId' => 'nullable|integer|min:1',
            'page' => 'nullable|integer|min:1',
            'perPage' => 'nullable|integer|min:1|max:100',
        ]);
    }

    /**
     * @return array{query: Builder, scope: string}
     */
    private function buildPaymentsLogQuery(array $validated, User $user): array
    {
        $query = Payment::with([
            'salesOrder.customer',
            'salesOrder.tradeInRecord',
            'salesOrder.vehicle.variant.model.brand',
            'salesOrder.vehicle.statusHistories',
            'salesOrder.onlineSales',
            'salesOrder.offlineSales',
            'salesOrder.booking.quotation.lead',
            'workOrder.customer',
            'workOrder.mechanic',
            'workOrder.partsUsed.sparePart',
            'sparePartSale.items.sparePart',
            'verifiedBy:id,full_name,role',
            'deactivatedBy:id,full_name',
            'refund.processedBy',
        ]);

        // Archive status filter (default: ACTIVE)
        $archiveStatus = $validated['archiveStatus'] ?? 'ACTIVE';
        if ($archiveStatus === 'ACTIVE') {
            $query->where('is_active', true);
        } elseif ($archiveStatus === 'INACTIVE') {
            $query->where('is_active', false);
        }

        if (!empty($validated['status']) && $validated['status'] !== 'ALL') {
            $query->where('status', $validated['status']);
        }

        if (!empty($validated['paymentMethod']) && $validated['paymentMethod'] !== 'ALL') {
            $query->where('payment_method', $validated['paymentMethod']);
        }

        // Server-side scoping per divisi
        $roleScopeMap = [
            'FINANCE_STAFF' => 'SALES',
            'WORKSHOP_STAFF' => 'WORKSHOP',
            'SPARE_PART_STAFF' => 'SPARE_PARTS',
        ];

        $scope = 'ALL';
        if ($user->role === 'CUSTOMER') {
            $query->whereIn('transaction_category', ['SALES', 'WORKSHOP'])
                ->where(function (Builder $q) use ($user) {
                    $q->whereHas('salesOrder.customer', fn (Builder $c) => $c->where('user_id', $user->id))
                        ->orWhereHas('workOrder.customer', fn (Builder $c) => $c->where('user_id', $user->id));
                });
            if (!empty($validated['category']) && in_array($validated['category'], ['SALES', 'WORKSHOP'], true)) {
                $scope = $validated['category'];
                $query->where('transaction_category', $scope);
            }
        } elseif (isset($roleScopeMap[$user->role])) {
            $scope = $roleScopeMap[$user->role];
            $query->where('transaction_category', $scope);
        } elseif (!empty($validated['category']) && $validated['category'] !== 'ALL') {
            $scope = $validated['category'];
            $query->where('transaction_category', $scope);
        }

        // Sub-tipe Showroom (Payment reguler vs Trade-In)
        $showroomSubType = $validated['showroomSubType'] ?? 'ALL';
        if ($showroomSubType !== 'ALL' && in_array($scope, ['ALL', 'SALES'], true)) {
            $query->where('transaction_category', 'SALES');
            if ($showroomSubType === 'TRADE_IN') {
                $query->whereHas('salesOrder.tradeInRecord');
            } elseif ($showroomSubType === 'PAYMENT') {
                $query->whereDoesntHave('salesOrder.tradeInRecord');
            }
        }

        if (!empty($validated['salesOrderId'])) {
            $query->where('sales_order_id', $validated['salesOrderId']);
        }

        if (!empty($validated['workOrderId'])) {
            $query->where('work_order_id', $validated['workOrderId']);
        }

        if (!empty($validated['search'])) {
            $term = '%' . trim($validated['search']) . '%';
            $query->where(function (Builder $q) use ($term) {
                $q->where('payment_number', 'like', $term)
                    ->orWhere('reference_proof', 'like', $term)
                    ->orWhereHas('salesOrder', function (Builder $so) use ($term) {
                        $so->where('order_number', 'like', $term)
                            ->orWhereHas('customer', fn (Builder $c) => $c->where('full_name', 'like', $term));
                    })
                    ->orWhereHas('workOrder', function (Builder $wo) use ($term) {
                        $wo->where('order_number', 'like', $term)
                            ->orWhere('invoice_number', 'like', $term)
                            ->orWhereHas('customer', fn (Builder $c) => $c->where('full_name', 'like', $term));
                    })
                    ->orWhereHas('sparePartSale', function (Builder $sp) use ($term) {
                        $sp->where('receipt_number', 'like', $term)
                            ->orWhere('buyer_name', 'like', $term);
                    });
            });
        }

        if (!empty($validated['startDate'])) {
            $startDate = $validated['startDate'];
            $query->where(function (Builder $q) use ($startDate) {
                $q->whereDate('paid_at', '>=', $startDate)
                    ->orWhere(function (Builder $sq) use ($startDate) {
                        $sq->whereNull('paid_at')->whereDate('created_at', '>=', $startDate);
                    });
            });
        }

        if (!empty($validated['endDate'])) {
            $endDate = $validated['endDate'];
            $query->where(function (Builder $q) use ($endDate) {
                $q->whereDate('paid_at', '<=', $endDate)
                    ->orWhere(function (Builder $sq) use ($endDate) {
                        $sq->whereNull('paid_at')->whereDate('created_at', '<=', $endDate);
                    });
            });
        }

        if (!empty($validated['date'])) {
            $date = $validated['date'];
            $query->where(function (Builder $q) use ($date) {
                $q->whereDate('paid_at', $date)
                    ->orWhere(function (Builder $sq) use ($date) {
                        $sq->whereNull('paid_at')->whereDate('created_at', $date);
                    });
            });
        }

        return ['query' => $query, 'scope' => $scope];
    }

    private function sanitizeCsvCell(mixed $value): string
    {
        $str = (string) ($value ?? '');
        if ($str !== '' && in_array($str[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'" . $str;
        }

        return $str;
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $isSales = ($request->input('transactionCategory') === 'SALES')
            || ($request->filled('salesOrderId') && !$request->filled('workOrderId') && !$request->filled('sparePartSaleId'));

        $allowedRoles = $isSales
            ? ['FINANCE_STAFF', 'ADMIN']
            : ['SALES', 'FINANCE_STAFF', 'ADMIN', 'WORKSHOP_STAFF'];

        if (!in_array($user->role, $allowedRoles, true)) {
            throw new AccessDeniedHttpException('Anda tidak memiliki wewenang untuk mencatatkan setoran pembayaran.');
        }

        $validated = $request->validate([
            'salesOrderId' => 'nullable|exists:sales_orders,id',
            'workOrderId' => 'nullable|exists:work_orders,id',
            'sparePartSaleId' => 'nullable|exists:spare_part_sales,id',
            'transactionCategory' => 'nullable|in:SALES,WORKSHOP,SPARE_PARTS',
            'amount' => 'required|numeric|min:1',
            'cashReceived' => 'nullable|numeric|min:0',
            'paymentType' => 'required|in:BOOKING_FEE,DOWN_PAYMENT,SETTLEMENT,SERVICE_FEE,SPARE_PART_SALE',
            'paymentMethod' => 'required|in:BANK_TRANSFER,CASH,QRIS,DEBIT_CARD,CREDIT_CARD,LEASING_DISBURSEMENT',
            'referenceProof' => 'nullable|string|max:255',
            'proofImage' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
        ], [
            'proofImage.image' => 'Foto bukti transfer harus berformat JPG/PNG/WEBP dan maksimal 5 MB.',
            'proofImage.mimes' => 'Foto bukti transfer harus berformat JPG/PNG/WEBP dan maksimal 5 MB.',
            'proofImage.max' => 'Foto bukti transfer harus berformat JPG/PNG/WEBP dan maksimal 5 MB.',
        ]);

        if (empty($validated['salesOrderId']) && empty($validated['workOrderId']) && empty($validated['sparePartSaleId'])) {
            return response()->json([
                'success' => false,
                'message' => 'Wajib memilih Sales Order, Work Order, atau Nota Sparepart tujuan pembayaran.',
            ], 422);
        }

        if ($isSales) {
            if ($validated['paymentMethod'] !== 'BANK_TRANSFER') {
                return response()->json([
                    'success' => false,
                    'message' => 'Kasir Showroom hanya menerima metode transfer bank (BANK_TRANSFER) ke BANK BCA 888-091-2345.',
                ], 422);
            }

            if (!in_array($validated['paymentType'], ['BOOKING_FEE', 'DOWN_PAYMENT', 'SETTLEMENT'], true)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Jenis pembayaran Kasir Showroom harus BOOKING_FEE, DOWN_PAYMENT, atau SETTLEMENT.',
                ], 422);
            }

            $salesOrder = SalesOrder::find($validated['salesOrderId']);
            if (!$salesOrder || $salesOrder->status === 'CANCELLED') {
                return response()->json([
                    'success' => false,
                    'message' => 'Sales Order (SPK) tidak ditemukan atau sudah dibatalkan.',
                ], 422);
            }

            if ((float) $validated['amount'] > (float) $salesOrder->outstanding_balance) {
                return response()->json([
                    'success' => false,
                    'message' => 'Nominal pembayaran melebihi sisa tagihan SPK.',
                ], 422);
            }
        }

        $proofImagePath = null;
        if ($request->hasFile('proofImage')) {
            try {
                $proofImagePath = $request->file('proofImage')->store('payment-proofs', 'public');
            } catch (Throwable $e) {
                return response()->json([
                    'success' => false,
                    'message' => 'Gagal menyimpan lampiran bukti transfer. Silakan coba lagi.',
                ], 500);
            }
        }

        $cashReceived = isset($validated['cashReceived']) ? (float) $validated['cashReceived'] : null;
        $changeAmount = $cashReceived !== null ? max(0, $cashReceived - (float) $validated['amount']) : null;

        $data = [
            'transaction_category' => $validated['transactionCategory'] ?? ($isSales ? 'SALES' : null),
            'sales_order_id' => $validated['salesOrderId'] ?? null,
            'work_order_id' => $validated['workOrderId'] ?? null,
            'spare_part_sale_id' => $validated['sparePartSaleId'] ?? null,
            'amount' => $validated['amount'],
            'cash_received' => $cashReceived,
            'change_amount' => $changeAmount,
            'payment_type' => $validated['paymentType'],
            'payment_method' => $validated['paymentMethod'],
            'reference_proof' => $validated['referenceProof'] ?? null,
            'proof_image_path' => $proofImagePath,
        ];

        $payment = $this->paymentService->recordPayment($data, $user);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Pembayaran berhasil dicatat dan masuk antrean verifikasi kasir.',
            'data' => $payment,
        ], 201);
    }

    public function verify(Request $request, int $id): JsonResponse
    {
        $user = $request->user();

        // RBAC: Hanya FINANCE_STAFF dan ADMIN yang boleh memverifikasi kas masuk (MANAGEMENT read-only, SALES dilarang).
        $allowedRoles = ['FINANCE_STAFF', 'ADMIN'];
        if (!in_array($user->role, $allowedRoles, true)) {
            throw new AccessDeniedHttpException('Hanya Staf Finance atau Admin yang berwenang memverifikasi mutasi kas masuk.');
        }

        $validated = $request->validate([
            'status' => 'required|in:VERIFIED,REJECTED',
            'notes' => 'nullable|string',
            'paymentMethod' => 'nullable|in:BANK_TRANSFER,CASH,QRIS,DEBIT_CARD,CREDIT_CARD,LEASING_DISBURSEMENT',
            'cashReceived' => 'nullable|numeric|min:0',
            'referenceProof' => 'nullable|string|max:255',
            'proofImage' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
        ], [
            'proofImage.image' => 'Foto bukti transfer harus berformat JPG/PNG/WEBP dan maksimal 5 MB.',
            'proofImage.mimes' => 'Foto bukti transfer harus berformat JPG/PNG/WEBP dan maksimal 5 MB.',
            'proofImage.max' => 'Foto bukti transfer harus berformat JPG/PNG/WEBP dan maksimal 5 MB.',
        ]);

        $existing = Payment::findOrFail($id);
        if ($existing->status !== 'PENDING_VERIFICATION') {
            return response()->json([
                'success' => false,
                'message' => 'Transaksi ini sudah diproses sebelumnya.',
            ], 400);
        }

        $isSalesPayment = $existing->transaction_category === 'SALES'
            || ($existing->sales_order_id && !$existing->work_order_id && !$existing->spare_part_sale_id);

        if ($isSalesPayment) {
            if (!empty($validated['paymentMethod']) && $validated['paymentMethod'] !== 'BANK_TRANSFER') {
                return response()->json([
                    'success' => false,
                    'message' => 'Kasir Showroom hanya menerima metode transfer bank (BANK_TRANSFER) ke BANK BCA 888-091-2345.',
                ], 422);
            }

            if ($validated['status'] === 'VERIFIED' && empty($existing->proof_image_path) && !$request->hasFile('proofImage')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Foto bukti transfer wajib dilampirkan sebelum verifikasi lunas.',
                ], 422);
            }
        } elseif ($validated['status'] === 'VERIFIED') {
            $effectiveMethod = $validated['paymentMethod'] ?? $existing->payment_method;
            if (in_array($effectiveMethod, ['BANK_TRANSFER', 'QRIS'], true)) {
                $ref = trim((string) ($validated['referenceProof'] ?? $existing->reference_proof ?? ''));
                if (mb_strlen($ref) < 4) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Nomor referensi transaksi wajib diisi minimal 4 karakter untuk QRIS/Transfer Bank.',
                        'errors' => [
                            'referenceProof' => ['Nomor referensi transaksi wajib diisi minimal 4 karakter untuk QRIS/Transfer Bank.'],
                        ],
                    ], 422);
                }
            }
            if ($effectiveMethod === 'CASH' && (!isset($validated['cashReceived']) || (float) $validated['cashReceived'] < (float) $existing->amount)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Uang diterima kurang dari total tagihan.',
                ], 400);
            }
        }

        $proofImagePath = null;
        if ($request->hasFile('proofImage')) {
            try {
                $proofImagePath = $request->file('proofImage')->store('payment-proofs', 'public');
            } catch (Throwable $e) {
                return response()->json([
                    'success' => false,
                    'message' => 'Gagal menyimpan lampiran bukti transfer. Silakan coba lagi.',
                ], 500);
            }
        }

        $payment = $this->paymentService->verifyPayment(
            $id,
            $validated['status'],
            $user,
            $validated['notes'] ?? null,
            [
                'payment_method' => $isSalesPayment ? 'BANK_TRANSFER' : ($validated['paymentMethod'] ?? null),
                'cash_received' => $validated['cashReceived'] ?? null,
                'reference_proof' => $validated['referenceProof'] ?? null,
                'proof_image_path' => $proofImagePath,
            ]
        );

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => $validated['status'] === 'VERIFIED'
                ? 'Pembayaran berhasil diverifikasi lunas dan pembukuan kasir telah diperbarui.'
                : 'Pembayaran ditolak.',
            'data' => $payment,
        ]);
    }

    public function refund(Request $request, int $id): JsonResponse
    {
        $user = $request->user();

        $allowedRoles = ['FINANCE_STAFF', 'ADMIN'];
        if (!in_array($user->role, $allowedRoles, true)) {
            throw new AccessDeniedHttpException('Hanya Staf Finance atau Admin yang berwenang mengeksekusi pengembalian dana (Refund).');
        }

        $validated = $request->validate([
            'refundAmount' => 'required|numeric|min:1',
            'reason' => 'required|string|min:5',
            'referenceProof' => 'nullable|string|max:255',
            'proofImage' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
        ], [
            'proofImage.image' => 'Foto bukti transfer harus berformat JPG/PNG/WEBP dan maksimal 5 MB.',
            'proofImage.mimes' => 'Foto bukti transfer harus berformat JPG/PNG/WEBP dan maksimal 5 MB.',
            'proofImage.max' => 'Foto bukti transfer harus berformat JPG/PNG/WEBP dan maksimal 5 MB.',
        ]);

        $proofImagePath = null;
        if ($request->hasFile('proofImage')) {
            try {
                $proofImagePath = $request->file('proofImage')->store('payment-proofs', 'public');
            } catch (Throwable $e) {
                return response()->json([
                    'success' => false,
                    'message' => 'Gagal menyimpan lampiran bukti transfer. Silakan coba lagi.',
                ], 500);
            }
        }

        $refund = $this->paymentService->refundPayment($id, [
            'refund_amount' => $validated['refundAmount'],
            'reason' => $validated['reason'],
            'reference_proof' => $validated['referenceProof'] ?? null,
            'proof_image_path' => $proofImagePath,
        ], $user);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => 'Pengembalian dana (Refund) berhasil disetujui dan saldo order disesuaikan.',
            'data' => $refund,
        ], 201);
    }

    public function summary(): JsonResponse
    {
        $summary = $this->paymentService->getFinancialSummary();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $summary,
        ]);
    }

    /**
     * Mengambil ringkasan analitik kasir harian terpusat (Showroom, Bengkel, Suku Cadang, Leasing).
     */
    public function dailyAnalytics(): JsonResponse
    {
        $analytics = $this->paymentService->getCashierDailySummary();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $analytics,
        ]);
    }

    public function exportDailyAnalytics(Request $request, \App\Services\AnalyticsExportService $exportService)
    {
        $validated = $request->validate([
            'format' => ['nullable', 'string', 'in:csv,xlsx'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after:date_from'],
            'sections' => ['nullable', 'array'],
            'sections.*' => ['string'],
        ]);

        $format = $validated['format'] ?? 'csv';
        $selectedSections = $validated['sections'] ?? [];

        $analytics = $this->paymentService->getCashierDailySummary();

        $summaryRows = [];
        foreach ($analytics as $k => $v) {
            if (is_scalar($v) || $v === null) {
                $summaryRows[] = [(string) $k, $v];
            }
        }

        $methods = $analytics['byMethod'] ?? $analytics['paymentMethods'] ?? $analytics['methods'] ?? [];
        $categories = $analytics['byCategory'] ?? $analytics['categories'] ?? [];
        $recent = $analytics['recentPayments'] ?? $analytics['recentTransactions'] ?? [];

        $availableSections = [
            'summary' => [
                'label' => 'Finance & Cashier Summary',
                'columns' => ['Metric', 'Value'],
                'rows' => $summaryRows,
            ],
            'methods' => [
                'label' => 'Payment Method Breakdown',
                'columns' => ['Method', 'Count', 'Total Amount'],
                'rows' => collect($methods)->map(fn ($v, $k) => [
                    is_array($v) ? ($v['method'] ?? $v['name'] ?? $k) : (string) $k,
                    is_array($v) ? ($v['count'] ?? 0) : '-',
                    is_array($v) ? ($v['total'] ?? $v['amount'] ?? 0) : $v,
                ])->values()->all(),
            ],
            'categories' => [
                'label' => 'Transaction Category Breakdown',
                'columns' => ['Category', 'Count', 'Total Amount'],
                'rows' => collect($categories)->map(fn ($v, $k) => [
                    is_array($v) ? ($v['category'] ?? $v['name'] ?? $k) : (string) $k,
                    is_array($v) ? ($v['count'] ?? 0) : '-',
                    is_array($v) ? ($v['total'] ?? $v['amount'] ?? 0) : $v,
                ])->values()->all(),
            ],
            'recent_transactions' => [
                'label' => 'Recent Transactions',
                'columns' => ['Reference / ID', 'Category', 'Method', 'Amount', 'Status'],
                'rows' => collect($recent)->map(fn ($row) => [
                    $row['payment_code'] ?? $row['id'] ?? '-',
                    $row['transaction_category'] ?? $row['category'] ?? '-',
                    $row['payment_method'] ?? $row['method'] ?? '-',
                    $row['amount'] ?? 0,
                    $row['status'] ?? '-',
                ])->values()->all(),
            ],
        ];

        return $exportService->export(
            'finance',
            $format,
            $selectedSections,
            $availableSections,
            ['date' => now()->toDateString(), 'date_from' => $validated['date_from'] ?? null, 'date_to' => $validated['date_to'] ?? null],
            $request->user()
        );
    }

    /**
     * Mengambil daftar seluruh komisi SPK showroom (Online vs Offline).
     */
    public function commissions(Request $request): JsonResponse
    {
        $query = \App\Models\SalesOrder::with([
            'customer',
            'vehicle.variant.model.brand',
            'onlineSales',
            'offlineSales',
            'booking.quotation.lead',
            'payments',
        ]);

        if ($request->filled('status') && $request->query('status') !== 'ALL') {
            $query->where('commission_status', $request->query('status'));
        }

        if ($request->filled('channelSource') && $request->query('channelSource') !== 'ALL') {
            $query->where('channel_source', $request->query('channelSource'));
        }

        $orders = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => $orders,
                'total' => $orders->count(),
            ],
        ]);
    }

    /**
     * Memproses pencairan komisi oleh Staf Finance / Kasir / Admin.
     */
    public function disburseCommission(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $allowedRoles = ['FINANCE_STAFF', 'ADMIN'];
        if (!in_array($user->role, $allowedRoles, true)) {
            throw new AccessDeniedHttpException('Hanya Staf Keuangan atau Admin yang berwenang mencairkan komisi sales.');
        }

        $validated = $request->validate([
            'notes' => 'nullable|string',
        ]);

        $order = $this->paymentService->disburseCommission($id, $user, $validated['notes'] ?? null);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Komisi sales berhasil dicairkan dan dibukukan.',
            'data' => $order,
        ]);
    }
}
