<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Lead extends Model
{
    use HasFactory;

    protected $fillable = [
        'lead_code',
        'customer_id',
        'assigned_sales_id',
        'interested_vehicle_id',
        'source',
        'status',
        'priority_score',
        'budget_range',
        'notes',
        'lost_reason',
        'lost_reason_details',
        'lost_at',
    ];

    protected $casts = [
        'priority_score' => 'integer',
        'budget_range' => 'decimal:2',
        'lost_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function assignedSales(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_sales_id');
    }

    public function interestedVehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'interested_vehicle_id');
    }

    public function inquiries(): HasMany
    {
        return $this->hasMany(Inquiry::class, 'lead_id');
    }

    public function followUps(): HasMany
    {
        return $this->hasMany(FollowUp::class, 'lead_id');
    }

    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class, 'lead_id');
    }
}

