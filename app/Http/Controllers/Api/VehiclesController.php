<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Vehicle;
use App\Models\VehiclePhoto;
use App\Models\VehicleStatusHistory;
use App\Services\PublicShowroomService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VehiclesController extends Controller
{
    /**
     * List vehicles with filters (Brand, Model, Status, Fuel, Transmission, Price).
     */
    public function index(Request $request): JsonResponse
    {
        $query = Vehicle::with(['variant.model.brand', 'photos']);

        // Public users default to AVAILABLE unless specified by staff
        $user = $request->user();
        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        } elseif (! $user || $user->role === 'CUSTOMER') {
            $query->where('status', 'AVAILABLE');
        }

        if ($request->filled('brandId')) {
            $brandId = $request->query('brandId');
            $query->whereHas('variant.model', function ($q) use ($brandId) {
                $q->where('brand_id', $brandId);
            });
        }

        if ($request->filled('modelId')) {
            $modelId = $request->query('modelId');
            $query->whereHas('variant', function ($q) use ($modelId) {
                $q->where('model_id', $modelId);
            });
        }

        if ($request->filled('transmission')) {
            $tx = $request->query('transmission');
            $query->whereHas('variant', function ($q) use ($tx) {
                $q->where('transmission', $tx);
            });
        }

        if ($request->filled('fuelType')) {
            $fuel = $request->query('fuelType');
            $query->whereHas('variant', function ($q) use ($fuel) {
                $q->where('fuel_type', $fuel);
            });
        }

        if ($request->filled('ownershipType')) {
            $query->where('ownership_type', $request->query('ownershipType'));
        }

        if ($request->filled('conditionType')) {
            $query->where('condition_type', $request->query('conditionType'));
        }

        if ($request->filled('platePolicy')) {
            $query->where('plate_policy', $request->query('platePolicy'));
        }

        if ($request->filled('minPrice')) {
            $query->where('price', '>=', $request->query('minPrice'));
        }

        if ($request->filled('maxPrice')) {
            $query->where('price', '<=', $request->query('maxPrice'));
        }

        if ($request->filled('search')) {
            $s = $request->query('search');
            $query->where(function ($q) use ($s) {
                $q->where('vin', 'like', "%{$s}%")
                    ->orWhere('plate_number', 'like', "%{$s}%")
                    ->orWhere('color', 'like', "%{$s}%")
                    ->orWhereHas('variant.model', function ($mq) use ($s) {
                        $mq->where('name', 'like', "%{$s}%");
                    })
                    ->orWhereHas('variant.model.brand', function ($bq) use ($s) {
                        $bq->where('name', 'like', "%{$s}%");
                    });
            });
        }

        $page = max(1, (int) $request->query('page', 1));
        $limit = min(100, max(1, (int) $request->query('limit', 15)));

        $isStaff = $user && in_array($user->role, ['ADMIN', 'SALES', 'SALES_MANAGER', 'INVENTORY_STAFF', 'FINANCE_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT'], true);

        $total = $query->count();
        $rawVehicles = $query->skip(($page - 1) * $limit)
            ->take($limit)
            ->orderBy('id', 'desc')
            ->get();

        $items = $rawVehicles->map(fn (Vehicle $v) => $this->formatVehicle($v, $isStaff))->values();

        $summaryRow = Vehicle::query()
            ->selectRaw("
                COUNT(*) as total,
                COALESCE(SUM(CASE WHEN status = 'AVAILABLE' THEN 1 ELSE 0 END), 0) as available,
                COALESCE(SUM(CASE WHEN status = 'RESERVED' THEN 1 ELSE 0 END), 0) as reserved,
                COALESCE(SUM(CASE WHEN status = 'SOLD' THEN 1 ELSE 0 END), 0) as sold
            ")
            ->first();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => $items,
                'data' => $items,
                'meta' => [
                    'total' => $total,
                    'page' => $page,
                    'limit' => $limit,
                    'totalPages' => (int) ceil($total / $limit),
                ],
                'summary' => [
                    'total' => (int) ($summaryRow->total ?? 0),
                    'available' => (int) ($summaryRow->available ?? 0),
                    'reserved' => (int) ($summaryRow->reserved ?? 0),
                    'sold' => (int) ($summaryRow->sold ?? 0),
                ],
            ],
        ]);
    }

    /**
     * Get vehicle detail by ID.
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $isStaff = $user && in_array($user->role, ['ADMIN', 'SALES', 'SALES_MANAGER', 'INVENTORY_STAFF', 'FINANCE_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT'], true);

        $vehicle = Vehicle::with([
            'variant.model.brand',
            'photos',
            'statusHistories.changedBy',
            'warranties',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $this->formatVehicle($vehicle, $isStaff),
        ]);
    }

    /**
     * Format a vehicle for frontend consumption with both relation objects and flattened fields.
     */
    protected function formatVehicle(Vehicle $v, bool $isStaff = false): array
    {
        $primaryPhoto = $v->photos->firstWhere('is_primary', true)?->photo_url
            ?? $v->photos->first()?->photo_url
            ?? null;

        $data = array_merge($v->toArray(), [
            'id' => $v->id,
            'vin' => $v->vin,
            'engineNumber' => $v->engine_number,
            'plateNumber' => $v->plate_number,
            'color' => $v->color,
            'odometer' => (int) $v->odometer,
            'manufactureYear' => (int) $v->manufacture_year,
            'price' => (float) $v->price,
            'status' => $v->status,
            'conditionType' => $v->condition_type ?? 'BRAND_NEW',
            'bpkbStatus' => $v->bpkb_status ?? 'IN_HAND',
            'stnkStatus' => $v->stnk_status ?? 'ACTIVE',
            'taxAnnualExpiryDate' => $v->tax_annual_expiry_date,
            'taxFiveYearExpiryYear' => $v->tax_five_year_expiry_year,
            'platePolicy' => $v->plate_policy,
            'yardSlotLocation' => $v->yard_slot_location ?? 'Showroom Display A1',
            'purchaseCost' => $isStaff ? ($v->purchase_cost ? (float) $v->purchase_cost : null) : null,
            'description' => $v->description,
            'isTradeInStock' => (bool) $v->is_trade_in_stock,
            'ownershipType' => $v->ownership_type ?? ($v->is_trade_in_stock ? 'TRADE_IN' : 'DEALER_OWNED'),
            'primaryPhoto' => $primaryPhoto,
            'brand' => $v->variant?->model?->brand?->name ?? '',
            'brandLogo' => $v->variant?->model?->brand?->logo_url,
            'model' => $v->variant?->model?->name ?? '',
            'category' => $v->variant?->model?->category ?? 'Sedan / SUV',
            'variant' => $v->variant?->name ?? '',
            'transmission' => $v->variant?->transmission ?? 'AUTOMATIC',
            'fuelType' => $v->variant?->fuel_type ?? 'PETROL',
            'seatCapacity' => (int) ($v->variant?->seat_capacity ?? 5),
            'engineCapacity' => (int) ($v->variant?->engine_capacity ?? 1500),
            'createdAt' => $v->created_at?->toISOString() ?? now()->toISOString(),
        ]);

        if (! $isStaff) {
            unset($data['purchase_cost'], $data['purchaseCost']);
        }

        return $data;
    }

    /**
     * Create physical vehicle.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'variantId' => 'required|exists:vehicle_variants,id',
            'vin' => 'required|string|max:50|unique:vehicles,vin',
            'engineNumber' => 'required|string|max:50|unique:vehicles,engine_number',
            'plateNumber' => 'nullable|string|max:20',
            'color' => 'required|string|max:50',
            'odometer' => 'nullable|integer|min:0',
            'manufactureYear' => 'required|integer|min:1900|max:2100',
            'price' => 'required|numeric|min:0',
            'description' => 'nullable|string',
            'photos' => 'nullable|array',
        ]);

        return DB::transaction(function () use ($validated, $request) {
            $platePolicy = null;
            if (! empty($validated['plateNumber'])) {
                if (preg_match('/\d+/', $validated['plateNumber'], $matches)) {
                    $lastDigit = (int) substr($matches[0], -1);
                    $platePolicy = ($lastDigit % 2 === 0) ? 'EVEN' : 'ODD';
                }
            }

            $vehicle = Vehicle::create([
                'variant_id' => $validated['variantId'],
                'vin' => $validated['vin'],
                'engine_number' => $validated['engineNumber'],
                'plate_number' => $validated['plateNumber'] ?? null,
                'plate_policy' => $platePolicy,
                'color' => $validated['color'],
                'odometer' => $validated['odometer'] ?? 0,
                'manufacture_year' => $validated['manufactureYear'],
                'price' => $validated['price'],
                'status' => 'AVAILABLE',
                'description' => $validated['description'] ?? null,
            ]);

            if (! empty($validated['photos'])) {
                foreach ($validated['photos'] as $idx => $url) {
                    VehiclePhoto::create([
                        'vehicle_id' => $vehicle->id,
                        'photo_url' => $url,
                        'is_primary' => $idx === 0,
                    ]);
                }
            }

            VehicleStatusHistory::create([
                'vehicle_id' => $vehicle->id,
                'old_status' => 'AVAILABLE',
                'new_status' => 'AVAILABLE',
                'changed_by_id' => $request->user()->id,
                'notes' => 'Unit fisik baru ditambahkan ke Showroom',
            ]);

            PublicShowroomService::invalidateCatalogCache($vehicle->id);

            return response()->json([
                'success' => true,
                'statusCode' => 201,
                'data' => $vehicle->load(['variant.model.brand', 'photos']),
            ], 201);
        });
    }

    /**
     * Update vehicle status manually (e.g. INACTIVE, AVAILABLE).
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:AVAILABLE,RESERVED,SOLD,INACTIVE',
            'notes' => 'nullable|string|max:255',
        ]);

        return DB::transaction(function () use ($id, $validated, $request) {
            $vehicle = Vehicle::lockForUpdate()->findOrFail($id);
            $oldStatus = $vehicle->status;

            $vehicle->update(['status' => $validated['status']]);

            VehicleStatusHistory::create([
                'vehicle_id' => $vehicle->id,
                'old_status' => $oldStatus,
                'new_status' => $validated['status'],
                'changed_by_id' => $request->user()->id,
                'notes' => $validated['notes'] ?? 'Pembaruan status unit kendaraan',
            ]);

            PublicShowroomService::invalidateCatalogCache($vehicle->id);

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'data' => $vehicle->load(['variant.model.brand', 'photos']),
            ]);
        });
    }

    /**
     * Add a showroom/public display photo to a vehicle.
     */
    public function addPhoto(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'photoUrl' => 'required|string',
            'caption' => 'nullable|string|max:255',
            'isPrimary' => 'nullable|boolean',
        ]);

        return DB::transaction(function () use ($id, $validated) {
            $vehicle = Vehicle::findOrFail($id);
            $isPrimary = (bool) ($validated['isPrimary'] ?? false);

            if ($isPrimary || $vehicle->photos()->count() === 0) {
                $vehicle->photos()->update(['is_primary' => false]);
                $isPrimary = true;
            }

            $photo = $vehicle->photos()->create([
                'photo_url' => $validated['photoUrl'],
                'caption' => $validated['caption'] ?? 'Foto Display Showroom',
                'is_primary' => $isPrimary,
            ]);

            PublicShowroomService::invalidateCatalogCache($vehicle->id);

            return response()->json([
                'success' => true,
                'statusCode' => 201,
                'data' => $photo,
            ], 201);
        });
    }

    /**
     * Set a specific photo as primary display photo.
     */
    public function setPrimaryPhoto(int $id, int $photoId): JsonResponse
    {
        return DB::transaction(function () use ($id, $photoId) {
            $vehicle = Vehicle::findOrFail($id);
            $photo = VehiclePhoto::where('vehicle_id', $vehicle->id)->findOrFail($photoId);

            $vehicle->photos()->update(['is_primary' => false]);
            $photo->update(['is_primary' => true]);

            PublicShowroomService::invalidateCatalogCache($vehicle->id);

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'data' => $photo,
            ]);
        });
    }

    /**
     * Delete a photo from a vehicle gallery.
     */
    public function deletePhoto(int $id, int $photoId): JsonResponse
    {
        return DB::transaction(function () use ($id, $photoId) {
            $vehicle = Vehicle::findOrFail($id);
            $photo = VehiclePhoto::where('vehicle_id', $vehicle->id)->findOrFail($photoId);
            $wasPrimary = $photo->is_primary;
            $photo->delete();

            if ($wasPrimary) {
                $nextPhoto = $vehicle->photos()->first();
                if ($nextPhoto) {
                    $nextPhoto->update(['is_primary' => true]);
                }
            }

            PublicShowroomService::invalidateCatalogCache($vehicle->id);

            return response()->json([
                'success' => true,
                'statusCode' => 200,
                'message' => 'Foto unit berhasil dihapus.',
            ]);
        });
    }
}
