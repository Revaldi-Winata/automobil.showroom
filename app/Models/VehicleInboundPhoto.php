<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VehicleInboundPhoto extends Model
{
    use HasFactory;

    public $timestamps = false;
    protected $table = 'vehicle_inbound_photos';

    protected $fillable = [
        'procurement_id',
        'photo_url',
        'file_name',
        'file_size',
        'mime_type',
        'is_primary',
        'photo_angle',
        'uploaded_by_id',
        'created_at',
    ];

    protected $casts = [
        'file_size' => 'integer',
        'is_primary' => 'boolean',
        'created_at' => 'datetime',
    ];

    public function procurement(): BelongsTo
    {
        return $this->belongsTo(VehicleInboundProcurement::class, 'procurement_id');
    }

    public function uploadedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by_id');
    }
}

