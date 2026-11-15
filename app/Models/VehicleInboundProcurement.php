<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class VehicleInboundProcurement extends Model
{
    use HasFactory;

    protected $table = 'vehicle_inbound_procurements';

    protected $fillable = [
        'ticket_number',
        'do_reference_number',
        'procurement_type',
        'stage',
        'admin_status',
        'inspection_status',
        'approval_status',
        'has_discrepancy',
        'arrival_discrepancy_notes',
        'vendor_name',
        'vendor_contact_phone',
        'vendor_bank_account',
        'towing_expedition_name',
        'towing_plate_number',
        'towing_driver_name',
        'towing_driver_phone',
        'scheduled_arrival_date',
        'actual_arrival_date',
        'variant_id',
        'vin',
        'engine_number',
        'color',
        'manufacture_year',
        'plate_number',
        'condition_type',
        'expected_odometer',
        'actual_odometer',
        'purchase_cost',
        'estimated_repair_cost',
        'target_selling_price',
        'payment_status',
        'dp_amount',
        'bpkb_status',
        'stnk_status',
        'tax_expiry_date',
        'plate_expiry_year',
        'has_faktur_original',
        'has_form_a',
        'has_spare_key',
        'has_service_book',
        'office_staff_id',
        'manager_approver_id',
        'manager_decision_date',
        'manager_notes',
        'rejection_reason',
        'created_vehicle_id',
        'trade_in_record_id',
    ];

    protected $casts = [
        'has_discrepancy' => 'boolean',
        'scheduled_arrival_date' => 'datetime',
        'actual_arrival_date' => 'datetime',
        'manufacture_year' => 'integer',
        'expected_odometer' => 'integer',
        'actual_odometer' => 'integer',
        'purchase_cost' => 'decimal:2',
        'estimated_repair_cost' => 'decimal:2',
        'target_selling_price' => 'decimal:2',
        'dp_amount' => 'decimal:2',
        'tax_expiry_date' => 'datetime',
        'has_faktur_original' => 'boolean',
        'has_form_a' => 'boolean',
        'has_spare_key' => 'boolean',
        'has_service_book' => 'boolean',
        'manager_decision_date' => 'datetime',
    ];

    public function variant(): BelongsTo
    {
        return $this->belongsTo(VehicleVariant::class, 'variant_id');
    }

    public function officeStaff(): BelongsTo
    {
        return $this->belongsTo(User::class, 'office_staff_id');
    }

    public function managerApprover(): BelongsTo
    {
        return $this->belongsTo(User::class, 'manager_approver_id');
    }

    public function createdVehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'created_vehicle_id');
    }

    public function adminChecks(): HasMany
    {
        return $this->hasMany(VehicleAdministrativeAudit::class, 'procurement_id');
    }

    public function inspectionOrder(): HasOne
    {
        return $this->hasOne(VehicleInspectionOrder::class, 'procurement_id');
    }

    public function photos(): HasMany
    {
        return $this->hasMany(VehicleInboundPhoto::class, 'procurement_id');
    }

    public function consignmentContract(): HasOne
    {
        return $this->hasOne(ConsignmentContract::class, 'procurement_id');
    }

    public function tradeInRecord(): BelongsTo
    {
        return $this->belongsTo(TradeInRecord::class, 'trade_in_record_id');
    }
}

