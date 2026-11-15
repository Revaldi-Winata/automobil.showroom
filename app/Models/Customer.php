<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Customer extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'identity_number',
        'full_name',
        'phone',
        'email',
        'address',
        'city',
        'occupation',
        'classification',
    ];

    protected $appends = [
        'fullName',
        'identityNumber',
    ];

    public function getFullNameAttribute(): ?string
    {
        return $this->attributes['full_name'] ?? null;
    }

    public function getIdentityNumberAttribute(): ?string
    {
        return $this->attributes['identity_number'] ?? null;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class, 'customer_id');
    }

    public function testDrives(): HasMany
    {
        return $this->hasMany(TestDrive::class, 'customer_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'customer_id');
    }

    public function salesOrders(): HasMany
    {
        return $this->hasMany(SalesOrder::class, 'customer_id');
    }

    public function workOrders(): HasMany
    {
        return $this->hasMany(WorkOrder::class, 'customer_id');
    }

    public function wishlists(): HasMany
    {
        return $this->hasMany(CustomerWishlist::class, 'customer_id');
    }

    public function serviceReminders(): HasMany
    {
        return $this->hasMany(ServiceReminder::class, 'customer_id');
    }
}

