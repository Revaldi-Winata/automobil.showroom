<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class VehicleVariant extends Model
{
    use HasFactory;

    protected $table = 'vehicle_variants';

    protected $fillable = [
        'model_id',
        'name',
        'year',
        'engine_capacity',
        'transmission',
        'fuel_type',
        'seat_capacity',
        'base_price',
    ];

    protected $casts = [
        'year' => 'integer',
        'engine_capacity' => 'integer',
        'seat_capacity' => 'integer',
        'base_price' => 'decimal:2',
    ];

    public function model(): BelongsTo
    {
        return $this->belongsTo(VehicleModel::class, 'model_id');
    }

    public function vehicles(): HasMany
    {
        return $this->hasMany(Vehicle::class, 'variant_id');
    }
}

