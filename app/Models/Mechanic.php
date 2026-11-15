<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Mechanic extends Model
{
    use HasFactory;

    protected $table = 'mechanics';

    protected $fillable = [
        'name',
        'code',
        'phone',
        'specialization',
        'status',
        'notes',
        'kpi_points',
        'completed_jobs_count',
        'performance_rating',
    ];

    protected $casts = [
        'kpi_points' => 'integer',
        'completed_jobs_count' => 'integer',
        'performance_rating' => 'float',
    ];

    public function workOrders(): HasMany
    {
        return $this->hasMany(WorkOrder::class, 'mechanic_id');
    }

    public function assignedWorkOrders(): BelongsToMany
    {
        return $this->belongsToMany(WorkOrder::class, 'work_order_mechanics')->withTimestamps();
    }

    public function activeWorkOrders(): HasMany
    {
        return $this->hasMany(WorkOrder::class, 'mechanic_id')
            ->whereIn('status', [
                'TICKET_REGISTERED',
                'VEHICLE_IN_PIT',
                'INSPECTION_DIAGNOSING',
                'WAITING_PAYMENT_APPROVAL',
                'PAID_READY_TO_EXECUTE',
                'IN_PROGRESS',
                'REQUESTED',
            ]);
    }

    public function evaluations(): HasMany
    {
        return $this->hasMany(MechanicEvaluation::class, 'mechanic_id')->orderBy('created_at', 'desc');
    }

    public function scopeAvailable($query)
    {
        return $query->where('status', 'AVAILABLE');
    }
}
