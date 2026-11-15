<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ConsignmentContract extends Model
{
    use HasFactory;

    protected $table = 'consignment_contracts';

    protected $fillable = [
        'procurement_id',
        'vehicle_id',
        'consignor_name',
        'consignor_phone',
        'consignor_id_number',
        'consignor_bank_account',
        'agreed_owner_payout',
        'commission_type',
        'commission_value',
        'contract_start_date',
        'contract_end_date',
        'status',
    ];

    protected $casts = [
        'agreed_owner_payout' => 'decimal:2',
        'commission_value' => 'decimal:2',
        'contract_start_date' => 'date',
        'contract_end_date' => 'date',
    ];

    public function procurement(): BelongsTo
    {
        return $this->belongsTo(VehicleInboundProcurement::class, 'procurement_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'vehicle_id');
    }
}

