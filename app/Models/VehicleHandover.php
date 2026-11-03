<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VehicleHandover extends Model
{
    use HasFactory;

    protected $table = 'vehicle_handovers';

    protected $fillable = [
        'sales_order_id',
        'vehicle_id',
        'scheduled_date',
        'actual_handover_date',
        'status',
        'checklist_document',
        'customer_sign_url',
        'notes',
    ];

    protected $casts = [
        'scheduled_date' => 'datetime',
        'actual_handover_date' => 'datetime',
    ];

    public function salesOrder(): BelongsTo
    {
        return $this->belongsTo(SalesOrder::class, 'sales_order_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'vehicle_id');
    }
}

