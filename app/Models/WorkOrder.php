<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WorkOrder extends Model
{
    use HasFactory;

    protected $table = 'work_orders';

    protected $fillable = [
        'order_number',
        'customer_id',
        'vehicle_id',
        'assigned_mechanic_id',
        'current_mileage',
        'customer_complaint',
        'diagnostic_result',
        'actions_taken',
        'labor_cost',
        'parts_cost',
        'total_cost',
        'status',
        'scheduled_date',
        'completed_at',
    ];

    protected $casts = [
        'current_mileage' => 'integer',
        'labor_cost' => 'decimal:2',
        'parts_cost' => 'decimal:2',
        'total_cost' => 'decimal:2',
        'scheduled_date' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'vehicle_id');
    }

    public function assignedMechanic(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_mechanic_id');
    }

    public function partsUsed(): HasMany
    {
        return $this->hasMany(WorkOrderPart::class, 'work_order_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'work_order_id');
    }
}

