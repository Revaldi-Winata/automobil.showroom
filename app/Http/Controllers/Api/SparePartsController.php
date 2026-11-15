<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Payment;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\SparePartSale;
use App\Models\SparePartSaleItem;
use App\Models\SparePartStockHistory;
use App\Models\WorkOrderPart;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

class SparePartsController extends Controller
{
    /**
     * Hak akses kelola gudang Sparepart (CRUD katalog, restock, opname, analitik stok).
     */
    protected function checkSparePartsAccess(Request $request): void
    {
        $user = $request->user();
        if (!$user || !$user->hasRole('SPARE_PART_STAFF', 'ADMIN', 'MANAGEMENT')) {
            throw new AccessDeniedHttpException('Hanya Staf Gudang Sparepart atau manajemen yang berwenang mengelola stok & katalog suku cadang.');
        }
    }

    /**
     * Hak akses baca katalog (dibutuhkan juga oleh SA Bengkel untuk SPK dan Kasir untuk Kasir Sparepart).
     */
    protected function checkSparePartsReadAccess(Request $request): void
    {
        $user = $request->user();
        if (!$user || !$user->hasRole('SPARE_PART_STAFF', 'WORKSHOP_STAFF', 'FINANCE_STAFF', 'ADMIN', 'MANAGEMENT')) {
            throw new AccessDeniedHttpException('Anda tidak memiliki wewenang melihat katalog suku cadang.');
        }
    }

    /**
     * Hak akses Kasir Sparepart (hanya modul Finance / Kasir yang memproses transaksi pembelian).
     */
    protected function checkSparePartsCashierAccess(Request $request): void
    {
        $user = $request->user();
        if (!$user || !$user->hasRole('FINANCE_STAFF', 'ADMIN', 'MANAGEMENT')) {
            throw new AccessDeniedHttpException('Transaksi pembelian sparepart langsung hanya dapat diproses melalui Kasir Sparepart (Finance).');
        }
    }

    public function index(Request $request): JsonResponse
    {
        $this->checkSparePartsReadAccess($request);

        $query = SparePart::with('category');

        if ($request->filled('categoryId')) {
            $query->where('category_id', $request->query('categoryId'));
        }

        if ($request->filled('filter') && $request->query('filter') === 'low_stock') {
            $query->lowStock();
        }

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                    ->orWhere('part_number', 'like', "%{$s}%");
            });
        }

        $items = $query->orderBy('name', 'asc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $items,
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $this->checkSparePartsReadAccess($request);

        $part = SparePart::with(['category', 'stockHistories' => function ($q) {
            $q->orderBy('created_at', 'desc')->take(50);
        }])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $part,
        ]);
    }

    public function analytics(Request $request): JsonResponse
    {
        $this->checkSparePartsAccess($request);

        $totalValuation = (float) DB::table('spare_parts')->sum(DB::raw('stock_quantity * unit_price'));
        $totalSkus = SparePart::count();
        $lowStockCount = SparePart::lowStock()->count();
        $totalUnits = (int) SparePart::sum('stock_quantity');

        $categoryValuations = SparePartCategory::with('parts')
            ->get()
            ->map(function ($cat) {
                $catValuation = $cat->parts->sum(function ($p) {
                    return $p->stock_quantity * (float) $p->unit_price;
                });
                $catStock = $cat->parts->sum('stock_quantity');
                return [
                    'id' => $cat->id,
                    'name' => $cat->name,
                    'partsCount' => $cat->parts->count(),
                    'totalUnits' => $catStock,
                    'totalValuation' => $catValuation,
                ];
            });

        $fastMovingParts = SparePartStockHistory::whereIn('type', ['CONSUMPTION_WORK_ORDER', 'OTC_SALE'])
            ->select('spare_part_id', DB::raw('SUM(ABS(quantity_delta)) as total_consumed'))
            ->groupBy('spare_part_id')
            ->orderBy('total_consumed', 'desc')
            ->take(5)
            ->with('sparePart.category')
            ->get();

        $todayOtcPayments = Payment::where('transaction_category', 'SPARE_PARTS')
            ->where('status', 'VERIFIED')
            ->whereDate('paid_at', now()->toDateString())
            ->get();

        $todayOtcCount = $todayOtcPayments->count();
        $todayOtcRevenue = (float) $todayOtcPayments->sum('amount');

        $todayRestockCount = SparePartStockHistory::where('type', 'RESTOCK')
            ->whereDate('created_at', now()->toDateString())
            ->count();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'totalValuation' => $totalValuation,
                'totalSkus' => $totalSkus,
                'totalUnits' => $totalUnits,
                'lowStockCount' => $lowStockCount,
                'todayOtcCount' => $todayOtcCount,
                'todayOtcRevenue' => $todayOtcRevenue,
                'todayRestockCount' => $todayRestockCount,
                'categoryValuations' => $categoryValuations,
                'fastMovingParts' => $fastMovingParts,
            ],
        ]);
    }

    public function getCategories(Request $request): JsonResponse
    {
        $this->checkSparePartsReadAccess($request);

        $categories = SparePartCategory::withCount('parts')->orderBy('name', 'asc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $categories,
        ]);
    }

    public function createCategory(Request $request): JsonResponse
    {
        $this->checkSparePartsAccess($request);

        $validated = $request->validate([
            'name' => 'required|string|max:100|unique:spare_part_categories,name',
            'description' => 'nullable|string|max:255',
        ]);

        $cat = SparePartCategory::create($validated);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $cat,
        ], 201);
    }

    public function store(Request $request): JsonResponse
    {
        $this->checkSparePartsAccess($request);

        $validated = $request->validate([
            'partNumber' => 'required|string|max:50|unique:spare_parts,part_number',
            'name' => 'required|string|max:150',
            'categoryId' => 'required|exists:spare_part_categories,id',
            'initialStock' => 'nullable|integer|min:0',
            'minStockThreshold' => 'nullable|integer|min:0',
            'unitPrice' => 'required|numeric|min:0',
            'unitOfMeasure' => 'nullable|string|max:20',
        ]);

        return DB::transaction(function () use ($validated, $request) {
            $initialStock = $validated['initialStock'] ?? 0;

            $part = SparePart::create([
                'part_number' => $validated['partNumber'],
                'name' => $validated['name'],
                'category_id' => $validated['categoryId'],
                'stock_quantity' => $initialStock,
                'min_stock_threshold' => $validated['minStockThreshold'] ?? 5,
                'unit_price' => $validated['unitPrice'],
                'unit_of_measure' => $validated['unitOfMeasure'] ?? 'PCS',
            ]);

            if ($initialStock > 0) {
                SparePartStockHistory::create([
                    'spare_part_id' => $part->id,
                    'type' => 'RESTOCK',
                    'quantity_delta' => $initialStock,
                    'balance_after' => $initialStock,
                    'reference_note' => 'Stok awal inisialisasi master data',
                ]);
            }

            AuditLog::create([
                'user_id' => $request->user()->id,
                'action' => 'CREATE_SPARE_PART',
                'module' => 'SPARE_PARTS',
                'record_id' => $part->id,
                'payload' => json_encode(['partNumber' => $part->part_number, 'name' => $part->name]),
                'ip_address' => $request->ip(),
            ]);

            return response()->json([
                'success' => true,
                'statusCode' => 201,
                'data' => $part->load('category'),
            ], 201);
        });
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $this->checkSparePartsAccess($request);

        $part = SparePart::findOrFail($id);

        $validated = $request->validate([
            'partNumber' => "required|string|max:50|unique:spare_parts,part_number,{$id}",
            'name' => 'required|string|max:150',
            'categoryId' => 'required|exists:spare_part_categories,id',
            'minStockThreshold' => 'nullable|integer|min:0',
            'unitPrice' => 'required|numeric|min:0',
            'unitOfMeasure' => 'nullable|string|max:20',
        ]);

        $part->update([
            'part_number' => $validated['partNumber'],
            'name' => $validated['name'],
            'category_id' => $validated['categoryId'],
            'min_stock_threshold' => $validated['minStockThreshold'] ?? $part->min_stock_threshold,
            'unit_price' => $validated['unitPrice'],
            'unit_of_measure' => $validated['unitOfMeasure'] ?? $part->unit_of_measure,
        ]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'action' => 'UPDATE_SPARE_PART',
            'module' => 'SPARE_PARTS',
            'record_id' => $part->id,
            'payload' => json_encode(['partNumber' => $part->part_number, 'name' => $part->name]),
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $part->load('category'),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->checkSparePartsAccess($request);

        $part = SparePart::findOrFail($id);

        if (WorkOrderPart::where('spare_part_id', $id)->exists() || SparePartSaleItem::where('spare_part_id', $id)->exists()) {
            throw new ConflictHttpException(
                "Suku cadang '{$part->name}' sudah pernah digunakan dalam SPK bengkel atau transaksi penjualan dan tidak dapat dihapus."
            );
        }

        return DB::transaction(function () use ($part, $request) {
            SparePartStockHistory::where('spare_part_id', $part->id)->delete();

            AuditLog::create([
                'user_id' => $request->user()->id,
                'action' => 'DELETE_SPARE_PART',
                'module' => 'SPARE_PARTS',
                'record_id' => $part->id,
                'payload' => json_encode(['partNumber' => $part->part_number, 'name' => $part->name]),
                'ip_address' => $request->ip(),
            ]);

            $part->delete();

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'message' => 'Data suku cadang berhasil dihapus.',
            ]);
        });
    }

    /**
     * Penyesuaian stok gudang (hanya RESTOCK barang masuk atau CORRECTION_MANUAL opname).
     */
    public function adjustStock(Request $request, int $id): JsonResponse
    {
        $this->checkSparePartsAccess($request);

        $validated = $request->validate([
            'type' => 'required|in:RESTOCK,CORRECTION_MANUAL',
            'quantityDelta' => 'required|integer|not_in:0',
            'referenceNote' => 'nullable|string|max:255',
        ]);

        return DB::transaction(function () use ($id, $validated, $request) {
            $part = SparePart::lockForUpdate()->findOrFail($id);
            $delta = (int) $validated['quantityDelta'];

            if ($validated['type'] === 'RESTOCK' && $delta < 0) {
                throw new BadRequestHttpException('Barang masuk (RESTOCK) harus bernilai positif.');
            }

            $newStock = $part->stock_quantity + $delta;

            if ($newStock < 0) {
                throw new BadRequestHttpException("Koreksi stok tidak dapat membuat saldo menjadi negatif (Saldo saat ini: {$part->stock_quantity}).");
            }

            $part->update(['stock_quantity' => $newStock]);

            $history = SparePartStockHistory::create([
                'spare_part_id' => $part->id,
                'type' => $validated['type'],
                'quantity_delta' => $delta,
                'balance_after' => $newStock,
                'reference_note' => $validated['referenceNote'] ?? 'Penyesuaian stok manual',
            ]);

            AuditLog::create([
                'user_id' => $request->user()->id,
                'action' => 'ADJUST_SPARE_PART_STOCK',
                'module' => 'SPARE_PARTS',
                'record_id' => $part->id,
                'payload' => json_encode(['delta' => $delta, 'type' => $validated['type']]),
                'ip_address' => $request->ip(),
            ]);

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'data' => [
                    'sparePart' => $part->load('category'),
                    'history' => $history,
                ],
            ]);
        });
    }

    /**
     * Kasir Sparepart (Modul Finance):
     * Memproses pembelian sparepart langsung tanpa servis, langsung VERIFIED ke 1 Rekening/Kasir Resmi Showroom,
     * dan memotong stok gudang Sparepart secara atomik (OTC_SALE).
     */
    public function directSale(Request $request): JsonResponse
    {
        $this->checkSparePartsCashierAccess($request);

        $validated = $request->validate([
            'buyerName' => 'nullable|string|max:150',
            'buyerPhone' => 'nullable|string|max:30',
            'paymentMethod' => 'nullable|in:CASH,QRIS,BANK_TRANSFER,DEBIT_CARD,CREDIT_CARD',
            'paidAmount' => 'nullable|numeric|min:0',
            'referenceProof' => 'nullable|string|max:255',
            'items' => 'required|array|min:1',
            'items.*.sparePartId' => 'required|exists:spare_parts,id',
            'items.*.quantity' => 'required|integer|min:1',
            'notes' => 'nullable|string|max:255',
        ]);

        return DB::transaction(function () use ($validated, $request) {
            $totalAmount = '0';
            $processedItems = [];
            $saleItemsData = [];
            $buyerName = !empty($validated['buyerName']) ? $validated['buyerName'] : 'Pelanggan Umum';
            $paymentMethod = $validated['paymentMethod'] ?? 'CASH';
            $dateStr = now()->format('Ymd');
            $randSuffix = str_pad((string) mt_rand(1000, 9999), 4, '0', STR_PAD_LEFT);
            $receiptNumber = "NT-{$dateStr}-{$randSuffix}";
            $paymentNumber = "PAY-SP-{$dateStr}-{$randSuffix}";

            $sortedItems = collect($validated['items'])->sortBy('sparePartId')->values();
            foreach ($sortedItems as $item) {
                $part = SparePart::lockForUpdate()->findOrFail($item['sparePartId']);
                $qty = (int) $item['quantity'];

                if ($part->stock_quantity < $qty) {
                    throw new ConflictHttpException(
                        "Stok suku cadang '{$part->name}' ({$part->part_number}) tidak mencukupi. Diminta: {$qty}, Tersedia: {$part->stock_quantity}."
                    );
                }

                $newStock = $part->stock_quantity - $qty;
                $part->update(['stock_quantity' => $newStock]);

                $subtotal = bcmul((string) $part->unit_price, (string) $qty, 2);
                $totalAmount = bcadd((string) $totalAmount, (string) $subtotal, 2);

                SparePartStockHistory::create([
                    'spare_part_id' => $part->id,
                    'type' => 'OTC_SALE',
                    'quantity_delta' => -$qty,
                    'balance_after' => $newStock,
                    'reference_note' => "Kasir Sparepart #{$receiptNumber} • Pembeli: {$buyerName}",
                ]);

                $saleItemsData[] = [
                    'spare_part_id' => $part->id,
                    'quantity' => $qty,
                    'unit_price' => $part->unit_price,
                    'subtotal' => $subtotal,
                ];

                $processedItems[] = [
                    'partId' => $part->id,
                    'partNumber' => $part->part_number,
                    'name' => $part->name,
                    'unitOfMeasure' => $part->unit_of_measure,
                    'quantity' => $qty,
                    'unitPrice' => (float) $part->unit_price,
                    'subtotal' => (float) $subtotal,
                ];
            }

            $totalFloat = (float) $totalAmount;
            $paidAmount = isset($validated['paidAmount']) ? (float) $validated['paidAmount'] : $totalFloat;

            if ($paidAmount < $totalFloat) {
                throw new BadRequestHttpException(
                    "Uang diterima (Rp " . number_format($paidAmount, 0, ',', '.') . ") kurang dari total tagihan (Rp " . number_format($totalFloat, 0, ',', '.') . ")."
                );
            }

            $changeAmount = max(0, $paidAmount - $totalFloat);
            $cashier = $request->user();

            $sale = SparePartSale::create([
                'receipt_number' => $receiptNumber,
                'buyer_name' => $buyerName,
                'buyer_phone' => $validated['buyerPhone'] ?? null,
                'cashier_id' => $cashier->id,
                'total_amount' => $totalFloat,
                'payment_status' => 'PAID',
                'notes' => $validated['notes'] ?? null,
            ]);

            foreach ($saleItemsData as $itemRow) {
                SparePartSaleItem::create([
                    'spare_part_sale_id' => $sale->id,
                    'spare_part_id' => $itemRow['spare_part_id'],
                    'quantity' => $itemRow['quantity'],
                    'unit_price' => $itemRow['unit_price'],
                    'subtotal' => $itemRow['subtotal'],
                ]);
            }

            $payment = Payment::create([
                'payment_number' => $paymentNumber,
                'transaction_category' => 'SPARE_PARTS',
                'spare_part_sale_id' => $sale->id,
                'amount' => $totalFloat,
                'cash_received' => $paidAmount,
                'change_amount' => $changeAmount,
                'payment_type' => 'SPARE_PART_SALE',
                'payment_method' => $paymentMethod,
                'reference_proof' => $validated['referenceProof'] ?? "Nota Kasir Sparepart #{$receiptNumber}",
                'status' => 'VERIFIED',
                'paid_at' => now(),
                'verified_by_id' => $cashier->id,
            ]);

            $transactionPayload = [
                'id' => $sale->id,
                'paymentId' => $payment->id,
                'paymentNumber' => $payment->payment_number,
                'receiptNumber' => $receiptNumber,
                'buyerName' => $buyerName,
                'buyerPhone' => $validated['buyerPhone'] ?? null,
                'cashierName' => $cashier->full_name,
                'paymentMethod' => $paymentMethod,
                'totalAmount' => $totalFloat,
                'paidAmount' => $paidAmount,
                'changeAmount' => $changeAmount,
                'itemsCount' => count($processedItems),
                'items' => $processedItems,
                'notes' => $validated['notes'] ?? null,
                'transactionDate' => $sale->created_at?->toIso8601String() ?? now()->toIso8601String(),
            ];

            AuditLog::create([
                'user_id' => $cashier->id,
                'action' => 'OTC_SPARE_PART_SALE',
                'module' => 'SPARE_PARTS',
                'record_id' => $sale->id,
                'payload' => json_encode($transactionPayload),
                'ip_address' => $request->ip(),
            ]);

            return response()->json([
                'success' => true,
                'statusCode' => 201,
                'message' => "Transaksi Kasir Sparepart #{$receiptNumber} lunas & stok gudang diperbarui.",
                'data' => $transactionPayload,
            ], 201);
        });
    }

    /**
     * Daftar riwayat transaksi Kasir Sparepart.
     */
    public function getDirectSaleTransactions(Request $request): JsonResponse
    {
        $this->checkSparePartsCashierAccess($request);

        $sales = SparePartSale::with(['items.sparePart', 'cashier', 'payment'])
            ->orderBy('created_at', 'desc')
            ->take(100)
            ->get()
            ->map(function ($sale) {
                $payment = $sale->payment;
                return [
                    'id' => $sale->id,
                    'paymentId' => $payment?->id,
                    'paymentNumber' => $payment?->payment_number,
                    'receiptNumber' => $sale->receipt_number,
                    'buyerName' => $sale->buyer_name,
                    'buyerPhone' => $sale->buyer_phone,
                    'cashierName' => $sale->cashier?->full_name,
                    'paymentMethod' => $payment?->payment_method ?? 'CASH',
                    'paymentStatus' => $sale->payment_status,
                    'totalAmount' => (float) $sale->total_amount,
                    'paidAmount' => (float) ($payment?->cash_received ?? $sale->total_amount),
                    'changeAmount' => (float) ($payment?->change_amount ?? 0),
                    'itemsCount' => $sale->items->count(),
                    'items' => $sale->items->map(fn ($it) => [
                        'partId' => $it->spare_part_id,
                        'partNumber' => $it->sparePart?->part_number ?? '-',
                        'name' => $it->sparePart?->name ?? 'Suku Cadang',
                        'unitOfMeasure' => $it->sparePart?->unit_of_measure ?? 'PCS',
                        'quantity' => $it->quantity,
                        'unitPrice' => (float) $it->unit_price,
                        'subtotal' => (float) $it->subtotal,
                    ]),
                    'notes' => $sale->notes,
                    'transactionDate' => $sale->created_at?->toIso8601String(),
                ];
            });

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $sales,
        ]);
    }

    public function getLowStockAlerts(Request $request): JsonResponse
    {
        $this->checkSparePartsReadAccess($request);

        $alerts = SparePart::with('category')->lowStock()->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $alerts,
        ]);
    }

    public function getHistories(Request $request): JsonResponse
    {
        $this->checkSparePartsAccess($request);

        $query = SparePartStockHistory::with('sparePart');

        if ($request->filled('sparePartId')) {
            $query->where('spare_part_id', $request->query('sparePartId'));
        }

        if ($request->filled('type') && $request->query('type') !== 'ALL') {
            $query->where('type', $request->query('type'));
        }

        $histories = $query->orderBy('created_at', 'desc')->take(100)->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $histories,
        ]);
    }
}
