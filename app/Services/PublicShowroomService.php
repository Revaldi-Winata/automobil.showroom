<?php

namespace App\Services;

use App\Models\Brand;
use App\Models\Vehicle;
use App\Models\VehicleModel;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class PublicShowroomService
{
    /**
     * Dapatkan versi cache saat ini untuk invalidasi atomik O(1).
     */
    protected function getVersion(): int
    {
        return (int) Cache::get('showroom:catalog:version', 1);
    }

    /**
     * Invalidasi cache katalog dan detail kendaraan publik secara atomik.
     */
    public static function invalidateCatalogCache(?int $vehicleId = null): void
    {
        $current = (int) Cache::get('showroom:catalog:version', 1);
        Cache::forever('showroom:catalog:version', $current + 1);
        if ($vehicleId) {
            Cache::forget("showroom:vehicle:{$vehicleId}");
        }
    }

    /**
     * Mengambil daftar kendaraan publik dengan filter multi-faset dan caching.
     */
    public function getCatalog(array $filters = [], int $perPage = 12): LengthAwarePaginator
    {
        $version = $this->getVersion();
        $cacheKey = 'showroom:catalog:v' . $version . ':' . md5(json_encode($filters) . "_p_{$perPage}");

        return Cache::remember($cacheKey, 600, function () use ($filters, $perPage) {
            $query = Vehicle::query()
                ->where('status', 'AVAILABLE')
                ->with([
                    'variant.model.brand',
                    'photos' => function ($q) {
                        $q->orderByDesc('is_primary');
                    },
                ]);

            $this->applyFilters($query, $filters);
            $this->applySorting($query, $filters['sort'] ?? 'latest');

            return $query->paginate($perPage);
        });
    }

    /**
     * Mengambil rincian kendaraan publik berdasarkan ID atau Slug.
     */
    public function getVehicleDetail(string|int $slugOrId): ?Vehicle
    {
        $id = is_numeric($slugOrId) ? (int) $slugOrId : (int) substr(strrchr($slugOrId, '-'), 1);

        if (! $id) {
            $id = (int) $slugOrId;
        }

        $cacheKey = "showroom:vehicle:{$id}";

        return Cache::remember($cacheKey, 1800, function () use ($id) {
            return Vehicle::where('status', 'AVAILABLE')
                ->where('id', $id)
                ->with([
                    'variant.model.brand',
                    'photos',
                    'warranties',
                    'inboundProcurement.inspectionOrder.inspector',
                    'inboundProcurement.inspectionOrder.items',
                ])
                ->first();
        });
    }

    /**
     * Mengambil metadata opsi filter untuk sidebar katalog showroom.
     */
    public function getFilterMetadata(): array
    {
        $version = $this->getVersion();
        $cacheKey = "showroom:filters:v{$version}";

        return Cache::remember($cacheKey, 3600, function () {
            // Hitung unit aktif per merek
            $brands = Brand::select(['id', 'name', 'logo_url'])
                ->whereHas('models.variants.vehicles', function ($q) {
                    $q->where('status', 'AVAILABLE');
                })
                ->withCount(['models as available_vehicles_count' => function ($q) {
                    $q->whereHas('variants.vehicles', function ($vq) {
                        $vq->where('status', 'AVAILABLE');
                    });
                }])
                ->orderBy('name')
                ->get();

            // Kategori tipe bodi
            $categories = VehicleModel::whereHas('variants.vehicles', function ($q) {
                    $q->where('status', 'AVAILABLE');
                })
                ->select('category')
                ->distinct()
                ->pluck('category')
                ->filter()
                ->values();

            // Rentang harga aktual
            $priceStats = Vehicle::where('status', 'AVAILABLE')
                ->selectRaw('MIN(price) as min_price, MAX(price) as max_price')
                ->first();

            return [
                'brands' => $brands,
                'categories' => $categories->isNotEmpty() ? $categories : ['SUV', 'MPV', 'Sedan', 'Hatchback', 'EV / Hybrid', 'Commercial'],
                'transmissions' => ['Automatic', 'Manual', 'CVT', 'e-CVT'],
                'fuelTypes' => ['Bensin', 'Diesel', 'Hybrid', 'Electric'],
                'conditionTypes' => [
                    ['value' => 'ALL', 'label' => 'Semua Kondisi'],
                    ['value' => 'BRAND_NEW', 'label' => 'Unit Baru (ATPM)'],
                    ['value' => 'CERTIFIED_PRE_OWNED', 'label' => 'Bekas Bersertifikasi 160-Titik'],
                ],
                'priceRange' => [
                    'min' => (float) ($priceStats->min_price ?? 150000000),
                    'max' => (float) ($priceStats->max_price ?? 2500000000),
                ],
                'yearRange' => [
                    'min' => (int) (Vehicle::where('status', 'AVAILABLE')->min('manufacture_year') ?? 2018),
                    'max' => (int) (Vehicle::where('status', 'AVAILABLE')->max('manufacture_year') ?? (int) date('Y')),
                ],
            ];
        });
    }

    /**
     * Mengambil kendaraan unggulan untuk landing page showroom.
     */
    public function getFeaturedVehicles(int $limit = 6): Collection
    {
        $version = $this->getVersion();
        $cacheKey = "showroom:featured:v{$version}:{$limit}";

        return Cache::remember($cacheKey, 900, function () use ($limit) {
            return Vehicle::where('status', 'AVAILABLE')
                ->with([
                    'variant.model.brand',
                    'photos' => function ($q) {
                        $q->orderByDesc('is_primary');
                    },
                ])
                ->orderByDesc('manufacture_year')
                ->orderByDesc('id')
                ->limit($limit)
                ->get();
        });
    }

    /**
     * Terapkan query filter faset.
     */
    protected function applyFilters(Builder $query, array $filters): void
    {
        // Filter Kata Kunci Pencarian Bebas
        if (! empty($filters['q'])) {
            $search = trim($filters['q']);
            $query->where(function ($q) use ($search) {
                $q->whereHas('variant.model.brand', function ($bq) use ($search) {
                    $bq->where('name', 'like', "%{$search}%");
                })->orWhereHas('variant.model', function ($mq) use ($search) {
                    $mq->where('name', 'like', "%{$search}%");
                })->orWhereHas('variant', function ($vq) use ($search) {
                    $vq->where('name', 'like', "%{$search}%");
                })->orWhere('color', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        // Filter Merek
        if (! empty($filters['brand'])) {
            $brand = $filters['brand'];
            $query->whereHas('variant.model.brand', function ($q) use ($brand) {
                if (is_numeric($brand)) {
                    $q->where('id', $brand);
                } else {
                    $q->where('name', $brand);
                }
            });
        }

        // Filter Model
        if (! empty($filters['model'])) {
            $model = $filters['model'];
            $query->whereHas('variant.model', function ($q) use ($model) {
                $q->where('name', 'like', "%{$model}%");
            });
        }

        // Filter Kategori Bodi (SUV, MPV, Sedan, dll)
        if (! empty($filters['category']) && $filters['category'] !== 'ALL') {
            $category = $filters['category'];
            $query->whereHas('variant.model', function ($q) use ($category) {
                $q->where('category', $category);
            });
        }

        // Filter Rentang Harga
        if (! empty($filters['price_min'])) {
            $query->where('price', '>=', (float) $filters['price_min']);
        }
        if (! empty($filters['price_max'])) {
            $query->where('price', '<=', (float) $filters['price_max']);
        }

        // Filter Rentang Tahun Pembuatan
        if (! empty($filters['year_min'])) {
            $query->where('manufacture_year', '>=', (int) $filters['year_min']);
        }
        if (! empty($filters['year_max'])) {
            $query->where('manufacture_year', '<=', (int) $filters['year_max']);
        }

        // Filter Transmisi
        if (! empty($filters['transmission'])) {
            $transmission = $filters['transmission'];
            $query->whereHas('variant', function ($q) use ($transmission) {
                $q->where('transmission', 'like', "%{$transmission}%");
            });
        }

        // Filter Bahan Bakar (EV, Hybrid, Bensin, Diesel)
        if (! empty($filters['fuel_type'])) {
            $fuelType = $filters['fuel_type'];
            $query->whereHas('variant', function ($q) use ($fuelType) {
                $q->where('fuel_type', 'like', "%{$fuelType}%");
            });
        }

        // Filter Kondisi (Baru vs Bekas Bersertifikat)
        if (! empty($filters['condition_type']) && $filters['condition_type'] !== 'ALL') {
            $conditionType = $filters['condition_type'];
            $query->where('condition_type', $conditionType);
        }

        // Filter Kebijakan Plat Ganjil / Genap
        if (! empty($filters['plate_policy']) && in_array(strtoupper($filters['plate_policy']), ['ODD', 'EVEN'])) {
            $query->where('plate_policy', strtoupper($filters['plate_policy']));
        }
    }

    /**
     * Terapkan pengurutan katalog.
     */
    protected function applySorting(Builder $query, string $sort): void
    {
        switch ($sort) {
            case 'price_asc':
                $query->orderBy('price', 'asc');
                break;
            case 'price_desc':
                $query->orderBy('price', 'desc');
                break;
            case 'year_desc':
                $query->orderByDesc('manufacture_year');
                break;
            case 'year_asc':
                $query->orderBy('manufacture_year', 'asc');
                break;
            case 'odometer_asc':
                $query->orderBy('odometer', 'asc');
                break;
            case 'latest':
            default:
                $query->orderByDesc('id');
                break;
        }
    }
}
