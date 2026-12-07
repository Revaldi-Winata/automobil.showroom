<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FinancingApplication extends Model
{
    use HasFactory;

    protected $table = 'financing_applications';

    protected $fillable = [
        'sales_order_id',
        'leasing_provider_id',
        'leasing_provider_name',
        'down_payment',
        'financed_amount',
        'tenor_months',
        'annual_interest_rate',
        'estimated_monthly_cost',
        'status',
        'approval_notes',
    ];

    protected $casts = [
        'down_payment' => 'decimal:2',
        'financed_amount' => 'decimal:2',
        'tenor_months' => 'integer',
        'annual_interest_rate' => 'decimal:2',
        'estimated_monthly_cost' => 'decimal:2',
    ];

    public function salesOrder(): BelongsTo
    {
        return $this->belongsTo(SalesOrder::class, 'sales_order_id');
    }

    public function leasingProvider(): BelongsTo
    {
        return $this->belongsTo(LeasingProvider::class, 'leasing_provider_id');
    }
}

