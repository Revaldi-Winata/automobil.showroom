<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicle_inspection_checklist_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('vehicle_inspection_orders')->cascadeOnDelete();
            $table->enum('category', [
                'CHASSIS_VIN_STAMP',
                'BODY_EXTERIOR',
                'INTERIOR_CABIN',
                'ENGINE_BAY',
                'SUSPENSION_BRAKE',
                'ELECTRICAL_KEYS'
            ]);
            $table->string('title', 150);
            $table->enum('result', ['PASS', 'ATTENTION_DEFECT', 'FAIL_CRITICAL'])->default('PASS');
            $table->string('defect_notes', 255)->nullable();
            $table->string('defect_photo_url', 255)->nullable();
            $table->timestamps();

            $table->index('order_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicle_inspection_checklist_items');
    }
};

