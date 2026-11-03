<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicle_inbound_procurements', function (Blueprint $table) {
            $table->id();
            $table->string('ticket_number', 50)->unique();
            $table->enum('procurement_type', [
                'BRAND_NEW_FACTORY',
                'USED_DIRECT_BUY',
                'USED_TRADE_IN',
                'CONSIGNMENT'
            ])->default('BRAND_NEW_FACTORY');
            $table->enum('stage', [
                'PRE_ADMIN_DRAFT',
                'PRE_ADMIN_VERIFIED',
                'SCHEDULED_TOWING',
                'ARRIVED_IN_BAY',
                'IN_INSPECTION',
                'INSPECTION_COMPLETE',
                'POST_ADMIN_REVIEW',
                'PENDING_APPROVAL',
                'APPROVED',
                'REJECTED',
                'CANCELLED'
            ])->default('PRE_ADMIN_DRAFT')->index();

            // Source & Expedition
            $table->string('vendor_name', 150);
            $table->string('vendor_contact_phone', 30)->nullable();
            $table->string('towing_expedition_name', 100)->nullable();
            $table->string('towing_plate_number', 20)->nullable();
            $table->string('towing_driver_name', 100)->nullable();
            $table->string('towing_driver_phone', 30)->nullable();
            $table->dateTime('scheduled_arrival_date');
            $table->dateTime('actual_arrival_date')->nullable();

            // Vehicle Specs
            $table->foreignId('variant_id')->constrained('vehicle_variants')->restrictOnDelete();
            $table->string('vin', 50)->index();
            $table->string('engine_number', 50);
            $table->string('color', 50);
            $table->integer('manufacture_year');
            $table->string('plate_number', 20)->nullable();
            $table->enum('condition_type', ['BRAND_NEW', 'USED_CERTIFIED'])->default('BRAND_NEW');
            $table->integer('expected_odometer')->default(0);
            $table->integer('actual_odometer')->nullable();

            // Financial
            $table->decimal('purchase_cost', 15, 2);
            $table->decimal('estimated_repair_cost', 15, 2)->default(0);
            $table->decimal('target_selling_price', 15, 2);

            // Document Legalities
            $table->enum('bpkb_status', ['IN_HAND', 'LEASING_COLLATERAL', 'IN_PROCESS'])->default('IN_HAND');
            $table->enum('stnk_status', ['ACTIVE', 'EXPIRED', 'BLOCKED'])->default('ACTIVE');
            $table->dateTime('tax_expiry_date')->nullable();
            $table->integer('plate_expiry_year')->nullable();
            $table->boolean('has_faktur_original')->default(true);
            $table->boolean('has_form_a')->default(false);
            $table->boolean('has_spare_key')->default(true);
            $table->boolean('has_service_book')->default(true);

            // Actors
            $table->foreignId('office_staff_id')->constrained('users');
            $table->foreignId('manager_approver_id')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('manager_decision_date')->nullable();
            $table->text('manager_notes')->nullable();
            $table->text('rejection_reason')->nullable();

            // Link to approved vehicle
            $table->foreignId('created_vehicle_id')->nullable()->unique()->constrained('vehicles')->nullOnDelete();

            $table->timestamps();

            $table->index(['stage', 'created_at']);
            $table->index('office_staff_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicle_inbound_procurements');
    }
};

