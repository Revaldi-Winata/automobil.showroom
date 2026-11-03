<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('variant_id')->constrained('vehicle_variants')->restrictOnDelete();
            $table->string('vin', 50)->unique();
            $table->string('engine_number', 50)->unique();
            $table->string('plate_number', 20)->nullable();
            $table->string('color', 50);
            $table->integer('odometer')->default(0);
            $table->integer('manufacture_year');
            $table->decimal('price', 15, 2);
            $table->enum('status', ['AVAILABLE', 'RESERVED', 'SOLD', 'INACTIVE'])->default('AVAILABLE')->index();
            $table->text('description')->nullable();
            $table->boolean('is_trade_in_stock')->default(false);
            $table->enum('condition_type', ['BRAND_NEW', 'USED_CERTIFIED'])->default('BRAND_NEW');
            $table->enum('bpkb_status', ['IN_HAND', 'LEASING_COLLATERAL', 'IN_PROCESS'])->default('IN_HAND');
            $table->enum('stnk_status', ['ACTIVE', 'EXPIRED', 'BLOCKED'])->default('ACTIVE');
            $table->dateTime('tax_annual_expiry_date')->nullable();
            $table->integer('tax_five_year_expiry_year')->nullable();
            $table->string('plate_policy', 10)->nullable();
            $table->string('yard_slot_location', 50)->nullable();
            $table->decimal('purchase_cost', 15, 2)->nullable();
            $table->timestamps();

            $table->index('variant_id');
            $table->index('price');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicles');
    }
};

