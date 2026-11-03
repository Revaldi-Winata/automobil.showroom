<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SparePart;
use App\Models\SparePartCategory;
use App\Models\SparePartStockHistory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;

class SparePartsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = SparePart::with('category');

        if ($request->filled('categoryId')) {
            $query->where('category_id', $request->query('categoryId'));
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

    public function show(int $id): JsonResponse
    {
        $part = SparePart::with(['category', 'stockHistories'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $part,
        ]);
    }

    public function getCategories(): JsonResponse
    {
        $categories = SparePartCategory::withCount('parts')->orderBy('name', 'asc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $categories,
        ]);
    }

    public function createCategory(Request $request): JsonResponse
    {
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
        $validated = $request->validate([
            'partNumber' => 'required|string|max:50|unique:spare_parts,part_number',
            'name' => 'required|string|max:150',
            'categoryId' => 'required|exists:spare_part_categories,id',
            'initialStock' => 'nullable|integer|min:0',
            'minStockThreshold' => 'nullable|integer|min:0',
            'unitPrice' => 'required|numeric|min:0',
            'unitOfMeasure' => 'nullable|string|max:20',
        ]);

        return DB::transaction(function () use ($validated) {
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

            return response()->json([
                'success' => true,
                'statusCode' => 201,
                'data' => $part->load('category'),
            ], 201);
        });
    }

    public function adjustStock(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'type' => 'required|in:RESTOCK,CONSUMPTION_WORK_ORDER,CORRECTION_MANUAL',
            'quantityDelta' => 'required|integer',
            'referenceNote' => 'nullable|string|max:255',
        ]);

        return DB::transaction(function () use ($id, $validated) {
            $part = SparePart::lockForUpdate()->findOrFail($id);
            $delta = (int) $validated['quantityDelta'];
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

    public function getLowStockAlerts(): JsonResponse
    {
        $alerts = SparePart::with('category')->lowStock()->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $alerts,
        ]);
    }

    public function getHistories(Request $request): JsonResponse
    {
        $query = SparePartStockHistory::with('sparePart');

        if ($request->filled('sparePartId')) {
            $query->where('spare_part_id', $request->query('sparePartId'));
        }

        $histories = $query->orderBy('created_at', 'desc')->take(100)->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $histories,
        ]);
    }
}

