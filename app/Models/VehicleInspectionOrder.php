<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class VehicleInspectionOrder extends Model
{
    use HasFactory;

    protected $table = 'vehicle_inspection_orders';

    protected $fillable = [
        'procurement_id',
        'inspector_id',
        'started_at',
        'completed_at',
        'overall_grade',
        'is_accident_free',
        'is_flood_free',
        'general_notes',
    ];

    protected $casts = [
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
        'is_accident_free' => 'boolean',
        'is_flood_free' => 'boolean',
    ];

    public function procurement(): BelongsTo
    {
        return $this->belongsTo(VehicleInboundProcurement::class, 'procurement_id');
    }

    public function inspector(): BelongsTo
    {
        return $this->belongsTo(User::class, 'inspector_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(VehicleInspectionChecklistItem::class, 'order_id');
    }
}

