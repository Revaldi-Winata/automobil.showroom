<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FollowUp extends Model
{
    use HasFactory;

    protected $table = 'follow_ups';

    protected $fillable = [
        'lead_id',
        'sales_staff_id',
        'method',
        'scheduled_date',
        'actual_date',
        'notes',
        'outcome_status',
        'is_completed',
    ];

    protected $casts = [
        'scheduled_date' => 'datetime',
        'actual_date' => 'datetime',
        'is_completed' => 'boolean',
    ];

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class, 'lead_id');
    }

    public function salesStaff(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sales_staff_id');
    }
}

