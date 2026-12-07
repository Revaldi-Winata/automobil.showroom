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
use Illuminate\Validation\ValidationException;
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
     * Hak akses Kasir Workshop OTC (hanya modul Finance / Admin yang memproses transaksi pembelian).
     */
    protected function checkSparePartsCashierAccess(Request $request): void
    {
        $user = $request->user();
        if (!$user || !$user->hasRole('FINANCE_STAFF', 'ADMIN')) {
            throw new AccessDeniedHttpException('Transaksi pembelian sparepart langsung hanya dapat diproses melalui Kasir Workshop (Finance).');
        }
    }

    public function index(Request $request): JsonResponse
    {
        $this->checkSparePartsReadAccess($request);

        $query = SparePart::with('category');

        if ($request->filled('categoryId') && $request->query('categoryId') !== 'ALL') {
            $query->where('category_id', $request->query('categoryId'));
        }

        $status = $request->query('status');
        if ($status === 'OUT_OF_STOCK') {
            $query->where('stock_quantity', 0);
        } elseif ($status === 'LOW_STOCK' || ($request->filled('filter') && $request->query('filter') === 'low_stock')) {
            $query->where('stock_quantity', '>', 0)
                ->whereColumn('stock_quantity', '<=', 'min_stock_threshold');
        } elseif ($status === 'IN_STOCK') {
            $query->whereColumn('stock_quantity', '>', 'min_stock_threshold');
        }

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                    ->orWhere('part_number', 'like', "%{$s}%");
            });
        }

        $perPage = (int) $request->query('perPage', $request->query('limit', 15));
        $paginated = $query->orderBy('name', 'asc')->paginate($perPage);

        $items = collect($paginated->items())->map(function ($part) {
            $stockStatus = 'IN_STOCK';
            if ($part->stock_quantity == 0) {
                $stockStatus = 'OUT_OF_STOCK';
            } elseif ($part->stock_quantity <= $part->min_stock_threshold) {
                $stockStatus = 'LOW_STOCK';
            }

            return [
                'id' => $part->id,
                'partNumber' => $part->part_number,
                'part_number' => $part->part_number,
                'name' => $part->name,
                'categoryId' => $part->category_id,
                'category_id' => $part->category_id,
                'category' => $part->category ? [
                    'id' => $part->category->id,
                    'name' => $part->category->name,
                    'description' => $part->category->description,
                ] : null,
                'stockQuantity' => (int) $part->stock_quantity,
                'stock_quantity' => (int) $part->stock_quantity,
                'minStockThreshold' => (int) $part->min_stock_threshold,
                'min_stock_threshold' => (int) $part->min_stock_threshold,
                'unitPrice' => (float) $part->unit_price,
                'unit_price' => (float) $part->unit_price,
                'unitOfMeasure' => $part->unit_of_measure,
                'unit_of_measure' => $part->unit_of_measure,
                'stockStatus' => $stockStatus,
                'stock_status' => $stockStatus,
                'createdAt' => $part->created_at?->toIso8601String(),
                'created_at' => $part->created_at?->toIso8601String(),
                'updatedAt' => $part->updated_at?->toIso8601String(),
                'updated_at' => $part->updated_at?->toIso8601String(),
            ];
        });

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $items,
            'meta' => [
                'currentPage' => $paginated->currentPage(),
                'lastPage' => $paginated->lastPage(),
                'perPage' => $paginated->perPage(),
                'total' => $paginated->total(),
            ],
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $this->checkSparePartsReadAccess($request);

        $part = SparePart::with(['category', 'stockHistories' => function ($q) {
            $q->orderBy('created_at', 'desc')->take(50);
        }])->findOrFail($id);

        $stockStatus = 'IN_STOCK';
        if ($part->stock_quantity == 0) {
            $stockStatus = 'OUT_OF_STOCK';
        } elseif ($part->stock_quantity <= $part->min_stock_threshold) {
            $stockStatus = 'LOW_STOCK';
        }

        $data = $part->toArray();
        $data['partNumber'] = $part->part_number;
        $data['categoryId'] = $part->category_id;
        $data['stockQuantity'] = (int) $part->stock_quantity;
        $data['minStockThreshold'] = (int) $part->min_stock_threshold;
        $data['unitPrice'] = (float) $part->unit_price;
        $data['unitOfMeasure'] = $part->unit_of_measure;
        $data['stockStatus'] = $stockStatus;

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $data,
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
                $catValuation = (float) $cat->parts->sum(function ($p) {
                    return $p->stock_quantity * (float) $p->unit_price;
                });
                $catStock = (int) $cat->parts->sum('stock_quantity');
                return [
                    'id' => $cat->id,
                    'categoryId' => $cat->id,
                    'name' => $cat->name,
                    'categoryName' => $cat->name,
                    'partsCount' => $cat->parts->count(),
                    'totalUnits' => $catStock,
                    'totalValue' => $catValuation,
                    'totalValuation' => $catValuation,
                ];
            });

        $fastMovingParts = SparePartStockHistory::whereIn('type', ['CONSUMPTION_WORK_ORDER', 'OTC_SALE'])
            ->select('spare_part_id', DB::raw('SUM(ABS(quantity_delta)) as total_consumed'))
            ->groupBy('spare_part_id')
            ->orderBy('total_consumed', 'desc')
            ->take(5)
            ->with('sparePart.category')
            ->get()
            ->map(function ($row) {
                return [
                    'id' => $row->spare_part_id,
                    'sparePartId' => $row->spare_part_id,
                    'spare_part_id' => $row->spare_part_id,
                    'partNumber' => $row->sparePart?->part_number ?? "SKU-{$row->spare_part_id}",
                    'name' => $row->sparePart?->name ?? 'Suku Cadang',
                    'monthlyUsage' => (int) $row->total_consumed,
                    'total_consumed' => (int) $row->total_consumed,
                    'sparePart' => $row->sparePart,
                    'spare_part' => $row->sparePart,
                ];
            });

        $criticalStockParts = SparePart::where('stock_quantity', '<=', DB::raw('min_stock_threshold'))
            ->orderBy('stock_quantity', 'asc')
            ->take(10)
            ->get()
            ->map(function ($p) {
                return [
                    'id' => $p->id,
                    'partNumber' => $p->part_number,
                    'name' => $p->name,
                    'stockQuantity' => (int) $p->stock_quantity,
                    'minStockThreshold' => (int) $p->min_stock_threshold,
                    'unitPrice' => (float) $p->unit_price,
                ];
            });

        $todayOtcPayments = Payment::where('transaction_category', 'SPARE_PARTS')
            ->where('status', 'VERIFIED')
            ->whereDate('paid_at', now()->toDateString())
            ->get();

        $todayOtcCount = $todayOtcPayments->count();
        $todayOtcRevenue = (float) $todayOtcPayments->sum('amount');

        $todayRestockCount = SparePartStockHistory::where('type', 'RESTOCK')
            ->whereDate('created_at', now()->toDateString())
            ->count();

        $metrics = [
            'totalSkus' => $totalSkus,
            'totalUnits' => $totalUnits,
            'totalValuation' => $totalValuation,
            'lowStockCount' => $lowStockCount,
        ];

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'metrics' => $metrics,
                'totalValuation' => $totalValuation,
                'totalSkus' => $totalSkus,
                'totalUnits' => $totalUnits,
                'lowStockCount' => $lowStockCount,
                'todayOtcCount' => $todayOtcCount,
                'todayOtcRevenue' => $todayOtcRevenue,
                'todayRestockCount' => $todayRestockCount,
                'categoryValuations' => $categoryValuations,
                'fastMovingParts' => $fastMovingParts,
                'criticalStockParts' => $criticalStockParts,
            ],
        ]);
    }

    public function exportAnalytics(Request $request, \App\Services\AnalyticsExportService $exportService)
    {
        $this->checkSparePartsAccess($request);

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
            'metrics' => [
                'label' => 'Spare Parts Inventory KPIs',
                'columns' => ['Metric', 'Value'],
                'rows' => [
                    ['Total SKUs', $payload['totalSkus'] ?? 0],
                    ['Total Units', $payload['totalUnits'] ?? 0],
                    ['Total Valuation', $payload['totalValuation'] ?? 0],
                    ['Low Stock Count', $payload['lowStockCount'] ?? 0],
                    ['Today OTC Count', $payload['todayOtcCount'] ?? 0],
                    ['Today OTC Revenue', $payload['todayOtcRevenue'] ?? 0],
                    ['Today Restock Count', $payload['todayRestockCount'] ?? 0],
                ],
            ],
            'category_valuations' => [
                'label' => 'Category Valuations',
                'columns' => ['Category', 'Parts Count', 'Total Units', 'Total Valuation'],
                'rows' => collect($payload['categoryValuations'] ?? [])->map(fn ($c) => [
                    $c['name'] ?? '-',
                    $c['partsCount'] ?? 0,
                    $c['totalUnits'] ?? 0,
                    $c['totalValuation'] ?? 0,
                ])->values()->all(),
            ],
            'fast_moving' => [
                'label' => 'Fast-Moving Parts',
                'columns' => ['Part Number', 'Name', 'Total Consumed'],
                'rows' => collect($payload['fastMovingParts'] ?? [])->map(fn ($p) => [
                    $p['partNumber'] ?? '-',
                    $p['name'] ?? '-',
                    $p['total_consumed'] ?? 0,
                ])->values()->all(),
            ],
            'critical_stock' => [
                'label' => 'Critical / Low Stock Parts',
                'columns' => ['Part Number', 'Name', 'Stock Quantity', 'Min Threshold', 'Unit Price'],
                'rows' => collect($payload['criticalStockParts'] ?? [])->map(fn ($p) => [
                    $p['partNumber'] ?? '-',
                    $p['name'] ?? '-',
                    $p['stockQuantity'] ?? 0,
                    $p['minStockThreshold'] ?? 0,
                    $p['unitPrice'] ?? 0,
                ])->values()->all(),
            ],
        ];

        return $exportService->export(
            'spare_parts',
            $format,
            $selectedSections,
            $availableSections,
            ['date_from' => $validated['date_from'] ?? null, 'date_to' => $validated['date_to'] ?? null],
            $request->user()
        );
    }

    public function getCategories(Request $request): JsonResponse
    {
        $this->checkSparePartsReadAccess($request);

        $categories = SparePartCategory::withCount('parts')
            ->orderBy('name', 'asc')
            ->get()
            ->map(function ($cat) {
                return [
                    'id' => $cat->id,
                    'name' => $cat->name,
                    'description' => $cat->description,
                    'skuCount' => $cat->parts_count,
                    'partsCount' => $cat->parts_count,
                    'created_at' => $cat->created_at?->toIso8601String(),
                    'updated_at' => $cat->updated_at?->toIso8601String(),
                ];
            });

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
            'data' => [
                'id' => $cat->id,
                'name' => $cat->name,
                'description' => $cat->description,
                'skuCount' => 0,
                'partsCount' => 0,
            ],
        ], 201);
    }

    public function deleteCategory(Request $request, int $id): JsonResponse
    {
        $this->checkSparePartsAccess($request);

        $cat = SparePartCategory::withCount('parts')->findOrFail($id);

        if ($cat->parts_count > 0) {
            throw new ConflictHttpException('Kategori tidak dapat dihapus karena masih memuat SKU aktif.');
        }

        $cat->delete();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Kategori berhasil dihapus.',
        ]);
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
            $minThreshold = $validated['minStockThreshold'] ?? 5;

            $part = SparePart::create([
                'part_number' => $validated['partNumber'],
                'name' => $validated['name'],
                'category_id' => $validated['categoryId'],
                'stock_quantity' => $initialStock,
                'min_stock_threshold' => $minThreshold,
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
                    'created_at' => now(),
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

            $stockStatus = 'IN_STOCK';
            if ($initialStock == 0) {
                $stockStatus = 'OUT_OF_STOCK';
            } elseif ($initialStock <= $minThreshold) {
                $stockStatus = 'LOW_STOCK';
            }

            $part->load('category');

            return response()->json([
                'success' => true,
                'statusCode' => 201,
                'message' => 'Suku cadang berhasil didaftarkan.',
                'data' => [
                    'id' => $part->id,
                    'partNumber' => $part->part_number,
                    'part_number' => $part->part_number,
                    'name' => $part->name,
                    'categoryId' => $part->category_id,
                    'category_id' => $part->category_id,
                    'category' => $part->category ? [
                        'id' => $part->category->id,
                        'name' => $part->category->name,
                    ] : null,
                    'stockQuantity' => (int) $part->stock_quantity,
                    'stock_quantity' => (int) $part->stock_quantity,
                    'minStockThreshold' => (int) $part->min_stock_threshold,
                    'min_stock_threshold' => (int) $part->min_stock_threshold,
                    'unitPrice' => (float) $part->unit_price,
                    'unit_price' => (float) $part->unit_price,
                    'unitOfMeasure' => $part->unit_of_measure,
                    'unit_of_measure' => $part->unit_of_measure,
                    'stockStatus' => $stockStatus,
                    'stock_status' => $stockStatus,
                    'createdAt' => $part->created_at?->toIso8601String(),
                    'updatedAt' => $part->updated_at?->toIso8601String(),
                ],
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

        $part->load('category');

        $stockStatus = 'IN_STOCK';
        if ($part->stock_quantity == 0) {
            $stockStatus = 'OUT_OF_STOCK';
        } elseif ($part->stock_quantity <= $part->min_stock_threshold) {
            $stockStatus = 'LOW_STOCK';
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'message' => 'Suku cadang berhasil diperbarui.',
            'data' => [
                'id' => $part->id,
                'partNumber' => $part->part_number,
                'part_number' => $part->part_number,
                'name' => $part->name,
                'categoryId' => $part->category_id,
                'category_id' => $part->category_id,
                'category' => $part->category ? [
                    'id' => $part->category->id,
                    'name' => $part->category->name,
                ] : null,
                'stockQuantity' => (int) $part->stock_quantity,
                'stock_quantity' => (int) $part->stock_quantity,
                'minStockThreshold' => (int) $part->min_stock_threshold,
                'min_stock_threshold' => (int) $part->min_stock_threshold,
                'unitPrice' => (float) $part->unit_price,
                'unit_price' => (float) $part->unit_price,
                'unitOfMeasure' => $part->unit_of_measure,
                'unit_of_measure' => $part->unit_of_measure,
                'stockStatus' => $stockStatus,
                'stock_status' => $stockStatus,
                'createdAt' => $part->created_at?->toIso8601String(),
                'updatedAt' => $part->updated_at?->toIso8601String(),
            ],
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        if (!$user || !$user->hasRole('ADMIN')) {
            throw new AccessDeniedHttpException('Hanya Administrator yang memiliki wewenang menghapus data master suku cadang.');
        }

        $part = SparePart::findOrFail($id);

        if (WorkOrderPart::where('spare_part_id', $id)->exists() || SparePartSaleItem::where('spare_part_id', $id)->exists()) {
            throw new ConflictHttpException(
                "Suku cadang '{$part->name}' sudah pernah digunakan dalam transaksi dan tidak dapat dihapus."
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
                'message' => 'Suku cadang berhasil dihapus.',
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

            if ($validated['type'] === 'RESTOCK' && $delta <= 0) {
                throw ValidationException::withMessages([
                    'quantityDelta' => ['Jumlah barang masuk harus lebih besar dari 0.'],
                ]);
            }

            $newStock = $part->stock_quantity + $delta;

            if ($newStock < 0) {
                throw new BadRequestHttpException("Koreksi stok tidak dapat membuat saldo menjadi negatif.");
            }

            $part->update(['stock_quantity' => $newStock]);

            $history = SparePartStockHistory::create([
                'spare_part_id' => $part->id,
                'type' => $validated['type'],
                'quantity_delta' => $delta,
                'balance_after' => $newStock,
                'reference_note' => $validated['referenceNote'] ?? ($validated['type'] === 'RESTOCK' ? 'Penerimaan barang dari supplier' : 'Penyesuaian stok fisik (opname)'),
                'created_at' => now(),
            ]);

            AuditLog::create([
                'user_id' => $request->user()->id,
                'action' => 'ADJUST_SPARE_PART_STOCK',
                'module' => 'SPARE_PARTS',
                'record_id' => $part->id,
                'payload' => json_encode(['delta' => $delta, 'type' => $validated['type']]),
                'ip_address' => $request->ip(),
            ]);

            $stockStatus = 'IN_STOCK';
            if ($newStock == 0) {
                $stockStatus = 'OUT_OF_STOCK';
            } elseif ($newStock <= $part->min_stock_threshold) {
                $stockStatus = 'LOW_STOCK';
            }

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'message' => 'Penyesuaian stok berhasil diterapkan.',
                'data' => [
                    'sparePart' => [
                        'id' => $part->id,
                        'partNumber' => $part->part_number,
                        'part_number' => $part->part_number,
                        'name' => $part->name,
                        'stockQuantity' => $newStock,
                        'stock_quantity' => $newStock,
                        'stockStatus' => $stockStatus,
                        'stock_status' => $stockStatus,
                    ],
                    'history' => [
                        'id' => $history->id,
                        'sparePartId' => $part->id,
                        'spare_part_id' => $part->id,
                        'type' => $history->type,
                        'quantityDelta' => $delta,
                        'quantity_delta' => $delta,
                        'balanceAfter' => $newStock,
                        'balance_after' => $newStock,
                        'referenceNote' => $history->reference_note,
                        'reference_note' => $history->reference_note,
                        'createdAt' => $history->created_at?->toIso8601String(),
                        'created_at' => $history->created_at?->toIso8601String(),
                    ],
                ],
            ]);
        });
    }

    /**
     * Kasir Sparepart (Modul Finance):
     */
    public function directSale(Request $request): JsonResponse
    {
        $this->checkSparePartsCashierAccess($request);

        $validated = $request->validate([
            'buyerName' => 'nullable|string|max:150',
            'buyerPhone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9]+$/'],
            'paymentMethod' => 'nullable|in:CASH,QRIS,BANK_TRANSFER,DEBIT_CARD,CREDIT_CARD',
            'paidAmount' => 'nullable|numeric|min:0',
            'referenceProof' => 'nullable|string|max:255',
            'items' => 'required|array|min:1',
            'items.*.sparePartId' => 'required|exists:spare_parts,id',
            'items.*.quantity' => 'required|integer|min:1',
            'notes' => 'nullable|string|max:255',
        ], [
            'buyerPhone.regex' => 'Nomor telepon pembeli harus diisi dengan angka.',
        ]);

        $paymentMethod = $validated['paymentMethod'] ?? 'CASH';
        if (in_array($paymentMethod, ['BANK_TRANSFER', 'QRIS'], true)) {
            $ref = trim((string) ($validated['referenceProof'] ?? ''));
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
                    'created_at' => now(),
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
                'reference_proof' => $validated['referenceProof'] ?? "Nota Kasir Workshop (Sparepart OTC) #{$receiptNumber}",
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
                'message' => "Transaksi Kasir Workshop (Sparepart OTC) #{$receiptNumber} lunas & stok gudang diperbarui.",
                'data' => $transactionPayload,
            ], 201);
        });
    }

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

        if ($request->filled('sparePartId') && $request->query('sparePartId') !== 'ALL') {
            $query->where('spare_part_id', $request->query('sparePartId'));
        }

        if ($request->filled('type') && $request->query('type') !== 'ALL') {
            $query->where('type', $request->query('type'));
        }

        $perPage = (int) $request->query('perPage', 15);
        $paginated = $query->orderBy('id', 'desc')->paginate($perPage);

        $data = collect($paginated->items())->map(function ($hist) {
            return [
                'id' => $hist->id,
                'sparePartId' => $hist->spare_part_id,
                'spare_part_id' => $hist->spare_part_id,
                'partNumber' => $hist->sparePart?->part_number ?? '-',
                'part_number' => $hist->sparePart?->part_number ?? '-',
                'partName' => $hist->sparePart?->name ?? 'Suku Cadang',
                'name' => $hist->sparePart?->name ?? 'Suku Cadang',
                'type' => $hist->type,
                'quantityDelta' => (int) $hist->quantity_delta,
                'quantity_delta' => (int) $hist->quantity_delta,
                'balanceAfter' => (int) $hist->balance_after,
                'balance_after' => (int) $hist->balance_after,
                'referenceNote' => $hist->reference_note,
                'reference_note' => $hist->reference_note,
                'createdAt' => $hist->created_at?->toIso8601String(),
                'created_at' => $hist->created_at?->toIso8601String(),
                'sparePart' => $hist->sparePart,
                'spare_part' => $hist->sparePart,
            ];
        });

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $data,
            'meta' => [
                'currentPage' => $paginated->currentPage(),
                'lastPage' => $paginated->lastPage(),
                'perPage' => $paginated->perPage(),
                'total' => $paginated->total(),
            ],
        ]);
    }
}
