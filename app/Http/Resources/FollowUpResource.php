<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FollowUpResource extends JsonResource
{
    private function formatInterestedVehicle($vehicle): ?array
    {
        if (! $vehicle) {
            return null;
        }

        $variant = $vehicle->relationLoaded('variant') ? $vehicle->variant : null;
        $model = ($variant && $variant->relationLoaded('model')) ? $variant->model : null;
        $brand = ($model && $model->relationLoaded('brand')) ? $model->brand : null;

        return [
            'id' => $vehicle->id,
            'manufactureYear' => $vehicle->manufacture_year,
            'variant' => $variant ? [
                'id' => $variant->id,
                'name' => $variant->name,
                'model' => $model ? [
                    'id' => $model->id,
                    'name' => $model->name,
                    'brand' => $brand ? [
                        'id' => $brand->id,
                        'name' => $brand->name,
                    ] : null,
                ] : null,
            ] : null,
        ];
    }

    public function toArray(Request $request): array
    {
        $salesStaff = $this->relationLoaded('salesStaff') ? $this->salesStaff : null;
        $lead = $this->relationLoaded('lead') ? $this->lead : null;
        $customer = ($lead && $lead->relationLoaded('customer')) ? $lead->customer : null;
        $interestedVehicle = ($lead && $lead->relationLoaded('interestedVehicle')) ? $lead->interestedVehicle : null;

        return [
            'id' => $this->id,
            'leadId' => $this->lead_id,
            'salesStaffId' => $this->sales_staff_id,
            'method' => $this->method,
            'scheduledDate' => $this->scheduled_date?->toIso8601String(),
            'actualDate' => $this->actual_date?->toIso8601String(),
            'notes' => $this->notes,
            'outcomeStatus' => $this->outcome_status,
            'isCompleted' => (bool) $this->is_completed,
            'createdAt' => $this->created_at?->toIso8601String(),
            'salesStaff' => $salesStaff ? [
                'id' => $salesStaff->id,
                'fullName' => $salesStaff->full_name,
                'email' => $salesStaff->email,
            ] : null,
            'lead' => $lead ? [
                'id' => $lead->id,
                'status' => $lead->status,
                'customer' => $customer ? [
                    'id' => $customer->id,
                    'fullName' => $customer->full_name,
                    'phone' => $customer->phone,
                ] : null,
                'interestedVehicle' => $this->formatInterestedVehicle($interestedVehicle),
            ] : null,
        ];
    }
}
