<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Payment extends Model
{
    use HasFactory;

    protected $fillable = [
        'payment_number',
        'transaction_category',
        'sales_order_id',
        'work_order_id',
        'spare_part_sale_id',
        'amount',
        'cash_received',
        'change_amount',
        'payment_type',
        'payment_method',
        'reference_proof',
        'status',
        'paid_at',
        'verified_by_id',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'cash_received' => 'decimal:2',
        'change_amount' => 'decimal:2',
        'paid_at' => 'datetime',
    ];

    public function salesOrder(): BelongsTo
    {
        return $this->belongsTo(SalesOrder::class, 'sales_order_id');
    }

    public function workOrder(): BelongsTo
    {
        return $this->belongsTo(WorkOrder::class, 'work_order_id');
    }

    public function sparePartSale(): BelongsTo
    {
        return $this->belongsTo(SparePartSale::class, 'spare_part_sale_id');
    }

    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by_id');
    }

    public function refund(): HasOne
    {
        return $this->hasOne(Refund::class, 'payment_id');
    }
}

