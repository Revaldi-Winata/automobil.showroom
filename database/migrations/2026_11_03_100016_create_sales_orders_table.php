<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sales_orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 50)->unique();
            $table->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $table->foreignId('vehicle_id')->constrained('vehicles')->restrictOnDelete();
            $table->foreignId('sales_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('booking_id')->nullable()->unique()->constrained('bookings')->nullOnDelete();

            $table->decimal('vehicle_price', 15, 2);
            $table->decimal('discount_applied', 15, 2)->default(0);
            $table->decimal('trade_in_allowance', 15, 2)->default(0);
            $table->decimal('booking_fee_credit', 15, 2)->default(0);
            $table->decimal('additional_costs', 15, 2)->default(0);
            $table->decimal('total_order_price', 15, 2);
            $table->decimal('total_paid_amount', 15, 2)->default(0);
            $table->decimal('outstanding_balance', 15, 2);

            $table->enum('status', [
                'DRAFT',
                'CONFIRMED',
                'PROCESSING_FINANCE',
                'PAID',
                'DELIVERED',
                'CANCELLED'
            ])->default('DRAFT')->index();
            $table->dateTime('order_date')->useCurrent();
            $table->timestamps();

            $table->index('customer_id');
            $table->index('vehicle_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sales_orders');
    }
};

