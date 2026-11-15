<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class SparePartSale extends Model
{
    use HasFactory;

    protected $table = 'spare_part_sales';

    protected $fillable = [
        'receipt_number',
        'buyer_name',
        'buyer_phone',
        'cashier_id',
        'total_amount',
        'payment_status',
        'notes',
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(SparePartSaleItem::class, 'spare_part_sale_id');
    }

    public function cashier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cashier_id');
    }

    public function payment(): HasOne
    {
        return $this->hasOne(Payment::class, 'spare_part_sale_id');
    }
}

