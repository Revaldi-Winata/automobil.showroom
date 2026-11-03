<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicle_handovers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sales_order_id')->unique()->constrained('sales_orders')->restrictOnDelete();
            $table->foreignId('vehicle_id')->constrained('vehicles')->restrictOnDelete();
            $table->dateTime('scheduled_date');
            $table->dateTime('actual_handover_date')->nullable();
            $table->enum('status', ['SCHEDULED', 'COMPLETED', 'RESCHEDULED'])->default('SCHEDULED');
            $table->text('checklist_document')->nullable();
            $table->string('customer_sign_url', 255)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('vehicle_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicle_handovers');
    }
};

