<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TestDrive extends Model
{
    use HasFactory;

    protected $table = 'test_drives';

    protected $fillable = [
        'customer_id',
        'vehicle_id',
        'assigned_sales_id',
        'claimed_by_id',
        'claimed_at',
        'scheduled_date',
        'status',
        'booking_source',
        'driver_license_no',
        'start_odometer',
        'end_odometer',
        'pre_inspection_notes',
        'post_condition_status',
        'incident_notes',
        'customer_feedback',
        'sales_notes',
        'completed_at',
        'has_conflict_alert',
    ];

    protected $casts = [
        'scheduled_date' => 'datetime',
        'completed_at' => 'datetime',
        'claimed_at' => 'datetime',
        'start_odometer' => 'integer',
        'end_odometer' => 'integer',
        'has_conflict_alert' => 'boolean',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'vehicle_id');
    }

    public function assignedSales(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_sales_id');
    }

    public function claimedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'claimed_by_id');
    }
}

