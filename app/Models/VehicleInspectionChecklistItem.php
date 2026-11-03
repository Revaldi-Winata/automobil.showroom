<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VehicleInspectionChecklistItem extends Model
{
    use HasFactory;

    protected $table = 'vehicle_inspection_checklist_items';

    protected $fillable = [
        'order_id',
        'category',
        'title',
        'result',
        'defect_notes',
        'defect_photo_url',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(VehicleInspectionOrder::class, 'order_id');
    }
}

