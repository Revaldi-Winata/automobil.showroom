<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServiceReservation extends Model
{
    use HasFactory;

    protected $table = 'service_reservations';

    protected $fillable = [
        'reservation_code',
        'user_id',
        'customer_id',
        'vehicle_id',
        'service_type',
        'customer_name',
        'customer_phone',
        'vehicle_name',
        'license_plate',
        'preferred_date',
        'preferred_time',
        'complaint',
        'is_aftersales_warranty',
        'status',
        'work_order_id',
    ];

    protected $casts = [
        'preferred_date' => 'date',
        'is_aftersales_warranty' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'vehicle_id');
    }

    public function workOrder(): BelongsTo
    {
        return $this->belongsTo(WorkOrder::class, 'work_order_id');
    }
}

