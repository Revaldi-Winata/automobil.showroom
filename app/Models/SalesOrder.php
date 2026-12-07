<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class SalesOrder extends Model
{
    use HasFactory;

    protected $table = 'sales_orders';

    protected $fillable = [
        'order_number',
        'customer_id',
        'vehicle_id',
        'sales_id',
        'booking_id',
        'vehicle_price',
        'discount_applied',
        'trade_in_allowance',
        'booking_fee_credit',
        'additional_costs',
        'total_order_price',
        'total_paid_amount',
        'outstanding_balance',
        'status',
        'order_date',
        'channel_source',
        'online_sales_id',
        'offline_sales_id',
        'commission_rate',
        'commission_total',
        'commission_online_percent',
        'commission_offline_percent',
        'commission_online_amount',
        'commission_offline_amount',
        'commission_status',
    ];

    protected $casts = [
        'vehicle_price' => 'decimal:2',
        'discount_applied' => 'decimal:2',
        'trade_in_allowance' => 'decimal:2',
        'booking_fee_credit' => 'decimal:2',
        'additional_costs' => 'decimal:2',
        'total_order_price' => 'decimal:2',
        'total_paid_amount' => 'decimal:2',
        'outstanding_balance' => 'decimal:2',
        'commission_rate' => 'decimal:2',
        'commission_total' => 'decimal:2',
        'commission_online_percent' => 'decimal:2',
        'commission_offline_percent' => 'decimal:2',
        'commission_online_amount' => 'decimal:2',
        'commission_offline_amount' => 'decimal:2',
        'order_date' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'vehicle_id');
    }

    public function sales(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sales_id');
    }

    public function onlineSales(): BelongsTo
    {
        return $this->belongsTo(User::class, 'online_sales_id');
    }

    public function offlineSales(): BelongsTo
    {
        return $this->belongsTo(User::class, 'offline_sales_id');
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class, 'booking_id');
    }

    public function financing(): HasOne
    {
        return $this->hasOne(FinancingApplication::class, 'sales_order_id');
    }

    public function tradeIn(): HasOne
    {
        return $this->hasOne(TradeInRecord::class, 'sales_order_id');
    }

    public function tradeInRecord(): HasOne
    {
        return $this->hasOne(TradeInRecord::class, 'sales_order_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'sales_order_id');
    }

    public function handover(): HasOne
    {
        return $this->hasOne(VehicleHandover::class, 'sales_order_id');
    }
}

