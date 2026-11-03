<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('work_orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 50)->unique();
            $table->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $table->foreignId('vehicle_id')->constrained('vehicles')->restrictOnDelete();
            $table->foreignId('assigned_mechanic_id')->nullable()->constrained('users')->nullOnDelete();
            $table->integer('current_mileage');
            $table->text('customer_complaint');
            $table->text('diagnostic_result')->nullable();
            $table->text('actions_taken')->nullable();
            $table->decimal('labor_cost', 15, 2)->default(0);
            $table->decimal('parts_cost', 15, 2)->default(0);
            $table->decimal('total_cost', 15, 2)->default(0);
            $table->enum('status', ['REQUESTED', 'IN_PROGRESS', 'WAITING_PARTS', 'COMPLETED', 'CANCELLED'])->default('REQUESTED')->index();
            $table->dateTime('scheduled_date');
            $table->dateTime('completed_at')->nullable();
            $table->timestamps();

            $table->index('customer_id');
            $table->index('vehicle_id');
            $table->index('assigned_mechanic_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('work_orders');
    }
};

