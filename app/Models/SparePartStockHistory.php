<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SparePartStockHistory extends Model
{
    use HasFactory;

    public $timestamps = false;
    protected $table = 'spare_part_stock_histories';

    protected $fillable = [
        'spare_part_id',
        'type',
        'quantity_delta',
        'balance_after',
        'reference_note',
        'created_at',
    ];

    protected $casts = [
        'quantity_delta' => 'integer',
        'balance_after' => 'integer',
        'created_at' => 'datetime',
    ];

    public function sparePart(): BelongsTo
    {
        return $this->belongsTo(SparePart::class, 'spare_part_id');
    }
}

