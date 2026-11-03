<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomerWishlist extends Model
{
    use HasFactory;

    protected $table = 'customer_wishlists';

    protected $fillable = [
        'customer_id',
        'desired_brand_id',
        'desired_model_id',
        'desired_year_min',
        'desired_year_max',
        'desired_color',
        'desired_transmission',
        'max_budget',
        'is_matched',
        'matched_vehicle_id',
        'notes',
    ];

    protected $casts = [
        'desired_year_min' => 'integer',
        'desired_year_max' => 'integer',
        'max_budget' => 'decimal:2',
        'is_matched' => 'boolean',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function desiredBrand(): BelongsTo
    {
        return $this->belongsTo(Brand::class, 'desired_brand_id');
    }

    public function desiredModel(): BelongsTo
    {
        return $this->belongsTo(VehicleModel::class, 'desired_model_id');
    }

    public function matchedVehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'matched_vehicle_id');
    }
}

