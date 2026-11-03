<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServiceReminder extends Model
{
    use HasFactory;

    public $timestamps = false;
    protected $table = 'service_reminders';

    protected $fillable = [
        'customer_id',
        'reminder_date',
        'service_mileage',
        'reminder_notes',
        'is_sent',
        'created_at',
    ];

    protected $casts = [
        'reminder_date' => 'datetime',
        'service_mileage' => 'integer',
        'is_sent' => 'boolean',
        'created_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }
}

