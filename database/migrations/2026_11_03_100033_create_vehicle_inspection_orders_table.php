<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicle_inspection_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('procurement_id')->unique()->constrained('vehicle_inbound_procurements')->cascadeOnDelete();
            $table->foreignId('inspector_id')->constrained('users');
            $table->dateTime('started_at')->nullable();
            $table->dateTime('completed_at')->nullable();
            $table->string('overall_grade', 10)->nullable(); // GRADE_A, GRADE_B, GRADE_C
            $table->boolean('is_accident_free')->default(true);
            $table->boolean('is_flood_free')->default(true);
            $table->text('general_notes')->nullable();
            $table->timestamps();

            $table->index('inspector_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicle_inspection_orders');
    }
};

