<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicle_models', function (Blueprint $table) {
            $table->id();
            $table->foreignId('brand_id')->constrained('brands')->cascadeOnDelete();
            $table->string('name', 100);
            $table->string('category', 50); // SUV, Sedan, MPV, etc.
            $table->timestamps();

            $table->unique(['brand_id', 'name']);
            $table->index('brand_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicle_models');
    }
};

