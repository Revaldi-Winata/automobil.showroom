<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LeasingProvider extends Model
{
    use HasFactory;

    protected $table = 'leasing_providers';

    protected $fillable = [
        'name',
        'code',
        'default_interest_rate',
        'is_active',
    ];

    protected $casts = [
        'default_interest_rate' => 'float',
        'is_active' => 'boolean',
    ];

    public function financingApplications(): HasMany
    {
        return $this->hasMany(FinancingApplication::class, 'leasing_provider_id');
    }
}
