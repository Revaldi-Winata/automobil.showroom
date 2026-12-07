<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerWishlistResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'customerId' => $this->customer_id,
            'desiredBrandId' => $this->desired_brand_id,
            'desiredModelId' => $this->desired_model_id,
            'desiredYearMin' => $this->desired_year_min,
            'desiredYearMax' => $this->desired_year_max,
            'desiredColor' => $this->desired_color,
            'desiredTransmission' => $this->desired_transmission,
            'maxBudget' => $this->max_budget !== null ? (float) $this->max_budget : null,
            'isMatched' => (bool) $this->is_matched,
            'matchedVehicleId' => $this->matched_vehicle_id,
            'notes' => $this->notes,
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
            'desiredBrand' => $this->whenLoaded('desiredBrand', fn () => $this->desiredBrand ? [
                'id' => $this->desiredBrand->id,
                'name' => $this->desiredBrand->name,
            ] : null),
            'desiredModel' => $this->whenLoaded('desiredModel', fn () => $this->desiredModel ? [
                'id' => $this->desiredModel->id,
                'name' => $this->desiredModel->name,
            ] : null),
            'matchedVehicle' => $this->whenLoaded('matchedVehicle', function () {
                if (! $this->matchedVehicle) {
                    return null;
                }

                $v = $this->matchedVehicle;
                $data = [
                    'id' => $v->id,
                    'year' => $v->manufacture_year,
                    'color' => $v->color,
                    'sellingPrice' => $v->price !== null ? (float) $v->price : null,
                ];

                if ($v->relationLoaded('variant') && $v->variant) {
                    $data['variant'] = [
                        'id' => $v->variant->id,
                        'name' => $v->variant->name,
                        'model' => $v->variant->relationLoaded('model') && $v->variant->model ? [
                            'id' => $v->variant->model->id,
                            'name' => $v->variant->model->name,
                            'brand' => $v->variant->model->relationLoaded('brand') && $v->variant->model->brand ? [
                                'id' => $v->variant->model->brand->id,
                                'name' => $v->variant->model->brand->name,
                            ] : null,
                        ] : null,
                    ];
                }

                return $data;
            }),
        ];
    }
}
