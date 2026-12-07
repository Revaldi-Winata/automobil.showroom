<?php

namespace App\Services;

use App\Models\SalesOrder;
use App\Models\ServiceReminder;
use App\Models\Vehicle;
use App\Models\VehicleHandover;
use App\Models\Warranty;

class AfterSalesMapper
{
    public static function vehicle(?Vehicle $vehicle): ?array
    {
        if (! $vehicle) {
            return null;
        }

        $variant = $vehicle->variant;
        $model = $variant?->model;
        $brand = $model?->brand;

        return [
            'id' => $vehicle->id,
            'vin' => $vehicle->vin,
            'color' => $vehicle->color,
            'plateNumber' => $vehicle->plate_number,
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

    public static function handover(VehicleHandover $handover): array
    {
        $order = $handover->salesOrder;
        $customer = $order?->customer;

        return [
            'id' => $handover->id,
            'salesOrderId' => $handover->sales_order_id,
            'vehicleId' => $handover->vehicle_id,
            'scheduledDate' => $handover->scheduled_date?->toIso8601String(),
            'actualHandoverDate' => $handover->actual_handover_date?->toIso8601String(),
            'status' => $handover->status,
            'checklistDocument' => $handover->checklist_document,
            'customerSignUrl' => $handover->customer_sign_url,
            'notes' => $handover->notes,
            'salesOrder' => $order ? [
                'id' => $order->id,
                'orderNumber' => $order->order_number,
                'status' => $order->status,
                'customer' => $customer ? [
                    'id' => $customer->id,
                    'fullName' => $customer->full_name,
                    'phone' => $customer->phone,
                ] : null,
            ] : null,
            'vehicle' => self::vehicle($handover->vehicle),
        ];
    }

    public static function eligibleOrder(SalesOrder $order): array
    {
        $customer = $order->customer;

        return [
            'id' => $order->id,
            'orderNumber' => $order->order_number,
            'status' => $order->status,
            'vehicleId' => $order->vehicle_id,
            'customerId' => $order->customer_id,
            'customer' => $customer ? [
                'id' => $customer->id,
                'fullName' => $customer->full_name,
                'phone' => $customer->phone,
            ] : null,
            'vehicle' => self::vehicle($order->vehicle),
        ];
    }

    public static function warranty(Warranty $warranty): array
    {
        return [
            'id' => $warranty->id,
            'vehicleId' => $warranty->vehicle_id,
            'warrantyCode' => $warranty->warranty_code,
            'durationMonths' => $warranty->duration_months,
            'maxMileage' => $warranty->max_mileage,
            'startDate' => $warranty->start_date?->toIso8601String(),
            'endDate' => $warranty->end_date?->toIso8601String(),
            'status' => $warranty->status,
            'terms' => $warranty->terms,
            'vehicle' => self::vehicle($warranty->vehicle),
        ];
    }

    public static function reminder(ServiceReminder $reminder): array
    {
        $customer = $reminder->customer;

        return [
            'id' => $reminder->id,
            'customerId' => $reminder->customer_id,
            'reminderDate' => $reminder->reminder_date?->toIso8601String(),
            'serviceMileage' => $reminder->service_mileage,
            'reminderNotes' => $reminder->reminder_notes,
            'isSent' => (bool) $reminder->is_sent,
            'customer' => $customer ? [
                'id' => $customer->id,
                'fullName' => $customer->full_name,
                'phone' => $customer->phone,
            ] : null,
        ];
    }
}
