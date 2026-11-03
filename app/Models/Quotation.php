<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Quotation extends Model
{
    use HasFactory;

    protected $fillable = [
        'quotation_number',
        'lead_id',
        'vehicle_id',
        'vehicle_price',
        'discount_amount',
        'estimated_trade_in',
        'net_quotation',
        'status',
        'valid_until',
        'notes',
    ];

    protected $casts = [
        'vehicle_price' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'estimated_trade_in' => 'decimal:2',
        'net_quotation' => 'decimal:2',
        'valid_until' => 'datetime',
    ];

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class, 'lead_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'vehicle_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'quotation_id');
    }
}

