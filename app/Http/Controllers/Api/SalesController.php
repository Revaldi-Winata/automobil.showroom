<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Lead;
use App\Models\Quotation;
use App\Models\SalesOrder;
use App\Models\Vehicle;
use App\Models\VehicleStatusHistory;
use App\Services\FinancingAndDiscountService;
use App\Services\VehicleBookingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SalesController extends Controller
{
    public function __construct(
        protected FinancingAndDiscountService $financingService,
        protected VehicleBookingService $bookingService
    ) {}

    // ================= QUOTATIONS =================

    public function getQuotations(Request $request): JsonResponse
    {
        $query = Quotation::with(['lead.customer', 'lead.assignedSales', 'vehicle.variant.model.brand']);

        $user = $request->user();
        if ($user && $user->role === 'SALES') {
            $query->whereHas('lead', function ($q) use ($user) {
                $q->where('assigned_sales_id', $user->id);
            });
        } elseif ($user && $user->role === 'CUSTOMER') {
            $query->whereHas('lead.customer', function ($q) use ($user) {
                $q->where('user_id', $user->id);
            });
        }

        if ($request->filled('status') && $request->query('status') !== 'ALL') {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('search')) {
            $search = trim($request->query('search'));
            $query->where(function ($q) use ($search) {
                $q->where('quotation_number', 'like', "%{$search}%")
                    ->orWhereHas('lead.customer', function ($cq) use ($search) {
                        $cq->where('full_name', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%");
                    })
                    ->orWhereHas('vehicle.variant.model.brand', function ($bq) use ($search) {
                        $bq->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('vehicle.variant.model', function ($mq) use ($search) {
                        $mq->where('name', 'like', "%{$search}%");
                    });
            });
        }

        $perPage = (int) $request->query('per_page', $request->query('limit', 15));
        $page = (int) $request->query('page', 1);

        $paginator = $query->orderBy('id', 'desc')->paginate($perPage, ['*'], 'page', $page);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $paginator->items(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function getQuotationById(Request $request, int $id): JsonResponse
    {
        $quotation = Quotation::with([
            'lead.customer',
            'lead.assignedSales',
            'vehicle.variant.model.brand',
            'bookings',
        ])->findOrFail($id);

        $user = $request->user();
        if ($user && $user->role === 'CUSTOMER' && (int) ($quotation->lead?->customer?->user_id ?? 0) !== (int) $user->id) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda tidak memiliki izin untuk mengakses penawaran ini.',
            ], 403);
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $quotation,
        ]);
    }

    public function createQuotation(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'leadId' => 'required|exists:leads,id',
            'vehicleId' => 'required|exists:vehicles,id',
            'vehiclePrice' => 'nullable|numeric|min:0',
            'discountAmount' => 'nullable|numeric|min:0',
            'estimatedTradeIn' => 'nullable|numeric|min:0',
            'validUntil' => 'nullable|date',
            'notes' => 'nullable|string',
        ]);

        $data = [
            'lead_id' => $validated['leadId'],
            'vehicle_id' => $validated['vehicleId'],
            'vehicle_price' => $validated['vehiclePrice'] ?? null,
            'discount_amount' => $validated['discountAmount'] ?? 0,
            'estimated_trade_in' => $validated['estimatedTradeIn'] ?? 0,
            'valid_until' => $validated['validUntil'] ?? null,
            'notes' => $validated['notes'] ?? null,
        ];

        $quotation = $this->financingService->createQuotation($data, $request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $quotation,
        ], 201);
    }

    public function approveQuotation(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'approvalNotes' => 'nullable|string',
        ]);

        $quotation = $this->financingService->approveQuotation(
            $id,
            $validated['approvalNotes'] ?? null,
            $request->user()
        );

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Surat penawaran #{$quotation->quotation_number} berhasil disetujui.",
            'data' => $quotation,
        ]);
    }

    public function rejectQuotation(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'rejectionNotes' => 'required|string|min:5',
        ], [
            'rejectionNotes.required' => 'Alasan penolakan wajib diisi minimal 5 karakter.',
            'rejectionNotes.min' => 'Alasan penolakan wajib diisi minimal 5 karakter.',
        ]);

        $quotation = $this->financingService->rejectQuotation(
            $id,
            $validated['rejectionNotes'],
            $request->user()
        );

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Surat penawaran #{$quotation->quotation_number} ditolak.",
            'data' => $quotation,
        ]);
    }

    // ================= BOOKINGS =================

    public function getBookings(Request $request): JsonResponse
    {
        $query = Booking::with(['customer', 'vehicle.variant.model.brand', 'quotation']);

        $user = $request->user();
        if ($user && $user->role === 'CUSTOMER') {
            $query->whereHas('customer', function ($q) use ($user) {
                $q->where('user_id', $user->id);
            });
        }

        if ($request->filled('status') && $request->query('status') !== 'ALL') {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->query('search'));
            $query->where(function ($q) use ($search) {
                $q->where('booking_number', 'like', "%{$search}%")
                    ->orWhereHas('customer', function ($cq) use ($search) {
                        $cq->where('full_name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('vehicle', function ($vq) use ($search) {
                        $vq->where('vin', 'like', "%{$search}%");
                    });
            });
        }

        $bookings = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $bookings,
        ]);
    }

    public function getBookingById(Request $request, int $id): JsonResponse
    {
        $booking = Booking::with([
            'customer',
            'vehicle.variant.model.brand',
            'quotation',
            'salesOrder',
        ])->findOrFail($id);

        $user = $request->user();
        if ($user && $user->role === 'CUSTOMER' && ($booking->customer?->user_id !== $user->id)) {
            return response()->json([
                'success' => false,
                'statusCode' => 403,
                'message' => 'Anda tidak memiliki izin untuk aksi ini.',
            ], 403);
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $booking,
        ]);
    }

    public function createBooking(Request $request): JsonResponse
    {
        $maxExpiry = now()->utc()->addDays(30)->addSeconds(5)->toIso8601String();
        $user = $request->user();
        $isCustomer = $user && $user->role === 'CUSTOMER';

        $validated = $request->validate([
            'vehicleId' => 'required|integer|exists:vehicles,id',
            'customerId' => 'nullable|integer|exists:customers,id',
            'quotationId' => 'nullable|integer|exists:quotations,id',
            'bookingFee' => ($isCustomer ? 'nullable' : 'required') . '|numeric|min:1000000|max:500000000',
            'expiresAt' => "nullable|date|after:now|before_or_equal:{$maxExpiry}",
            'notes' => 'nullable|string|max:1000',
        ], [
            'bookingFee.min' => 'Minimal tanda jadi adalah Rp 1.000.000.',
            'bookingFee.max' => 'Maksimal tanda jadi adalah Rp 500.000.000.',
            'expiresAt.after' => 'Tanggal kedaluwarsa booking harus di masa depan.',
            'expiresAt.before_or_equal' => 'Masa berlaku booking maksimal 30 hari dari sekarang.',
        ]);

        $data = [
            'vehicle_id' => $validated['vehicleId'],
            'customer_id' => $isCustomer ? $user->customerProfile?->id : ($validated['customerId'] ?? null),
            'quotation_id' => $validated['quotationId'] ?? null,
            'booking_fee' => $validated['bookingFee'] ?? 5000000,
            'expires_at' => $validated['expiresAt'] ?? null,
            'notes' => $validated['notes'] ?? null,
        ];

        $booking = $this->bookingService->createBooking($data, $user);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => "Unit kendaraan berhasil di-booking dengan nomor #{$booking->booking_number}.",
            'data' => $booking,
        ], 201);
    }

    public function cancelBooking(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'reason' => 'nullable|string|max:500',
        ]);

        $user = $request->user();
        if ($user && $user->role === 'CUSTOMER') {
            $existing = Booking::with('customer')->findOrFail($id);
            if ($existing->customer?->user_id !== $user->id) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 403,
                    'message' => 'Anda tidak memiliki izin untuk aksi ini.',
                ], 403);
            }
            if (in_array($existing->status, ['CANCELLED', 'COMPLETED', 'CONVERTED_TO_ORDER', 'EXPIRED'], true)) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 422,
                    'message' => 'Status transaksi tidak dapat dibatalkan.',
                ], 422);
            }
        }

        $booking = $this->bookingService->cancelBooking(
            $id,
            $user,
            $validated['reason'] ?? null
        );

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Pemesanan unit #{$booking->booking_number} berhasil dibatalkan dan status unit dikembalikan ke AVAILABLE.",
            'data' => $booking,
        ]);
    }

    public function releaseExpiredBookings(Request $request): JsonResponse
    {
        $result = $this->bookingService->releaseExpiredBookings($request->user());

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => "Berhasil memindai dan merilis {$result['count']} unit dari booking yang telah kadaluwarsa.",
            'data' => $result,
        ]);
    }

    // ================= SALES ORDERS =================

    public function getSalesOrders(Request $request): JsonResponse
    {
        $user = $request->user();

        $summaryQuery = SalesOrder::query();
        if ($user && $user->role === 'CUSTOMER') {
            $summaryQuery->whereHas('customer', function ($q) use ($user) {
                $q->where('user_id', $user->id);
            });
        }

        $summaryRow = $summaryQuery->selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN status = 'CONFIRMED' THEN 1 ELSE 0 END) as confirmed,
            SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) as paid,
            SUM(CASE WHEN status = 'DELIVERED' THEN 1 ELSE 0 END) as delivered
        ")->first();

        $query = SalesOrder::with([
            'customer',
            'vehicle.variant.model.brand',
            'sales',
            'onlineSales',
            'offlineSales',
            'payments.refund',
            'financing',
            'tradeIn.inboundProcurement',
        ]);

        if ($user && $user->role === 'CUSTOMER') {
            $query->whereHas('customer', function ($q) use ($user) {
                $q->where('user_id', $user->id);
            });
        }

        $statusFilter = $request->query('status');
        if ($request->filled('status') && $statusFilter !== 'ALL') {
            $query->where('status', $statusFilter);
        }

        $cashierStatus = $request->query('cashierStatus');
        if ($request->filled('cashierStatus')) {
            $query->where('status', '!=', 'CANCELLED');
            switch ($cashierStatus) {
                case 'ALL':
                    // Exclude fully settled (PAID/DELIVERED with outstanding_balance <= 0 and no PENDING_VERIFICATION payment)
                    $query->where(function ($q) {
                        $q->whereNotIn('status', ['PAID', 'DELIVERED'])
                            ->orWhere('outstanding_balance', '>', 0)
                            ->orWhereHas('payments', fn ($pq) => $pq->where('status', 'PENDING_VERIFICATION'));
                    });
                    break;
                case 'PENDING_VERIF':
                    $query->whereHas('payments', fn ($pq) => $pq->where('status', 'PENDING_VERIFICATION'));
                    break;
                case 'OUTSTANDING':
                    $query->where('outstanding_balance', '>', 0);
                    break;
                case 'PAID':
                    $query->where('status', 'PAID');
                    break;
                case 'COMMISSION_ACCRUED':
                    $query->where('commission_status', 'ACCRUED');
                    break;
                case 'DELIVERED':
                    $query->where('status', 'DELIVERED');
                    break;
            }
        }

        $channelFilter = $request->query('channel');
        if ($request->filled('channel') && $channelFilter !== 'ALL') {
            if ($channelFilter === 'ONLINE') {
                $query->where('channel_source', '!=', 'OFFLINE_WALKIN')
                    ->whereNotNull('online_sales_id');
            } elseif (in_array($channelFilter, ['WALK_IN', 'OFFLINE'], true)) {
                $query->where(function ($q) {
                    $q->where('channel_source', 'OFFLINE_WALKIN')
                        ->orWhereNull('online_sales_id');
                });
            }
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->query('search'));
            $query->where(function ($q) use ($search) {
                $like = "%{$search}%";
                $q->where('order_number', 'like', $like)
                    ->orWhereHas('customer', function ($cq) use ($like) {
                        $cq->where('full_name', 'like', $like)
                            ->orWhere('phone', 'like', $like);
                    })
                    ->orWhereHas('vehicle', function ($vq) use ($like) {
                        $vq->where('plate_number', 'like', $like)
                            ->orWhere('vin', 'like', $like)
                            ->orWhereHas('variant', function ($varq) use ($like) {
                                $varq->where('name', 'like', $like)
                                    ->orWhereHas('model', function ($mq) use ($like) {
                                        $mq->where('name', 'like', $like)
                                            ->orWhereHas('brand', function ($bq) use ($like) {
                                                $bq->where('name', 'like', $like);
                                            });
                                    });
                            });
                    });
            });
        }

        $rawPerPage = $request->query('per_page', $request->query('limit', 10));
        $perPage = max(1, min(100, (int) $rawPerPage));
        $page = max(1, (int) $request->query('page', 1));

        $paginator = $query->orderBy('id', 'desc')->paginate($perPage, ['*'], 'page', $page);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $paginator->items(),
            'meta' => [
                'currentPage' => $paginator->currentPage(),
                'perPage' => $paginator->perPage(),
                'total' => $paginator->total(),
                'lastPage' => $paginator->lastPage(),
            ],
            'summary' => [
                'total' => (int) ($summaryRow->total ?? 0),
                'confirmed' => (int) ($summaryRow->confirmed ?? 0),
                'paid' => (int) ($summaryRow->paid ?? 0),
                'delivered' => (int) ($summaryRow->delivered ?? 0),
            ],
        ]);
    }

    public function getSalesOrderById(Request $request, int $id): JsonResponse
    {
        $order = SalesOrder::with([
            'customer',
            'vehicle.variant.model.brand',
            'vehicle.statusHistories',
            'sales',
            'onlineSales',
            'offlineSales',
            'booking.quotation.lead',
            'financing',
            'tradeIn',
            'payments',
            'handover',
        ])->findOrFail($id);

        $user = $request->user();
        if ($user && $user->role === 'CUSTOMER') {
            if ((int) ($order->customer?->user_id ?? 0) !== (int) $user->id) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 403,
                    'message' => 'Akses ditolak.',
                ], 403);
            }
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $order,
        ]);
    }

    public function createSalesOrder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'bookingId' => 'required|integer|min:1|exists:bookings,id',
            'additionalCosts' => 'nullable|numeric|min:0',
            'salesId' => 'nullable|integer|min:1|exists:users,id',
            'commissionRate' => 'nullable|numeric|min:0|max:10',
            'commissionOnlinePercent' => 'nullable|numeric|min:0|max:100',
            'orderNotes' => 'nullable|string|max:1000',
            'webChatRoomId' => 'nullable|integer|min:1|exists:web_chat_rooms,id',
        ]);

        return DB::transaction(function () use ($validated, $request) {
            $booking = Booking::with(['vehicle', 'customer', 'quotation.lead', 'salesOrder'])
                ->lockForUpdate()
                ->findOrFail($validated['bookingId']);

            if (
                in_array($booking->status, ['CANCELLED', 'EXPIRED', 'CONVERTED_TO_ORDER'], true) ||
                $booking->salesOrder !== null
            ) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 422,
                    'message' => 'Booking ini sudah diterbitkan SPK atau tidak valid.',
                ], 422);
            }

            $dateStr = now()->format('Ymd');
            $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            $orderNumber = "SO-{$dateStr}-{$randSuffix}";

            $vehiclePrice = (float) $booking->vehicle->price;
            $discountApplied = $booking->quotation ? (float) $booking->quotation->discount_amount : 0;
            $tradeInAllowance = $booking->quotation ? (float) $booking->quotation->estimated_trade_in : 0;
            $bookingFeeCredit = (float) $booking->booking_fee;
            $additionalCosts = (float) ($validated['additionalCosts'] ?? 0);

            $totalOrderPrice = max(0, $vehiclePrice - $discountApplied - $tradeInAllowance + $additionalCosts);
            $outstandingBalance = max(0, $totalOrderPrice - $bookingFeeCredit);

            // Deteksi Asal Kanal & Penugasan Komisi Sales Online vs Sales Offline
            $lead = $booking->quotation?->lead;
            $leadSource = $lead?->source ?? 'WALK_IN';
            $isOnlineOrigin = in_array($leadSource, ['WEBSITE_CATALOG', 'AI_ASSISTANT', 'WHATSAPP_INQUIRY', 'SOCIAL_MEDIA', 'ONLINE_INQUIRY'], true) || !empty($validated['webChatRoomId']);

            $offlineSalesId = $validated['salesId'] ?? $request->user()->id;
            $onlineSalesId = null;
            $channelSource = 'OFFLINE_WALKIN';
            $onPercent = 0.0;
            $offPercent = 100.0;

            if ($isOnlineOrigin) {
                $channelSource = 'ONLINE_INQUIRY';
                $onlineSalesId = $lead?->assigned_sales_id ?? $request->user()->id;
                // Default preset: 20% Online : 80% Offline (bisa di-override dari request)
                $onPercent = isset($validated['commissionOnlinePercent']) ? (float) $validated['commissionOnlinePercent'] : 20.0;
                $offPercent = max(0, 100.0 - $onPercent);
            }

            $commRate = isset($validated['commissionRate']) ? (float) $validated['commissionRate'] : 1.0;
            $commTotal = round(($totalOrderPrice * $commRate) / 100, 2);
            $commOnAmt = round(($commTotal * $onPercent) / 100, 2);
            $commOffAmt = round(($commTotal * $offPercent) / 100, 2);

            $order = SalesOrder::create([
                'order_number' => $orderNumber,
                'customer_id' => $booking->customer_id,
                'vehicle_id' => $booking->vehicle_id,
                'sales_id' => $offlineSalesId,
                'online_sales_id' => $onlineSalesId,
                'offline_sales_id' => $offlineSalesId,
                'channel_source' => $channelSource,
                'commission_rate' => $commRate,
                'commission_total' => $commTotal,
                'commission_online_percent' => $onPercent,
                'commission_offline_percent' => $offPercent,
                'commission_online_amount' => $commOnAmt,
                'commission_offline_amount' => $commOffAmt,
                'commission_status' => 'PENDING',
                'booking_id' => $booking->id,
                'vehicle_price' => $vehiclePrice,
                'discount_applied' => $discountApplied,
                'trade_in_allowance' => $tradeInAllowance,
                'booking_fee_credit' => $bookingFeeCredit,
                'additional_costs' => $additionalCosts,
                'total_order_price' => $totalOrderPrice,
                'total_paid_amount' => $bookingFeeCredit,
                'outstanding_balance' => $outstandingBalance,
                'status' => 'CONFIRMED',
                'order_date' => now(),
            ]);

            $booking->update(['status' => 'CONVERTED_TO_ORDER']);

            AuditLog::create([
                'user_id' => $request->user()->id,
                'action' => 'CREATE_SALES_ORDER',
                'module' => 'SALES',
                'record_id' => $order->id,
                'payload' => json_encode([
                    'orderNumber' => $order->order_number,
                    'bookingId' => $booking->id,
                    'metadata' => [
                        'orderNotes' => $validated['orderNotes'] ?? null,
                    ],
                ]),
                'ip_address' => $request->ip(),
            ]);

            if (!empty($validated['webChatRoomId'])) {
                $chatRoom = \App\Models\WebChatRoom::find($validated['webChatRoomId']);
                if ($chatRoom) {
                    $chatRoom->update([
                        'sales_order_id' => $order->id,
                        'status' => 'CONVERTED_LEAD',
                        'admin_id' => $chatRoom->admin_id ?? $request->user()->id,
                    ]);
                    \App\Models\WebChatMessage::create([
                        'room_id' => $chatRoom->id,
                        'sender_type' => 'SYSTEM',
                        'message' => "Diskusi telah diteruskan ke Dokumen Transaksi #{$order->order_number}",
                        'is_read' => true,
                    ]);
                }
            }

            return response()->json([
                'success' => true,
                'statusCode' => 201,
                'data' => $order->load(['customer', 'vehicle.variant.model.brand', 'sales', 'onlineSales', 'offlineSales', 'booking']),
            ], 201);
        });
    }

    public function updateSalesOrderStatus(Request $request, int $id): JsonResponse
    {
        $isCancelled = $request->input('status') === 'CANCELLED';
        $validated = $request->validate([
            'status' => 'required|in:DRAFT,CONFIRMED,PROCESSING_FINANCE,PAID,DELIVERED,CANCELLED',
            'notes' => $isCancelled
                ? 'required|string|min:5|max:1000'
                : 'nullable|string|max:1000',
        ]);

        return DB::transaction(function () use ($id, $validated, $request) {
            $order = SalesOrder::with(['vehicle', 'customer', 'booking.quotation.lead'])->lockForUpdate()->findOrFail($id);
            $oldStatus = $order->status;
            $newStatus = $validated['status'];

            $allowedTransitions = [
                'DRAFT' => ['CONFIRMED', 'CANCELLED'],
                'CONFIRMED' => ['PROCESSING_FINANCE', 'PAID', 'CANCELLED'],
                'PROCESSING_FINANCE' => ['PAID', 'CANCELLED'],
                'PAID' => ['DELIVERED', 'CANCELLED'],
                'DELIVERED' => [],
                'CANCELLED' => [],
            ];

            $allowedNext = $allowedTransitions[$oldStatus] ?? [];
            if (!in_array($newStatus, $allowedNext, true)) {
                return response()->json([
                    'success' => false,
                    'statusCode' => 422,
                    'message' => 'Transisi status SPK tidak diizinkan.',
                    'errors' => [
                        'status' => ["Transisi dari {$oldStatus} ke {$newStatus} tidak valid."],
                    ],
                ], 422);
            }

            $order->update([
                'status' => $newStatus,
            ]);

            // Sinkronisasi status fisik kendaraan (Modul 01 Inventaris) & Lead CRM (Modul 02)
            if ($newStatus === 'DELIVERED') {
                // Unit mobil fisik resmi menjadi SOLD
                $vehicle = Vehicle::where('id', $order->vehicle_id)->lockForUpdate()->first();
                if ($vehicle && $vehicle->status !== 'SOLD') {
                    $oldVStatus = $vehicle->status;
                    $vehicle->update(['status' => 'SOLD']);

                    VehicleStatusHistory::create([
                        'vehicle_id' => $vehicle->id,
                        'old_status' => $oldVStatus,
                        'new_status' => 'SOLD',
                        'changed_by_id' => $request->user()->id,
                        'notes' => "Unit diserahterimakan ke konsumen via SPK #{$order->order_number} (BASTK Terbit)",
                    ]);
                }

                // Lead CRM resmi SOLD
                if ($order->booking && $order->booking->quotation && $order->booking->quotation->lead) {
                    $order->booking->quotation->lead->update(['status' => 'SOLD']);
                } else {
                    $activeLead = Lead::where('customer_id', $order->customer_id)
                        ->where('interested_vehicle_id', $order->vehicle_id)
                        ->orderByDesc('id')
                        ->first();
                    if ($activeLead) {
                        $activeLead->update(['status' => 'SOLD']);
                    }
                }
            } elseif ($newStatus === 'CANCELLED') {
                // Jika SPK dibatalkan, pulihkan kendaraan ke AVAILABLE
                $vehicle = Vehicle::where('id', $order->vehicle_id)->lockForUpdate()->first();
                if ($vehicle && $vehicle->status === 'RESERVED') {
                    $vehicle->update(['status' => 'AVAILABLE']);

                    VehicleStatusHistory::create([
                        'vehicle_id' => $vehicle->id,
                        'old_status' => 'RESERVED',
                        'new_status' => 'AVAILABLE',
                        'changed_by_id' => $request->user()->id,
                        'notes' => "Unit dipulihkan ke AVAILABLE akibat pembatalan SPK #{$order->order_number}",
                    ]);
                }
            }

            AuditLog::create([
                'user_id' => $request->user()->id,
                'action' => 'UPDATE_SALES_ORDER_STATUS',
                'module' => 'SALES',
                'record_id' => $order->id,
                'payload' => json_encode([
                    'orderNumber' => $order->order_number,
                    'oldStatus' => $oldStatus,
                    'newStatus' => $newStatus,
                    'notes' => $validated['notes'] ?? null,
                ]),
                'ip_address' => request()->ip(),
            ]);

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'message' => "Status berkas SPK #{$order->order_number} berhasil diperbarui menjadi {$newStatus}.",
                'data' => $order->load([
                    'customer',
                    'vehicle.variant.model.brand',
                    'sales',
                    'booking.quotation',
                    'financing',
                    'tradeIn',
                    'payments',
                    'handover',
                ]),
            ]);
        });
    }
}

