<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VehicleAdministrativeAudit extends Model
{
    use HasFactory;

    public $timestamps = false;
    protected $table = 'vehicle_administrative_audits';

    protected $fillable = [
        'procurement_id',
        'check_stage',
        'result',
        'verified_by_id',
        'notes',
        'document_urls',
        'checked_at',
    ];

    protected $casts = [
        'checked_at' => 'datetime',
    ];

    public function procurement(): BelongsTo
    {
        return $this->belongsTo(VehicleInboundProcurement::class, 'procurement_id');
    }

    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by_id');
    }
}

