<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('trade_in_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sales_order_id')->unique()->constrained('sales_orders')->cascadeOnDelete();
            $table->string('vehicle_brand', 100);
            $table->string('vehicle_model', 100);
            $table->integer('manufacture_year');
            $table->integer('odometer_reading');
            $table->string('license_plate', 20);
            $table->string('overall_condition', 100);
            $table->text('inspection_report')->nullable();
            $table->decimal('appraised_value', 15, 2);
            $table->enum('status', ['PENDING_INSPECTION', 'APPRAISED', 'ACCEPTED', 'REJECTED'])->default('PENDING_INSPECTION');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('trade_in_records');
    }
};

