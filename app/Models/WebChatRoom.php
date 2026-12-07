<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class WebChatRoom extends Model
{
    use HasFactory;

    protected $table = 'web_chat_rooms';

    protected $fillable = [
        'session_token',
        'user_id',
        'customer_id',
        'guest_name',
        'guest_phone',
        'vehicle_id',
        'status',
        'admin_id',
        'sales_order_id',
        'ip_address',
        'user_agent',
        'last_message_at',
    ];

    protected $casts = [
        'last_message_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'vehicle_id');
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id');
    }

    public function salesOrder(): BelongsTo
    {
        return $this->belongsTo(SalesOrder::class, 'sales_order_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(WebChatMessage::class, 'room_id');
    }

    public function latestMessage(): HasOne
    {
        return $this->hasOne(WebChatMessage::class, 'room_id')->latestOfMany();
    }

    public function unreadGuestMessages(): HasMany
    {
        return $this->hasMany(WebChatMessage::class, 'room_id')
            ->where('sender_type', 'GUEST')
            ->where('is_read', false);
    }
}
