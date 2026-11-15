<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicVehicleDetailResource;
use App\Http\Resources\PublicVehicleResource;
use App\Services\PublicShowroomService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicCatalogController extends Controller
{
    public function __construct(
        protected PublicShowroomService $showroomService
    ) {}

    /**
     * Mengambil daftar katalog kendaraan publik dengan filter & paginasi.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = min(48, max(6, (int) $request->query('limit', 12)));
        $filters = $request->only([
            'q', 'brand', 'model', 'category', 'price_min', 'price_max',
            'year_min', 'year_max', 'transmission', 'fuel_type', 'condition_type',
            'plate_policy', 'sort',
        ]);

        $paginator = $this->showroomService->getCatalog($filters, $perPage);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => [
                'items' => PublicVehicleResource::collection($paginator->items()),
                'meta' => [
                    'currentPage' => $paginator->currentPage(),
                    'lastPage' => $paginator->lastPage(),
                    'perPage' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'hasMorePages' => $paginator->hasMorePages(),
                ],
            ],
        ]);
    }

    /**
     * Mengambil rincian kendaraan publik berdasarkan ID atau Slug terstruktur.
     */
    public function show(string $slugOrId): JsonResponse
    {
        $vehicle = $this->showroomService->getVehicleDetail($slugOrId);

        if (! $vehicle) {
            return response()->json([
                'success' => false,
                'statusCode' => 404,
                'message' => 'Unit kendaraan tidak ditemukan atau sudah tidak tersedia di showroom.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => new PublicVehicleDetailResource($vehicle),
        ]);
    }

    /**
     * Mengambil metadata faset filter untuk dropdown & slider UI.
     */
    public function filterMetadata(): JsonResponse
    {
        $metadata = $this->showroomService->getFilterMetadata();

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => $metadata,
        ]);
    }

    /**
     * Mengambil unit unggulan (featured showcase) untuk beranda showroom.
     */
    public function featured(Request $request): JsonResponse
    {
        $limit = min(12, max(3, (int) $request->query('limit', 6)));
        $featured = $this->showroomService->getFeaturedVehicles($limit);

        return response()->json([
            'success' => true,
            'statusCode' => 200,
            'data' => PublicVehicleResource::collection($featured),
        ]);
    }
}

