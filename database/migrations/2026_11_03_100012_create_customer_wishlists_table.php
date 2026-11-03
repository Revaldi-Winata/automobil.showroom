<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customer_wishlists', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->foreignId('desired_brand_id')->nullable()->constrained('brands')->nullOnDelete();
            $table->foreignId('desired_model_id')->nullable()->constrained('vehicle_models')->nullOnDelete();
            $table->integer('desired_year_min')->nullable();
            $table->integer('desired_year_max')->nullable();
            $table->string('desired_color', 50)->nullable();
            $table->enum('desired_transmission', ['MANUAL', 'AUTOMATIC', 'CVT', 'DUAL_CLUTCH'])->nullable();
            $table->decimal('max_budget', 15, 2)->nullable();
            $table->boolean('is_matched')->default(false)->index();
            $table->foreignId('matched_vehicle_id')->nullable()->constrained('vehicles')->nullOnDelete();
            $table->string('notes', 255)->nullable();
            $table->timestamps();

            $table->index('customer_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customer_wishlists');
    }
};

