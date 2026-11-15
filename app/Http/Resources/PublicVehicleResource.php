<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

class PublicVehicleResource extends JsonResource
{
    /**
     * Transform the resource into an array for public consumption.
     * Strictly omits sensitive internal data like purchase_cost, engine_number, full VIN, etc.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $brandName = $this->variant?->model?->brand?->name ?? 'AutoMobil';
        $brandLogo = $this->variant?->model?->brand?->logo_url;
        $modelName = $this->variant?->model?->name ?? '';
        $variantName = $this->variant?->name ?? '';
        $year = (int) $this->manufacture_year;
        
        $title = trim("{$brandName} {$modelName} {$variantName}");
        $slug = Str::slug("{$brandName}-{$modelName}-{$variantName}-{$year}-{$this->id}");

        $primaryPhoto = $this->photos->firstWhere('is_primary', true)?->photo_url
            ?? $this->photos->first()?->photo_url
            ?? 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80';

        // Masking VIN and Plate Number for privacy
        $maskedVin = $this->vin ? '***' . substr($this->vin, -5) : null;
        $maskedPlate = $this->plate_number ? preg_replace('/(\w{1,2})\s*\d+(\s*\w+)/', '$1 **** $2', $this->plate_number) : null;

        return [
            'id' => $this->id,
            'slug' => $slug,
            'title' => $title,
            'brand' => [
                'id' => $this->variant?->model?->brand?->id,
                'name' => $brandName,
                'logoUrl' => $brandLogo,
            ],
            'model' => $modelName,
            'variant' => $variantName,
            'category' => $this->variant?->model?->category ?? 'MPV',
            'manufactureYear' => $year,
            'color' => $this->color ?? 'Standar Pabrik',
            'odometer' => (int) $this->odometer,
            'price' => (float) $this->price,
            'transmission' => $this->variant?->transmission ?? 'Automatic',
            'fuelType' => $this->variant?->fuel_type ?? 'Bensin',
            'engineCapacity' => (int) ($this->variant?->engine_capacity ?? 1987),
            'seatCapacity' => (int) ($this->variant?->seat_capacity ?? 7),
            'conditionType' => $this->condition_type ?? ($this->odometer < 100 ? 'BRAND_NEW' : 'CERTIFIED_PRE_OWNED'),
            'status' => $this->status ?? 'AVAILABLE',
            'platePolicy' => $this->plate_policy ?? 'EVEN',
            'maskedVin' => $maskedVin,
            'maskedPlate' => $maskedPlate,
            'primaryPhoto' => $primaryPhoto,
            'location' => $this->yard_slot_location ?? 'Showroom Utama',
            'description' => $this->description ?? '',
        ];
    }
}

