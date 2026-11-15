<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TradeInRecord extends Model
{
    use HasFactory;

    protected $table = 'trade_in_records';

    protected $fillable = [
        'sales_order_id',
        'inbound_procurement_id',
        'variant_id',
        'vehicle_brand',
        'vehicle_model',
        'manufacture_year',
        'odometer_reading',
        'license_plate',
        'vin',
        'engine_number',
        'color',
        'overall_condition',
        'inspection_report',
        'appraised_value',
        'status',
    ];

    protected $casts = [
        'manufacture_year' => 'integer',
        'odometer_reading' => 'integer',
        'appraised_value' => 'decimal:2',
    ];

    public function salesOrder(): BelongsTo
    {
        return $this->belongsTo(SalesOrder::class, 'sales_order_id');
    }

    public function inboundProcurement(): BelongsTo
    {
        return $this->belongsTo(VehicleInboundProcurement::class, 'inbound_procurement_id');
    }
}

