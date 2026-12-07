<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\VehicleModel;
use App\Models\VehicleVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MasterDataController extends Controller
{
    public function getBrands(): JsonResponse
    {
        $brands = Brand::withCount('models')->orderBy('name', 'asc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $brands,
        ]);
    }

    public function createBrand(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100|unique:brands,name',
            'country' => 'nullable|string|max:100',
            'logoUrl' => 'nullable|string|max:255',
        ]);

        $brand = Brand::create([
            'name' => $validated['name'],
            'country' => $validated['country'] ?? null,
            'logo_url' => $validated['logoUrl'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $brand,
        ], 201);
    }

    public function getModels(Request $request): JsonResponse
    {
        $query = VehicleModel::with(['brand'])->withCount('variants');

        if ($request->filled('brandId')) {
            $query->where('brand_id', $request->query('brandId'));
        }

        $models = $query->orderBy('name', 'asc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $models,
        ]);
    }

    public function createModel(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'brandId' => 'required|exists:brands,id',
            'name' => 'required|string|max:100',
            'category' => 'required|string|max:50',
        ]);

        $model = VehicleModel::create([
            'brand_id' => $validated['brandId'],
            'name' => $validated['name'],
            'category' => $validated['category'],
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $model->load('brand'),
        ], 201);
    }

    public function getVariants(Request $request): JsonResponse
    {
        $query = VehicleVariant::with(['model.brand']);

        if ($request->filled('modelId')) {
            $query->where('model_id', $request->query('modelId'));
        }

        $variants = $query->orderBy('year', 'desc')->get();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $variants,
        ]);
    }

    public function createVariant(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'modelId' => 'required|exists:vehicle_models,id',
            'name' => 'required|string|max:100',
            'year' => 'required|integer|min:1900|max:2100',
            'engineCapacity' => 'nullable|integer|min:0',
            'transmission' => 'required|in:MANUAL,AUTOMATIC,CVT,DUAL_CLUTCH',
            'fuelType' => 'required|in:PETROL,DIESEL,HYBRID,ELECTRIC',
            'seatCapacity' => 'nullable|integer|min:1',
            'basePrice' => 'required|numeric|min:0',
        ]);

        $variant = VehicleVariant::create([
            'model_id' => $validated['modelId'],
            'name' => $validated['name'],
            'year' => $validated['year'],
            'engine_capacity' => $validated['engineCapacity'] ?? null,
            'transmission' => $validated['transmission'],
            'fuel_type' => $validated['fuelType'],
            'seat_capacity' => $validated['seatCapacity'] ?? 5,
            'base_price' => $validated['basePrice'],
        ]);

        return response()->json([
            'success' => true,
            'statusCode' => 201,
            'data' => $variant->load('model.brand'),
        ], 201);
    }

    public function updateBrand(Request $request, int $id): JsonResponse
    {
        $brand = Brand::findOrFail($id);
        $validated = $request->validate([
            'name' => 'required|string|max:100|unique:brands,name,' . $brand->id,
            'country' => 'nullable|string|max:100',
            'logoUrl' => 'nullable|string|max:255',
        ]);

        $brand->update([
            'name' => $validated['name'],
            'country' => $validated['country'] ?? null,
            'logo_url' => $validated['logoUrl'] ?? null,
        ]);

        return response()->json(['success' => true, 'statusCode' => 200, 'data' => $brand]);
    }

    public function deleteBrand(int $id): JsonResponse
    {
        $brand = Brand::findOrFail($id);
        if ($brand->models()->exists()) {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Brand tidak dapat dihapus karena masih memiliki Model Seri.',
            ], 422);
        }
        $brand->delete();

        return response()->json(['success' => true, 'statusCode' => 200, 'message' => 'Brand berhasil dihapus.']);
    }

    public function updateModel(Request $request, int $id): JsonResponse
    {
        $model = VehicleModel::findOrFail($id);
        $validated = $request->validate([
            'brandId' => 'required|exists:brands,id',
            'name' => 'required|string|max:100',
            'category' => 'required|string|max:50',
        ]);

        $model->update([
            'brand_id' => $validated['brandId'],
            'name' => $validated['name'],
            'category' => $validated['category'],
        ]);

        return response()->json(['success' => true, 'statusCode' => 200, 'data' => $model->load('brand')]);
    }

    public function deleteModel(int $id): JsonResponse
    {
        $model = VehicleModel::findOrFail($id);
        if ($model->variants()->exists()) {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Model tidak dapat dihapus karena masih memiliki Varian.',
            ], 422);
        }
        $model->delete();

        return response()->json(['success' => true, 'statusCode' => 200, 'message' => 'Model berhasil dihapus.']);
    }

    public function updateVariant(Request $request, int $id): JsonResponse
    {
        $variant = VehicleVariant::findOrFail($id);
        $validated = $request->validate([
            'modelId' => 'required|exists:vehicle_models,id',
            'name' => 'required|string|max:100',
            'year' => 'required|integer|min:1900|max:2100',
            'engineCapacity' => 'nullable|integer|min:0',
            'transmission' => 'required|in:MANUAL,AUTOMATIC,CVT,DUAL_CLUTCH',
            'fuelType' => 'required|in:PETROL,DIESEL,HYBRID,ELECTRIC',
            'seatCapacity' => 'nullable|integer|min:1',
            'basePrice' => 'required|numeric|min:0',
        ]);

        $variant->update([
            'model_id' => $validated['modelId'],
            'name' => $validated['name'],
            'year' => $validated['year'],
            'engine_capacity' => $validated['engineCapacity'] ?? null,
            'transmission' => $validated['transmission'],
            'fuel_type' => $validated['fuelType'],
            'seat_capacity' => $validated['seatCapacity'] ?? 5,
            'base_price' => $validated['basePrice'],
        ]);

        return response()->json(['success' => true, 'statusCode' => 200, 'data' => $variant->load('model.brand')]);
    }

    public function deleteVariant(int $id): JsonResponse
    {
        $variant = VehicleVariant::findOrFail($id);
        $usedInVehicles = \App\Models\Vehicle::where('variant_id', $variant->id)->exists();
        $usedInProcurements = \App\Models\VehicleInboundProcurement::where('variant_id', $variant->id)->exists();
        if ($usedInVehicles || $usedInProcurements) {
            return response()->json([
                'success' => false,
                'statusCode' => 422,
                'message' => 'Varian tidak dapat dihapus karena sudah digunakan pada unit kendaraan atau pengadaan.',
            ], 422);
        }
        $variant->delete();

        return response()->json(['success' => true, 'statusCode' => 200, 'message' => 'Varian berhasil dihapus.']);
    }
}

