<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicle_variants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('model_id')->constrained('vehicle_models')->cascadeOnDelete();
            $table->string('name', 100);
            $table->integer('year');
            $table->integer('engine_capacity')->nullable(); // CC
            $table->enum('transmission', ['MANUAL', 'AUTOMATIC', 'CVT', 'DUAL_CLUTCH']);
            $table->enum('fuel_type', ['PETROL', 'DIESEL', 'HYBRID', 'ELECTRIC']);
            $table->integer('seat_capacity')->default(5);
            $table->decimal('base_price', 15, 2);
            $table->timestamps();

            $table->index('model_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicle_variants');
    }
};

