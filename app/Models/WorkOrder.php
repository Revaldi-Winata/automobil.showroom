<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WorkOrder extends Model
{
    use HasFactory;

    protected $table = 'work_orders';

    protected $fillable = [
        'order_number',
        'queue_number',
        'intake_ticket_number',
        'parking_bay_location',
        'service_type',
        'customer_id',
        'vehicle_id',
        'external_vehicle_name',
        'external_license_plate',
        'assigned_mechanic_id',
        'mechanic_id',
        'current_mileage',
        'customer_complaint',
        'diagnostic_result',
        'standard_checklist_data',
        'mechanic_handwritten_notes',
        'actions_taken',
        'labor_cost',
        'parts_cost',
        'total_cost',
        'is_aftersales_warranty',
        'warranty_discount_amount',
        'invoice_number',
        'payment_method',
        'payment_status',
        'paid_at',
        'status',
        'scheduled_date',
        'confirmed_at',
        'completed_at',
    ];

    protected $appends = [
        'display_vehicle_name',
        'display_license_plate',
    ];

    protected $casts = [
        'current_mileage' => 'integer',
        'labor_cost' => 'decimal:2',
        'parts_cost' => 'decimal:2',
        'total_cost' => 'decimal:2',
        'is_aftersales_warranty' => 'boolean',
        'warranty_discount_amount' => 'decimal:2',
        'standard_checklist_data' => 'array',
        'scheduled_date' => 'datetime',
        'confirmed_at' => 'datetime',
        'paid_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function getDisplayVehicleNameAttribute(): string
    {
        if ($this->vehicle_id && $this->vehicle) {
            $model = $this->vehicle->variant?->model?->name ?? 'Mobil Showroom';
            $brand = $this->vehicle->variant?->model?->brand?->name ?? '';
            $year = $this->vehicle->year ? "({$this->vehicle->year})" : '';
            return trim("{$brand} {$model} {$year}");
        }
        return $this->attributes['external_vehicle_name'] ?? 'Kendaraan Umum / Walk-In';
    }

    public function getDisplayLicensePlateAttribute(): string
    {
        if ($this->vehicle_id && $this->vehicle && $this->vehicle->plate_number) {
            return $this->vehicle->plate_number;
        }
        return $this->attributes['external_license_plate'] ?? '-';
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'vehicle_id');
    }

    public function assignedMechanic(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_mechanic_id');
    }

    public function mechanic(): BelongsTo
    {
        return $this->belongsTo(Mechanic::class, 'mechanic_id');
    }

    public function mechanics(): BelongsToMany
    {
        return $this->belongsToMany(Mechanic::class, 'work_order_mechanics')->withTimestamps();
    }

    public function partsUsed(): HasMany
    {
        return $this->hasMany(WorkOrderPart::class, 'work_order_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'work_order_id');
    }

    public function evaluations(): HasMany
    {
        return $this->hasMany(MechanicEvaluation::class, 'work_order_id');
    }
}
