<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SparePart extends Model
{
    use HasFactory;

    protected $table = 'spare_parts';

    protected $fillable = [
        'part_number',
        'name',
        'category_id',
        'stock_quantity',
        'min_stock_threshold',
        'unit_price',
        'unit_of_measure',
    ];

    protected $casts = [
        'stock_quantity' => 'integer',
        'min_stock_threshold' => 'integer',
        'unit_price' => 'decimal:2',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(SparePartCategory::class, 'category_id');
    }

    public function workOrderParts(): HasMany
    {
        return $this->hasMany(WorkOrderPart::class, 'spare_part_id');
    }

    public function stockHistories(): HasMany
    {
        return $this->hasMany(SparePartStockHistory::class, 'spare_part_id');
    }

    public function scopeLowStock($query)
    {
        return $query->whereColumn('stock_quantity', '<=', 'min_stock_threshold');
    }
}

