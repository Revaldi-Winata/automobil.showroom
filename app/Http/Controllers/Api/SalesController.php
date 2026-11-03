<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Quotation;
use App\Models\SalesOrder;
use App\Models\Vehicle;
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

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'message' => "Unit kendaraan berhasil di-booking dengan nomor #{$booking->booking_number}.",
            'data' => $booking,
        ], 201);
    }

    // ================= SALES ORDERS =================

    public function getSalesOrders(Request $request): JsonResponse
    {
        $query = SalesOrder::with([
            'customer',
            'vehicle.variant.model.brand',
            'sales',
            'booking',
            'financing',
            'tradeIn',
            'payments',
        ]);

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
            'sales',
            'booking',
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
            'orderNotes' => 'nullable|string',
        ]);

        return DB::transaction(function () use ($validated, $request) {
            $booking = Booking::with(['vehicle', 'customer', 'quotation'])->lockForUpdate()->findOrFail($validated['bookingId']);

            $dateStr = now()->format('Ymd');
            $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            $orderNumber = "SO-{$dateStr}-{$randSuffix}";

            $vehiclePrice = (float) $booking->vehicle->price;
            $discountApplied = $booking->quotation ? (float) $booking->quotation->discount_amount : 0;
            $tradeInAllowance = $booking->quotation ? (float) $booking->quotation->estimated_trade_in : 0;
            $bookingFeeCredit = (float) $booking->booking_fee;
            $additionalCosts = (float) ($validated['additionalCosts'] ?? 0);

            $totalOrderPrice = $vehiclePrice - $discountApplied - $tradeInAllowance + $additionalCosts;
            $outstandingBalance = max(0, $totalOrderPrice - $bookingFeeCredit);

            $order = SalesOrder::create([
                'order_number' => $orderNumber,
                'customer_id' => $booking->customer_id,
                'vehicle_id' => $booking->vehicle_id,
                'sales_id' => $validated['salesId'] ?? $request->user()->id,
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
                'data' => $order->load(['customer', 'vehicle.variant.model.brand', 'sales', 'booking']),
            ], 201);
        });
    }
}

