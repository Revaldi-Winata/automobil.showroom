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

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        $quotations = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $quotations,
        ]);
    }

    public function getQuotationById(int $id): JsonResponse
    {
        $quotation = Quotation::with([
            'lead.customer',
            'lead.assignedSales',
            'vehicle.variant.model.brand',
            'bookings',
        ])->findOrFail($id);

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
            'vehiclePrice' => 'nullable|numeric',
            'discountAmount' => 'nullable|numeric',
            'estimatedTradeIn' => 'nullable|numeric',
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
            'rejectionNotes' => 'nullable|string',
        ]);

        $quotation = $this->financingService->rejectQuotation(
            $id,
            $validated['rejectionNotes'] ?? null,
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

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        $bookings = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $bookings,
        ]);
    }

    public function getBookingById(int $id): JsonResponse
    {
        $booking = Booking::with([
            'customer',
            'vehicle.variant.model.brand',
            'quotation',
            'salesOrder',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $booking,
        ]);
    }

    public function createBooking(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'vehicleId' => 'required|exists:vehicles,id',
            'customerId' => 'nullable|exists:customers,id',
            'quotationId' => 'nullable|exists:quotations,id',
            'bookingFee' => 'required|numeric',
            'expiresAt' => 'nullable|date',
            'notes' => 'nullable|string',
        ]);

        $data = [
            'vehicle_id' => $validated['vehicleId'],
            'customer_id' => $validated['customerId'] ?? null,
            'quotation_id' => $validated['quotationId'] ?? null,
            'booking_fee' => $validated['bookingFee'],
            'expires_at' => $validated['expiresAt'] ?? null,
            'notes' => $validated['notes'] ?? null,
        ];

        $booking = $this->bookingService->createBooking($data, $request->user());

        // Pemicu Deteksi Bentrok: Tandai sesi test drive / janji temu masa depan pada unit ini
        \App\Models\TestDrive::where('vehicle_id', $validated['vehicleId'])
            ->whereIn('status', ['REQUESTED', 'CONFIRMED'])
            ->where('scheduled_date', '>=', now())
            ->update(['has_conflict_alert' => true]);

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
            'reason' => 'nullable|string',
        ]);

        $booking = $this->bookingService->cancelBooking(
            $id,
            $request->user(),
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
        $query = SalesOrder::with([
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
        ]);

        $user = $request->user();
        if ($user && $user->role === 'CUSTOMER') {
            $query->whereHas('customer', function ($q) use ($user) {
                $q->where('user_id', $user->id);
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        $orders = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $orders,
        ]);
    }

    public function getSalesOrderById(int $id): JsonResponse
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

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $order,
        ]);
    }

    public function createSalesOrder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'bookingId' => 'required|exists:bookings,id',
            'additionalCosts' => 'nullable|numeric',
            'salesId' => 'nullable|exists:users,id',
            'commissionRate' => 'nullable|numeric|min:0|max:10',
            'commissionOnlinePercent' => 'nullable|numeric|min:0|max:100',
            'orderNotes' => 'nullable|string',
        ]);

        return DB::transaction(function () use ($validated, $request) {
            $booking = Booking::with(['vehicle', 'customer', 'quotation.lead'])->lockForUpdate()->findOrFail($validated['bookingId']);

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
            $isOnlineOrigin = in_array($leadSource, ['WEBSITE_CATALOG', 'AI_ASSISTANT', 'WHATSAPP_INQUIRY', 'SOCIAL_MEDIA'], true);

            $offlineSalesId = $validated['salesId'] ?? $request->user()->id;
            $onlineSalesId = null;
            $channelSource = 'OFFLINE_WALKIN';
            $onPercent = 0.0;
            $offPercent = 100.0;

            if ($isOnlineOrigin) {
                $channelSource = 'ONLINE_INQUIRY';
                $onlineSalesId = $lead?->assigned_sales_id;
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

            return response()->json([
                'success' => true,
                'statusCode' => 201,
                'data' => $order->load(['customer', 'vehicle.variant.model.brand', 'sales', 'onlineSales', 'offlineSales', 'booking']),
            ], 201);
        });
    }

    public function updateSalesOrderStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:DRAFT,CONFIRMED,PROCESSING_FINANCE,PAID,DELIVERED,CANCELLED',
            'notes' => 'nullable|string',
        ]);

        return DB::transaction(function () use ($id, $validated, $request) {
            $order = SalesOrder::with(['vehicle', 'customer', 'booking.quotation.lead'])->lockForUpdate()->findOrFail($id);
            $oldStatus = $order->status;
            $newStatus = $validated['status'];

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

