<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Vehicle extends Model
{
    use HasFactory;

    protected $fillable = [
        'variant_id',
        'vin',
        'engine_number',
        'plate_number',
        'color',
        'odometer',
        'manufacture_year',
        'price',
        'status',
        'description',
        'is_trade_in_stock',
        'ownership_type',
        'condition_type',
        'bpkb_status',
        'stnk_status',
        'tax_annual_expiry_date',
        'tax_five_year_expiry_year',
        'plate_policy',
        'yard_slot_location',
        'purchase_cost',
    ];

    protected $casts = [
        'odometer' => 'integer',
        'manufacture_year' => 'integer',
        'price' => 'decimal:2',
        'purchase_cost' => 'decimal:2',
        'is_trade_in_stock' => 'boolean',
        'tax_annual_expiry_date' => 'datetime',
    ];

    protected $hidden = [
        'purchase_cost',
    ];

    public function variant(): BelongsTo
    {
        return $this->belongsTo(VehicleVariant::class, 'variant_id');
    }

    public function photos(): HasMany
    {
        return $this->hasMany(VehiclePhoto::class, 'vehicle_id');
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(VehicleStatusHistory::class, 'vehicle_id');
    }

    public function testDrives(): HasMany
    {
        return $this->hasMany(TestDrive::class, 'vehicle_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'vehicle_id');
    }

    public function salesOrders(): HasMany
    {
        return $this->hasMany(SalesOrder::class, 'vehicle_id');
    }

    public function handovers(): HasMany
    {
        return $this->hasMany(VehicleHandover::class, 'vehicle_id');
    }

    public function warranties(): HasMany
    {
        return $this->hasMany(Warranty::class, 'vehicle_id');
    }

    public function workOrders(): HasMany
    {
        return $this->hasMany(WorkOrder::class, 'vehicle_id');
    }

    public function inboundProcurement(): HasOne
    {
        return $this->hasOne(VehicleInboundProcurement::class, 'created_vehicle_id');
    }

    public function consignmentContract(): HasOne
    {
        return $this->hasOne(ConsignmentContract::class, 'vehicle_id');
    }

    public function scopeAvailable($query)
    {
        return $query->where('status', 'AVAILABLE');
    }
}

