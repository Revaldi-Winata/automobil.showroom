<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MechanicEvaluation extends Model
{
    use HasFactory;

    protected $table = 'mechanic_evaluations';

    protected $fillable = [
        'mechanic_id',
        'recorded_by_id',
        'work_order_id',
        'type',
        'points_delta',
        'title',
        'description',
        'incident_date',
    ];

    protected $casts = [
        'points_delta' => 'integer',
        'incident_date' => 'date',
    ];

    public function mechanic(): BelongsTo
    {
        return $this->belongsTo(Mechanic::class, 'mechanic_id');
    }

    public function recordedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by_id');
    }

    public function workOrder(): BelongsTo
    {
        return $this->belongsTo(WorkOrder::class, 'work_order_id');
    }
}

