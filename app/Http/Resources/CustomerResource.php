<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerResource extends JsonResource
{
    private function formatVehicleSummary($vehicle): ?array
    {
        if (! $vehicle) {
            return null;
        }

        return [
            'id' => $vehicle->id,
            'year' => $vehicle->manufacture_year,
            'color' => $vehicle->color,
            'variant' => $vehicle->relationLoaded('variant') && $vehicle->variant ? [
                'id' => $vehicle->variant->id,
                'name' => $vehicle->variant->name,
                'model' => $vehicle->variant->relationLoaded('model') && $vehicle->variant->model ? [
                    'id' => $vehicle->variant->model->id,
                    'name' => $vehicle->variant->model->name,
                    'brand' => $vehicle->variant->model->relationLoaded('brand') && $vehicle->variant->model->brand ? [
                        'id' => $vehicle->variant->model->brand->id,
                        'name' => $vehicle->variant->model->brand->name,
                    ] : null,
                ] : null,
            ] : null,
        ];
    }

    public function toArray(Request $request): array
    {
        $data = [
            'id' => $this->id,
            'userId' => $this->user_id,
            'fullName' => $this->full_name,
            'phone' => $this->phone,
            'email' => $this->email,
            'address' => $this->address,
            'city' => $this->city,
            'occupation' => $this->occupation,
            'classification' => $this->classification ?? 'INDIVIDUAL_REGULAR',
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
        ];

        if (
            isset($this->leads_count)
            || isset($this->bookings_count)
            || isset($this->sales_orders_count)
            || isset($this->work_orders_count)
            || isset($this->wishlists_count)
        ) {
            $data['_count'] = [
                'leads' => (int) ($this->leads_count ?? 0),
                'bookings' => (int) ($this->bookings_count ?? 0),
                'salesOrders' => (int) ($this->sales_orders_count ?? 0),
                'workOrders' => (int) ($this->work_orders_count ?? 0),
                'wishlists' => (int) ($this->wishlists_count ?? 0),
            ];
        }

        if ($this->relationLoaded('leads')) {
            $data['leads'] = $this->leads->map(fn ($lead) => [
                'id' => $lead->id,
                'leadCode' => $lead->lead_code,
                'status' => $lead->status,
                'source' => $lead->source,
                'notes' => $lead->notes,
                'createdAt' => $lead->created_at?->toIso8601String(),
                'interestedVehicle' => $lead->relationLoaded('interestedVehicle')
                    ? $this->formatVehicleSummary($lead->interestedVehicle)
                    : null,
            ])->values()->all();
        }

        if ($this->relationLoaded('testDrives')) {
            $data['testDrives'] = $this->testDrives->map(fn ($td) => [
                'id' => $td->id,
                'scheduledDate' => $td->scheduled_date?->toIso8601String() ?? $td->scheduled_date,
                'status' => $td->status,
                'vehicle' => $td->relationLoaded('vehicle')
                    ? $this->formatVehicleSummary($td->vehicle)
                    : null,
            ])->values()->all();
        }

        if ($this->relationLoaded('bookings')) {
            $data['bookings'] = $this->bookings->map(fn ($booking) => [
                'id' => $booking->id,
                'bookingNumber' => $booking->booking_number,
                'status' => $booking->status,
                'createdAt' => $booking->created_at?->toIso8601String(),
                'vehicle' => $booking->relationLoaded('vehicle')
                    ? $this->formatVehicleSummary($booking->vehicle)
                    : null,
            ])->values()->all();
        }

        if ($this->relationLoaded('salesOrders')) {
            $data['salesOrders'] = $this->salesOrders->map(fn ($order) => [
                'id' => $order->id,
                'spkNumber' => $order->order_number,
                'status' => $order->status,
                'finalPrice' => $order->total_order_price !== null ? (float) $order->total_order_price : 0,
                'createdAt' => $order->created_at?->toIso8601String(),
                'vehicle' => $order->relationLoaded('vehicle')
                    ? $this->formatVehicleSummary($order->vehicle)
                    : null,
            ])->values()->all();
        }

        if ($this->relationLoaded('workOrders')) {
            $data['workOrders'] = $this->workOrders->map(fn ($wo) => [
                'id' => $wo->id,
                'workOrderNumber' => $wo->order_number,
                'status' => $wo->status,
                'serviceType' => $wo->service_type,
                'createdAt' => $wo->created_at?->toIso8601String(),
                'vehicle' => $wo->relationLoaded('vehicle')
                    ? $this->formatVehicleSummary($wo->vehicle)
                    : null,
            ])->values()->all();
        }

        if ($this->relationLoaded('wishlists')) {
            $data['wishlists'] = CustomerWishlistResource::collection($this->wishlists)->resolve();
        }

        return $data;
    }
}
