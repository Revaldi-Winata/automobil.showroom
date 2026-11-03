<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('warranties', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vehicle_id')->constrained('vehicles')->restrictOnDelete();
            $table->string('warranty_code', 50)->unique();
            $table->integer('duration_months')->default(36);
            $table->integer('max_mileage')->default(100000);
            $table->dateTime('start_date');
            $table->dateTime('end_date');
            $table->enum('status', ['ACTIVE', 'EXPIRED', 'VOID'])->default('ACTIVE');
            $table->text('terms')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index('vehicle_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('warranties');
    }
};

